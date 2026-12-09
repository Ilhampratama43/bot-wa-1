// owner/backupharian.hook — menyalakan jadwal backup database harian saat bot terhubung (idempoten)
module.exports = {
  name: 'backupharian-hook',
  hook: true,
  init: async (sock) => { require('../../lib/dbbackup').start(sock) }
}
