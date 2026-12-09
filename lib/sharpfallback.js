// lib/sharpfallback.js — pengganti "sharp" saat modul native sharp tidak terpasang / rusak di panel
// (error: Something went wrong installing the "sharp" module / Cannot find module '../build/Release/').
// Dibangun di atas @napi-rs/canvas (sudah jadi dependensi bot), mendukung API sharp yang dipakai fitur bot:
// resize, composite, rotate, flip/flop, extend, extract, trim, blur, grayscale, negate, modulate, linear, tint, flatten,
// png/jpeg/webp, toBuffer, toFile, metadata, stats, raw. Stiker animasi jadi frame pertama saja (batasan canvas).
// Developer: Pratama Al
'use strict'

const fs = require('fs')

let C
const canvasLib = () => (C ||= require('@napi-rs/canvas'))

const BLEND = {
  over: 'source-over', 'dest-over': 'destination-over', in: 'source-in', 'dest-in': 'destination-in',
  out: 'source-out', 'dest-out': 'destination-out', atop: 'source-atop', 'dest-atop': 'destination-atop',
  xor: 'xor', add: 'lighter', multiply: 'multiply', screen: 'screen', overlay: 'overlay', darken: 'darken',
  lighten: 'lighten', 'colour-dodge': 'color-dodge', 'color-dodge': 'color-dodge', 'colour-burn': 'color-burn',
  'color-burn': 'color-burn', 'hard-light': 'hard-light', 'soft-light': 'soft-light', difference: 'difference', exclusion: 'exclusion'
}

function colorOf(c, def = 'rgba(0,0,0,0)') {
  if (c == null) return def
  if (typeof c === 'string') return c
  if (typeof c === 'object') {
    const a = c.alpha != null ? c.alpha : 1
    return `rgba(${c.r | 0},${c.g | 0},${c.b | 0},${a})`
  }
  return def
}

