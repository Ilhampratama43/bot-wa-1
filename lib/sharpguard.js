// lib/sharpguard.js — pastikan "sharp" selalu bisa dipakai. Dipanggil paling awal oleh lib/core/bot.js.
// Kalau modul native sharp ok -> tidak melakukan apa-apa. Kalau rusak/tidak ada (umum di panel) -> semua
// require/import('sharp') diarahkan ke lib/sharpfallback.js, jadi tidak ada lagi error "gagal memuat plugin".
// Perbaikan permanen di panel: hapus node_modules lalu `npm i` ulang (atau npm i --include=optional sharp).
// Developer: Pratama Al
'use strict'

const fs = require('fs')
const path = require('path')
const Module = require('module')

function ok() {
  try { require('sharp'); return true } catch { return false }
}

if (!ok()) {
  const fallback = require('./sharpfallback.js')
  const origLoad = Module._load
  Module._load = function (request, ...rest) {
    if (request === 'sharp') return fallback
    return origLoad.call(this, request, ...rest)
  }
  // import('sharp') bawaan Node (ESM loader) tidak lewat Module._load -> ganti isi folder sharp yang rusak dengan shim
  try {
    const root = path.join(__dirname, '..', 'node_modules')
    const dir = path.join(root, 'sharp')
    const shim = "module.exports = require(" + JSON.stringify(path.join(__dirname, 'sharpfallback.js')) + ");\n"
    if (fs.existsSync(root)) {
      const marker = path.join(dir, '.daemonos-shim')
      if (!fs.existsSync(marker)) {
        const broken = path.join(root, 'sharp.broken')
        if (fs.existsSync(dir)) { fs.rmSync(broken, { recursive: true, force: true }); fs.renameSync(dir, broken) }
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'sharp', version: '0.0.0-fallback', main: 'index.js' }))
        fs.writeFileSync(path.join(dir, 'index.js'), shim)
        fs.writeFileSync(marker, 'shim')
      }
    }
  } catch {}
  console.log('[SHARP] modul native sharp tidak tersedia -> memakai pengganti bawaan (fitur stiker/gambar tetap jalan)')
}

module.exports = { ok }
