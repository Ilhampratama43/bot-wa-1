// ai/daemonos — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ai/daemonos.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "DAEMON-OS",
  "command": [
    "daemonos-pulse"
  ],
  "category": "ai",
  "desc": "Fitur DAEMON-OS <pesan>",
  "usage": ".daemonos <pesan>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ai").split('\\').join('/')
module.exports = __vx.plugin("ai/daemonos", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/daemonos.js'
  const __vxExports = {};
  const handler = async (m, { sock, text, reply, example }) => {
  	if (!text) return reply(example('hai'));
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const data = await global.fetchApi('kyzz', '/api/ai/alya', {
  			message: text,
  			session: m.sender
  		});
  
  		if (!data.status) {
  			await sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
  			return reply(data.message || 'Terjadi kesalahan dari API.');
  		}
  
  		const responseText = data.reply || data.result?.reply || data.result || 'Tidak ada balasan.';
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  		return reply(responseText);
  
  	} catch (e) {
  		console.error('[DAEMON-OS ERROR]', e.response?.data || e.message);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		return reply('❌ Gagal menghubungi DAEMON-OS.');
  	}
  };
  
  handler.help = ['DAEMON-OS <pesan>'];
  handler.tags = ['ai'];
  handler.command = ['DAEMON-OS'];
  handler.limit = true;
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
