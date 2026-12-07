(() => {
const $ = id => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d');
const P = CONFIG.people, GAP = 420, FIRST = 380;
const members = p => p.group || [p];
const EVERYONE = P.flatMap(members);
const couple = P.filter(p => p.group).flatMap(members);
const CROWD = [...EVERYONE.filter(m => !m.front), ...couple, ...EVERYONE.filter(m => m.front && !couple.includes(m))];
const stopAt = i => FIRST + GAP * i - (P[i].group ? 175 : 135);
// حروف الشمع بشكلها المتصل
const LETTERS = CONFIG.candleWords.split(' ').flatMap((w, wi) => [...w].map((c, i, a) => {
  const solo = 'اأإآدذرزوة', J = '\u200d';
  return {ch: (i && !solo.includes(a[i - 1]) ? J : '') + c + (i < a.length - 1 && !solo.includes(c) ? J : ''), word: wi};
}));
const COLORS = ['#ff4f8b','#ffd23f','#4fd1a5','#5b9dff','#b78cff','#ff8a4c'];
const img = {};
let W, H, U, VW, VH, ground, state = 'start', t = 0, last = 0;
let hero, met, hearts, items, parts = [], walking = false, blow = 0, blowing = false, outAt = 0, mic = null, snuffed = 0, steps = [], step = 0;

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d;
  U = Math.min(W / 390, H / 740);          // وحدة الرسم
  ctx.setTransform(d * U, 0, 0, d * U, 0, 0);
  VW = W / U; VH = H / U;
  ground = VH - Math.max(150, VH * .2);
}
addEventListener('resize', resize); resize();

/* ---------- الصوت ---------- */
let ac, muted = false;
function audio() { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); }
function tone(f, dur = .15, type = 'triangle', vol = .14, when = 0) {
  if (!ac || muted) return;
  const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + when;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .02);
  g.gain.exponentialRampToValueAtTime(.001, s + dur);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + dur + .02);
}
const chime = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, 'sine', .12, i * .08));
function song() {   // Happy Birthday (ملكية عامة)
  const n = {g:392,a:440,b:494,c:523,d:587,e:659,f:698,G:784};
  const m = 'g.75 g.25 a1 g1 c1 b2 g.75 g.25 a1 g1 d1 c2 g.75 g.25 G1 e1 c1 b1 a2 f.75 f.25 e1 c1 d1 c2';
  let at = 0;
  m.split(' ').forEach(x => { const d = parseFloat(x.slice(1)) * .46; tone(n[x[0]], d * 1.1, 'triangle', .17, at); tone(n[x[0]] / 2, d, 'sine', .07, at); at += d; });
}
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; if (ac) muted ? ac.suspend() : ac.resume(); bgm.muted = muted; };

/* ---------- أغنية الخلفية (song.mp3) ---------- */
const bgm = $('bgm');
function playBgm(restart) {
  if (restart) bgm.currentTime = 0;
  bgm.volume = .55; bgm.muted = muted;
  bgm.play().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) bgm.pause(); else if (state !== 'start' && !mic) playBgm(); });

