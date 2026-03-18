const { SlashCommandBuilder } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('stop')
    .setDescription('Arrêter la musique et vider la file'),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue) {
      return interaction.reply({ embeds: [errorEmbed('Aucune musique en cours.')], ephemeral: true });
    }

    if (!interaction.member.voice.channel) {
      return interaction.reply({ embeds: [errorEmbed('Tu dois être dans un salon vocal.')], ephemeral: true });
    }

    await queue.stop();
    await interaction.reply({ embeds: [successEmbed('⏹️ Musique arrêtée et file vidée.')] });
  },
};
