// owner/fiturrusak.hook — menyalakan pemeriksaan otomatis fitur rusak saat bot terhubung (idempoten)
module.exports = {
  name: 'fiturrusak-hook',
  hook: true,
  init: async (sock) => { require('../../lib/fiturrusak').startWatch(sock) }
}
