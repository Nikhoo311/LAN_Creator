const logger = require("../functions/utils/Logger");
const { Lan } = require("../class/Lan");
const LanModel = require("../schemas/lan");
const ConfigModel = require("../schemas/config");
const GuildSettingsModel = require("../schemas/guildSettings");
const { configId } = require("../functions/utils/guildCache");
const lanMenu = require("../schemas/lanMenu");
const LanMenu = require("../class/LanMenu");
const catalog = require("../schemas/catalog");
const Catalog = require("../class/Catalog");
const { startPresence } = require("../functions/utils/presence");
const { startStatsTracker } = require("../functions/utils/statsTracker");
const Stat = require("../class/Stat");
const { buildRecapMessage } = require("../views/statsView");

module.exports = {
    name: "clientReady",
    once: true,
    async execute(client) {
        try {
            const lans = await LanModel.find().populate("config");

            for (const lan of lans) {
                if (!lan.guildId) continue;
                const startedSec =
                    lan.startedAt instanceof Date
                        ? Math.floor(lan.startedAt.getTime() / 1000)
                        : Math.floor(Number(lan.startedAt) / 1000);
                const endedSec =
                    lan.endedAt != null
                        ? lan.endedAt instanceof Date
                            ? Math.floor(lan.endedAt.getTime() / 1000)
                            : Math.floor(Number(lan.endedAt) / 1000)
                        : null;
                client.lans.set(
                    lan._id.toString(),
                    new Lan(lan.name, lan.channels, lan.config, lan.participants, lan._id.toString(), startedSec, endedSec, lan.guildId)
                );
            }

            const configs = await ConfigModel.find();
            for (const config of configs) {
                if (!config.guildId) continue;
                client.configs.set(configId(config), config);
            }

            const guildSettings = await GuildSettingsModel.find();
            for (const gs of guildSettings) {
                client.guildChosenConfig.set(gs.guildId, gs.chosenConfigName || "");
            }

            const lanMenus = await lanMenu.find();
            for (const menu of lanMenus) {
                client.lansMenus.set(menu.lanId.toString(), new LanMenu(menu.lanId, menu.meals, menu.theme.toLowerCase(), menu.id, menu.infoMessageId));
            }

            // Statistics of every LAN, archived ones included (for the "Mes stats" button under their recap)
            for (const stats of await Stat.findAll()) {
                client.lanStats.set(stats.lanId, stats);
            }

            // LANs created before the statistics existed
            for (const lan of client.lans.values()) {
                if (!client.lanStats.has(lan.id)) client.lanStats.set(lan.id, await Stat.createForLan(lan, client.lansMenus.get(lan.id)));
            }

            const catalogs = await catalog.find();
            for (const catalog of catalogs) {
                client.catalogs.set(catalog.guildId, new Catalog(catalog.guildId, catalog.recipes, catalog.id));
            }

            setInterval(() => {
                const now = Math.floor(Date.now() / 1000);
                
                client.lans.forEach(async (lan) => {
                    if (lan.endedAt && now >= lan.endedAt && !lan.ending) {
                        // The interval may run again before the end is over: the LAN is only closed once
                        lan.ending = true;

                        const channels = lan.channels;
                        const vocalChannels = channels.filter((ch) => ch.name.toLowerCase().includes("vocal"));
                        const textChannels = channels.filter(
                            (ch) => ch.name.toLowerCase() !== "photos" && !vocalChannels.includes(ch)
                        );

                        for (const element of vocalChannels) {
                            const ch = client.channels.cache.get(element.channelId);
                            await ch?.delete().catch(() => {});
                        }

                        for (const ch of textChannels) {
                            const discordCh = client.channels.cache.get(ch.channelId);
                            await discordCh?.delete().catch(() => {});
                        }

                        const photos = channels.find((ch) => ch.name.toLowerCase() == "photos");
                        if (photos?.channelId) {
                            const photosCh = client.channels.cache.get(photos.channelId);

                            // Recap of the LAN, posted before the channel becomes read-only.
                            // Its statistics are kept (with the final list of participants), unless nothing was recorded.
                            try {
                                const stats = client.lanStats.get(lan.id);
                                if (stats && !stats.isEmpty()) {
                                    await stats.save(lan, client.lansMenus.get(lan.id));
                                    if (photosCh) await photosCh.send(await buildRecapMessage(client, stats, photosCh.guild));
                                } else if (stats) {
                                    await Stat.deleteByLanId(lan.id);
                                    client.lanStats.delete(lan.id);
                                }
                            } catch (error) {
                                logger.error(error);
                            }

                            await photosCh?.permissionOverwrites.edit(photosCh.guild.roles.everyone, { SendMessages: false }).catch(() => {});
                        }

                        client.lans.delete(lan.id)
                        client.lansMenus.delete(lan.id);
                        await Lan.deleteById(lan.id);
                    }
                });
            }, 60 * 100);
        } catch (error) {
            logger.error(error)
        }
        startPresence(client);
        startStatsTracker(client);
        logger.clientStart(`${client.user.tag} est en ligne !`)
        
    }
}