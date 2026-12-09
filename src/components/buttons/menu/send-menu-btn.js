const { MessageFlags } = require("discord.js");
const { buildLanMenuMessage, refreshLanMenuMessage } = require("../../../functions/utils/lanMenuView");
const { getLanForGuild } = require("../../../functions/utils/guildCache");

module.exports = {
    data: {
        name: "send-menu-btn"
    },

    async execute (interaction, client) {
        await interaction.deferReply({ flags: [MessageFlags.Ephemeral], withResponse: true });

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

        const informationChannelId = lan.channels.filter(ch => ch.name === "informations")[0].channelId
        const informationChannel = interaction.guild.channels.cache.get(informationChannelId);

        // Update the message already sent, or send a new one if there is none (or if it was deleted)
        if (!await refreshLanMenuMessage(client, lan, menu)) {
            const message = await informationChannel.send({ ...buildLanMenuMessage(menu), flags: [MessageFlags.IsComponentsV2] });
            await menu.setInfoMessageId(message.id);
        }

        return await interaction.editReply({ content: `✅ Le menu à bien été envoyé dans <#${informationChannelId}> !` })
    }
}