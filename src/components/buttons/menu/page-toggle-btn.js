const { MessageFlags } = require("discord.js");
const { getManagedMenu, parseTarget } = require("../../../functions/utils/mealSuggestView");
const { buildTogglesMessage } = require("../../../functions/utils/mealToggleView");

module.exports = {
    data: {
        name: "page-toggle-btn",
        dynamic: true
    },

    async execute (interaction, client) {
        const managed = getManagedMenu(interaction, client);
        if (!managed) {
            return interaction.reply({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        const { panelId, page } = parseTarget(interaction.customId, "page-toggle-btn");
        return await interaction.update(buildTogglesMessage(managed.lan, managed.menu, panelId, page));
    }
};
