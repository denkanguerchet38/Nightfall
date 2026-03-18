const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { nightfallEmbed, successEmbed, errorEmbed } = require('../../utils/embeds');

// Playlists par défaut pour le quiz (recherches YouTube)
const QUIZ_PLAYLISTS = {
  'pop-fr': ['Stromae Alors on danse', 'Aya Nakamura Djadja', 'Indila Dernière Danse', 'Maître Gims Sapés comme jamais', 'Angèle Balance ton quoi', 'Jul En douceur', 'Nekfeu On verra', 'Ninho Jefe', 'Dadju Reine', 'Orelsan Basique'],
  'pop-us': ['The Weeknd Blinding Lights', 'Dua Lipa Levitating', 'Harry Styles As It Was', 'Billie Eilish Bad Guy', 'Post Malone Circles', 'Doja Cat Say So', 'Olivia Rodrigo Good 4 U', 'Lil Nas X Montero', 'SZA Kill Bill', 'Miley Cyrus Flowers'],
  'rock': ['Queen Bohemian Rhapsody', 'Nirvana Smells Like Teen Spirit', 'AC/DC Back in Black', 'Led Zeppelin Stairway to Heaven', 'Guns N Roses Sweet Child O Mine', 'Metallica Enter Sandman', 'The Rolling Stones Paint It Black', 'Pink Floyd Comfortably Numb', 'Bon Jovi Livin on a Prayer', 'Foo Fighters Everlong'],
};

// Map guildId -> quiz state
const activeQuizzes = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName('musicquiz')
    .setDescription('Lance un quiz musical !')
    .addSubcommand(sub =>
      sub.setName('start')
        .setDescription('Démarrer un quiz')
        .addStringOption(opt =>
          opt.setName('playlist')
            .setDescription('Catégorie musicale')
            .setRequired(true)
            .addChoices(
              { name: '🇫🇷 Pop FR / Rap FR', value: 'pop-fr' },
              { name: '🇺🇸 Pop US', value: 'pop-us' },
              { name: '🎸 Rock classique', value: 'rock' },
            ))
        .addIntegerOption(opt =>
          opt.setName('rounds')
            .setDescription('Nombre de manches (défaut: 5)')
            .setMinValue(3)
            .setMaxValue(15)))
    .addSubcommand(sub =>
      sub.setName('stop')
        .setDescription('Arrêter le quiz en cours')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'stop') {
      return stopQuiz(interaction);
    }

    // ========== START ==========
    const voiceChannel = interaction.member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ embeds: [errorEmbed('Tu dois être dans un salon vocal.')], ephemeral: true });
    }

    if (activeQuizzes.has(interaction.guildId)) {
      return interaction.reply({ embeds: [errorEmbed('Un quiz est déjà en cours ! Utilise `/musicquiz stop` pour l\'arrêter.')], ephemeral: true });
    }

    const playlistKey = interaction.options.getString('playlist');
    const rounds = interaction.options.getInteger('rounds') || 5;
    const songs = [...QUIZ_PLAYLISTS[playlistKey]];

    // Mélanger et prendre le nombre de rounds voulu
    shuffle(songs);
    const quizSongs = songs.slice(0, Math.min(rounds, songs.length));

    const state = {
      songs: quizSongs,
      currentRound: 0,
      scores: new Map(), // userId -> score
      active: true,
      voiceChannel,
      textChannel: interaction.channel,
    };

    activeQuizzes.set(interaction.guildId, state);

    await interaction.reply({
      embeds: [
        nightfallEmbed()
          .setTitle('🎵 Music Quiz — C\'est parti !')
          .setDescription(`**${quizSongs.length} manches** — Catégorie: **${playlistKey}**\n\nÉcoutez l'extrait et tapez le titre dans le chat !\nVous avez **30 secondes** par manche.`),
      ],
    });

    // Lancer la première manche après 3 secondes
    setTimeout(() => playRound(interaction, state), 3000);
  },
};

