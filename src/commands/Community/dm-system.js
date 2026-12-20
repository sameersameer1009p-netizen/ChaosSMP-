
const {
    SlashCommandBuilder,
    PermissionFlagsBits
} = require("discord.js");

const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "dm-users.json");

function loadUsers() {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    } catch {
        return [];
    }
}

function saveUsers(users) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2));
}

module.exports = {
    data: [
        new SlashCommandBuilder()
            .setName("dm-enable")
            .setDescription("Allow TitanBot to DM you"),

        new SlashCommandBuilder()
            .setName("dm-disable")
            .setDescription("Stop receiving TitanBot DMs"),

        new SlashCommandBuilder()
            .setName("dm-send")
            .setDescription("Send an announcement to opted-in members")
            .addStringOption(option =>
                option.setName("message")
                    .setDescription("Announcement message")
                    .setRequired(true)
            )
            .setDefaultMemberPermissions(
                PermissionFlagsBits.Administrator
            )
    ],

    async execute(interaction) {
        const users = loadUsers();
        const command = interaction.commandName;

        if (command === "dm-enable") {
            if (!users.includes(interaction.user.id)) {
                users.push(interaction.user.id);
                saveUsers(users);
            }

            return interaction.reply({
                content: "✅ You have enabled TitanBot DMs!",
                ephemeral: true
            });
        }

        if (command === "dm-disable") {
            saveUsers(
                users.filter(id => id !== interaction.user.id)
            );

            return interaction.reply({
                content: "✅ TitanBot DMs disabled!",
                ephemeral: true
            });
        }

        if (command === "dm-send") {
            if (!interaction.memberPermissions.has(
                PermissionFlagsBits.Administrator
            )) {
                return interaction.reply({
                    content: "❌ Administrator permission required.",
                    ephemeral: true
                });
            }

            const message = interaction.options.getString("message");

            await interaction.deferReply({ ephemeral: true });

            let sent = 0;
            let failed = 0;

            for (const userId of users) {
                try {
                    const user = await interaction.client.users.fetch(userId);
                    await user.send(message);
                    sent++;
                } catch {
                    failed++;
                }

                await new Promise(resolve =>
                    setTimeout(resolve, 1500)
                );
            }

            return interaction.editReply(
                `✅ DM announcement completed!\n` +
                `📨 Sent: ${sent}\n` +
                `❌ Failed: ${failed}`
            );
        }
    }
};
