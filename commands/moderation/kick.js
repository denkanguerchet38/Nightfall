const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');
const { sendLog } = require('../../utils/logger');
const { addModLog } = require('../../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Expulser un membre du serveur')
    .addUserOption(opt => opt.setName('membre').setDescription('Le membre à expulser').setRequired(true))
    .addStringOption(opt => opt.setName('raison').setDescription('Raison du kick').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const reason = interaction.options.getString('raison') || 'Aucune raison';

    if (!target) {
      return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    }

    if (!target.kickable) {
      return interaction.reply({ embeds: [errorEmbed('Je ne peux pas expulser ce membre.')], ephemeral: true });
    }

    try {
      await target.send({
        embeds: [errorEmbed(`Tu as été **expulsé** de **${interaction.guild.name}**.\nRaison: ${reason}`)],
      });
    } catch {}

    await target.kick(`${reason} — par ${interaction.user.tag}`);

    addModLog('kick', target.id, interaction.user.id, reason);

    await interaction.reply({
      embeds: [successEmbed(`**${target.user.tag}** a été expulsé.\nRaison: ${reason}`)],
    });

    await sendLog(interaction.client, {
      title: '👢 Membre expulsé',
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
        { name: 'Raison', value: reason, inline: false },
      ],
      color: '#FFA500',
      thumbnail: target.user.displayAvatarURL(),
    });
  },
};
