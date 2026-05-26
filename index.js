const { default: makeWASocket, useMultiFileAuthState, delay } = require('@whiskeysockets/baileys');
const pino = require('pino');
const readline = require('readline');

// --- BOT CONFIGURATION ---
const botConfig = {
    botName: "SM-Bot v1",
    ownerName: "SOHAIL MODS",
    description: "Official Assistant for Sohail Mods - Business & Entertainment",
    prefix: ".", 
    phoneNumber: "923XXXXXXXXX" // ⚠️ YAHAN APNA WHATSAPP NUMBER DIKHEIN (Bina + ke, jaise 923001234567)
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
    
    const sock = makeWASocket({
        auth: state,
        logger: pino({ level: 'silent' }), // फालतू logs band karne ke liye
        printQRInTerminal: false // QR Code band kar diya hai
    });

    // --- PAIRING CODE LOGIC ---
    if (!sock.authState.creds.registered) {
        let phoneNumber = botConfig.phoneNumber.replace(/[^0-9]/g, '');
        
        // Agar upar number sahi nahi likha toh terminal aapse poochega
        if (!phoneNumber || phoneNumber.length < 10) {
            phoneNumber = await question('👉 Meharbani karke apna WhatsApp number country code ke sath likhein (e.g., 923001234567): ');
            phoneNumber = phoneNumber.replace(/[^0-9]/g, '');
        }

        console.log(`\n⏳ Connecting to WhatsApp with number: +${phoneNumber}...`);
        await delay(3000); // Server ko thoda time dene ke liye

        try {
            let code = await sock.getPairingCode(phoneNumber);
            code = code?.match(/.{1,4}/g)?.join('-') || code;
            console.log(`\n🔥 APKA PAIRING CODE YAHAN HAI: 👉 ${code} 👈`);
            console.log(`\n💡 Is code ko apne WhatsApp -> Linked Devices -> Link with phone number par ja kar enter karein.\n`);
        } catch (error) {
            console.log("❌ Pairing code generate karne me masla aaya, dobara koshish karein.", error);
        }
    }

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('messages.upsert', async m => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
        
        if (!text.startsWith(botConfig.prefix)) return;
        
        const args = text.slice(botConfig.prefix.length).trim().split(/ +/);
        const command = args.shift().toLowerCase();

        const reply = (txt) => sock.sendMessage(from, { text: txt }, { quoted: msg });

        switch(command) {
            // --- MENU ---
            case 'menu':
            case 'help':
                let menuText = `🤖 *${botConfig.botName}* 🤖\n`;
                menuText += `_${botConfig.description}_\n\n`;
                menuText += `👑 *Owner:* ${botConfig.ownerName}\n`;
                menuText += `───────────────────\n`;
                menuText += `⚙️ *COMMANDS LIST:*\n\n`;
                menuText += `💼 *Business Commands:*\n`;
                menuText += `👉 \`.business\` - Details\n`;
                menuText += `👉 \`.mods\` - Mods List\n\n`;
                menuText += `😂 *Funny Commands:*\n`;
                menuText += `👉 \`.sayhi\` - Chat with Bot\n`;
                menuText += `👉 \`.joke\` - Funny Joke\n`;
                reply(menuText);
                break;

            case 'business':
                reply(`👋 Welcome to *SOHAIL MODS*!\n\nHum premium Android Apps aur Game Mods design karte hain.`);
                break;

            case 'mods':
                reply(`🚀 *SOHAIL MODS LIST* 🚀\n\n1. Premium Cricket Game Mods 🏏\n2. Advanced Custom Menus ✨`);
                break;

            case 'sayhi':
                reply(`Oi! 😎 Main *${botConfig.botName}* hoon. Boss *${botConfig.ownerName}* ka official bot!`);
                break;

            case 'joke':
                reply("PUBG me bande marna aasan hai, par coding ka error dhoodna... tauba tauba! 😭");
                break;
        }
    });
}

startBot();
