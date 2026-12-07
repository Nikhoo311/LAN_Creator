const mongoose = require("mongoose");
const { IngredientSchema } = require("./recipe");

const CatalogSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  ingredients: { type: [IngredientSchema], default: [] }
});

CatalogSchema.index({ guildId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("catalogs", CatalogSchema);