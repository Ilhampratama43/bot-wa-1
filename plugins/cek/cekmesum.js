// fitur tambahan DAEMON-OS (cek/cekmesum)
module.exports = require('../../lib/adapter/e9.js').plugin("cek/cekmesum", {"command":["cekmesum","mesum"],"category":"cek","desc":"Cek seberapa mesum kamu","usage":".cekmesum"})