async function playRound(interaction, state) {
  if (!state.active || state.currentRound >= state.songs.length) {
    return endQuiz(interaction, state);
  }

  const songQuery = state.songs[state.currentRound];
  // Extraire le nom "propre" de la chanson (artiste + titre)
  const songName = songQuery;

  state.currentRound++;

  const embed = nightfallEmbed()
    .setTitle(`🎵 Manche ${state.currentRound}/${state.songs.length}`)
    .setDescription('🎧 Écoutez et devinez le titre !\nTapez votre réponse dans le chat.');

  await state.textChannel.send({ embeds: [embed] });

  // Jouer l'extrait
  try {
    await interaction.client.distube.play(state.voiceChannel, songQuery, {
      member: interaction.member,
      textChannel: state.textChannel,
    });
  } catch (err) {
    await state.textChannel.send({ embeds: [errorEmbed(`Impossible de jouer ce morceau, on passe...`)] });
    setTimeout(() => playRound(interaction, state), 2000);
    return;
  }

  // Collecter les réponses pendant 30s
  const filter = (msg) => {
    if (msg.author.bot) return false;
    if (!msg.member.voice.channel || msg.member.voice.channel.id !== state.voiceChannel.id) return false;
    return true;
  };

  const collector = state.textChannel.createMessageCollector({ filter, time: 30_000 });
  let found = false;

  collector.on('collect', (msg) => {
    const guess = msg.content.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const answer = songName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    // Vérifier si la réponse contient des mots clés du titre (au moins 60% des mots)
    const answerWords = answer.split(/\s+/).filter(w => w.length > 2);
    const matchedWords = answerWords.filter(w => guess.includes(w));
    const matchRatio = matchedWords.length / answerWords.length;

    if (matchRatio >= 0.5) {
      found = true;
      const userId = msg.author.id;
      const currentScore = state.scores.get(userId) || 0;
      state.scores.set(userId, currentScore + 1);

      state.textChannel.send({
        embeds: [
          successEmbed(`🎉 **${msg.author.username}** a trouvé ! C'était **${songName}**\n+1 point ! (Total: ${currentScore + 1})`),
        ],
      });

      collector.stop('found');
    }
  });

  collector.on('end', async (_, reason) => {
    // Stopper la musique
    const queue = interaction.client.distube.getQueue(interaction.guildId);
    if (queue) {
      try { await queue.stop(); } catch {}
    }

    if (!found) {
      await state.textChannel.send({
        embeds: [
          nightfallEmbed()
            .setTitle('⏰ Temps écoulé !')
            .setDescription(`La réponse était: **${songName}**`)
            .setColor('#E74C3C'),
        ],
      });
    }

    // Manche suivante après 3 secondes
    if (state.active) {
      setTimeout(() => playRound(interaction, state), 3000);
    }
  });
}

async function endQuiz(interaction, state) {
  state.active = false;
  activeQuizzes.delete(interaction.guildId);

  // Stopper la musique
  const queue = interaction.client.distube.getQueue(interaction.guildId);
  if (queue) {
    try { await queue.stop(); } catch {}
  }

  // Classement
  const sorted = [...state.scores.entries()]
    .sort((a, b) => b[1] - a[1]);

  let leaderboard = '';
  const medals = ['🥇', '🥈', '🥉'];

  if (sorted.length === 0) {
    leaderboard = '*Personne n\'a trouvé de réponse !*';
  } else {
    leaderboard = sorted.map(([userId, score], i) => {
      const medal = medals[i] || `**${i + 1}.**`;
      return `${medal} <@${userId}> — **${score}** point(s)`;
    }).join('\n');
  }

  await state.textChannel.send({
    embeds: [
      nightfallEmbed()
        .setTitle('🏆 Music Quiz — Résultats')
        .setDescription(leaderboard)
        .addFields({ name: 'Manches jouées', value: `${state.currentRound}`, inline: true }),
    ],
  });
}

function stopQuiz(interaction) {
  const state = activeQuizzes.get(interaction.guildId);
  if (!state) {
    return interaction.reply({ embeds: [errorEmbed('Aucun quiz en cours.')], ephemeral: true });
  }

  state.active = false;
  interaction.reply({ embeds: [successEmbed('Quiz arrêté ! Affichage des résultats...')] });
  endQuiz(interaction, state);
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
}
