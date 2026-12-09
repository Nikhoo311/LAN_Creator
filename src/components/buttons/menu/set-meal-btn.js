const { MessageFlags } = require("discord.js");
const { getManagedMenu } = require("../../../functions/utils/guildCache");
const { buildSuggestionsMessage } = require("../../../views/mealSuggestView");

module.exports = {
    data: {
        name: "set-meal-btn"
    },

    async execute (interaction, client) {
        const managed = getManagedMenu(interaction, client);
        if (!managed) {
            return interaction.reply({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        const message = buildSuggestionsMessage(managed.lan, managed.menu, interaction.message.id);
        return await interaction.reply({ ...message, flags: [...message.flags, MessageFlags.Ephemeral] });
    }
};
