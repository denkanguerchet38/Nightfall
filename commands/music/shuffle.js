const { SlashCommandBuilder } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('shuffle')
    .setDescription('Mélanger la file d\'attente'),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue) {
      return interaction.reply({ embeds: [errorEmbed('Aucune musique en cours.')], ephemeral: true });
    }

    if (queue.songs.length < 3) {
      return interaction.reply({ embeds: [errorEmbed('Pas assez de morceaux dans la file pour mélanger.')], ephemeral: true });
    }

    await queue.shuffle();
    await interaction.reply({ embeds: [successEmbed(`🔀 File mélangée ! (${queue.songs.length} morceaux)`)] });
  },
};
