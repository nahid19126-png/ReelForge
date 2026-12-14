import type { BgMode, SceneBlock, SceneMediaAttachment, VisualStylePreset } from '../types/studio';
import { clamp, getSceneIndexAtTime } from '../utils/timelineMath';
import { drawPinterestScene } from './pinterestCanvasScenes';

export const STAGE_W = 1080;
export const STAGE_H = 1920;

const FONT_STACK =
  "'Hind Siliguri','Noto Sans Bengali','Outfit','Public Sans',sans-serif";

const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const ob = (x: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
const pr = (f: number, a: number, b: number) => clamp((f - a) / Math.max(0.0001, b - a), 0, 1);

function drawSceneMediaOverlay(
  ctx: CanvasRenderingContext2D,
  media: SceneMediaAttachment | undefined,
  f: number,
  mediaImages?: Map<string, HTMLImageElement>
) {
  if (!media || !media.blobKey || !mediaImages) return;
  const img = mediaImages.get(media.blobKey);
  if (!img) return;

  const fitMode = media.fitMode || 'fullscreen';
  const scale = media.scale ?? 1.0;
  const xOffset = media.xOffset ?? 0;
  const yOffset = media.yOffset ?? 0;
  const opacity = media.opacity ?? 1.0;
  const animStyle = media.animationStyle || 'fade';

  let animAlpha = opacity;
  let animScale = scale;
  let animX = xOffset;
  let animY = yOffset;

  if (animStyle === 'fade') {
    animAlpha *= pr(f, 0, 0.15);
  } else if (animStyle === 'zoom') {
    animScale *= (0.7 + 0.3 * eo(pr(f, 0, 0.2)));
  } else if (animStyle === 'bounce') {
    animScale *= (0.6 + 0.4 * ob(pr(f, 0, 0.25)));
  } else if (animStyle === 'slide') {
    animX += (1 - eo(pr(f, 0, 0.2))) * -300;
  }

  ctx.save();
  ctx.globalAlpha *= clamp(animAlpha, 0, 1);

  if (fitMode === 'fullscreen') {
    const targetW = STAGE_W * animScale;
    const targetH = STAGE_H * animScale;
    const dx = (STAGE_W - targetW) / 2 + animX;
    const dy = (STAGE_H - targetH) / 2 + animY;
    ctx.drawImage(img, dx, dy, targetW, targetH);
  } else if (fitMode === 'pip') {
    const pw = 520 * animScale;
    const ph = 320 * animScale;
    const px = (STAGE_W - pw) / 2 + animX;
    const py = 360 + animY;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 40;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 24);
    ctx.clip();
    ctx.drawImage(img, px, py, pw, ph);
    ctx.restore();
    ctx.strokeStyle = '#00F5D4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 24);
    ctx.stroke();
  } else if (fitMode === 'split') {
    const pw = STAGE_W * animScale;
    const ph = (STAGE_H / 2) * animScale;
    const px = (STAGE_W - pw) / 2 + animX;
    const py = 200 + animY;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, STAGE_W, STAGE_H / 2 + 100);
    ctx.clip();
    ctx.drawImage(img, px, py, pw, ph);
    ctx.restore();
  }

  ctx.restore();
}

interface ThemeColors {
  ink: string;
  a1: string;
  card: string;
}

function drawText(
  ctx: CanvasRenderingContext2D,
  s: string | string[],
  x: number,
  y: number,
  G: ThemeColors,
  o: {
    p?: number;
    size?: number;
    w?: number;
    al?: CanvasTextAlign;
    dy?: number;
    pop?: boolean | number;
    k?: number;
    a?: number;
    blur?: number;
    glow?: string;
    gb?: number;
    gold?: boolean | number;
    c?: string;
    lh?: number;
  } = {}
) {
  const p = o.p === undefined ? 1 : o.p;
  if (p <= 0) return;
  const sz = o.size || 60;
  const lines = Array.isArray(s) ? s : [s];
  ctx.save();
  ctx.globalAlpha *= (o.a === undefined ? 1 : o.a) * clamp(p * 1.6, 0, 1);
  ctx.translate(x, y + (o.dy || 0) * (1 - eo(p)));
  const k = (o.pop ? 0.7 + 0.3 * ob(p) : 1) * (o.k || 1);
  ctx.scale(k, k);
  ctx.font = `${o.w || 700} ${sz}px ${FONT_STACK}`;
  ctx.textAlign = o.al || 'center';
  ctx.textBaseline = 'middle';
  if (o.blur && 'filter' in ctx) {
    ctx.filter = `blur(${(1 - eo(p)) * o.blur}px)`;
  }
  if (o.glow) {
    ctx.shadowColor = o.glow;
    ctx.shadowBlur = o.gb || 30;
  }
  if (o.gold) {
    const g = ctx.createLinearGradient(0, -sz / 2, 0, sz / 2);
    g.addColorStop(0, '#fff3c0');
    g.addColorStop(0.5, '#e0b84a');
    g.addColorStop(1, '#9a741a');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = o.c || G.ink;
  }
  const lh = o.lh || sz * 1.3;
  lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lh));
  ctx.restore();
}

function drawRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  p: number,
  o: {
    dy?: number;
    pop?: boolean | number;
    k?: number;
    a?: number;
    sh?: string;
    sb?: number;
    so?: number;
    st?: string;
    lw?: number;
  } = {}
) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha *= (o.a === undefined ? 1 : o.a) * clamp(p * 1.6, 0, 1);
  ctx.translate(x, y + (o.dy || 0) * (1 - eo(p)));
  const k = (o.pop ? 0.7 + 0.3 * ob(p) : 1) * (o.k || 1);
  ctx.scale(k, k);
  if (o.sh) {
    ctx.shadowColor = o.sh;
    ctx.shadowBlur = o.sb || 40;
    ctx.shadowOffsetY = o.so === undefined ? 16 : o.so;
  }
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (o.st) {
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = o.lw || 2;
    ctx.strokeStyle = o.st;
    ctx.stroke();
  }
  ctx.restore();
}

function drawLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  c: string,
  w: number,
  p: number,
  dash?: number[] | null,
  a = 1
) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
  ctx.stroke();
  ctx.restore();
}

function drawBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  c: string,
  a: number
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
}

function drawGrid(ctx: CanvasRenderingContext2D, c: string, st: number, off: number) {
  ctx.save();
  ctx.strokeStyle = c;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -(off % st); x < STAGE_W; x += st) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, STAGE_H);
  }
  for (let y = -(off % st); y < STAGE_H; y += st) {
    ctx.moveTo(0, y);
    ctx.lineTo(STAGE_W, y);
  }
  ctx.stroke();
  ctx.restore();
}

function fillBg(ctx: CanvasRenderingContext2D, c: string) {
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
}

function drawGlassBg(ctx: CanvasRenderingContext2D, t: number) {
  fillBg(ctx, '#eef0fc');
  drawBlob(ctx, 220 + Math.sin(t * 0.5) * 60, 420, 520, '#9db8ff', 0.75);
  drawBlob(ctx, 900, 1100 + Math.cos(t * 0.4) * 70, 560, '#ffc7a6', 0.7);
  drawBlob(ctx, 300, 1650, 520, '#ffb6d4', 0.55);
}

