const { MessageFlags } = require("discord.js");
const { buildRecapMessage } = require("../../../views/statsView");

module.exports = {
    data: {
        name: "refresh-lan-stats-btn",
        dynamic: true
    },
    async execute (interaction, client) {
        // refresh-lan-stats-btn-<lanId>
        const lanId = interaction.customId.slice("refresh-lan-stats-btn-".length);
        const stats = client.lanStats.get(lanId);
        if (!stats) {
            return interaction.reply({ content: "❌ Les statistiques de cette LAN sont introuvables.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.deferUpdate();
        return await interaction.editReply(await buildRecapMessage(client, stats, interaction.guild));
    }
}
