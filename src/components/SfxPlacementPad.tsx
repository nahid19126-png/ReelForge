import React, { useRef, useState } from 'react';
import {
  CloudUpload,
  Download,
  FileCode2,
  FileText,
  Film,
  GripVertical,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  RecordedOutput,
  SceneBlock,
  SfxCatalogItem,
  SfxCue,
} from '../types/studio';
import { formatTime, formatTimePrecise } from '../utils/timelineMath';

interface SfxPlacementPadProps {
  activeTab: 'pad' | 'script' | 'outputs';
  onChangeTab: (tab: 'pad' | 'script' | 'outputs') => void;
  scenes: SceneBlock[];
  sfxCues: SfxCue[];
  catalog: SfxCatalogItem[];
  currentTime: number;
  totalDuration: number;
  rawScript: string;
  recordedOutputs: RecordedOutput[];
  driveConnected: boolean;
  onSeek: (time: number) => void;
  onShiftCue: (cueId: string, newTime: number) => void;
  onUpdateCue: (cueId: string, patch: Partial<SfxCue>) => void;
  onDeleteCue: (cueId: string) => void;
  onAddCue: (sfxKey: string, timestamp: number) => void;
  onPreviewSfx: (sfxKey: string, volume?: number) => void;
  onReapplyScriptAutoMap: (updatedScript: string) => void;
  onDownloadOutput: (output: RecordedOutput) => void;
  onUploadOutputToDrive: (output: RecordedOutput) => void;
  onExportSingleHtml: () => void;
}

const SCENE_COLORS = [
  'bg-indigo-500/20 border-indigo-400/40 text-indigo-200',
  'bg-emerald-500/20 border-emerald-400/40 text-emerald-200',
  'bg-sky-500/20 border-sky-400/40 text-sky-200',
  'bg-amber-500/20 border-amber-400/40 text-amber-200',
  'bg-rose-500/20 border-rose-400/40 text-rose-200',
  'bg-violet-500/20 border-violet-400/40 text-violet-200',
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
  sfxCues,
  catalog,
  currentTime,
  totalDuration,
  rawScript,
  recordedOutputs,
  driveConnected,
  onSeek,
  onShiftCue,
  onUpdateCue,
  onDeleteCue,
  onAddCue,
  onPreviewSfx,
  onReapplyScriptAutoMap,
  onDownloadOutput,
  onUploadOutputToDrive,
  onExportSingleHtml,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [selectedCueId, setSelectedCueId] = useState<string | null>(sfxCues[0]?.id ?? null);
  const [addSfxKey, setAddSfxKey] = useState<string>(catalog[0]?.key ?? 'Whoosh.mp3');
  const [draggingCueId, setDraggingCueId] = useState<string | null>(null);
  const [scriptDraft, setScriptDraft] = useState<string>(rawScript);
  const [lastSyncedRawScript, setLastSyncedRawScript] = useState<string>(rawScript);

  if (rawScript !== lastSyncedRawScript) {
    setLastSyncedRawScript(rawScript);
    setScriptDraft(rawScript);
  }

  const selectedCue = sfxCues.find((c) => c.id === selectedCueId) ?? sfxCues[0] ?? null;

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

  const handleMarkerPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    cue: SfxCue
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedCueId(cue.id);
    setDraggingCueId(cue.id);
  };

  const handleMarkerPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    cue: SfxCue
  ) => {
    if (draggingCueId !== cue.id) return;
    const newTime = clientXToTime(e.clientX);
    onShiftCue(cue.id, newTime);
  };

  const handleMarkerPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    cue: SfxCue
  ) => {
    if (draggingCueId === cue.id) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      setDraggingCueId(null);
    }
  };

  const catalogMap = new Map(catalog.map((c) => [c.key, c]));
  const playheadPct = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  return (
    <aside className="w-full xl:w-[440px] shrink-0 border-t xl:border-t-0 xl:border-l border-[#22293A] bg-[#10141D] flex flex-col min-h-[460px] xl:min-h-0 xl:h-full">
      {/* Header Tabs */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#22293A] bg-[#121620]">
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
            SFX Placement Pad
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
            Script & Tags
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
          {/* Add SFX at Playhead Bar */}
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

          {/* Draggable Timeline Track */}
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
              {/* Scene Segments Layer */}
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
                      S{idx + 1} · {sc.title}
                    </div>
                  );
                })}
              </div>

              {/* Draggable SFX Markers Layer */}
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
                      onPointerDown={(e) => handleMarkerPointerDown(e, cue)}
                      onPointerMove={(e) => handleMarkerPointerMove(e, cue)}
                      onPointerUp={(e) => handleMarkerPointerUp(e, cue)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCueId(cue.id);
                        onSeek(cue.timestamp);
                        onPreviewSfx(cue.sfxKey, cue.volume);
                      }}
                      style={{ left: `${pct}%`, top: `${laneTop}px` }}
                      title={`${cue.sfxKey} @ ${formatTimePrecise(cue.timestamp)} — Drag left/right`}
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

              {/* Synced Playhead */}
              <div
                style={{ left: `${playheadPct}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-indigo-400 pointer-events-none z-40"
              >
                <div className="w-2.5 h-2.5 -ml-[4px] bg-indigo-400 rotate-45 -mt-1" />
              </div>
            </div>
          </div>

          {/* Selected Cue Inspector */}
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
                    title="Delete this SFX cue"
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

          {/* Cue List Table */}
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
                      title="Preview sound"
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
                      title="Delete marker"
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

      {/* Tab 2: Script & Explicit Auto-Tags */}
      {activeTab === 'script' && (
        <div className="flex-1 flex flex-col p-3 gap-2.5 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <FileText className="w-3.5 h-3.5 text-sky-400" />
              Timestamped Script & SFX Tags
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
            Edit timestamps or add <span className="font-mono text-slate-300">[SFX: Whoosh]</span>{' '}
            hints, then click Re-Map SFX to regenerate scene timings and cues automatically.
          </p>
          <textarea
            value={scriptDraft}
            onChange={(e) => setScriptDraft(e.target.value)}
            spellCheck={false}
            className="flex-1 w-full rounded-lg border border-[#252D40] bg-[#0B0E14] p-3 font-mono text-[11px] leading-relaxed text-slate-200 outline-none focus:border-indigo-500 resize-none"
          />
        </div>
      )}

      {/* Tab 3: Recorded 720p60 Outputs + Single-File HTML Export */}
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
                Click <strong className="text-white">Record 720p60</strong> in the top bar to render
                the 9:16 canvas + Voiceover + SFX into a downloadable video file.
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
                      {out.width}×{out.height} · {out.fps}fps · {formatTime(out.duration, true)} ·{' '}
                      {(out.sizeBytes / (1024 * 1024)).toFixed(2)} MB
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
                  <button
                    type="button"
                    onClick={() => onUploadOutputToDrive(out)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#2E3850] bg-[#1A2132] hover:bg-[#232C42] px-2.5 py-1 text-[11px] text-slate-200 cursor-pointer"
                  >
                    <CloudUpload className="w-3 h-3 text-sky-400" />
                    {out.driveFileId
                      ? 'Saved to Drive'
                      : driveConnected
                        ? 'Save to Drive'
                        : 'Connect Drive'}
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