/* ---------- رسم ---------- */
function rr(x, y, w, h, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); ctx.fill(); }
function circle(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function heart(x, y, s, c) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 20, s / 20); ctx.fillStyle = c; ctx.beginPath();
  ctx.moveTo(0, 8); ctx.bezierCurveTo(-14, -2, -9, -14, 0, -6); ctx.bezierCurveTo(9, -14, 14, -2, 0, 8); ctx.fill(); ctx.restore();
}
function balloon(x, y, r, c) {
  ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y + r);
  ctx.quadraticCurveTo(x + 8, y + r + 20, x, y + r + 42); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r * .85, r, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6'; ctx.beginPath(); ctx.ellipse(x - r * .3, y - r * .4, r * .18, r * .3, .5, 0, 7); ctx.fill();
}
function line(x1, y1, x2, y2, w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function head(name, x, bottom, h, tilt = 0) {
  const im = img[name]; if (!im) return;
  const w = h * im.width / im.height;
  ctx.save(); ctx.translate(x, bottom); ctx.rotate(tilt); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
}
/* جسم كرتون + الوش الحقيقي */
function person(p, x, y, o = {}) {
  const s = (o.s || 1) * (p.kid ? .9 : 1), ph = o.phase || 0;
  const step = o.walk ? Math.sin(t * 11) : 0, bob = o.walk ? Math.abs(step) * 4 : Math.sin(t * 2.4 + ph) * 2;
  const skin = '#e8b48f';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (!o.noShadow) { ctx.fillStyle = '#0002'; ctx.beginPath(); ctx.ellipse(0, 2, 42, 8, 0, 0, 7); ctx.fill(); }
  const leg = p.style === 'pants' ? '#37476b' : skin;
  line(-13, -48 - bob, -13 + step * 13, -8, 13, leg); line(13, -48 - bob, 13 - step * 13, -8, 13, leg);
  rr(-24 + step * 13, -12, 24, 12, 6, '#33264f'); rr(0 - step * 13, -12, 24, 12, 6, '#33264f');
  ctx.translate(0, -bob);
  const wave = o.wave ? Math.sin(t * 9) * 9 : 0;
  line(-22, -100, -40, -64 + step * 7, 12, p.color); circle(-40, -61 + step * 7, 7, skin);
  if (o.wave) { line(22, -100, 46, -116, 12, p.color); circle(49 + wave * .5, -126, 8, skin); }
  else { line(22, -100, 40, -64 - step * 7, 12, p.color); circle(40, -61 - step * 7, 7, skin); }
  ctx.fillStyle = p.color; ctx.beginPath();
  if (p.style === 'dress') { ctx.moveTo(-23, -112); ctx.lineTo(23, -112); ctx.quadraticCurveTo(30, -70, 38, -36); ctx.quadraticCurveTo(0, -26, -38, -36); ctx.quadraticCurveTo(-30, -70, -23, -112); }
  else { ctx.moveTo(-25, -112); ctx.lineTo(25, -112); ctx.lineTo(23, -46); ctx.lineTo(-23, -46); }
  ctx.fill();
  heart(0, -80, 13, '#fff9');
  if (!o.noHead) head(o.img || p.img, 0, -100, 98, Math.sin(t * 2 + ph) * .03);
  if (o.hat) hat(0, -188, 1);
  ctx.restore();
}
function hat(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(.18);
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(0, -38); ctx.lineTo(18, 0); ctx.fill();
  line(-9, -12, 8, -20, 4, '#ff4f8b'); line(-14, -3, 13, -10, 4, '#5b9dff'); circle(0, -39, 6, '#ff4f8b'); ctx.restore();
}

function sky(cam, dusk) {
  const flags = dusk ? 1 : 2;
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  if (dusk) { g.addColorStop(0, '#32196b'); g.addColorStop(1, '#9b4bb8'); }
  else { g.addColorStop(0, '#6a3fc8'); g.addColorStop(.55, '#e56fb4'); g.addColorStop(1, '#ffc38a'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 24; i++) circle((i * 97) % VW, (i * 53) % (VH * .42), 1 + (Math.sin(t * 2 + i) + 1), '#fff8');
  for (let i = 0; i < 6; i++) {
    const x = (((i * 131 - cam * .15) % (VW + 100)) + VW + 100) % (VW + 100) - 50;
    balloon(x, 150 + (i * 79) % 230 + Math.sin(t + i) * 12, 18 + i % 3 * 4, COLORS[i % 6]);
  }
  // زينة أعلام
  for (let k = 0; k < flags; k++) {
    const y0 = 62 + k * 26;
    for (let x = -((cam * (.3 + k * .1)) % 34) - 34; x < VW + 34; x += 34) {
      const y = y0 + Math.sin((x + cam * (.3 + k * .1)) / 60) * 9;
      ctx.fillStyle = COLORS[Math.abs(Math.round((x + cam * (.3 + k * .1)) / 34) + k) % 6];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 28, y); ctx.lineTo(x + 14, y + 22); ctx.fill();
    }
  }
}
function floor(cam) {
  for (let i = -1; i < VW / 200 + 2; i++) { const x = i * 200 - (cam * .4) % 200; circle(x, ground + 60, 130, '#8f5fd0'); }
  ctx.fillStyle = '#63c88a'; ctx.fillRect(0, ground - 8, VW, 30);
  ctx.fillStyle = '#ffe2b8'; ctx.fillRect(0, ground + 10, VW, VH);
  for (let x = -(cam % 80) - 80; x < VW + 80; x += 80) rr(x, ground + 34, 42, 10, 5, '#f2bf85');
  for (let x = -(cam % 55) - 55; x < VW + 55; x += 55) { circle(x, ground - 4, 5, '#fff'); circle(x, ground - 4, 2, '#ffb13f'); }
}

/* ---------- جزيئات ---------- */
function burst(x, y, n, kind = 'conf') {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, v = 60 + Math.random() * 220;
    parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 1 + Math.random(), c: COLORS[i % 6], kind, r: Math.random() * 7});
  }
}
function drawParts(dt) {
  parts = parts.filter(p => (p.life -= dt) > 0);
  for (const p of parts) {
    p.vy += 220 * dt; p.vx *= .98; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 6;
    ctx.globalAlpha = Math.min(1, p.life);
    if (p.kind === 'heart') heart(p.x, p.y, 14, p.c);
    else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-4, -2.5, 8, 5); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
}

