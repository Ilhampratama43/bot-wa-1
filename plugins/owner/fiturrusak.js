// owner/fiturrusak — menandai command dengan error tinggi (dari database/cmdstats.json) dan memberi tahu owner.
//   .fiturrusak              daftar fitur rusak (>=5 pemakaian terakhir & >=50% gagal, atau 3 gagal beruntun)
//   .fiturrusak notif        kirim laporan yang sama ke chat pribadi semua owner
//   .fiturrusak api          status provider API (mana yang sedang dimatikan sementara)
//   .fiturrusak reset [cmd]  hapus catatan error (setelah fitur diperbaiki)
//   .fiturrusak auto on|off  notifikasi otomatis ke owner saat ada fitur baru yang rusak (cek tiap 30 menit)
const cmdstats = require('../../lib/cmdstats')
const fr = require('../../lib/fiturrusak')

module.exports = {
  name: 'fiturrusak',
  command: ['fiturrusak', 'fiturerror', 'cekrusak'],
  category: 'owner',
  desc: 'Tandai fitur dengan error tinggi & kabari owner',
  usage: '[notif | api | reset <fitur> | auto on/off]',
  owner: true,
  run: async ({ sock, text, isGroup, reply }) => {
    const [sub = '', arg = ''] = String(text || '').trim().split(/\s+/)
    const s = sub.toLowerCase()
    if (s === 'api') return reply(fr.statusApi())
    if (s === 'reset' || s === 'clear') {
      const cmd = arg.replace(/^[.!#/]/, '').toLowerCase()
      const n = cmdstats.clear(cmd || undefined)
      return reply(cmd ? `✅ Catatan error *.${cmd}* dihapus.` : `✅ Catatan error ${n} fitur dihapus.`)
    }
    if (s === 'auto') {
      if (!/^(on|off)$/i.test(arg)) return reply(`Notifikasi otomatis: *${fr.autoOn() ? 'ON' : 'OFF'}*\nUbah: .fiturrusak auto on|off`)
      global.fiturrusakAuto = arg.toLowerCase() === 'on'
      return reply(`🔔 Notifikasi otomatis fitur rusak: *${global.fiturrusakAuto ? 'ON' : 'OFF'}*`)
    }
    const list = cmdstats.broken()
    const msg = fr.laporan(list)
    await reply(msg)
    // diminta notif, atau dipanggil dari grup -> kirim juga ke chat pribadi semua owner
    if (s === 'notif' || (isGroup && list.length)) {
      const n = await fr.kirimKeOwner(sock, msg)
      if (s === 'notif') await reply(`📨 Laporan dikirim ke ${n} owner.`)
    }
  }
}
