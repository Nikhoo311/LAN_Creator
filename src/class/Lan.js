const dayjs = require("dayjs");
const { formatUrl } = require("../functions/utils/formatUrl");
const { decrypt } = require("../functions/utils/crypt");
const lanModel = require("../schemas/lan");
const lanMenuModel = require("../schemas/lanMenu");
const { createCanvas, loadImage } = require('canvas');
const { ChannelType } = require("discord.js");

class Lan {
    /**
     * A LAN object representation
     * @param {String} name
     * @param {Array<object>} channels 
     * @param {object} config
     * @param {Array<string>} participants
     * @param {string} id
     * @param {Number} start
     * @param {Number} end
     * @param {string} guildId
     */
    static model = lanModel;
    static DEFAULT_DAYS = 3;

    constructor(name, channels, config, participants, id = null, start = null, end = null, guildId = null) {
        this.id = id;
        this.guildId = guildId;
        this.name = name;
        this.channels = channels;
        this.config = config;
        this.participants = participants;
        // Get the timestamp in seconds
        this.startedAt = start !== null ? start : this.#dateFormater();
        this.endedAt = end ?? null;
    }

    #dateFormater(date = new Date()) {
        const [hour, minute] = this.config.hours.split('h').map(Number);
    
        date.setHours(hour, minute, 0, 0);
        