/* ---------- المشوار ---------- */
const hx = () => VW * .74;                         // تغريد على اليمين وبتمشي ناحية الشمال
const sx = wx => hx() - (wx - hero.x);
const me = {img:'toto', color:'#ff4f8b', style:'dress'};
function reset() {
  hero = {x:0, y:0, vy:0}; met = 0; hearts = 0; parts = []; blow = 0; snuffed = 0; outAt = 0; blowing = walking = false;
  items = [];
  for (let i = 0; i < P.length; i++) [.3, .45, .6].forEach((f, j) => items.push({x: FIRST + GAP * (i - 1) + GAP * f, h: j === 1 ? 270 : 95}));
  items = items.filter(i => i.x > 80);
  $('hearts').textContent = 0; $('fill').style.width = 0;
}
function show(s) {
  state = s;
  $('start').hidden = s !== 'start';
  $('hud').hidden = !(s === 'walk' || s === 'meet');
  $('controls').hidden = s !== 'walk';
  $('bubble').hidden = s !== 'meet';
  $('blowbox').hidden = s !== 'party';
  $('card').hidden = s !== 'done';
}
function jump() { if (state === 'walk' && hero.y === 0) { hero.vy = 620; tone(420, .18, 'square', .05); } }

function walkScene(dt) {
  const stop = stopAt(Math.min(met, P.length - 1));
  const moving = state === 'walk' && walking;
  if (moving) hero.x = Math.min(stop, hero.x + 190 * dt);
  if (hero.y > 0 || hero.vy > 0) { hero.vy -= 1500 * dt; hero.y = Math.max(0, hero.y + hero.vy * dt); if (!hero.y) hero.vy = 0; }
  const cam = -hero.x;
  sky(cam, false); floor(cam);
  P.forEach((p, i) => {
    const x = sx(FIRST + GAP * i);
    if (x < -90 || x > VW + 90) return;
    const here = i === met && state === 'meet';
    balloon(x - (p.group ? 98 : 58), ground - 265 + Math.sin(t * 2 + i) * 6, 20, COLORS[i % 6]);
    members(p).forEach((m, j) => person(m, p.group ? x + (j ? -46 : 46) : x, ground, {s: p.group ? 1.15 : 1.38, phase: i + j * 2, wave: here || i < met}));
  });
  items = items.filter(it => {
    const x = sx(it.x), y = ground - it.h + Math.sin(t * 4 + it.x) * 5;
    if (Math.abs(x - hx()) < 38 && Math.abs((hero.y + 115) - it.h) < 90) {
      hearts++; $('hearts').textContent = hearts; tone(880 + (hearts % 5) * 90, .12, 'sine'); burst(x, y, 6, 'heart'); return false;
    }
    heart(x, y, 28, '#fff'); heart(x, y, 21, '#ff2f77'); return true;
  });
  ctx.save(); ctx.translate(hx(), 0); ctx.scale(-1, 1); ctx.translate(-hx(), 0);
  person(me, hx(), ground - hero.y, {s: 1.38, walk: moving, noHead: true});
  ctx.restore();
  const hb = ground - hero.y - 138 - (moving ? Math.abs(Math.sin(t * 11)) * 5 : 0);
  head('toto', hx(), hb, 135); hat(hx() + 7, hb - 125, 1.2);
  if (state === 'walk' && hero.x >= stop - .5 && hero.y === 0) meet();
}
function meet() {
  const p = P[met];
  walking = false; $('walk').classList.remove('on');
  steps = [{who: p.name, text: p.wish}];
  if (p.reply) steps.push({who: 'توتو', text: p.reply, jump: true});
  if (p.photo) steps.push({who: '', text: p.caption, photo: p.photo});
  step = 0; show('meet'); talk(); chime(); burst(sx(FIRST + GAP * met), ground - 150, 45);
}
function talk() {
  const d = steps[step], pic = $('memory');
  $('who').textContent = d.who; $('wish').textContent = d.text;
  pic.hidden = !(d.photo && img[d.photo]);
  if (!pic.hidden) pic.src = img[d.photo].src;
  $('next').textContent = steps[step + 1] && steps[step + 1].photo ? 'وكمان… 💞' : 'كمّلي ❤';
  $('bubble').style.animation = 'none'; void $('bubble').offsetWidth; $('bubble').style.animation = '';
  if (d.jump) { cheer(); setTimeout(cheer, 900); }
}
function cheer() {
  if (state !== 'meet') return;
  hero.vy = 640; chime(); burst(hx(), ground - 220, 40, 'heart'); burst(sx(FIRST + GAP * met), ground - 180, 30, 'heart');
}
let tapped = 0;
$('next').onclick = () => {
  if (state !== 'meet' || performance.now() - tapped < 450) return;
  tapped = performance.now();
  if (++step < steps.length) return talk();
  met++; $('fill').style.width = (met / P.length * 100) + '%';
  if (met >= P.length) { show('party'); burst(VW / 2, VH * .3, 90); chime(); }
  else show('walk');
};

