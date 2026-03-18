const { sendLog } = require('../utils/logger');

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    const member = newState.member || oldState.member;
    if (!member || member.user.bot) return;

    // Rejoint un vocal
    if (!oldState.channelId && newState.channelId) {
      await sendLog(newState.client, {
        title: '🔊 Connexion vocale',
        description: `**${member.user.tag}** a rejoint **${newState.channel.name}**`,
        color: '#2ECC71',
      });
      return;
    }

    // Quitté un vocal
    if (oldState.channelId && !newState.channelId) {
      await sendLog(newState.client, {
        title: '🔇 Déconnexion vocale',
        description: `**${member.user.tag}** a quitté **${oldState.channel.name}**`,
        color: '#E74C3C',
      });
      return;
    }

    // Changé de vocal
    if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
      await sendLog(newState.client, {
        title: '🔄 Déplacement vocal',
        description: `**${member.user.tag}**: **${oldState.channel.name}** → **${newState.channel.name}**`,
        color: '#3498DB',
      });
    }
  },
};
