const { ButtonBuilder, ButtonStyle, ActionRowBuilder } = require("discord.js");
const Catalog = require("../../../class/Catalog");

module.exports = {
    data: {
        name: "catalog-prev-btn",
        dynamic: true
    },

    async execute (interaction, client) {
        await interaction.deferUpdate();

        const catalog = client.catalogs.get(interaction.guildId);
        if (!catalog) {
            return await interaction.editReply({ content: "❌ Aucun catalogue de repas n'existe sur ce serveur.", components: [] });
        }

        // Current page, read from the customId (catalog-prev-btn-<page>)
        const currentPage = parseInt(interaction.customId.split("-")[3]) || 1;

        const totalPages = catalog.getTotalPages();
        const newPage = Math.max(1, currentPage - 1);

        // Buttons are found by their exact customId, so the ones of the new page must be registered
        client.buttons.set(`catalog-prev-btn-${newPage}`, require("./catalog-prev-btn"));
        client.buttons.set(`catalog-next-btn-${newPage}`, require("./catalog-next-btn"));

        const recipes = catalog.getRecipesForPage(newPage);

        let content = `# 📖 Catalogue : ${catalog.name}\n\n`;
        content += `**Page ${newPage}/${totalPages}**\n\n`;

        recipes.forEach((recipe, index) => {
            const globalIndex = (newPage - 1) * Catalog.ITEMS_PER_PAGE + index + 1;
            content += `${globalIndex}. ${recipe.name}\n`;
        });

        const prevButton = new ButtonBuilder()
            .setCustomId(`catalog-prev-btn-${newPage}`)
            .setEmoji("◀️")
            .setLabel("Précédent")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(newPage === 1);

        const nextButton = new ButtonBuilder()
            .setCustomId(`catalog-next-btn-${newPage}`)
            .setEmoji("▶️")
            .setLabel("Suivant")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(newPage === totalPages);

        return await interaction.editReply({ content, components: [new ActionRowBuilder().addComponents(prevButton, nextButton)] });
    }
};