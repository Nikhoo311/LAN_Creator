const { createCanvas, loadImage } = require("canvas");
const { roundedRect } = require("./canvasHelpers");
const { getTheme } = require("./menuThemes");

/* ---------- Settings ---------- */

const BACKGROUND = "#07070f";
const INK = "#ffffff";
const SOFT = "rgba(226,232,240,0.72)";
const FAINT = "rgba(226,232,240,0.5)";

// Aurora used when the theme has no color to light it (black accent, like "Épuré")
const DEFAULT_PALETTE = { glows: ["#2dd4bf", "#a855f7", "#ec4899"], gradient: ["#5eead4", "#c084fc"], accent: "#5eead4" };

const AWARDS = {
    voice: { title: "Champion du vocal", detail: (award) => `${formatDuration(award.minutes)} en vocal` },
    nightOwl: { title: "Couche-tard", detail: (award) => `encore là à ${formatHour(award.at)}` },
    gamer: { title: "Plus gros joueur", detail: (award) => `${formatDuration(award.minutes)} de jeu` },
    allRounder: { title: "Touche-à-tout", detail: (award) => `${award.count} jeux différents` }
};

const STICKER_ANGLES = [-0.04, 0.035, -0.025, 0.04];

/* ---------- Formatting ---------- */

// 45 → "45 min", 125 → "2 h 05", 120 → "2 h"
function formatDuration(minutes) {
    if (minutes < 60) return `${minutes} min`;
    const rest = minutes % 60;
    return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, "0")}` : ""}`;
}

// Big number of the images: 45 → "45 MIN", 125 → "2 H"
const formatBig = (minutes) => (minutes < 60 ? `${minutes} MIN` : `${Math.floor(minutes / 60)} H`);

// 4:12 → "4 h 12"
const formatHour = (date) => `${date.getHours()} h ${String(date.getMinutes()).padStart(2, "0")}`;

const formatDay = (date) => date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const plural = (count, word) => `${count} ${word}${count > 1 ? "s" : ""}`;

function datesLabel(startedAt, endedAt) {
    if (!endedAt || startedAt.toDateString() === endedAt.toDateString()) return formatDay(startedAt);
    return `${startedAt.getDate()} → ${formatDay(endedAt)}`;
}

/* ---------- Colors ---------- */

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (hex) => toRgb(hex).reduce((total, value, i) => total + (value / 255) * [0.2126, 0.7152, 0.0722][i], 0);
const lighten = (hex, amount) => `#${toRgb(hex).map((value) => Math.round(value + (255 - value) * amount).toString(16).padStart(2, "0")).join("")}`;

/**
 * Colors of the images, taken from a menu theme: its accent lights the aurora, the background stays dark.
 * The texts use a lighter version of the accent, readable on the dark background.
 * @param {string|null} themeKey - Key of a theme of config/menuThemes.json
 */
function getPalette(themeKey) {
    const theme = getTheme(themeKey);
    if (luminance(theme.accent) < 0.2) return DEFAULT_PALETTE;

    return {
        glows: [theme.accent, theme.accentDark, theme.accent],
        gradient: [lighten(theme.accent, 0.15), lighten(theme.accent, 0.6)],
        accent: lighten(theme.accent, 0.45)
    };
}

/* ---------- Drawing ---------- */

// Cut a text with "…" so it fits in a width
function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let cut = text;
    while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
}

// Biggest font size (down to a minimum) at which a text fits in a width
function fitFontSize(ctx, text, family, size, minSize, maxWidth) {
    ctx.font = `${size}px ${family}`;
    while (size > minSize && ctx.measureText(text).width > maxWidth) ctx.font = `${--size}px ${family}`;
    return size;
}

function drawText(ctx, text, x, y, { font, color, maxWidth = Infinity, align = "left" }) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(fitText(ctx, text, maxWidth), x, y);
    ctx.textAlign = "left";
}

