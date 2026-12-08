const { AttachmentBuilder, ContainerBuilder, MediaGalleryBuilder, MediaGalleryItemBuilder, MessageFlags, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require("discord.js");
const { generateMenuImages } = require("../../../functions/utils/generateImageMenu");
const { getLanForGuild } = require("../../../functions/utils/guildCache");

module.exports = {
    data: {
        name: "send-menu-btn"
    },

    async execute (interaction, client) {
        await interaction.deferReply({ flags: [MessageFlags.Ephemeral], withResponse: true });

        const generalChannel = interaction.channel?.parent;
        const lanId = generalChannel?.topic;

        const lan = getLanForGuild(client, lanId, interaction.guildId);
        if (!lan) {
            return interaction.followUp({ content: "❌ LAN introuvable sur ce serveur.", flags: [MessageFlags.Ephemeral] });
        }

        const menu = client.lansMenus.get(lan.id);

        const images = generateMenuImages(menu.meals, { title: `Menu`, theme: menu.theme });
        const files = images.map((image) => new AttachmentBuilder(image.buffer, { name: image.name }));

        const container = new ContainerBuilder()

        if (images.length) {
            container.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(
                images.map((image) => new MediaGalleryItemBuilder().setURL(`attachment://${image.name}`))
            ));
        }

        const sendSuggest = new ButtonBuilder()
            .setCustomId("send-dish-suggest-btn")
            .setStyle(ButtonStyle.Primary)
            .setEmoji("📩")
            .setLabel("Faire une suggestion")

        const actionRow = new ActionRowBuilder().addComponents(sendSuggest);
        container.addActionRowComponents(actionRow);


        const informationChannelId = lan.channels.filter(ch => ch.name === "informations")[0].channelId
        const informationChannel = interaction.guild.channels.cache.get(informationChannelId);

        let message = null;
        if (!menu.infoMessageId) {
            message = await informationChannel.send({ components: [container], files, flags: [MessageFlags.IsComponentsV2] });
            menu.infoMessageId = message.id;
        } else {
            message = informationChannel.messages.cache.get(menu.infoMessageId)
            await message.edit({ components: [container], files, flags: [MessageFlags.IsComponentsV2] })
        }

        return await interaction.editReply({ content: `✅ Le menu à bien été envoyé dans <#${informationChannelId}> !` })
    }
}