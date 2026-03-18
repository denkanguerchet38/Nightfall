const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { nightfallEmbed, successEmbed, errorEmbed } = require('../../utils/embeds');
const { sendLog } = require('../../utils/logger');
const { addWarn, getWarns, getWarnCount, clearWarns, removeWarn, addModLog } = require('../../database/db');
const config = require('../../config.json');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Gérer les avertissements')
    .addSubcommand(sub =>
      sub.setName('add')
        .setDescription('Avertir un membre')
        .addUserOption(opt => opt.setName('membre').setDescription('Le membre à avertir').setRequired(true))
        .addStringOption(opt => opt.setName('raison').setDescription('Raison du warn').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('list')
        .setDescription('Voir les warns d\'un membre')
        .addUserOption(opt => opt.setName('membre').setDescription('Le membre').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('remove')
        .setDescription('Retirer un warn par ID')
        .addIntegerOption(opt => opt.setName('id').setDescription('ID du warn').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('clear')
        .setDescription('Effacer tous les warns d\'un membre')
        .addUserOption(opt => opt.setName('membre').setDescription('Le membre').setRequired(true)))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    // ========== ADD ==========
    if (sub === 'add') {
      const target = interaction.options.getMember('membre');
      const reason = interaction.options.getString('raison');

      if (!target) {
        return interaction.reply({ embeds: [errorEmbed('Membre introuvable.')], ephemeral: true });
      }

      if (target.user.bot) {
        return interaction.reply({ embeds: [errorEmbed('Tu ne peux pas warn un bot.')], ephemeral: true });
      }

      const totalWarns = addWarn(target.id, interaction.user.id, reason);

      addModLog('warn', target.id, interaction.user.id, reason, `Warn #${totalWarns}`);

      // Notifier le membre par DM
      try {
        await target.send({
          embeds: [
            nightfallEmbed()
              .setTitle('⚠️ Avertissement reçu')
              .setDescription(`Tu as reçu un warn sur **${interaction.guild.name}**`)
              .addFields(
                { name: 'Raison', value: reason, inline: false },
                { name: 'Total warns', value: `${totalWarns}`, inline: true },
              ),
          ],
        });
      } catch {}

      await interaction.reply({
        embeds: [
          successEmbed(`**${target.user.tag}** a reçu un avertissement.\nRaison: ${reason}\nTotal: **${totalWarns}** warn(s)`),
        ],
      });

      await sendLog(interaction.client, {
        title: '⚠️ Warn ajouté',
        fields: [
          { name: 'Membre', value: `${target.user.tag} (${target.id})`, inline: true },
          { name: 'Modérateur', value: `${interaction.user.tag}`, inline: true },
          { name: 'Raison', value: reason, inline: false },
          { name: 'Total warns', value: `${totalWarns}`, inline: true },
        ],
        color: '#FFA500',
        thumbnail: target.user.displayAvatarURL(),
      });

      // ========== AUTO-ESCALATION ==========
      await handleEscalation(interaction, target, totalWarns);
    }

    // ========== LIST ==========
    if (sub === 'list') {
      const user = interaction.options.getUser('membre');
      const warns = getWarns(user.id);

      if (warns.length === 0) {
        return interaction.reply({
          embeds: [nightfallEmbed().setDescription(`**${user.tag}** n'a aucun warn.`)],
          ephemeral: true,
        });
      }

      const list = warns.slice(0, 15).map((w, i) => {
        const date = new Date(w.created_at + 'Z').toLocaleDateString('fr-FR');
        return `**#${w.id}** — ${date}\nRaison: ${w.reason}\nPar: <@${w.moderator_id}>`;
      }).join('\n\n');

      const embed = nightfallEmbed()
        .setTitle(`⚠️ Warns de ${user.tag}`)
        .setDescription(list)
        .setThumbnail(user.displayAvatarURL())
        .addFields({ name: 'Total', value: `${warns.length} warn(s)`, inline: true });

      await interaction.reply({ embeds: [embed] });
    }

    // ========== REMOVE ==========
    if (sub === 'remove') {
      const id = interaction.options.getInteger('id');
      const result = removeWarn(id);

      if (result.changes === 0) {
        return interaction.reply({ embeds: [errorEmbed(`Warn #${id} introuvable.`)], ephemeral: true });
      }

      await interaction.reply({ embeds: [successEmbed(`Warn **#${id}** supprimé.`)] });
    }

    // ========== CLEAR ==========
    if (sub === 'clear') {
      const user = interaction.options.getUser('membre');
      const result = clearWarns(user.id);

      await interaction.reply({
        embeds: [successEmbed(`**${result.changes}** warn(s) supprimé(s) pour **${user.tag}**.`)],
      });

      await sendLog(interaction.client, {
        title: '🧹 Warns effacés',
        description: `**${interaction.user.tag}** a effacé tous les warns de **${user.tag}**`,
        color: '#2ECC71',
      });
    }
  },
};

/**
 * Auto-escalation : timeout, kick ou ban selon le nombre de warns.
 */
async function handleEscalation(interaction, target, totalWarns) {
  const escalation = config.warnEscalation;
  const action = escalation[String(totalWarns)];
  if (!action) return;

  try {
    if (action.startsWith('timeout_')) {
      const minutes = parseInt(action.split('_')[1].replace('m', ''));
      const ms = minutes * 60 * 1000;
      await target.timeout(ms, `Auto-escalation NightFall: ${totalWarns} warns`);

      addModLog('auto_timeout', target.id, 'NightFall', `Auto-escalation: ${totalWarns} warns`, `${minutes} min`);

      await interaction.followUp({
        embeds: [
          nightfallEmbed()
            .setTitle('⚡ Auto-Escalation')
            .setDescription(`**${target.user.tag}** a été timeout **${minutes} min** (${totalWarns} warns)`),
        ],
      });
    }

    if (action === 'kick' && target.kickable) {
      try {
        await target.send({
          embeds: [errorEmbed(`Tu as été **expulsé** de **${interaction.guild.name}** (${totalWarns} warns).`)],
        });
      } catch {}

      await target.kick(`Auto-escalation NightFall: ${totalWarns} warns`);
      addModLog('auto_kick', target.id, 'NightFall', `Auto-escalation: ${totalWarns} warns`);

      await interaction.followUp({
        embeds: [
          nightfallEmbed()
            .setTitle('⚡ Auto-Escalation')
            .setDescription(`**${target.user.tag}** a été **kick** (${totalWarns} warns)`),
        ],
      });
    }

    if (action === 'ban' && target.bannable) {
      try {
        await target.send({
          embeds: [errorEmbed(`Tu as été **banni** de **${interaction.guild.name}** (${totalWarns} warns).`)],
        });
      } catch {}

      await target.ban({ reason: `Auto-escalation NightFall: ${totalWarns} warns` });
      addModLog('auto_ban', target.id, 'NightFall', `Auto-escalation: ${totalWarns} warns`);

      await interaction.followUp({
        embeds: [
          nightfallEmbed()
            .setTitle('⚡ Auto-Escalation')
            .setDescription(`**${target.user.tag}** a été **banni** (${totalWarns} warns)`),
        ],
      });
    }
  } catch (err) {
    console.error(`[NightFall] Erreur auto-escalation: ${err.message}`);
  }
}
