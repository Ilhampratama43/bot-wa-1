// lib/devink.js — tema rich "TINTA TERMINAL" (id: inkdev)
// Perpaduan: tampilan dokumentasi API developer (terminal: font mono, prompt "$", badge GET/POST, titik LIVE, panel statistik)
// + gaya Tinta (panel komik bergaris tebal & bayangan keras, halftone, lukisan tinta gunung berkabut).
// Dasar gelap tinta pekat, tinta putih-hijau, aksen mint terminal + cyan + amber.
'use strict'

const art = require('./inkart')

const MONO = "ui-monospace,'SFMono-Regular','JetBrains Mono',Menlo,Consolas,'Liberation Mono',monospace"
const HD = "'Arial Black','Roboto Black','sans-serif-black',Impact,'Helvetica Neue',Arial,sans-serif"

// seni tinta hitam-putih dibalik jadi putih-di-atas-gelap (dibuat sekali)
let _a = null
function A() {
  if (_a) return _a
  const flip = (uri) => {
    const svg = Buffer.from(uri.split(',')[1], 'base64').toString('utf8')
      .replace(/#000\b/g, '@@').replace(/#fff\b/gi, '#0a0d0f').replace(/@@/g, '#e6fff2')
    return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
  }
  _a = { mount: flip(art.mountains({ w: 346, h: 150 })), enso: flip(art.enso({ s: 230 })) }
  return _a
}

function css() {
  const a = A()
  return `
:root{--ink:#e9f1ec;--muted:#8d9a93;--line:rgba(233,241,236,.85);--g3:#38e1ff;--mono:${MONO};--hd:${HD};--mint:#5cffae;--cy:#38e1ff;--am:#ffc857;--pk:#ff6b9a;--bg2:#101417}
html,body{color:#e9f1ec}
.wrap{padding:10px 10px 14px}
.card{--a:#5cffae!important;--b:#38e1ff!important;--ac:#5cffae!important;--h:#5cffae!important;--hb:rgba(92,255,174,.12)!important;width:346px;max-width:100%;margin:0 auto;border-radius:6px!important;background:#090b0d;border:2px solid #e9f1ec;box-shadow:6px 6px 0 #5cffae,0 20px 44px rgba(0,0,0,.7)!important;font-family:var(--mono)}
.card::before{content:'';position:absolute;right:-150px;top:-140px;width:330px;height:330px;border-radius:50%;pointer-events:none;z-index:0;background:radial-gradient(circle,rgba(92,255,174,.55) 1.9px,transparent 2.5px) 0 0/8px 8px;-webkit-mask-image:radial-gradient(circle,#000 0,transparent 68%);mask-image:radial-gradient(circle,#000 0,transparent 68%)}
.card::after{content:'';position:absolute;inset:auto 0 0 0!important;top:auto!important;height:150px;pointer-events:none;z-index:0;background:url("${a.mount}") center bottom/346px 150px no-repeat;opacity:.09;box-shadow:none!important;border-radius:0!important}
.veil,.o1,.o3,.grain,.sp{display:none!important}
.o2{display:none!important}
.grid{opacity:1!important;background-image:linear-gradient(rgba(233,241,236,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(233,241,236,.045) 1px,transparent 1px)!important;background-size:22px 22px!important;-webkit-mask-image:none!important;mask-image:none!important}
.topline{height:24px!important;animation:none!important;z-index:3;background:radial-gradient(circle at 14px 12px,#ff5f57 0 4px,transparent 4.6px),radial-gradient(circle at 30px 12px,#febc2e 0 4px,transparent 4.6px),radial-gradient(circle at 46px 12px,#28c840 0 4px,transparent 4.6px),#14191c!important;border-bottom:2px solid #e9f1ec;box-shadow:none!important}
.topline::after{content:'api / daemonos';position:absolute;right:11px;top:1px;line-height:22px;font:700 9.5px var(--mono);letter-spacing:.08em;color:#8d9a93}
.content{position:relative;z-index:2;padding:38px 14px 14px!important}
.head{margin-bottom:14px}
.ico{width:48px;height:48px;border-radius:6px!important;background:#5cffae!important;box-shadow:3px 3px 0 #e9f1ec,0 0 0 2px #090b0d,0 0 0 4px #5cffae!important;animation:none!important}
.ico::before,.ico::after{display:none!important}
.ico .fi{color:#04140c!important;filter:none!important}
.eyebrow{color:#5cffae!important;font:700 9.5px var(--mono);letter-spacing:.14em;text-transform:lowercase}
.eyebrow::before{content:'~/ ';opacity:.7}
.eyebrow::after{content:'_';margin-left:2px;animation:dvblink 1s steps(1) infinite}
.eyebrow .fi{color:#5cffae!important}
.title{font:900 21px/1.15 var(--hd)!important;color:#fff!important;letter-spacing:-.01em;text-shadow:2px 2px 0 #0f6b44!important}
.badge{background:#5cffae!important;color:#04140c!important;border:2px solid #e9f1ec!important;border-radius:3px!important;padding:3px 9px!important;font:800 9.5px var(--mono);letter-spacing:.08em;text-transform:uppercase;box-shadow:2px 2px 0 #e9f1ec}
.badge::before{background:#04140c!important;box-shadow:0 0 0 2px rgba(4,20,12,.25)!important;border-radius:50%!important;animation:dvpulse 1.4s ease-in-out infinite}
.h{color:#e9f1ec!important;font:800 10.5px var(--mono)!important;letter-spacing:.14em;text-transform:uppercase}
.h::before{content:'$';width:auto!important;height:auto!important;background:none!important;box-shadow:none!important;color:#5cffae;font:900 13px var(--mono);margin-right:2px}
.h::after{height:0!important;background:none!important;border-top:2px dashed rgba(233,241,236,.32)}
.h .fi{color:#38e1ff!important}
.panel,.tile,.sec,.hero,.reel,.hb,.cathead,.catrow,.rnd,.meta,.tabs,.callout,.code,.cmd,.li,.chip,.mi,.tone{background:linear-gradient(180deg,#12171a,#0c1013)!important;border:2px solid rgba(233,241,236,.9)!important;border-radius:4px!important;box-shadow:3px 3px 0 rgba(92,255,174,.85)!important;color:#e9f1ec}
.panel{padding:3px 12px!important;box-shadow:4px 4px 0 #5cffae!important}
.hero::before,.hb::before,.cathead::before{display:none!important}
.row{border-bottom:1px dashed rgba(233,241,236,.22)!important}
.k,.ci .d,.catrow .d,.tile .tl,.hero .s,.note,.gr,.pf .sb,.empty,.foot,.pgi,.mi i,.meta .mh,.rnd .t1,.rnd .t3,.cathead .d,.k3 .tc,.sech .c{color:#8d9a93!important}
.k{font-family:var(--mono)}
.v,.p,.p b,.v b,.li b,.hero .big,.pf .nm,.ci .c,.tile .tv,.tt,.cathead .n,.catrow .n,.sech .n,.rnd .t2,.gr b{color:#f4fbf7!important;text-shadow:none!important}
.v{font-family:var(--mono);font-weight:800}
.v.pos{color:#5cffae!important}.v.neg{color:#ff6b9a!important}
.p i,.li i{color:#a9b8b0!important}
.mn,.lk{color:#38e1ff!important;text-decoration:underline;text-decoration-style:dashed;text-underline-offset:3px;font-weight:800}
.tile::before{height:4px!important;background:linear-gradient(90deg,#5cffae,#38e1ff,transparent)!important}
.tile .tv{font:900 20px var(--hd)}
.ki,.ci .e,.sech .e,.k3 .ce,.catrow .ce,.cathead .ce,.ce{background:#5cffae!important;border-radius:4px!important;box-shadow:2px 2px 0 #e9f1ec!important}
.ki .fi,.ci .e .fi,.sech .e .fi,.k3 .ce .fi,.catrow .ce .fi,.cathead .ce .fi,.ce .fi{color:#04140c!important}
.kd,.li .dot{background:#5cffae!important;box-shadow:0 0 8px #5cffae!important;border-radius:50%!important;animation:dvpulse 1.6s ease-in-out infinite}
.li .n{background:#38e1ff!important;color:#04141a!important;border-radius:3px!important;box-shadow:none!important;font-family:var(--mono);font-weight:900}
.li.g1,.li.g2,.li.g3{background:#12171a!important}
.callout{border-left:6px solid #5cffae!important;color:#f4fbf7!important}
.note{border-left:3px solid #38e1ff!important}
.code{font-family:var(--mono);background:#06080a!important;border-left:6px solid #38e1ff!important;color:#c8ffe4!important;box-shadow:3px 3px 0 rgba(56,225,255,.75)!important}
.code::before{content:'$ ';color:#5cffae;font-weight:900}
code{background:rgba(92,255,174,.16)!important;color:#5cffae!important;border:1px solid rgba(92,255,174,.4);border-radius:3px;font-family:var(--mono)}
.cmd{font-family:var(--mono);font-weight:800;color:#f4fbf7!important;border-left:6px solid #5cffae!important}
.cmd .fi{color:#5cffae!important}
.chip{box-shadow:2px 2px 0 rgba(92,255,174,.85)!important;font-family:var(--mono);font-weight:800;border-radius:3px!important}
.chip .fi{color:#5cffae!important}
.chip.m{background:#5cffae!important;color:#04140c!important}
.h-gold,.h-sky,.h-vio,.h-rose,.h-mint,.h-amber,.h-cyan,.h-pink,.h-slate{--h:#5cffae;--hb:rgba(92,255,174,.12)}
.tr,.catrow .bar{background:#06080a!important;border:2px solid rgba(233,241,236,.85);border-radius:2px!important;height:12px!important}
.fl,.catrow .bar i{background:repeating-linear-gradient(90deg,#5cffae 0 6px,#38e1ff 6px 12px)!important;box-shadow:none!important;border-radius:0!important}
.fl::after{display:none}
.hl,.lvp,.tab.on,.bigbtn{background:#5cffae!important;color:#04140c!important;border-radius:3px!important;box-shadow:3px 3px 0 #e9f1ec!important;font-weight:900}
.bigbtn .fi,.tab.on .fi{color:#04140c!important}
.tabs{padding:5px!important;gap:5px!important}
.tab{border-radius:3px!important;color:#e9f1ec!important;font-weight:800;font-family:var(--mono)}
.tab .fi{color:#8d9a93}
.pgb,.bk,.dice{background:#12171a!important;color:#e9f1ec!important;border:2px solid #e9f1ec!important;border-radius:3px!important;box-shadow:2px 2px 0 #5cffae}
.pgb:active,.bk:active,.dice:active{background:#5cffae!important;color:#04140c!important}
.sr{background:#06080a!important;color:#e9f1ec!important;border:2px solid #e9f1ec!important;border-radius:3px!important;font-family:var(--mono)}
.sr::placeholder{color:#8d9a93}
.srw .fi{color:#5cffae!important}
.ring{background:conic-gradient(#5cffae calc(var(--p)*1%),#06080a 0)!important;border:2px solid #e9f1ec;box-shadow:none!important}
.ring::before{background:#0c1013!important}
.avr{background:#5cffae!important;border-radius:4px!important;box-shadow:2px 2px 0 #e9f1ec!important;padding:3px}
.avr::before{display:none!important}
.av{border:2px solid #090b0d!important;border-radius:3px!important}
.pc .bl{background:#5cffae!important;color:#04140c!important;border-radius:3px!important;box-shadow:none!important}
.live{background:#ff5f57!important;border-radius:3px!important;box-shadow:0 0 10px rgba(255,95,87,.7)!important;animation:dvpulse 1.2s ease-in-out infinite}
.h .fi,.sb .fi,.gr .fi,.chev .fi,.ci .go,.hot .fi,.rnd .e .fi,.empty .fi,.mi .fi,.tile .tl .fi,.meta .mh .fi{color:#38e1ff!important}
.foot{color:#8d9a93!important;letter-spacing:.12em;font-family:var(--mono)}
.foot::before{background:repeating-linear-gradient(90deg,rgba(233,241,236,.45) 0 5px,transparent 5px 10px)!important;height:2px!important}
@keyframes dvblink{0%,50%{opacity:1}51%,100%{opacity:0}}
@keyframes dvpulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.8)}}
`
}

module.exports = { css, MONO }