        return Math.floor(date.getTime() / 1000);
    }
    
    #getEstimatedEnd() {
        if (this.endedAt !== null) return this.endedAt;

        return this.#dateFormater(dayjs(this.startedAt * 1000).add(Lan.DEFAULT_DAYS - 1, "day").toDate());
    }

    end(addDays = 0) {
        this.endedAt = Math.floor(Date.now() / 1000) + (addDays * 24 * 60 * 60) 
    }

    getAgendaLink() {
        const address = decrypt(this.config.address, process.env.TOKEN);
        const description = `On se donne rendez-vous pour la ${this.name} !\n\nAdresse : ${address}`;
        
        const startDate = dayjs(this.startedAt * 1000).format('YYYYMMDDTHHmmss');
        const endDate = dayjs(this.#getEstimatedEnd() * 1000).format('YYYYMMDDTHHmmss');

        return formatUrl('https://www.google.com/calendar/render', {
            action: 'TEMPLATE',
            text: this.name,
            details: description,
            location: address,
            dates: `${startDate}/${endDate}`
        }, { isAddress: true })
    }

    getGoogleMapsLink() {
        return formatUrl('https://www.google.com/maps/search/', { 
            api: 1, 
            location: decrypt(this.config.address, process.env.TOKEN)
        }, { isAddress: true });
    }

    getWazeLink() {
        return formatUrl('https://waze.com/ul', 
            { location: decrypt(this.config.address, process.env.TOKEN) }, 
            { isAddress: true, locationQueryParamName: "q" }
        );
    }

    /**
     * Create a LAN in database
     */
    async create() {
        const lanObject = await Lan.model.create({
            guildId: this.guildId,
            name: this.name,
            config: this.config._id,
            channels: this.channels,
            startedAt: new Date(this.startedAt * 1000),
            endedAt: this.endedAt !== null ? new Date(this.endedAt * 1000) : null,
            participants: this.participants,
        })

        this.id = lanObject._id.toString();
    }

    /**
     * Delete a LAN and its menu from database
     * @param {string} id Id of a Lan that we need to delete
     */
    static async deleteById(id) {
        await lanMenuModel.deleteOne({ lanId: id });
        await Lan.model.findByIdAndDelete(id);
    }

    /**
     * Where the LAN stands in time
     * @param {Date} now - Current date
     * @returns {{ status: "upcoming", daysBefore: number } | { status: "live", day: number, totalDays: number|null } | { status: "over" }}
     * `totalDays` is null when the LAN has no end date
     */
    getProgress(now = new Date()) {
        const start = dayjs(this.startedAt * 1000);
        const today = dayjs(now).startOf("day");

        if (now < start.toDate()) {
            return { status: "upcoming", daysBefore: start.startOf("day").diff(today, "day") };
        }

        if (this.endedAt !== null && now >= new Date(this.endedAt * 1000)) {
            return { status: "over" };
        }

        const totalDays = this.endedAt !== null
            ? dayjs(this.endedAt * 1000).startOf("day").diff(start.startOf("day"), "day") + 1
            : null;

        return { status: "live", day: today.diff(start.startOf("day"), "day") + 1, totalDays };
    }

    /**
     * Add a participant to a LAN
     * @param {string} discordId The discord ID of the participant of the current lan
     */
    async addParticipants(discordId) {
        this.participants.push(discordId);

        await Lan.model.findByIdAndUpdate(this.id, {
            participants: this.participants
        })
    }

    /**
     * Check if a user takes part in the LAN
     * @param {string} discordId The discord ID of the user
     * @returns {boolean}
     */
    isParticipant(discordId) {
        return this.participants.includes(discordId);
    }

    /**
     * Text shown to a user who does not take part in the LAN, with a link to the channel where to register
     * @returns {string}
     */
    getNotParticipantMessage() {
        const general = this.channels.find((ch) => ch.name === "général");
        const where = general ? ` Inscris-toi dans <#${general.channelId}>.` : "";
        return `❌ Seuls les participants de la LAN peuvent proposer un plat.${where}`;
    }

    /**
     * Reset the participants of a LAN
     */
    async resetParticipants() {
        this.participants = [];

        await Lan.model.findByIdAndUpdate(this.id, {
            participants: []
        })
    }

    /**
     * Set the participants of a LAN
     * @param {Array<string>} participants List of participants
     */
    async setParticipants(participants) {
        this.participants = participants;

        await Lan.model.findByIdAndUpdate(this.id, {
            participants: this.participants
        })
    }

    /**
     * Remove a participant from a LAN
     * @param {string} discordId - The discord ID of the participant of the current lan
     */
    async removeParticipants(discordId) {
        this.participants = this.participants.filter(p => p !== discordId);
        
        await Lan.model.findByIdAndUpdate(this.id, {
            participants: this.participants
        })
    }


    /**
     * Add a channel to the LAN channels list
     * @param {object} channel - Channel to add to the LAN channels list
     */
    
    async addChannel(channelName, guild, type=ChannelType.GuildText) {
        if (this.channels.some(c => c.name === channelName))
            throw new Error(`Un salon "${channelName}" existe déjà.`);

        const generalChannelId = this.channels.find(c => c.name === "général").channelId;

        const category = await guild.channels.cache.get(generalChannelId).parent;
        const channel = await guild.channels.create({
            name: type === ChannelType.GuildVoice  ? `🔊 ${channelName}` : channelName,
            type: type,
            parent: category.id,
        });

        const channelObjet = {
            name: channelName,
            channelId: channel.id,
        }

        this.channels.push(channelObjet);

        await Lan.model.findByIdAndUpdate(this.id, {
            channels: this.channels
        })
    }

    /**
     * Remove channels from the LAN channels list
     * @param {Array<string>} channelIds - Channel IDs to remove from the LAN channels list
     * @param {Guild} guild - guild Discord
     */
    async removeChannels(channelIds, guild) {
        const alwaysActiveIds = new Set(
            this.channels.filter(c => c.alwaysActive).map(c => c.channelId)
        );

        const forbidden = channelIds.filter(id => alwaysActiveIds.has(id));
        if (forbidden.length)
            throw new Error(`Certains salons sont obligatoires et ne peuvent pas être supprimés.`);

        this.channels = this.channels.filter(c => !channelIds.includes(c.channelId));

        await Promise.all([
            ...channelIds.map(id => guild.channels.cache.get(id)?.delete().catch(() => {})),
            Lan.model.findByIdAndUpdate(this.id, { channels: this.channels })
        ]);
    }

    /**
     * Generate the meals (lunch and dinner) of the LAN, from its start to its estimated end
     * @returns {Array<{ date: string, period: "midi"|"soir", enabled: boolean }>}
     */
    getMeals() {
        const start = dayjs(this.startedAt * 1000);
        const end = dayjs(this.#getEstimatedEnd() * 1000);

        const meals = [];

        for (let day = start.startOf("day"); !day.isAfter(end, "day"); day = day.add(1, "day")) {
            const date = day.format("YYYY-MM-DD");
            const isFirstDay = day.isSame(start, "day");

            if (!isFirstDay || start.hour() < 12) {
                meals.push({ date, period: "midi", enabled: true });
            }
            meals.push({ date, period: "soir", enabled: true });
        }

        return meals;
    }

    /**
     * Generate participants list in an image
     * @param {Guild} guild - guild Discord
     * @param {number} size - width/height avatar (64 recommended)
     * @param {Array<string>} usersIdArray - If you wish to generate the image including only certain participants without affecting the final list of participants, please enter their usernames in this Array
     * @returns {Promise<Buffer>}
     */
    async generateParticipantsImage(guild, size = 64, usersIdArray = null) {
        const paticipantsList = usersIdArray ?? this.participants;
        if (!paticipantsList.length) throw new Error("No participants provided");

        const spacing = 10;
        const textPadding = 10;
        const fontSize = 20;

        const columns = paticipantsList.length > 6 ? 3 : 2;
        const rows = Math.ceil(paticipantsList.length / columns);

        const cellWidth = size + 200;

        const width = columns * cellWidth;
        const height = rows * (size + spacing);

        const canvas = createCanvas(width, height);
        const ctx = canvas.getContext('2d');

        // Fond transparent
        ctx.clearRect(0, 0, width, height);

        // Texte
        ctx.font = `${fontSize}px sans-serif`;
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < paticipantsList.length; i++) {
            const col = i % columns;
            const row = Math.floor(i / columns);

            const x = col * cellWidth;
            const y = row * (size + spacing);

            const member = await guild.members.fetch(paticipantsList[i]).catch(() => {});
            if (!member) continue;

            const avatarURL = member.user.displayAvatarURL({ extension: 'png', size: 256 });
            const avatar = await loadImage(avatarURL);

            // Avatar
            ctx.drawImage(avatar, x, y, size, size);

            // Pseudo
            ctx.fillText(member.displayName, x + size + textPadding, y + size / 2);
        }

        return canvas.toBuffer('image/png');
    }
}

module.exports = { Lan }