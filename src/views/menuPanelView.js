const { TextDisplayBuilder, AttachmentBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, ContainerBuilder, SeparatorBuilder, SeparatorSpacingSize, ButtonStyle, ButtonBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, SectionBuilder, MessageFlags, RESTJSONErrorCodes } = require("discord.js");
const { generateMenuImages } = require("../functions/utils/generateImageMenu");
const { DEFAULT_THEME, getThemeChoices } = require("../functions/utils/menuThemes");

const EMOJIS = {
    choose: "🍽️",
    toggle: "🔁",
};

function getMenuSummary(menu) {
    const meals = menu.meals.filter((meal) => meal.enabled);
    const chosen = meals.reduce((total, meal) => total + (meal.selected?.length ?? 0), 0);
    const pending = menu.getSuggestions().filter((suggestion) => !suggestion.selected).length;

    return `${meals.length} repas · ${chosen} plat${chosen > 1 ? "s" : ""} choisi${chosen > 1 ? "s" : ""} · ${pending} suggestion${pending > 1 ? "s" : ""} en attente`;
}

function createButton(customId, label, emoji, style = ButtonStyle.Secondary) {
    return new ButtonBuilder().setCustomId(customId).setLabel(label).setEmoji(emoji).setStyle(style);
}

/**
 * Build the panel used by the organizers to manage the menu of a LAN
 * @param {import("../class/Lan").Lan} lan
 * @param {import("../class/LanMenu")} menu - Menu of the LAN
 * @returns {{ components: Array<ContainerBuilder>, files: Array<AttachmentBuilder> }}
 */
function buildMenuPanel(lan, menu) {
    const images = generateMenuImages(menu.meals, { title: `Menu`, theme: menu.theme });
    const files = images.map((image) => new AttachmentBuilder(image.buffer, { name: image.name }));

    const textDisplayGestion = new TextDisplayBuilder({ content: `## 🍽️ Gestion du menu pour ${lan.name}\n\nCe panneau est là pour gérer le menu pour la LAN. Notamment voir les suggestions de repas, gérer les repas, créer / modifier des plats, voir le catalogue de plats et bien plus encore...\n\n-# ${getMenuSummary(menu)}` });

    const sendMenuButton = new ButtonBuilder()
        .setCustomId("send-menu-btn")
        .setEmoji("📩")
        .setLabel("Envoyer")
        .setStyle(ButtonStyle.Success)

    const sendSection = new SectionBuilder().addTextDisplayComponents(textDisplayGestion).setButtonAccessory(sendMenuButton);

    const container = new ContainerBuilder()
        .addSectionComponents(sendSection);

    // The menu image(s), one gallery item per image
    if (images.length) {
        container
            .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
            .addMediaGalleryComponents(new MediaGalleryBuilder().addItems(
                images.map((image) => new MediaGalleryItemBuilder().setURL(`attachment://${image.name}`))
            ));
    }

    const mealsRow = new ActionRowBuilder().addComponents(
        createButton("set-meal-btn", "Choisir un plat", EMOJIS.choose, ButtonStyle.Primary),
        createButton("toggle-meal-btn", "Activer / désactiver un repas", EMOJIS.toggle),
    );

    const selectThemeMenu = new StringSelectMenuBuilder()
        .setCustomId("select-theme-menu")
        .setMinValues(1)
        .setMaxValues(1)
        .setPlaceholder("Choisir un thème...")
        .setOptions(
            getThemeChoices()
                .map((choice) => {
                    const option = new StringSelectMenuOptionBuilder()
                        .setLabel(choice.label)
                        .setValue(choice.value)
                        .setDefault(choice.value === (menu.theme ?? DEFAULT_THEME));

                    // The emoji of a theme is optional
                    return choice.emoji ? option.setEmoji(choice.emoji) : option;
                })
        );

    const themeRow = new ActionRowBuilder()
        .addComponents(selectThemeMenu);

    const separator = new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Large);

    container
        .addSeparatorComponents(separator)
        .addActionRowComponents(mealsRow)
        .addSeparatorComponents(separator)
        .addActionRowComponents(themeRow);

    return { components: [container], files };
}

// Redraw the management panel (nothing to do if its message was deleted)
async function refreshMenuPanel(channel, panelId, lan, menu) {
    try {
        await channel.messages.edit(panelId, { ...buildMenuPanel(lan, menu), attachments: [], flags: [MessageFlags.IsComponentsV2] });
    } catch (error) {
        if (error.code !== RESTJSONErrorCodes.UnknownMessage) throw error;
    }
}

module.exports = { buildMenuPanel, refreshMenuPanel };
