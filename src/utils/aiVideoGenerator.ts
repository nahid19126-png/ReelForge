import type {
  SceneBlock,
  ScenePalette,
  SfxCatalogItem,
  SfxCue,
  VisualStylePreset,
} from '../types/studio';
import {
  parseTimestampedScriptAndMapSfx,
  type ParsedScriptInput,
  type ParsedScriptResult,
} from './scriptSfxMapper';
import { formatTimePrecise } from './timelineMath';

export const GEMINI_API_KEY_STORAGE_KEY = 'rf_gemini_api_key';

export function getStoredGeminiApiKey(): string {
  try {
    return localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function setStoredGeminiApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

export interface StandaloneVideoPlanResult extends ParsedScriptResult {
  engineMode: 'gemini' | 'fallback';
  warning?: string;
}

interface GeminiRawScene {
  title?: string;
  start?: number;
  end?: number;
  scriptText?: string;
  captionChunks?: string[];
  visualMotif?: string;
  palette?: Partial<ScenePalette>;
}

interface GeminiRawCue {
  timestamp?: number;
  sfxKey?: string;
  volume?: number;
  sceneIndex?: number;
  tagReason?: string;
  scriptExcerpt?: string;
}

interface GeminiPlanPayload {
  stylePreset?: VisualStylePreset;
  duration?: number;
  scenes?: GeminiRawScene[];
  sfxCues?: GeminiRawCue[];
}

const VALID_PRESETS: VisualStylePreset[] = [
  'glass-grid',
  'dark-neon',
  'editorial-minimal',
  'ai-tutorial',
  'gold-serif',
];

const VALID_MOTIFS = new Set([
  'crown',
  'brain',
  'ecg',
  'eye',
  'logic-gauge',
  'balance',
  'cta',
  'chart',
]);

function isValidHex(color: unknown): color is string {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color.trim());
}

export function mergeGeminiPlanWithFallback(
  raw: GeminiPlanPayload,
  fallback: ParsedScriptResult,
  catalog: SfxCatalogItem[]
): ParsedScriptResult {
  const stylePreset: VisualStylePreset =
    raw.stylePreset && VALID_PRESETS.includes(raw.stylePreset)
      ? raw.stylePreset
      : fallback.stylePreset;

  const catalogKeys = new Set(catalog.map((c) => c.key));
  const totalDuration =
    typeof raw.duration === 'number' && Number.isFinite(raw.duration) && raw.duration >= 4
      ? Number(raw.duration.toFixed(2))
      : fallback.duration;

  let scenes: SceneBlock[] = fallback.scenes;

  if (Array.isArray(raw.scenes) && raw.scenes.length > 0) {
    scenes = raw.scenes.map((rs, idx) => {
      const fb = fallback.scenes[Math.min(idx, fallback.scenes.length - 1)];
      const start =
        typeof rs.start === 'number' && Number.isFinite(rs.start)
          ? Math.max(0, Number(rs.start.toFixed(2)))
          : fb?.start ?? idx * 6;
      const end =
        typeof rs.end === 'number' && Number.isFinite(rs.end) && rs.end > start
          ? Number(rs.end.toFixed(2))
          : fb?.end ?? start + 6;

      const palette: ScenePalette | undefined =
        rs.palette && isValidHex(rs.palette.primary)
          ? {
              bg: isValidHex(rs.palette.bg) ? rs.palette.bg : '#090B1A',
              primary: rs.palette.primary,
              secondary: isValidHex(rs.palette.secondary) ? rs.palette.secondary : '#7B2CBF',
              accent: isValidHex(rs.palette.accent) ? rs.palette.accent : rs.palette.primary,
              text: isValidHex(rs.palette.text) ? rs.palette.text : '#F8FAFC',
            }
          : fb?.customPalette;

      const motif =
        rs.visualMotif && VALID_MOTIFS.has(rs.visualMotif)
          ? rs.visualMotif
          : fb?.visualMotif || 'chart';

      const scriptText = (rs.scriptText || fb?.scriptText || `Scene ${idx + 1}`).trim();
      const captionChunks =
        Array.isArray(rs.captionChunks) && rs.captionChunks.length > 0
          ? rs.captionChunks.map((c) => String(c).trim()).filter(Boolean).slice(0, 5)
          : fb?.captionChunks || [scriptText];

      return {
        id: `scene-${idx + 1}`,
        index: idx,
        title: (rs.title || fb?.title || `Scene ${idx + 1}`).trim(),
        start,
        end,
        scriptText,
        stylePreset,
        ...(palette ? { customPalette: palette } : {}),
        visualMotif: motif,
        captionChunks,
        beats: fb?.beats || [],
      };
    });

    scenes.sort((a, b) => a.start - b.start);
    scenes[0].start = 0;
    for (let i = 0; i < scenes.length - 1; i++) {
      if (scenes[i + 1].start <= scenes[i].start) {
        scenes[i + 1].start = Number((scenes[i].start + 1).toFixed(2));
      }
      scenes[i].end = scenes[i + 1].start;
    }
    const finalEnd = Math.max(totalDuration, scenes[scenes.length - 1].start + 2);
    scenes[scenes.length - 1].end = Number(finalEnd.toFixed(2));
  }

  const finalDuration = scenes.length > 0 ? scenes[scenes.length - 1].end : totalDuration;

  let sfxCues: SfxCue[] = fallback.sfxCues;
  if (Array.isArray(raw.sfxCues) && raw.sfxCues.length > 0) {
    const mapped = raw.sfxCues
      .map((rc, i): SfxCue | null => {
        const key =
          rc.sfxKey && catalogKeys.has(rc.sfxKey)
            ? rc.sfxKey
            : catalog.find((c) =>
                rc.sfxKey ? c.label.toLowerCase().includes(rc.sfxKey.toLowerCase()) : false
              )?.key || catalog[0]?.key;
        if (!key) return null;
        const ts =
          typeof rc.timestamp === 'number' && Number.isFinite(rc.timestamp)
            ? Math.min(finalDuration, Math.max(0, Number(rc.timestamp.toFixed(2))))
            : 0;
        const scIdx =
          typeof rc.sceneIndex === 'number' && scenes[rc.sceneIndex]
            ? rc.sceneIndex
            : Math.max(
                0,
                scenes.findIndex((s) => ts >= s.start && ts <= s.end)
              );
        const sc = scenes[scIdx] || scenes[0];
        return {
          id: `cue-ai-${i + 1}`,
          sfxKey: key,
          timestamp: ts,
          volume:
            typeof rc.volume === 'number' && Number.isFinite(rc.volume)
              ? Math.min(1, Math.max(0.2, rc.volume))
              : 0.85,
          sceneId: sc.id,
          tagReason: (rc.tagReason || 'AI scene beat accent').slice(0, 60),
          scriptExcerpt: (rc.scriptExcerpt || sc.title).slice(0, 48),
          autoAssigned: true,
        };
      })
      .filter((c): c is SfxCue => c !== null)
      .sort((a, b) => a.timestamp - b.timestamp);

    if (mapped.length > 0) sfxCues = mapped;
  }

  const taggedScript = scenes
    .map((sc) => {
      const cues = sfxCues.filter((c) => c.sceneId === sc.id);
      const tags = cues
        .map((c) => `[${formatTimePrecise(c.timestamp)} SFX: ${c.sfxKey}]`)
        .join(' ');
      return `[${formatTimePrecise(sc.start)} - ${formatTimePrecise(sc.end)}] ${sc.scriptText}\n  ↳ ${tags}`;
    })
    .join('\n\n');

  return {
    stylePreset,
    duration: finalDuration,
    scenes,
    sfxCues,
    taggedScript,
  };
}

export async function generateVideoPlanStandalone(
  input: ParsedScriptInput & { apiKey?: string }
): Promise<StandaloneVideoPlanResult> {
  const fallback = parseTimestampedScriptAndMapSfx(input);
  const apiKey = (input.apiKey ?? getStoredGeminiApiKey()).trim();

  if (!apiKey) {
    return { ...fallback, engineMode: 'fallback' };
  }

  const catalogSample = input.catalog
    .slice(0, 28)
    .map((c) => `${c.key} (${c.category})`)
    .join(', ');

  const systemPrompt = `You are a Motion Graphics Director for a 9:16 vertical Canvas Studio.
Given a title, style prompt, and timestamped script (Bangla or English), return ONLY valid JSON matching this schema:
{
  "stylePreset": "dark-neon" | "glass-grid" | "editorial-minimal" | "ai-tutorial" | "gold-serif",
  "duration": number,
  "scenes": [
    {
      "title": "short scene title (optionally Bangla + English in parens)",
      "start": number,
      "end": number,
      "scriptText": "exact spoken line for this scene",
      "captionChunks": ["short chunk 1", "short chunk 2"],
      "visualMotif": "crown" | "brain" | "ecg" | "eye" | "logic-gauge" | "balance" | "cta" | "chart",
      "palette": { "bg": "#HEX", "primary": "#HEX", "secondary": "#HEX", "accent": "#HEX", "text": "#F8FAFC" }
    }
  ],
  "sfxCues": [
    { "timestamp": number, "sfxKey": "exact key from catalog", "volume": 0.85, "sceneIndex": 0, "tagReason": "short reason", "scriptExcerpt": "excerpt" }
  ]
}
Available SFX catalog keys: ${catalogSample}.
Preserve timestamps cleanly and honor any hex colors or visual cues in the script.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `${systemPrompt}\n\nTitle: ${input.title}\nStyle Prompt: ${input.prompt}\nTarget Duration: ${input.durationOverride || fallback.duration}s\nScript:\n${input.script}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.4,
          },
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Gemini returned non-JSON response');
    }

    const parsedJson = JSON.parse(jsonMatch[0]) as GeminiPlanPayload;
    const merged = mergeGeminiPlanWithFallback(parsedJson, fallback, input.catalog);
    return { ...merged, engineMode: 'gemini' };
  } catch (err) {
    return {
      ...fallback,
      engineMode: 'fallback',
      warning:
        err instanceof Error
          ? `Gemini fallback used (${err.message}). Built-in Motion Engine generated your scenes.`
          : 'Built-in Motion Engine generated your scenes.',
    };
  }
}
