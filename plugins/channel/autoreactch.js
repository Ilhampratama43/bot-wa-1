// channel/autoreactch — Auto-React Saluran WhatsApp via VamxAPI (kode: lib/autoreactch.js, tidak diubah)
// .setkeych <apikey> | .addch <link saluran> [emoji,emoji] | .delch <link/kode> | .listch | .reactchv <link pesan saluran> [emoji]
// Catatan: .reactch (versi tanpa apikey) milik fitur lain tetap dipakai, jadi perintah VamxAPI untuk react manual bernama .reactchv.
const ar = require('../../lib/autoreactch')

module.exports = {
  name: 'autoreactch',
  command: ['setkeych', 'addch', 'delch', 'listch', 'reactchv'],
  category: 'channel',
  desc: 'Auto-react semua postingan saluran (VamxAPI): setkeych, addch, delch, listch, reactchv',
  usage: '.addch <link saluran> 👍,🔥',
  owner: true,
  run: async (c) => {
    const command = c.command === 'reactchv' ? 'reactch' : c.command
    const m = Object.assign({}, c.msg, { chat: c.from })
    return ar(m, { sock: c.sock, command, text: c.text, args: c.args, reply: c.reply })
  }
}
