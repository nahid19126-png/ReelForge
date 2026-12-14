import React, { useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  FileText,
  Film,
  GripVertical,
  Image as ImageIcon,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Volume2,
} from 'lucide-react';
import type {
  RecordedOutput,
  SceneBlock,
  SceneOverrideSettings,
  SfxCatalogItem,
  SfxCue,
} from '../types/studio';
import { formatTime, formatTimePrecise } from '../utils/timelineMath';

interface SfxPlacementPadProps {
  activeTab: 'pad' | 'script' | 'scene' | 'outputs';
  onChangeTab: (tab: 'pad' | 'script' | 'scene' | 'outputs') => void;
  scenes: SceneBlock[];
  activeSceneIdx: number;
  sfxCues: SfxCue[];
  catalog: SfxCatalogItem[];
  currentTime: number;
  totalDuration: number;
  rawScript: string;
  recordedOutputs: RecordedOutput[];
  onSeek: (time: number) => void;
  onShiftCue: (cueId: string, newTime: number) => void;
  onUpdateCue: (cueId: string, patch: Partial<SfxCue>) => void;
  onDeleteCue: (cueId: string) => void;
  onAddCue: (sfxKey: string, timestamp: number) => void;
  onPreviewSfx: (sfxKey: string, volume?: number) => void;
  onReapplyScriptAutoMap: (updatedScript: string) => void;
  onUpdateSceneOverride: (sceneIndex: number, patch: Partial<SceneOverrideSettings>) => void;
  onUploadSceneMedia: (sceneIndex: number, file: File) => Promise<void>;
  onRemoveSceneMedia: (sceneIndex: number) => void;
  onResetSceneOverrides: (sceneIndex: number) => void;
  onDownloadOutput: (output: RecordedOutput) => void;
  onExportSingleHtml: () => void;
}

const SCENE_COLORS = [
  'bg-indigo-500/20 border-indigo-400/40 text-indigo-200',
  'bg-emerald-500/20 border-emerald-400/40 text-emerald-200',
  'bg-sky-500/20 border-sky-400/40 text-sky-200',
  'bg-amber-500/20 border-amber-400/40 text-amber-200',
  'bg-rose-500/20 border-rose-400/40 text-rose-200',
  'bg-violet-500/20 border-violet-400/40 text-violet-200',
  'bg-pink-500/20 border-pink-400/40 text-pink-200',
];

const CATEGORY_DOT: Record<string, string> = {
  transition: 'bg-sky-400',
  pop: 'bg-emerald-400',
  click: 'bg-indigo-400',
  success: 'bg-teal-400',
  glitch: 'bg-rose-500',
  riser: 'bg-amber-400',
  paper: 'bg-violet-400',
  accent: 'bg-pink-400',
};

