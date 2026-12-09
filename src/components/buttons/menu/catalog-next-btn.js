const { MessageFlags } = require("discord.js");
const { getLanByInfoChannel } = require("../../../functions/utils/guildCache");
const { buildCatalogContainer } = require("../../../functions/utils/catalogView");

module.exports = {
    data: {
        name: "catalog-next-btn",
        dynamic: true
    },

    async execute (interaction, client) {
        const catalog = client.catalogs.get(interaction.guildId);
        const forLan = getLanByInfoChannel(client, interaction.channelId) !== null;

        // Current page, read from the customId (catalog-next-btn-<page>)
        const currentPage = parseInt(interaction.customId.split("-")[3]) || 1;

        return await interaction.update({
            components: [buildCatalogContainer(catalog, interaction.guild.name, { page: currentPage + 1, forLan })],
            flags: [MessageFlags.IsComponentsV2]
        });
    }
};
