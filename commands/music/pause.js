const { SlashCommandBuilder } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pause')
    .setDescription('Mettre en pause ou reprendre la musique'),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue) {
      return interaction.reply({ embeds: [errorEmbed('Aucune musique en cours.')], ephemeral: true });
    }

    if (!interaction.member.voice.channel) {
      return interaction.reply({ embeds: [errorEmbed('Tu dois être dans un salon vocal.')], ephemeral: true });
    }

    if (queue.paused) {
      queue.resume();
      await interaction.reply({ embeds: [successEmbed('▶️ Musique reprise.')] });
    } else {
      queue.pause();
      await interaction.reply({ embeds: [successEmbed('⏸️ Musique en pause.')] });
    }
  },
};
