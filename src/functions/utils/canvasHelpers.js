const { registerFont } = require("canvas");
const path = require("path");

// Fonts used by the images of the bot (node-canvas only reads TTF/OTF reliably, not WOFF/WOFF2)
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

// Anton, for the big numbers of the statistics
registerFont(path.join(path.dirname(require.resolve("@expo-google-fonts/anton/package.json")), "400Regular/Anton_400Regular.ttf"), { family: "Anton" });

function roundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

module.exports = { roundedRect };
