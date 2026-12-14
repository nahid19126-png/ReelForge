import React, { useMemo, useState } from 'react';
import { Cpu, FileAudio, Loader2, Sparkles, X } from 'lucide-react';
import type { SfxCatalogItem } from '../types/studio';
import { getStoredGeminiApiKey } from '../utils/aiVideoGenerator';
import { parseTimestampedScriptAndMapSfx } from '../utils/scriptSfxMapper';
import { formatTimePrecise } from '../utils/timelineMath';

interface AddVideoModalProps {
  open: boolean;
  catalog: SfxCatalogItem[];
  nextOrderNumber: number;
  onClose: () => void;
  onCreateVideo: (payload: {
    title: string;
    prompt: string;
    script: string;
    voiceoverFile: File | null;
    detectedDuration?: number;
  }) => Promise<void> | void;
  onOpenGeminiSettings?: () => void;
}

const SAMPLE_SCRIPT = `[0:00 - 0:06] Dream Awareness: Stop waiting for the perfect day — take control! #00F5D4 #7B2CBF #FF2A85
[0:06 - 0:12] Brain Recovery: Don't stay trapped in stress or old mistakes. #10B981 #38BDF8
[0:12 - 0:20] Action Steps: Pick one priority, execute for 30 minutes, ship today! #FACC15 #06B6D4
[0:20 - 0:26] Comment & Follow for more motion concepts and editing tips! #FFE600 #FF2E93`;

export const AddVideoModal: React.FC<AddVideoModalProps> = ({
  open,
  catalog,
  nextOrderNumber,
  onClose,
  onCreateVideo,
  onOpenGeminiSettings,
}) => {
  const [title, setTitle] = useState(`Motion Reel #${nextOrderNumber}`);
  const [prompt, setPrompt] = useState(
    'Dark neon kinetic typography with bold cyan/magenta accents, rapid cuts, and crisp UI pops'
  );
  const [script, setScript] = useState(SAMPLE_SCRIPT);
  const [voiceoverFile, setVoiceoverFile] = useState<File | null>(null);
  const [detectedDuration, setDetectedDuration] = useState<number | undefined>(undefined);
  const [generating, setGenerating] = useState(false);

  const hasGeminiKey = Boolean(getStoredGeminiApiKey());

  const preview = useMemo(
    () =>
      parseTimestampedScriptAndMapSfx({
        title,
        prompt,
        script,
        durationOverride: detectedDuration,
        catalog,
      }),
    [title, prompt, script, detectedDuration, catalog]
  );

  if (!open) return null;

  const handleAudioPick = (file: File | null) => {
    setVoiceoverFile(file);
    if (!file) {
      setDetectedDuration(undefined);
      return;
    }
    const url = URL.createObjectURL(file);
    const tmp = new Audio();
    tmp.src = url;
    tmp.onloadedmetadata = () => {
      if (Number.isFinite(tmp.duration) && tmp.duration > 1) {
        setDetectedDuration(Number(tmp.duration.toFixed(2)));
      }
      URL.revokeObjectURL(url);
    };
    tmp.onerror = () => URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !script.trim() || generating) return;
    setGenerating(true);
    try {
      await onCreateVideo({
        title: title.trim(),
        prompt: prompt.trim(),
        script: script.trim(),
        voiceoverFile,
        detectedDuration,
      });
      onClose();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl border border-[#283146] bg-[#121620] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#22293A]">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Add New Video (Standalone Motion &amp; SFX Generator)
            </h2>
            <p className="text-xs text-slate-400">
              Works standalone in browser — generates scenes, palettes, captions &amp; SFX cues directly into your Studio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 space-y-3.5">
            {/* Engine Status Banner */}
            <div className="rounded-lg border border-[#242C3F] bg-[#0B0E14] px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Cpu
                  className={`w-4 h-4 shrink-0 ${
                    hasGeminiKey ? 'text-emerald-400' : 'text-indigo-400'
                  }`}
                />
                <span className="text-slate-200 truncate">
                  {hasGeminiKey
                    ? 'Gemini 2.5 Flash AI Mode Ready'
                    : 'Built-In Rule-Based Motion Engine Active'}
                </span>
              </div>
              {onOpenGeminiSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenGeminiSettings();
                  }}
                  className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {hasGeminiKey ? 'Manage API Key' : 'Add Gemini Key'}
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Video Project Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="new-video-title-input"
                placeholder="e.g., Lucid Dream or AI Workflow Tips"
                className="w-full rounded-lg border border-[#283146] bg-[#0B0E14] px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Voiceover Audio (MP3 / WAV / M4A)
              </label>
              <label className="flex items-center gap-2.5 rounded-lg border border-dashed border-[#2F3A54] bg-[#0B0E14] px-3 py-2.5 text-xs text-slate-300 hover:border-indigo-500 cursor-pointer">
                <FileAudio className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">
                  {voiceoverFile
                    ? `${voiceoverFile.name}${detectedDuration ? ` (${detectedDuration}s)` : ''}`
                    : 'Choose voiceover audio file (or test with visual timing first)'}
                </span>
                <input
                  type="file"
                  accept="audio/*,video/*"
                  className="hidden"
                  onChange={(e) => handleAudioPick(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Style &amp; Motion Prompt
              </label>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                data-testid="new-video-prompt-input"
                placeholder="e.g. Dark neon, Gold serif, AI tutorial, Emerald minimal"
                className="w-full rounded-lg border border-[#283146] bg-[#0B0E14] px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-300">
                  Timestamped Script (supports hex colors &amp; [SFX: Name])
                </label>
                <button
                  type="button"
                  onClick={() => setScript(SAMPLE_SCRIPT)}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  Load sample
                </button>
              </div>
              <textarea
                rows={7}
                required
                value={script}
                onChange={(e) => setScript(e.target.value)}
                data-testid="new-video-script-input"
                className="w-full rounded-lg border border-[#283146] bg-[#0B0E14] p-3 font-mono text-xs text-slate-200 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Live Learned SFX Mapping Preview */}
          <div className="md:col-span-5 rounded-lg border border-[#232B3E] bg-[#0C1018] p-3 flex flex-col max-h-[410px]">
            <div className="flex items-center justify-between pb-2 border-b border-[#1E2536]">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Live Scene &amp; SFX Preview
              </span>
              <span className="font-mono text-[10px] text-slate-400 uppercase">
                {preview.stylePreset}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto py-2 space-y-1.5 text-[11px]">
              {preview.sfxCues.map((cue) => (
                <div
                  key={cue.id}
                  className="rounded border border-[#1E2638] bg-[#131824] px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-amber-300 tabular-nums">
                      {formatTimePrecise(cue.timestamp)}
                    </span>
                    <span className="text-emerald-400 truncate max-w-[145px]">
                      {cue.sfxKey}
                    </span>
                  </div>
                  <div className="text-slate-300 truncate mt-0.5">{cue.tagReason}</div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#1E2536] flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
              <span>{preview.scenes.length} scenes parsed</span>
              <span>{preview.sfxCues.length} cues mapped</span>
            </div>
          </div>

          <div className="md:col-span-12 flex items-center justify-end gap-2.5 pt-2 border-t border-[#22293A]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#283146] bg-[#181D29] hover:bg-[#202738] px-4 py-2 text-xs text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={generating}
              data-testid="create-video-submit-btn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {generating
                ? 'Generating Scenes…'
                : hasGeminiKey
                  ? 'Generate with Gemini AI'
                  : 'Generate & Open in Studio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
