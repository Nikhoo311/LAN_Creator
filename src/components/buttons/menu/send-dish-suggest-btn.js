const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const { getLanByInfoChannel } = require("../../../functions/utils/guildCache");
const { showLanSuggestModal } = require("../../../functions/utils/lanSuggestModal");

module.exports = {
    data: {
        name: "send-dish-suggest-btn"
    },
    async execute (interaction, client) {
        // In the "informations" channel of a LAN, the dish is suggested for a meal of this LAN.
        // Anywhere else, it is suggested for the catalog of the guild.
        const lan = getLanByInfoChannel(client, interaction.channelId);
        if (lan) return await showLanSuggestModal(interaction, client, lan);

        const modal = new ModalBuilder()
            .setCustomId("dish-suggest-modal")
            .setTitle("Suggestion de plat");

        const nameInput = new TextInputBuilder()
            .setCustomId("dish_name")
            .setPlaceholder("Ex: Pizza Margherita")
            .setRequired(true)
            .setStyle(TextInputStyle.Short)
            .setMaxLength(100);

        const nameLabel = new LabelBuilder()
            .setTextInputComponent(nameInput)
            .setLabel("Nom du plat");

        modal.addLabelComponents(nameLabel);
        return await interaction.showModal(modal);
    }
};
