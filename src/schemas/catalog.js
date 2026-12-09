const mongoose = require("mongoose");
const { RecipeSchema } = require("./recipe");

const CatalogSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  recipes: { type: [RecipeSchema], default: [] }
});

CatalogSchema.index({ guildId: 1 }, { unique: true });

module.exports = mongoose.model("catalogs", CatalogSchema);