const { MessageFlags } = require("discord.js");
const { buildPlayerStatsMessage } = require("../../../views/statsView");

module.exports = {
    data: {
        name: "refresh-my-stats-btn",
        dynamic: true
    },
    async execute (interaction, client) {
        // refresh-my-stats-btn-<lanId>
        const lanId = interaction.customId.slice("refresh-my-stats-btn-".length);
        const player = client.lanStats.get(lanId)?.getPlayer(interaction.user.id);
        if (!player) {
            return interaction.reply({ content: "❌ Tes statistiques sur cette LAN sont introuvables.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.deferUpdate();
        return await interaction.editReply(await buildPlayerStatsMessage(client, client.lanStats.get(lanId), player, interaction.member));
    }
}
