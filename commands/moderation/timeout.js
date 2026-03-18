const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');
const { sendLog } = require('../../utils/logger');
const { addModLog } = require('../../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout (mute) un membre')
    .addUserOption(opt => opt.setName('membre').setDescription('Le membre à timeout').setRequired(true))
    .addIntegerOption(opt =>
      opt.setName('durée')
        .setDescription('Durée en minutes')
        .setRequired(true)
        .addChoices(
          { name: '1 minute', value: 1 },
          { name: '5 minutes', value: 5 },
          { name: '10 minutes', value: 10 },
          { name: '30 minutes', value: 30 },
          { name: '1 heure', value: 60 },
          { name: '6 heures', value: 360 },
          { name: '12 heures', value: 720 },
          { name: '1 jour', value: 1440 },
          { name: '1 semaine', value: 10080 },
        ))
    .addStringOption(opt => opt.setName('raison').setDescription('Raison du timeout'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const minutes = interaction.options.getInteger('durée');
    const reason = interaction.options.getString('raison') || 'Aucune raison';

    if (!target) {
      return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    }

    if (!target.moderatable) {
      return interaction.reply({ embeds: [errorEmbed('Je ne peux pas timeout ce membre.')], ephemeral: true });
    }

    const ms = minutes * 60 * 1000;
    await target.timeout(ms, `${reason} — par ${interaction.user.tag}`);

    addModLog('timeout', target.id, interaction.user.id, reason, `${minutes} min`);

    const label = minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 > 0 ? (minutes % 60) + 'min' : ''}` : `${minutes} min`;

    await interaction.reply({
      embeds: [successEmbed(`**${target.user.tag}** a été timeout pendant **${label}**.\nRaison: ${reason}`)],
    });

    await sendLog(interaction.client, {
      title: '🔇 Membre timeout',
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
        { name: 'Durée', value: label, inline: true },
        { name: 'Raison', value: reason, inline: false },
      ],
      color: '#FFA500',
      thumbnail: target.user.displayAvatarURL(),
    });
  },
};
