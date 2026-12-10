const { MessageFlags } = require("discord.js");
const { getStatsByYear, buildYearMessage } = require("../../../views/statsView");

module.exports = {
    data: {
        name: "select-stats-year"
    },
    async execute(interaction, client) {
        const year = Number(interaction.values[0]);
        const years = getStatsByYear(client, interaction.guildId);
        if (!years.has(year)) {
            return interaction.reply({ content: "❌ Aucune statistique pour cette année.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.deferUpdate();
        return await interaction.editReply(await buildYearMessage(interaction.guild, years, year));
    }
}
