import React, { useState } from 'react';
import { FileCode2, Film, Play, Sparkles, Upload, X } from 'lucide-react';
import {
  LEARNED_CONVENTIONS,
  REFERENCE_VIDEOS,
} from '../data/learnedReference';
import type { ReferenceVideoAsset, SfxCatalogItem } from '../types/studio';

interface ReferenceViewerModalProps {
  open: boolean;
  initialTab: 'html' | 'catalog' | 'video';
  selectedVideo: ReferenceVideoAsset | null;
  catalog: SfxCatalogItem[];
  onClose: () => void;
  onSelectVideo: (video: ReferenceVideoAsset) => void;
  onPreviewSfx: (key: string) => void;
  onUploadCustomSfx: (files: FileList) => void;
}

export const ReferenceViewerModal: React.FC<ReferenceViewerModalProps> = ({
  open,
  initialTab,
  selectedVideo,
  catalog,
  onClose,
  onSelectVideo,
  onPreviewSfx,
  onUploadCustomSfx,
}) => {
  const [tab, setTab] = useState<'html' | 'catalog' | 'video'>(initialTab);
  const [lastInitialTab, setLastInitialTab] = useState(initialTab);

  if (initialTab !== lastInitialTab) {
    setLastInitialTab(initialTab);
    setTab(initialTab);
  }

  if (!open) return null;

  const activeVideo = selectedVideo || REFERENCE_VIDEOS[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl border border-[#283146] bg-[#121620] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#22293A]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('catalog')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                tab === 'catalog'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-[#1B2232]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Learned SFX Catalog ({catalog.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('video')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                tab === 'video'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-[#1B2232]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              Reference Videos ({REFERENCE_VIDEOS.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('html')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                tab === 'html'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-[#1B2232]'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Learned HTML Conventions
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reference viewer"
            className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {tab === 'catalog' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-slate-400">
                  Learned from <span className="font-mono text-slate-200">tawba-reel-studio_sfx.html</span> and your 51-file SFX library. Ready for all future videos without re-uploading.
                </p>
                <label className="inline-flex items-center gap-1.5 rounded border border-[#283146] bg-[#181D29] hover:bg-[#232A3B] px-3 py-1.5 text-xs text-slate-200 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Add Extra Custom SFX
                  <input
                    type="file"
                    accept="audio/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) onUploadCustomSfx(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {catalog.map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#242C3F] bg-[#0C1018] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white truncate">{item.label}</span>
                        <span className="font-mono text-[10px] text-amber-300 uppercase">
                          {item.category}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {item.typicalUsage}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPreviewSfx(item.key)}
                      className="inline-flex items-center gap-1 rounded border border-[#2D364D] bg-[#181D29] hover:bg-[#232C42] px-2.5 py-1.5 text-[11px] text-slate-200 shrink-0 cursor-pointer"
                    >
                      <Play className="w-3 h-3 text-emerald-400" />
                      Play
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'video' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5 space-y-1.5">
                {REFERENCE_VIDEOS.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => onSelectVideo(vid)}
                    className={`w-full text-left rounded-lg border p-2.5 transition cursor-pointer ${
                      vid.id === activeVideo.id
                        ? 'border-indigo-500/60 bg-indigo-600/15 text-white'
                        : 'border-[#242C3F] bg-[#0C1018] text-slate-300 hover:bg-[#161B28]'
                    }`}
                  >
                    <div className="font-semibold truncate">{vid.title}</div>
                    <div className="text-[10px] font-mono text-indigo-300 uppercase mt-0.5">
                      Style: {vid.styleTag}
                    </div>
                  </button>
                ))}
              </div>

              <div className="md:col-span-7 rounded-lg border border-[#242C3F] bg-[#0C1018] p-3 space-y-3">
                <div className="flex justify-center bg-black rounded-lg overflow-hidden border border-[#1E2536]">
                  <video
                    key={activeVideo.url}
                    src={activeVideo.url}
                    controls
                    playsInline
                    className="max-h-[340px] w-auto aspect-[9/16]"
                  />
                </div>
                <div>
                  <div className="font-semibold text-white">{activeVideo.title}</div>
                  <p className="text-[11px] text-slate-400 mt-1">{activeVideo.pacingSummary}</p>
                  <ul className="mt-2 space-y-1 text-[11px] text-slate-300 list-disc list-inside">
                    {activeVideo.learnedTechniques.map((tech, i) => (
                      <li key={i}>{tech}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {tab === 'html' && (
            <div className="rounded-lg border border-[#242C3F] bg-[#0C1018] p-4 space-y-3">
              <div className="font-semibold text-sm text-white">
                Extracted Canvas &amp; Motion Rules
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded border border-[#1E2638] bg-[#121620] p-3">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Canvas &amp; Export</div>
                  <div className="text-slate-200 mt-1">{LEARNED_CONVENTIONS.canvasResolution}</div>
                </div>
                <div className="rounded border border-[#1E2638] bg-[#121620] p-3">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Scene Transition</div>
                  <div className="text-slate-200 mt-1">{LEARNED_CONVENTIONS.transitionDuration}</div>
                </div>
                <div className="rounded border border-[#1E2638] bg-[#121620] p-3">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Easing Functions</div>
                  <div className="text-slate-200 mt-1">{LEARNED_CONVENTIONS.easingFunctions}</div>
                </div>
                <div className="rounded border border-[#1E2638] bg-[#121620] p-3">
                  <div className="text-[10px] font-mono text-slate-400 uppercase">SFX Beat Timing</div>
                  <div className="text-slate-200 mt-1">{LEARNED_CONVENTIONS.sfxTimingPattern}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
