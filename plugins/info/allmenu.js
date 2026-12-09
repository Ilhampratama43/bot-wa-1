// .allmenu — semua perintah (menu DAEMON-OS: `menu all`)
const zt = require('./menu')
module.exports = {
  name: 'allmenu',
  command: ['allmenu', 'menuall'],
  category: 'info',
  desc: 'Tampilkan semua perintah',
  run: async (ctx) => zt.run({ ...ctx, args: ['all'], text: 'all' })
}
