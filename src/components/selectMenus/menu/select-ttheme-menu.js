const { ContainerBuilder, AttachmentBuilder, SeparatorBuilder, SeparatorSpacingSize, MediaGalleryBuilder, MediaGalleryItemBuilder, ComponentType, MessageFlags } = require("discord.js");
const LanMenu = require("../../../class/LanMenu");
const { generateMenuImages } = require("../../../functions/utils/generateImageMenu");
const { getLanForGuild } = require("../../../functions/utils/guildCache");

module.exports = {
    data: {
        name: "select-theme-menu"
    },
    async execute(interaction, client) {
        if (!interaction.deferred && !interaction.replied) await interaction.deferUpdate();

        const themeKey = interaction.values[0];

        const generalChannel = interaction.channel?.parent;
        const lanId = generalChannel?.topic;

        const lan = getLanForGuild(client, lanId, interaction.guildId);
        if (!lan) {
            return interaction.followUp({ content: "❌ LAN introuvable sur ce serveur.", flags: [MessageFlags.Ephemeral] });
        }

        const menu = client.lansMenus.get(lan.id);
        if (!menu) {
            return interaction.followUp({ content: "❌ Le menu de cette LAN est introuvable.", flags: [MessageFlags.Ephemeral] });
        }

        // Save the theme chosen for this menu
        try {
            await menu.setTheme(themeKey);
        } catch (error) {
            return interaction.followUp({ content: "❌ Ce thème n'existe pas.", flags: [MessageFlags.Ephemeral] });
        }

        const images = generateMenuImages(menu.meals, { title: "Menu", theme: themeKey });
        const files = images.map((image) => new AttachmentBuilder(image.buffer, { name: image.name }));

        const panel = interaction.message.components[0].toJSON();

        // Keep the select menu on the theme that was just chosen
        for (const row of panel.components) {
            if (row.type !== ComponentType.ActionRow) continue;

            for (const component of row.components) {
                if (component.type === ComponentType.StringSelect && component.custom_id === "select-theme-menu") {
                    component.options.forEach((option) => { option.default = option.value === themeKey; });
                }
            }
        }

        const container = new ContainerBuilder(panel);

        // The menu image(s), one gallery item per image
        if (images.length) {
            const gallery = new MediaGalleryBuilder().addItems(
                images.map((image) => new MediaGalleryItemBuilder().setURL(`attachment://${image.name}`))
            );

            const galleryIndex = container.components.findIndex((component) => component.toJSON().type === ComponentType.MediaGallery);

            if (galleryIndex !== -1) {
                container.spliceComponents(galleryIndex, 1, gallery);
            } else {
                container
                    .addSeparatorComponents(new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small))
                    .addMediaGalleryComponents(gallery);
            }
        }

        return await interaction.editReply({ components: [container], files, attachments: [], flags: [MessageFlags.IsComponentsV2] });
    }
}