/* ---------- الحفلة ---------- */
function party(dt) {
  sky(0, true);
  const cx = VW / 2;
  // مساحة المشهد: بين أعلى الشاشة وصندوق الأزرار
  const ui = $(state === 'done' ? 'card' : 'blowbox');
  const free = (H - ui.offsetHeight - 16) / U, top = 105;
  const k = Math.max(.4, Math.min(1.05, (free - top) / 585));
  ctx.save(); ctx.translate(cx, top + Math.max(0, (free - top - 585 * k) / 2)); ctx.scale(k, k);
  ctx.font = '40px Lalezar, Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.direction = 'rtl';
  ctx.fillStyle = '#ffd23f'; ctx.fillText('كل سنة وإنتي طيبة', 0, 48);
  // العيلة في ٣ صفوف
  const front = CROWD.filter(m => m.front).length, back = CROWD.length - front;
  const rows = [Math.ceil(back / 2), Math.floor(back / 2), front];
  let i = 0;
  rows.forEach((n, r) => {
    const isFront = r === 2, gap = isFront ? Math.min(150, 370 / Math.max(n, 1)) : 370 / Math.max(n, 1);
    for (let j = 0; j < n; j++, i++) {
      let x = (j - (n - 1) / 2) * gap;
      if (isFront) x += x < 0 ? -22 : 22;           // نسيب مكان لتغريد في النص
      const jumpy = state === 'done' ? Math.abs(Math.sin(t * 5 + i)) * 10 : 0;
      person(CROWD[i], x, 245 + r * 100 - jumpy, {s: .73, phase: i, wave: state === 'done', noShadow: true, hat: i % 4 === 1});
    }
  });
  // تغريد
  const blowNow = blowing && !outAt;
  const lean = blowNow ? 12 : 0;
  head(blowNow || (outAt && t - outAt < 1.2) ? 'totoblow' : 'toto', 0, 402 + lean, 126);
  hat(7, 284 + lean, 1);
  // الترابيزة
  rr(-184, 494, 368, 24, 12, '#fff');
  ctx.fillStyle = '#ff7fab'; ctx.fillRect(-168, 514, 336, 54);
  for (let x = -154; x <= 154; x += 28) circle(x, 567, 14, '#ff7fab');
  ctx.font = '30px Lalezar, Cairo, sans-serif'; ctx.direction = 'ltr'; ctx.fillStyle = '#fff'; ctx.fillText('Happy Birthday', 0, 551);
  // التورتة
  rr(-150, 460, 300, 38, 10, '#8a4b2d'); rr(-150, 458, 300, 14, 7, '#fff0d6');
  for (let x = -138; x <= 138; x += 23) circle(x, 472, 6, '#fff0d6');
  // شمعة لكل حرف، من اليمين للشمال
  const step_ = 20, space = 13, width = LETTERS.length * step_ + LETTERS[LETTERS.length - 1].word * space;
  LETTERS.forEach((l, n) => {
    const x = width / 2 - step_ / 2 - n * step_ - l.word * space;
    rr(x - 9.5, 424, 19, 38, 6, '#fff'); rr(x - 8, 425.5, 16, 35, 5, ['#e8306f','#2f78e8','#12936a'][l.word % 3]);
    ctx.font = '800 17px Cairo, sans-serif'; ctx.direction = 'rtl'; ctx.fillStyle = '#fff'; ctx.fillText(l.ch, x, 449);
    if (!outAt && n >= snuffed) {
      const bend = blowNow ? -4 + Math.sin(t * 30 + n) * 4 : Math.sin(t * 8 + n) * 1.2;
      ctx.globalAlpha = .28; circle(x, 413, 11, '#ffd23f'); ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(x - 5, 417); ctx.quadraticCurveTo(x + bend, 394, x + 5, 417); ctx.arc(x, 417, 5, 0, Math.PI); ctx.fill();
      circle(x, 417, 2.2, '#ff6a2b'); line(x, 421, x, 424, 2, '#fff');
    } else {
      line(x, 419, x, 424, 2, '#444');
      if (outAt && t - outAt < 2.5) circle(x + Math.sin(t * 3 + n) * 4, 412 - (t - outAt) * 24, 3, '#ffffff55');
    }
  });
  ctx.restore();

  if (state === 'party') {
    const level = micLevel();
    if (blowing || level > .16) blow = Math.min(1, blow + dt * .65); else blow = Math.max(snuffed / LETTERS.length, blow - dt * .3);
    const gone = Math.floor(blow * LETTERS.length);
    if (gone > snuffed) { snuffed = gone; tone(300 + gone * 40, .09, 'sine', .08); }
    $('blow').style.setProperty('--p', Math.round(blow * 100) + '%');
    if (blow >= 1) finish();
  } else if (Math.random() < dt * 2.2) burst(40 + Math.random() * (VW - 80), 80 + Math.random() * VH * .35, 34, Math.random() < .3 ? 'heart' : 'conf');
}
function finish() {
  outAt = t; blowing = false; stopMic();
  $('cardTitle').textContent = 'بنحبك يا ' + CONFIG.birthdayName;
  $('cardText').textContent = CONFIG.finalMessage;
  show('done'); burst(VW / 2, VH * .4, 160); playBgm();
  if (bgm.error) song();
}
async function startMic() {
  try {
    audio();
    const stream = await navigator.mediaDevices.getUserMedia({audio: true});
    if (state !== 'party') return stream.getTracks().forEach(x => x.stop());
    const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an);
    mic = {stream, an, buf: new Float32Array(an.fftSize)}; bgm.pause();
    $('mic').textContent = 'المايك شغال… انفخي!';
  } catch { $('mic').textContent = 'المايك مش متاح، استخدمي الزرار'; }
}
function micLevel() {
  if (!mic) return 0;
  mic.an.getFloatTimeDomainData(mic.buf);
  return Math.sqrt(mic.buf.reduce((s, v) => s + v * v, 0) / mic.buf.length);
}
function stopMic() { if (mic) mic.stream.getTracks().forEach(x => x.stop()); mic = null; $('mic').textContent = 'أو انفخي بجد في المايك'; }

