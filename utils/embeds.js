const { EmbedBuilder } = require('discord.js');
const config = require('../config.json');

/**
 * Crée un embed NightFall pré-configuré.
 */
function nightfallEmbed() {
  return new EmbedBuilder()
    .setColor(config.embedColor)
    .setFooter({ text: config.footerText })
    .setTimestamp();
}

/**
 * Embed de succès (vert).
 */
function successEmbed(description) {
  return new EmbedBuilder()
    .setColor('#2ECC71')
    .setDescription(`✅ ${description}`)
    .setFooter({ text: config.footerText })
    .setTimestamp();
}

/**
 * Embed d'erreur (rouge foncé).
 */
function errorEmbed(description) {
  return new EmbedBuilder()
    .setColor('#E74C3C')
    .setDescription(`❌ ${description}`)
    .setFooter({ text: config.footerText })
    .setTimestamp();
}

/**
 * Barre de progression visuelle.
 * @param {number} current - Position actuelle (secondes)
 * @param {number} total   - Durée totale (secondes)
 * @param {number} [length=20] - Longueur de la barre en caractères
 * @returns {string}
 */
function progressBar(current, total, length = 20) {
  const progress = Math.round((current / total) * length);
  const filled = '▓'.repeat(Math.min(progress, length));
  const empty = '░'.repeat(Math.max(length - progress, 0));
  return `${filled}${empty}`;
}

/**
 * Formatte des secondes en MM:SS ou HH:MM:SS.
 */
function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

module.exports = { nightfallEmbed, successEmbed, errorEmbed, progressBar, formatDuration };
