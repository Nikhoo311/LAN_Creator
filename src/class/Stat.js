const lanStatsModel = require("../schemas/lanStats");

const NIGHT_END_HOUR = 6;

// Minutes since midnight, or -1 outside of the night
function nightMinutes(date) {
    return date.getHours() < NIGHT_END_HOUR ? date.getHours() * 60 + date.getMinutes() : -1;
}

const sum = (values) => values.reduce((total, value) => total + value, 0);

/**
 * @typedef {Object} StatsSample
 * @property {Array<string>} voiceUserIds - Participants in the voice channels of the LAN
 * @property {Map<string, Array<string>>} games - Games being played by each participant
 */

/**
 * @typedef {Object} Award
 * @property {"voice"|"nightOwl"|"gamer"|"allRounder"|"regular"} key
 * @property {string} userId - Participant who wins it
 * @property {number} [minutes] - Voice or game time ("voice" and "gamer")
 * @property {Date} [at] - Latest time in voice ("nightOwl")
 * @property {number} [count] - Number of different games ("allRounder") or of LANs ("regular")
 */

/**
 * @typedef {Object} Summary
 * @property {{ voiceMinutes: number, gameMinutes: number, players: number, peak: { count: number, at: Date|null } }} totals
 * @property {Array<{ name: string, minutes: number, players: number }>} games - Games, the most played first
 * @property {Array<Award>} awards
 */

class Stat {
    static model = lanStatsModel;

    /**
     * Statistics of a LAN, filled every minute while the LAN is in progress
     * @param {object} data - Document of the statistics in database
     */
    constructor({ lanId, lanName, guildId, photosChannelId = null, startedAt, endedAt = null, participants = [], theme = null, players = [], peak = {}, nightOwl = {} }) {
        this.lanId = String(lanId);
        this.lanName = lanName;
        this.guildId = guildId;
        this.photosChannelId = photosChannelId;
        this.startedAt = new Date(startedAt);
        this.endedAt = endedAt ? new Date(endedAt) : null;
        this.participants = [...participants];
        this.theme = theme;
        this.players = players.map(({ userId, voiceMinutes, games }) => ({
            userId,
            voiceMinutes,
            games: games.map(({ name, minutes }) => ({ name, minutes }))
        }));
        this.peak = { count: peak.count ?? 0, at: peak.at ? new Date(peak.at) : null };
        this.nightOwl = { userId: nightOwl.userId ?? null, at: nightOwl.at ? new Date(nightOwl.at) : null };
    }

    /**
     * Create the statistics of a LAN in database (nothing happens if they already exist)
     * @param {import("./Lan").Lan} lan - The LAN (must already be created in database)
     * @param {import("./LanMenu")} [menu] - Menu of the LAN, whose theme is used by the images
     * @returns {Promise<Stat>}
     */
    static async createForLan(lan, menu = null) {
        const doc = await Stat.model.findOneAndUpdate(
            { lanId: lan.id },
            { $setOnInsert: Stat.#lanInfo(lan, menu) },
            { upsert: true, new: true }
        );
        return new Stat(doc.toObject());
    }

    /**
     * Get the statistics of every LAN, archived ones included
     * @returns {Promise<Array<Stat>>}
     */
    static async findAll() {
        const docs = await Stat.model.find();
        return docs.map((doc) => new Stat(doc.toObject()));
    }

    /**
     * Delete the statistics of a LAN
     * @param {string} lanId - Id of the LAN
     */
    static async deleteByLanId(lanId) {
        await Stat.model.deleteOne({ lanId });
    }

    // Information of the LAN kept with its statistics
    static #lanInfo(lan, menu) {
        return {
            lanName: lan.name,
            guildId: lan.guildId,
            photosChannelId: lan.channels.find((ch) => ch.name === "photos")?.channelId ?? null,
            startedAt: new Date(lan.startedAt * 1000),
            endedAt: lan.endedAt !== null ? new Date(lan.endedAt * 1000) : null,
            participants: [...lan.participants],
            theme: menu?.theme ?? null
        };
    }

