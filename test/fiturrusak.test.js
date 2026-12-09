// npm test — uji deteksi fitur rusak (cmdstats) & format laporan
'use strict'
const fs = require('fs')
const os = require('os')
const path = require('path')
process.env.VX_DB_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'vx-db-')) // database uji terpisah
const test = require('node:test')
const assert = require('node:assert/strict')
const cmdstats = require('../lib/cmdstats')
const fr = require('../lib/fiturrusak')

test.beforeEach(() => cmdstats.clear())

test('fitur sehat tidak ditandai', () => {
  for (let i = 0; i < 10; i++) cmdstats.done('sehat', true)
  cmdstats.done('sehat', false) // 1 gagal dari 11
  assert.equal(cmdstats.broken().length, 0)
})

test('>=50% gagal dari >=5 pemakaian terakhir -> ditandai', () => {
  for (const ok of [true, false, false, true, false, false]) cmdstats.done('play', ok, 'timeout')
  const [b] = cmdstats.broken()
  assert.equal(b.cmd, 'play'); assert.equal(b.fails, 4); assert.equal(b.last, 'timeout')
})

test('3 gagal beruntun -> ditandai walau datanya sedikit', () => {
  for (const ok of [true, false, false, false]) cmdstats.done('tt', ok, 'Request failed 403')
  assert.equal(cmdstats.broken()[0].streak, 3)
})

test('jendela hanya 20 hasil terakhir: fitur yang sudah pulih tidak ditandai lagi', () => {
  for (let i = 0; i < 6; i++) cmdstats.done('ig', false, 'down')
  assert.equal(cmdstats.broken().length, 1)
  for (let i = 0; i < 20; i++) cmdstats.done('ig', true)
  assert.equal(cmdstats.broken().length, 0)
})

test('urutan: paling parah dulu', () => {
  for (let i = 0; i < 6; i++) cmdstats.done('a', i < 3) // 50%
  for (let i = 0; i < 6; i++) cmdstats.done('b', false) // 100%
  assert.deepEqual(cmdstats.broken().map((x) => x.cmd), ['b', 'a'])
})

test('takeAlerts: satu fitur tidak dinotif dua kali dalam 24 jam', () => {
  for (let i = 0; i < 4; i++) cmdstats.done('x', false, 'e')
  assert.equal(cmdstats.takeAlerts().length, 1)
  assert.equal(cmdstats.takeAlerts().length, 0)
  assert.equal(cmdstats.takeAlerts({}, -1).length, 1) // tanpa masa tenang -> boleh lagi
})

test('laporan memuat nama fitur, persentase dan pesan error', () => {
  for (let i = 0; i < 5; i++) cmdstats.done('ytmp3', false, 'Semua provider gagal')
  const t = fr.laporan(cmdstats.broken())
  assert.match(t, /\.ytmp3/); assert.match(t, /100%/); assert.match(t, /Semua provider gagal/)
  assert.match(fr.laporan([]), /Tidak ada fitur/)
})

test('skema lama (hit/topCmds/total) tetap jalan', () => {
  cmdstats.hit('menu', '6281@s.whatsapp.net'); cmdstats.hit('menu', '6281@s.whatsapp.net')
  assert.equal(cmdstats.topCmds(1)[0][0], 'menu')
})

test.after(() => { require('../lib/store').flushAll(); fs.rmSync(process.env.VX_DB_DIR, { recursive: true, force: true }) })
