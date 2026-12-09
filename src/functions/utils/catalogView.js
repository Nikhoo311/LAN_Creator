const { ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, escapeMarkdown } = require("discord.js");
const Catalog = require("../../class/Catalog");

function createSuggestButton() {
    return new ButtonBuilder()
        .setCustomId("send-dish-suggest-btn")
        .setStyle(ButtonStyle.Primary)
        .setEmoji("📩")
        .setLabel("Faire une suggestion");
}

/**
 * Build the container showing a page of the catalog, with its buttons
 * @param {Catalog|undefined} catalog - Catalog of the guild (undefined if it has none yet)
 * @param {string} guildName - Name of the guild
 * @param {object} [options]
 * @param {number} [options.page] - Wanted page (1-indexed), brought back to the closest existing one
 * @param {boolean} [options.forLan] - True to choose a dish of the page for a meal of a LAN
 * @returns {ContainerBuilder}
 */
function buildCatalogContainer(catalog, guildName, { page = 1, forLan = false } = {}) {
    const total = catalog?.recipes.length ?? 0;
    const totalPages = Math.max(1, catalog?.getTotalPages() ?? 1);
    const currentPage = Math.min(Math.max(1, page), totalPages);

    const list = total === 0
        ? "*Le catalogue est vide pour le moment.*\nSois le premier à proposer un plat !"
        : catalog.getRecipesForPage(currentPage)
            .map((recipe, index) => `**${(currentPage - 1) * Catalog.ITEMS_PER_PAGE + index + 1}.** ${escapeMarkdown(recipe.name)}`)
            .join("\n");

    const row = new ActionRowBuilder();
    if (totalPages > 1) {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`catalog-prev-btn-${currentPage}`)
                .setEmoji("◀️")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(currentPage === 1),
            new ButtonBuilder()
                .setCustomId("catalog-page")
                .setLabel(`${currentPage} / ${totalPages}`)
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true),
            new ButtonBuilder()
                .setCustomId(`catalog-next-btn-${currentPage}`)
                .setEmoji("▶️")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(currentPage === totalPages)
        );
    }
    row.addComponents(createSuggestButton());

    const container = new ContainerBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder({ content: `## 📖 Catalogue de repas\n-# ${escapeMarkdown(guildName)} · ${total} plat${total > 1 ? "s" : ""}` }))
        .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
        .addTextDisplayComponents(new TextDisplayBuilder({ content: list }))
        .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small));

    if (forLan && total > 0) {
        const dishSelect = new StringSelectMenuBuilder()
            .setCustomId("select-catalog-dish")
            .setPlaceholder("Choisir un plat à proposer pour la LAN...")
            .setOptions(catalog.getRecipesForPage(currentPage).map((recipe) =>
                new StringSelectMenuOptionBuilder().setLabel(recipe.name).setValue(recipe.name)
            ));

        container.addActionRowComponents(new ActionRowBuilder().addComponents(dishSelect));
    }

    return container.addActionRowComponents(row);
}

module.exports = { buildCatalogContainer, createSuggestButton };
