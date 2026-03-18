const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');
const { sendLog } = require('../../utils/logger');
const { addModLog } = require('../../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Bannir un membre du serveur')
    .addUserOption(opt => opt.setName('membre').setDescription('Le membre à bannir').setRequired(true))
    .addStringOption(opt => opt.setName('raison').setDescription('Raison du ban').setRequired(false))
    .addIntegerOption(opt => opt.setName('jours').setDescription('Supprimer les messages des X derniers jours (0-7)').setMinValue(0).setMaxValue(7))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  async execute(interaction) {
    const target = interaction.options.getMember('membre');
    const reason = interaction.options.getString('raison') || 'Aucune raison';
    const days = interaction.options.getInteger('jours') || 0;

    if (!target) {
      return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
    }

    if (!target.bannable) {
      return interaction.reply({ embeds: [errorEmbed('Je ne peux pas bannir ce membre (rôle trop élevé ou permissions manquantes).')], ephemeral: true });
    }

    if (target.id === interaction.user.id) {
      return interaction.reply({ embeds: [errorEmbed('Tu ne peux pas te bannir toi-même.')], ephemeral: true });
    }

    // DM avant le ban
    try {
      await target.send({
        embeds: [errorEmbed(`Tu as été **banni** de **${interaction.guild.name}**.\nRaison: ${reason}`)],
      });
    } catch {
      // DM fermés
    }

    await target.ban({ deleteMessageDays: days, reason: `${reason} — par ${interaction.user.tag}` });

    addModLog('ban', target.id, interaction.user.id, reason);

    await interaction.reply({
      embeds: [successEmbed(`**${target.user.tag}** a été banni.\nRaison: ${reason}`)],
    });

    await sendLog(interaction.client, {
      title: '🔨 Membre banni',
      fields: [
        { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
        { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
        { name: 'Raison', value: reason, inline: false },
      ],
      color: '#FF0000',
      thumbnail: target.user.displayAvatarURL(),
    });
  },
};
