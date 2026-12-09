// Hook pasif audiosticker: menangkap audio/VN yang dikirim saat sesi Audio Sticker aktif (handler.before milik fitur asli)
module.exports = require("../../lib/adapter/e2.js").hook([
  "vxnew/sticker/audiosticker"
])
