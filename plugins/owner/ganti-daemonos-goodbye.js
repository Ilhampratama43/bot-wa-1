// owner/ganti-daemonos-goodbye — satu file: metadata + kode fitur (gabungan dari engine3/plugins/owner/ganti-daemonos-goodbye.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "ganti-daemonos-goodbye.jpg",
  "command": [
    "ganti-daemonos-goodbye.jpg",
    "gantigoodbye",
    "setdaemonosgoodbye"
  ],
  "category": "owner",
  "desc": "Ganti gambar daemonos-goodbye.jpg (thumbnail goodbye)",
  "usage": ".ganti-daemonos-goodbye.jpg (reply/kirim gambar)",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/ganti-daemonos-goodbye", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ganti-daemonos-goodbye.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const te = __vxDef(require("../../lib/ext/src/lib/daemonos-error.js"));
  const { updateAssetUrl } = require("../../lib/ext/src/lib/daemonos-uploader.js");
  const pluginConfig = {
      name: 'ganti-daemonos-goodbye.jpg',
      alias: ['gantigoodbye', 'setdaemonosgoodbye'],
      category: 'owner',
      description: 'Ganti gambar daemonos-goodbye.jpg (thumbnail goodbye)',
      usage: '.ganti-daemonos-goodbye.jpg (reply/kirim gambar)',
      example: '.ganti-daemonos-goodbye.jpg',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const isImage = m.isImage || (m.quoted && m.quoted.type === 'imageMessage')
      
      if (!isImage) {
          return m.reply(`🖼️ *ɢᴀɴᴛɪ DAEMON-OS-ɢᴏᴏᴅʙʏᴇ.ᴊᴘɢ*\n\n> Kirim/reply gambar untuk mengganti\n> File: assets/images/daemonos-goodbye.jpg`)
      }
      
      try {
          let buffer
          if (m.quoted && m.quoted.isMedia) {
              buffer = await m.quoted.download()
          } else if (m.isMedia) {
              buffer = await m.download()
          }
          
          if (!buffer) {
              return m.reply(`❌ Gagal mendownload gambar`)
          }
          
          await m.reply(`⏳ Sedang mengupload gambar...`)
          try {
              const newUrl = await updateAssetUrl('daemonos-goodbye', buffer, 'daemonos-goodbye.jpg')
              m.reply(`✅ *ʙᴇʀʜᴀsɪʟ*\n\n> Gambar daemonos-goodbye.jpg telah diganti ke URL baru:\n> ${newUrl}\n> Config telah diupdate secara realtime!`)
          } catch (e) {
              m.reply(`❌ Gagal mengupload gambar: ${e.message}`)
          }
      } catch (error) {
          await m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
