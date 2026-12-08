const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");

module.exports = {
    data: {
        name: "send-dish-suggest-btn"
    },
    async execute (interaction, client) {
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
