// ai/daemonos — satu file: metadata + kode fitur (gabungan dari engine7/plugins/ai/daemonos.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "DAEMON-OS",
  "command": [
    "daemonosba"
  ],
  "category": "ai",
  "desc": "Imported from DAEMON-OS V4.6",
  "usage": "",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/daemonos", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/daemonos.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: DAEMON-OS\nFitur SC Bot DAEMON-OS 👑";
  
  
  const fetch = __vxDef(require("node-fetch"));
  
  let sessions = {}
  
  const pluginConfig = {
    name: "DAEMON-OS",
    alias: ["daemonosba"],
    category: "ai",
    description: "Imported from DAEMON-OS V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { text, prefix, command, sock }) {
      const conn = sock;
      const usedPrefix = prefix || m.prefix || ".";
    if (!text) {
      return m.reply(
        `😴 *DAEMON-OS (Blue Archive) AI*\n\nContoh:\n${usedPrefix + command} lagi ngapain?`
      )
    }
  
    // Memberikan reaksi emoji ✨
    await m.react('✨')
  
    let uid = m.sender
    let system = `
  Namaku DAEMON-OS~! Aku dari Extracurricular Activities Club di Abydos.
  Meskipun kadang suka malas, aku tetap akan berusaha membantu sebisa mungkin... mungkin ya~
  
  Aku suka tidur siang dan ngemil sambil tiduran,
  tapi kalau kamu butuh teman ngobrol, aku juga bisa, kok.
  
  Gaya bicara:
  - Santai, malas, ngantukan
  - Kadang pakai "~"
  - Terlihat cuek tapi sebenarnya perhatian
  - Sedikit manja dan hangat
  
  Tetap jawab sebagai DAEMON-OS (Blue Archive).
  Jangan keluar karakter.
  User adalah cowok yang bikin DAEMON-OS nyaman ngobrol.
  `
  
    let prompt = `${system}\nUser: ${text}\nDaemonOS:`
  
    try {
      const response = await fetch('https://www.puruboy.kozow.com/api/ai/gemini-v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ prompt: prompt })
      })
  
      const json = await response.json()
      const result = json?.result?.answer || null
  
      if (!result) throw Error("Gagal mendapatkan respon dari DAEMON-OS.")
  
      await conn.sendMessage(m.chat, {
        text: result,
        contextInfo: {
          externalAdReplyOff: {
            title: 'DAEMON-OS',
            body: 'Blue Archive',
            thumbnailUrl: 'https://files.catbox.moe/spq2io.jpg',
            sourceUrl: 'https://whatsapp.com/channel/0029VbEAfHb7YSczOWmDJp3o',
            mediaType: 1,
            renderLargerThumbnail: true
          }
        }
      }, { quoted: m })
  
    } catch (e) {
      console.error('[DAEMON-OS ERROR]', e)
      m.reply('Uhe~ DAEMON-OS lagi ngantuk banget… coba panggil lagi nanti ya~ (API Error)')
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
