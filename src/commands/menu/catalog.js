const { SlashCommandBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, MessageFlags } = require("discord.js");

module.exports = {
    name: "catalog",
    categorie: "LAN",
    active: true,
    data: new SlashCommandBuilder()
        .setName("catalog")
        .setDescription('Permet de mettre en place de catalogue de repas pour composer le menu des lans'),

    async execute(interaction, client) {
        const message = `# 📖 Catalogue de repas pour \`\`${interaction.guild.name}\`\`\nIci c'est un endroit ou vous pouvez **consulter** et **proposer** des repas pour les prochaines lans !\n# Informations\n* Vous avez a disposition le bouton \`\`Catalogue\`\` pour consulter le catalogue de repas déjà en place.\n* Pour faire envoyer une suggestion de repas a faire pendant les lans alors le bouton \`\`Faire une suggestion\`\` est là.\n\nToutes les étapes sont indiquées.`

        const catalogButton = new ButtonBuilder()
            .setCustomId("catalog-btn")
            .setEmoji("📖")
            .setStyle(ButtonStyle.Secondary)
            .setLabel("Catalogue")

        const sendSuggest = new ButtonBuilder()
            .setCustomId("send-dish-suggest-btn")
            .setStyle(ButtonStyle.Primary)
            .setEmoji("📩")
            .setLabel("Faire une suggestion")
        
        interaction.channel.send({content: message, components: [new ActionRowBuilder().addComponents(catalogButton).addComponents(sendSuggest)]})
        interaction.reply({content: "✅ Le message à bien été envoyer avec succès !", flags: [MessageFlags.Ephemeral]})
    }
}