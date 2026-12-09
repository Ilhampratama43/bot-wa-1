// game/pokerlive — VIDEO POKER (Jacks or Better) versi RICH: kartu HTML interaktif langsung di chat.
// Tap kartu untuk HOLD → DRAW → menang bisa COLLECT atau DOUBLE UP. Saldo koin tersimpan di perangkat pemain.
// Perintah .poker (Texas Hold'em teks, multi pemain) tetap ada; ini game solo versi rich.
'use strict'
const fa = require('../../lib/fa')
const { sendHtml } = require('../../lib/richsend')

const HTML = String.raw`
<style>
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{background:transparent;font-family:ui-monospace,'SFMono-Regular','JetBrains Mono',Menlo,Consolas,monospace;color:#e9f1ec}
.st{display:flex;justify-content:center;padding:12px 8px}
.app{width:100%;max-width:352px;background:#090b0d;border:2px solid #e9f1ec;border-radius:6px;box-shadow:6px 6px 0 #5cffae;position:relative;overflow:hidden}
.app:before{content:'';position:absolute;inset:0;background:radial-gradient(circle,rgba(92,255,174,.5) 1.6px,transparent 2.2px) 0 0/9px 9px;-webkit-mask-image:radial-gradient(circle at 100% 0,#000,transparent 55%);mask-image:radial-gradient(circle at 100% 0,#000,transparent 55%);opacity:.5;pointer-events:none}
.bar{height:24px;background:radial-gradient(circle at 14px 12px,#ff5f57 0 4px,transparent 4.6px),radial-gradient(circle at 30px 12px,#febc2e 0 4px,transparent 4.6px),radial-gradient(circle at 46px 12px,#28c840 0 4px,transparent 4.6px),#14191c;border-bottom:2px solid #e9f1ec;position:relative}
.bar span{position:absolute;right:10px;top:5px;font-size:9.5px;font-weight:700;letter-spacing:.08em;color:#8d9a93}
.in{position:relative;padding:12px 12px 12px}
.hd{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.ic{width:40px;height:40px;border-radius:5px;background:#5cffae;color:#04140c;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:3px 3px 0 #e9f1ec;flex:none}
.tt{font:900 18px/1.1 'Arial Black',Impact,Arial,sans-serif;color:#fff;text-shadow:2px 2px 0 #0f6b44}
.sb{font-size:9.5px;color:#5cffae;letter-spacing:.14em;margin-top:3px}
.bk{margin-left:auto;text-align:right;border:2px solid #e9f1ec;border-radius:4px;padding:4px 8px;background:#12171a;box-shadow:2px 2px 0 rgba(92,255,174,.85)}
.bk small{display:block;font-size:8.5px;color:#8d9a93;letter-spacing:.12em}
.bk b{font-size:14px;color:#ffc857}
.fi{width:1em;height:1em;fill:currentColor;flex:none;vertical-align:-.14em}
.pay{border:2px solid rgba(233,241,236,.9);border-radius:4px;background:linear-gradient(180deg,#12171a,#0c1013);box-shadow:3px 3px 0 rgba(92,255,174,.85);padding:4px 8px;margin-bottom:12px}
.pr{display:flex;justify-content:space-between;font-size:10.5px;padding:2.5px 4px;border-radius:3px;color:#a9b8b0}
.pr b{color:#e9f1ec}
.pr.on{background:#5cffae;color:#04140c}.pr.on b{color:#04140c}
.pr.me{background:rgba(56,225,255,.18);color:#e9f1ec}
.hand{display:flex;gap:5px;justify-content:space-between;margin:6px 0 4px;min-height:98px}
.sl{flex:1;position:relative;padding-top:16px}
.sl i{position:absolute;top:0;left:0;right:0;text-align:center;font:900 9.5px monospace;letter-spacing:.1em;color:#04140c;background:#ffc857;border-radius:2px;padding:1px 0;display:none}
.sl.h i{display:block}
.cd{height:82px;border-radius:5px;background:#f4fbf7;color:#101417;border:2px solid #e9f1ec;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-weight:900;cursor:pointer;box-shadow:2px 2px 0 rgba(92,255,174,.8);transition:transform .12s}
.cd b{font:900 19px/1 'Arial Black',Arial,sans-serif}
.cd.r{color:#e11d48}
.cd .su{width:22px;height:22px;fill:currentColor}
.sl.h .cd{transform:translateY(-5px);border-color:#ffc857;box-shadow:0 0 0 2px #ffc857,2px 4px 0 rgba(255,200,87,.5)}
.cd.back{background:repeating-linear-gradient(45deg,#1b2a24 0 6px,#0f1814 6px 12px);border-color:#5cffae;cursor:default;color:#5cffae}
.cd.back .fi{font-size:18px;opacity:.7}
.cd.dim{opacity:.35}
.pop{animation:pp .28s ease-out both}
@keyframes pp{from{transform:translateY(10px) scale(.9);opacity:0}to{opacity:1}}
.msg{min-height:34px;text-align:center;font-weight:800;font-size:12.5px;display:flex;align-items:center;justify-content:center;gap:6px;margin:4px 0 8px;line-height:1.3}
.msg.win{color:#5cffae}.msg.lose{color:#ff6b9a}.msg.hint{color:#8d9a93}
.ctl{display:flex;gap:6px;align-items:center;margin-bottom:8px}
.bet{display:flex;align-items:center;flex:1;border:2px solid #e9f1ec;border-radius:4px;background:#12171a;box-shadow:2px 2px 0 rgba(92,255,174,.85)}
.bet button{width:32px;height:34px;border:0;background:transparent;color:#5cffae;font-size:14px;cursor:pointer}
.bet div{flex:1;text-align:center;font-size:13px;font-weight:900;color:#ffc857}
.bet small{display:block;font-size:8px;color:#8d9a93;letter-spacing:.14em;font-weight:700}
.bt{border:2px solid #e9f1ec;border-radius:4px;padding:0 12px;height:38px;font:900 12px monospace;letter-spacing:.08em;cursor:pointer;background:#12171a;color:#e9f1ec;box-shadow:3px 3px 0 #e9f1ec;display:flex;align-items:center;gap:6px;justify-content:center}
.bt.go{background:#5cffae;color:#04140c;flex:1.4}
.bt.am{background:#ffc857;color:#2a1c00}
.bt:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #e9f1ec}
.bt[disabled]{opacity:.35;pointer-events:none}
.row{display:flex;gap:7px}.row .bt{flex:1}
.ft{text-align:center;font-size:9px;letter-spacing:.14em;color:#8d9a93;margin-top:10px;border-top:2px dashed rgba(233,241,236,.25);padding-top:7px}
.hide{display:none!important}
</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="s-h" viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></symbol>
<symbol id="s-d" viewBox="0 0 24 24"><path d="M12 2l7 10-7 10-7-10z"/></symbol>
<symbol id="s-s" viewBox="0 0 24 24"><path d="M12 2C9 7 4 9.5 4 14a4 4 0 0 0 7 2.5c-.2 2-.8 3.500-2 5h6c-1.200-1.500-1.800-3-2-5A4 4 0 0 0 20 14c0-4.500-5-7-8-12z"/></symbol>
<symbol id="s-c" viewBox="0 0 24 24"><path d="M12 3a4 4 0 0 0-3.500 6A4.500 4.500 0 1 0 11 16c-.2 2-.8 4-2 5h6c-1.200-1-1.800-3-2-5a4.500 4.500 0 1 0 2.500-7A4 4 0 0 0 12 3z"/></symbol>
</defs></svg>
<div class="st"><div class="app"><div class="bar"><span>poker / solo</span></div><div class="in">
 <div class="hd"><div class="ic">{{fa:crown}}</div><div><div class="tt">VIDEO POKER</div><div class="sb">JACKS OR BETTER _</div></div>
  <div class="bk"><small>KOIN</small><b id="bank">0</b></div></div>
 <div class="pay" id="pay"></div>
 <div class="hand" id="hand"></div>
 <div class="msg hint" id="msg"></div>
 <div class="ctl" id="c1"><div class="bet"><button id="bm">{{fa:minus}}</button><div><small>TARUHAN</small><span id="bv">25</span></div><button id="bp">{{fa:plus}}</button></div>
  <button class="bt go" id="deal">{{fa:play}} DEAL</button></div>
 <div class="row hide" id="c2"><button class="bt go" id="draw">{{fa:arrows-rotate}} DRAW</button></div>
 <div class="row hide" id="c3"><button class="bt am" id="dbl">{{fa:bolt}} DOUBLE</button><button class="bt go" id="col">{{fa:hand-holding-dollar}} AMBIL</button></div>
 <div class="row hide" id="c4"><button class="bt go" id="ref">{{fa:coins}} ISI ULANG 1.000</button></div>
 <div class="ft">BY DAEMON-OS</div>
</div></div></div>
<script>
(function(){
var $=function(i){return document.getElementById(i)};
var PAY=[['Royal Flush',250],['Straight Flush',50],['Four of a Kind',25],['Full House',9],['Flush',6],['Straight',4],['Three of a Kind',3],['Two Pair',2],['Jacks or Better',1]];
var BETS=[10,25,50,100,250,500];
var S={bank:1000,bi:1,ph:'idle',deck:[],hand:[],hold:[0,0,0,0,0],pend:0,dealer:null,dd:0,sel:-1,cards:[]};
try{var sv=JSON.parse(localStorage.getItem('vx_poker')||'null');if(sv&&typeof sv.bank==='number'){S.bank=sv.bank;S.bi=Math.min(sv.bi||1,BETS.length-1);}}catch(e){}
function save(){try{localStorage.setItem('vx_poker',JSON.stringify({bank:S.bank,bi:S.bi}));}catch(e){}}
function rnd(n){try{var a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n;}catch(e){return Math.floor(Math.random()*n);}}
function fmt(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');}
function deck(){var d=[],s='shdc',r,i;for(i=0;i<4;i++)for(r=2;r<=14;r++)d.push({r:r,s:s[i]});for(i=d.length-1;i>0;i--){var j=rnd(i+1),t=d[i];d[i]=d[j];d[j]=t;}return d;}
function rk(r){return r<11?r:({11:'J',12:'Q',13:'K',14:'A'})[r];}
function ev(h){var c={},fl=true,i;for(i=0;i<5;i++){c[h[i].r]=(c[h[i].r]||0)+1;if(h[i].s!==h[0].s)fl=false;}
 var v=[],k;for(k in c)v.push(c[k]);v.sort(function(a,b){return b-a;});
 var u=Object.keys(c).map(Number).sort(function(a,b){return a-b;});
 var stt=u.length===5&&(u[4]-u[0]===4||u.join()==='2,3,4,5,14');
 if(stt&&fl)return u[0]===10?0:1;
 if(v[0]===4)return 2;if(v[0]===3&&v[1]===2)return 3;if(fl)return 4;if(stt)return 5;if(v[0]===3)return 6;
 if(v[0]===2&&v[1]===2)return 7;
 if(v[0]===2){for(k in c)if(c[k]===2&&+k>=11)return 8;}
 return -1;}
function msg(t,c){var m=$('msg');m.className='msg '+(c||'hint');m.innerHTML=t;}
function pay(on,me){var h='';for(var i=0;i<PAY.length;i++)h+='<div class="pr'+(i===on?' on':(i===me?' me':''))+'"><span>'+PAY[i][0]+'</span><b>x'+PAY[i][1]+'</b></div>';$('pay').innerHTML=h;}
function card(c,i,held,delay){return '<div class="sl'+(held?' h':'')+'" data-i="'+i+'"><i>HOLD</i><div class="cd pop'+(c.s==='h'||c.s==='d'?' r':'')+'" style="animation-delay:'+(delay||0)+'ms"><b>'+rk(c.r)+'</b><svg class="su"><use href="#s-'+c.s+'"/></svg></div></div>';}
function back(i){return '<div class="sl" data-i="'+i+'"><i>HOLD</i><div class="cd back">{{fa:question}}</div></div>';}
function show(x){['c1','c2','c3','c4'].forEach(function(k){$(k).classList.toggle('hide',k!==x);});}
function ui(){
 $('bank').textContent=fmt(S.bank);$('bv').textContent=fmt(BETS[S.bi]);
 var b=BETS[S.bi],h='',i;
 if(S.ph==='idle'){for(i=0;i<5;i++)h+=back(i);$('hand').innerHTML=h;
  if(S.bank<BETS[0]){show('c4');msg('Koin habis. Isi ulang untuk lanjut.','lose');}
  else{show('c1');$('deal').disabled=S.bank<b;$('bm').disabled=S.bi===0;$('bp').disabled=S.bi>=BETS.length-1||BETS[S.bi+1]>S.bank;}
  pay(-1,-1);}
}
function renderHand(){var h='',i;for(i=0;i<5;i++)h+=card(S.hand[i],i,S.hold[i],i*40);$('hand').innerHTML=h;}
function deal(){var b=BETS[S.bi];if(S.bank<b)return;S.bank-=b;save();S.deck=deck();S.hand=[];for(var i=0;i<5;i++)S.hand.push(S.deck.pop());S.hold=[0,0,0,0,0];S.ph='hold';
 $('bank').textContent=fmt(S.bank);renderHand();show('c2');var e=ev(S.hand);pay(-1,e);
 msg(e>=0?'Sudah jadi: '+PAY[e][0]+'. Tap kartu untuk HOLD.':'Tap kartu yang mau di-HOLD, lalu DRAW.','hint');}
function draw(){if(S.ph!=='hold')return;for(var i=0;i<5;i++)if(!S.hold[i])S.hand[i]=S.deck.pop();
 S.hold=[0,0,0,0,0];renderHand();S.ph='res';var e=ev(S.hand),b=BETS[S.bi];pay(e,-1);
 if(e>=0){S.pend=PAY[e][1]*b;S.dd=0;show('c3');$('dbl').disabled=false;msg('{{fa:trophy|#5cffae}} '+PAY[e][0]+'! Menang '+fmt(S.pend)+' koin','win');}
 else{S.pend=0;S.ph='idle';msg('{{fa:xmark|#ff6b9a}} Tidak ada kombinasi. Taruhan hangus.','lose');next();}}
function next(){show('c1');$('deal').disabled=S.bank<BETS[S.bi];$('bm').disabled=S.bi===0;$('bp').disabled=S.bi>=BETS.length-1||BETS[S.bi+1]>S.bank;
 if(S.bank<BETS[0]){show('c4');}
 while(S.bi>0&&BETS[S.bi]>S.bank)S.bi--;$('bv').textContent=fmt(BETS[S.bi]);save();}
function collect(){S.bank+=S.pend;S.pend=0;S.ph='idle';save();$('bank').textContent=fmt(S.bank);msg('Koin diambil. Siap main lagi.','hint');next();}
function dbl(){if(S.pend<=0||S.dd>=5)return;S.ph='dbl';S.deck=deck();S.dealer=S.deck.pop();S.cards=[S.deck.pop(),S.deck.pop(),S.deck.pop(),S.deck.pop()];
 var h='<div class="sl"><i>BANDAR</i><div class="cd pop'+(S.dealer.s==='h'||S.dealer.s==='d'?' r':'')+'"><b>'+rk(S.dealer.r)+'</b><svg class="su"><use href="#s-'+S.dealer.s+'"/></svg></div></div>';
 for(var i=0;i<4;i++)h+='<div class="sl" data-d="'+i+'"><i>HOLD</i><div class="cd back" style="cursor:pointer">{{fa:question}}</div></div>';
 $('hand').innerHTML=h;show('c3');$('dbl').disabled=true;$('col').disabled=true;pay(-1,-1);msg('Pilih 1 dari 4 kartu. Harus lebih tinggi dari bandar (x2).','hint');}
function pick(i){if(S.ph!=='dbl')return;S.ph='dres';var c=S.cards[i],win=c.r>S.dealer.r,tie=c.r===S.dealer.r,h='<div class="sl"><i>BANDAR</i><div class="cd'+(S.dealer.s==='h'||S.dealer.s==='d'?' r':'')+'"><b>'+rk(S.dealer.r)+'</b><svg class="su"><use href="#s-'+S.dealer.s+'"/></svg></div></div>';
 for(var j=0;j<4;j++){var cc=S.cards[j];h+='<div class="sl'+(j===i?' h':'')+'"><i>PILIHANMU</i><div class="cd pop'+(cc.s==='h'||cc.s==='d'?' r':'')+(j===i?'':' dim')+'"><b>'+rk(cc.r)+'</b><svg class="su"><use href="#s-'+cc.s+'"/></svg></div></div>';}
 $('hand').innerHTML=h;$('col').disabled=false;
 if(win){S.pend*=2;S.dd++;S.ph='res';$('dbl').disabled=S.dd>=5;msg('{{fa:trophy|#5cffae}} Menang! Hadiah jadi '+fmt(S.pend)+' koin','win');}
 else if(tie){S.ph='res';$('dbl').disabled=false;msg('Seri. Hadiah tetap '+fmt(S.pend)+' koin','hint');}
 else{S.pend=0;S.ph='idle';msg('{{fa:xmark|#ff6b9a}} Kalah di double up. Hadiah hangus.','lose');setTimeout(function(){ui();next();},1600);}}
$('hand').onclick=function(e){var el=e.target;while(el&&el!==this&&!(el.dataset&&(el.dataset.i!==undefined||el.dataset.d!==undefined)))el=el.parentNode;
 if(!el||el===this||!el.dataset)return;
 if(el.dataset.d!==undefined)return pick(+el.dataset.d);
 if(S.ph!=='hold')return;var i=+el.dataset.i;S.hold[i]^=1;el.classList.toggle('h',!!S.hold[i]);};
$('deal').onclick=deal;$('draw').onclick=draw;$('dbl').onclick=dbl;$('col').onclick=collect;
$('bm').onclick=function(){if(S.bi>0){S.bi--;ui();save();}};
$('bp').onclick=function(){if(S.bi<BETS.length-1&&BETS[S.bi+1]<=S.bank){S.bi++;ui();save();}};
$('ref').onclick=function(){S.bank=1000;S.bi=1;save();ui();msg('Saldo diisi ulang 1.000 koin.','hint');};
ui();if(S.bank>=BETS[0])msg('Tentukan taruhan lalu tekan DEAL. Hadiah dihitung dari kombinasi 5 kartu.','hint');
})();
</script>
`

module.exports = {
  name: 'pokerlive',
  command: ['pokerlive', 'videopoker', 'pokerrich', 'pokergame'],
  category: 'game',
  desc: 'Video Poker (Jacks or Better) versi rich: tap kartu HOLD, DRAW, lalu DOUBLE UP',
  usage: '.pokerlive',
  run: async (c) => {
    const html = fa.gameHtml(HTML)
    try {
      await sendHtml(c.sock, c.from, html, { label: 'VIDEO POKER', quoted: c.msg })
    } catch (e) {
      console.log('[POKERLIVE]', e.message)
      await c.reply('Kartu poker gagal dikirim. Game ini butuh WhatsApp versi terbaru (mode rich).')
    }
  }
}
