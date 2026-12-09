const { MessageFlags } = require("discord.js");
const Catalog = require("../../../class/Catalog");

module.exports = {
    data: {
        name: "dish-suggest-modal"
    },
    async execute (interaction, client) {
        const name = interaction.fields.getTextInputValue("dish_name").trim();

        if (!name) {
            return await interaction.reply({ content: "❌ Le nom du plat est obligatoire.", flags: [MessageFlags.Ephemeral] });
        }

        if (name.length < 2) {
            return await interaction.reply({ content: "❌ Le nom du plat doit contenir au moins 2 caractères.", flags: [MessageFlags.Ephemeral] });
        }

        let catalog = client.catalogs.get(interaction.guildId);
        if (!catalog) {
            catalog = await Catalog.create(interaction.guildId);
        }

        // Vérifier si le plat existe déjà
        if (catalog.recipes.some(r => r.name.toLowerCase() === name.toLowerCase())) {
            return await interaction.reply({
                content: `❌ Un plat nommé \`${name}\` existe déjà dans le catalogue.`,
                flags: [MessageFlags.Ephemeral]
            });
        }

        // Ajouter la recette au catalogue (sans ingrédients)
        await catalog.addRecipe({ name });
        client.catalogs.set(interaction.guildId, catalog);

        return await interaction.reply({
            content: `✅ Le plat \`${name}\` a été ajouté au catalogue !`,
            flags: [MessageFlags.Ephemeral]
        });
    }
};
