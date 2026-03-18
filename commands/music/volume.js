const { SlashCommandBuilder } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('volume')
    .setDescription('Régler le volume de la musique')
    .addIntegerOption(opt =>
      opt.setName('niveau')
        .setDescription('Volume (1-100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100)),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue) {
      return interaction.reply({ embeds: [errorEmbed('Aucune musique en cours.')], ephemeral: true });
    }

    if (!interaction.member.voice.channel) {
      return interaction.reply({ embeds: [errorEmbed('Tu dois être dans un salon vocal.')], ephemeral: true });
    }

    const vol = interaction.options.getInteger('niveau');
    queue.setVolume(vol);

    const bar = '█'.repeat(Math.round(vol / 10)) + '░'.repeat(10 - Math.round(vol / 10));
    await interaction.reply({ embeds: [successEmbed(`🔊 Volume: **${vol}%**\n${bar}`)] });
  },
};
