const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { nightfallEmbed, errorEmbed, progressBar, formatDuration } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('nowplaying')
    .setDescription('Afficher la musique en cours avec barre de progression'),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue || !queue.songs[0]) {
      return interaction.reply({ embeds: [errorEmbed('Aucune musique en cours.')], ephemeral: true });
    }

    const song = queue.songs[0];

    function buildNowPlaying() {
      const current = queue.currentTime;
      const total = song.duration;
      const bar = progressBar(current, total, 25);
      const timestamp = `${formatDuration(current)} / ${formatDuration(total)}`;

      const loopLabels = ['Désactivé', '🔂 Morceau', '🔁 File'];

      return nightfallEmbed()
        .setTitle('🎵 En lecture')
        .setDescription(`**[${song.name}](${song.url})**\n\n${bar}\n\`${timestamp}\``)
        .addFields(
          { name: 'Demandé par', value: `${song.user}`, inline: true },
          { name: 'Volume', value: `${queue.volume}%`, inline: true },
          { name: 'Loop', value: loopLabels[queue.repeatMode], inline: true },
        )
        .setThumbnail(song.thumbnail);
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('np_refresh').setLabel('🔄 Actualiser').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('np_pause').setLabel(queue.paused ? '▶️ Reprendre' : '⏸️ Pause').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('np_skip').setLabel('⏭️ Skip').setStyle(ButtonStyle.Danger),
    );

    const msg = await interaction.reply({ embeds: [buildNowPlaying()], components: [row], fetchReply: true });

    // Auto-refresh toutes les 15 secondes
    const interval = setInterval(() => {
      const q = interaction.client.distube.getQueue(interaction.guildId);
      if (!q || !q.songs[0]) {
        clearInterval(interval);
        msg.edit({ components: [] }).catch(() => {});
        return;
      }
      msg.edit({ embeds: [buildNowPlaying()] }).catch(() => clearInterval(interval));
    }, 15_000);

    const collector = msg.createMessageComponentCollector({ time: 300_000 });

    collector.on('collect', async (btn) => {
      const q = interaction.client.distube.getQueue(interaction.guildId);
      if (!q) {
        clearInterval(interval);
        return btn.update({ embeds: [errorEmbed('Plus de musique en cours.')], components: [] });
      }

      if (btn.customId === 'np_refresh') {
        await btn.update({ embeds: [buildNowPlaying()] });
      }

      if (btn.customId === 'np_pause') {
        if (q.paused) {
          q.resume();
        } else {
          q.pause();
        }
        row.components[1].setLabel(q.paused ? '▶️ Reprendre' : '⏸️ Pause');
        await btn.update({ embeds: [buildNowPlaying()], components: [row] });
      }

      if (btn.customId === 'np_skip') {
        if (q.songs.length <= 1) {
          await q.stop();
          clearInterval(interval);
          await btn.update({ embeds: [nightfallEmbed().setDescription('⏹️ Dernière musique — file terminée.')], components: [] });
        } else {
          await q.skip();
          await btn.update({ embeds: [nightfallEmbed().setDescription('⏭️ Musique passée.')], components: [] });
          clearInterval(interval);
        }
      }
    });

    collector.on('end', () => {
      clearInterval(interval);
      msg.edit({ components: [] }).catch(() => {});
    });
  },
};