    #getPlayer(userId) {
        let player = this.players.find((p) => p.userId === userId);
        if (!player) {
            player = { userId, voiceMinutes: 0, games: [] };
            this.players.push(player);
        }
        return player;
    }

    /**
     * Add one minute of activity
     * @param {StatsSample} sample - What the participants are doing right now
     * @param {Date} now - Current date
     */
    record({ voiceUserIds, games }, now = new Date()) {
        for (const userId of voiceUserIds) {
            this.#getPlayer(userId).voiceMinutes++;
        }

        if (voiceUserIds.length > this.peak.count) {
            this.peak = { count: voiceUserIds.length, at: now };
        }

        // The latest time of the night wins (the first participant found keeps it on a tie)
        if (voiceUserIds.length && nightMinutes(now) > (this.nightOwl.at ? nightMinutes(this.nightOwl.at) : -1)) {
            this.nightOwl = { userId: voiceUserIds[0], at: now };
        }

        for (const [userId, names] of games) {
            const player = this.#getPlayer(userId);

            for (const name of names) {
                const game = player.games.find((g) => g.name === name);
                if (game) game.minutes++;
                else player.games.push({ name, minutes: 1 });
            }
        }
    }

    /**
     * Save the statistics in database
     * @param {import("./Lan").Lan} [lan] - The LAN, to keep its information up to date (name, dates, participants…)
     * @param {import("./LanMenu")} [menu] - Menu of the LAN, to keep its theme up to date
     */
    async save(lan = null, menu = null) {
        if (lan) Object.assign(this, Stat.#lanInfo(lan, menu));

        await Stat.model.updateOne(
            { lanId: this.lanId },
            { $set: {
                lanName: this.lanName, photosChannelId: this.photosChannelId, startedAt: this.startedAt, endedAt: this.endedAt,
                participants: this.participants, theme: this.theme, players: this.players, peak: this.peak, nightOwl: this.nightOwl
            } }
        );
    }

    /**
     * True if nothing was recorded yet
     * @returns {boolean}
     */
    isEmpty() {
        return !this.players.length;
    }

    /**
     * Numbers shown in the recap of the LAN
     * @returns {Summary}
     */
    getSummary() {
        return Stat.#summarize(this.players, this.peak, this.nightOwl);
    }

    /**
     * Numbers of several LANs together (the LANs of a year)
     * @param {Array<Stat>} list - Statistics of the LANs
     * @returns {Summary & { lans: number }}
     */
    static summarizeAll(list) {
        // Participants of every LAN, with their times added up
        const players = new Map();
        for (const stats of list) {
            for (const { userId, voiceMinutes, games } of stats.players) {
                const player = players.get(userId) ?? { userId, voiceMinutes: 0, games: [] };
                player.voiceMinutes += voiceMinutes;
                for (const { name, minutes } of games) {
                    const game = player.games.find((g) => g.name === name);
                    if (game) game.minutes += minutes;
                    else player.games.push({ name, minutes });
                }
                players.set(userId, player);
            }
        }

        const peak = list.reduce((max, stats) => (stats.peak.count > max.count ? stats.peak : max), { count: 0, at: null });
        const nightOwl = list
            .map((stats) => stats.nightOwl)
            .filter((owl) => owl.userId)
            .reduce((latest, owl) => (!latest || nightMinutes(owl.at) > nightMinutes(latest.at) ? owl : latest), null);

        const summary = Stat.#summarize([...players.values()], peak, nightOwl ?? { userId: null, at: null });

        // Participant registered to the most LANs
        const lansByPlayer = new Map();
        for (const stats of list) {
            for (const userId of stats.participants) lansByPlayer.set(userId, (lansByPlayer.get(userId) ?? 0) + 1);
        }
        const [regular] = [...lansByPlayer].sort((a, b) => b[1] - a[1]);
        if (regular && regular[1] >= 2) summary.awards.push({ key: "regular", userId: regular[0], count: regular[1] });

        return { ...summary, lans: list.length };
    }

    // Totals, games and awards of a list of participants
    static #summarize(playersStats, peak, nightOwl) {
        const players = playersStats.map((player) => ({
            userId: player.userId,
            voiceMinutes: player.voiceMinutes,
            gameMinutes: sum(player.games.map((game) => game.minutes)),
            gamesCount: player.games.length
        }));

        // Time of each game, added up for all the participants
        const games = new Map();
        for (const player of playersStats) {
            for (const { name, minutes } of player.games) {
                const game = games.get(name) ?? { name, minutes: 0, players: 0 };
                game.minutes += minutes;
                game.players++;
                games.set(name, game);
            }
        }

        // Best participant for a number (the first one in the list keeps it on a tie)
        const best = (key, minimum = 1) => {
            const winner = [...players].sort((a, b) => b[key] - a[key])[0];
            return winner && winner[key] >= minimum ? winner : null;
        };

        const awards = [];
        const voice = best("voiceMinutes");
        if (voice) awards.push({ key: "voice", userId: voice.userId, minutes: voice.voiceMinutes });
        if (nightOwl.userId) awards.push({ key: "nightOwl", userId: nightOwl.userId, at: nightOwl.at });
        const gamer = best("gameMinutes");
        if (gamer) awards.push({ key: "gamer", userId: gamer.userId, minutes: gamer.gameMinutes });
        const allRounder = best("gamesCount", 2);
        if (allRounder) awards.push({ key: "allRounder", userId: allRounder.userId, count: allRounder.gamesCount });

        return {
            totals: {
                voiceMinutes: sum(players.map((p) => p.voiceMinutes)),
                gameMinutes: sum(players.map((p) => p.gameMinutes)),
                players: players.length,
                peak
            },
            games: [...games.values()].sort((a, b) => b.minutes - a.minutes),
            awards
        };
    }

    /**
     * Numbers of one participant
     * @param {string} userId - Discord id of the participant
     * @returns {{ voiceMinutes: number, gameMinutes: number, games: Array<{ name: string, minutes: number }>, awards: Array<Award> }|null} Null if nothing was recorded for this participant
     */
    getPlayer(userId) {
        const player = this.players.find((p) => p.userId === userId);
        if (!player) return null;

        return {
            voiceMinutes: player.voiceMinutes,
            gameMinutes: sum(player.games.map((game) => game.minutes)),
            games: [...player.games].sort((a, b) => b.minutes - a.minutes),
            awards: this.getSummary().awards.filter((award) => award.userId === userId)
        };
    }
}

module.exports = Stat;
