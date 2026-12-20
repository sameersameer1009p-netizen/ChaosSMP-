
import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { getFromDb, setInDb } from '../../utils/database.js';
import { withErrorHandling } from '../../utils/errorHandler.js';

export default {
    category: 'Community',

    data: new SlashCommandBuilder()
        .setName('dm')
        .setDescription('Manage TitanBot announcement DMs')
        .addSubcommand(s =>
            s.setName('enable')
                .setDescription('Opt in to bot announcements'))
        .addSubcommand(s =>
            s.setName('disable')
                .setDescription('Opt out of bot announcements'))
        .addSubcommand(s =>
            s.setName('send')
                .setDescription('Send an announcement to opted-in members')
                .addStringOption(o =>
                    o.setName('message')
                        .setDescription('Announcement text')
                        .setRequired(true)
                        .setMaxLength(1500))),

    execute: withErrorHandling(async interaction => {
        if (!interaction.inGuild()) {
            return interaction.reply({
                content: 'Use this command inside your server.',
                ephemeral: true
            });
        }

        const guildId = interaction.guildId;
        const userId = interaction.user.id;
        const key = `dm_optins:${guildId}`;
        const action = interaction.options.getSubcommand();

        let users = await getFromDb(key, []);
        if (!Array.isArray(users)) users = [];

        if (action === 'enable') {
            if (!users.includes(userId)) users.push(userId);
            await setInDb(key, users);

            return interaction.reply({
                content: '✅ You opted in to TitanBot announcements.',
                ephemeral: true
            });
        }

        if (action === 'disable') {
            users = users.filter(id => id !== userId);
            await setInDb(key, users);

            return interaction.reply({
                content: '✅ You opted out of TitanBot announcements.',
                ephemeral: true
            });
        }

        if (action === 'send') {
            if (!interaction.memberPermissions.has(
                PermissionFlagsBits.ManageGuild
            )) {
                return interaction.reply({
                    content: '❌ Manage Server permission required.',
                    ephemeral: true
                });
            }

            const message = interaction.options.getString('message');

            await interaction.deferReply({ ephemeral: true });

            let sent = 0;
            let failed = 0;

            for (const id of users) {
                try {
                    const user = await interaction.client.users.fetch(id);
                    await user.send({
                        content: message,
                        allowedMentions: { parse: [] }
                    });
                    sent++;
                } catch {
                    failed++;
                }

                await new Promise(resolve => setTimeout(resolve, 1200));
            }

            return interaction.editReply(
                `📨 Announcement finished!\n` +
                `✅ Sent: ${sent}\n❌ Failed: ${failed}`
            );
        }
    }, { type: 'command', commandName: 'dm' })
};
