const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, CheckboxGroupBuilder, CheckboxGroupOptionBuilder, MessageFlags } = require("discord.js");
const dayjs = require("dayjs");

const MAX_SELECT_OPTIONS = 25;

/**
 * Show the modal used to suggest a dish for a meal of a LAN
 * @param {import("discord.js").MessageComponentInteraction} interaction
 * @param {import("discord.js").Client} client
 * @param {import("../../class/Lan").Lan} lan
 * @param {string|null} dishName - Dish already written in the modal (chosen in the catalog)
 */
async function showLanSuggestModal(interaction, client, lan, dishName = null) {
    if (!lan.isParticipant(interaction.user.id)) {
        return interaction.reply({ content: lan.getNotParticipantMessage(), flags: [MessageFlags.Ephemeral] });
    }

    const menu = client.lansMenus.get(lan.id);
    if (!menu) {
        return interaction.reply({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
    }

    // One option per upcoming day that has an enabled meal. A select holds 25 options at most:
    // past days are hidden, so the list moves forward with the LAN.
    const today = dayjs().format("YYYY-MM-DD");
    const dates = [...new Set(menu.meals.filter((meal) => meal.enabled && meal.date >= today).map((meal) => meal.date))].sort();
    if (!dates.length) {
        return interaction.reply({ content: "❌ Aucun repas à venir pour cette LAN.", flags: [MessageFlags.Ephemeral] });
    }

    const nameInput = new TextInputBuilder()
        .setCustomId("dish_name")
        .setPlaceholder("Ex: Pizza Margherita")
        .setRequired(true)
        .setStyle(TextInputStyle.Short)
        .setMaxLength(100);

    if (dishName) nameInput.setValue(dishName);

    const dateSelect = new StringSelectMenuBuilder()
        .setCustomId("meal_date")
        .setPlaceholder("Choisir le jour")
        .setRequired(true)
        .setOptions(dates.slice(0, MAX_SELECT_OPTIONS).map((date) =>
            new StringSelectMenuOptionBuilder()
                .setLabel(new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }))
                .setValue(date)
        ));

    const periodGroup = new CheckboxGroupBuilder()
        .setCustomId("meal_periods")
        .setMinValues(1)
        .setMaxValues(2)
        .setRequired(true)
        .addOptions(
            new CheckboxGroupOptionBuilder().setLabel("Midi").setValue("midi"),
            new CheckboxGroupOptionBuilder().setLabel("Soir").setValue("soir")
        );

    const modal = new ModalBuilder()
        .setCustomId("lan-dish-suggest-modal")
        .setTitle("Proposer un plat pour la LAN")
        .addLabelComponents(
            new LabelBuilder().setLabel("Nom du plat").setTextInputComponent(nameInput),
            new LabelBuilder().setLabel("Jour").setStringSelectMenuComponent(dateSelect),
            new LabelBuilder().setLabel("Repas concerné(s)").setCheckboxGroupComponent(periodGroup)
        );

    return interaction.showModal(modal);
}

module.exports = { showLanSuggestModal };
