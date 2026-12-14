import type {
  SceneBeat,
  SceneBlock,
  SfxCatalogItem,
  SfxCue,
  VisualStylePreset,
} from '../types/studio';
import { formatTimePrecise, parseTimestampToSeconds } from './timelineMath';

export interface ParsedScriptInput {
  title: string;
  prompt: string;
  script: string;
  durationOverride?: number;
  catalog: SfxCatalogItem[];
}

export interface ParsedScriptResult {
  stylePreset: VisualStylePreset;
  duration: number;
  scenes: SceneBlock[];
  sfxCues: SfxCue[];
  taggedScript: string;
}

export function inferStylePresetFromPrompt(prompt: string): VisualStylePreset {
  const lower = prompt.toLowerCase();
  if (/gold|luxury|rolex|status|serif|islamic|spiritual|tawba|elegant/.test(lower)) {
    return 'gold-serif';
  }
  if (/neon|action|dark|cyber|after\s*effects|glitch|intense|motivation/.test(lower)) {
    return 'dark-neon';
  }
  if (/minimal|drake|monochrome|black\s*and\s*white|clean\s*cut|editorial/.test(lower)) {
    return 'editorial-minimal';
  }
  if (/ai|claude|code|tech|tutorial|workflow|app|saas|tool/.test(lower)) {
    return 'ai-tutorial';
  }
  return 'glass-grid';
}

interface RawLineEntry {
  start: number;
  end?: number;
  text: string;
  explicitSfxHint?: string;
}

function resolveSfxKeyFromHint(hint: string, catalog: SfxCatalogItem[]): string | null {
  const clean = hint.toLowerCase().trim();
  const exact = catalog.find(
    (c) =>
      c.key.toLowerCase() === clean ||
      c.label.toLowerCase() === clean ||
      (c.aliases && c.aliases.some((a) => a.toLowerCase() === clean))
  );
  if (exact) return exact.key;
  const fuzzy = catalog.find(
    (c) =>
      c.key.toLowerCase().includes(clean) ||
      c.label.toLowerCase().includes(clean) ||
      c.category.toLowerCase() === clean ||
      (c.aliases && c.aliases.some((a) => a.toLowerCase().includes(clean)))
  );
  return fuzzy ? fuzzy.key : null;
}

