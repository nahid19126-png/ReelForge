import type { SfxCatalogItem, VideoProject } from '../types/studio';

function escapeForScriptTag(json: string): string {
  return json.replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export interface HtmlExportOptions {
  project: VideoProject;
  catalog: SfxCatalogItem[];
  originBaseUrl?: string;
}

export function generateSingleHtmlExport({
  project,
  catalog,
  originBaseUrl = '',
}: HtmlExportOptions): string {
  const voResolvedUrl =
    project.voiceoverSourceType === 'url' && project.voiceoverUrl
      ? originBaseUrl + project.voiceoverUrl
      : '';

  const sfxUrlMap: Record<string, string> = {};
  for (const item of catalog) {
    if (item.url) {
      sfxUrlMap[item.key] = originBaseUrl + item.url;
    }
  }

  const embeddedData = {
    title: project.title,
    folderName: project.folderName,
    duration: project.duration,
    voiceoverName: project.voiceoverName,
    voiceoverUrl: voResolvedUrl,
    scenes: project.scenes,
    defaultStarts: project.defaultSceneStarts,
    sfxCues: project.sfxCues,
    sfxUrls: sfxUrlMap,
  };

  return `<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${project.title.replace(/</g, '&lt;')} — 9:16 Reel Studio</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&family=Noto+Sans+Bengali:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; background: #090b10; color: #f4f6fa; font-family: system-ui, -apple-system, sans-serif; overflow: hidden; }
    .app { height: 100%; display: flex; flex-direction: column; }
    #stage { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 12px; background: #05070b; position: relative; }
    canvas { border-radius: 14px; box-shadow: 0 24px 60px rgba(0,0,0,.65); background: #000; display: block; }
    body.rec #panel { display: none; }
    body.rec #stage { padding: 0; background: #000; }
    body.rec canvas { border-radius: 0; }
    #panel { background: #10141d; border-top: 1px solid #22293a; padding: 10px 14px; display: flex; flex-direction: column; gap: 8px; max-height: 40vh; overflow-y: auto; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; }
    button, select, input[type=number], label.btn { background: #181d29; color: #e2e8f0; border: 1px solid #2a3347; border-radius: 6px; padding: 5px 10px; font-size: 12px; cursor: pointer; }
    button.primary { background: #4f46e5; border-color: #6366f1; color: #fff; font-weight: 600; }
    button.on { background: #4338ca; border-color: #818cf8; color: #fff; }
    input[type=range] { flex: 1; min-width: 120px; accent-color: #6366f1; }
    input[type=number] { width: 68px; text-align: center; font-family: ui-monospace, monospace; }
    input[type=file] { display: none; }
    .mono { font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; color: #cbd5e1; }
    .tuner { display: none; padding: 8px; border-radius: 8px; background: #0b0e14; border: 1px solid #22293a; gap: 6px; flex-direction: column; }
    .tuner.open { display: flex; }
  </style>
</head>
<body>
<div class="app">
  <div id="stage">
    <canvas id="cv" width="1080" height="1920"></canvas>
  </div>
  <div id="panel">
    <div class="row">
      <button id="bPlay" class="primary">▶ Play</button>
      <button id="bRst">↺ Reset</button>
      <span id="tm" class="mono">0:00.0 / 0:00.0</span>
      <input id="scrub" type="range" min="0" max="10" step="0.01" value="0" />
      <select id="spd" aria-label="Speed">
        <option value="0.75">0.75×</option>
        <option value="1" selected>1×</option>
        <option value="1.25">1.25×</option>
        <option value="1.5">1.5×</option>
      </select>
      <select id="bg" aria-label="Theme">
        <option value="scene">Scene Theme</option>
        <option value="black">Pure Black (#000)</option>
        <option value="green">Chroma Green (#0F0)</option>
      </select>
      <button id="bTune">Scene Timings</button>
      <button id="bHide">Hide Controls (Record)</button>
    </div>
    <div class="row">
      <button id="bVo">🔊 Voice On</button>
      <label class="btn">Upload Voiceover <input id="aFile" type="file" accept="audio/*" /></label>
      <span id="voSt" class="mono"></span>
      <button id="bSfx">🔊 SFX On</button>
      <input id="sfxVol" type="range" min="0" max="1" step="0.02" value="0.82" style="max-width:110px" />
      <label class="btn">Load SFX Files <input id="sFiles" type="file" accept="audio/*" multiple /></label>
      <span id="sfxSt" class="mono"></span>
    </div>
    <div id="chips" class="row"></div>
    <div id="tuner" class="tuner"></div>
  </div>
</div>
<script>
const PROJECT = ${escapeForScriptTag(JSON.stringify(embeddedData))};
const W = 1080, H = 1920;
const FONT = "'Hind Siliguri','Noto Sans Bengali',sans-serif";
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
const $ = id => document.getElementById(id);

let SC = PROJECT.scenes.map(s => Object.assign({}, s));
let TOTAL = PROJECT.duration;
let playing = false, T0 = 0, speed = 1, mode = 'scene';
let voMute = false, sfxMute = false, ptr = 0;

const AC = new (window.AudioContext || window.webkitAudioContext)();
const vg = AC.createGain(), sg = AC.createGain();
vg.connect(AC.destination); sg.connect(AC.destination);
const aud = new Audio(); aud.preload = 'auto'; aud.crossOrigin = 'anonymous';
try { AC.createMediaElementSource(aud).connect(vg); } catch {}
const BUF = {};

const cl = (v,a,b) => Math.min(b, Math.max(a, v));
const eo = x => 1 - Math.pow(1 - x, 3);
const ob = x => { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const pr = (f,a,b) => cl((f - a) / Math.max(0.0001, b - a), 0, 1);
const fmt = s => Math.floor(s/60) + ':' + String(Math.floor(s%60)).padStart(2,'0') + '.' + Math.floor((s%1)*10);

function setVol() {
  vg.gain.value = voMute ? 0 : 1;
  sg.gain.value = sfxMute ? 0 : +$('sfxVol').value;
}
setVol();

async function preloadUrls() {
  let loaded = 0;
  const entries = Object.entries(PROJECT.sfxUrls || {});
  await Promise.all(entries.map(async ([k, u]) => {
    try {
      const r = await fetch(u);
      if (!r.ok) return;
      BUF[k] = await AC.decodeAudioData(await r.arrayBuffer());
      loaded++;
      $('sfxSt').textContent = loaded + '/' + entries.length + ' SFX';
    } catch {}
  }));
}
preloadUrls();

if (PROJECT.voiceoverUrl) {
  aud.src = PROJECT.voiceoverUrl;
  $('voSt').textContent = PROJECT.voiceoverName;
} else {
  $('voSt').textContent = 'Upload voiceover audio';
}

function synth(k, v) {
  if (sfxMute) return;
  const t = AC.currentTime, g = AC.createGain();
  g.connect(sg);
  const o = AC.createOscillator();
  o.connect(g);
  o.type = /glitch|slash/.test(k.toLowerCase()) ? 'square' : 'sine';
  o.frequency.setValueAtTime(/correct/i.test(k) ? 740 : 520, t);
  o.frequency.exponentialRampToValueAtTime(/correct/i.test(k) ? 1040 : 180, t + 0.16);
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(0.35 * v, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  o.start(t); o.stop(t + 0.3);
}

function sfx(k, v = 0.85) {
  if (sfxMute) return;
  if (AC.state === 'suspended') AC.resume();
  const b = BUF[k];
  if (!b) { synth(k, v); return; }
  const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = b; g.gain.value = v; s.connect(g); g.connect(sg); s.start();
}

const resetPtr = () => { ptr = PROJECT.sfxCues.findIndex(c => c.timestamp >= T0 - 0.01); if (ptr < 0) ptr = PROJECT.sfxCues.length; };
const getSceneIdx = t => { let i = 0; SC.forEach((s, k) => { if (t >= s.start - 0.001) i = k; }); return i; };

function fillBg(c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
function blob(x, y, r, c, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = g; ctx.fillRect(x-r, y-r, 2*r, 2*r); ctx.restore();
}
function drawGrid(c, st, off) {
  ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = -(off % st); x < W; x += st) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = -(off % st); y < H; y += st) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke(); ctx.restore();
}
function drawText(s, x, y, ink, o = {}) {
  const p = o.p === undefined ? 1 : o.p; if (p <= 0) return;
  const sz = o.size || 60, lines = Array.isArray(s) ? s : [s];
  ctx.save();
  ctx.globalAlpha *= (o.a === undefined ? 1 : o.a) * cl(p * 1.6, 0, 1);
  ctx.translate(x, y + (o.dy || 0) * (1 - eo(p)));
  const k = (o.pop ? 0.7 + 0.3 * ob(p) : 1);
  ctx.scale(k, k);
  ctx.font = (o.w || 700) + ' ' + sz + 'px ' + FONT;
  ctx.textAlign = o.al || 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = o.c || ink;
  const lh = o.lh || sz * 1.3;
  lines.forEach((ln, i) => ctx.fillText(ln, 0, (i - (lines.length - 1)/2) * lh));
  ctx.restore();
}
function drawRect(x, y, w, h, r, fill, p, o = {}) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha *= (o.a === undefined ? 1 : o.a) * cl(p * 1.6, 0, 1);
  ctx.translate(x, y + (o.dy || 0) * (1 - eo(p)));
  const k = o.pop ? 0.7 + 0.3 * ob(p) : 1;
  ctx.scale(k, k);
  ctx.beginPath(); ctx.roundRect(-w/2, -h/2, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (o.st) { ctx.lineWidth = o.lw || 2; ctx.strokeStyle = o.st; ctx.stroke(); }
  ctx.restore();
}

function drawFrame() {
  const i = getSceneIdx(T0), sc = SC[i], lt = Math.max(0, T0 - sc.start), dur = Math.max(0.2, sc.end - sc.start), f = cl(lt / dur, 0, 1);
  const dark = sc.stylePreset === 'dark-neon' || sc.stylePreset === 'gold-serif' || sc.stylePreset === 'ai-tutorial';
  const cp = sc.customPalette;
  if (mode === 'black') fillBg('#000');
  else if (mode === 'green') fillBg('#00ff00');
  else {
    fillBg(cp ? cp.bg : (dark ? '#080b12' : '#eef0fc'));
    blob(240 + Math.sin(lt * .5) * 60, 420, 520, cp ? cp.secondary : (dark ? '#1d4ed8' : '#9db8ff'), dark || cp ? .4 : .65);
    blob(840, 1250 + Math.cos(lt * .4) * 60, 560, cp ? cp.primary : (dark ? '#b45309' : '#ffc7a6'), dark || cp ? .35 : .55);
    drawGrid(dark || cp ? 'rgba(255,255,255,.05)' : 'rgba(15,23,42,.05)', 60, lt * 10);
  }
  const ink = (mode !== 'scene' || dark || cp) ? (cp && cp.text ? cp.text : '#f8fafc') : '#1e1b4b';
  const card = (mode !== 'scene' || dark || cp) ? 'rgba(15,23,42,.82)' : 'rgba(255,255,255,.88)';
  const p = pr(f, 0, 0.18);
  drawRect(540, 260, 320, 64, 32, cp ? cp.primary : '#0f766e', p, { pop: 1 });
  drawText('SCENE ' + String(i + 1).padStart(2, '0'), 540, 262, ink, { size: 30, w: 700, c: cp ? cp.bg : '#fff', p });
  drawRect(540, 920, 880, 460, 56, card, pr(f, 0.05, 0.25), { dy: 60, st: cp ? cp.accent : 'rgba(255,255,255,.22)' });
  const words = sc.scriptText.split(/\\s+/);
  const lines = []; let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).length > 26 && cur) { lines.push(cur); cur = w; }
    else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  drawText(lines.slice(0, 5), 540, 920, ink, { size: 58, w: 700, lh: 84, p: pr(f, 0.08, 0.3), pop: 1 });
}

function seek(x) {
  T0 = cl(x, 0, Math.max(0.1, TOTAL - 0.01));
  try { aud.currentTime = T0; } catch {}
  resetPtr();
  drawFrame();
}

function play() { AC.resume(); if (T0 >= TOTAL - 0.05) seek(0); playing = true; $('bPlay').textContent = '❚❚ Pause'; aud.playbackRate = speed; aud.play().catch(() => {}); }
function pause() { playing = false; $('bPlay').textContent = '▶ Play'; aud.pause(); }

SC.forEach((s, i) => {
  const b = document.createElement('button');
  b.textContent = 'S' + (i + 1) + ' · ' + fmt(s.start);
  b.onclick = () => seek(SC[i].start);
  $('chips').appendChild(b);
});

function buildTuner() {
  const box = $('tuner'); box.innerHTML = '';
  SC.forEach((s, i) => {
    const r = document.createElement('div'); r.className = 'row';
    const lb = document.createElement('span'); lb.textContent = 'Scene ' + (i + 1); lb.className = 'mono';
    const st = document.createElement('input'); st.type = 'number'; st.step = '0.05'; st.value = s.start.toFixed(2); st.disabled = i === 0;
    st.onchange = () => { if (i > 0) { s.start = cl(+st.value, SC[i-1].start + .3, SC[i].end - .3); SC[i-1].end = s.start; buildTuner(); } };
    const en = document.createElement('input'); en.type = 'number'; en.step = '0.05'; en.value = s.end.toFixed(2); en.disabled = i === SC.length - 1;
    en.onchange = () => { if (i < SC.length - 1) { s.end = cl(+en.value, s.start + .3, SC[i+1].end - .3); SC[i+1].start = s.end; buildTuner(); } };
    r.append(lb, st, document.createTextNode('→'), en);
    box.appendChild(r);
  });
}
buildTuner();

$('scrub').max = TOTAL;
$('bPlay').onclick = () => playing ? pause() : play();
$('bRst').onclick = () => seek(0);
$('scrub').oninput = e => seek(+e.target.value);
$('spd').onchange = e => { speed = +e.target.value; aud.playbackRate = speed; };
$('bg').onchange = e => { mode = e.target.value; drawFrame(); };
$('bTune').onclick = () => $('tuner').classList.toggle('open');
$('bHide').onclick = () => { document.body.classList.add('rec'); fit(); };
$('bVo').onclick = () => { voMute = !voMute; $('bVo').textContent = voMute ? '🔇 Voice Muted' : '🔊 Voice On'; setVol(); };
$('bSfx').onclick = () => { sfxMute = !sfxMute; $('bSfx').textContent = sfxMute ? '🔇 SFX Muted' : '🔊 SFX On'; setVol(); };
$('sfxVol').oninput = setVol;
$('aFile').onchange = e => { const f = e.target.files[0]; if (!f) return; pause(); aud.src = URL.createObjectURL(f); aud.load(); $('voSt').textContent = f.name; };
$('sFiles').onchange = async e => {
  for (const f of e.target.files) {
    try { BUF[f.name] = await AC.decodeAudioData(await f.arrayBuffer()); } catch {}
  }
  $('sfxSt').textContent = Object.keys(BUF).length + ' SFX ready';
};
aud.onloadedmetadata = () => { if (isFinite(aud.duration) && aud.duration > 0.5) { TOTAL = aud.duration; $('scrub').max = TOTAL; SC[SC.length - 1].end = TOTAL; } };

function fit() {
  const st = $('stage'), pad = document.body.classList.contains('rec') ? 0 : 24;
  const h = Math.min(st.clientHeight - pad, (st.clientWidth - pad) * 16 / 9), w = h * 9 / 16;
  cv.style.width = Math.max(180, w) + 'px'; cv.style.height = Math.max(320, h) + 'px';
}
new ResizeObserver(fit).observe($('stage')); fit();
addEventListener('keydown', e => {
  if (e.key === 'Escape') { document.body.classList.remove('rec'); fit(); }
  if (e.code === 'Space' && !/INPUT|SELECT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); playing ? pause() : play(); }
});
cv.ondblclick = () => { document.body.classList.remove('rec'); fit(); };

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  if (playing) {
    T0 = (!aud.paused && !aud.ended && aud.readyState > 1) ? aud.currentTime : T0 + dt * speed;
    while (ptr < PROJECT.sfxCues.length && PROJECT.sfxCues[ptr].timestamp <= T0) {
      if (T0 - PROJECT.sfxCues[ptr].timestamp < 0.35) sfx(PROJECT.sfxCues[ptr].sfxKey, PROJECT.sfxCues[ptr].volume);
      ptr++;
    }
    if (T0 >= TOTAL) { T0 = TOTAL - 0.01; pause(); }
    drawFrame();
  }
  if (document.activeElement !== $('scrub')) $('scrub').value = T0;
  $('tm').textContent = fmt(T0) + ' / ' + fmt(TOTAL);
  const ci = getSceneIdx(T0);
  [...$('chips').children].forEach((b, i) => b.classList.toggle('on', i === ci));
  requestAnimationFrame(loop);
}
drawFrame();
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}
