const { MessageFlags } = require("discord.js");
const { buildPlayerStatsMessage } = require("../../../views/statsView");

module.exports = {
    data: {
        name: "my-stats-btn",
        dynamic: true
    },
    async execute (interaction, client) {
        // my-stats-btn-<lanId>: the LAN may be archived, its statistics stay in the cache
        const lanId = interaction.customId.slice("my-stats-btn-".length);
        const stats = client.lanStats.get(lanId);
        const player = stats?.getPlayer(interaction.user.id);

        if (!player) {
            return interaction.reply({ content: "📊 Aucune statistique pour toi sur cette LAN : elles se remplissent quand tu es en vocal ou en jeu pendant la LAN.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
        return await interaction.editReply(await buildPlayerStatsMessage(client, stats, player, interaction.member));
    }
}
