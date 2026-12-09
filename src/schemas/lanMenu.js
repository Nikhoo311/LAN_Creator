const mongoose = require("mongoose");
const { RecipeSchema } = require("./recipe");

const MealSchema = new mongoose.Schema({
  date: { type: String, required: true },                          // "YYYY-MM-DD"
  period: { type: String, enum: ["midi", "soir"], required: true },
  enabled: { type: Boolean, default: true },
  selected: { type: [RecipeSchema], default: [] },                 // plats retenus
  suggestions: [{
    userId: { type: String, required: true },
    recipe: { type: RecipeSchema, required: true }
  }]
}, { _id: false });

const LanMenuSchema = new mongoose.Schema({
  lanId: { type: mongoose.Schema.Types.ObjectId, ref: "lans", required: true, unique: true },
  theme: { type: String, default: "turquoise" },
  infoMessageId: { type: String, default: null },                  // message du menu dans "informations"
  meals: { type: [MealSchema], default: [] }
});

module.exports = mongoose.model("lanmenus", LanMenuSchema);