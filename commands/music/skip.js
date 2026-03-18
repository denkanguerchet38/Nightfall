const { SlashCommandBuilder } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Passer à la musique suivante'),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue) {
      return interaction.reply({ embeds: [errorEmbed('Aucune musique en cours.')], ephemeral: true });
    }

    if (!interaction.member.voice.channel) {
      return interaction.reply({ embeds: [errorEmbed('Tu dois être dans un salon vocal.')], ephemeral: true });
    }

    if (queue.songs.length <= 1) {
      await queue.stop();
      return interaction.reply({ embeds: [successEmbed('Dernière musique — file terminée.')] });
    }

    await queue.skip();
    await interaction.reply({ embeds: [successEmbed('⏭️ Musique passée.')] });
  },
};
