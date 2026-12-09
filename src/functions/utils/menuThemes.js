const fs = require("fs");
const path = require("path");

const THEMES_PATH = path.join(__dirname, "../../../config/menuThemes.json");
const DEFAULT_THEME = "turquoise";

let cache = null;

// The JSON file is only read the first time a theme is needed, then kept in memory
function getThemes() {
    if (!cache) cache = JSON.parse(fs.readFileSync(THEMES_PATH, "utf8"));
    return cache;
}

// Theme of a key (an unknown or missing key falls back to the default theme)
function getTheme(key) {
    const themes = getThemes();
    return themes[key] ?? themes[DEFAULT_THEME];
}

function isValidTheme(key) {
    return Object.hasOwn(getThemes(), key);
}

// Themes as { value, label, emoji }, ready to build a select menu
function getThemeChoices() {
    return Object.entries(getThemes()).map(([value, theme]) => ({ value, label: theme.label, emoji: theme.emoji }));
}

module.exports = { DEFAULT_THEME, getThemes, getTheme, isValidTheme, getThemeChoices };
