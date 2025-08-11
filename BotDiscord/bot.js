const { Client, GatewayIntentBits, Partials, PermissionsBitField, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const fs = require('fs');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

const PREFIX = 'hn!';
let config = {
    trigger: '',
    chude: '',
    ghichu: '',
    buttons: [],
    allowedChannels: [],
    stickMessages: {}
};

// Đọc file config nếu có
if (fs.existsSync('config.json')) {
    config = JSON.parse(fs.readFileSync('config.json', 'utf8'));
}

// Ghi lại config
function saveConfig() {
    fs.writeFileSync('config.json', JSON.stringify(config, null, 2), 'utf8');
}

function saveAllowedChannels() {
    config.allowedChannels = allowedChannels;
    saveConfig();
}

if (!config.triggers) config.triggers = {};

const triggerState = {};
const nutState = {};

let allowedChannels = config.allowedChannels || [];
let stickMessages = config.stickMessages || {};
function saveStickMessages() {
    config.stickMessages = stickMessages;
    saveConfig();
}

client.on('ready', () => {
    client.user.setActivity('Liên Quân Mobile', { type: 0 });
    console.log('Đang chạy bot hn');
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // XỬ LÝ LỆNH
    if (message.content.startsWith(PREFIX)) {
        const args = message.content.slice(PREFIX.length).trim().split(/ +/);
        const command = args.shift().toLowerCase();

        if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
            return message.reply('Chỉ admin mới dùng được lệnh này!');
        }

        // LỆNH THÊM TRIGGER
        if (command === 'nhandien') {
            const triggerKey = args.join(' ').trim();
            if (!triggerKey) return message.reply('Cú pháp: hn!nhandien <trigger>');
            triggerState[message.author.id] = { step: 1, trigger: triggerKey, channelId: message.channel.id };
            return message.reply(`Nhập chủ đề (title) cho trigger "${triggerKey}"`);
        }

        // LỆNH THÊM NÚT
        if (command === 'nut') {
            nutState[message.author.id] = { step: 1, data: {}, channelId: message.channel.id };
            return message.reply('Nút tên gì?');
        }

        // LỆNH XOÁ NÚT
        if (command === 'xoanut') {
            const group = args.join(' ');
            if (!group) return message.reply('Cú pháp: hn!xoanut group');
            const before = config.buttons.length;
            config.buttons = config.buttons.filter(btn => btn.group !== group);
            saveConfig();
            return message.reply(`Đã xoá ${before - config.buttons.length} nút thuộc group: ${group}`);
        }

        // LỆNH BAN
        if (command === 'ban') {
            const user = message.mentions.users.first();
            if (!user) return message.reply('Cú pháp: hn!ban @user');
            const member = message.guild.members.cache.get(user.id);
            if (!member) return message.reply('Không tìm thấy thành viên!');
            if (!member.bannable) return message.reply('Không thể ban người này!');
            await member.ban({ reason: `Bị ban bởi ${message.author.tag}` });
            return message.reply(`Đã ban **${user.tag}** khỏi server.`);
        }

        // LỆNH THÊM KÊNH
        if (command === 'kenh') {
            if (!allowedChannels.includes(message.channel.id)) {
                allowedChannels.push(message.channel.id);
                saveAllowedChannels();
                return message.reply('Đã thêm kênh này vào danh sách cho phép trigger!');
            } else {
                return message.reply('Kênh này đã có trong danh sách!');
            }
        }

        // DS KÊNH
        if (command === 'dskenh') {
            if (allowedChannels.length === 0) return message.reply('Chưa có kênh nào được thêm!');
            const list = allowedChannels.map(id => `<#${id}>`).join('\n');
            return message.reply(`Danh sách kênh cho phép trigger:\n${list}`);
        }

        // XOÁ KÊNH
        if (command === 'xoakenh') {
            if (!allowedChannels.includes(message.channel.id)) return message.reply('Kênh này chưa có trong danh sách!');
            allowedChannels = allowedChannels.filter(id => id !== message.channel.id);
            saveAllowedChannels();
            return message.reply('Đã xoá kênh này khỏi danh sách!');
        }

        // LỆNH STICK
        if (command === 'stick') {
            const content = args.join(' ').trim();
            if (!content) return message.reply('Cú pháp: hn!stick <nội dung>');
            if (stickMessages[message.channel.id]) {
                try {
                    const old = await message.channel.messages.fetch(stickMessages[message.channel.id].messageId);
                    if (old) await old.delete();
                } catch {}
            }
            const sent = await message.channel.send(`**## ${content} ##**`);
            stickMessages[message.channel.id] = { messageId: sent.id, content };
            saveStickMessages();
            return message.reply('Đã tạo stick chat!');
        }

        // UNSTICK
        if (command === 'unstick') {
            if (stickMessages[message.channel.id]) {
                try {
                    const old = await message.channel.messages.fetch(stickMessages[message.channel.id].messageId);
                    if (old) await old.delete();
                } catch {}
                delete stickMessages[message.channel.id];
                saveStickMessages();
                return message.reply('Đã xoá stick chat!');
            } else return message.reply('Kênh này chưa có stick chat!');
        }

        // HELP
        if (command === 'help') {
            return message.reply({
                content:
`**Danh sách lệnh bot:**\n\n`
+ '`hn!nhandien <trigger>` — Thêm trigger mới\n'
+ '`hn!nut` — Thêm nút Link (bot sẽ hỏi)\n'
+ '`hn!xoanut <group>` — Xoá nút theo group\n'
+ '`hn!kenh / dskenh / xoakenh` — Quản lý kênh cho phép trigger\n'
+ '`hn!stick / unstick` — Ghim hoặc xoá stick chat\n'
+ '`hn!ban @user` — Ban người dùng\n'
+ '`hn!help` — Hiển thị hướng dẫn\n\n'
+ '- Trigger không phân biệt chữ hoa/thường\n'
+ '- Tin nhắn phản hồi trigger sẽ tự xoá sau 10s'
            });
        }

    } else {
        // TẠO TRIGGER (step-by-step)
        if (triggerState[message.author.id] && message.channel.id === triggerState[message.author.id].channelId) {
            const state = triggerState[message.author.id];
            if (state.step === 1) {
                state.chude = message.content;
                state.step = 2;
                return message.reply('Nhập ghi chú (description) cho trigger này:');
            }
            if (state.step === 2) {
                state.ghichu = message.content;
                config.triggers[state.trigger] = {
                    chude: state.chude,
                    ghichu: state.ghichu
                };
                saveConfig();
                delete triggerState[message.author.id];
                return message.reply(`Đã lưu trigger "${state.trigger}"!`);
            }
        }

        // TẠO NÚT
        if (nutState[message.author.id] && message.channel.id === nutState[message.author.id].channelId) {
            const state = nutState[message.author.id];
            if (state.step === 1) {
                state.data.ten = message.content;
                state.step = 2;
                return message.reply('Link?');
            }
            if (state.step === 2) {
                state.data.link = message.content;
                if (!/^https?:\/\//.test(state.data.link)) {
                    return message.reply('Link phải bắt đầu bằng http:// hoặc https://');
                }
                state.step = 3;
                return message.reply('Group?');
            }
            if (state.step === 3) {
                state.data.group = message.content;
                config.buttons.push({
                    ten: state.data.ten,
                    style: 'Link',
                    link: state.data.link,
                    group: state.data.group
                });
                saveConfig();
                delete nutState[message.author.id];
                return message.reply(`Đã thêm nút: ${state.data.ten}`);
            }
        }

        // STICK TỰ ĐỘNG HIỂN LẠI
        if (stickMessages[message.channel.id] && !message.author.bot && !message.content.startsWith(PREFIX)) {
            try {
                const old = await message.channel.messages.fetch(stickMessages[message.channel.id].messageId);
                if (old) await old.delete();
            } catch {}
            const sent = await message.channel.send(`**## ${stickMessages[message.channel.id].content} ##**`);
            stickMessages[message.channel.id] = { messageId: sent.id, content: stickMessages[message.channel.id].content };
            saveStickMessages();
        }

        // PHẢN HỒI TRIGGER
        if (
            config.triggers &&
            Object.keys(config.triggers).length > 0 &&
            allowedChannels.includes(message.channel.id)
        ) {
            const found = Object.keys(config.triggers).find(tg =>
                message.content.toLowerCase().includes(tg.toLowerCase())
            );
            if (found) {
                const trigger = config.triggers[found];
                const embed = new EmbedBuilder()
                    .setTitle(trigger.chude || 'Thông báo')
                    .setDescription(trigger.ghichu || 'Không có ghi chú')
                    .setColor(0x00AE86)
                    .setTimestamp(new Date())
                    .setAuthor({ name: message.author.tag, iconURL: message.author.displayAvatarURL() })
                    .setThumbnail('https://media.discordapp.net/attachments/1379413486681198713/1396522933911949542/IMG_5419.png?ex=687e64d5&is=687d1355&hm=5e565a4da12b8ad1bc4a733892b83875de457a00517b183b5cb50acfd8bd7f91&=&format=webp&quality=lossless&width=962&height=960');

                let row = null;
                if (config.buttons.length > 0) {
                    row = new ActionRowBuilder();
                    for (const btn of config.buttons) {
                        row.addComponents(
                            new ButtonBuilder()
                                .setLabel(btn.ten)
                                .setStyle(ButtonStyle.Link)
                                .setURL(btn.link)
                        );
                    }
                }

                const sent = await message.reply({ embeds: [embed], components: row ? [row] : [] });
                setTimeout(() => sent.delete().catch(() => {}), 30000);
            }
        }
    }
});

// ⚠️ KHÔNG ĐỂ TOKEN Ở ĐÂY NẾU BẠN UP LÊN PUBLIC
client.login('MTM5NjY1ODc4MjI0MjczODIyNw.G6eak2.SWFDUdCyGmEssIeGurzAlzmceTW3f2HzsnQKRI');

