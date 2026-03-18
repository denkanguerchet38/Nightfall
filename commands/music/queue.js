const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { nightfallEmbed, errorEmbed, formatDuration } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Afficher la file d\'attente'),

  async execute(interaction) {
    const queue = interaction.client.distube.getQueue(interaction.guildId);

    if (!queue || queue.songs.length === 0) {
      return interaction.reply({ embeds: [errorEmbed('La file est vide.')], ephemeral: true });
    }

    const songs = queue.songs;
    const current = songs[0];
    const perPage = 10;
    const totalPages = Math.ceil((songs.length - 1) / perPage) || 1;
    let page = 0;

    function buildEmbed(p) {
      const start = p * perPage + 1;
      const end = Math.min(start + perPage, songs.length);

      let description = `**En lecture:**\n🎵 [${current.name}](${current.url}) — \`${current.formattedDuration}\` (${current.user})\n\n`;

      if (songs.length > 1) {
        description += '**File d\'attente:**\n';
        for (let i = start; i < end; i++) {
          description += `**${i}.** [${songs[i].name}](${songs[i].url}) — \`${songs[i].formattedDuration}\`\n`;
        }
      } else {
        description += '*Aucune musique en attente.*';
      }

      const totalDuration = songs.reduce((acc, s) => acc + s.duration, 0);

      return nightfallEmbed()
        .setTitle('📋 File d\'attente')
        .setDescription(description)
        .addFields(
          { name: 'Morceaux', value: `${songs.length}`, inline: true },
          { name: 'Durée totale', value: formatDuration(totalDuration), inline: true },
          { name: 'Loop', value: queue.repeatMode === 0 ? '❌' : queue.repeatMode === 1 ? '🔂 Morceau' : '🔁 File', inline: true },
        )
        .setFooter({ text: `Page ${p + 1}/${totalPages} • NightFall Bot` });
    }

    if (totalPages <= 1) {
      return interaction.reply({ embeds: [buildEmbed(0)] });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('q_prev').setLabel('◀').setStyle(ButtonStyle.Secondary).setDisabled(true),
      new ButtonBuilder().setCustomId('q_next').setLabel('▶').setStyle(ButtonStyle.Secondary),
    );

    const msg = await interaction.reply({ embeds: [buildEmbed(0)], components: [row], fetchReply: true });

    const collector = msg.createMessageComponentCollector({ time: 120_000 });

    collector.on('collect', async (btn) => {
      if (btn.user.id !== interaction.user.id) {
        return btn.reply({ content: 'Seul celui qui a lancé la commande peut naviguer.', ephemeral: true });
      }

      if (btn.customId === 'q_next') page++;
      if (btn.customId === 'q_prev') page--;

      row.components[0].setDisabled(page === 0);
      row.components[1].setDisabled(page >= totalPages - 1);

      await btn.update({ embeds: [buildEmbed(page)], components: [row] });
    });

    collector.on('end', () => {
      msg.edit({ components: [] }).catch(() => {});
    });
  },
};
