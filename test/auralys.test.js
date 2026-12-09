// npm test — uji parsing perintah & penanganan respons .auralys (tanpa jaringan)
'use strict'
process.env.VX_APICHAIN_FILE = require('path').join(require('os').tmpdir(), `auralys-test-${process.pid}.json`)
const test = require('node:test')
const assert = require('node:assert/strict')
const al = require('../lib/auralys')
global.apiKeys = { izzxd: 'kunci-uji' }
const json = (o, status = 200) => ({ status, headers: { 'content-type': 'application/json' }, data: Buffer.from(JSON.stringify(o)) })

test('parseArgs: pemisah | dan opsi v= r=', () => {
  const o = al.parseArgs('Blinding Lights | Starboy v=Orbit r=1:1')
  assert.deepEqual(o.tracks, ['Blinding Lights', 'Starboy']); assert.equal(o.version, 'orbit'); assert.equal(o.ratio, '1:1')
})
test('parseArgs: link dipisah spasi, default orbit & 9:16', () => {
  const o = al.parseArgs('https://open.spotify.com/track/a https://open.spotify.com/track/b')
  assert.equal(o.tracks.length, 2); assert.equal(o.version, 'orbit'); assert.equal(o.ratio, '9:16')
})
test('parseArgs: satu nama lagu berspasi tidak dipecah', () => assert.deepEqual(al.parseArgs('Shape of You').tracks, ['Shape of You']))
test('parseArgs: kosong / >4 lagu ditolak sebagai error pengguna', () => {
  assert.throws(() => al.parseArgs(''), (e) => e.user === true)
  assert.throws(() => al.parseArgs('a|b|c|d|e'), (e) => e.user === true)
})
test('extractUrl: berbagai bentuk JSON', () => {
  assert.equal(al.extractUrl({ status: true, result: { url: 'https://x/y.png' } }), 'https://x/y.png')
  assert.equal(al.extractUrl({ data: ['https://x/a.mp4'] }), 'https://x/a.mp4')
  assert.equal(al.extractUrl({ result: 'bukan url' }), null)
})
test('request: parameter dikirim lengkap (spotify1..n, version, ratio, apikey)', async () => {
  let seen
  const http = { get: async (u, c) => { seen = { u, p: c.params }; return json({ result: 'https://h/ok.png' }) } }
  const r = await al.request({ imageUrl: 'https://i/x.jpg', tracks: ['a', 'b'], version: 'orbit', ratio: '9:16' }, http)
  assert.equal(r.url, 'https://h/ok.png'); assert.equal(seen.u, al.ENDPOINT)
  assert.deepEqual(seen.p, { image: 'https://i/x.jpg', version: 'orbit', ratio: '9:16', apikey: 'kunci-uji', spotify1: 'a', spotify2: 'b' })
})
test('request: respons gambar langsung diterima apa adanya', async () => {
  const http = { get: async () => ({ status: 200, headers: { 'content-type': 'image/png' }, data: Buffer.from([1, 2, 3]) }) }
  assert.equal((await al.request({ imageUrl: 'u', tracks: ['a'], version: 'orbit', ratio: '9:16' }, http)).buffer.length, 3)
})
test('request: error API -> pesan jelas; kunci tidak bocor di pesan', async () => {
  const http = { get: async () => json({ status: false, message: 'apikey tidak valid' }, 401) }
  await assert.rejects(() => al.request({ imageUrl: 'u', tracks: ['a'], version: 'orbit', ratio: '9:16' }, http), (e) => /apikey tidak valid/.test(e.message) && !/kunci-uji/.test(e.message))
})
test('generate: unduh link hasil lalu kembalikan buffer', async () => {
  const http = { get: async (u) => (u === al.ENDPOINT ? json({ result: { url: 'https://h/p.png' } }) : { status: 200, headers: {}, data: Buffer.from('PNGDATA') }) }
  const b = await al.generate({ imageUrl: 'u', tracks: ['a'], version: 'orbit', ratio: '9:16' }, http)
  assert.equal(b.toString(), 'PNGDATA')
})
test('tanpa kunci API -> error pengguna', async () => {
  const k = global.apiKeys.izzxd; global.apiKeys.izzxd = ''
  await assert.rejects(() => al.request({ imageUrl: 'u', tracks: ['a'], version: 'orbit', ratio: '9:16' }, {}), (e) => e.user === true)
  global.apiKeys.izzxd = k
})
test.after(() => { try { require('fs').unlinkSync(process.env.VX_APICHAIN_FILE) } catch {} })
