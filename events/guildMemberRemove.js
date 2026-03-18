const { sendLog } = require('../utils/logger');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member) {
    const roles = member.roles.cache
      .filter(r => r.id !== member.guild.id)
      .map(r => r.name)
      .join(', ') || 'Aucun';

    await sendLog(member.client, {
      title: '📤 Membre parti',
      description: `**${member.user.tag}** a quitté le serveur`,
      fields: [
        { name: 'ID', value: member.id, inline: true },
        { name: 'Rôles', value: roles.slice(0, 1024), inline: false },
        { name: 'Membres', value: `${member.guild.memberCount}`, inline: true },
      ],
      color: '#E74C3C',
      thumbnail: member.user.displayAvatarURL(),
    });
  },
};