/* ---------- التحكم ---------- */
function hold(el, on) {
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); audio(); on(true); el.classList.add('on'); });
  ['pointerup','pointercancel','lostpointercapture'].forEach(n => el.addEventListener(n, () => { on(false); el.classList.remove('on'); }));
}
hold($('walk'), v => walking = v);
hold($('blow'), v => blowing = v);
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
cv.addEventListener('pointerdown', jump);
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') walking = true;
  if (e.key === ' ' || e.key === 'ArrowUp') { if (state === 'party') blowing = true; else jump(); }
});
addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) walking = false; if (e.key === ' ' || e.key === 'ArrowUp') blowing = false; });
addEventListener('blur', () => walking = blowing = false);
addEventListener('contextmenu', e => e.preventDefault());
$('mic').onclick = startMic;
$('go').onclick = () => { playBgm(true); audio(); chime(); reset(); show('walk'); };
$("again").onclick = () => { playBgm(true); if (ac) { ac.close(); ac = null; } audio(); if (muted) ac.suspend(); reset(); show('walk'); };
$('save').onclick = () => {
  try { cv.toBlob(async b => {
    const file = new File([b], 'birthday.png', {type: 'image/png'});
    if (navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file]}); } catch {} return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click();
  }); } catch { alert('خدي سكرين شوت للشاشة 📸'); }
};

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
  if (state === 'start') {
    sky(t * 30, false); floor(t * 30);
    const top = $('title').parentElement.getBoundingClientRect().bottom / U + 8;
    const end = document.querySelector('#start .bottom').getBoundingClientRect().top / U - 12;
    const k = Math.max(.4, Math.min(1.6, (end - top) / 235));
    ctx.save(); ctx.translate(VW / 2, end); ctx.scale(k, k);
    person(me, 0, 0, {noHead: true, wave: true});
    head('toto', 0, -100, 110, Math.sin(t * 2) * .05); hat(6, -202, 1);
    ctx.restore();
  } else if (state === 'walk' || state === 'meet') walkScene(dt);
  else party(dt);
  drawParts(dt);
  requestAnimationFrame(frame);
}

$('title').textContent = 'يا ' + CONFIG.birthdayName;
reset();
const names = ['toto', 'totoblow', ...EVERYONE.map(m => m.img), ...P.map(p => p.photo).filter(Boolean)];
Promise.all(names.map(n => new Promise(done => {
  const i = new Image(); i.onload = () => { img[n] = i; done(); }; i.onerror = done; i.src = `assets/${n}.webp`;
}))).then(() => { $('go').disabled = false; $('go').textContent = 'يلا نبدأ 🎉'; });
requestAnimationFrame(frame);
})();
