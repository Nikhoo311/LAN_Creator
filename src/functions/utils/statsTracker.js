const { ActivityType } = require("discord.js");
const logger = require("./Logger");

const SAMPLE_DELAY = 60 * 1000;

/**
 * What the participants of a LAN are doing right now
 * @param {import("discord.js").Guild} guild
 * @param {import("../../class/Lan").Lan} lan
 * @returns {import("../../class/Stat").StatsSample}
 */
function takeSample(guild, lan) {
    const participants = new Set(lan.participants);

    // Participants in the voice channels of the LAN
    const voiceUserIds = new Set(lan.channels
        .map((ch) => guild.channels.cache.get(ch.channelId))
        .filter((channel) => channel?.isVoiceBased())
        .flatMap((channel) => [...channel.members.keys()])
        .filter((userId) => participants.has(userId)));

    // Games shown in the Discord activity of the participants
    const games = new Map();
    for (const userId of participants) {
        const names = (guild.presences.cache.get(userId)?.activities ?? [])
            .filter((activity) => activity.type === ActivityType.Playing)
            .map((activity) => activity.name);

        if (names.length) games.set(userId, [...new Set(names)]);
    }

    return { voiceUserIds: [...voiceUserIds], games };
}

async function sampleLan(client, lan, now) {
    const guild = client.guilds.cache.get(lan.guildId);
    const stats = client.lanStats.get(lan.id);
    if (!guild || !stats) return;

    const sample = takeSample(guild, lan);
    if (!sample.voiceUserIds.length && !sample.games.size) return;

    stats.record(sample, now);
    await stats.save(lan, client.lansMenus.get(lan.id));
}

/**
 * Record the activity of the LANs in progress every minute
 * @param {import("discord.js").Client} client
 */
function startStatsTracker(client) {
    setInterval(() => {
        const now = new Date();

        for (const lan of client.lans.values()) {
            if (lan.getProgress(now).status !== "live") continue;
            sampleLan(client, lan, now).catch((error) => logger.error(error));
        }
    }, SAMPLE_DELAY);
}

module.exports = { startStatsTracker };
