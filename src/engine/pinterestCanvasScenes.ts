import type { BgMode, SceneBlock, SceneMediaAttachment } from '../types/studio';
import { clamp } from '../utils/timelineMath';

const STAGE_W = 1080;
const STAGE_H = 1920;
const FONT_STACK =
  "'Hind Siliguri','Noto Sans Bengali','Outfit','Public Sans',sans-serif";

const eo = (x: number) => 1 - Math.pow(1 - x, 3);
const ob = (x: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
const pr = (f: number, a: number, b: number) => clamp((f - a) / Math.max(0.0001, b - a), 0, 1);

function fillBg(ctx: CanvasRenderingContext2D, c: string) {
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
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
    dx?: number;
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
  ctx.translate(x + (o.dx || 0) * (1 - eo(p)), y + (o.dy || 0) * (1 - eo(p)));
  const k = (o.pop ? 0.7 + 0.3 * ob(p) : 1) * (o.k || 1);
  ctx.scale(k, k);
  if (o.sh) {
    ctx.shadowColor = o.sh;
    ctx.shadowBlur = o.sb || 36;
    ctx.shadowOffsetY = o.so === undefined ? 14 : o.so;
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

function drawText(
  ctx: CanvasRenderingContext2D,
  s: string | string[],
  x: number,
  y: number,
  o: {
    p?: number;
    size?: number;
    w?: number;
    al?: CanvasTextAlign;
    dx?: number;
    dy?: number;
    pop?: boolean | number;
    k?: number;
    a?: number;
    glow?: string;
    gb?: number;
    c?: string;
    lh?: number;
  } = {}
) {
  const p = o.p === undefined ? 1 : o.p;
  if (p <= 0) return;
  const sz = o.size || 52;
  const lines = Array.isArray(s) ? s : [s];
  ctx.save();
  ctx.globalAlpha *= (o.a === undefined ? 1 : o.a) * clamp(p * 1.6, 0, 1);
  ctx.translate(x + (o.dx || 0) * (1 - eo(p)), y + (o.dy || 0) * (1 - eo(p)));
  const k = (o.pop ? 0.7 + 0.3 * ob(p) : 1) * (o.k || 1);
  ctx.scale(k, k);
  ctx.font = `${o.w || 700} ${sz}px ${FONT_STACK}`;
  ctx.textAlign = o.al || 'center';
  ctx.textBaseline = 'middle';
  if (o.glow) {
    ctx.shadowColor = o.glow;
    ctx.shadowBlur = o.gb || 24;
  }
  ctx.fillStyle = o.c || '#F8FAFC';
  const lh = o.lh || sz * 1.3;
  lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lh));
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
  a = 1
) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 + (x2 - x1) * p, y1 + (y2 - y1) * p);
  ctx.stroke();
  ctx.restore();
}

