const mongoose = require("mongoose");

const PlayerGameSchema = new mongoose.Schema({
  name: { type: String, required: true },
  minutes: { type: Number, default: 0 }
}, { _id: false });

// What a participant did during the LAN
const PlayerStatsSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  voiceMinutes: { type: Number, default: 0 },                      // temps dans les vocaux de la LAN
  games: { type: [PlayerGameSchema], default: [] }                 // temps passé sur chaque jeu
}, { _id: false });

// Kept once the LAN is archived, for the recaps of the year: it holds everything needed, as the LAN itself is deleted.
// Deleted with the LAN when the LAN is deleted.
const LanStatsSchema = new mongoose.Schema({
  lanId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true }, // identifiant, encore utilisé par le bouton "Mes stats"
  lanName: { type: String, required: true },
  guildId: { type: String, required: true },
  photosChannelId: { type: String, default: null },               // salon "photos", conservé sur Discord après l'archivage
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, default: null },
  participants: { type: [String], default: [] },                   // ids Discord des inscrits
  theme: { type: String, default: null },                          // thème du menu, repris par les images des stats

  players: { type: [PlayerStatsSchema], default: [] },

  // Most participants in voice at the same time
  peak: {
    count: { type: Number, default: 0 },
    at: { type: Date, default: null }
  },

  // Participant still in voice the latest at night (between midnight and 6 am)
  nightOwl: {
    userId: { type: String, default: null },
    at: { type: Date, default: null }
  }
}, { timestamps: true });

module.exports = mongoose.model("lan_stats", LanStatsSchema);
