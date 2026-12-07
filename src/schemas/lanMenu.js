const mongoose = require("mongoose");
const { RecipeSchema } = require("./recipe");

const MealSchema = new mongoose.Schema({
  date: { type: String, required: true },                          // "YYYY-MM-DD"
  period: { type: String, enum: ["midi", "soir"], required: true },
  enabled: { type: Boolean, default: true },
  selected: { type: RecipeSchema, default: null },                 // plat retenu
  suggestions: [{
    userId: { type: String, required: true },
    recipe: { type: RecipeSchema, required: true }
  }]
}, { _id: false });

const LanMenuSchema = new mongoose.Schema({
  lanId: { type: mongoose.Schema.Types.ObjectId, ref: "lans", required: true, unique: true },
  theme: { type: String, default: "turquoise" },
  meals: { type: [MealSchema], default: [] }
});

module.exports = mongoose.model("lanmenus", LanMenuSchema);