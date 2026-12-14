import React, { useState } from 'react';
import {
  Crosshair,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import type { BgMode, SceneBlock } from '../types/studio';
import { formatTime } from '../utils/timelineMath';

interface StagePlayerProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  scenes: SceneBlock[];
  activeSceneIdx: number;
  currentTime: number;
  totalDuration: number;
  playing: boolean;
  speed: number;
  bgMode: BgMode;
  isRecording: boolean;
  recordingSeconds: number;
  fullscreenStage: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  onSeek: (time: number) => void;
  onChangeSpeed: (speed: number) => void;
  onChangeBgMode: (mode: BgMode) => void;
  onToggleFullscreenStage: () => void;
  onUpdateSceneBoundary: (sceneIdx: number, field: 'start' | 'end', value: number) => void;
  onResetSceneTimings: () => void;
}

export const StagePlayer: React.FC<StagePlayerProps> = ({
  canvasRef,
  scenes,
  activeSceneIdx,
  currentTime,
  totalDuration,
  playing,
  speed,
  bgMode,
  isRecording,
  recordingSeconds,
  fullscreenStage,
  onTogglePlay,
  onReset,
  onSeek,
  onChangeSpeed,
  onChangeBgMode,
  onToggleFullscreenStage,
  onUpdateSceneBoundary,
  onResetSceneTimings,
}) => {
  const [showTuner, setShowTuner] = useState(false);

  return (
    <section
      className={`flex flex-col bg-[#0B0E14] ${
        fullscreenStage
          ? 'fixed inset-0 z-50 bg-black p-4 justify-center items-center'
          : 'shrink-0 xl:shrink xl:flex-1 xl:min-h-0'
      }`}
    >
      {/* Responsive 9:16 Stage Frame */}
      <div className="relative h-[380px] sm:h-[440px] xl:h-auto xl:flex-1 xl:min-h-[300px] w-full flex items-center justify-center p-3 overflow-hidden bg-[#080A0F]">
        <div
          className="relative h-full max-h-[540px] lg:max-h-[580px] aspect-[9/16] rounded-xl overflow-hidden border border-[#232A3B] bg-black shadow-2xl flex items-center justify-center"
          onDoubleClick={onToggleFullscreenStage}
          title="Double-click to toggle clean stage view"
        >
          <canvas
            ref={canvasRef}
            width={1080}
            height={1920}
            data-testid="stage-canvas"
            className="w-full h-full object-contain block"
          />

          {isRecording && (
            <div className="absolute top-3 left-3 flex items-center gap-2 rounded-md bg-red-600/90 px-2.5 py-1 text-[11px] font-mono font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
              REC 720p60 · {formatTime(recordingSeconds, true)}
            </div>
          )}

          {fullscreenStage && (
            <button
              type="button"
              onClick={onToggleFullscreenStage}
              className="absolute top-3 right-3 rounded-md bg-black/75 border border-white/20 px-2.5 py-1.5 text-xs text-white hover:bg-black cursor-pointer"
            >
              <Minimize2 className="w-4 h-4 inline mr-1" />
              Exit Stage
            </button>
          )}
        </div>
      </div>

      {/* Transport + Scrubber + Scene Chips */}
      {!fullscreenStage && (
        <div className="border-t border-[#22293A] bg-[#121620] px-4 py-2.5 space-y-2">
          {/* Row 1: Primary Transport */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              data-testid="master-play-btn"
              className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              onClick={onReset}
              data-testid="master-reset-btn"
              title="Reset to 0:00"
              className="inline-flex items-center gap-1 rounded-md border border-[#283146] bg-[#181D29] hover:bg-[#202738] px-2.5 py-1.5 text-xs text-slate-200 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            <span
              data-testid="time-display"
              className="font-mono text-xs text-slate-200 tabular-nums px-1.5 whitespace-nowrap shrink-0"
            >
              {formatTime(currentTime, true)} / {formatTime(totalDuration, true)}
            </span>

            <input
              type="range"
              aria-label="Timeline scrubber"
              min={0}
              max={Math.max(0.1, totalDuration)}
              step={0.01}
              value={Math.min(currentTime, totalDuration)}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              data-testid="timeline-scrubber"
              className="flex-1 min-w-[140px] accent-indigo-500 cursor-pointer h-1.5"
            />

            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(e) => onChangeSpeed(parseFloat(e.target.value))}
              data-testid="speed-select"
              className="rounded-md border border-[#283146] bg-[#181D29] px-2 py-1 text-xs font-mono text-slate-200 outline-none cursor-pointer"
            >
              <option value={0.5}>0.5×</option>
              <option value={0.75}>0.75×</option>
              <option value={1}>1×</option>
              <option value={1.25}>1.25×</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2×</option>
            </select>

            <select
              aria-label="Stage background mode"
              value={bgMode}
              onChange={(e) => onChangeBgMode(e.target.value as BgMode)}
              data-testid="bg-mode-select"
              className="rounded-md border border-[#283146] bg-[#181D29] px-2 py-1 text-xs text-slate-200 outline-none cursor-pointer"
            >
              <option value="scene">Scene Theme</option>
              <option value="black">Pure Black</option>
              <option value="green">Chroma Green</option>
            </select>

            <button
              type="button"
              onClick={onToggleFullscreenStage}
              title="Clean Stage Preview"
              className="p-1.5 rounded-md border border-[#283146] bg-[#181D29] hover:bg-[#202738] text-slate-300 hover:text-white cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Row 2: Scene Jump Chips + Fine-Tune Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1">
              {scenes.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSeek(sc.start)}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium transition whitespace-nowrap cursor-pointer ${
                    idx === activeSceneIdx
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[#181D29] text-slate-400 hover:text-slate-100 border border-[#262E42]'
                  }`}
                >
                  S{idx + 1} · {formatTime(sc.start)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowTuner((v) => !v)}
              data-testid="toggle-scene-tuner-btn"
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium border transition whitespace-nowrap shrink-0 cursor-pointer ${
                showTuner
                  ? 'border-indigo-500/60 bg-indigo-600/20 text-indigo-300'
                  : 'border-[#283146] bg-[#181D29] text-slate-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              Scene Timings
            </button>
          </div>

          {/* Collapsible Scene Start/End Fine-Tuner */}
          {showTuner && (
            <div className="mt-2 rounded-lg border border-[#252D40] bg-[#0F131C] p-2.5 space-y-1.5 max-h-44 overflow-y-auto">
              <div className="flex items-center justify-between pb-1 border-b border-[#1E2536]">
                <span className="text-[11px] font-medium text-slate-300">
                  Fine-Tune Scene Boundaries (seconds)
                </span>
                <button
                  type="button"
                  onClick={onResetSceneTimings}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  Reset defaults
                </button>
              </div>
              {scenes.map((sc, idx) => (
                <div
                  key={sc.id}
                  className="flex flex-wrap items-center gap-2 text-[11px] py-0.5"
                >
                  <span className="w-16 font-mono text-slate-400 shrink-0">Scene {idx + 1}</span>
                  <span className="flex-1 truncate text-slate-300 min-w-[100px]">{sc.title}</span>
                  <input
                    type="number"
                    step={0.05}
                    disabled={idx === 0}
                    value={Number(sc.start.toFixed(2))}
                    onChange={(e) =>
                      onUpdateSceneBoundary(idx, 'start', parseFloat(e.target.value))
                    }
                    aria-label={`Scene ${idx + 1} start`}
                    className="w-16 rounded border border-[#283146] bg-[#161B26] px-1.5 py-0.5 font-mono text-slate-200 disabled:opacity-40 tabular-nums"
                  />
                  <span className="text-slate-500">→</span>
                  <input
                    type="number"
                    step={0.05}
                    disabled={idx === scenes.length - 1}
                    value={Number(sc.end.toFixed(2))}
                    onChange={(e) =>
                      onUpdateSceneBoundary(idx, 'end', parseFloat(e.target.value))
                    }
                    aria-label={`Scene ${idx + 1} end`}
                    className="w-16 rounded border border-[#283146] bg-[#161B26] px-1.5 py-0.5 font-mono text-slate-200 disabled:opacity-40 tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onUpdateSceneBoundary(idx, 'start', currentTime)}
                    title="Snap scene start to current playhead"
                    className="inline-flex items-center gap-1 rounded border border-[#283146] bg-[#181D29] hover:bg-[#232A3B] px-1.5 py-0.5 text-[10px] text-slate-300 disabled:opacity-40 cursor-pointer"
                  >
                    <Crosshair className="w-3 h-3" />
                    Now
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
