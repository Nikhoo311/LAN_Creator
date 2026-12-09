const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, RESTJSONErrorCodes, escapeMarkdown } = require("discord.js");
const { getLanForGuild } = require("./guildCache");
const { buildMenuPanel } = require("./menuPanelView");

const SUGGESTIONS_PER_PAGE = 5; // a message holds 40 components at most

const smallSeparator = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

function mealLabel({ date, period }) {
    const day = new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    return `${day.charAt(0).toUpperCase()}${day.slice(1)} · ${period}`;
}

/**
 * LAN and menu managed in the thread of an interaction
 * @returns {{ lan: import("../../class/Lan").Lan, menu: import("../../class/LanMenu") }|null}
 */
function getManagedMenu(interaction, client) {
    const lan = getLanForGuild(client, interaction.channel?.parent?.topic, interaction.guildId);
    const menu = lan && client.lansMenus.get(lan.id);
    return menu ? { lan, menu } : null;
}

/**
 * Build the message listing the suggestions of a menu, with the buttons to accept or delete each of them
 * @param {import("../../class/Lan").Lan} lan
 * @param {import("../../class/LanMenu")} menu - Menu of the LAN
 * @param {string} panelId - Id of the management panel message, whose image is updated when the chosen dishes change
 * @param {number} page - Wanted page (1-indexed), brought back to the closest existing one
 */
function buildSuggestionsMessage(lan, menu, panelId, page = 1) {
    const suggestions = menu.getSuggestions();
    const total = suggestions.length;
    const totalPages = Math.max(1, Math.ceil(total / SUGGESTIONS_PER_PAGE));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const start = (currentPage - 1) * SUGGESTIONS_PER_PAGE;

    const container = new ContainerBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder({ content: `# 🍽️ Suggestions de plats\n-# ${escapeMarkdown(lan.name)} · ${total} suggestion${total > 1 ? "s" : ""}` }));

    if (total === 0) {
        container
            .addSeparatorComponents(smallSeparator())
            .addTextDisplayComponents(new TextDisplayBuilder({ content: "*Aucune suggestion pour le moment.*" }));
    }

    for (const suggestion of suggestions.slice(start, start + SUGGESTIONS_PER_PAGE)) {
        const target = `${panelId}-${currentPage}-${suggestion.key}`;

        container
            .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
            .addTextDisplayComponents(new TextDisplayBuilder({ content: `## ${suggestion.selected ? "✅ " : ""}${escapeMarkdown(suggestion.name)}\n📅 ${mealLabel(suggestion)}\n\n-# Proposé par <@${suggestion.userId}>` }))
            .addSeparatorComponents(new SeparatorBuilder().setDivider(false).setSpacing(SeparatorSpacingSize.Small))
            .addActionRowComponents(new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`${suggestion.selected ? "unselect" : "accept"}-suggest-btn-${target}`)
                    .setEmoji(suggestion.selected ? "↩️" : "✅")
                    .setStyle(suggestion.selected ? ButtonStyle.Secondary : ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId(`delete-suggest-btn-${target}`)
                    .setEmoji("<:trash:1378419101751447582>")
                    .setStyle(ButtonStyle.Danger)
            ));
    }

    if (totalPages > 1) {
        container
            .addSeparatorComponents(smallSeparator())
            .addActionRowComponents(new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`page-suggest-btn-${panelId}-${currentPage - 1}`)
                    .setEmoji("◀️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(currentPage === 1),
                new ButtonBuilder()
                    .setCustomId("suggest-page")
                    .setLabel(`${currentPage} / ${totalPages}`)
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(true),
                new ButtonBuilder()
                    .setCustomId(`page-suggest-btn-${panelId}-${currentPage + 1}`)
                    .setEmoji("▶️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(currentPage === totalPages)
            ));
    }

    return { components: [container], flags: [MessageFlags.IsComponentsV2], allowedMentions: { parse: [] } };
}

// Read what follows the name of a button: <panelId>-<page>[-<suggestion key>]
function parseTarget(customId, name) {
    const [panelId, page, key] = customId.slice(name.length + 1).split("-");
    return { panelId, page: Number(page), key };
}

// Redraw the management panel (nothing to do if its message was deleted)
async function refreshMenuPanel(channel, panelId, lan, menu) {
    try {
        await channel.messages.edit(panelId, { ...buildMenuPanel(lan, menu), attachments: [], flags: [MessageFlags.IsComponentsV2] });
    } catch (error) {
        if (error.code !== RESTJSONErrorCodes.UnknownMessage) throw error;
    }
}

module.exports = { getManagedMenu, buildSuggestionsMessage, parseTarget, refreshMenuPanel };
