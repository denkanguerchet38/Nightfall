const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');
const { getSetting } = require('../database/db');

/**
 * Envoie un embed de log dans le salon de logs configuré.
 * @param {import('discord.js').Client} client
 * @param {object} opts
 * @param {string} opts.title   - Titre du log
 * @param {string} opts.description - Description
 * @param {import('discord.js').ColorResolvable} [opts.color] - Couleur (défaut : embedColor)
 * @param {Array<{name:string, value:string, inline?:boolean}>} [opts.fields]
 * @param {string} [opts.thumbnail] - URL de la miniature
 */
async function sendLog(client, { title, description, color, fields, thumbnail }) {
  const channelId = getSetting('log_channel');
  if (!channelId) return;

  const channel = client.channels.cache.get(channelId);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setDescription(description || null)
    .setColor(color || config.embedColor)
    .setTimestamp()
    .setFooter({ text: config.footerText });

  if (fields && fields.length > 0) {
    embed.addFields(fields);
  }
  if (thumbnail) {
    embed.setThumbnail(thumbnail);
  }

  try {
    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error(`[NightFall] Erreur envoi log: ${err.message}`);
  }
}

module.exports = { sendLog };
