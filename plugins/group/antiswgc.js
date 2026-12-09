// group/antiswgc — .antiswgc on/off/kick : hapus otomatis status grup dari member (admin & owner dikecualikan)
const as = require('../../lib/antiswgc')
const { getGroupInfo } = require('../../lib/utils')

const ON = ['on', 'aktif', 'enable', '1']
const OFF = ['off', 'mati', 'nonaktif', 'disable', '0']

module.exports = {
  name: 'antiswgc',
  command: ['antiswgc', 'antiswgroup', 'antiswmentiongc', 'antiswtaggc'],
  category: 'group',
  desc: 'Hapus otomatis status grup yang diposting member (bot harus admin)',
  usage: 'on | off | kick on/off',
  group: true,
  override: true,
  __ported: 10,
  run: async (c) => {
    const p = c.prefix, a = String(c.args[0] || '').toLowerCase(), b = String(c.args[1] || '').toLowerCase()
    const show = () => `*ANTISWGC*\nStatus : *${as.isOn(c.from) ? 'ON' : 'OFF'}*\nKeluarkan pengirim : *${as.isKick(c.from) ? 'ON' : 'OFF'}*\n\n${p}antiswgc on / off\n${p}antiswgc kick on / off\n_Admin & owner dikecualikan. Bot harus jadi admin._`
    if (!c.isGroup) return c.reply('Fitur ini hanya untuk grup.')
    if (!a) return c.reply(show())
    const info = await getGroupInfo(c.sock, c.from, c.sender)
    if (!c.isOwner && !info.isAdmin) return c.reply(c.config.mess.only.admin)
    if (ON.includes(a)) {
      as.set(c.from, true)
      return c.reply('*ANTISWGC* aktif. Status grup dari member akan dihapus.' + (info.isBotAdmin ? '' : '\nBot belum jadi admin, jadikan admin dulu supaya bisa menghapus.'))
    }
    if (OFF.includes(a)) { as.set(c.from, false); as.setKick(c.from, false); as.set(c.from, false); return c.reply('*ANTISWGC* nonaktif.') }
    if (a === 'kick') {
      if (!ON.includes(b) && !OFF.includes(b)) return c.reply(`Pakai: ${p}antiswgc kick on / off`)
      as.setKick(c.from, ON.includes(b))
      return c.reply(`Keluarkan pengirim status grup: *${ON.includes(b) ? 'ON' : 'OFF'}*${ON.includes(b) ? ' (antiswgc ikut aktif)' : ''}`)
    }
    return c.reply(show())
  }
}