// ---------- Learned Tawba Reel Scenes (s1..s6) ----------
function drawTawbaS1(ctx: CanvasRenderingContext2D, f: number, G: ThemeColors) {
  const p = (a: number, b: number) => pr(f, a, b);
  const am = '#f59e0b';
  const te = '#0f766e';
  drawText(ctx, 'তওবা', 540, 480, G, { size: 260, w: 800, p: p(0, 0.1), pop: 1, blur: 30 });
  drawLine(ctx, 300, 620, 780, 620, te, 10, eo(p(0.08, 0.16)));
  drawRect(ctx, 870, 330, 130, 130, 65, am, p(0.06, 0.14), { pop: 1, sh: 'rgba(245,158,11,.5)' });
  drawText(ctx, '?', 870, 332, G, { size: 92, w: 800, c: '#fff', p: p(0.06, 0.14), pop: 1 });
  (
    [
      ['শুধু আস্তাগফিরুল্লাহ?', 0.16],
      ['আসলে কী বোঝায়?', 0.34],
      ['কীভাবে করতে হয়?', 0.52],
    ] as const
  ).forEach(([label, b], i) => {
    const y = 790 + i * 170;
    const q = p(b, b + 0.1);
    drawRect(ctx, 540, y, 820, 130, 34, G.card, q, {
      dy: 50,
      st: 'rgba(0,0,0,.08)',
      sh: 'rgba(0,0,0,.12)',
      sb: 30,
      so: 10,
    });
    drawRect(ctx, 190, y, 26, 26, 13, te, q, { dy: 50 });
    drawText(ctx, label, 570, y, G, { size: 56, w: 600, p: q, dy: 50 });
  });
  const q = p(0.84, 0.93);
  drawRect(ctx, 540, 1380, 760, 140, 70, te, q, { pop: 1, sh: 'rgba(15,118,110,.4)' });
  drawText(ctx, 'আজই ক্লিয়ার হবেন', 540, 1380, G, { size: 72, w: 800, c: '#fff', p: q, pop: 1 });
  drawLine(ctx, 300, 1470, 780, 1470, am, 8, eo(p(0.9, 0.98)));
}

