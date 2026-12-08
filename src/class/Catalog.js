const catalogModel = require("../schemas/catalog");

/**
 * @typedef {Object} Recipe
 * @property {string} name - Dish name
 */

class Catalog {
    static model = catalogModel;
    static ITEMS_PER_PAGE = 10;

    /**
     * The catalog of a guild
     * @param {string} guildId - Id of the guild this catalog belongs to
     * @param {Array<Recipe>} recipes - Recipes in the catalog
     * @param {string|null} id - Id of the catalog in database
     */
    constructor(guildId, recipes = [], id = null) {
        this.id = id;
        this.guildId = guildId;
        this.recipes = recipes;
    }

    /**
     * Get the catalog of a guild
     * @param {string} guildId - Id of the guild
     * @returns {Promise<Catalog|null>} The catalog, or null if the guild has none
     */
    static async fromGuildId(guildId) {
        const doc = await Catalog.model.findOne({ guildId });
        if (!doc) return null;

        return new Catalog(guildId, doc.recipes, doc._id.toString());
    }

    /**
     * Create a catalog for a guild
     * @param {string} guildId - Id of the guild
     * @returns {Promise<Catalog>}
     */
    static async create(guildId, name) {
        const doc = await Catalog.model.create({ guildId, name, recipes: [] });
        return new Catalog(guildId, [], doc._id.toString());
    }

    /**
     * Add a recipe to the catalog
     * @param {Recipe} recipe - The recipe to add
     * @returns {Promise<void>}
     */
    async addRecipe(recipe) {
        this.recipes.push(recipe);
        await Catalog.model.findByIdAndUpdate(this.id, { recipes: this.recipes });
    }

    /**
     * Remove a recipe from the catalog by name
     * @param {string} recipeName - Name of the recipe to remove
     * @returns {Promise<boolean>} True if removed, false if not found
     */
    async removeRecipe(recipeName) {
        const index = this.recipes.findIndex(r => r.name === recipeName);
        if (index === -1) return false;

        this.recipes.splice(index, 1);
        await Catalog.model.findByIdAndUpdate(this.id, { recipes: this.recipes });
        return true;
    }

    /**
     * Get recipes for a specific page
     * @param {number} page - Page number (1-indexed)
     * @returns {Array<Recipe>} Recipes for the page
     */
    getRecipesForPage(page) {
        const start = (page - 1) * Catalog.ITEMS_PER_PAGE;
        const end = start + Catalog.ITEMS_PER_PAGE;
        return this.recipes.slice(start, end);
    }

    /**
     * Get the total number of pages
     * @returns {number} Number of pages
     */
    getTotalPages() {
        return Math.ceil(this.recipes.length / Catalog.ITEMS_PER_PAGE);
    }
}

module.exports = Catalog;