function parseScriptLines(script: string, fallbackTotal: number): RawLineEntry[] {
  const lines = script
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const entries: RawLineEntry[] = [];

  for (const rawLine of lines) {
    // Extract optional explicit [SFX: ...] or (SFX: ...)
    let line = rawLine;
    let explicitSfxHint: string | undefined;
    const sfxTagMatch = line.match(/[\[(]SFX\s*:\s*([^\]\)]+)[\])]/i);
    if (sfxTagMatch) {
      explicitSfxHint = sfxTagMatch[1].trim();
      line = line.replace(sfxTagMatch[0], '').trim();
    }

    // Match range timestamp: "00:00 - 00:08 | text" or "[0:00-0:08] text"
    const rangeMatch = line.match(
      /^[\[(]?(\d{1,2}:\d{2}(?:\.\d+)?|\d+(?:\.\d+)?s)\s*[-–to]+\s*(\d{1,2}:\d{2}(?:\.\d+)?|\d+(?:\.\d+)?s)[\])]?\s*[:|\-–]?\s*(.+)$/i
    );
    if (rangeMatch) {
      const s = parseTimestampToSeconds(rangeMatch[1]);
      const e = parseTimestampToSeconds(rangeMatch[2]);
      if (s !== null && e !== null && e > s) {
        entries.push({ start: s, end: e, text: rangeMatch[3].trim(), explicitSfxHint });
        continue;
      }
    }

    // Match single timestamp: "[0:08] text" or "00:08 | text" or "(0:08) text"
    const singleMatch = line.match(
      /^[\[(]?(\d{1,2}:\d{2}(?:\.\d+)?|\d+(?:\.\d+)?s)[\])]?\s*[:|\-–]?\s*(.+)$/i
    );
    if (singleMatch) {
      const s = parseTimestampToSeconds(singleMatch[1]);
      if (s !== null) {
        entries.push({ start: s, text: singleMatch[2].trim(), explicitSfxHint });
        continue;
      }
    }

    // Append text to previous entry if no timestamp, or queue as untimestamped line
    if (entries.length > 0 && !/^\d/.test(line)) {
      entries[entries.length - 1].text += ' ' + line;
      if (explicitSfxHint && !entries[entries.length - 1].explicitSfxHint) {
        entries[entries.length - 1].explicitSfxHint = explicitSfxHint;
      }
    } else {
      entries.push({ start: -1, text: line, explicitSfxHint });
    }
  }

  if (entries.length === 0) {
    return [
      { start: 0, end: 8, text: 'Opening hook & core promise' },
      { start: 8, end: 18, text: 'Problem contrast & misconception' },
      { start: 18, end: 30, text: 'Step-by-step action framework' },
      { start: 30, end: fallbackTotal, text: 'Final call to action & summary' },
    ];
  }

  // If lines lacked timestamps, distribute evenly
  const hasAnyTimestamp = entries.some((e) => e.start >= 0);
  if (!hasAnyTimestamp) {
    const dur = Math.max(12, fallbackTotal);
    const slice = dur / entries.length;
    return entries.map((e, i) => ({
      ...e,
      start: Number((i * slice).toFixed(2)),
      end: Number(((i + 1) * slice).toFixed(2)),
    }));
  }

  // Fill any missing starts
  const normalized: RawLineEntry[] = [];
  for (let i = 0; i < entries.length; i++) {
    const curr = { ...entries[i] };
    if (curr.start < 0) {
      curr.start = i === 0 ? 0 : normalized[i - 1].start + 4;
    }
    normalized.push(curr);
  }

  normalized.sort((a, b) => a.start - b.start);
  if (normalized[0].start > 0) {
    normalized[0].start = 0;
  }

  return normalized;
}

