const { createCanvas, registerFont } = require("canvas");
const path = require("path");
const { Lan } = require("../../class/Lan");
const { getTheme } = require("./menuThemes");

/* ---------- Settings ---------- */

const MAX_DAYS_PER_IMAGE = 10;
const DAYS_PER_ROW = 5;
const MIN_COLUMNS = Lan.DEFAULT_DAYS;

const WEEKDAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

// node-canvas only reads TTF/OTF reliably (not WOFF/WOFF2)
const fontsRoot = path.dirname(require.resolve("@expo-google-fonts/inter/package.json"));
const FONT_FILES = {
    400: "400Regular/Inter_400Regular.ttf",
    600: "600SemiBold/Inter_600SemiBold.ttf",
    700: "700Bold/Inter_700Bold.ttf",
    800: "800ExtraBold/Inter_800ExtraBold.ttf"
};
for (const [weight, file] of Object.entries(FONT_FILES)) {
    registerFont(path.join(fontsRoot, file), { family: "Inter", weight });
}

/* ---------- Data preparation ---------- */

function parseDate(str) {
    const [year, month, day] = str.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return { weekday: WEEKDAYS[date.getDay()], day, month: MONTHS[month - 1] };
}

// Group the meals by day. A disabled meal is treated as absent.
function groupByDay(meals) {
    const days = new Map();

    for (const meal of meals) {
        if (!days.has(meal.date)) {
            days.set(meal.date, { date: meal.date, midi: null, soir: null, ...parseDate(meal.date) });
        }
        if (meal.enabled !== false) days.get(meal.date)[meal.period] = meal;
    }

    return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function chunk(array, size) {
    const result = [];
    for (let i = 0; i < array.length; i += size) result.push(array.slice(i, i + size));
    return result;
}

// kind: "set" (chosen dish), "pending" (to define) or "none" (no meal)
function mealInfo(meal) {
    if (!meal) return { kind: "none", title: "—", sub: null };
    if (meal.selected?.length) return { kind: "set", title: [...meal.selected].map((dish) => dish.name).join(" + "), sub: null };

    const count = meal.suggestions?.length ?? 0;
    return {
        kind: "pending",
        title: "À définir",
        sub: count === 0 ? "Aucune suggestion" : `${count} suggestion${count > 1 ? "s" : ""}`
    };
}

function rangeLabel(days) {
    const short = (d) => `${d.weekday.slice(0, 3).toLowerCase()}. ${d.day} ${d.month}`;
    const first = days[0];
    const last = days[days.length - 1];
    return first === last ? short(first) : `${short(first)} → ${short(last)}`;
}

/* ---------- Drawing ---------- */

function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// Split a text into lines of a maximal width (adds "…" if it exceeds maxLines)
function wrapText(ctx, text, maxWidth, maxLines) {
    const lines = [];
    let current = "";

    for (const word of text.split(/\s+/)) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) current = test;
        else { if (current) lines.push(current); current = word; }
    }
    if (current) lines.push(current);

    if (lines.length > maxLines) {
        lines.length = maxLines;
        let last = lines[maxLines - 1];
        while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) last = last.slice(0, -1);
        lines[maxLines - 1] = `${last.trimEnd()}…`;
    }
    return lines;
}

function drawSun(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * r * 0.85, y + Math.sin(angle) * r * 0.85);
        ctx.lineTo(x + Math.cos(angle) * r * 1.2, y + Math.sin(angle) * r * 1.2);
        ctx.stroke();
    }
    ctx.restore();
}