function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.02 || r <= 0.5) return;
  ctx.save();
  ctx.globalAlpha *= clamp(alpha, 0, 1);
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a1 = (i * Math.PI) / 2;
    const a2 = a1 + Math.PI / 4;
    if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
    else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    ctx.lineTo(Math.cos(a2) * (r * 0.3), Math.sin(a2) * (r * 0.3));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPinterestPinBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  primary: string,
  secondary: string,
  scalePop: number
) {
  if (scalePop <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const k = 0.6 + 0.4 * ob(scalePop);
  ctx.scale(k, k);
  ctx.globalAlpha *= clamp(scalePop * 1.5, 0, 1);

  // 3D base shadow rim
  ctx.fillStyle = '#8F0016';
  ctx.beginPath();
  ctx.arc(0, 12, radius, 0, Math.PI * 2);
  ctx.fill();

  // Main glossy circle
  const grad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  grad.addColorStop(0, secondary);
  grad.addColorStop(0.55, primary);
  grad.addColorStop(1, '#B8001C');
  ctx.shadowColor = primary;
  ctx.shadowBlur = 45;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner specular rim
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 10, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  // Crisp stylized "P" pin glyph
  ctx.fillStyle = '#FFF5F7';
  ctx.font = `900 ${Math.round(radius * 1.18)}px 'Outfit','Public Sans',sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 2, 6);

  // Small pin point tail on bottom-left of P
  ctx.beginPath();
  ctx.moveTo(-radius * 0.16, radius * 0.25);
  ctx.lineTo(-radius * 0.28, radius * 0.62);
  ctx.lineTo(-radius * 0.02, radius * 0.34);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawPinterestMotif(
  ctx: CanvasRenderingContext2D,
  presetId: string,
  f: number,
  t: number,
  primary: string,
  secondary: string,
  accent: string,
  textCol: string
) {
  // 1. Scene 1: Pinterest কী?
  if (presetId === 'pinterest-s1') {
    const cy = 780 + Math.sin(t * 2.4) * 16;

    // Subtle social masonry cards floating behind emblem
    const bgCards = [
      [210, 560, 175, 225, 0.22],
      [865, 595, 185, 250, 0.22],
      [230, 955, 190, 210, 0.18],
      [855, 965, 175, 215, 0.18],
    ] as const;
    bgCards.forEach(([bx, by, bw, bh, alpha], idx) => {
      const drift = Math.sin(t * 1.3 + idx * 1.4) * 18;
      drawRect(ctx, bx, by + drift, bw, bh, 26, 'rgba(255, 245, 247, 0.05)', pr(f, 0.03, 0.25), {
        st: idx % 2 === 0 ? `${secondary}40` : `${primary}40`,
        lw: 2,
        a: alpha * 2.5,
      });
    });

    drawBlob(ctx, 540, cy, 330, primary, 0.45);
    drawBlob(ctx, 540, cy, 220, secondary, 0.35);

    // Dashed orbital ring
    ctx.save();
    ctx.translate(540, cy);
    ctx.rotate(t * 0.35);
    ctx.strokeStyle = `${secondary}66`;
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, 235, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawPinterestPinBadge(ctx, 540, cy, 152, primary, secondary, pr(f, 0.02, 0.35));

    // Orbiting sparkle stars
    const stars = [
      [310, cy - 175, 22, 0],
      [780, cy - 155, 26, 1.2],
      [295, cy + 145, 18, 2.4],
      [790, cy + 165, 24, 3.6],
      [540, cy - 260, 20, 4.8],
    ] as const;
    stars.forEach(([sx, sy, sr, ph]) => {
      const tw = 0.55 + 0.45 * Math.sin(t * 4.5 + ph);
      const starP = pr(f, 0.12, 0.45);
      drawSparkleStar(ctx, sx, sy, sr * tw * starP, accent, starP * tw);
    });

    const badgeP = pr(f, 0.22, 0.52);
    drawRect(ctx, 540, 1085, 520, 86, 43, 'rgba(230, 0, 35, 0.18)', badgeP, {
      st: secondary,
      lw: 3,
      pop: 1,
      sh: primary,
      sb: 24,
    });
    drawText(ctx, 'VISUAL SOCIAL MEDIA', 540, 1087, {
      size: 32,
      w: 800,
      c: accent,
      p: badgeP,
    });
    return;
  }

  // 2. Scene 2: Pin + Interest
  if (presetId === 'pinterest-s2') {
    const converge = eo(pr(f, 0.38, 0.62));
    const leftX = 305 + converge * 135;
    const rightX = 775 - converge * 135;
    const topY = 605;
    const pillsAlpha = 1 - pr(f, 0.54, 0.66);

    const enterP = pr(f, 0.04, 0.28);
    if (pillsAlpha > 0.01) {
      drawRect(ctx, leftX, topY, 310, 134, 67, 'rgba(255, 42, 85, 0.2)', enterP, {
        st: primary,
        lw: 4,
        pop: 1,
        a: pillsAlpha,
        sh: primary,
        sb: 28,
      });
      drawText(ctx, '📌  Pin', leftX, topY + 2, {
        size: 46,
        w: 800,
        c: '#FFFFFF',
        p: enterP,
        a: pillsAlpha,
      });

      drawRect(ctx, rightX, topY, 310, 134, 67, 'rgba(56, 189, 248, 0.2)', enterP, {
        st: accent,
        lw: 4,
        pop: 1,
        a: pillsAlpha,
        sh: accent,
        sb: 28,
      });
      drawText(ctx, '✨  Interest', rightX, topY + 2, {
        size: 42,
        w: 800,
        c: '#FFFFFF',
        p: enterP,
        a: pillsAlpha,
      });

      const plusP = pr(f, 0.12, 0.3);
      drawRect(ctx, 540, topY, 74, 74, 37, secondary, plusP, {
        pop: 1,
        a: pillsAlpha,
      });
      drawText(ctx, '+', 540, topY + 2, {
        size: 46,
        w: 900,
        c: '#090C18',
        p: plusP,
        a: pillsAlpha,
      });
    }

    // Merge shockwave ring
    const ringP = pr(f, 0.5, 0.78);
    if (ringP > 0 && ringP < 1) {
      ctx.save();
      ctx.globalAlpha *= (1 - ringP) * 0.75;
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(540, 740, 120 + ringP * 260, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Unified Pinterest hero card
    const mergeP = pr(f, 0.5, 0.74);
    const bounce = 1 + Math.sin(t * 3) * 0.025 * mergeP;
    drawBlob(ctx, 540, 770, 320, primary, 0.35 * mergeP);
    drawRect(ctx, 540, 770, 740, 230, 58, 'rgba(255, 42, 85, 0.16)', mergeP, {
      st: primary,
      lw: 4,
      pop: 1,
      k: bounce,
      sh: primary,
      sb: 42,
    });
    drawPinterestPinBadge(ctx, 270, 770, 62, primary, '#FF6B8B', mergeP);
    drawText(ctx, 'Pinterest', 560, 745, {
      size: 76,
      w: 800,
      c: '#FFFFFF',
      glow: primary,
      p: mergeP,
      k: bounce,
    });
    drawText(ctx, 'PIN + INTEREST ♥', 560, 822, {
      size: 28,
      w: 700,
      c: secondary,
      p: mergeP,
    });

    const ctaP = pr(f, 0.68, 0.88);
    drawRect(ctx, 540, 1045, 760, 108, 54, 'rgba(251, 191, 36, 0.14)', ctaP, {
      st: secondary,
      lw: 3,
      pop: 1,
    });
    drawText(ctx, 'থাকলে ইন্টারেস্ট → ব্যবহার করো Pinterest', 540, 1047, {
      size: 35,
      w: 700,
      c: secondary,
      p: ctaP,
    });
    return;
  }

  // 3. Scene 3: ভিজ্যুয়াল আইডিয়া ও Board
  if (presetId === 'pinterest-s3') {
    // Top dimmed / crossed-out drama & news strip
    const noiseDim = 1 - 0.55 * pr(f, 0.16, 0.32);
    const noiseP = pr(f, 0.02, 0.16);
    [
      [330, 'ব্যক্তিগত ঝামেলা'],
      [750, 'অযথা খবরের ভিড়'],
    ].forEach(([nx, nlabel]) => {
      drawRect(ctx, nx as number, 430, 380, 92, 26, 'rgba(230, 0, 35, 0.10)', noiseP, {
        st: 'rgba(230, 0, 35, 0.45)',
        lw: 2,
        a: noiseDim,
      });
      drawText(ctx, nlabel as string, nx as number, 432, {
        size: 30,
        w: 600,
        c: '#FCA5A5',
        p: noiseP,
        a: noiseDim,
      });
      drawLine(
        ctx,
        (nx as number) - 160,
        430,
        (nx as number) + 160,
        430,
        secondary,
        6,
        eo(pr(f, 0.14, 0.28)),
        0.9
      );
    });

    // Main Collage Board container
    const boardP = pr(f, 0.16, 0.36);
    drawRect(ctx, 540, 885, 860, 620, 44, 'rgba(15, 23, 42, 0.88)', boardP, {
      st: primary,
      lw: 3,
      dy: 50,
      sh: 'rgba(16, 185, 129, 0.25)',
      sb: 36,
    });

    // Board top bar
    drawText(ctx, '📌  My Visual Idea Board', 355, 640, {
      size: 34,
      w: 800,
      c: textCol,
      p: boardP,
    });
    drawRect(ctx, 795, 640, 210, 52, 26, 'rgba(16, 185, 129, 0.2)', boardP, {
      st: primary,
      lw: 2,
    });
    drawText(ctx, 'BOARD SAVED', 795, 641, {
      size: 22,
      w: 800,
      c: primary,
      p: boardP,
    });

    // 4 staggered collage mini cards inside board
    const cards = [
      [350, 815, 'ছবি ও ফটোগ্রাফি', 'PHOTO FRAME', primary, 0.24],
      [730, 815, 'ডিজাইন ও কালার', 'PALETTE SWATCH', accent, 0.36],
      [350, 1045, 'এডিট রেফারেন্স', 'TIMELINE REF', '#38BDF8', 0.48],
      [730, 1045, 'নতুন আইডিয়া', 'CREATIVE SPARK', '#FBBF24', 0.6],
    ] as const;
    cards.forEach(([cx, cy, title, tag, col, sf], idx) => {
      const cp = pr(f, sf, sf + 0.14);
      drawRect(ctx, cx, cy, 340, 195, 28, 'rgba(255,255,255,0.05)', cp, {
        st: col,
        lw: 2.5,
        pop: 1,
      });
      drawText(ctx, tag, cx, cy - 48, { size: 20, w: 800, c: col, p: cp });
      drawText(ctx, title, cx, cy - 4, { size: 32, w: 700, c: '#FFFFFF', p: cp });

      // Mini illustrative bar/swatches inside each card
      if (idx === 1 && cp > 0.1) {
        ['#E60023', '#10B981', '#A78BFA', '#FBBF24', '#38BDF8'].forEach((sw, si) => {
          drawRect(ctx, cx - 80 + si * 40, cy + 48, 28, 28, 14, sw, cp);
        });
      } else if (idx === 2 && cp > 0.1) {
        drawRect(ctx, cx - 60, cy + 48, 110, 16, 8, '#38BDF8', cp);
        drawRect(ctx, cx + 55, cy + 48, 90, 16, 8, primary, cp);
      } else if (cp > 0.1) {
        drawRect(ctx, cx, cy + 48, 210, 14, 7, `${col}55`, cp);
      }
    });

    // Pin-drop badge dropping into Board
    const pinDropP = pr(f, 0.68, 0.88);
    if (pinDropP > 0) {
      drawRect(ctx, 540, 1255, 580, 94, 47, secondary, pinDropP, {
        dy: -160,
        pop: 1,
        sh: secondary,
        sb: 30,
      });
      drawText(ctx, '📌  Pin → গুছিয়ে রাখুন Board-এ', 540, 1257, {
        size: 34,
        w: 800,
        c: '#FFFFFF',
        dy: -160,
        p: pinDropP,
      });
    }
    return;
  }

  // 4. Scene 4: কেন ও কীভাবে ব্যবহার করবেন?
  if (presetId === 'pinterest-s4') {
    const tiles = [
      [325, 550, '🎬', 'ভিডিও এডিট', primary, 0.05],
      [755, 550, '🎨', 'গ্রাফিক্স ডিজাইন', secondary, 0.16],
      [325, 785, '🛋️', 'রুম সাজানো', accent, 0.27],
      [755, 785, '🚀', 'যেকোনো প্রজেক্ট', '#10B981', 0.38],
    ] as const;

    tiles.forEach(([tx, ty, icon, label, col, sf]) => {
      const tp = pr(f, sf, sf + 0.14);
      drawRect(ctx, tx, ty, 395, 198, 36, 'rgba(15, 23, 42, 0.88)', tp, {
        st: col,
        lw: 3.5,
        pop: 1,
        sh: col,
        sb: 24,
      });
      drawText(ctx, icon, tx, ty - 34, { size: 54, p: tp, pop: 1 });
      drawText(ctx, label, tx, ty + 42, { size: 36, w: 700, c: '#FFFFFF', p: tp });
    });

    // Search -> Save Pin -> Ready Idea workflow bar
    const flowP = pr(f, 0.45, 0.6);
    drawRect(ctx, 540, 1085, 880, 235, 42, 'rgba(8, 13, 28, 0.92)', flowP, {
      st: secondary,
      lw: 3,
      dy: 40,
    });
    drawText(ctx, 'সহজ ৩ ধাপ · HOW TO USE', 540, 1005, {
      size: 24,
      w: 800,
      c: secondary,
      p: flowP,
    });

    const steps = [
      [245, '🔍', 'সার্চ করুন', primary, 0.48],
      [540, '📌', 'পিন সেভ', accent, 0.62],
      [835, '💡', 'রেডি আইডিয়া', '#10B981', 0.76],
    ] as const;
    steps.forEach(([sx, ico, lbl, col, sf], idx) => {
      const sp = pr(f, sf, sf + 0.14);
      drawRect(ctx, sx, 1110, 235, 130, 28, 'rgba(255,255,255,0.06)', sp, {
        st: col,
        lw: 3,
        pop: 1,
      });
      drawText(ctx, ico, sx, 1085, { size: 38, p: sp });
      drawText(ctx, lbl, sx, 1142, { size: 28, w: 700, c: '#FFFFFF', p: sp });

      if (idx < 2) {
        const arrP = pr(f, sf + 0.08, sf + 0.16);
        drawText(ctx, '→', sx + 148, 1110, {
          size: 40,
          w: 800,
          c: primary,
          p: arrP,
        });
      }
    });
    return;
  }

  // 5. Scene 5: শান্ত সোশ্যাল স্পেস
  if (presetId === 'pinterest-s5') {
    // Dimmed noisy comment-war bubbles fading away in background
    const noiseAlpha = Math.max(0.14, 0.42 - 0.28 * pr(f, 0.1, 0.65));
    const bubbles = [
      [215, 445, '😡 কমেন্ট যুদ্ধ'],
      [865, 470, '📢 অযথা তর্ক'],
      [215, 1270, '⚡ স্ট্যাটাসের চাপ'],
      [865, 1255, '💢 ট্রল ও ঝামেলা'],
    ] as const;
    bubbles.forEach(([bx, by, txt], idx) => {
      const drift = (idx % 2 === 0 ? -1 : 1) * pr(f, 0.1, 0.8) * 30;
      drawRect(ctx, bx + drift, by, 285, 80, 40, 'rgba(244, 63, 94, 0.1)', pr(f, 0.02, 0.2), {
        st: 'rgba(244, 63, 94, 0.35)',
        lw: 2,
        a: noiseAlpha,
      });
      drawText(ctx, txt, bx + drift, by + 2, {
        size: 26,
        w: 600,
        c: '#FDA4AF',
        a: noiseAlpha,
      });
    });

    // Concentric Zen Wave Aura breathing calmly
    const cy = 815;
    const breathe = 1 + Math.sin(t * 1.6) * 0.06;
    drawBlob(ctx, 540, cy, 360, primary, 0.25);
    [310, 245, 180].forEach((rad, i) => {
      ctx.save();
      ctx.strokeStyle = i === 0 ? `${secondary}44` : i === 1 ? `${primary}77` : `${accent}99`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(540, cy, rad * breathe, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Clean Gallery Frame
    const frameP = pr(f, 0.08, 0.34);
    drawRect(ctx, 540, cy, 590, 385, 44, 'rgba(7, 17, 31, 0.92)', frameP, {
      st: primary,
      lw: 4,
      pop: 1,
      sh: primary,
      sb: 38,
    });
    // Serene minimalist sunset horizon inside gallery frame
    if (frameP > 0.2) {
      ctx.save();
      ctx.globalAlpha *= clamp(frameP * 1.5, 0, 1);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(540, cy - 55, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(45, 212, 191, 0.22)';
      ctx.beginPath();
      ctx.roundRect(310, cy - 10, 460, 86, 20);
      ctx.fill();
      ctx.restore();
    }
    drawText(ctx, 'শান্ত পরিবেশ · Zero Drama', 540, cy + 115, {
      size: 36,
      w: 800,
      c: primary,
      p: frameP,
    });

    const pillP = pr(f, 0.35, 0.6);
    drawRect(ctx, 540, 1145, 620, 88, 44, 'rgba(99, 102, 241, 0.22)', pillP, {
      st: secondary,
      lw: 3,
      pop: 1,
    });
    drawText(ctx, '✨ শুধুই ভিজ্যুয়াল ও সৃজনশীলতা', 540, 1147, {
      size: 34,
      w: 700,
      c: accent,
      p: pillP,
    });
    return;
  }

  // 6. Scene 6: ভালো দিক বনাম সীমাবদ্ধতা
  if (presetId === 'pinterest-s6') {
    const leftP = pr(f, 0.04, 0.24);
    const rightP = pr(f, 0.32, 0.52);

    // Left Column: ভালো দিক
    drawRect(ctx, 305, 815, 420, 690, 38, 'rgba(34, 197, 94, 0.09)', leftP, {
      dx: -90,
      st: primary,
      lw: 3.5,
      sh: primary,
      sb: 28,
    });
    drawRect(ctx, 305, 535, 330, 74, 37, primary, leftP, { dx: -90, pop: 1 });
    drawText(ctx, '✓  ভালো দিক', 305, 537, { size: 36, w: 800, c: '#090D16', dx: -90, p: leftP });

    const pros = [
      ['দারুণ রেফারেন্স', 0.12],
      ['গোছানো বোর্ড', 0.22],
      ['শান্ত পরিবেশ', 0.32],
    ] as const;
    pros.forEach(([txt, sf], idx) => {
      const py = 685 + idx * 140;
      const ip = pr(f, sf, sf + 0.12);
      drawRect(ctx, 305, py, 360, 102, 24, 'rgba(15, 23, 42, 0.88)', ip, {
        st: primary,
        lw: 2.5,
        pop: 1,
      });
      drawText(ctx, `✓  ${txt}`, 305, py + 2, { size: 31, w: 700, c: '#DCFCE7', p: ip });
    });

    // Right Column: সীমাবদ্ধতা
    drawRect(ctx, 775, 815, 420, 690, 38, 'rgba(245, 158, 11, 0.09)', rightP, {
      dx: 90,
      st: secondary,
      lw: 3.5,
      sh: secondary,
      sb: 28,
    });
    drawRect(ctx, 775, 535, 330, 74, 37, secondary, rightP, { dx: 90, pop: 1 });
    drawText(ctx, '!  সীমাবদ্ধতা', 775, 537, { size: 36, w: 800, c: '#090D16', dx: 90, p: rightP });

    const cons = [
      ['একই পিন বারবার', 0.42, secondary],
      ['পুরোনো/ভাঙা লিংক', 0.54, secondary],
      ['স্ক্রলিংয়ে সময় নষ্ট', 0.66, accent],
      ['কপিরাইট ও নিয়ম', 0.78, accent],
    ] as const;
    cons.forEach(([txt, sf, col], idx) => {
      const py = 655 + idx * 116;
      const ip = pr(f, sf, sf + 0.12);
      const pulse = ip >= 1 ? 1 + 0.02 * Math.sin(t * 4 + idx) : 1;
      drawRect(ctx, 775, py, 365, 90, 22, 'rgba(15, 23, 42, 0.9)', ip, {
        st: col,
        lw: 2.5,
        pop: 1,
        k: pulse,
      });
      drawText(ctx, `!  ${txt}`, 775, py + 2, { size: 28, w: 700, c: '#FEF3C7', p: ip });
    });
    return;
  }

  // 7. Scene 7: শেষ কথা ও আইডিয়া
  const cy = 720;
  const pulse = 1 + Math.sin(t * 3.4) * 0.045;
  drawBlob(ctx, 540, cy, 350, primary, 0.36);
  drawBlob(ctx, 540, cy, 240, secondary, 0.32);

  // Rotating rays
  ctx.save();
  ctx.translate(540, cy);
  ctx.rotate(t * 0.4);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.fillStyle = i % 2 === 0 ? `${primary}28` : `${accent}22`;
    ctx.fillRect(-10, -300, 20, 110);
  }
  ctx.restore();

  // Glowing lightbulb + Pinterest icon center
  const heroP = pr(f, 0.04, 0.3);
  if (heroP > 0) {
    ctx.save();
    ctx.translate(540, cy);
    const k = (0.6 + 0.4 * ob(heroP)) * pulse;
    ctx.scale(k, k);
    ctx.globalAlpha *= clamp(heroP * 1.5, 0, 1);

    // Bulb glow circle
    ctx.fillStyle = primary;
    ctx.shadowColor = primary;
    ctx.shadowBlur = 48;
    ctx.beginPath();
    ctx.arc(0, -25, 115, 0, Math.PI * 2);
    ctx.fill();

    // Bulb neck base
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(-48, 88, 96, 42, 16);
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(-34, 134, 68, 22, 11);
    ctx.fill();

    // Pin badge nested in lightbulb
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.arc(0, -25, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 84px 'Outfit','Public Sans',sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', 2, -21);
    ctx.restore();
  }

  // Upward sparkle stars
  [
    [335, 560, 24, 0],
    [745, 575, 26, 1.5],
    [290, 760, 18, 3.0],
    [790, 755, 20, 4.2],
  ].forEach(([sx, sy, sr, ph]) => {
    const tw = 0.6 + 0.4 * Math.sin(t * 5 + ph);
    drawSparkleStar(ctx, sx, sy, sr * tw, accent, heroP * tw);
  });

  const ctaP = pr(f, 0.25, 0.55);
  drawRect(ctx, 540, 1045, 840, 175, 52, 'rgba(255, 30, 66, 0.18)', ctaP, {
    st: accent,
    lw: 4,
    pop: 1,
    k: pulse,
    sh: secondary,
    sb: 40,
  });
  drawText(ctx, 'নিজের আগ্রহ গুছিয়ে রাখুন Pinterest-এ', 540, 1012, {
    size: 42,
    w: 800,
    c: '#FFFFFF',
    p: ctaP,
  });
  drawText(ctx, '💡 আপনার পরের আইডিয়াটা এখানেই আছে!', 540, 1082, {
    size: 36,
    w: 800,
    c: primary,
    glow: primary,
    p: ctaP,
  });
}

export function drawPinterestScene(
  ctx: CanvasRenderingContext2D,
  scene: SceneBlock,
  totalScenes: number,
  f: number,
  t: number,
  mode: BgMode,
  mediaImages: Map<string, HTMLImageElement> | undefined,
  drawMediaOverlayFn: (
    ctx: CanvasRenderingContext2D,
    media: SceneMediaAttachment | undefined,
    f: number,
    mediaImages?: Map<string, HTMLImageElement>
  ) => void,
  drawHeaderFn: (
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
  ) => void,
  drawCaptionFn: (
    ctx: CanvasRenderingContext2D,
    chunks: string[] | undefined,
    fallbackText: string,
    f: number,
    accent: string,
    mode: BgMode,
    position?: 'top' | 'center' | 'bottom',
    fontSize?: number
  ) => void
) {
  const pal = scene.customPalette || {
    bg: '#0B0D17',
    primary: '#E60023',
    secondary: '#FF4D6D',
    accent: '#FFF5F7',
    text: '#FFF5F7',
  };
  const bgCol = scene.overrides?.colorTint || pal.bg;
  const textCol = pal.text || '#F8FAFC';

  if (mode === 'black') {
    fillBg(ctx, '#000000');
  } else if (mode === 'green') {
    fillBg(ctx, '#00FF00');
  } else {
    fillBg(ctx, bgCol);
    drawBlob(ctx, 540, 680, 680, pal.secondary, 0.28);
    drawBlob(ctx, 250, 420, 420, pal.primary, 0.2);
    drawGrid(ctx, `${pal.primary}12`, 64, t * 10);
  }

  drawMediaOverlayFn(ctx, scene.overrides?.media, f, mediaImages);

  const titleParts = scene.title.match(/^(.+?)\s*\((.+?)\)$/);
  const titleBn = titleParts ? titleParts[1].trim() : scene.title;
  const titleEn = titleParts ? titleParts[2].trim() : 'Visual Idea Studio';

  drawHeaderFn(
    ctx,
    scene.index,
    totalScenes,
    f,
    titleEn,
    titleBn,
    pal.primary,
    textCol,
    mode,
    scene.overrides?.customTitle
  );

  drawPinterestMotif(
    ctx,
    scene.presetId || 'pinterest-s1',
    f,
    t,
    pal.primary,
    pal.secondary,
    pal.accent,
    textCol
  );

  if (scene.overrides?.kineticCaptionsEnabled !== false) {
    drawCaptionFn(
      ctx,
      scene.captionChunks,
      scene.overrides?.customScriptText || scene.scriptText,
      f,
      pal.secondary || pal.accent,
      mode,
      scene.overrides?.captionPosition,
      scene.overrides?.captionFontSize
    );
  }
}