function drawTawbaS2(ctx: CanvasRenderingContext2D, f: number, t: number, G: ThemeColors) {
  const p = (a: number, b: number) => pr(f, a, b);
  const cy = '#22d3ee';
  const am = '#fbbf24';
  const rd = '#ff2d4d';
  const fade = 1 - p(0.66, 0.72);
  const pp = p(0.02, 0.1);

  drawRect(ctx, 540, 430, 190, 190, 95, 'rgba(34,211,238,.10)', pp, {
    st: cy,
    lw: 4,
    pop: 1,
    sh: cy,
    sb: 40,
    so: 0,
  });
  ctx.save();
  ctx.globalAlpha *= clamp(pp * 1.6, 0, 1);
  ctx.fillStyle = cy;
  ctx.beginPath();
  ctx.arc(540, 405, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(540, 478, 40, Math.PI, 0);
  ctx.fill();
  ctx.restore();
  drawText(ctx, 'আপনি', 540, 590, G, { size: 54, w: 600, c: '#e5f6f9', p: pp });

  const cp = p(0.06, 0.14);
  ctx.save();
  ctx.globalAlpha *= clamp(cp * 1.6, 0, 1);
  ctx.translate(540, 1330);
  drawBlob(ctx, 0, 0, 200, '#ffd36b', 0.9);
  ctx.rotate(t * 0.4);
  ctx.fillStyle = am;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillRect(78, -3, 46, 6);
  }
  ctx.restore();
  drawRect(ctx, 540, 1330, 110, 110, 55, '#fff3c4', cp, { pop: 1, sh: am, sb: 60, so: 0 });
  drawText(ctx, 'সৃষ্টিকর্তা', 540, 1500, G, { size: 54, w: 600, c: '#fff3d6', p: cp });

  drawLine(ctx, 540, 540, 540, 815, cy, 5, p(0.24, 0.32), [2, 14], fade);
  drawLine(ctx, 540, 965, 540, 1190, cy, 5, p(0.26, 0.34), [2, 14], fade);

  const dp = p(0.72, 0.86);
  if (dp > 0) {
    ctx.save();
    const g = ctx.createLinearGradient(0, 540, 0, 1190);
    g.addColorStop(0, cy);
    g.addColorStop(1, am);
    ctx.strokeStyle = g;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.shadowColor = cy;
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.moveTo(540, 540);
    ctx.lineTo(540, 540 + 650 * dp);
    ctx.stroke();
    if (dp >= 1) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(540, 540 + 650 * ((t * 0.7) % 1), 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawRect(ctx, 540, 890, 540, 150, 30, 'rgba(255,45,77,.14)', p(0.22, 0.3), {
    pop: 1,
    st: rd,
    lw: 4,
    a: fade,
  });
  drawText(ctx, 'মাধ্যম', 540, 890, G, { size: 84, w: 800, c: rd, p: p(0.22, 0.3), a: fade });

  if (f > 0.58 && f < 0.67) {
    drawText(ctx, 'মাধ্যম', 550, 890, G, { size: 84, w: 800, c: cy, a: 0.6 });
    drawText(ctx, 'মাধ্যম', 530, 890, G, { size: 84, w: 800, c: rd, a: 0.6 });
    ctx.save();
    ctx.fillStyle = rd;
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(280 + (Math.sin(t * 90 + i * 3) * 0.5 + 0.5) * 300, 830 + i * 35, 140, 8);
    }
    ctx.restore();
  }
  drawLine(ctx, 270, 890, 810, 890, rd, 12, p(0.6, 0.66));
  const gp = p(0.66, 0.72);
  drawRect(ctx, 540, 890, 660, 200, 30, '#000', gp);
  drawText(ctx, 'একদম না', 540, 890, G, {
    size: 150,
    w: 800,
    c: rd,
    glow: rd,
    gb: 50,
    p: gp,
    pop: 1,
  });
}

function drawTawbaS3(ctx: CanvasRenderingContext2D, f: number, t: number, G: ThemeColors) {
  const p = (a: number, b: number) => pr(f, a, b);
  const a1 = G.a1;
  const te = '#0f766e';
  let q = p(0.01, 0.1);
  drawRect(ctx, 540, 520, 860, 280, 56, G.card, q, {
    dy: 60,
    st: 'rgba(255,255,255,.9)',
    sh: 'rgba(80,90,200,.22)',
  });
  drawText(ctx, 'আস্তাগফিরুল্লাহ', 540, 470, G, { size: 78, w: 800, c: a1, p: q, dy: 60 });
  drawText(ctx, '= ক্ষমা চাওয়া', 540, 578, G, { size: 62, w: 600, c: te, p: q, dy: 60 });

  q = p(0.2, 0.3);
  drawRect(ctx, 540, 830, 860, 200, 56, G.card, q, {
    dy: 60,
    st: 'rgba(255,255,255,.9)',
    sh: 'rgba(80,90,200,.22)',
  });
  drawText(ctx, 'তওবা = ফিরে আসা', 540, 830, G, { size: 74, w: 800, c: a1, p: q, dy: 60 });

  const dim = 1 - 0.75 * p(0.6, 0.72);
  drawText(ctx, 'শুধু মুখ থেকে বলা', 540, 1100, G, {
    size: 58,
    w: 600,
    c: '#6b7280',
    p: p(0.43, 0.52),
    a: dim,
    blur: 14,
  });
  drawLine(ctx, 300, 1100, 780, 1100, '#9ca3af', 4, eo(p(0.55, 0.62)), null, dim);

  q = p(0.72, 0.82);
  drawRect(ctx, 540, 1340, 900, 300, 64, 'rgba(67,56,202,.93)', q, {
    pop: 1,
    k: 1 + 0.018 * Math.sin(t * 4) * q,
    sh: 'rgba(67,56,202,.45)',
  });
  drawText(ctx, ['মন থেকে ভুল স্বীকার', 'করে সরে আসা'], 540, 1340, G, {
    size: 72,
    w: 800,
    c: '#fff',
    lh: 98,
    p: q,
    pop: 1,
    k: 1 + 0.018 * Math.sin(t * 4) * q,
  });
}

function drawTawbaS4(ctx: CanvasRenderingContext2D, f: number, t: number, G: ThemeColors) {
  const p = (a: number, b: number) => pr(f, a, b);
  const em = '#10b981';
  drawText(ctx, ['তওবা মানে', 'ভুল কাজ থেকে বিরত থাকা'], 540, 340, G, {
    size: 62,
    w: 700,
    lh: 86,
    p: p(0.02, 0.12),
    blur: 16,
  });

  (
    [
      ['ভুল বোঝা', '১', 0.28],
      ['আর না করার সিদ্ধান্ত', '২', 0.44],
      ['বাস্তবে ছেড়ে দেওয়া', '৩', 0.62],
    ] as const
  ).forEach(([label, num, b], i) => {
    const y = 610 + i * 255;
    const q = p(b, b + 0.12);
    drawRect(ctx, 540, y, 880, 200, 50, G.card, q, {
      dy: 60,
      st: 'rgba(0,0,0,.06)',
      sh: 'rgba(0,0,0,.2)',
    });
    drawRect(ctx, 190, y, 104, 104, 52, em, q, { dy: 60, pop: 1 });
    drawText(ctx, num, 190, y + 2, G, { size: 58, w: 800, c: '#fff', p: q, dy: 60 });
    drawText(ctx, label, 265, y, G, { size: 60, w: 700, al: 'left', p: q, dy: 60 });
    if (i < 2) drawLine(ctx, 540, y + 106, 540, y + 150, em, 6, p(b + 0.1, b + 0.18), [2, 12]);
  });

  const q = p(0.84, 0.93);
  const r = pr((t * 0.8) % 1, 0, 1);
  ctx.save();
  ctx.globalAlpha *= q * (1 - r) * 0.7;
  ctx.strokeStyle = em;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(540 - 420 - r * 50, 1380 - 75 - r * 30, 840 + r * 100, 150 + r * 60, 75 + r * 30);
  ctx.stroke();
  ctx.restore();
  drawRect(ctx, 540, 1380, 840, 150, 75, em, q, { pop: 1, sh: 'rgba(16,185,129,.5)' });
  drawText(ctx, 'তখন থেকেই তওবা শুরু', 540, 1380, G, {
    size: 62,
    w: 800,
    c: '#fff',
    p: q,
    pop: 1,
  });
}

function drawTawbaS5(ctx: CanvasRenderingContext2D, f: number, G: ThemeColors) {
  const p = (a: number, b: number) => pr(f, a, b);
  const go = '#d4af37';
  const cr = '#f5ecd2';
  drawText(ctx, ['সবসময় ওজু বা নামাজ', 'লাগবেই, এমন না'], 540, 410, G, {
    size: 64,
    w: 600,
    c: cr,
    lh: 92,
    p: p(0.02, 0.14),
    blur: 16,
  });
  drawLine(ctx, 340, 520, 740, 520, go, 6, eo(p(0.12, 0.22)));
  const rp = p(0.18, 0.26);
  drawRect(ctx, 540, 700, 46, 46, 23, go, rp, { pop: 1, sh: go, sb: 40, so: 0 });
  (
    [
      [300, 0.5],
      [780, 0.745],
    ] as const
  ).forEach(([x, b], i) => {
    const lp = p(b - 0.06, b);
    drawLine(ctx, 540, 723, x, 870, go, 5, lp, [2, 14]);
    const q = p(b, b + 0.12);
    drawRect(ctx, x, 1040, 440, 340, 40, 'rgba(212,175,55,.08)', q, {
      pop: 1,
      st: go,
      lw: 3,
      sh: 'rgba(212,175,55,.3)',
      sb: 50,
      so: 0,
    });
    drawText(ctx, i ? 'সুযোগ না থাকলে' : 'ওজু করে', x, 920, G, {
      size: 38,
      w: 500,
      c: cr,
      p: q,
    });
    drawText(ctx, i ? ['সরাসরি', 'মোনাজাত'] : ['২, ৪ বা ৬', 'রাকাত সালাত'], x, 1060, G, {
      size: i ? 66 : 54,
      w: 800,
      gold: 1,
      lh: i ? 84 : 78,
      p: q,
      pop: 1,
    });
  });
  const q = p(0.94, 0.985);
  drawRect(ctx, 540, 1390, 800, 250, 50, 'rgba(212,175,55,.07)', q, {
    pop: 1,
    st: go,
    lw: 4,
    sh: 'rgba(212,175,55,.45)',
    sb: 50,
    so: 0,
  });
  drawText(ctx, 'এটাই তওবা', 540, 1390, G, {
    size: 150,
    w: 800,
    gold: 1,
    glow: 'rgba(212,175,55,.6)',
    gb: 50,
    p: q,
    pop: 1,
    blur: 20,
  });
}

function drawTawbaS6(ctx: CanvasRenderingContext2D, f: number, G: ThemeColors) {
  const p = (a: number, b: number) => pr(f, a, b);
  const a1 = G.a1;
  const te = '#0f766e';
  const go = '#b7791f';

  let q = p(0, 0.1);
  drawRect(ctx, 540, 520, 820, 190, 60, G.card, q, {
    dy: 90,
    st: 'rgba(255,255,255,.9)',
    sh: 'rgba(15,118,110,.28)',
  });
  drawRect(ctx, 190, 520, 22, 90, 11, te, q, { dy: 90 });
  drawText(ctx, 'মনে শান্তি', 560, 520, G, { size: 84, w: 800, c: te, p: q, dy: 90 });

  q = p(0.17, 0.27);
  drawRect(ctx, 540, 760, 820, 190, 60, G.card, q, {
    dy: 90,
    st: 'rgba(255,255,255,.9)',
    sh: 'rgba(183,121,31,.28)',
  });
  drawRect(ctx, 190, 760, 22, 90, 11, '#e0a93a', q, { dy: 90 });
  drawText(ctx, 'বদলানোর সাহস', 560, 760, G, { size: 80, w: 800, c: go, p: q, dy: 90 });

  const d = p(0.5, 0.66);
  drawText(ctx, 'ভুলের ভেতরে ডুবে থাকা', 540, 1010 + d * 70, G, {
    size: 54,
    w: 500,
    c: '#6b7280',
    p: p(0.36, 0.44),
    a: 1 - 0.8 * d,
    blur: 12,
  });

  q = p(0.7, 0.82);
  drawRect(ctx, 540, 1330, 900, 360, 70, G.card, q, {
    pop: 1,
    st: 'rgba(255,255,255,.9)',
    sh: 'rgba(15,118,110,.25)',
  });
  drawText(ctx, ['নিজের সিদ্ধান্তেই', 'তওবা করুন'], 540, 1330, G, {
    size: 90,
    w: 800,
    c: a1,
    lh: 124,
    p: q,
    pop: 1,
    blur: 20,
  });
  drawLine(ctx, 250, 1450, 830, 1450, te, 10, eo(p(0.8, 0.92)));
}

// ---------- Lucid Dream & Visual Motif Procedural Helpers ----------
function drawCaptionWindow(
  ctx: CanvasRenderingContext2D,
  chunks: string[] | undefined,
  fallbackText: string,
  f: number,
  accent: string,
  mode: BgMode,
  position?: 'top' | 'center' | 'bottom',
  fontSize?: number
) {
  const usable = chunks && chunks.length > 0 ? chunks : [fallbackText];
  const ci = Math.min(usable.length - 1, Math.floor(clamp(f, 0, 0.999) * usable.length));
  const capText = usable[ci];
  const sz = fontSize || 40;
  const lines = wrapTextLines(ctx, capText, STAGE_W - 220, `700 ${sz}px ${FONT_STACK}`);
  const lh = sz * 1.4;
  const boxH = Math.max(128, lines.length * lh + 48);
  const boxY = position === 'top' ? 320 : position === 'center' ? 960 : 1520;

  drawRect(
    ctx,
    540,
    boxY,
    STAGE_W - 156,
    boxH,
    30,
    mode === 'green' ? 'rgba(9, 12, 24, 0.94)' : 'rgba(9, 12, 24, 0.88)',
    1,
    {
      st: accent,
      lw: 2.5,
      sh: 'rgba(0,0,0,0.45)',
      sb: 28,
      so: 10,
    }
  );
  drawText(ctx, lines, 540, boxY, { ink: '#fff', a1: accent, card: '' }, {
    size: sz,
    w: 700,
    c: '#ffffff',
    lh,
    p: 1,
  });
}

function drawLucidHeaderAndBars(
  ctx: CanvasRenderingContext2D,
  sceneIdx: number,
  totalScenes: number,
  f: number,
  titleEn: string,
  titleBn: string,
  primary: string,
  textColor: string,
  mode: BgMode,
  customTitle?: string
) {
  const barW = STAGE_W - 192;
  const gap = 10;
  const segW = (barW - gap * Math.max(0, totalScenes - 1)) / Math.max(1, totalScenes);
  for (let i = 0; i < totalScenes; i++) {
    const sx = 96 + i * (segW + gap);
    ctx.save();
    ctx.fillStyle = mode === 'green' ? 'rgba(0,0,0,0.38)' : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(sx, 102, segW, 8, 4);
    ctx.fill();
    const fill = i < sceneIdx ? 1 : i === sceneIdx ? f : 0;
    if (fill > 0) {
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(sx, 102, segW * fill, 8, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  const G: ThemeColors = { ink: textColor, a1: primary, card: '' };
  drawText(
    ctx,
    `SCENE ${String(sceneIdx + 1).padStart(2, '0')} / ${String(totalScenes).padStart(2, '0')} · ${titleEn.toUpperCase()}`,
    540,
    180,
    G,
    { size: 24, w: 700, c: primary, p: pr(f, 0, 0.14) }
  );
  const cleanTitle = (customTitle || titleBn).replace(/…$/, '');
  const titleSize = cleanTitle.length > 18 ? 54 : 70;
  const titleLines = wrapTextLines(ctx, cleanTitle, STAGE_W - 150, `800 ${titleSize}px ${FONT_STACK}`).slice(0, 2);
  drawText(ctx, titleLines, 540, titleLines.length > 1 ? 264 : 254, G, {
    size: titleSize,
    w: 800,
    lh: titleSize + 14,
    c: textColor,
    p: pr(f, 0.02, 0.18),
    pop: 1,
  });
}

function drawMotifGraphic(
  ctx: CanvasRenderingContext2D,
  motif: string,
  f: number,
  t: number,
  primary: string,
  secondary: string,
  accent: string,
  textColor: string
) {
  const G: ThemeColors = { ink: textColor, a1: primary, card: 'rgba(15,23,42,0.75)' };

  if (motif === 'crown') {
    const hoverY = Math.sin(t * 2.2) * 18;
    const cy = 760 + hoverY;
    ctx.save();
    ctx.translate(540, cy);
    ctx.rotate(t * 0.35);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.fillStyle = i % 2 === 0 ? `${primary}24` : `${secondary}24`;
      ctx.fillRect(-10, -290, 20, 120);
    }
    ctx.restore();

    drawBlob(ctx, 540, cy, 290, secondary, 0.48);
    const pedP = pr(f, 0.05, 0.25);
    if (pedP > 0) {
      ctx.save();
      ctx.globalAlpha = pedP;
      ctx.fillStyle = 'rgba(123, 44, 191, 0.32)';
      ctx.strokeStyle = primary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(540, cy + 118, 210 * pedP, 30 * pedP, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(540, cy + 118, 130 * pedP, 16 * pedP, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const cp = pr(f, 0.08, 0.32);
    if (cp > 0) {
      ctx.save();
      const s = 0.65 + 0.35 * ob(cp);
      ctx.translate(540, cy - 35);
      ctx.scale(s, s);
      ctx.fillStyle = primary;
      ctx.shadowColor = primary;
      ctx.shadowBlur = 32;
      ctx.beginPath();
      ctx.moveTo(-110, 65);
      ctx.lineTo(-125, -45);
      ctx.lineTo(-55, 10);
      ctx.lineTo(0, -85);
      ctx.lineTo(55, 10);
      ctx.lineTo(125, -45);
      ctx.lineTo(110, 65);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accent;
      [
        [-125, -52],
        [0, -92],
        [125, -52],
      ].forEach(([gx, gy]) => {
        ctx.beginPath();
        ctx.arc(gx, gy, 13, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    drawRect(ctx, 275, cy - 150, 150, 150, 75, 'rgba(15,23,42,0.85)', pr(f, 0.2, 0.4), {
      st: accent,
      lw: 3,
      pop: 1,
    });
    ctx.save();
    ctx.translate(275, cy - 150);
    ctx.strokeStyle = primary;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -28);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 2) * 24, Math.sin(t * 2) * 24);
    ctx.stroke();
    ctx.restore();

    drawRect(ctx, 795, cy - 135, 180, 68, 34, accent, pr(f, 0.3, 0.52), { pop: 1 });
    drawText(ctx, 'CONTROL ON', 795, cy - 134, G, { size: 24, w: 800, c: '#fff' });
    return;
  }

  if (motif === 'brain') {
    const cy = 690;
    drawBlob(ctx, 540, cy, 260, primary, 0.35);
    const bp = pr(f, 0.04, 0.25);
    ctx.save();
    ctx.globalAlpha *= clamp(bp * 1.5, 0, 1);
    ctx.translate(540, cy - 40);
    ctx.strokeStyle = primary;
    ctx.lineWidth = 6;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.beginPath();
    ctx.arc(-54, 0, 86, Math.PI * 0.45, Math.PI * 1.68);
    ctx.arc(54, 0, 86, Math.PI * 1.32, Math.PI * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const sparkX = Math.sin(t * 3.4) * 78;
    const sparkY = Math.cos(t * 2.6) * 42;
    ctx.fillStyle = accent;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(sparkX, sparkY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-sparkX * 0.8, -sparkY * 0.7, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    [
      ['Non-REM', 'ধাপ ১: শরীর রিকভারি', 360, primary, 0.25],
      ['REM Sleep', 'ধাপ ২: জীবন্ত স্বপ্ন', 720, secondary, 0.45],
    ].forEach(([tag, desc, x, col, startF]) => {
      const p = pr(f, startF as number, (startF as number) + 0.18);
      drawRect(ctx, x as number, 955, 320, 148, 30, 'rgba(15,23,42,0.85)', p, {
        st: col as string,
        lw: 3,
        pop: 1,
      });
      drawText(ctx, tag as string, x as number, 926, G, {
        size: 34,
        w: 800,
        c: col as string,
        p,
      });
      drawText(ctx, desc as string, x as number, 982, G, {
        size: 26,
        w: 600,
        c: textColor,
        p,
      });
    });

    drawRect(ctx, 540, 1110, 740, 26, 13, 'rgba(255,255,255,0.12)', pr(f, 0.4, 0.6));
    drawRect(ctx, 365, 1110, 380, 26, 13, primary, pr(f, 0.45, 0.68));
    drawRect(ctx, 730, 1110, 340, 26, 13, secondary, pr(f, 0.55, 0.78));
    return;
  }

  if (motif === 'ecg') {
    const cy = 730;
    const breathe = 1 + Math.sin(t * 1.4) * 0.08;
    [220, 165, 110].forEach((rad, i) => {
      ctx.save();
      ctx.strokeStyle = i === 0 ? `${primary}55` : i === 1 ? `${secondary}88` : accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(540, cy, rad * breathe, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    ctx.save();
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = secondary;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    const startX = 160;
    const endX = 920;
    const sweep = (t * 0.42) % 1;
    for (let x = startX; x <= endX; x += 10) {
      const norm = (x - startX) / (endX - startX);
      const pulseCenter = sweep;
      const d = Math.abs(norm - pulseCenter);
      let dy = Math.sin(norm * 14 + t * 2) * 8;
      if (d < 0.04) dy = -85 * (1 - d / 0.04);
      else if (d < 0.075) dy = 48 * (1 - (d - 0.04) / 0.035);
      if (x === startX) ctx.moveTo(x, cy + dy);
      else ctx.lineTo(x, cy + dy);
    }
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 5; i++) {
      const sx = 240 + i * 150;
      const sy = cy - 230 + Math.sin(t * 1.8 + i) * 26;
      drawRect(ctx, sx, sy, 18, 18, 4, accent, pr(f, 0.1 + i * 0.08, 0.35 + i * 0.08), {
        pop: 1,
      });
    }
    drawRect(ctx, 540, 1040, 620, 96, 48, 'rgba(37, 99, 235, 0.24)', pr(f, 0.2, 0.42), {
      st: secondary,
      lw: 3,
      pop: 1,
    });
    drawText(ctx, 'DEEP BODY RECOVERY · শান্ত ধাপ', 540, 1042, G, {
      size: 32,
      w: 700,
      c: '#fff',
    });
    return;
  }

  if (motif === 'eye') {
    const cy = 670;
    drawBlob(ctx, 540, cy, 280, secondary, 0.35);
    ctx.save();
    ctx.translate(540, cy);
    ctx.fillStyle = '#0B0E1A';
    ctx.strokeStyle = primary;
    ctx.lineWidth = 8;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(-210, 0);
    ctx.quadraticCurveTo(0, -145, 210, 0);
    ctx.quadraticCurveTo(0, 145, -210, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const saccadeStep = Math.floor(t * 7.5);
    const dartX = Math.sin(saccadeStep * 2.7) * 62;
    const dartY = Math.cos(saccadeStep * 1.9) * 18;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(dartX, dartY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(dartX, dartY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(dartX - 16, dartY - 16, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    [
      ['STORY FRAME 01', 'জীবন্ত স্বপ্ন', 270, 0.2],
      ['STORY FRAME 02', 'কালার ও মোশন', 540, 0.38],
      ['STORY FRAME 03', 'ব্রেইন সিনেমা', 810, 0.56],
    ].forEach(([tag, sub, x, sf]) => {
      const p = pr(f, sf as number, (sf as number) + 0.16);
      drawRect(ctx, x as number, 975, 240, 160, 26, 'rgba(20, 9, 38, 0.9)', p, {
        st: accent,
        lw: 3,
        dy: 40,
        pop: 1,
      });
      drawText(ctx, tag as string, x as number, 945, G, { size: 22, w: 700, c: accent, p });
      drawText(ctx, sub as string, x as number, 1002, G, { size: 28, w: 700, c: '#fff', p });
    });
    return;
  }

  if (motif === 'logic-gauge') {
    const cy = 650;
    ctx.save();
    ctx.translate(540, cy + 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 190, Math.PI, Math.PI * 2);
    ctx.stroke();

    const gaugeFill = eo(pr(f, 0.08, 0.45));
    ctx.strokeStyle = primary;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(0, 0, 190, Math.PI, Math.PI + Math.PI * gaugeFill);
    ctx.stroke();
    ctx.restore();

    drawText(ctx, 'LOGIC & SELF-AWARENESS', 540, cy - 35, G, {
      size: 26,
      w: 700,
      c: secondary,
      p: pr(f, 0.05, 0.25),
    });
    drawRect(ctx, 540, cy + 35, 260, 74, 37, primary, pr(f, 0.18, 0.36), { pop: 1 });
    drawText(ctx, 'ACTIVE · ON', 540, cy + 37, G, { size: 34, w: 800, c: '#090D16' });

    [
      ['Sleep Pattern', 'ঘুমের প্যাটার্ন', 240, primary, 0.36],
      ['Stress', 'মানসিক চাপ', 540, secondary, 0.5],
      ['Habit', 'দৈনন্দিন অভ্যাস', 840, accent, 0.64],
    ].forEach(([en, bn, x, col, sf]) => {
      const p = pr(f, sf as number, (sf as number) + 0.16);
      drawRect(ctx, x as number, 970, 268, 154, 30, 'rgba(15, 23, 42, 0.88)', p, {
        st: col as string,
        lw: 3,
        pop: 1,
      });
      drawText(ctx, en as string, x as number, 940, G, {
        size: 25,
        w: 800,
        c: col as string,
        p,
      });
      drawText(ctx, bn as string, x as number, 995, G, {
        size: 28,
        w: 700,
        c: '#fff',
        p,
      });
    });
    return;
  }

  if (motif === 'balance') {
    const cy = 740;
    const sway = Math.sin(t * 2) * 18;
    drawBlob(ctx, 315, cy + sway, 190, primary, 0.32);
    drawRect(ctx, 315, cy + sway, 320, 320, 160, 'rgba(6, 182, 212, 0.15)', pr(f, 0.08, 0.28), {
      st: primary,
      lw: 4,
      pop: 1,
    });
    drawText(ctx, ['স্বপ্ন', 'নিয়ন্ত্রণ'], 315, cy + sway - 10, G, {
      size: 46,
      w: 800,
      c: primary,
      lh: 56,
    });

    drawBlob(ctx, 765, cy - sway, 190, secondary, 0.32);
    drawRect(ctx, 765, cy - sway, 320, 320, 160, 'rgba(250, 204, 21, 0.14)', pr(f, 0.25, 0.45), {
      st: secondary,
      lw: 4,
      pop: 1,
    });
    drawText(ctx, ['১০০%', 'Normal'], 765, cy - sway - 10, G, {
      size: 46,
      w: 800,
      c: secondary,
      lh: 56,
    });

    drawRect(ctx, 540, 1055, 680, 110, 55, accent, pr(f, 0.48, 0.68), { pop: 1 });
    drawText(ctx, 'দুইটাই স্বাভাবিক — 100% Normal', 540, 1057, G, {
      size: 38,
      w: 800,
      c: '#0B0F1E',
    });
    return;
  }

  if (motif === 'cta') {
    const cy = 740;
    const pulse = 1 + Math.sin(t * 3.5) * 0.04;
    drawBlob(ctx, 540, cy, 300, secondary, 0.38);

    drawRect(ctx, 540, cy - 85, 660, 210, 48, 'rgba(255, 46, 147, 0.16)', pr(f, 0.06, 0.28), {
      st: secondary,
      lw: 4,
      pop: 1,
      k: pulse,
    });
    drawText(ctx, 'কমেন্টে জানান!', 540, cy - 85, G, {
      size: 62,
      w: 800,
      c: primary,
      glow: primary,
      gb: 24,
      k: pulse,
    });

    const fp = pr(f, 0.32, 0.56);
    drawRect(ctx, 540, cy + 165, 520, 128, 64, primary, fp, {
      pop: 1,
      sh: primary,
      sb: 36,
    });
    drawText(ctx, 'FOLLOW FOR MORE', 540, cy + 167, G, {
      size: 40,
      w: 800,
      c: '#070812',
      p: fp,
    });

    const tapX = 760 - eo(pr(f, 0.45, 0.72)) * 90;
    const tapY = cy + 215 - eo(pr(f, 0.45, 0.72)) * 35;
    if (f > 0.42) {
      ctx.save();
      ctx.translate(tapX, tapY);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#070812';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, 48);
      ctx.lineTo(14, 36);
      ctx.lineTo(28, 58);
      ctx.lineTo(38, 52);
      ctx.lineTo(24, 32);
      ctx.lineTo(42, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  ctx.save();
  ctx.translate(540, 720);
  const pulse = 1 + Math.sin(t * 2.4) * 0.04;
  ctx.scale(pulse, pulse);
  drawBlob(ctx, 0, 0, 260, primary, 0.3);
  ctx.strokeStyle = primary;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 168, t, t + Math.PI * 1.45);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 122, -t * 1.3, -t * 1.3 + Math.PI * 1.3);
  ctx.stroke();
  ctx.restore();
}

function drawLucidScene(
  ctx: CanvasRenderingContext2D,
  scene: SceneBlock,
  totalScenes: number,
  f: number,
  t: number,
  mode: BgMode,
  mediaImages?: Map<string, HTMLImageElement>
) {
  const pal = scene.customPalette || {
    bg: '#090B1A',
    primary: '#00F5D4',
    secondary: '#7B2CBF',
    accent: '#FF2A85',
    text: '#F8FAFC',
  };
  const bgCol = scene.overrides?.colorTint || pal.bg;
  const textCol = pal.text || '#F8FAFC';

  if (mode === 'black') {
    fillBg(ctx, '#000000');
  } else if (mode === 'green') {
    fillBg(ctx, '#00FF00');
  } else {
    fillBg(ctx, bgCol);
    drawBlob(ctx, 540, 680, 680, pal.secondary, 0.34);
    drawBlob(ctx, 260, 380, 420, pal.primary, 0.18);
    drawGrid(ctx, `${pal.primary}12`, 64, t * 10);
  }

  drawSceneMediaOverlay(ctx, scene.overrides?.media, f, mediaImages);

  const titleParts = scene.title.match(/^(.+?)\s*\((.+?)\)$/);
  const titleBn = titleParts ? titleParts[1].trim() : scene.title;
  const titleEn = titleParts ? titleParts[2].trim() : 'Motion Stage';

  drawLucidHeaderAndBars(ctx, scene.index, totalScenes, f, titleEn, titleBn, pal.primary, textCol, mode, scene.overrides?.customTitle);
  drawMotifGraphic(
    ctx,
    scene.visualMotif || 'crown',
    f,
    t,
    pal.primary,
    pal.secondary,
    pal.accent,
    textCol
  );

  if (scene.overrides?.kineticCaptionsEnabled !== false) {
    drawCaptionWindow(
      ctx,
      scene.captionChunks,
      scene.overrides?.customScriptText || scene.scriptText,
      f,
      pal.accent,
      mode,
      scene.overrides?.captionPosition,
      scene.overrides?.captionFontSize
    );
  }
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, font: string): string[] {
  ctx.save();
  ctx.font = font;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let curr = '';
  for (const word of words) {
    const test = curr ? `${curr} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && curr) {
      lines.push(curr);
      curr = word;
    } else {
      curr = test;
    }
  }
  if (curr) lines.push(curr);
  ctx.restore();
  return lines.slice(0, 4);
}

function getPresetPalette(preset: VisualStylePreset, scene?: SceneBlock) {
  if (scene?.customPalette) {
    return {
      isLight: false,
      bgBase: scene.customPalette.bg || '#090B1A',
      blobA: scene.customPalette.secondary || '#7B2CBF',
      blobB: scene.customPalette.primary || '#00F5D4',
      gridColor: 'rgba(255,255,255,0.06)',
      ink: scene.customPalette.text || '#F8FAFC',
      accent: scene.customPalette.accent || scene.customPalette.primary || '#FF2A85',
      accent2: scene.customPalette.primary || '#00F5D4',
      cardBg: 'rgba(15, 23, 42, 0.86)',
      cardBorder: scene.customPalette.primary || '#00F5D4',
    };
  }
  switch (preset) {
    case 'dark-neon':
      return {
        isLight: false,
        bgBase: '#05060b',
        blobA: '#7e22ce',
        blobB: '#ec4899',
        gridColor: 'rgba(168,85,247,0.08)',
        ink: '#f8fafc',
        accent: '#ec4899',
        accent2: '#22d3ee',
        cardBg: 'rgba(18, 22, 36, 0.86)',
        cardBorder: 'rgba(236, 72, 153, 0.4)',
      };
    case 'gold-serif':
      return {
        isLight: false,
        bgBase: '#09090b',
        blobA: '#3f2e09',
        blobB: '#1e1b12',
        gridColor: 'rgba(212,175,55,0.07)',
        ink: '#f5ecd2',
        accent: '#d4af37',
        accent2: '#f59e0b',
        cardBg: 'rgba(212, 175, 55, 0.08)',
        cardBorder: 'rgba(212, 175, 55, 0.55)',
      };
    case 'editorial-minimal':
      return {
        isLight: true,
        bgBase: '#e6e8ec',
        blobA: '#ffffff',
        blobB: '#cbd5e1',
        gridColor: 'rgba(15,23,42,0.05)',
        ink: '#0f172a',
        accent: '#059669',
        accent2: '#111827',
        cardBg: 'rgba(255,255,255,0.9)',
        cardBorder: 'rgba(15,23,42,0.12)',
      };
    case 'ai-tutorial':
      return {
        isLight: false,
        bgBase: '#070b14',
        blobA: '#1d4ed8',
        blobB: '#0f766e',
        gridColor: 'rgba(56,189,248,0.07)',
        ink: '#f1f5f9',
        accent: '#38bdf8',
        accent2: '#6366f1',
        cardBg: 'rgba(15, 23, 42, 0.88)',
        cardBorder: 'rgba(56, 189, 248, 0.35)',
      };
    case 'glass-grid':
    default:
      return {
        isLight: true,
        bgBase: '#eef0fc',
        blobA: '#9db8ff',
        blobB: '#ffc7a6',
        gridColor: 'rgba(15,23,42,0.05)',
        ink: '#1e1b4b',
        accent: '#0f766e',
        accent2: '#4338ca',
        cardBg: 'rgba(255,255,255,0.84)',
        cardBorder: 'rgba(255,255,255,0.95)',
      };
  }
}

function drawDynamicBg(
  ctx: CanvasRenderingContext2D,
  preset: VisualStylePreset,
  t: number,
  scene?: SceneBlock
) {
  const pal = getPresetPalette(preset, scene);
  const baseBg = scene?.overrides?.colorTint || pal.bgBase;
  fillBg(ctx, baseBg);
  drawBlob(ctx, 260 + Math.sin(t * 0.5) * 60, 440, 560, pal.blobA, pal.isLight ? 0.65 : 0.45);
  drawBlob(ctx, 840, 1280 + Math.cos(t * 0.4) * 65, 580, pal.blobB, pal.isLight ? 0.55 : 0.38);
  drawGrid(ctx, pal.gridColor, 60, t * 10);
}

function drawDynamicSceneContent(
  ctx: CanvasRenderingContext2D,
  scene: SceneBlock,
  totalScenes: number,
  f: number,
  t: number,
  mode: BgMode,
  mediaImages?: Map<string, HTMLImageElement>
) {
  if (scene.visualMotif && scene.customPalette) {
    drawLucidScene(ctx, scene, totalScenes, f, t, mode, mediaImages);
    return;
  }

  drawSceneMediaOverlay(ctx, scene.overrides?.media, f, mediaImages);

  const pal = getPresetPalette(scene.stylePreset, scene);
  const overrideBg = mode !== 'scene';
  const ink = overrideBg && pal.isLight ? '#f4f4f4' : pal.ink;
  const cardBg = overrideBg && pal.isLight ? 'rgba(255,255,255,0.14)' : pal.cardBg;
  const G: ThemeColors = { ink, a1: pal.accent2, card: cardBg };

  const headP = pr(f, 0, 0.14);
  drawRect(ctx, 540, 230, 320, 62, 31, pal.accent, headP, { pop: 1 });
  drawText(ctx, `SCENE ${String(scene.index + 1).padStart(2, '0')}`, 540, 231, G, {
    size: 30,
    w: 700,
    c: '#ffffff',
    p: headP,
  });

  const activeScript = scene.overrides?.customScriptText || scene.scriptText;
  const beats = scene.beats.length > 0
    ? scene.beats
    : [{ id: 'b0', timeOffsetRatio: 0.05, text: activeScript, emphasisWords: [], visualType: 'headline' as const }];

  const totalBeats = beats.length;
  const startY = totalBeats === 1 ? 880 : totalBeats === 2 ? 640 : 520;
  const stepY = totalBeats <= 2 ? 360 : 275;

  beats.forEach((beat, idx) => {
    const p = pr(f, beat.timeOffsetRatio, Math.min(1, beat.timeOffsetRatio + 0.16));
    const y = startY + idx * stepY;
    const beatText = idx === 0 && scene.overrides?.customScriptText ? scene.overrides.customScriptText : beat.text;

    if (beat.visualType === 'headline' && idx === 0) {
      const lines = wrapTextLines(ctx, beatText, 880, `800 68px ${FONT_STACK}`);
      drawText(ctx, lines, 540, totalBeats === 1 ? 840 : 450, G, {
        size: lines.length > 2 ? 58 : 68,
        w: 800,
        lh: 88,
        p,
        pop: 1,
        blur: 18,
      });
      drawLine(
        ctx,
        300,
        (totalBeats === 1 ? 840 : 450) + lines.length * 48 + 30,
        780,
        (totalBeats === 1 ? 840 : 450) + lines.length * 48 + 30,
        pal.accent,
        8,
        eo(pr(f, 0.1, 0.24))
      );
      return;
    }

    if (beat.visualType === 'strike') {
      const dim = 1 - 0.65 * pr(f, beat.timeOffsetRatio + 0.2, beat.timeOffsetRatio + 0.32);
      const lines = wrapTextLines(ctx, beatText, 780, `600 50px ${FONT_STACK}`);
      drawRect(ctx, 540, y, 860, 170, 36, 'rgba(239, 68, 68, 0.12)', p, {
        pop: 1,
        st: '#ef4444',
        lw: 3,
        a: dim,
      });
      drawText(ctx, lines, 540, y, G, {
        size: 48,
        w: 700,
        c: '#f87171',
        lh: 64,
        p,
        a: dim,
      });
      const slashP = eo(pr(f, beat.timeOffsetRatio + 0.14, beat.timeOffsetRatio + 0.26));
      drawLine(ctx, 200, y, 880, y, '#ef4444', 10, slashP);
      return;
    }

    if (beat.visualType === 'climax') {
      const pulse = pr((t * 0.8) % 1, 0, 1);
      ctx.save();
      ctx.globalAlpha *= p * (1 - pulse) * 0.65;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(540 - 430 - pulse * 40, y - 95 - pulse * 20, 860 + pulse * 80, 190 + pulse * 40, 75);
      ctx.stroke();
      ctx.restore();

      drawRect(ctx, 540, y, 860, 190, 56, pal.accent, p, {
        pop: 1,
        k: 1 + 0.015 * Math.sin(t * 4) * p,
        sh: pal.accent,
      });
      const lines = wrapTextLines(ctx, beatText, 760, `800 54px ${FONT_STACK}`);
      drawText(ctx, lines, 540, y, G, {
        size: 52,
        w: 800,
        c: '#ffffff',
        lh: 68,
        p,
        pop: 1,
      });
      return;
    }

    drawRect(ctx, 540, y, 860, 180, 42, cardBg, p, {
      dy: 60,
      st: pal.cardBorder,
      sh: 'rgba(0,0,0,0.18)',
      sb: 34,
      so: 12,
    });
    drawRect(ctx, 185, y, 64, 64, 32, pal.accent, p, { dy: 60, pop: 1 });
    drawText(ctx, String(idx + 1), 185, y + 2, G, {
      size: 36,
      w: 800,
      c: '#ffffff',
      p,
      dy: 60,
    });
    const lines = wrapTextLines(ctx, beatText, 640, `600 46px ${FONT_STACK}`);
    drawText(ctx, lines, 245, y, G, {
      size: lines.length > 2 ? 40 : 46,
      w: 600,
      al: 'left',
      lh: 58,
      p,
      dy: 60,
    });
  });
}

function renderSingleScene(
  ctx: CanvasRenderingContext2D,
  scene: SceneBlock,
  totalScenes: number,
  localTime: number,
  mode: BgMode,
  mediaImages?: Map<string, HTMLImageElement>
) {
  const speedMul = scene.overrides?.motionSpeed ?? 1.0;
  const adjustedTime = localTime * speedMul;
  const dur = Math.max(0.2, scene.end - scene.start);
  const f = clamp(adjustedTime / dur, 0, 1);
  const ov = mode !== 'scene';

  ctx.save();

  if (scene.presetId && scene.presetId.startsWith('pinterest-')) {
    drawPinterestScene(
      ctx,
      scene,
      totalScenes,
      f,
      adjustedTime,
      mode,
      mediaImages,
      drawSceneMediaOverlay,
      drawLucidHeaderAndBars,
      drawCaptionWindow
    );
  } else if (scene.presetId && scene.presetId.startsWith('lucid-')) {
    drawLucidScene(ctx, scene, totalScenes, f, adjustedTime, mode, mediaImages);
  } else if (scene.presetId) {
    const isLightScene =
      scene.presetId === 'tawba-s1' ||
      scene.presetId === 'tawba-s3' ||
      scene.presetId === 'tawba-s4' ||
      scene.presetId === 'tawba-s6';

    const baseInk =
      scene.presetId === 'tawba-s1'
        ? '#1f2a30'
        : scene.presetId === 'tawba-s3' || scene.presetId === 'tawba-s6'
          ? '#1e1b4b'
          : scene.presetId === 'tawba-s4'
            ? '#1b1f23'
            : scene.presetId === 'tawba-s5'
              ? '#f5ecd2'
              : '#ffffff';

    const lite = ov && isLightScene;
    const G: ThemeColors = {
      ink: lite ? '#f4f4f4' : baseInk,
      a1: lite ? '#f4f4f4' : '#312e81',
      card: lite ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.84)',
    };

    const tintBg = scene.overrides?.colorTint;
    if (ov) {
      fillBg(ctx, mode === 'black' ? '#000000' : '#00ff00');
    } else {
      switch (scene.presetId) {
        case 'tawba-s1':
          fillBg(ctx, tintBg || '#f1f0ec');
          drawBlob(ctx, 180, 300, 600, '#a7e3da', 0.5);
          drawGrid(ctx, 'rgba(0,0,0,.05)', 60, adjustedTime * 12);
          break;
        case 'tawba-s2':
          fillBg(ctx, tintBg || '#000');
          drawBlob(ctx, 540, 800, 700, '#0b3a44', 0.8);
          drawBlob(ctx, 540, 1330, 500, '#3a2a05', 0.7);
          break;
        case 'tawba-s3':
          if (tintBg) fillBg(ctx, tintBg);
          else drawGlassBg(ctx, adjustedTime);
          break;
        case 'tawba-s4': {
          if (tintBg) {
            fillBg(ctx, tintBg);
          } else {
            const g = ctx.createRadialGradient(540, 860, 60, 540, 960, 1200);
            g.addColorStop(0, '#f2f2f2');
            g.addColorStop(1, '#8d8d8d');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, STAGE_W, STAGE_H);
          }
          break;
        }
        case 'tawba-s5':
          fillBg(ctx, tintBg || '#0a0a0a');
          drawGrid(ctx, 'rgba(212,175,55,.07)', 60, adjustedTime * 8);
          drawBlob(ctx, 540, 1000, 800, '#2a2108', 0.8);
          break;
        case 'tawba-s6':
          if (tintBg) fillBg(ctx, tintBg);
          else {
            drawGlassBg(ctx, adjustedTime);
            drawBlob(ctx, 800, 420, 420, '#8fe3d3', 0.55);
          }
          break;
      }
    }

    drawSceneMediaOverlay(ctx, scene.overrides?.media, f, mediaImages);

    switch (scene.presetId) {
      case 'tawba-s1':
        drawTawbaS1(ctx, f, G);
        break;
      case 'tawba-s2':
        drawTawbaS2(ctx, f, adjustedTime, G);
        break;
      case 'tawba-s3':
        drawTawbaS3(ctx, f, adjustedTime, G);
        break;
      case 'tawba-s4':
        drawTawbaS4(ctx, f, adjustedTime, G);
        break;
      case 'tawba-s5':
        drawTawbaS5(ctx, f, G);
        break;
      case 'tawba-s6':
        drawTawbaS6(ctx, f, G);
        break;
    }
  } else {
    if (ov) {
      fillBg(ctx, mode === 'black' ? '#000000' : '#00ff00');
    } else {
      drawDynamicBg(ctx, scene.stylePreset, adjustedTime, scene);
    }
    drawDynamicSceneContent(ctx, scene, totalScenes, f, adjustedTime, mode, mediaImages);
  }

  ctx.restore();
}

export function renderStageFrame(
  ctx: CanvasRenderingContext2D,
  scenes: SceneBlock[],
  time: number,
  mode: BgMode,
  mediaImages?: Map<string, HTMLImageElement>
): number {
  if (scenes.length === 0) {
    fillBg(ctx, '#0b0e14');
    return 0;
  }

  const totalScenes = scenes.length;
  const idx = getSceneIndexAtTime(scenes, time);
  const current = scenes[idx];
  const localTime = Math.max(0, time - current.start);

  if (idx > 0 && localTime < 0.35) {
    const prev = scenes[idx - 1];
    renderSingleScene(ctx, prev, totalScenes, Math.max(0.1, prev.end - prev.start), mode, mediaImages);
    ctx.save();
    ctx.globalAlpha *= eo(localTime / 0.35);
    renderSingleScene(ctx, current, totalScenes, localTime, mode, mediaImages);
    ctx.restore();
  } else {
    renderSingleScene(ctx, current, totalScenes, localTime, mode, mediaImages);
  }

  return idx;
}
