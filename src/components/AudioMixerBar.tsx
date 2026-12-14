import React from 'react';
import { Mic, Music2, Upload, Volume2, VolumeX } from 'lucide-react';
import type { AudioMixState } from '../types/studio';

interface AudioMixerBarProps {
  mix: AudioMixState;
  voiceoverName: string;
  readySfxCount: number;
  totalSfxCount: number;
  onChangeMix: (next: AudioMixState) => void;
  onUploadVoiceover: (file: File) => void;
  onUploadSfxFiles: (files: FileList) => void;
}

export const AudioMixerBar: React.FC<AudioMixerBarProps> = ({
  mix,
  voiceoverName,
  readySfxCount,
  totalSfxCount,
  onChangeMix,
  onUploadVoiceover,
  onUploadSfxFiles,
}) => {
  return (
    <div className="border-t border-[#22293A] bg-[#0E121B] px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
      {/* 1. Master Audio */}
      <div className="flex items-center gap-2 flex-1 min-w-[210px]">
        <button
          type="button"
          onClick={() => onChangeMix({ ...mix, masterMuted: !mix.masterMuted })}
          data-testid="mute-master-btn"
          className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium border transition whitespace-nowrap shrink-0 cursor-pointer ${
            mix.masterMuted
              ? 'border-red-500/40 bg-red-500/15 text-red-300'
              : 'border-[#283146] bg-[#181D29] text-slate-200 hover:bg-[#202738]'
          }`}
        >
          {mix.masterMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-indigo-400" />}
          Master
        </button>
        <input
          type="range"
          aria-label="Master volume"
          min={0}
          max={1}
          step={0.02}
          value={mix.masterMuted ? 0 : mix.masterVolume}
          onChange={(e) =>
            onChangeMix({
              ...mix,
              masterMuted: false,
              masterVolume: parseFloat(e.target.value),
            })
          }
          className="flex-1 min-w-[44px] accent-indigo-500 cursor-pointer h-1.5"
        />
        <span className="w-8 text-right font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
          {Math.round((mix.masterMuted ? 0 : mix.masterVolume) * 100)}%
        </span>
      </div>

      {/* 2. Voiceover Track */}
      <div className="flex items-center gap-2 flex-1 min-w-[210px]">
        <button
          type="button"
          onClick={() => onChangeMix({ ...mix, voiceMuted: !mix.voiceMuted })}
          data-testid="mute-voice-btn"
          className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium border transition whitespace-nowrap shrink-0 cursor-pointer ${
            mix.voiceMuted
              ? 'border-red-500/40 bg-red-500/15 text-red-300'
              : 'border-[#283146] bg-[#181D29] text-slate-200 hover:bg-[#202738]'
          }`}
        >
          <Mic className={`w-3.5 h-3.5 ${mix.voiceMuted ? 'text-red-300' : 'text-emerald-400'}`} />
          Voice
        </button>
        <input
          type="range"
          aria-label="Voiceover volume"
          min={0}
          max={1}
          step={0.02}
          value={mix.voiceMuted ? 0 : mix.voiceVolume}
          onChange={(e) =>
            onChangeMix({
              ...mix,
              voiceMuted: false,
              voiceVolume: parseFloat(e.target.value),
            })
          }
          className="flex-1 min-w-[44px] accent-emerald-500 cursor-pointer h-1.5"
        />
        <label
          title={`Current voiceover: ${voiceoverName}`}
          className="inline-flex items-center gap-1 rounded border border-[#283146] bg-[#181D29] hover:bg-[#202738] px-2 py-1 text-[11px] text-slate-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload className="w-3 h-3" />
          Swap
          <input
            type="file"
            accept="audio/*,video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUploadVoiceover(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {/* 3. SFX Track */}
      <div className="flex items-center gap-2 flex-1 min-w-[230px]">
        <button
          type="button"
          onClick={() => onChangeMix({ ...mix, sfxMuted: !mix.sfxMuted })}
          data-testid="mute-sfx-btn"
          className={`inline-flex items-center gap-1.5 rounded px-2 py-1 font-medium border transition whitespace-nowrap shrink-0 cursor-pointer ${
            mix.sfxMuted
              ? 'border-red-500/40 bg-red-500/15 text-red-300'
              : 'border-[#283146] bg-[#181D29] text-slate-200 hover:bg-[#202738]'
          }`}
        >
          <Music2 className={`w-3.5 h-3.5 ${mix.sfxMuted ? 'text-red-300' : 'text-amber-400'}`} />
          SFX
        </button>
        <input
          type="range"
          aria-label="SFX volume"
          min={0}
          max={1}
          step={0.02}
          value={mix.sfxMuted ? 0 : mix.sfxVolume}
          onChange={(e) =>
            onChangeMix({
              ...mix,
              sfxMuted: false,
              sfxVolume: parseFloat(e.target.value),
            })
          }
          className="flex-1 min-w-[44px] accent-amber-500 cursor-pointer h-1.5"
        />
        <span
          data-testid="sfx-ready-count"
          className="font-mono text-[10px] text-slate-400 tabular-nums whitespace-nowrap shrink-0"
        >
          {readySfxCount}/{totalSfxCount} ready
        </span>
        <label
          title="Load extra SFX audio files"
          className="inline-flex items-center gap-1 rounded border border-[#283146] bg-[#181D29] hover:bg-[#202738] px-1.5 py-1 text-[10px] text-slate-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload className="w-3 h-3" />
          +SFX
          <input
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onUploadSfxFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>
    </div>
  );
};
