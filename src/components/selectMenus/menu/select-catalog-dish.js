const { MessageFlags } = require("discord.js");
const { getLanByInfoChannel } = require("../../../functions/utils/guildCache");
const { showLanSuggestModal } = require("../../../functions/utils/lanSuggestModal");

module.exports = {
    data: {
        name: "select-catalog-dish"
    },
    async execute(interaction, client) {
        const lan = getLanByInfoChannel(client, interaction.channelId);
        if (!lan) {
            return interaction.reply({ content: "❌ LAN introuvable sur ce serveur.", flags: [MessageFlags.Ephemeral] });
        }

        return await showLanSuggestModal(interaction, client, lan, interaction.values[0]);
    }
}
