const { MessageFlags } = require("discord.js");
const { getLanForGuild } = require("../../../functions/utils/guildCache");
const { buildMenuPanel } = require("../../../functions/utils/menuPanelView");

module.exports = {
    data: {
        name: "management-menu-btn"
    },

    async execute (interaction, client) {
        await interaction.deferUpdate();

        const generalChannel = interaction.channel?.parent;
        const lanId = generalChannel?.topic;

        const lan = getLanForGuild(client, lanId, interaction.guildId);
        if (!lan) {
            return interaction.followUp({ content: "❌ LAN introuvable sur ce serveur.", flags: [MessageFlags.Ephemeral] });
        }

        const menu = client.lansMenus.get(lan.id);
        if (!menu) {
            return interaction.followUp({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        return await interaction.channel.send({ ...buildMenuPanel(lan, menu), flags: [MessageFlags.IsComponentsV2] });
    }
}