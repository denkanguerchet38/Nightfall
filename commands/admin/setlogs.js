const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');
const { setSetting, getSetting } = require('../../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setlogs')
    .setDescription('Définir le salon de logs')
    .addChannelOption(opt =>
      opt.setName('salon')
        .setDescription('Le salon pour les logs')
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const channel = interaction.options.getChannel('salon');
    setSetting('log_channel', channel.id);

    await interaction.reply({
      embeds: [successEmbed(`Salon de logs défini sur ${channel}.`)],
    });
  },
};
