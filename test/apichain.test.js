// npm test — uji rantai fallback API (tanpa jaringan)
'use strict'
process.env.VX_APICHAIN_FILE = require('path').join(require('os').tmpdir(), `apichain-test-${process.pid}.json`)
const test = require('node:test')
const assert = require('node:assert/strict')
const apichain = require('../lib/apichain')

const boom = (m = 'boom') => async () => { throw new Error(m) }
const ok = (v = 'ok') => async () => v

test.beforeEach(() => apichain.reset())

test('provider pertama sukses -> provider lain tidak dipanggil', async () => {
  let called = 0
  const r = await apichain.runDetailed('t1', [{ name: 'a', fn: ok('A') }, { name: 'b', fn: async () => { called++; return 'B' } }])
  assert.equal(r.result, 'A'); assert.equal(r.provider, 'a'); assert.equal(called, 0)
})

test('provider gagal -> lanjut ke provider berikutnya', async () => {
  const r = await apichain.runDetailed('t2', [{ name: 'a', fn: boom() }, { name: 'b', fn: ok('B') }, { name: 'c', fn: ok('C') }])
  assert.equal(r.result, 'B'); assert.equal(r.errors.length, 1)
})

test('gagal berturut-turut 2x -> provider dimatikan sementara dan dilewati', async () => {
  let aCalls = 0
  const a = { name: 'a', fn: async () => { aCalls++; throw new Error('down') } }
  const b = { name: 'b', fn: ok('B') }
  await apichain.run('t3', [a, b]); await apichain.run('t3', [a, b]) // gagal ke-1 & ke-2
  assert.equal(aCalls, 2)
  await apichain.run('t3', [a, b]) // sekarang a mati -> tidak dipanggil
  assert.equal(aCalls, 2)
  const st = apichain.status().find((x) => x.key === 't3:a')
  assert.equal(st.off, true); assert.ok(st.offMinutes >= 9)
})

test('semua provider mati -> tetap mencoba yang paling cepat pulih (bukan gagal instan)', async () => {
  const a = { name: 'a', fn: boom('x') }, b = { name: 'b', fn: boom('y') }
  for (let i = 0; i < 2; i++) await apichain.run('t4', [a, b]).catch(() => {})
  assert.ok(apichain.status().every((x) => x.off))
  let called = 0
  const c = { name: 'a', fn: async () => { called++; return 'pulih' } }
  assert.equal(await apichain.run('t4', [c, b]), 'pulih'); assert.equal(called, 1)
})

test('cooldown habis -> provider dicoba lagi; sukses -> normal', async () => {
  const st = apichain._state()
  let fail = true
  const a = { name: 'a', fn: async () => { if (fail) throw new Error('x'); return 'A' } }
  const b = { name: 'b', fn: ok('B') }
  await apichain.run('t5', [a, b]); await apichain.run('t5', [a, b])
  assert.equal(await apichain.run('t5', [a, b]), 'B') // a mati
  st['t5:a'].until = Date.now() - 1 // cooldown habis
  fail = false
  assert.equal(await apichain.run('t5', [a, b]), 'A') // cooldown habis -> a dicoba lagi (urutan semula) dan pulih
  assert.equal(apichain.status().find((x) => x.key === 't5:a').off, false)
})

test('error input pengguna tidak menghukum provider', async () => {
  const bad = new Error('link tidak valid'); bad.user = true
  for (let i = 0; i < 5; i++) await apichain.run('t6', [{ name: 'a', fn: async () => { throw bad } }], { isUserError: (e) => e.user }).catch(() => {})
  assert.ok(apichain.status().every((x) => x.bad === 0 && !x.off))
})

test('hasil kosong dianggap gagal; validate() dihormati', async () => {
  const r = await apichain.runDetailed('t7', [{ name: 'a', fn: async () => ({ url: '' }) }, { name: 'b', fn: async () => ({ url: 'http://x' }) }], { validate: (v) => !!v.url })
  assert.equal(r.provider, 'b')
})

test('timeout provider lambat', async () => {
  const slow = { name: 'slow', fn: () => new Promise((r) => setTimeout(() => r('lambat'), 500)), timeoutMs: 30 }
  const r = await apichain.runDetailed('t8', [slow, { name: 'fast', fn: ok('cepat') }])
  assert.equal(r.result, 'cepat')
})

test('semua gagal -> error berisi ringkasan tiap provider', async () => {
  await assert.rejects(() => apichain.run('t9', [{ name: 'a', fn: boom('aa') }, { name: 'b', fn: boom('bb') }]), /a: aa.*b: bb/)
})

test('race: yang pertama sukses menang, yang gagal dicatat', async () => {
  const r = await apichain.race('t10', [{ name: 'a', fn: boom() }, { name: 'b', fn: () => new Promise((res) => setTimeout(() => res('B'), 20)) }])
  assert.equal(r.provider, 'b')
})

test('guard(): breaker manual untuk loop yang sudah ada', () => {
  const g = apichain.guard('t11', 'x')
  assert.equal(g.off(), false); g.fail(new Error('1')); g.fail(new Error('2')); assert.equal(g.off(), true); g.ok(); assert.equal(g.off(), false)
})

test.after(() => { try { require('fs').unlinkSync(process.env.VX_APICHAIN_FILE) } catch {} })
