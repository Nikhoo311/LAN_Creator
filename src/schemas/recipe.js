const mongoose = require("mongoose");

const UNITS = ["g", "kg", "ml", "cl", "l", "pièce"];
const AISLES = ["Frais", "Fruits et légumes", "Féculents", "Boissons", "Snacks", "Autre"];

const IngredientSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 0 },   // pour 1 personne
  unit: { type: String, required: true, enum: UNITS },
  aisle: { type: String, enum: AISLES, default: "Autre" }
}, { _id: false });

const RecipeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  ingredients: { type: [IngredientSchema], default: [] }
}, { _id: false });

module.exports = { IngredientSchema, RecipeSchema, UNITS, AISLES };