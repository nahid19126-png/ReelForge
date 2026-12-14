import type { SceneBlock, SfxCue } from '../types/studio';

export function clamp(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function formatTime(seconds: number, withDecimals = false): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (withDecimals) {
    const whole = Math.floor(secs);
    const tenths = Math.floor((secs - whole) * 10);
    return `${mins}:${String(whole).padStart(2, '0')}.${tenths}`;
  }
  return `${mins}:${String(Math.floor(secs)).padStart(2, '0')}`;
}

export function formatTimePrecise(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = (safe % 60).toFixed(2).padStart(5, '0');
  return `${mins}:${secs}`;
}

export function parseTimestampToSeconds(raw: string): number | null {
  const cleaned = raw.trim().replace(/^\[|\]$/g, '').replace(/^\(|\)$/g, '');
  if (!cleaned) return null;

  // Handle "12.5s" or "12s"
  const secOnly = cleaned.match(/^(\d+(?:\.\d+)?)s$/i);
  if (secOnly) {
    return parseFloat(secOnly[1]);
  }

  // Handle HH:MM:SS(.ms) or MM:SS(.ms)
  const parts = cleaned.split(':');
  if (parts.length === 2) {
    const m = parseFloat(parts[0]);
    const s = parseFloat(parts[1]);
    if (Number.isFinite(m) && Number.isFinite(s) && m >= 0 && s >= 0) {
      return m * 60 + s;
    }
  } else if (parts.length === 3) {
    const h = parseFloat(parts[0]);
    const m = parseFloat(parts[1]);
    const s = parseFloat(parts[2]);
    if (Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s)) {
      return h * 3600 + m * 60 + s;
    }
  }

  return null;
}

export function getSceneIndexAtTime(scenes: SceneBlock[], time: number): number {
  if (scenes.length === 0) return 0;
  let active = 0;
  for (let i = 0; i < scenes.length; i++) {
    if (time >= scenes[i].start - 0.0001) {
      active = i;
    }
  }
  return active;
}

export function shiftCueTimestamp(
  cues: SfxCue[],
  cueId: string,
  targetTime: number,
  totalDuration: number,
  scenes: SceneBlock[]
): SfxCue[] {
  const clampedTime = Number(clamp(targetTime, 0, Math.max(0.05, totalDuration - 0.05)).toFixed(2));
  const sceneIdx = getSceneIndexAtTime(scenes, clampedTime);
  const matchedScene = scenes[sceneIdx];

  return cues
    .map((cue) =>
      cue.id === cueId
        ? {
            ...cue,
            timestamp: clampedTime,
            sceneId: matchedScene ? matchedScene.id : cue.sceneId,
          }
        : cue
    )
    .sort((a, b) => a.timestamp - b.timestamp);
}

export function updateSceneBoundary(
  scenes: SceneBlock[],
  sceneIndex: number,
  field: 'start' | 'end',
  newValue: number,
  totalDuration: number
): SceneBlock[] {
  if (scenes.length === 0 || sceneIndex < 0 || sceneIndex >= scenes.length) {
    return scenes;
  }
  const minSceneDur = 0.35;
  const next = scenes.map((s) => ({ ...s }));

  if (field === 'start') {
    if (sceneIndex === 0) return next;
    const minAllowed = next[sceneIndex - 1].start + minSceneDur;
    const maxAllowed =
      (sceneIndex < next.length - 1 ? next[sceneIndex + 1].start : totalDuration) - minSceneDur;
    const clamped = Number(clamp(newValue, minAllowed, maxAllowed).toFixed(2));
    next[sceneIndex].start = clamped;
    next[sceneIndex - 1].end = clamped;
  } else {
    if (sceneIndex === next.length - 1) return next;
    const minAllowed = next[sceneIndex].start + minSceneDur;
    const maxAllowed =
      (sceneIndex + 1 < next.length - 1 ? next[sceneIndex + 2].start : totalDuration) - minSceneDur;
    const clamped = Number(clamp(newValue, minAllowed, maxAllowed).toFixed(2));
    next[sceneIndex].end = clamped;
    next[sceneIndex + 1].start = clamped;
  }

  return next;
}

export function relinkScenesToDuration(scenes: SceneBlock[], newDuration: number): SceneBlock[] {
  if (scenes.length === 0 || !Number.isFinite(newDuration) || newDuration <= 1) {
    return scenes;
  }
  const oldTotal = scenes[scenes.length - 1].end || 1;
  const ratio = oldTotal > 0 ? newDuration / oldTotal : 1;

  // If the new voiceover duration is significantly different (>15%), scale starts proportionally
  const shouldScale = Math.abs(oldTotal - newDuration) / oldTotal > 0.15;
  const next = scenes.map((s, idx) => {
    const start = idx === 0 ? 0 : shouldScale ? Number((s.start * ratio).toFixed(2)) : s.start;
    return { ...s, start };
  });

  for (let i = 0; i < next.length; i++) {
    if (i > 0 && next[i].start <= next[i - 1].start + 0.35) {
      next[i].start = Number((next[i - 1].start + 0.35).toFixed(2));
    }
    next[i].end = i < next.length - 1 ? next[i + 1].start : Number(newDuration.toFixed(2));
  }
  return next;
}

export function slugifyFolderName(orderNumber: number, title: string): string {
  const num = String(Math.max(1, orderNumber)).padStart(2, '0');
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 32);
  return `video-${num}_${slug || 'untitled-reel'}`;
}

export function pickPreferredRecorderMimeType(
  isTypeSupported: (mime: string) => boolean
): { mimeType: string; extension: 'mp4' | 'webm' } {
  const mp4Candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a',
    'video/mp4',
  ];
  for (const mime of mp4Candidates) {
    if (isTypeSupported(mime)) {
      return { mimeType: mime, extension: 'mp4' };
    }
  }

  const webmCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const mime of webmCandidates) {
    if (isTypeSupported(mime)) {
      return { mimeType: mime, extension: 'webm' };
    }
  }

  return { mimeType: '', extension: 'webm' };
}