function drawMoon(ctx, x, y, r, color, backgroundColor) {
    ctx.save();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = backgroundColor; ctx.beginPath(); ctx.arc(x + r * 0.5, y - r * 0.3, r * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
}

function drawPeriodIcon(ctx, period, x, y, r, color, backgroundColor) {
    if (period === "midi") drawSun(ctx, x, y, r, color);
    else drawMoon(ctx, x, y, r, color, backgroundColor);
}

// Draw one image of the menu (up to MAX_DAYS_PER_IMAGE days)
function drawMenuPage(days, { title, page, pages, theme }) {
    const colW = 300, gap = 20, pad = 48, headerH = 136, rowGap = 20, bottom = 48;
    const dayH = 84, blockH = 118, blockGap = 12, cardPad = 14; // inside a card
    const cardH = dayH + blockH * 2 + blockGap + cardPad;
    const rows = Math.ceil(days.length / DAYS_PER_ROW);
    const cols = Math.max(Math.min(days.length, DAYS_PER_ROW), MIN_COLUMNS);
    const width = pad * 2 + cols * colW + (cols - 1) * gap;
    const height = headerH + rows * cardH + (rows - 1) * rowGap + bottom;

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, width, height);

    // Header (the title is ellipsized if it could touch the page pill)
    ctx.fillStyle = theme.ink; ctx.font = "800 40px Inter";
    const [shownTitle] = wrapText(ctx, title, width - pad * 2 - (pages > 1 ? 140 : 0), 1);
    ctx.fillText(shownTitle, pad, 72);
    ctx.fillStyle = theme.slate; ctx.font = "400 18px Inter";
    ctx.fillText(`${days.length} jour${days.length > 1 ? "s" : ""} · ${rangeLabel(days)}`, pad, 102);

    if (pages > 1) {
        const label = `Page ${page}/${pages}`;
        ctx.font = "700 16px Inter";
        const w = ctx.measureText(label).width + 32;
        const x = width - pad - w;
        ctx.fillStyle = theme.accent; roundedRect(ctx, x, 42, w, 36, 18); ctx.fill();
        ctx.fillStyle = theme.onAccent; ctx.fillText(label, x + 16, 65);
    }

    // One card per day
    days.forEach((day, i) => {
        const x = pad + (i % DAYS_PER_ROW) * (colW + gap);
        const y = headerH + Math.floor(i / DAYS_PER_ROW) * (cardH + rowGap);

        ctx.save();
        ctx.shadowColor = "rgba(15,23,42,0.14)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
        ctx.fillStyle = theme.card; roundedRect(ctx, x, y, colW, cardH, 18); ctx.fill();
        ctx.restore();

        // Day number circle
        ctx.fillStyle = theme.accent; ctx.beginPath(); ctx.arc(x + 42, y + 43, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = theme.onCircle; ctx.font = "800 21px Inter"; ctx.textAlign = "center";
        ctx.fillText(String(day.day), x + 42, y + 51); ctx.textAlign = "left";
        ctx.fillStyle = theme.ink; ctx.font = "700 21px Inter"; ctx.fillText(day.weekday, x + 80, y + 40);
        ctx.fillStyle = theme.slate; ctx.font = "400 15px Inter"; ctx.fillText(day.month, x + 80, y + 61);

        // Lunch then dinner
        ["midi", "soir"].forEach((period, k) => {
            const info = mealInfo(day[period]);
            const bx = x + cardPad, by = y + dayH + k * (blockH + blockGap), bw = colW - cardPad * 2;
            const textX = bx + 18, textW = bw - 36;

            ctx.fillStyle = theme.block; roundedRect(ctx, bx, by, bw, blockH, 14); ctx.fill();

            // Period (and number of suggestions), at the top of the block
            drawPeriodIcon(ctx, period, textX + 8, by + 25, 7, theme.accentDark, theme.block);
            ctx.fillStyle = theme.accentDark; ctx.font = "700 13px Inter"; ctx.fillText(period.toUpperCase(), textX + 25, by + 30);

            if (info.sub) {
                ctx.fillStyle = theme.muted; ctx.font = "400 13px Inter";
                ctx.fillText(info.sub, textX + textW - ctx.measureText(info.sub).width, by + 30);
            }

            // Dish, vertically centered in the rest of the block
            ctx.fillStyle = info.kind === "set" ? theme.ink : info.kind === "pending" ? theme.muted : theme.none;
            ctx.font = info.kind === "none" ? "400 21px Inter" : "700 21px Inter";
            let lineHeight = 27, capHeight = 15, maxLines = 2;

            // Several dishes may not fit: use a smaller text, on one more line
            if (wrapText(ctx, info.title, textW, Infinity).length > maxLines) {
                ctx.font = "700 16px Inter";
                lineHeight = 21; capHeight = 12; maxLines = 3;
            }

            const lines = wrapText(ctx, info.title, textW, maxLines);
            const textH = capHeight + (lines.length - 1) * lineHeight;
            const firstLine = by + 76 - textH / 2 + capHeight;
            lines.forEach((line, li) => ctx.fillText(line, textX, firstLine + li * lineHeight));
        });
    });

    return canvas;
}

/* ---------- API ---------- */

// Generate the images of a LAN menu (10 days maximum per image).
// options.theme is a key of config/menuThemes.json (an unknown or missing key falls back to the default theme).
// Returns one { name, buffer } per image, in order.
function generateMenuImages(meals, { title = "Menu", theme } = {}) {
    const days = groupByDay(meals);
    if (days.length === 0) return [];

    const chosenTheme = getTheme(theme);
    const pages = chunk(days, MAX_DAYS_PER_IMAGE);

    return pages.map((pageDays, i) => ({
        name: `menu-${i + 1}.png`,
        buffer: drawMenuPage(pageDays, { title, page: i + 1, pages: pages.length, theme: chosenTheme }).toBuffer("image/png")
    }));
}

module.exports = { generateMenuImages };
