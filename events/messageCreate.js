const config = require('../config.json');
const { sendLog } = require('../utils/logger');
const { addModLog } = require('../database/db');

module.exports = {
  name: 'messageCreate',
  async execute(message) {
    if (message.author.bot || !message.guild) return;

    // Ignorer les admins
    if (message.member.permissions.has('Administrator')) return;

    // ========== AUTO-MOD ==========
    if (config.automod.enabled) {
      const content = message.content.toLowerCase();

      // Mots interdits
      const found = config.automod.bannedWords.find(w => content.includes(w.toLowerCase()));
      if (found) {
        await message.delete().catch(() => {});
        await message.channel.send({
          content: `${message.author}, ton message a été supprimé (mot interdit).`,
        }).then(msg => setTimeout(() => msg.delete().catch(() => {}), 5000));

        addModLog('automod_word', message.author.id, 'NightFall', `Mot interdit: ${found}`);
        await sendLog(message.client, {
          title: '🛡️ Auto-Mod — Mot interdit',
          description: `**${message.author.tag}** a utilisé un mot interdit dans ${message.channel}`,
          fields: [
            { name: 'Mot détecté', value: `||${found}||`, inline: true },
            { name: 'Message', value: message.content.slice(0, 500), inline: false },
          ],
          color: '#FFA500',
        });
        return;
      }

      // Liens d'invitation Discord
      if (config.automod.blockInviteLinks) {
        const inviteRegex = /(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i;
        if (inviteRegex.test(message.content)) {
          await message.delete().catch(() => {});
          await message.channel.send({
            content: `${message.author}, les liens d'invitation ne sont pas autorisés.`,
          }).then(msg => setTimeout(() => msg.delete().catch(() => {}), 5000));

          addModLog('automod_invite', message.author.id, 'NightFall', 'Lien d\'invitation');
          await sendLog(message.client, {
            title: '🛡️ Auto-Mod — Lien d\'invitation',
            description: `**${message.author.tag}** a posté un lien d'invitation dans ${message.channel}`,
            color: '#FFA500',
          });
          return;
        }
      }

      // Trop de mentions
      if (message.mentions.users.size + message.mentions.roles.size > config.automod.maxMentions) {
        await message.delete().catch(() => {});
        await message.channel.send({
          content: `${message.author}, trop de mentions dans un seul message.`,
        }).then(msg => setTimeout(() => msg.delete().catch(() => {}), 5000));

        addModLog('automod_mentions', message.author.id, 'NightFall', 'Mention spam');
        await sendLog(message.client, {
          title: '🛡️ Auto-Mod — Mention spam',
          description: `**${message.author.tag}** a mentionné trop de personnes dans ${message.channel}`,
          color: '#FFA500',
        });
        return;
      }
    }

    // ========== ANTI-SPAM ==========
    if (config.antispam.enabled) {
      const now = Date.now();
      const userId = message.author.id;

      if (!message.client.antiSpamMap.has(userId)) {
        message.client.antiSpamMap.set(userId, []);
      }

      const timestamps = message.client.antiSpamMap.get(userId);
      // Nettoyer les anciens timestamps
      const recent = timestamps.filter(t => now - t < config.antispam.intervalMs);
      recent.push(now);
      message.client.antiSpamMap.set(userId, recent);

      if (recent.length >= config.antispam.maxMessages) {
        // Reset le compteur
        message.client.antiSpamMap.set(userId, []);

        const duration = config.antispam.timeoutDurationMin * 60 * 1000;
        try {
          await message.member.timeout(duration, 'Anti-spam NightFall');
          await message.channel.send({
            content: `${message.author} a été timeout ${config.antispam.timeoutDurationMin} min (spam).`,
          }).then(msg => setTimeout(() => msg.delete().catch(() => {}), 8000));

          addModLog('antispam', message.author.id, 'NightFall', 'Spam détecté',
            `${config.antispam.maxMessages} messages en ${config.antispam.intervalMs}ms`);
          await sendLog(message.client, {
            title: '⚡ Anti-Spam — Timeout',
            description: `**${message.author.tag}** a été timeout pour spam`,
            fields: [
              { name: 'Durée', value: `${config.antispam.timeoutDurationMin} min`, inline: true },
              { name: 'Salon', value: `${message.channel}`, inline: true },
            ],
            color: '#FF4500',
          });
        } catch (err) {
          // Pas les perms pour timeout
        }
      }
    }
  },
};
