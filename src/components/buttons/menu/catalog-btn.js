const { MessageFlags } = require("discord.js");
const { getLanByInfoChannel } = require("../../../functions/utils/guildCache");
const { buildCatalogContainer } = require("../../../functions/utils/catalogView");

module.exports = {
    data: {
        name: "catalog-btn"
    },

    async execute (interaction, client) {
        // In the "informations" channel of a LAN, only its participants can choose a dish
        const lan = getLanByInfoChannel(client, interaction.channelId);
        if (lan && !lan.isParticipant(interaction.user.id)) {
            return await interaction.reply({ content: lan.getNotParticipantMessage(), flags: [MessageFlags.Ephemeral] });
        }

        const catalog = client.catalogs.get(interaction.guildId);

        return await interaction.reply({
            components: [buildCatalogContainer(catalog, interaction.guild.name, { forLan: lan !== null })],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });
    }
};
