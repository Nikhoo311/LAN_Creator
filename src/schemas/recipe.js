const mongoose = require("mongoose");

const RecipeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true }
}, { _id: false });

module.exports = { RecipeSchema };