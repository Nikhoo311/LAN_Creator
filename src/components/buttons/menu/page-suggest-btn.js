const { MessageFlags } = require("discord.js");
const { getManagedMenu } = require("../../../functions/utils/guildCache");
const { buildSuggestionsMessage, parseTarget } = require("../../../views/mealSuggestView");

module.exports = {
    data: {
        name: "page-suggest-btn",
        dynamic: true
    },

    async execute (interaction, client) {
        const managed = getManagedMenu(interaction, client);
        if (!managed) {
            return interaction.reply({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        const { panelId, page } = parseTarget(interaction.customId, "page-suggest-btn");
        return await interaction.update(buildSuggestionsMessage(managed.lan, managed.menu, panelId, page));
    }
};
