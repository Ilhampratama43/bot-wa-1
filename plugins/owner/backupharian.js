// owner/backupharian — backup database harian otomatis (zip dikirim ke chat pribadi owner)
//   .backupharian          buat & kirim backup sekarang      .backupharian status   lihat jadwal
//   .backupharian on|off   nyalakan/matikan backup harian
// (terpisah dari .setbackup/.restoredb milik owner/backupdb; restore: ekstrak zip ke folder database/ lalu restart)
const db = require('../../lib/dbbackup')

module.exports = {
  name: 'backupharian',
  command: ['backupharian', 'backupdaily', 'dbharian'],
  category: 'owner',
  desc: 'Backup database harian otomatis (zip dikirim ke owner)',
  usage: '[status | on | off]',
  owner: true,
  run: async ({ sock, from, text, reply }) => {
    const sub = String(text || '').trim().toLowerCase()
    if (sub === 'on' || sub === 'off') { db.setEnabled(sub === 'on'); return reply(`🗄️ Backup harian: *${sub.toUpperCase()}*`) }
    if (sub === 'status') {
      const s = db.status()
      return reply(`🗄️ *BACKUP DATABASE HARIAN*\n\nStatus  : ${s.enabled === false ? 'OFF' : 'ON'}\nJadwal  : tiap hari ±${String(s.hour).padStart(2, '0')}:00 WIB\nTerakhir: ${s.lastDay || '-'}${s.lastFile ? `\nFile    : ${s.lastFile}` : ''}${s.lastError ? `\n⚠️ ${s.lastError}` : ''}`)
    }
    await reply('⏳ Membuat backup database...')
    const r = await db.run(sock, { to: from })
    return reply(r.sent ? '✅ Backup terkirim.' : '⚠️ Backup dibuat tapi gagal dikirim.')
  }
}
