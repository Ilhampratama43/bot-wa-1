// group/antidelete — .antidelete / .antiremove / .antihapus : kirim ulang pesan yang dihapus (mesin: lib/antidelete.js)
const ad = require('../../lib/antidelete')
const { getGroupInfo } = require('../../lib/utils')

const ON = ['on', 'aktif', 'enable', '1']
const OFF = ['off', 'mati', 'nonaktif', 'disable', '0']
const flag = (v) => (v ? 'ON' : 'OFF')

module.exports = {
  name: 'antidelete',
  command: ['antidelete', 'antiremove', 'antihapus'],
  category: 'group',
  desc: 'Pesan yang dihapus anggota dikirim ulang oleh bot (teks, foto, video, audio, VN, stiker, dokumen)',
  usage: 'on | off | status   (owner: dm on/off, all on/off)',
  override: true,
  __ported: 10,
  run: async (c) => {
    const p = c.prefix
    const title = String(c.command || 'antidelete').toUpperCase()
    const a = String(c.args[0] || '').toLowerCase()
    const b = String(c.args[1] || '').toLowerCase()

    const status = () => {
      const s = ad.snapshot(c.from)
      return `╭─▣「 *${title}* 」▣─╮\n` +
        (c.isGroup ? `┃ ✦ Grup ini : *${flag(s.chat)}*\n` : '') +
        `┃ ✦ Semua grup : *${flag(s.all)}*\n┃ ✦ Chat pribadi : *${flag(s.dm)}* (dikirim ke owner)\n┃ ✦ Diingat bot : ${s.remembered} pesan\n╰─────────────➤\n\n` +
        `${p}${c.command} on / off  → grup ini (admin)\n${p}${c.command} dm on / off  → chat pribadi (owner)\n${p}${c.command} all on / off  → semua grup (owner)\n` +
        '_Hanya pesan yang masuk setelah fitur aktif yang bisa dipulihkan._'
    }

    // owner: pengaturan global
    if (a === 'dm' || a === 'all' || a === 'semua') {
      if (!c.isOwner) return c.reply('Pengaturan ini khusus owner.')
      if (!ON.includes(b) && !OFF.includes(b)) return c.reply(`Pakai: ${p}${c.command} ${a} on / off`)
      const on = ON.includes(b)
      if (a === 'dm') ad.setDm(on)
      else ad.setAll(on)
      return c.reply(`*${title}* ${a === 'dm' ? 'chat pribadi' : 'semua grup'} ${on ? 'diaktifkan' : 'dimatikan'}.\n\n${status()}`)
    }

    if (!a || a === 'status' || a === 'cek') return c.reply(status())
    if (!ON.includes(a) && !OFF.includes(a)) return c.reply(status())

    const on = ON.includes(a)
    if (!c.isGroup) {
      if (!c.isOwner) return c.reply('Di chat pribadi hanya owner yang bisa mengatur. Di grup, admin bisa pakai .antidelete on')
      ad.setDm(on)
      return c.reply(`*${title}* chat pribadi ${on ? 'diaktifkan' : 'dimatikan'}. Pesan yang dihapus akan dikirim ke owner.`)
    }
    if (!c.isOwner) {
      const info = await getGroupInfo(c.sock, c.from, c.sender)
      if (!info.isAdmin) return c.reply(c.config.mess.only.admin)
    }
    ad.setChat(c.from, on)
    return c.reply(`*${title}* ${on ? 'diaktifkan' : 'dimatikan'} di grup ini.` + (on ? '\n_Bot mulai mengingat pesan baru; yang dihapus akan dikirim ulang._' : ''))
  }
}
