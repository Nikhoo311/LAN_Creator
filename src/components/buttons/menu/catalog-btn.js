const { MessageFlags, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require("discord.js");
const Catalog = require("../../../class/Catalog");

module.exports = {
    data: {
        name: "catalog-btn"
    },

    async execute (interaction, client) {
        await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

        const catalog = client.catalogs.get(interaction.guildId);
        
        if (!catalog) {
            return await interaction.editReply({ content: "❌ Aucun catalogue de repas n'existe sur ce serveur.\nUtilisez le bouton \`Faire une suggestion\` pour commencer à créer un catalogue." });
        }

        if (catalog.recipes.length === 0) {
            return await interaction.editReply({ content: `📖 Le catalogue \`${catalog.name}\` est vide.\nAjoutez des recettes avec le bouton \`Faire une suggestion\` !` });
        }

        const page = 1;
        const totalPages = catalog.getTotalPages();
        const recipes = catalog.getRecipesForPage(page);

        let content = `# 📖 Catalogue\n\n`;
        content += `**Page ${page}/${totalPages}**\n\n`;

        recipes.forEach((recipe, index) => {
            const globalIndex = (page - 1) * Catalog.ITEMS_PER_PAGE + index + 1;
            content += `${globalIndex}. ${recipe.name}\n`;
        });

        const buttons = [];
        
        const prevButton = new ButtonBuilder()
            .setCustomId(`catalog-prev-btn-${page}`)
            .setEmoji("◀️")
            .setLabel("Précédent")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);

        const nextButton = new ButtonBuilder()
            .setCustomId(`catalog-next-btn-${page}`)
            .setEmoji("▶️")
            .setLabel("Suivant")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(totalPages <= 1);

        if (totalPages > 1) {
            buttons.push(prevButton, nextButton);
            client.buttons.set(`catalog-next-btn-${page}`, require(`./catalog-next-btn`));
            client.buttons.set(`catalog-prev-btn-${page}`, require(`./catalog-prev-btn`));
        }

        const components = buttons.length > 0 ? [new ActionRowBuilder().addComponents(buttons)]: [];

        return interaction.editReply({ content, components });
    }
};