export const SfxPlacementPad: React.FC<SfxPlacementPadProps> = ({
  activeTab,
  onChangeTab,
  scenes,
  activeSceneIdx,
  sfxCues,
  catalog,
  currentTime,
  totalDuration,
  rawScript,
  recordedOutputs,
  onSeek,
  onShiftCue,
  onUpdateCue,
  onDeleteCue,
  onAddCue,
  onPreviewSfx,
  onReapplyScriptAutoMap,
  onUpdateSceneOverride,
  onUploadSceneMedia,
  onRemoveSceneMedia,
  onResetSceneOverrides,
  onDownloadOutput,
  onExportSingleHtml,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCueId, setSelectedCueId] = useState<string | null>(sfxCues[0]?.id ?? null);
  const [addSfxKey, setAddSfxKey] = useState<string>(catalog[0]?.key ?? 'Whoosh.mp3');
  const [scriptDraft, setScriptDraft] = useState<string>(rawScript);
  const [lastSyncedRawScript, setLastSyncedRawScript] = useState<string>(rawScript);
  const [selectedInspectorSceneIdx, setSelectedInspectorSceneIdx] = useState<number>(activeSceneIdx);
  const [draggingCueId, setDraggingCueId] = useState<string | null>(null);

  if (rawScript !== lastSyncedRawScript) {
    setLastSyncedRawScript(rawScript);
    setScriptDraft(rawScript);
  }

  const selectedCue = sfxCues.find((c) => c.id === selectedCueId) ?? sfxCues[0] ?? null;
  const currentSceneInspector = scenes[selectedInspectorSceneIdx] || scenes[0];

  const clientXToTime = (clientX: number): number => {
    const el = trackRef.current;
    if (!el || totalDuration <= 0) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    return Number((ratio * totalDuration).toFixed(2));
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingCueId) return;
    onSeek(clientXToTime(e.clientX));
  };

  const catalogMap = new Map(catalog.map((c) => [c.key, c]));
  const playheadPct = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  return (
    <aside className="w-full xl:w-[460px] shrink-0 border-t xl:border-t-0 xl:border-l border-[#22293A] bg-[#10141D] flex flex-col min-h-[460px] xl:min-h-0 xl:h-full">
      {/* Header Navigation Tabs */}
      <div className="flex items-center justify-between px-2 py-2 border-b border-[#22293A] bg-[#121620] overflow-x-auto">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChangeTab('pad')}
            data-testid="tab-sfx-pad"
            className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              activeTab === 'pad'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1A2130]'
            }`}
          >
            SFX Pad
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('scene')}
            data-testid="tab-scene-inspector"
            className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              activeTab === 'scene'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1A2130]'
            }`}
          >
            Scene &amp; Media
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('script')}
            data-testid="tab-script"
            className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              activeTab === 'script'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1A2130]'
            }`}
          >
            Script
          </button>
          <button
            type="button"
            onClick={() => onChangeTab('outputs')}
            data-testid="tab-outputs"
            className={`px-2.5 py-1 rounded text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              activeTab === 'outputs'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-[#1A2130]'
            }`}
          >
            Outputs ({recordedOutputs.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Interactive SFX Placement Pad */}
      {activeTab === 'pad' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-3 py-2 border-b border-[#22293A] bg-[#0D1119] flex items-center gap-2">
            <select
              aria-label="Choose SFX to insert"
              value={addSfxKey}
              onChange={(e) => setAddSfxKey(e.target.value)}
              className="flex-1 min-w-0 rounded border border-[#283146] bg-[#161B26] px-2 py-1 text-xs text-slate-200 outline-none"
            >
              {catalog.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label} ({item.category})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onPreviewSfx(addSfxKey, 0.85)}
              title="Preview selected SFX"
              className="p-1.5 rounded border border-[#283146] bg-[#181D29] hover:bg-[#232A3B] text-slate-300 hover:text-white cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onAddCue(addSfxKey, currentTime)}
              data-testid="add-sfx-cue-btn"
              className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-xs font-medium text-white transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Drop @ {formatTime(currentTime)}
            </button>
          </div>

          <div className="px-3 py-3 border-b border-[#22293A] bg-[#0B0E14]">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1.5">
              <span>TIMELINE PAD · DRAG MARKERS TO SHIFT TIMING</span>
              <span className="tabular-nums">{sfxCues.length} CUES</span>
            </div>

            <div
              ref={trackRef}
              onClick={handleTrackClick}
              data-testid="sfx-timeline-track"
              className="relative h-28 rounded-lg border border-[#252D40] bg-[#121620] overflow-hidden cursor-crosshair select-none"
            >
              <div className="absolute inset-x-0 top-0 h-7 flex border-b border-[#22293A]">
                {scenes.map((sc, idx) => {
                  const leftPct = totalDuration > 0 ? (sc.start / totalDuration) * 100 : 0;
                  const widthPct =
                    totalDuration > 0 ? ((sc.end - sc.start) / totalDuration) * 100 : 0;
                  return (
                    <div
                      key={sc.id}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`absolute top-0 bottom-0 border-r px-1.5 flex items-center text-[10px] font-mono truncate ${
                        SCENE_COLORS[idx % SCENE_COLORS.length]
                      }`}
                    >
                      S{idx + 1}
                    </div>
                  );
                })}
              </div>

              <div className="absolute inset-x-0 top-7 bottom-0">
                {sfxCues.map((cue, idx) => {
                  const pct =
                    totalDuration > 0
                      ? Math.min(97, Math.max(2, (cue.timestamp / totalDuration) * 100))
                      : 0;
                  const item = catalogMap.get(cue.sfxKey);
                  const dotClass = CATEGORY_DOT[item?.category || 'pop'] || 'bg-amber-400';
                  const isSelected = selectedCue?.id === cue.id;
                  const laneTop = (idx % 4) * 18 + 6;
                  const shortCode = (item?.label.split(' ')[0] || cue.sfxKey).slice(0, 4);

                  return (
                    <button
                      key={cue.id}
                      type="button"
                      data-testid={`sfx-marker-${cue.id}`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setSelectedCueId(cue.id);
                        setDraggingCueId(cue.id);
                      }}
                      onPointerMove={(e) => {
                        if (draggingCueId !== cue.id) return;
                        onShiftCue(cue.id, clientXToTime(e.clientX));
                      }}
                      onPointerUp={(e) => {
                        if (draggingCueId === cue.id) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                          setDraggingCueId(null);
                        }
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCueId(cue.id);
                        onSeek(cue.timestamp);
                        onPreviewSfx(cue.sfxKey, cue.volume);
                      }}
                      style={{ left: `${pct}%`, top: `${laneTop}px` }}
                      title={`${cue.sfxKey} @ ${formatTimePrecise(cue.timestamp)}`}
                      className={`absolute -translate-x-1/2 h-4 px-1 rounded flex items-center gap-0.5 text-[9px] font-mono transition-shadow cursor-grab active:cursor-grabbing whitespace-nowrap ${
                        isSelected
                          ? 'z-30 bg-amber-500 text-slate-950 font-semibold ring-2 ring-white shadow-lg'
                          : 'z-10 bg-[#1B2234] text-slate-200 border border-[#334155] hover:border-amber-400 hover:z-20'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${dotClass} shrink-0`} />
                      <span>{shortCode}</span>
                    </button>
                  );
                })}
              </div>

              <div
                style={{ left: `${playheadPct}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-indigo-400 pointer-events-none z-40"
              >
                <div className="w-2.5 h-2.5 -ml-[4px] bg-indigo-400 rotate-45 -mt-1" />
              </div>
            </div>
          </div>

          {selectedCue && (
            <div className="px-3 py-2.5 border-b border-[#22293A] bg-[#141925] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {catalogMap.get(selectedCue.sfxKey)?.label || selectedCue.sfxKey}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {selectedCue.tagReason} · “{selectedCue.scriptExcerpt}”
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPreviewSfx(selectedCue.sfxKey, selectedCue.volume)}
                    className="inline-flex items-center gap-1 rounded border border-[#2D364D] bg-[#1A2131] hover:bg-[#232C42] px-2 py-1 text-[11px] text-slate-200 cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCue(selectedCue.id)}
                    data-testid="delete-sfx-cue-btn"
                    className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 px-2 py-1 text-[11px] text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 items-center text-xs">
                <select
                  aria-label="Reassign SFX sound"
                  value={selectedCue.sfxKey}
                  onChange={(e) => onUpdateCue(selectedCue.id, { sfxKey: e.target.value })}
                  className="col-span-6 rounded border border-[#283146] bg-[#0F131C] px-2 py-1 text-[11px] text-slate-200 outline-none"
                >
                  {catalog.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>

                <div className="col-span-6 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onShiftCue(selectedCue.id, selectedCue.timestamp - 0.1)}
                    className="rounded border border-[#283146] bg-[#181D29] px-1.5 py-1 font-mono text-[10px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    -0.1s
                  </button>
                  <input
                    type="number"
                    step={0.05}
                    min={0}
                    max={totalDuration}
                    value={Number(selectedCue.timestamp.toFixed(2))}
                    onChange={(e) =>
                      onShiftCue(selectedCue.id, parseFloat(e.target.value) || 0)
                    }
                    aria-label="Cue timestamp seconds"
                    className="w-full rounded border border-[#283146] bg-[#0F131C] px-1.5 py-1 font-mono text-[11px] text-center text-amber-300 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => onShiftCue(selectedCue.id, selectedCue.timestamp + 0.1)}
                    className="rounded border border-[#283146] bg-[#181D29] px-1.5 py-1 font-mono text-[10px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    +0.1s
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto divide-y divide-[#1C2232]">
            {sfxCues.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No SFX markers placed yet. Choose an SFX above and click Drop @ playhead.
              </div>
            ) : (
              sfxCues.map((cue) => {
                const isSelected = selectedCue?.id === cue.id;
                const item = catalogMap.get(cue.sfxKey);
                const dotClass = CATEGORY_DOT[item?.category || 'pop'] || 'bg-amber-400';

                return (
                  <div
                    key={cue.id}
                    onClick={() => {
                      setSelectedCueId(cue.id);
                      onSeek(cue.timestamp);
                    }}
                    className={`flex items-center gap-2 px-3 py-2 text-xs cursor-pointer transition ${
                      isSelected ? 'bg-indigo-600/15' : 'hover:bg-[#161B26]'
                    }`}
                  >
                    <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="font-mono text-[11px] text-amber-300 tabular-nums w-14 shrink-0">
                      {formatTimePrecise(cue.timestamp)}
                    </span>
                    <span className={`w-2 h-2 rounded-full ${dotClass} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-slate-200 font-medium truncate">
                        {item?.label || cue.sfxKey}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {cue.tagReason} · {cue.scriptExcerpt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewSfx(cue.sfxKey, cue.volume);
                      }}
                      className="p-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCue(cue.id);
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Scene & Media Inspector */}
      {activeTab === 'scene' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* Scene Switcher Selector */}
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-300">Select Scene to Inspect</label>
            <div className="flex flex-wrap gap-1">
              {scenes.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedInspectorSceneIdx(idx)}
                  className={`px-2.5 py-1 rounded font-mono text-[11px] transition cursor-pointer ${
                    selectedInspectorSceneIdx === idx
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'bg-[#181D29] text-slate-300 hover:bg-[#202738] border border-[#283146]'
                  }`}
                >
                  S{idx + 1}
                </button>
              ))}
            </div>
          </div>

          {currentSceneInspector && (
            <div className="space-y-3 rounded-lg border border-[#252D40] bg-[#141925] p-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#22293A]">
                <div>
                  <div className="font-semibold text-white">
                    Scene {selectedInspectorSceneIdx + 1}: {currentSceneInspector.title}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {formatTime(currentSceneInspector.start)} → {formatTime(currentSceneInspector.end)} (Dur: {(currentSceneInspector.end - currentSceneInspector.start).toFixed(2)}s)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onResetSceneOverrides(selectedInspectorSceneIdx)}
                  className="inline-flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Overrides
                </button>
              </div>

              {/* Title & Script Text Overrides */}
              <div className="space-y-2">
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-300">
                  <Type className="w-3.5 h-3.5 text-sky-400" />
                  Scene Title &amp; Script Overrides
                </div>
                <input
                  type="text"
                  placeholder="Custom scene title..."
                  value={currentSceneInspector.overrides?.customTitle || ''}
                  onChange={(e) =>
                    onUpdateSceneOverride(selectedInspectorSceneIdx, { customTitle: e.target.value })
                  }
                  className="w-full rounded border border-[#283146] bg-[#0D1119] px-2 py-1 text-xs text-slate-200 outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Custom scene script text / captions..."
                  value={currentSceneInspector.overrides?.customScriptText || ''}
                  onChange={(e) =>
                    onUpdateSceneOverride(selectedInspectorSceneIdx, { customScriptText: e.target.value })
                  }
                  className="w-full rounded border border-[#283146] bg-[#0D1119] p-2 text-xs text-slate-200 outline-none resize-none"
                />
              </div>

              {/* Caption Settings */}
              <div className="space-y-2 pt-1 border-t border-[#22293A]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-300">Kinetic Captions</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentSceneInspector.overrides?.kineticCaptionsEnabled !== false}
                      onChange={(e) =>
                        onUpdateSceneOverride(selectedInspectorSceneIdx, {
                          kineticCaptionsEnabled: e.target.checked,
                        })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-7 h-4 bg-[#283146] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400">Position</label>
                    <select
                      value={currentSceneInspector.overrides?.captionPosition || 'bottom'}
                      onChange={(e) =>
                        onUpdateSceneOverride(selectedInspectorSceneIdx, {
                          captionPosition: e.target.value as 'top' | 'center' | 'bottom',
                        })
                      }
                      className="w-full mt-1 rounded border border-[#283146] bg-[#0D1119] px-2 py-1 text-xs text-slate-200 outline-none"
                    >
                      <option value="top">Top</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Font Size ({currentSceneInspector.overrides?.captionFontSize || 40}px)</label>
                    <input
                      type="range"
                      min={28}
                      max={64}
                      step={2}
                      value={currentSceneInspector.overrides?.captionFontSize || 40}
                      onChange={(e) =>
                        onUpdateSceneOverride(selectedInspectorSceneIdx, {
                          captionFontSize: parseInt(e.target.value, 10),
                        })
                      }
                      className="w-full mt-2 accent-indigo-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Per-Scene Motion Speed & Color Tint */}
              <div className="space-y-2 pt-1 border-t border-[#22293A]">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400">Motion Speed ({currentSceneInspector.overrides?.motionSpeed ?? 1.0}×</label>
                    <select
                      value={currentSceneInspector.overrides?.motionSpeed ?? 1.0}
                      onChange={(e) =>
                        onUpdateSceneOverride(selectedInspectorSceneIdx, {
                          motionSpeed: parseFloat(e.target.value),
                        })
                      }
                      className="w-full mt-1 rounded border border-[#283146] bg-[#0D1119] px-2 py-1 text-xs text-slate-200 outline-none font-mono"
                    >
                      <option value={0.5}>0.5×</option>
                      <option value={0.75}>0.75×</option>
                      <option value={1}>1.0×</option>
                      <option value={1.25}>1.25×</option>
                      <option value={1.5}>1.5×</option>
                      <option value={2}>2.0×</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400">Color Tint Override</label>
                    <div className="flex items-center gap-1.5 mt-1">
                      <input
                        type="color"
                        value={currentSceneInspector.overrides?.colorTint || '#090B1A'}
                        onChange={(e) =>
                          onUpdateSceneOverride(selectedInspectorSceneIdx, {
                            colorTint: e.target.value,
                          })
                        }
                        className="w-7 h-7 rounded border border-[#283146] bg-transparent cursor-pointer"
                      />
                      <input
                        type="text"
                        placeholder="#hex"
                        value={currentSceneInspector.overrides?.colorTint || ''}
                        onChange={(e) =>
                          onUpdateSceneOverride(selectedInspectorSceneIdx, {
                            colorTint: e.target.value,
                          })
                        }
                        className="flex-1 rounded border border-[#283146] bg-[#0D1119] px-2 py-1 text-xs font-mono text-slate-200 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Per-Scene Media / Screenshot Overlay Slot */}
              <div className="space-y-2.5 pt-1 border-t border-[#22293A]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-slate-300">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-400" />
                    Scene Image / Screenshot Overlay Slot
                  </div>
                  {currentSceneInspector.overrides?.media?.blobKey && (
                    <button
                      type="button"
                      onClick={() => onRemoveSceneMedia(selectedInspectorSceneIdx)}
                      className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Remove Media
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      await onUploadSceneMedia(selectedInspectorSceneIdx, f);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }
                  }}
                />

                {!currentSceneInspector.overrides?.media?.blobKey ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-lg border border-dashed border-[#2E3850] bg-[#0D1119] hover:bg-[#161C28] p-4 text-center space-y-1.5 cursor-pointer transition"
                  >
                    <Upload className="w-5 h-5 text-emerald-400 mx-auto" />
                    <div className="text-xs font-medium text-slate-200">Upload Image / Screenshot</div>
                    <p className="text-[10px] text-slate-400">PNG, JPG, WebP attached to Scene {selectedInspectorSceneIdx + 1}</p>
                  </button>
                ) : (
                  <div className="space-y-2 rounded border border-[#283146] bg-[#0D1119] p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-emerald-400 truncate">
                        {currentSceneInspector.overrides.media.filename || 'Attached image'}
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-indigo-400 hover:text-indigo-300 text-[10px]"
                      >
                        Replace
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Fit Mode</label>
                        <select
                          value={currentSceneInspector.overrides.media.fitMode || 'fullscreen'}
                          onChange={(e) =>
                            onUpdateSceneOverride(selectedInspectorSceneIdx, {
                              media: {
                                ...currentSceneInspector.overrides?.media,
                                fitMode: e.target.value as 'fullscreen' | 'pip' | 'split',
                              },
                            })
                          }
                          className="w-full mt-1 rounded border border-[#283146] bg-[#141925] px-2 py-1 text-xs text-slate-200 outline-none"
                        >
                          <option value="fullscreen">Fullscreen</option>
                          <option value="pip">PiP Card</option>
                          <option value="split">Split Screen</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400">Animation Style</label>
                        <select
                          value={currentSceneInspector.overrides.media.animationStyle || 'fade'}
                          onChange={(e) =>
                            onUpdateSceneOverride(selectedInspectorSceneIdx, {
                              media: {
                                ...currentSceneInspector.overrides?.media,
                                animationStyle: e.target.value as 'bounce' | 'slide' | 'fade' | 'zoom',
                              },
                            })
                          }
                          className="w-full mt-1 rounded border border-[#283146] bg-[#141925] px-2 py-1 text-xs text-slate-200 outline-none"
                        >
                          <option value="fade">Fade In</option>
                          <option value="zoom">Zoom In</option>
                          <option value="bounce">Bounce</option>
                          <option value="slide">Slide In</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Scale ({currentSceneInspector.overrides.media.scale ?? 1.0}×</label>
                        <input
                          type="number"
                          step={0.1}
                          min={0.5}
                          max={2.0}
                          value={currentSceneInspector.overrides.media.scale ?? 1.0}
                          onChange={(e) =>
                            onUpdateSceneOverride(selectedInspectorSceneIdx, {
                              media: {
                                ...currentSceneInspector.overrides?.media,
                                scale: parseFloat(e.target.value) || 1.0,
                              },
                            })
                          }
                          className="w-full mt-1 rounded border border-[#283146] bg-[#141925] px-2 py-1 text-xs font-mono text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">X Offset</label>
                        <input
                          type="number"
                          step={10}
                          min={-500}
                          max={500}
                          value={currentSceneInspector.overrides.media.xOffset ?? 0}
                          onChange={(e) =>
                            onUpdateSceneOverride(selectedInspectorSceneIdx, {
                              media: {
                                ...currentSceneInspector.overrides?.media,
                                xOffset: parseFloat(e.target.value) || 0,
                              },
                            })
                          }
                          className="w-full mt-1 rounded border border-[#283146] bg-[#141925] px-2 py-1 text-xs font-mono text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Opacity</label>
                        <input
                          type="number"
                          step={0.1}
                          min={0.1}
                          max={1.0}
                          value={currentSceneInspector.overrides.media.opacity ?? 1.0}
                          onChange={(e) =>
                            onUpdateSceneOverride(selectedInspectorSceneIdx, {
                              media: {
                                ...currentSceneInspector.overrides?.media,
                                opacity: parseFloat(e.target.value) || 1.0,
                              },
                            })
                          }
                          className="w-full mt-1 rounded border border-[#283146] bg-[#141925] px-2 py-1 text-xs font-mono text-slate-200"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Script & Explicit Auto-Tags */}
      {activeTab === 'script' && (
        <div className="flex-1 flex flex-col p-3 gap-2.5 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <FileText className="w-3.5 h-3.5 text-sky-400" />
              Timestamped Script &amp; SFX Tags
            </div>
            <button
              type="button"
              onClick={() => onReapplyScriptAutoMap(scriptDraft)}
              className="inline-flex items-center gap-1 rounded bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              Re-Map SFX
            </button>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Edit timestamps or add <span className="font-mono text-slate-300">[SFX: Whoosh]</span> hints, then click Re-Map SFX.
          </p>
          <textarea
            value={scriptDraft}
            onChange={(e) => setScriptDraft(e.target.value)}
            spellCheck={false}
            className="flex-1 w-full rounded-lg border border-[#252D40] bg-[#0B0E14] p-3 font-mono text-[11px] leading-relaxed text-slate-200 outline-none focus:border-indigo-500 resize-none"
          />
        </div>
      )}

      {/* Tab 4: Recorded 720p60 Outputs + Single-File HTML Export */}
      {activeTab === 'outputs' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          <div className="rounded-lg border border-indigo-500/30 bg-[#141925] p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white">Standalone HTML5 Player</div>
              <div className="text-[11px] text-slate-400">
                Single-file 9:16 stage with voiceover, SFX cues, themes &amp; scene tuner.
              </div>
            </div>
            <button
              type="button"
              onClick={onExportSingleHtml}
              data-testid="export-single-html-btn"
              className="inline-flex items-center gap-1.5 rounded bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1.5 text-[11px] font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Export HTML
            </button>
          </div>

          {recordedOutputs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#283146] p-6 text-center space-y-2">
              <Film className="w-6 h-6 text-slate-500 mx-auto" />
              <div className="text-xs font-medium text-slate-300">No 720p 60fps captures yet</div>
              <p className="text-[11px] text-slate-400">
                Click <strong className="text-white">Record 720p60</strong> in the top bar to render the canvas + audio.
              </p>
            </div>
          ) : (
            recordedOutputs.map((out) => (
              <div
                key={out.id}
                className="rounded-lg border border-[#242C3F] bg-[#141925] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{out.filename}</div>
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {out.width}×{out.height} · {out.fps}fps · {formatTime(out.duration, true)} · {(out.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDownloadOutput(out)}
                    className="inline-flex items-center gap-1.5 rounded bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Download
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </aside>
  );
};
