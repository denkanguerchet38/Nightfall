const { ActivityType } = require('discord.js');

module.exports = {
  name: 'ready',
  once: true,
  execute(client) {
    console.log(`[NightFall] Connecté en tant que ${client.user.tag}`);
    console.log(`[NightFall] ${client.commands.size} commandes chargées`);
    console.log(`[NightFall] Présent sur ${client.guilds.cache.size} serveur(s)`);

    client.user.setActivity('la nuit tomber 🌙', { type: ActivityType.Watching });
  },
};
