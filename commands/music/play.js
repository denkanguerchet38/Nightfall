const { SlashCommandBuilder } = require('discord.js');
const { errorEmbed } = require('../../utils/embeds');
const config = require('../../config.json');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Jouer une musique ou une playlist')
    .addStringOption(opt =>
      opt.setName('recherche')
        .setDescription('Nom, URL YouTube ou lien Spotify')
        .setRequired(true)),

  async execute(interaction) {
    const voiceChannel = interaction.member.voice.channel;

    if (!voiceChannel) {
      return interaction.reply({ embeds: [errorEmbed('Tu dois être dans un salon vocal.')], ephemeral: true });
    }

    const botMember = interaction.guild.members.me;
    if (!voiceChannel.permissionsFor(botMember).has(['Connect', 'Speak'])) {
      return interaction.reply({ embeds: [errorEmbed('Je n\'ai pas la permission de rejoindre ou parler dans ce salon.')], ephemeral: true });
    }

    const query = interaction.options.getString('recherche');
    await interaction.deferReply();

    try {
      await interaction.client.distube.play(voiceChannel, query, {
        member: interaction.member,
        textChannel: interaction.channel,
        metadata: { interaction },
      });
      // L'embed "En lecture" / "Ajouté à la file" est géré par les events DisTube dans index.js
      await interaction.deleteReply().catch(() => {});
    } catch (error) {
      await interaction.editReply({
        embeds: [errorEmbed(`Impossible de jouer: ${error.message.slice(0, 200)}`)],
      });
    }
  },
};
