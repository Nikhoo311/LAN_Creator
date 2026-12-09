const { ActivityType } = require("discord.js");

const ROTATION_DELAY = 20 * 1000;
const MAX_LENGTH = 128; // longest custom status allowed by Discord

// Funny lines, picked depending on what is happening
const LINES = {
    idle: [
        "💤 En veille jusqu'à la prochaine LAN",
        "🧹 Range les câbles de la dernière LAN",
        "🍕 Rêve déjà des pizzas de la prochaine LAN",
        "🖱️ Dépoussière les souris",
        "📅 Aucune LAN prévue… pour l'instant"
    ],
    // Only the day before a LAN
    dayBefore: [
        "😴 Dernières nuits de sommeil avant la LAN",
        "📦 Les PC font leurs valises",
        "🎯 Échauffement des réflexes en cours",
        "🔥 Le hype monte…",
        "🧃 Le frigo se prépare…"
    ],
    live: [
        "☕ Le café coule à flots",
        "🎧 Écoute les cris de victoire",
        "🧂 Du sel détecté dans le vocal",
        "🍕 Livraison de pizzas en approche"
    ],
    night: [
        "🌙 Qui a dit que dormir était obligatoire ?",
        "🦉 Encore debout ? Respect.",
        "🥱 Le soleil se lève bientôt…"
    ]
};

const plural = (count, word) => `${count} ${word}${count > 1 ? "s" : ""}`;

function whenLabel(daysBefore) {
    if (daysBefore === 0) return "aujourd'hui";
    if (daysBefore === 1) return "demain";
    return `dans ${daysBefore} jours`;
}

/**
 * Every status that fits the current situation of the LANs: useful information, and funny lines
 * @param {import("discord.js").Collection<string, import("../../class/Lan").Lan>} lans
 * @param {Date} now
 * @returns {{ info: Array<string>, fun: Array<string> }}
 */
function getPresenceLines(lans, now = new Date()) {
    const withProgress = [...lans.values()].map((lan) => ({ lan, progress: lan.getProgress(now) }));
    const live = withProgress.filter(({ progress }) => progress.status === "live");
    const upcoming = withProgress
        .filter(({ progress }) => progress.status === "upcoming")
        .sort((a, b) => a.lan.startedAt - b.lan.startedAt);

    const info = [];
    const fun = [];

    // LANs in progress
    for (const { lan, progress } of live) {
        const days = progress.totalDays ? `jour ${progress.day}/${progress.totalDays}` : `jour ${progress.day}`;
        info.push(`🎮 ${lan.name} · ${days}`);
    }

    if (live.length) {
        // One total for all the LANs in progress (a player in two LANs is counted once)
        const players = new Set(live.flatMap(({ lan }) => lan.participants)).size;
        if (players) info.push(`👥 ${plural(players, "joueur")} en pleine LAN`);

        const hour = now.getHours();
        fun.push(...LINES.live, ...(hour < 6 ? LINES.night : []));
    }

    // Next LAN
    if (upcoming.length) {
        const { lan, progress } = upcoming[0];
        const sameDay = upcoming.filter((next) => next.progress.daysBefore === progress.daysBefore);

        // Several LANs start the same day: only the number of LANs is shown (see below)
        if (sameDay.length === 1) {
            info.push(`⏳ ${lan.name} ${whenLabel(progress.daysBefore)}`);
            info.push(lan.participants.length
                ? `👥 ${plural(lan.participants.length, "inscrit")} pour ${lan.name}`
                : `👀 Personne d'inscrit pour ${lan.name}… pour l'instant`);
        }

        if (!live.length && progress.daysBefore === 1) fun.push(...LINES.dayBefore);
    }

    // Overall numbers, only when they say more than the lines above
    if (lans.size > 1) {
        const players = new Set([...lans.values()].flatMap((lan) => lan.participants)).size;
        info.push(`📊 ${plural(lans.size, "LAN")} au programme`);
        if (players) info.push(`🕹️ ${plural(players, "joueur")} ${players > 1 ? "inscrits" : "inscrit"} au total`);
    }

    if (!live.length && !upcoming.length) fun.push(...LINES.idle);

    const shorten = (line) => (line.length > MAX_LENGTH ? `${line.slice(0, MAX_LENGTH - 1)}…` : line);
    return { info: info.map(shorten), fun: fun.map(shorten) };
}

/**
 * Pick lines at random, without showing a line again before all the others were shown
 * @returns {(lines: Array<string>) => string}
 */
function createPicker() {
    const shown = new Set();
    let last = null;

    return (lines) => {
        let choices = lines.filter((line) => !shown.has(line));

        // Every line was shown: a new round starts, without the last line to avoid a repetition
        if (!choices.length) {
            shown.clear();
            choices = lines.length > 1 ? lines.filter((line) => line !== last) : lines;
        }

        last = choices[Math.floor(Math.random() * choices.length)];
        shown.add(last);
        return last;
    };
}

/**
 * Change the status of the bot every 20 seconds, alternating useful information and funny lines
 * @param {import("discord.js").Client} client
 */
function startPresence(client) {
    const pickInfo = createPicker();
    const pickFun = createPicker();
    let showInfo = true;

    const update = () => {
        const { info, fun } = getPresenceLines(client.lans);

        // Information and funny lines take turns (if one of the lists is empty, the other one is used)
        const useInfo = (showInfo && info.length) || !fun.length;
        showInfo = !showInfo;

        const status = useInfo ? pickInfo(info) : pickFun(fun);
        client.user.setPresence({ activities: [{ name: status, type: ActivityType.Custom }], status: "online" });
    };

    update();
    setInterval(update, ROTATION_DELAY);
}

module.exports = { getPresenceLines, startPresence };
