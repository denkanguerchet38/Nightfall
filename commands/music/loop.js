const { SlashCommandBuilder } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('loop')
    .setDescription('Configurer la répétition')
    .addStringOption(opt =>
      opt.setName('mode')
        .setDescription('Mode de répétition')
        .setRequired(true)
        .addChoices(
          { name: 'Désactivé', value: '0' },
          { name: 'Morceau', value: '1' },
          { name: 'File entière', value: '2' },
        )),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue) {
      return interaction.reply({ embeds: [errorEmbed('Aucune musique en cours.')], ephemeral: true });
    }

    if (!interaction.member.voice.channel) {
      return interaction.reply({ embeds: [errorEmbed('Tu dois être dans un salon vocal.')], ephemeral: true });
    }

    const mode = parseInt(interaction.options.getString('mode'));
    queue.setRepeatMode(mode);

    const labels = ['❌ Désactivé', '🔂 Morceau en boucle', '🔁 File en boucle'];
    await interaction.reply({ embeds: [successEmbed(`Répétition: **${labels[mode]}**`)] });
  },
};
