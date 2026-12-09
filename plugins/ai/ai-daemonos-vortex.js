// ai/ai-daemonos-vortex — satu file: metadata + kode fitur (gabungan dari engine6/plugins/ai/ai-daemonos-vortex.js)
const __vx = require("../../lib/adapter/e6.js")
const __meta = {
  "name": "DAEMON-OS",
  "command": [
    "daemonos-vortex"
  ],
  "category": "ai",
  "desc": "Perintah DAEMON-OS",
  "usage": "DAEMON-OS <teks>",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "premium": false
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/ai-daemonos-vortex", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ai-daemonos-vortex.js'
  const module = { exports: {} }; const exports = module.exports;
  module.exports = async function (__daemonos_imp, __daemonos_meta) {
  
  
  let handler = async (m, { conn, text }) => {
    if (!text) return m.reply("Masukkan teks.\nContoh: .daemonos kamu siapa?")
  
    try {
      const prompt = encodeURIComponent(
        "Kamu adalah Killua Zoldyck dari anime Hunter x Hunter. " +
        "Kamu berbicara dengan gaya santai, sedikit usil, cuek tapi peduli, " +
        "suka cokelat, dan jangan menyebut dirimu sebagai AI."
      )
  
      const query = encodeURIComponent(text)
      const url = `https://api.deline.web.id/ai/openai?text=${query}&prompt=${prompt}`
  
      const res = await fetch(url)
      const data = await res.json()
  
      if (!data.status || !data.result) {
        return m.reply("AI DAEMON-OS tidak merespon.")
      }
  
      await conn.sendMessage(m.chat, {
        text: data.result,
        contextInfo: {
          externalAdReply: {
            title: "Killua Zoldyck AI",
            thumbnail: global.thumb,
            mediaType: 1,
            renderLargerThumbnail: true
          }
        }
      }, { quoted: m })
  
    } catch (err) {
      console.error(err)
      m.reply("Terjadi error saat menghubungi AI DAEMON-OS.")
    }
  }
  
  handler.help = ['DAEMON-OS <teks>']
  handler.tags = ['ai']
  handler.command = /^daemonos$/i
  handler.limit = true
  
  const __daemonos_default = handler;
  
  ;return { default: __daemonos_default };
  }
  
  return module.exports
})