function sniff(buf) {
  if (!Buffer.isBuffer(buf)) return undefined
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png'
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'jpeg'
  if (buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return 'webp'
  if (buf.slice(0, 3).toString('latin1') === 'GIF') return 'gif'
  if (/^\s*(<\?xml|<svg)/i.test(buf.slice(0, 200).toString('utf8'))) return 'svg'
  return undefined
}

function mk(w, h) {
  const { createCanvas } = canvasLib()
  const cv = createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
  return { cv, ctx: cv.getContext('2d') }
}

async function loadInput(input, opts = {}) {
  const { loadImage } = canvasLib()
  if (input && typeof input === 'object' && !Buffer.isBuffer(input) && !(input instanceof Uint8Array)) {
    if (input.create) {
      const { width, height, background } = input.create
      const { cv, ctx } = mk(width, height)
      ctx.fillStyle = colorOf(background)
      ctx.fillRect(0, 0, cv.width, cv.height)
      return { cv, ctx, format: 'raw' }
    }
    throw new Error('sharp (fallback): input tidak didukung')
  }
  if (opts.raw) {
    const { width, height, channels = 4 } = opts.raw
    const { cv, ctx } = mk(width, height)
    const src = Buffer.from(input)
    const rgba = Buffer.alloc(width * height * 4)
    for (let i = 0, j = 0; i < width * height; i++) {
      rgba[j++] = src[i * channels]
      rgba[j++] = channels > 2 ? src[i * channels + 1] : src[i * channels]
      rgba[j++] = channels > 2 ? src[i * channels + 2] : src[i * channels]
      rgba[j++] = channels === 4 ? src[i * channels + 3] : channels === 2 ? src[i * channels + 1] : 255
    }
    ctx.putImageData(new (canvasLib().ImageData)(new Uint8ClampedArray(rgba), width, height), 0, 0)
    return { cv, ctx, format: 'raw' }
  }
  const buf = typeof input === 'string' ? fs.readFileSync(input) : Buffer.from(input)
  const format = sniff(buf)
  const img = await loadImage(buf)
  const { cv, ctx } = mk(img.width, img.height)
  ctx.drawImage(img, 0, 0)
  return { cv, ctx, format }
}

class Sharp {
  constructor(input, opts) {
    this._input = input
    this._opts = opts || {}
    this._ops = []
    this._fmt = null
    this._fo = {}
    this._raw = false
  }
  _op(fn) { this._ops.push(fn); return this }
  clone() {
    const s = new Sharp(this._input, this._opts)
    s._ops = this._ops.slice(); s._fmt = this._fmt; s._fo = { ...this._fo }; s._raw = this._raw
    return s
  }

  // ---------- operasi ----------
  resize(w, h, o) {
    if (w && typeof w === 'object') { o = w; w = o.width; h = o.height }
    o = o || {}
    return this._op(async (s) => {
      let { width: sw, height: sh } = s.cv
      let tw = w, th = h
      if (!tw && !th) return s
      if (!tw) tw = Math.round(sw * th / sh)
      if (!th) th = Math.round(sh * tw / sw)
      tw = Math.round(tw); th = Math.round(th)
      const fit = o.fit || 'cover'
      if (o.withoutEnlargement && sw <= tw && sh <= th) return s
      const out = mk(tw, th)
      if (fit === 'fill') {
        out.ctx.drawImage(s.cv, 0, 0, tw, th)
      } else {
        const k = fit === 'contain' || fit === 'inside' ? Math.min(tw / sw, th / sh) : Math.max(tw / sw, th / sh)
        const dw = Math.round(sw * k), dh = Math.round(sh * k)
        if (fit === 'inside' || fit === 'outside') {
          const o2 = mk(dw, dh)
          o2.ctx.drawImage(s.cv, 0, 0, dw, dh)
          return { ...o2, format: s.format }
        }
        if (fit === 'contain') {
          out.ctx.fillStyle = colorOf(o.background)
          out.ctx.fillRect(0, 0, tw, th)
        }
        out.ctx.drawImage(s.cv, Math.round((tw - dw) / 2), Math.round((th - dh) / 2), dw, dh)
      }
      return { ...out, format: s.format }
    })
  }
  rotate(angle, o) {
    if (angle == null || angle === 0) return this
    o = o || {}
    return this._op(async (s) => {
      const r = (angle * Math.PI) / 180
      const w = s.cv.width, h = s.cv.height
      const nw = Math.round(Math.abs(w * Math.cos(r)) + Math.abs(h * Math.sin(r)))
      const nh = Math.round(Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r)))
      const out = mk(nw, nh)
      out.ctx.fillStyle = colorOf(o.background)
      out.ctx.fillRect(0, 0, nw, nh)
      out.ctx.translate(nw / 2, nh / 2)
      out.ctx.rotate(r)
      out.ctx.drawImage(s.cv, -w / 2, -h / 2)
      return { ...out, format: s.format }
    })
  }
  flip() { return this._op(async (s) => { const o = mk(s.cv.width, s.cv.height); o.ctx.translate(0, s.cv.height); o.ctx.scale(1, -1); o.ctx.drawImage(s.cv, 0, 0); return { ...o, format: s.format } }) }
  flop() { return this._op(async (s) => { const o = mk(s.cv.width, s.cv.height); o.ctx.translate(s.cv.width, 0); o.ctx.scale(-1, 1); o.ctx.drawImage(s.cv, 0, 0); return { ...o, format: s.format } }) }
  extend(e) {
    if (typeof e === 'number') e = { top: e, bottom: e, left: e, right: e }
    return this._op(async (s) => {
      const t = e.top | 0, b = e.bottom | 0, l = e.left | 0, r = e.right | 0
      const o = mk(s.cv.width + l + r, s.cv.height + t + b)
      o.ctx.fillStyle = colorOf(e.background)
      o.ctx.fillRect(0, 0, o.cv.width, o.cv.height)
      o.ctx.drawImage(s.cv, l, t)
      return { ...o, format: s.format }
    })
  }
  extract({ left = 0, top = 0, width, height }) {
    return this._op(async (s) => {
      const o = mk(width, height)
      o.ctx.drawImage(s.cv, left, top, width, height, 0, 0, width, height)
      return { ...o, format: s.format }
    })
  }
  trim(o) {
    if (typeof o === 'number') o = { threshold: o }
    const th = (o && o.threshold) != null ? o.threshold : 10
    return this._op(async (s) => {
      const { width: w, height: h } = s.cv
      const d = s.ctx.getImageData(0, 0, w, h).data
      const bg = [d[0], d[1], d[2], d[3]]
      const same = (i) => Math.abs(d[i] - bg[0]) <= th && Math.abs(d[i + 1] - bg[1]) <= th && Math.abs(d[i + 2] - bg[2]) <= th && Math.abs(d[i + 3] - bg[3]) <= th
      let x0 = w, y0 = h, x1 = -1, y1 = -1
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!same((y * w + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
      if (x1 < 0) return s
      const o2 = mk(x1 - x0 + 1, y1 - y0 + 1)
      o2.ctx.drawImage(s.cv, x0, y0, o2.cv.width, o2.cv.height, 0, 0, o2.cv.width, o2.cv.height)
      return { ...o2, format: s.format }
    })
  }
  composite(list) {
    return this._op(async (s) => {
      for (const it of list || []) {
        const { loadImage } = canvasLib()
        let img, iw, ih
        if (it.input && typeof it.input === 'object' && !Buffer.isBuffer(it.input) && it.input.create) {
          const L = await loadInput(it.input)
          img = L.cv; iw = img.width; ih = img.height
        } else if (it.raw || (it.input && it.input.raw)) {
          const L = await loadInput(it.input, { raw: it.raw })
          img = L.cv; iw = img.width; ih = img.height
        } else {
          const src = it.input
          const buf = typeof src === 'string' ? fs.readFileSync(src) : Buffer.from(src)
          img = await loadImage(buf); iw = img.width; ih = img.height
        }
        const W = s.cv.width, H = s.cv.height
        const g = it.gravity || 'centre'
        let x = it.left, y = it.top
        if (x == null || y == null) {
          const gx = /west|left/.test(g) ? 0 : /east|right/.test(g) ? W - iw : Math.round((W - iw) / 2)
          const gy = /north|top/.test(g) ? 0 : /south|bottom/.test(g) ? H - ih : Math.round((H - ih) / 2)
          if (x == null) x = gx
          if (y == null) y = gy
        }
        s.ctx.globalCompositeOperation = BLEND[it.blend || 'over'] || 'source-over'
        if (it.tile) {
          for (let ty = y; ty < H; ty += ih) for (let tx = x; tx < W; tx += iw) s.ctx.drawImage(img, tx, ty)
        } else s.ctx.drawImage(img, x, y)
        s.ctx.globalCompositeOperation = 'source-over'
      }
      return s
    })
  }
  blur(sigma) {
    if (sigma === undefined || sigma === true) sigma = 1
    if (!sigma) return this
    return this._op(async (s) => {
      const o = mk(s.cv.width, s.cv.height)
      o.ctx.filter = `blur(${Math.max(0.3, sigma)}px)`
      o.ctx.drawImage(s.cv, 0, 0)
      return { ...o, format: s.format }
    })
  }
  _px(fn) {
    return this._op(async (s) => {
      const { width: w, height: h } = s.cv
      const im = s.ctx.getImageData(0, 0, w, h)
      fn(im.data, w, h)
      s.ctx.putImageData(im, 0, 0)
      return s
    })
  }
  grayscale() { return this._px((d) => { for (let i = 0; i < d.length; i += 4) { const v = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; d[i] = d[i + 1] = d[i + 2] = v } }) }
  greyscale() { return this.grayscale() }
  negate() { return this._px((d) => { for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2] } }) }
  linear(a = 1, b = 0) { return this._px((d) => { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (Array.isArray(a) ? a[k] : a) + (Array.isArray(b) ? b[k] : b) }) }
  modulate({ brightness = 1, saturation = 1 } = {}) {
    return this._px((d) => {
      for (let i = 0; i < d.length; i += 4) {
        const gr = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
        for (let k = 0; k < 3; k++) d[i + k] = (gr + (d[i + k] - gr) * saturation) * brightness
      }
    })
  }
  tint(c) {
    const m = typeof c === 'string' && /^#?([0-9a-f]{6})$/i.exec(c)
    const rgb = m ? [0, 2, 4].map((i) => parseInt(m[1].substr(i, 2), 16)) : [c?.r | 0, c?.g | 0, c?.b | 0]
    return this._px((d) => { for (let i = 0; i < d.length; i += 4) { const g = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; d[i] = rgb[0] * g; d[i + 1] = rgb[1] * g; d[i + 2] = rgb[2] * g } })
  }
  normalize() {
    return this._px((d) => {
      let lo = 255, hi = 0
      for (let i = 0; i < d.length; i += 4) { const g = (d[i] + d[i + 1] + d[i + 2]) / 3; if (g < lo) lo = g; if (g > hi) hi = g }
      if (hi <= lo) return
      const k = 255 / (hi - lo)
      for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = (d[i + c] - lo) * k
    })
  }
  threshold(t = 128) { return this._px((d) => { for (let i = 0; i < d.length; i += 4) { const v = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) >= t ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v } }) }
  gamma(g = 2.2) { return this._px((d) => { for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = 255 * Math.pow(d[i + k] / 255, 1 / g) }) }
  flatten(o) {
    return this._op(async (s) => {
      const bg = mk(s.cv.width, s.cv.height)
      bg.ctx.fillStyle = colorOf(o && o.background, '#000')
      bg.ctx.fillRect(0, 0, bg.cv.width, bg.cv.height)
      bg.ctx.drawImage(s.cv, 0, 0)
      return { ...bg, format: s.format }
    })
  }
  sharpen() { return this }
  median() { return this }
  ensureAlpha() { return this }
  removeAlpha() { return this.flatten({ background: '#000' }) }
  withMetadata() { return this }
  keepMetadata() { return this }
  keepExif() { return this }
  withExif() { return this }
  timeout() { return this }
  toColourspace() { return this }
  toColorspace() { return this }
  pipelineColourspace() { return this }
  ignoreAspectRatio() { return this }

  // ---------- keluaran ----------
  raw() { this._raw = true; return this }
  png(o) { this._fmt = 'png'; this._fo = o || {}; return this }
  jpeg(o) { this._fmt = 'jpeg'; this._fo = o || {}; return this }
  jpg(o) { return this.jpeg(o) }
  webp(o) { this._fmt = 'webp'; this._fo = o || {}; return this }
  gif(o) { this._fmt = 'png'; this._fo = o || {}; return this }
  avif(o) { this._fmt = 'webp'; this._fo = o || {}; return this }
  tiff(o) { this._fmt = 'png'; this._fo = o || {}; return this }
  toFormat(f, o) {
    const id = typeof f === 'string' ? f : f && f.id
    return /jp/i.test(id) ? this.jpeg(o) : /webp/i.test(id) ? this.webp(o) : this.png(o)
  }

  async _render() {
    let s = await loadInput(this._input, this._opts)
    for (const fn of this._ops) s = (await fn(s)) || s
    return s
  }
  async toBuffer(o) {
    const s = await this._render()
    const w = s.cv.width, h = s.cv.height
    let data, ch = 4, fmt = this._fmt || (s.format === 'jpeg' ? 'jpeg' : s.format === 'webp' ? 'webp' : 'png')
    if (this._raw) {
      data = Buffer.from(s.ctx.getImageData(0, 0, w, h).data.buffer)
      fmt = 'raw'
    } else {
      const q = this._fo.quality != null ? this._fo.quality : fmt === 'png' ? undefined : 80
      data = fmt === 'png' ? await s.cv.encode('png') : await s.cv.encode(fmt, q)
    }
    if (o && o.resolveWithObject) return { data, info: { format: fmt, width: w, height: h, channels: ch, size: data.length, premultiplied: false } }
    return data
  }
  async toFile(p) {
    const r = await this.toBuffer({ resolveWithObject: true })
    fs.writeFileSync(p, r.data)
    return r.info
  }
  async metadata() {
    let b = this._input
    if (typeof b === 'string') b = fs.readFileSync(b)
    const s = await loadInput(this._input, this._opts)
    return { format: sniff(b) || 'raw', width: s.cv.width, height: s.cv.height, space: 'srgb', channels: 4, depth: 'uchar', hasAlpha: true, pages: 1, size: Buffer.isBuffer(b) ? b.length : undefined }
  }
  async stats() {
    const s = await this._render()
    const d = s.ctx.getImageData(0, 0, s.cv.width, s.cv.height).data
    const n = d.length / 4
    const sum = [0, 0, 0], mn = [255, 255, 255], mx = [0, 0, 0]
    let opaque = true
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 255) opaque = false; for (let k = 0; k < 3; k++) { sum[k] += d[i + k]; if (d[i + k] < mn[k]) mn[k] = d[i + k]; if (d[i + k] > mx[k]) mx[k] = d[i + k] } }
    const mean = sum.map((v) => v / n)
    const channels = mean.map((m, k) => ({ min: mn[k], max: mx[k], sum: sum[k], squaresSum: 0, mean: m, stdev: 0, minX: 0, minY: 0, maxX: 0, maxY: 0 }))
    return { channels, isOpaque: opaque, entropy: 0, sharpness: 0, dominant: { r: Math.round(mean[0]), g: Math.round(mean[1]), b: Math.round(mean[2]) } }
  }
  pipe(dest) { this.toBuffer().then((b) => dest.end(b), (e) => dest.destroy && dest.destroy(e)); return dest }
}

function sharp(input, opts) {
  return new Sharp(input, opts)
}
sharp.cache = () => ({})
sharp.concurrency = () => 1
sharp.simd = () => false
sharp.counters = () => ({ queue: 0, process: 0 })
sharp.versions = { sharp: 'fallback-canvas' }
sharp.format = { jpeg: {}, png: {}, webp: {} }
sharp.fallback = true
sharp.default = sharp

module.exports = sharp
