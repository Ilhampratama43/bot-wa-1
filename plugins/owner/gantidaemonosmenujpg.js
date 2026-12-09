// owner/gantidaemonosmenujpg — satu file: metadata + kode fitur (gabungan dari engine7/plugins/owner/gantidaemonosmenujpg.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "ganti-daemonos-menu.jpg",
  "command": [
    "ganti-daemonos-menu.jpg",
    "gandaemonosmenu",
    "setdaemonosmenu"
  ],
  "category": "owner",
  "desc": "Ganti gambar DAEMON-OS.jpg (thumbnail menu)",
  "usage": ".ganti-daemonos-menu.jpg (reply/kirim gambar)",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/owner").split('\\').join('/')
module.exports = __vx.plugin("owner/gantidaemonosmenujpg", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/gantidaemonosmenujpg.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const fs = __vxDef(require("fs"));
  const path = __vxDef(require("path"));
  const pluginConfig = {
      name: 'ganti-daemonos-menu.jpg',
      alias: ['gandaemonosmenu', 'setdaemonosmenu'],
      category: 'owner',
      description: 'Ganti gambar DAEMON-OS.jpg (thumbnail menu)',
      usage: '.ganti-daemonos-menu.jpg (reply/kirim gambar)',
      example: '.ganti-daemonos-menu.jpg',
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
          return m.reply(`🖼️ *ɢᴀɴᴛɪ DAEMON-OS.jpg*\n\n> Kirim/reply gambar untuk mengganti\n> File: assets/images/daemonos.jpg`)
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
          
          const targetPath = path.join(process.cwd(), 'assets', 'images', 'DAEMON-OS.jpg')
          
          const dir = path.dirname(targetPath)
          if (!fs.existsSync(dir)) {
              fs.mkdirSync(dir, { recursive: true })
          }
          
          fs.writeFileSync(targetPath, buffer)
          
          m.reply(`✅ *ʙᴇʀʜᴀsɪʟ*\n\n> Gambar DAEMON-OS.jpg telah diganti\n> Restart bot untuk melihat perubahan`)
          
      } catch (error) {
          m.reply(`❌ *ᴇʀʀᴏʀ*\n\n> ${error.message}`)
      }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
