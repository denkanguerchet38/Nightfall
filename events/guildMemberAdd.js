const { PermissionsBitField } = require('discord.js');
const config = require('../config.json');
const { sendLog } = require('../utils/logger');
const { getSetting } = require('../database/db');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member) {
    const client = member.client;

    // ========== LOG ARRIVÉE ==========
    const accountAge = Math.floor((Date.now() - member.user.createdTimestamp) / 86400000);
    const suspicious = accountAge < 7;

    await sendLog(client, {
      title: '📥 Membre arrivé',
      description: `${member.user.tag} a rejoint le serveur`,
      fields: [
        { name: 'ID', value: member.id, inline: true },
        { name: 'Compte créé', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'Suspect ?', value: suspicious ? '⚠️ Compte < 7 jours' : '✅ Non', inline: true },
        { name: 'Membres', value: `${member.guild.memberCount}`, inline: true },
      ],
      color: suspicious ? '#FFA500' : '#2ECC71',
      thumbnail: member.user.displayAvatarURL(),
    });

    // ========== RAID SHIELD ==========
    if (!config.raidShield.enabled) return;

    const now = Date.now();
    const interval = config.raidShield.intervalSeconds * 1000;

    // Nettoyer les joins anciens
    client.raidJoins = client.raidJoins.filter(t => now - t < interval);
    client.raidJoins.push(now);

    if (client.raidJoins.length >= config.raidShield.joinThreshold && !client.raidLockdown) {
      client.raidLockdown = true;
      console.log('[NightFall] RAID SHIELD ACTIVÉ');

      // Verrouiller tous les salons textuels
      const guild = member.guild;
      const lockedChannels = [];

      for (const [, channel] of guild.channels.cache) {
        if (!channel.isTextBased() || channel.isThread()) continue;
        try {
          await channel.permissionOverwrites.edit(guild.roles.everyone, {
            SendMessages: false,
          }, { reason: 'NightFall Raid Shield — Lockdown automatique' });
          lockedChannels.push(channel.name);
        } catch (err) {
          // Pas les perms sur ce salon
        }
      }

      await sendLog(client, {
        title: '🛡️ RAID SHIELD ACTIVÉ',
        description: `**${config.raidShield.joinThreshold} joins en ${config.raidShield.intervalSeconds}s détectés !**\nTous les salons ont été verrouillés.`,
        fields: [
          { name: 'Salons verrouillés', value: `${lockedChannels.length}`, inline: true },
          { name: 'Durée lockdown', value: `${config.raidShield.lockdownDurationMin} min`, inline: true },
        ],
        color: '#FF0000',
      });

      // Déverrouiller après la durée configurée
      setTimeout(async () => {
        for (const [, channel] of guild.channels.cache) {
          if (!channel.isTextBased() || channel.isThread()) continue;
          try {
            await channel.permissionOverwrites.edit(guild.roles.everyone, {
              SendMessages: null,
            }, { reason: 'NightFall Raid Shield — Fin du lockdown' });
          } catch (err) {
            // Pas les perms
          }
        }

        client.raidLockdown = false;
        client.raidJoins = [];

        await sendLog(client, {
          title: '🛡️ RAID SHIELD DÉSACTIVÉ',
          description: 'Le lockdown est terminé. Les salons sont déverrouillés.',
          color: '#2ECC71',
        });

        console.log('[NightFall] Raid Shield désactivé — lockdown terminé');
      }, config.raidShield.lockdownDurationMin * 60 * 1000);
    }
  },
};
