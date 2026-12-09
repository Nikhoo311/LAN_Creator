const { SlashCommandBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, MessageFlags, escapeMarkdown } = require("discord.js");
const { createSuggestButton } = require("../../functions/utils/catalogView");

module.exports = {
    name: "catalog",
    categorie: "LAN",
    active: true,
    data: new SlashCommandBuilder()
        .setName("catalog")
        .setDescription('Permet de mettre en place de catalogue de repas pour composer le menu des lans'),

    async execute(interaction, client) {
        const catalogButton = new ButtonBuilder()
            .setCustomId("catalog-btn")
            .setEmoji("📖")
            .setStyle(ButtonStyle.Secondary)
            .setLabel("Catalogue");

        const content = `# 📖 Catalogue de repas\nBienvenue dans le catalogue de **${escapeMarkdown(interaction.guild.name)}** ! Ici, tu peux **consulter** et **proposer** des plats pour les prochaines LANs.\n\n* **Catalogue** : parcours tous les plats déjà proposés.\n* **Faire une suggestion** : ajoute une idée de plat au catalogue.`;

        await interaction.channel.send({ content, components: [new ActionRowBuilder().addComponents(catalogButton, createSuggestButton())] });
        await interaction.reply({ content: "✅ Le message a bien été envoyé !", flags: [MessageFlags.Ephemeral] });
    }
}