// Dark background lit by three glows of the palette
function drawBackground(ctx, width, height, palette) {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, width, height);

    const glows = [[0.1, 0.05, 0.55], [0.95, 0.3, 0.5], [0.45, 1.1, 0.6]];
    glows.forEach(([x, y, radius], i) => {
        const gradient = ctx.createRadialGradient(x * width, y * height, 0, x * width, y * height, radius * width);
        gradient.addColorStop(0, `${palette.glows[i]}8c`);
        gradient.addColorStop(1, "rgba(7,7,15,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    });
}

// Frosted glass card
function drawGlass(ctx, x, y, w, h, r = 24) {
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    roundedRect(ctx, x, y, w, h, r);
    ctx.fill();

    const shine = ctx.createLinearGradient(x, y, x, y + h);
    shine.addColorStop(0, "rgba(255,255,255,0.12)");
    shine.addColorStop(0.45, "rgba(255,255,255,0)");
    ctx.fillStyle = shine;
    roundedRect(ctx, x, y, w, h, r);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 1.5;
    roundedRect(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r);
    ctx.stroke();
}

// Giant number filled with the gradient of the palette
function drawBigNumber(ctx, text, x, y, size, palette, maxWidth) {
    ctx.font = `${size}px Anton`;
    const width = Math.min(ctx.measureText(text).width, maxWidth);
    const gradient = ctx.createLinearGradient(x, y - size, x + width, y);
    gradient.addColorStop(0, palette.gradient[0]);
    gradient.addColorStop(1, palette.gradient[1]);
    drawText(ctx, text, x, y, { font: `${size}px Anton`, color: gradient, maxWidth });
}

// Award shown as a glass sticker, slightly turned
function drawSticker(ctx, x, y, angle, { label, name, detail }, palette) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    drawGlass(ctx, 0, 0, 250, 108, 22);
    drawText(ctx, label.toUpperCase(), 20, 32, { font: "800 13px Inter", color: palette.accent, maxWidth: 214 });
    drawText(ctx, name, 20, 70, { font: `${fitFontSize(ctx, name, "Anton", 30, 22, 214)}px Anton`, color: INK, maxWidth: 214 });
    drawText(ctx, detail, 20, 94, { font: "600 14px Inter", color: SOFT, maxWidth: 214 });
    ctx.restore();
}

async function loadAvatar(url) {
    if (!url) return null;
    try {
        return await loadImage(url);
    } catch {
        return null;
    }
}

// Round avatar with a light ring, or the first letter of the name if there is no picture
function drawAvatar(ctx, image, name, x, y, size, palette) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    if (image) {
        ctx.drawImage(image, x, y, size, size);
    } else {
        ctx.fillStyle = palette.glows[1];
        ctx.fillRect(x, y, size, size);
        drawText(ctx, (name.trim()[0] ?? "?").toUpperCase(), x + size / 2, y + size * 0.68, { font: `${Math.round(size * 0.5)}px Anton`, color: INK, align: "center" });
    }
    ctx.restore();

    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2 + 1.5, 0, Math.PI * 2);
    ctx.stroke();
}

/* ---------- API ---------- */

/**
 * Draw the recap of a LAN
 * @param {ReturnType<import("../../class/Stat")["prototype"]["getSummary"]>} summary - Numbers of the LAN
 * @param {object} lan
 * @param {string} lan.name - Name of the LAN
 * @param {Date} lan.startedAt
 * @param {Date|null} lan.endedAt
 * @param {boolean} lan.live - True while the LAN is in progress
 * @param {Map<string, { name: string, avatarUrl: string|null }>} players - Name of the winners of the awards
 * @param {string|null} themeKey - Theme of the menu of the LAN
 * @returns {Promise<Buffer>} PNG image
 */
async function generateRecapImage(summary, { name, startedAt, endedAt, live }, players, themeKey) {
    const W = 1200, H = 800, P = 56;
    const palette = getPalette(themeKey);
    const { totals, games, awards } = summary;

    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");
    drawBackground(ctx, W, H, palette);

    // Voice time, as the headline
    // The name of the LAN is cut if needed, never the state
    const state = ` · ${live ? "EN DIRECT" : "RÉCAP"}`;
    ctx.font = "800 17px Inter";
    drawText(ctx, `${fitText(ctx, name.toUpperCase(), 540 - ctx.measureText(state).width)}${state}`, P, 76, { font: "800 17px Inter", color: SOFT });
    drawText(ctx, "ENSEMBLE, VOUS AVEZ PASSÉ", P, 146, { font: "38px Anton", color: INK });
    drawBigNumber(ctx, formatBig(totals.voiceMinutes), P - 6, 350, 200, palette, 560);
    drawText(ctx, "EN VOCAL", P, 408, { font: "52px Anton", color: INK });
    drawText(ctx, `et ${formatDuration(totals.gameMinutes)} à jouer · jusqu'à ${totals.peak.count} en même temps`, P, 450, { font: "600 21px Inter", color: SOFT, maxWidth: 560 });

    // Game of the LAN, then the next ones
    const cardX = 640, cardW = W - P - cardX;
    drawGlass(ctx, cardX, 96, cardW, 380, 28);
    drawText(ctx, "LE JEU DE LA LAN", cardX + 32, 142, { font: "800 15px Inter", color: SOFT });

    const [top, ...others] = games;
    if (top) {
        const topName = top.name.toUpperCase();
        drawText(ctx, topName, cardX + 30, 214, { font: `${fitFontSize(ctx, topName, "Anton", 64, 40, cardW - 60)}px Anton`, color: INK, maxWidth: cardW - 60 });
        drawText(ctx, `${formatDuration(top.minutes)} · ${plural(top.players, "joueur")}`, cardX + 32, 250, { font: "700 20px Inter", color: palette.accent });
        others.slice(0, 4).forEach((game, i) => {
            const y = 304 + i * 40;
            drawText(ctx, String(i + 2), cardX + 32, y, { font: "24px Anton", color: palette.accent });
            drawText(ctx, game.name, cardX + 64, y, { font: "700 19px Inter", color: INK, maxWidth: cardW - 190 });
            drawText(ctx, formatDuration(game.minutes), cardX + cardW - 32, y, { font: "600 17px Inter", color: SOFT, align: "right" });
        });
    } else {
        drawText(ctx, "Aucun jeu détecté", cardX + 32, 214, { font: "700 24px Inter", color: SOFT });
    }

    // Awards
    drawText(ctx, "LES TITRES", P, 540, { font: "800 15px Inter", color: SOFT });
    if (!awards.length) {
        drawText(ctx, "Aucun titre pour le moment", P, 590, { font: "600 20px Inter", color: SOFT });
    }
    awards.forEach((award, i) => drawSticker(ctx, P + i * 275, 572 + (i % 2) * 34, STICKER_ANGLES[i], {
        label: AWARDS[award.key].title,
        name: players.get(award.userId)?.name ?? "Joueur inconnu",
        detail: AWARDS[award.key].detail(award)
    }, palette));

    drawText(ctx, datesLabel(startedAt, endedAt), W - P, H - 30, { font: "600 15px Inter", color: FAINT, align: "right" });

    return canvas.toBuffer("image/png");
}

