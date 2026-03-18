const { sendLog } = require('../utils/logger');

module.exports = {
  name: 'messageUpdate',
  async execute(oldMessage, newMessage) {
    if (!newMessage.guild || newMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;
    if (!oldMessage.content || !newMessage.content) return;

    await sendLog(newMessage.client, {
      title: '✏️ Message modifié',
      fields: [
        { name: 'Auteur', value: `${newMessage.author.tag} (${newMessage.author.id})`, inline: true },
        { name: 'Salon', value: `${newMessage.channel}`, inline: true },
        { name: 'Avant', value: oldMessage.content.slice(0, 1024), inline: false },
        { name: 'Après', value: newMessage.content.slice(0, 1024), inline: false },
        { name: 'Lien', value: `[Aller au message](${newMessage.url})`, inline: false },
      ],
      color: '#3498DB',
      thumbnail: newMessage.author.displayAvatarURL(),
    });
  },
};
