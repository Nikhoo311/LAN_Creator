const { TextDisplayBuilder, AttachmentBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, ContainerBuilder, SeparatorBuilder, SeparatorSpacingSize, MessageFlags, ButtonStyle, ButtonBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, SectionBuilder } = require("discord.js");
const { getLanForGuild } = require("../../../functions/utils/guildCache");
const { generateMenuImages } = require("../../../functions/utils/generateImageMenu");
const { getThemeChoices } = require("../../../functions/utils/menuThemes");
const LanMenu = require("../../../class/LanMenu");

const EMOJIS = {
    see: "<:see:1511176625214062612>",
    choose: "🍽️",
    toggle: "🔁",
    shopping: "🛒",
};

function getMenuSummary(menu) {
    const meals = menu.meals.filter((meal) => meal.enabled);
    const chosen = meals.filter((meal) => meal.selected).length;
    const pending = meals
        .filter((meal) => !meal.selected)
        .reduce((total, meal) => total + meal.suggestions.length, 0);

    return `${meals.length} repas · ${chosen} plat${chosen > 1 ? "s" : ""} choisi${chosen > 1 ? "s" : ""} · ${pending} suggestion${pending > 1 ? "s" : ""} en attente`;
}

function createButton(customId, label, emoji, style = ButtonStyle.Secondary) {
    return new ButtonBuilder().setCustomId(customId).setLabel(label).setEmoji(emoji).setStyle(style);
}

module.exports = {
    data: {
        name: "management-menu-btn"
    },

    async execute (interaction, client) {
        await interaction.deferUpdate();

        const generalChannel = interaction.channel?.parent;
        const lanId = generalChannel?.topic;

        const lan = getLanForGuild(client, lanId, interaction.guildId);
        if (!lan) {
            return interaction.followUp({ content: "❌ LAN introuvable sur ce serveur.", flags: [MessageFlags.Ephemeral] });
        }

        const menu = client.lansMenus.get(lan.id);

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
            createButton("see-meal-suggest-btn", "Suggestions", EMOJIS.see),
        );

        const shoppingRow = new ActionRowBuilder().addComponents(
            createButton("shopping-list-btn", "Liste de courses", EMOJIS.shopping)
        );

        const selectThemeMenu = new StringSelectMenuBuilder()
            .setCustomId("select-theme-menu")
            .setMinValues(1)
            .setMaxValues(1)
            .setPlaceholder("Choisir un thème...")
            .setOptions(
                getThemeChoices()
                    .map((choice) =>
                        new StringSelectMenuOptionBuilder()
                            .setLabel(choice.label)
                            .setValue(choice.value)
                    )
            );

        const themeRow = new ActionRowBuilder()
            .addComponents(selectThemeMenu);

        const separator = new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Large);

        container
            .addSeparatorComponents(separator)
            .addActionRowComponents([mealsRow, shoppingRow])
            .addSeparatorComponents(separator)
            .addActionRowComponents(themeRow);
  
        return await interaction.channel.send({ components: [container], files, flags: [MessageFlags.IsComponentsV2] });
    }
}