/**
 * Draw the statistics of one participant (same size and layout as the recap of the LAN)
 * @param {ReturnType<import("../../class/Stat")["prototype"]["getPlayer"]>} player - Numbers of the participant
 * @param {object} info
 * @param {string} info.lanName - Name of the LAN
 * @param {string} info.name - Name of the participant
 * @param {string|null} info.avatarUrl - Avatar of the participant
 * @param {string|null} themeKey - Theme of the menu of the LAN
 * @returns {Promise<Buffer>} PNG image
 */
async function generatePlayerImage(player, { lanName, name, avatarUrl }, themeKey) {
    const W = 1200, H = 800, P = 56;
    const palette = getPalette(themeKey);
    const { games, awards } = player;

    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");
    drawBackground(ctx, W, H, palette);

    // Avatar, with the name of the LAN and of the participant centered next to it
    const avatarY = 40, avatarSize = 92;
    drawAvatar(ctx, await loadAvatar(avatarUrl), name, P, avatarY, avatarSize, palette);
    drawText(ctx, `${lanName.toUpperCase()} · TA LAN EN CHIFFRES`, P + 116, avatarY + 34, { font: "800 15px Inter", color: SOFT, maxWidth: 440 });
    drawText(ctx, name.toUpperCase(), P + 114, avatarY + 80, { font: `${fitFontSize(ctx, name.toUpperCase(), "Anton", 42, 28, 440)}px Anton`, color: INK, maxWidth: 440 });

    // Voice time, as the headline
    drawBigNumber(ctx, formatBig(player.voiceMinutes), P - 6, 350, 200, palette, 560);
    drawText(ctx, "AVEC LES AUTRES EN VOCAL", P, 408, { font: "48px Anton", color: INK, maxWidth: 560 });
    drawText(ctx, `et ${formatDuration(player.gameMinutes)} à jouer · ${games.length} ${games.length > 1 ? "jeux lancés" : "jeu lancé"}`, P, 450, { font: "600 21px Inter", color: SOFT, maxWidth: 560 });

    // Favorite game, then the next ones
    const cardX = 640, cardW = W - P - cardX;
    drawGlass(ctx, cardX, 96, cardW, 380, 28);
    drawText(ctx, "TON JEU N°1", cardX + 32, 142, { font: "800 15px Inter", color: SOFT });

    const [top, ...others] = games;
    if (top) {
        const topName = top.name.toUpperCase();
        drawText(ctx, topName, cardX + 30, 214, { font: `${fitFontSize(ctx, topName, "Anton", 64, 40, cardW - 60)}px Anton`, color: INK, maxWidth: cardW - 60 });
        drawText(ctx, formatDuration(top.minutes), cardX + 32, 250, { font: "700 20px Inter", color: palette.accent });
        others.slice(0, 4).forEach((game, i) => {
            const y = 304 + i * 40;
            drawText(ctx, String(i + 2), cardX + 32, y, { font: "24px Anton", color: palette.accent });
            drawText(ctx, game.name, cardX + 64, y, { font: "700 19px Inter", color: INK, maxWidth: cardW - 190 });
            drawText(ctx, formatDuration(game.minutes), cardX + cardW - 32, y, { font: "600 17px Inter", color: SOFT, align: "right" });
        });
    } else {
        drawText(ctx, "Aucun jeu détecté", cardX + 32, 214, { font: "700 24px Inter", color: SOFT });
    }

    // Awards won by the participant
    drawText(ctx, awards.length > 1 ? "TES TITRES" : "TON TITRE", P, 540, { font: "800 15px Inter", color: SOFT });
    if (!awards.length) {
        drawText(ctx, "Aucun titre pour le moment", P, 590, { font: "600 20px Inter", color: SOFT });
    }
    awards.forEach((award, i) => drawSticker(ctx, P + i * 275, 572 + (i % 2) * 34, STICKER_ANGLES[i], {
        label: "Titre",
        name: AWARDS[award.key].title,
        detail: AWARDS[award.key].detail(award)
    }, palette));

    return canvas.toBuffer("image/png");
}

module.exports = { generateRecapImage, generatePlayerImage };
