const { AttachmentBuilder, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, MessageFlags, RESTJSONErrorCodes } = require("discord.js");
const { generateMenuImages } = require("./generateImageMenu");

/**
 * Build the menu message shown to the players in the "informations" channel
 * @param {import("../../class/LanMenu")} menu - Menu of the LAN
 * @returns {{ components: Array<ContainerBuilder>, files: Array<AttachmentBuilder> }}
 */
function buildLanMenuMessage(menu) {
    const images = generateMenuImages(menu.meals, { title: "Menu", theme: menu.theme });
    const files = images.map((image) => new AttachmentBuilder(image.buffer, { name: image.name }));

    const container = new ContainerBuilder();

    if (images.length) {
        container.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(
            images.map((image) => new MediaGalleryItemBuilder().setURL(`attachment://${image.name}`))
        ));
    }

    const sendSuggest = new ButtonBuilder()
        .setCustomId("send-dish-suggest-btn")
        .setStyle(ButtonStyle.Primary)
        .setEmoji("📩")
        .setLabel("Faire une suggestion");

    const catalogButton = new ButtonBuilder()
        .setCustomId("catalog-btn")
        .setStyle(ButtonStyle.Secondary)
        .setEmoji("📖")
        .setLabel("Choisir dans le catalogue");

    container.addActionRowComponents(new ActionRowBuilder().addComponents(sendSuggest, catalogButton));

    return { components: [container], files };
}

/**
 * Update the menu message already sent in the "informations" channel of a LAN
 * @param {import("discord.js").Client} client
 * @param {import("../../class/Lan").Lan} lan
 * @param {import("../../class/LanMenu")} menu - Menu of the LAN
 * @returns {Promise<boolean>} False if the menu was never sent, or if its message was deleted
 */
async function refreshLanMenuMessage(client, lan, menu) {
    if (!menu.infoMessageId) return false;

    const channelId = lan.channels.find((ch) => ch.name === "informations").channelId;
    const channel = client.channels.cache.get(channelId);

    try {
        await channel.messages.edit(menu.infoMessageId, { ...buildLanMenuMessage(menu), attachments: [], flags: [MessageFlags.IsComponentsV2] });
        return true;
    } catch (error) {
        if (error.code === RESTJSONErrorCodes.UnknownMessage) return false;
        throw error;
    }
}

module.exports = { buildLanMenuMessage, refreshLanMenuMessage };
