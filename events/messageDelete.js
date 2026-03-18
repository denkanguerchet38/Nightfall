const { sendLog } = require('../utils/logger');

module.exports = {
  name: 'messageDelete',
  async execute(message) {
    if (!message.guild || message.author?.bot) return;
    // Les messages partiels n'ont pas de contenu
    if (!message.content && !message.attachments.size) return;

    const fields = [
      { name: 'Auteur', value: message.author ? `${message.author.tag} (${message.author.id})` : 'Inconnu', inline: true },
      { name: 'Salon', value: `${message.channel}`, inline: true },
    ];

    if (message.content) {
      fields.push({ name: 'Contenu', value: message.content.slice(0, 1024), inline: false });
    }

    if (message.attachments.size > 0) {
      const attachList = message.attachments.map(a => a.name).join(', ');
      fields.push({ name: 'Pièces jointes', value: attachList, inline: false });
    }

    await sendLog(message.client, {
      title: '🗑️ Message supprimé',
      fields,
      color: '#E74C3C',
      thumbnail: message.author?.displayAvatarURL() || null,
    });
  },
};
