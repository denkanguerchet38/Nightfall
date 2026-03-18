require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Collection, Partials } = require('discord.js');
const { DisTube } = require('distube');
const { SpotifyPlugin } = require('@distube/spotify');
const { YtDlpPlugin } = require('@distube/yt-dlp');
const config = require('./config.json');

// ========== CLIENT ==========

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// ========== COMMANDES ==========

client.commands = new Collection();

const commandFolders = fs.readdirSync(path.join(__dirname, 'commands'));
for (const folder of commandFolders) {
  const folderPath = path.join(__dirname, 'commands', folder);
  if (!fs.statSync(folderPath).isDirectory()) continue;
  const commandFiles = fs.readdirSync(folderPath).filter(f => f.endsWith('.js'));
  for (const file of commandFiles) {
    const command = require(path.join(folderPath, file));
    if (command.data && command.execute) {
      client.commands.set(command.data.name, command);
    }
  }
}

// ========== EVENTS ==========

const eventFiles = fs.readdirSync(path.join(__dirname, 'events')).filter(f => f.endsWith('.js'));
for (const file of eventFiles) {
  const event = require(path.join(__dirname, 'events', file));
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args));
  } else {
    client.on(event.name, (...args) => event.execute(...args));
  }
}

// ========== DISTUBE (MUSIQUE) ==========

client.distube = new DisTube(client, {
  plugins: [
    new SpotifyPlugin(),
    new YtDlpPlugin(),
  ],
  emitNewSongOnly: true,
  leaveOnEmpty: config.music.leaveOnEmpty,
  leaveOnFinish: false,
  leaveOnStop: false,
});

// Events DisTube
const { nightfallEmbed, errorEmbed, progressBar, formatDuration } = require('./utils/embeds');

client.distube
  .on('playSong', (queue, song) => {
    const embed = nightfallEmbed()
      .setTitle('🎵 En lecture')
      .setDescription(`**[${song.name}](${song.url})**`)
      .addFields(
        { name: 'Durée', value: song.formattedDuration, inline: true },
        { name: 'Demandé par', value: `${song.user}`, inline: true },
        { name: 'Volume', value: `${queue.volume}%`, inline: true },
      )
      .setThumbnail(song.thumbnail);
    queue.textChannel.send({ embeds: [embed] });
  })
  .on('addSong', (queue, song) => {
    const embed = nightfallEmbed()
      .setTitle('➕ Ajouté à la file')
      .setDescription(`**[${song.name}](${song.url})**`)
      .addFields(
        { name: 'Durée', value: song.formattedDuration, inline: true },
        { name: 'Position', value: `#${queue.songs.length}`, inline: true },
      )
      .setThumbnail(song.thumbnail);
    queue.textChannel.send({ embeds: [embed] });
  })
  .on('addList', (queue, playlist) => {
    const embed = nightfallEmbed()
      .setTitle('📋 Playlist ajoutée')
      .setDescription(`**${playlist.name}** — ${playlist.songs.length} morceaux`);
    queue.textChannel.send({ embeds: [embed] });
  })
  .on('error', (channel, error) => {
    console.error('[DisTube Error]', error);
    if (channel) {
      channel.send({ embeds: [errorEmbed(`Erreur musique: ${error.message.slice(0, 200)}`)] });
    }
  })
  .on('empty', (queue) => {
    queue.textChannel.send({
      embeds: [nightfallEmbed().setDescription('👋 Salon vocal vide — je quitte.')],
    });
  })
  .on('finish', (queue) => {
    queue.textChannel.send({
      embeds: [nightfallEmbed().setDescription('🏁 File d\'attente terminée.')],
    });
  });

// ========== ANTI-SPAM (en mémoire) ==========

// Map: userId -> [timestamp, timestamp, ...]
client.antiSpamMap = new Map();

// ========== RAID SHIELD (en mémoire) ==========

client.raidJoins = [];
client.raidLockdown = false;

// ========== LOGIN ==========

client.login(process.env.BOT_TOKEN).catch(err => {
  console.error('[NightFall] Impossible de se connecter:', err.message);
  process.exit(1);
});
