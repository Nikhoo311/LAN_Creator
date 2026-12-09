const { ContainerBuilder, TextDisplayBuilder, MessageFlags, escapeMarkdown, resolveColor } = require("discord.js");
const dayjs = require("dayjs");
const { color } = require("../../../../config/config.json");
const { getLanByInfoChannel } = require("../../../functions/utils/guildCache");

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

module.exports = {
    data: {
        name: "lan-dish-suggest-modal"
    },
    async execute (interaction, client) {
        // The modal is opened from the menu message or from the catalog: acknowledge it, then answer with ephemeral follow-ups
        await interaction.deferUpdate();
        const answer = (content, accentColor = color.red) => interaction.followUp({
            components: [
                new ContainerBuilder()
                    .setAccentColor(resolveColor(accentColor))
                    .addTextDisplayComponents(new TextDisplayBuilder({ content }))
            ],
            flags: [MessageFlags.Ephemeral, MessageFlags.IsComponentsV2]
        });

        const name = interaction.fields.getTextInputValue("dish_name").trim();
        const [date] = interaction.fields.getStringSelectValues("meal_date");   // "2026-12-18"
        const periods = interaction.fields.getCheckboxGroup("meal_periods");    // ["midi"], ["soir"] or ["midi", "soir"]

        if (name.length < 2) {
            return await answer("❌ Le nom du plat doit contenir au moins 2 caractères.");
        }

        const lan = getLanByInfoChannel(client, interaction.channelId);
        const menu = lan && client.lansMenus.get(lan.id);
        if (!menu) {
            return await answer("❌ Le menu de cette LAN est introuvable.");
        }

        // The user may have left the LAN since the modal was opened
        if (!lan.isParticipant(interaction.user.id)) {
            return await interaction.followUp({ content: lan.getNotParticipantMessage(), flags: [MessageFlags.Ephemeral] });
        }

        // The modal may have been opened before midnight
        if (date < dayjs().format("YYYY-MM-DD")) {
            return await answer("❌ Ce jour est déjà passé.");
        }

        const added = [];
        const errors = [];

        for (const period of periods) {
            const meal = menu.meals.find((m) => m.date === date && m.period === period);

            if (!meal || !meal.enabled) {
                errors.push(`❌ **${capitalize(period)}** : aucun repas n'est prévu à ce moment-là.`);
                continue;
            }

            if (meal.suggestions?.some((s) => s.recipe.name.toLowerCase() === name.toLowerCase())) {
                errors.push(`❌ **${capitalize(period)}** : ce plat a déjà été proposé.`);
                continue;
            }

            try {
                await menu.addSuggestion(date, period, interaction.user.id, { name });
                added.push(period);
            } catch (error) {
                console.error(error);
                errors.push(`❌ **${capitalize(period)}** : la proposition n'a pas pu être enregistrée.`);
            }
        }

        const day = new Date(`${date}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
        const message = [
            added.length ? "### ✅ Proposition enregistrée !" : "### ❌ Proposition non enregistrée",
            `> 🍽️ **${escapeMarkdown(name)}**`,
            `> 📅 ${capitalize([day, added.join(" et ")].filter(Boolean).join(" · "))}`,
            ...errors
        ];

        return await answer(message.join("\n"), added.length ? color.green : color.red);
    }
};
