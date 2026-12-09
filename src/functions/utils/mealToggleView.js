const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags, escapeMarkdown } = require("discord.js");
const dayjs = require("dayjs");

const DAYS_PER_PAGE = 5; // a message holds 40 components at most

const PERIODS = {
    midi: { label: "Midi", emoji: "☀️" },
    soir: { label: "Soir", emoji: "🌙" }
};

function dayLabel(date) {
    const day = new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    return day.charAt(0).toUpperCase() + day.slice(1);
}

// Buttons of a day: one per meal, then one for both
function buildDayRow(meals, date, panelId, page) {
    // The customId carries the wanted state, so clicking twice does not cancel the first click
    const customId = (period, enabled) => `toggle-day-btn-${panelId}-${page}-${date.replaceAll("-", "")}-${period}-${enabled ? "on" : "off"}`;

    const row = new ActionRowBuilder().addComponents(meals.map((meal) =>
        new ButtonBuilder()
            .setCustomId(customId(meal.period, !meal.enabled))
            .setEmoji(PERIODS[meal.period].emoji)
            .setLabel(PERIODS[meal.period].label)
            .setStyle(meal.enabled ? ButtonStyle.Success : ButtonStyle.Secondary)
    ));

    if (meals.length > 1) {
        const anyEnabled = meals.some((meal) => meal.enabled);

        row.addComponents(new ButtonBuilder()
            .setCustomId(customId("both", !anyEnabled))
            .setLabel(anyEnabled ? "Désactiver les deux" : "Activer les deux")
            .setStyle(anyEnabled ? ButtonStyle.Danger : ButtonStyle.Primary));
    }

    return row;
}

/**
 * Build the message used to enable or disable the meals of a menu, day by day (past days are hidden)
 * @param {import("../../class/Lan").Lan} lan
 * @param {import("../../class/LanMenu")} menu - Menu of the LAN
 * @param {string} panelId - Id of the management panel message, whose image is updated when a meal changes
 * @param {number} page - Wanted page (1-indexed), brought back to the closest existing one
 */
function buildTogglesMessage(lan, menu, panelId, page = 1) {
    const today = dayjs().format("YYYY-MM-DD");
    const dates = [...new Set([...menu.meals].map((meal) => meal.date))].filter((date) => date >= today).sort();

    const totalPages = Math.max(1, Math.ceil(dates.length / DAYS_PER_PAGE));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const start = (currentPage - 1) * DAYS_PER_PAGE;

    const help = dates.length
        ? "Clique sur un repas pour l'activer ou le désactiver.\n-# Vert : activé · Gris : désactivé"
        : "*Aucun repas à venir pour cette LAN.*";

    const container = new ContainerBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder({ content: `# 🔁 Repas de ${escapeMarkdown(lan.name)}\n${help}` }));

    for (const date of dates.slice(start, start + DAYS_PER_PAGE)) {
        const meals = [...menu.meals]
            .filter((meal) => meal.date === date)
            .sort((a, b) => a.period.localeCompare(b.period));

        container
            .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large))
            .addTextDisplayComponents(new TextDisplayBuilder({ content: `## ${dayLabel(date)}` }))
            .addActionRowComponents(buildDayRow(meals, date, panelId, currentPage));
    }

    if (totalPages > 1) {
        container
            .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
            .addActionRowComponents(new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`page-toggle-btn-${panelId}-${currentPage - 1}`)
                    .setEmoji("◀️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(currentPage === 1),
                new ButtonBuilder()
                    .setCustomId("toggle-page")
                    .setLabel(`${currentPage} / ${totalPages}`)
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(true),
                new ButtonBuilder()
                    .setCustomId(`page-toggle-btn-${panelId}-${currentPage + 1}`)
                    .setEmoji("▶️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(currentPage === totalPages)
            ));
    }

    return { components: [container], flags: [MessageFlags.IsComponentsV2] };
}

// Read the customId of a button of a day (see buildDayRow)
function parseToggle(customId) {
    const [panelId, page, date, period, state] = customId.slice("toggle-day-btn-".length).split("-");

    return {
        panelId,
        page: Number(page),
        date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}`,
        periods: period === "both" ? Object.keys(PERIODS) : [period],
        enabled: state === "on"
    };
}

module.exports = { buildTogglesMessage, parseToggle };
