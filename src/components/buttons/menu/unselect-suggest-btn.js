const { MessageFlags } = require("discord.js");
const { getManagedMenu } = require("../../../functions/utils/guildCache");
const { buildSuggestionsMessage, parseTarget } = require("../../../views/mealSuggestView");
const { refreshMenuPanel } = require("../../../views/menuPanelView");

module.exports = {
    data: {
        name: "unselect-suggest-btn",
        dynamic: true
    },

    async execute (interaction, client) {
        await interaction.deferUpdate();

        const managed = getManagedMenu(interaction, client);
        if (!managed) {
            return interaction.followUp({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        const { panelId, page, key } = parseTarget(interaction.customId, "unselect-suggest-btn");

        let done;
        try {
            done = await managed.menu.unselectSuggestion(key);
        } catch (error) {
            console.error(error);
            return interaction.followUp({ content: "❌ La suggestion n'a pas pu être retirée du menu.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.editReply(buildSuggestionsMessage(managed.lan, managed.menu, panelId, page));

        if (!done) {
            return interaction.followUp({ content: "❌ Cette suggestion n'existe plus.", flags: [MessageFlags.Ephemeral] });
        }

        // The image of the management panel shows the chosen dishes
        await refreshMenuPanel(interaction.channel, panelId, managed.lan, managed.menu);
    }
};
