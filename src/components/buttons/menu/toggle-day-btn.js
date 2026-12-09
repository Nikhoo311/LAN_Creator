const { MessageFlags } = require("discord.js");
const { getManagedMenu, refreshMenuPanel } = require("../../../functions/utils/mealSuggestView");
const { buildTogglesMessage, parseToggle } = require("../../../functions/utils/mealToggleView");

module.exports = {
    data: {
        name: "toggle-day-btn",
        dynamic: true
    },

    async execute (interaction, client) {
        await interaction.deferUpdate();

        const managed = getManagedMenu(interaction, client);
        if (!managed) {
            return interaction.followUp({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        const { panelId, page, date, periods, enabled } = parseToggle(interaction.customId);

        try {
            await managed.menu.setMealsEnabled(date, periods, enabled);
        } catch (error) {
            console.error(error);
            return interaction.followUp({ content: "❌ Le repas n'a pas pu être modifié.", flags: [MessageFlags.Ephemeral] });
        }

        await interaction.editReply(buildTogglesMessage(managed.lan, managed.menu, panelId, page));
        await refreshMenuPanel(interaction.channel, panelId, managed.lan, managed.menu);
    }
};
