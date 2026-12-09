const { MessageFlags } = require("discord.js");
const { getManagedMenu } = require("../../../functions/utils/mealSuggestView");
const { buildTogglesMessage } = require("../../../functions/utils/mealToggleView");

module.exports = {
    data: {
        name: "toggle-meal-btn"
    },

    async execute (interaction, client) {
        const managed = getManagedMenu(interaction, client);
        if (!managed) {
            return interaction.reply({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        const message = buildTogglesMessage(managed.lan, managed.menu, interaction.message.id);
        return await interaction.reply({ ...message, flags: [...message.flags, MessageFlags.Ephemeral] });
    }
};
