const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { nightfallEmbed, successEmbed, errorEmbed } = require('../../utils/embeds');
const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '..', '..', 'config.json');

function loadConfig() {
  delete require.cache[require.resolve('../../config.json')];
  return require('../../config.json');
}

function saveConfig(cfg) {
  fs.writeFileSync(configPath, JSON.stringify(cfg, null, 2));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('automod')
    .setDescription('Configurer l\'auto-modération')
    .addSubcommand(sub =>
      sub.setName('status')
        .setDescription('Voir la configuration actuelle'))
    .addSubcommand(sub =>
      sub.setName('toggle')
        .setDescription('Activer/désactiver un module')
        .addStringOption(opt =>
          opt.setName('module')
            .setDescription('Le module à toggle')
            .setRequired(true)
            .addChoices(
              { name: 'Auto-mod (mots/liens/mentions)', value: 'automod' },
              { name: 'Anti-spam', value: 'antispam' },
              { name: 'Raid Shield', value: 'raidShield' },
              { name: 'Bloquer invitations', value: 'blockInvites' },
              { name: 'Bloquer liens externes', value: 'blockLinks' },
            )))
    .addSubcommand(sub =>
      sub.setName('addword')
        .setDescription('Ajouter un mot interdit')
        .addStringOption(opt => opt.setName('mot').setDescription('Le mot à bloquer').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('removeword')
        .setDescription('Retirer un mot interdit')
        .addStringOption(opt => opt.setName('mot').setDescription('Le mot à retirer').setRequired(true)))
    .addSubcommand(sub =>
      sub.setName('antispam')
        .setDescription('Configurer l\'anti-spam')
        .addIntegerOption(opt => opt.setName('messages').setDescription('Nombre max de messages').setMinValue(3).setMaxValue(20))
        .addIntegerOption(opt => opt.setName('intervalle').setDescription('Intervalle en secondes').setMinValue(2).setMaxValue(30))
        .addIntegerOption(opt => opt.setName('timeout').setDescription('Durée du timeout en minutes').setMinValue(1).setMaxValue(60)))
    .addSubcommand(sub =>
      sub.setName('raidshield')
        .setDescription('Configurer le Raid Shield')
        .addIntegerOption(opt => opt.setName('seuil').setDescription('Nombre de joins pour déclencher').setMinValue(3).setMaxValue(30))
        .addIntegerOption(opt => opt.setName('intervalle').setDescription('Intervalle en secondes').setMinValue(5).setMaxValue(60))
        .addIntegerOption(opt => opt.setName('lockdown').setDescription('Durée du lockdown en minutes').setMinValue(1).setMaxValue(30)))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const cfg = loadConfig();

    // ========== STATUS ==========
    if (sub === 'status') {
      const words = cfg.automod.bannedWords.length > 0
        ? cfg.automod.bannedWords.map(w => `\`${w}\``).join(', ')
        : 'Aucun';

      const embed = nightfallEmbed()
        .setTitle('⚙️ Configuration Auto-Mod')
        .addFields(
          { name: '🛡️ Auto-Mod', value: cfg.automod.enabled ? '✅ Activé' : '❌ Désactivé', inline: true },
          { name: '⚡ Anti-Spam', value: cfg.antispam.enabled ? '✅ Activé' : '❌ Désactivé', inline: true },
          { name: '🛡️ Raid Shield', value: cfg.raidShield.enabled ? '✅ Activé' : '❌ Désactivé', inline: true },
          { name: '🔗 Block invitations', value: cfg.automod.blockInviteLinks ? '✅' : '❌', inline: true },
          { name: '🌐 Block liens ext.', value: cfg.automod.blockExternalLinks ? '✅' : '❌', inline: true },
          { name: '📢 Max mentions', value: `${cfg.automod.maxMentions}`, inline: true },
          { name: '💬 Anti-spam', value: `${cfg.antispam.maxMessages} msg / ${cfg.antispam.intervalMs / 1000}s → timeout ${cfg.antispam.timeoutDurationMin} min`, inline: false },
          { name: '🚨 Raid Shield', value: `${cfg.raidShield.joinThreshold} joins / ${cfg.raidShield.intervalSeconds}s → lockdown ${cfg.raidShield.lockdownDurationMin} min`, inline: false },
          { name: '🚫 Mots interdits', value: words.slice(0, 1024), inline: false },
        );

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // ========== TOGGLE ==========
    if (sub === 'toggle') {
      const mod = interaction.options.getString('module');
      let label, newState;

      switch (mod) {
        case 'automod':
          cfg.automod.enabled = !cfg.automod.enabled;
          label = 'Auto-Mod'; newState = cfg.automod.enabled;
          break;
        case 'antispam':
          cfg.antispam.enabled = !cfg.antispam.enabled;
          label = 'Anti-Spam'; newState = cfg.antispam.enabled;
          break;
        case 'raidShield':
          cfg.raidShield.enabled = !cfg.raidShield.enabled;
          label = 'Raid Shield'; newState = cfg.raidShield.enabled;
          break;
        case 'blockInvites':
          cfg.automod.blockInviteLinks = !cfg.automod.blockInviteLinks;
          label = 'Block invitations'; newState = cfg.automod.blockInviteLinks;
          break;
        case 'blockLinks':
          cfg.automod.blockExternalLinks = !cfg.automod.blockExternalLinks;
          label = 'Block liens externes'; newState = cfg.automod.blockExternalLinks;
          break;
      }

      saveConfig(cfg);
      await interaction.reply({
        embeds: [successEmbed(`**${label}** est maintenant ${newState ? '✅ activé' : '❌ désactivé'}.`)],
      });
    }

    // ========== ADD WORD ==========
    if (sub === 'addword') {
      const word = interaction.options.getString('mot').toLowerCase();
      if (cfg.automod.bannedWords.includes(word)) {
        return interaction.reply({ embeds: [errorEmbed(`\`${word}\` est déjà dans la liste.`)], ephemeral: true });
      }
      cfg.automod.bannedWords.push(word);
      saveConfig(cfg);
      await interaction.reply({ embeds: [successEmbed(`\`${word}\` ajouté aux mots interdits.`)] });
    }

    // ========== REMOVE WORD ==========
    if (sub === 'removeword') {
      const word = interaction.options.getString('mot').toLowerCase();
      const idx = cfg.automod.bannedWords.indexOf(word);
      if (idx === -1) {
        return interaction.reply({ embeds: [errorEmbed(`\`${word}\` n'est pas dans la liste.`)], ephemeral: true });
      }
      cfg.automod.bannedWords.splice(idx, 1);
      saveConfig(cfg);
      await interaction.reply({ embeds: [successEmbed(`\`${word}\` retiré des mots interdits.`)] });
    }

    // ========== ANTISPAM CONFIG ==========
    if (sub === 'antispam') {
      const msgs = interaction.options.getInteger('messages');
      const interval = interaction.options.getInteger('intervalle');
      const timeout = interaction.options.getInteger('timeout');

      if (msgs) cfg.antispam.maxMessages = msgs;
      if (interval) cfg.antispam.intervalMs = interval * 1000;
      if (timeout) cfg.antispam.timeoutDurationMin = timeout;

      saveConfig(cfg);
      await interaction.reply({
        embeds: [successEmbed(`Anti-spam mis à jour: **${cfg.antispam.maxMessages}** msgs / **${cfg.antispam.intervalMs / 1000}**s → timeout **${cfg.antispam.timeoutDurationMin}** min`)],
      });
    }

    // ========== RAIDSHIELD CONFIG ==========
    if (sub === 'raidshield') {
      const seuil = interaction.options.getInteger('seuil');
      const interval = interaction.options.getInteger('intervalle');
      const lockdown = interaction.options.getInteger('lockdown');

      if (seuil) cfg.raidShield.joinThreshold = seuil;
      if (interval) cfg.raidShield.intervalSeconds = interval;
      if (lockdown) cfg.raidShield.lockdownDurationMin = lockdown;

      saveConfig(cfg);
      await interaction.reply({
        embeds: [successEmbed(`Raid Shield mis à jour: **${cfg.raidShield.joinThreshold}** joins / **${cfg.raidShield.intervalSeconds}**s → lockdown **${cfg.raidShield.lockdownDurationMin}** min`)],
      });
    }
  },
};
