const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const { getStatsByYear, buildYearMessage } = require("../../views/statsView");

module.exports = {
    name: "stats",
    categorie: "LAN",
    active: true,
    data: new SlashCommandBuilder()
        .setName("stats")
        .setDescription("Affiche les statistiques des LANs terminées du serveur, année par année"),

    async execute(interaction, client) {
        const years = getStatsByYear(client, interaction.guildId);
        if (!years.size) {
            return interaction.reply({ content: "📊 Aucune statistique pour le moment : elles apparaissent une fois qu'une LAN est terminée.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.deferReply();
        const [lastYear] = years.keys();
        return await interaction.editReply(await buildYearMessage(interaction.guild, years, lastYear));
    }
}
