// fun/respon — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/respon.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "autodaemonos",
  "command": [
    "autodaemonos"
  ],
  "category": "fun",
  "desc": "Auto respon jika ada yang menyebut DAEMON-OS",
  "usage": ".autodaemonos on/off",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/respon", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/respon.js'
  const __vxExports = {};
  const pluginConfig = {
      name: "autodaemonos",
      alias: [],
      category: "fun",
      description: "Auto respon jika ada yang menyebut DAEMON-OS",
      usage: ".autodaemonos on/off",
      example: ".autodaemonos on",
      cooldown: 3
  }
  
  // global agar tidak reset saat hot reload
  if (!global.autoDaemonOS) global.autoDaemonOS = false
  
  async function handler(m) {
  
      const text = (m.text || "").toLowerCase()
      const args = text.split(" ")[1]
  
      if (!args) {
          return m.reply(
  `╭─〔 ❤️ DAEMON-OS AUTO RESPON 〕
  │
  │ 📌 Perintah:
  │ • .autodaemonos on
  │ • .autodaemonos off
  │
  │ DAEMON-OS akan otomatis
  │ merespon jika namanya disebut.
  │
  ╰────────────`
          )
      }
  
      if (args === "on") {
          global.autoDaemonOS = true
  
          return m.reply(
  `╭─〔 ❤️ DAEMON-OS 〕
  │
  │ Ara ara~
  │ Auto respon sekarang *AKTIF*
  │
  │ Panggil aku kapan saja
  │ Darling~
  │
  ╰────────────`
          )
      }
  
      if (args === "off") {
          global.autoDaemonOS = false
  
          return m.reply(
  `╭─〔 DAEMON-OS 〕
  │
  │ Hmph!
  │ Auto respon dimatikan.
  │
  │ Sampai jumpa Darling~
  │
  ╰────────────`
          )
      }
  
  }
  
  async function before(m, { sock }) {
  
      if (!global.autoDaemonOS) return
  
      const text = (m.text || "").toLowerCase()
  
      const trigger = [
  
          "DAEMON-OS",
          "DAEMON-OS",
          "02",
          "DAEMON-OS",
          "zero2",
          "DAEMON-OS ai",
          "DAEMON-OS ai",
          "bot DAEMON-OS",
          "DAEMON-OS bot",
          "02 ai",
          "darling DAEMON-OS",
          "daemonosoo",
          "daemonOSoo",
          "02 darling",
          "DAEMON-OS chan",
          "daemonos-chan"
  
      ]
  
      if (!trigger.some(v => text.includes(v))) return
  
      const name = m.pushName || "Darling"
  
      const respon = [
  
  `╭─〔 ❤️ DAEMON-OS 〕
  │
  │ Ara ara~
  │ ${name} memanggilku?
  │
  │ Ada yang bisa
  │ DAEMON-OS bantu?
  │
  ╰────────────`,
  
  `╭─〔 DAEMON-OS 〕
  │
  │ Fufu~
  │ Aku mendengar
  │ namaku disebut.
  │
  │ Halo ${name}.
  │
  ╰────────────`,
  
  `╭─〔 DAEMON-OS 〕
  │
  │ Eh?
  │ ${name} kangen aku ya?
  │
  │ Darling lucu~
  │
  ╰────────────`,
  
  `╭─〔 DAEMON-OS 〕
  │
  │ Ara ara~
  │ Jangan panggil aku
  │ sembarangan.
  │
  │ ...tapi kalau kamu
  │ boleh ${name}.
  │
  ╰────────────`,
  
  `╭─〔 DAEMON-OS 〕
  │
  │ Hmph!
  │ Siapa yang memanggil
  │ DAEMON-OS?
  │
  │ Oh ternyata kamu~
  │
  ╰────────────`,
  
  `╭─〔 DAEMON-OS 〕
  │
  │ Darling ${name}~
  │ Kamu memanggilku?
  │
  │ Aku datang ❤️
  │
  ╰────────────`,
  
  `╭─〔 DAEMON-OS 〕
  │
  │ Fufu~
  │ Aku merasa
  │ seseorang menyebutku.
  │
  │ Hai ${name}.
  │
  ╰────────────`,
  
  `╭─〔 DAEMON-OS 〕
  │
  │ Eh ${name}!
  │ Kamu memanggil
  │ DAEMON-OS?
  │
  │ Aku disini~
  │
  ╰────────────`
  
  ]
  
      const random = respon[Math.floor(Math.random() * respon.length)]
  
      await sock.sendMessage(m.chat, { text: random }, { quoted: m })
  
  }
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "before", { enumerable: true, get: () => before });
  return __vxExports
})
