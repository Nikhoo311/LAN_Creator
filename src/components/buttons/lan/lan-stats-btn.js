const { MessageFlags } = require("discord.js");
const { getLanForGuild } = require("../../../functions/utils/guildCache");
const { buildRecapMessage } = require("../../../views/statsView");

module.exports = {
    data: {
        name: "lan-stats-btn"
    },
    async execute (interaction, client) {
        const lan = getLanForGuild(client, interaction.channel?.parent?.topic, interaction.guildId);
        if (!lan) {
            return interaction.reply({ content: "❌ LAN introuvable sur ce serveur.", flags: [MessageFlags.Ephemeral] });
        }

        const stats = client.lanStats.get(lan.id);
        if (!stats || stats.isEmpty()) {
            return interaction.reply({ content: "📊 Aucune statistique pour le moment : elles se remplissent pendant la LAN, quand les participants sont en vocal ou en jeu.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
        return await interaction.editReply(await buildRecapMessage(client, stats, interaction.guild));
    }
}
