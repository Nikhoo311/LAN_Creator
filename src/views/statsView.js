const { AttachmentBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require("discord.js");
const Stat = require("../class/Stat");
const { generateRecapImage, generatePlayerImage, generateYearImage } = require("../functions/utils/generateImageStats");

/**
 * Button showing to a participant his own statistics of a LAN
 * @param {string} lanId - Id of the LAN
 * @returns {ButtonBuilder}
 */
function createMyStatsButton(lanId) {
    return new ButtonBuilder()
        .setCustomId(`my-stats-btn-${lanId}`)
        .setEmoji("📊")
        .setLabel("Mes stats")
        .setStyle(ButtonStyle.Secondary);
}

// Button redrawing an image of statistics, while the LAN is in progress
function createRefreshButton(customId) {
    return new ButtonBuilder()
        .setCustomId(customId)
        .setEmoji("🔄")
        .setLabel("Rafraîchir")
        .setStyle(ButtonStyle.Secondary);
}

// True while the LAN of some statistics is in progress
function isLanLive(client, stats) {
    return client.lans.get(stats.lanId)?.getProgress().status === "live";
}

// Theme of the images: the one of the menu while the LAN exists, then the one kept with the statistics
function getStatsTheme(client, stats) {
    return client.lansMenus.get(stats.lanId)?.theme ?? stats.theme;
}

// Name and avatar of participants (a participant who left the server is shown as unknown)
async function resolvePlayers(guild, userIds) {
    const members = guild && userIds.length ? await guild.members.fetch({ user: userIds }).catch(() => null) : null;
    const players = new Map();

    for (const userId of userIds) {
        const member = members?.get(userId) ?? guild?.members.cache.get(userId);
        players.set(userId, {
            name: member?.displayName ?? "Joueur inconnu",
            avatarUrl: member?.displayAvatarURL({ extension: "png", size: 128 }) ?? null
        });
    }

    return players;
}

/**
 * Build the message with the recap image of a LAN.
 * While the LAN is in progress, a button refreshes the image. Otherwise (recap posted at the end),
 * a button shows his own statistics to each participant.
 * @param {import("discord.js").Client} client
 * @param {import("../class/Stat")} stats - Statistics of the LAN
 * @param {import("discord.js").Guild|undefined} guild - Server of the LAN
 */
async function buildRecapMessage(client, stats, guild) {
    const live = isLanLive(client, stats);
    const summary = stats.getSummary();
    const players = await resolvePlayers(guild, [...new Set(summary.awards.map((award) => award.userId))]);

    const image = await generateRecapImage(summary, { name: stats.lanName, startedAt: stats.startedAt, endedAt: stats.endedAt, live }, players, getStatsTheme(client, stats));

    return {
        files: [new AttachmentBuilder(image, { name: "recap.png" })],
        components: [new ActionRowBuilder().addComponents(live ? createRefreshButton(`refresh-lan-stats-btn-${stats.lanId}`) : createMyStatsButton(stats.lanId))],
        attachments: []
    };
}

/**
 * Build the message with the statistics image of one participant (while the LAN is in progress, a button refreshes the image)
 * @param {import("discord.js").Client} client
 * @param {import("../class/Stat")} stats - Statistics of the LAN
 * @param {ReturnType<import("../class/Stat")["prototype"]["getPlayer"]>} player - Numbers of the participant
 * @param {import("discord.js").GuildMember} member - The participant
 */
async function buildPlayerStatsMessage(client, stats, player, member) {
    const live = isLanLive(client, stats);
    const image = await generatePlayerImage(player, {
        lanName: stats.lanName,
        name: member.displayName,
        avatarUrl: member.displayAvatarURL({ extension: "png", size: 256 })
    }, getStatsTheme(client, stats));

    return {
        files: [new AttachmentBuilder(image, { name: "mes-stats.png" })],
        components: live ? [new ActionRowBuilder().addComponents(createRefreshButton(`refresh-my-stats-btn-${stats.lanId}`))] : [],
        attachments: []
    };
}

/**
 * Statistics of the finished LANs of a server, by year of start (the most recent year first)
 * @param {import("discord.js").Client} client
 * @param {string} guildId - Id of the server
 * @returns {Map<number, Array<Stat>>}
 */
function getStatsByYear(client, guildId) {
    const years = new Map();
    const finished = client.lanStats
        .filter((stats) => stats.guildId === guildId && !client.lans.has(stats.lanId) && !stats.isEmpty())
        .sort((a, b) => a.startedAt - b.startedAt);

    for (const stats of finished.values()) {
        const year = stats.startedAt.getFullYear();
        years.set(year, [...(years.get(year) ?? []), stats]);
    }

    return new Map([...years].sort((a, b) => b[0] - a[0]));
}

/**
 * Build the message with the recap image of a year, and a select to change the year
 * @param {import("discord.js").Guild} guild - Server of the LANs
 * @param {Map<number, Array<Stat>>} years - Statistics by year (see getStatsByYear)
 * @param {number} year - Year to show
 */
async function buildYearMessage(guild, years, year) {
    const list = years.get(year);
    const summary = Stat.summarizeAll(list);
    const players = await resolvePlayers(guild, [...new Set(summary.awards.map((award) => award.userId))]);

    const image = await generateYearImage(summary, { year, guildName: guild.name, lanNames: list.map((stats) => stats.lanName) }, players);

    // A select holds 25 options at most: the most recent years
    const yearSelect = new StringSelectMenuBuilder()
        .setCustomId("select-stats-year")
        .setPlaceholder("Choisir une année...")
        .setOptions([...years].slice(0, 25).map(([value, lans]) =>
            new StringSelectMenuOptionBuilder()
                .setLabel(String(value))
                .setDescription(`${lans.length} LAN${lans.length > 1 ? "s" : ""}`)
                .setValue(String(value))
                .setDefault(value === year)
        ));

    return {
        files: [new AttachmentBuilder(image, { name: `recap-${year}.png` })],
        components: [new ActionRowBuilder().addComponents(yearSelect)],
        attachments: []
    };
}

module.exports = { createMyStatsButton, buildRecapMessage, buildPlayerStatsMessage, getStatsByYear, buildYearMessage };