function extractEmphasisWords(text: string): string[] {
  // Quoted words, UPPERCASE words, numbers/metrics, or impactful words
  const matches = new Set<string>();
  const quoted = text.match(/["'“”‘’]([^"'“”‘’]+)["'“”‘’]/g);
  if (quoted) {
    quoted.forEach((q) => matches.add(q.replace(/["'“”‘’]/g, '').trim()));
  }
  const metrics = text.match(/\$?\d+(?:[.,]\d+)?[%xMkK+]?/g);
  if (metrics) {
    metrics.forEach((m) => matches.add(m));
  }
  const words = text.split(/\s+/);
  for (const w of words) {
    const clean = w.replace(/[.,!?;:()\[\]]/g, '');
    if (clean.length >= 3 && clean === clean.toUpperCase() && /[A-Z]/.test(clean)) {
      matches.add(clean);
    }
  }
  return Array.from(matches).slice(0, 4);
}

function classifyBeatVisualType(
  text: string,
  indexInScene: number,
  isLastScene: boolean
): SceneBeat['visualType'] {
  const lower = text.toLowerCase();
  if (/not\b|never|wrong|mistake|myth|glitch|error|ভুল|না\b|শুধু/.test(lower)) {
    return 'strike';
  }
  if (/vs\b|or\b|compare|option|নাকি|অথবা/.test(lower)) {
    return 'split';
  }
  if (/start now|today|result|done|success|tawba|শুরু|সফল|আজই|এটাই/.test(lower) || (isLastScene && indexInScene > 0)) {
    return 'climax';
  }
  if (/^\d+[.)]|step|first|second|third|১|২|৩/.test(lower)) {
    return 'bullet';
  }
  if (indexInScene === 0) return 'headline';
  return 'card';
}

function splitTextIntoBeats(text: string, isLastScene: boolean): SceneBeat[] {
  const chunks = text
    .split(/(?<=[.!?।;])\s+|\s*\|\s*|\s*;\s*/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  const usable = chunks.length > 0 ? chunks.slice(0, 4) : [text];
  return usable.map((chunk, idx) => ({
    id: `beat-${idx}`,
    timeOffsetRatio: usable.length === 1 ? 0.05 : Number((idx * (0.76 / usable.length)).toFixed(2)),
    text: chunk,
    emphasisWords: extractEmphasisWords(chunk),
    visualType: classifyBeatVisualType(chunk, idx, isLastScene),
  }));
}

function chooseTransitionSfx(sceneIndex: number): string {
  const transitions = [
    'Whoosh.mp3',
    'Whoosh 2 - Fast, Airy.wav',
    'woos 2.mp3',
    'Whoos 3.mp3',
    'Whoosh 1 - Slow, Thick.wav',
  ];
  return transitions[sceneIndex % transitions.length];
}

function chooseBeatSfx(beat: SceneBeat, beatIndex: number): { key: string; reason: string; vol: number } {
  const lower = beat.text.toLowerCase();
  if (beat.visualType === 'strike') {
    if (/glitch|error|system|warning|fail/.test(lower)) {
      return {
        key: 'Digital TV Glitch 3.mp3',
        reason: 'Error/contrast phrase glitch accent',
        vol: 0.88,
      };
    }
    return {
      key: 'Slash Sound sfx by apan',
      reason: 'Misconception strike-through emphasis',
      vol: 0.88,
    };
  }
  if (beat.visualType === 'split') {
    return {
      key: beatIndex % 2 === 0 ? 'Paper Movement.wav' : 'Page fold Sound sfx by apan',
      reason: 'Split comparison card reveal',
      vol: 0.82,
    };
  }
  if (beat.visualType === 'climax') {
    return {
      key: beatIndex === 0 ? 'Riser 2.0 Sound sfx by apan' : 'Correct Sound sfx by apan',
      reason: 'Resolution / payoff chime',
      vol: 0.9,
    };
  }
  if (/click|tap|select|button|menu|ui|cursor/.test(lower)) {
    return {
      key: beatIndex % 2 === 0 ? 'Mouse Clicks.wav' : 'Mouse Clicks 2.wav',
      reason: 'UI interaction cursor click',
      vol: 0.72,
    };
  }
  if (/snap|instant|boom|action|fast|chutki/.test(lower)) {
    return {
      key: 'Chutki.mp3',
      reason: 'Quick kinetic snap accent',
      vol: 0.85,
    };
  }
  return {
    key: 'Pop.mp3',
    reason: 'Card / kinetic phrase pop-in',
    vol: 0.78,
  };
}

const COLOR_KEYWORD_PALETTES: Array<[RegExp, { primary: string; secondary: string; accent: string; bg: string }]> = [
  [/cyan|aqua|teal|turquoise/i, { primary: '#00F5D4', secondary: '#7B2CBF', accent: '#FF2A85', bg: '#090B1A' }],
  [/emerald|green|mint|heal|recover/i, { primary: '#10B981', secondary: '#38BDF8', accent: '#FBBF24', bg: '#0B1021' }],
  [/gold|amber|luxury|royal|yellow/i, { primary: '#FACC15', secondary: '#7C3AED', accent: '#06B6D4', bg: '#0A0B14' }],
  [/orange|coral|fire|energetic/i, { primary: '#FF5400', secondary: '#9D4EDD', accent: '#FFD166', bg: '#140926' }],
  [/pink|magenta|neon|cyber/i, { primary: '#FF2E93', secondary: '#00F0FF', accent: '#FFE600', bg: '#070812' }],
  [/blue|sapphire|sky|calm/i, { primary: '#2563EB', secondary: '#2DD4BF', accent: '#C4B5FD', bg: '#071324' }],
];

function extractPaletteFromText(
  lineText: string,
  promptText: string,
  sceneIdx: number
): SceneBlock['customPalette'] | undefined {
  const hexMatches = [...lineText.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toUpperCase());
  const promptHex = [...promptText.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toUpperCase());
  const combinedHex = hexMatches.length > 0 ? hexMatches : promptHex;

  if (combinedHex.length >= 2) {
    return {
      bg: '#090B1A',
      primary: combinedHex[0],
      secondary: combinedHex[1],
      accent: combinedHex[2] || combinedHex[0],
      text: '#F8FAFC',
    };
  }
  if (combinedHex.length === 1) {
    return {
      bg: '#090B1A',
      primary: combinedHex[0],
      secondary: '#7B2CBF',
      accent: '#FF2A85',
      text: '#F8FAFC',
    };
  }

  for (const [regex, pal] of COLOR_KEYWORD_PALETTES) {
    if (regex.test(lineText) || regex.test(promptText)) {
      return { ...pal, text: '#F8FAFC' };
    }
  }

  // Rotate vibrant palettes when scene specifies visual cues
  if (/\[visual|\[color|স্বপ্ন|ব্রেইন|স্লিপ|কমেন্ট|ফলো/i.test(lineText)) {
    const fallback = COLOR_KEYWORD_PALETTES[sceneIdx % COLOR_KEYWORD_PALETTES.length][1];
    return { ...fallback, text: '#F8FAFC' };
  }

  return undefined;
}

function inferVisualMotifFromText(text: string): string | undefined {
  const lower = text.toLowerCase();
  if (/crown|king|dream|স্বপ্ন|রাজা|portal/.test(lower)) return 'crown';
  if (/brain|neural|synapse|ব্রেইন|মেমরি/.test(lower)) return 'brain';
  if (/ecg|heartbeat|breathe|breath|non-rem|শান্ত|রিকভার/.test(lower)) return 'ecg';
  if (/eye|saccade|rem\b|cinema|চোখ|গল্প/.test(lower)) return 'eye';
  if (/logic|aware|gauge|stress|habit|লুসিড|প্যাটার্ন/.test(lower)) return 'logic-gauge';
  if (/balance|normal|compare|vs\b|স্বাভাবিক|নিয়ন্ত্রণ/.test(lower)) return 'balance';
  if (/comment|follow|subscribe|cta|কমেন্ট|ফলো/.test(lower)) return 'cta';
  return undefined;
}

export function parseTimestampedScriptAndMapSfx(input: ParsedScriptInput): ParsedScriptResult {
  const stylePreset = inferStylePresetFromPrompt(input.prompt);
  const entries = parseScriptLines(input.script, input.durationOverride || 45);

  const lastEntry = entries[entries.length - 1];
  const estimatedEnd =
    lastEntry.end ??
    (input.durationOverride && input.durationOverride > lastEntry.start
      ? input.durationOverride
      : lastEntry.start + 6);
  const totalDuration = Number(
    Math.max(input.durationOverride || 0, estimatedEnd, entries.length * 2).toFixed(2)
  );

  // Build SceneBlocks
  const scenes: SceneBlock[] = entries.map((entry, idx) => {
    const start = Number(entry.start.toFixed(2));
    const nextStart = idx < entries.length - 1 ? entries[idx + 1].start : totalDuration;
    const end = Number(Math.max(start + 0.5, entry.end ?? nextStart).toFixed(2));
    const isLast = idx === entries.length - 1;
    const cleanText = entry.text.replace(/#[0-9a-fA-F]{6}\b/g, '').replace(/\s{2,}/g, ' ').trim();
    const beats = splitTextIntoBeats(cleanText || entry.text, isLast);
    const customPalette = extractPaletteFromText(entry.text, input.prompt, idx);
    const visualMotif = inferVisualMotifFromText(entry.text) || (customPalette ? 'chart' : undefined);
    const captionChunks = beats.map((b) => b.text);

    const shortTitle =
      cleanText.length > 28 ? cleanText.slice(0, 26).trim() + '…' : cleanText || entry.text;

    return {
      id: `scene-${idx + 1}`,
      index: idx,
      title: shortTitle,
      start,
      end,
      scriptText: cleanText || entry.text,
      stylePreset,
      ...(customPalette ? { customPalette } : {}),
      ...(visualMotif ? { visualMotif } : {}),
      captionChunks,
      beats,
    };
  });

  // Ensure continuous relinked ends up to totalDuration
  for (let i = 0; i < scenes.length - 1; i++) {
    scenes[i].end = scenes[i + 1].start;
  }
  if (scenes.length > 0) {
    scenes[scenes.length - 1].end = totalDuration;
  }

  // Auto-map SFX cues using learned HTML + reference video rhythm rules
  const sfxCues: SfxCue[] = [];
  let cueCounter = 1;

  scenes.forEach((scene, sIdx) => {
    const dur = Math.max(0.5, scene.end - scene.start);
    const entry = entries[sIdx];

    // 1) Scene entry transition Whoosh (learned pattern: slightly anticipating cut or right at cut)
    const transitionKey =
      (entry.explicitSfxHint && resolveSfxKeyFromHint(entry.explicitSfxHint, input.catalog)) ||
      chooseTransitionSfx(sIdx);

    const entryTime = sIdx === 0 ? 0 : Number(Math.max(0, scene.start - 0.08).toFixed(2));
    sfxCues.push({
      id: `cue-${cueCounter++}`,
      sfxKey: transitionKey,
      timestamp: entryTime,
      volume: 0.88,
      sceneId: scene.id,
      tagReason:
        entry.explicitSfxHint
          ? `Explicit script tag [SFX: ${entry.explicitSfxHint}]`
          : `Scene ${sIdx + 1} transition cut`,
      scriptExcerpt: scene.title,
      autoAssigned: true,
    });

    // 2) Beat-aligned SFX cues inside the scene
    scene.beats.forEach((beat, bIdx) => {
      if (bIdx === 0 && dur < 3.5) {
        // Short scene already got its opening transition + maybe climax
        if (beat.visualType === 'strike' || beat.visualType === 'climax') {
          const picked = chooseBeatSfx(beat, bIdx);
          sfxCues.push({
            id: `cue-${cueCounter++}`,
            sfxKey: picked.key,
            timestamp: Number((scene.start + dur * 0.45).toFixed(2)),
            volume: picked.vol,
            sceneId: scene.id,
            tagReason: picked.reason,
            scriptExcerpt: beat.text.slice(0, 44),
            autoAssigned: true,
          });
        }
        return;
      }

      const beatTime = Number((scene.start + Math.max(0.18, beat.timeOffsetRatio * dur)).toFixed(2));
      const picked = chooseBeatSfx(beat, bIdx);
      sfxCues.push({
        id: `cue-${cueCounter++}`,
        sfxKey: picked.key,
        timestamp: beatTime,
        volume: picked.vol,
        sceneId: scene.id,
        tagReason: picked.reason,
        scriptExcerpt: beat.text.slice(0, 44),
        autoAssigned: true,
      });
    });

    // 3) If scene is long (>7s) and doesn't end with a riser/correct, add closing payoff
    if (sIdx === scenes.length - 1 && dur >= 3.5) {
      sfxCues.push({
        id: `cue-${cueCounter++}`,
        sfxKey: 'Riser 1.wav',
        timestamp: Number(Math.max(scene.start + 0.5, scene.end - 1.6).toFixed(2)),
        volume: 0.78,
        sceneId: scene.id,
        tagReason: 'Final scene climax build',
        scriptExcerpt: scene.title,
        autoAssigned: true,
      });
      sfxCues.push({
        id: `cue-${cueCounter++}`,
        sfxKey: 'Correct 2_.mp3',
        timestamp: Number(Math.max(scene.start + 0.8, scene.end - 0.5).toFixed(2)),
        volume: 0.9,
        sceneId: scene.id,
        tagReason: 'Final CTA payoff chime',
        scriptExcerpt: scene.title,
        autoAssigned: true,
      });
    }
  });

  sfxCues.sort((a, b) => a.timestamp - b.timestamp);

  // Build explicitly tagged script document
  const taggedLines = scenes.map((scene) => {
    const sceneCues = sfxCues.filter((c) => c.sceneId === scene.id);
    const tags = sceneCues
      .map((c) => `[${formatTimePrecise(c.timestamp)} SFX: ${c.sfxKey}]`)
      .join(' ');
    return `[${formatTimePrecise(scene.start)} - ${formatTimePrecise(scene.end)}] ${scene.scriptText}\n  ↳ ${tags}`;
  });

  return {
    stylePreset,
    duration: totalDuration,
    scenes,
    sfxCues,
    taggedScript: taggedLines.join('\n\n'),
  };
}
