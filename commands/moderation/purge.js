const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { successEmbed, errorEmbed } = require('../../utils/embeds');
const { sendLog } = require('../../utils/logger');
const { addModLog } = require('../../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Supprimer des messages en masse')
    .addIntegerOption(opt =>
      opt.setName('nombre')
        .setDescription('Nombre de messages à supprimer (1-100)')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(100))
    .addUserOption(opt => opt.setName('membre').setDescription('Filtrer par membre (optionnel)'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    const amount = interaction.options.getInteger('nombre');
    const targetUser = interaction.options.getUser('membre');

    await interaction.deferReply({ ephemeral: true });

    try {
      let messages = await interaction.channel.messages.fetch({ limit: 100 });

      if (targetUser) {
        messages = messages.filter(m => m.author.id === targetUser.id);
      }

      // Discord ne peut pas supprimer les messages > 14 jours
      const twoWeeks = Date.now() - 14 * 24 * 60 * 60 * 1000;
      messages = messages.filter(m => m.createdTimestamp > twoWeeks);

      const toDelete = [...messages.values()].slice(0, amount);

      if (toDelete.length === 0) {
        return interaction.editReply({ embeds: [errorEmbed('Aucun message à supprimer (trop anciens ou aucun résultat).')] });
      }

      const deleted = await interaction.channel.bulkDelete(toDelete, true);

      addModLog('purge', interaction.user.id, interaction.user.id, `${deleted.size} messages`,
        targetUser ? `Filtre: ${targetUser.tag}` : null);

      await interaction.editReply({
        embeds: [successEmbed(`**${deleted.size}** message(s) supprimé(s).${targetUser ? ` (de ${targetUser.tag})` : ''}`)],
      });

      await sendLog(interaction.client, {
        title: '🧹 Purge',
        fields: [
          { name: 'Modérateur', value: interaction.user.tag, inline: true },
          { name: 'Salon', value: `${interaction.channel}`, inline: true },
          { name: 'Messages supprimés', value: `${deleted.size}`, inline: true },
          ...(targetUser ? [{ name: 'Filtre membre', value: targetUser.tag, inline: true }] : []),
        ],
        color: '#9B59B6',
      });
    } catch (error) {
      await interaction.editReply({ embeds: [errorEmbed(`Erreur: ${error.message}`)] });
    }
  },
};
