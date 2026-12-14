import React from 'react';
import { Plus } from 'lucide-react';
import type { FolderColorTone } from '../types/studio';

const TONE_MAP: Record<
  FolderColorTone,
  {
    bg: string;
    tabAccent: string;
    iconBg: string;
    iconText: string;
    ring: string;
  }
> = {
  mint: {
    bg: 'bg-gradient-to-br from-[#EAF7F0] via-[#DDF3E7] to-[#C2E6D2]',
    tabAccent: 'bg-[#94CFAF]',
    iconBg: 'bg-emerald-700/10',
    iconText: 'text-emerald-800',
    ring: 'hover:ring-emerald-500/40',
  },
  sky: {
    bg: 'bg-gradient-to-br from-[#EDF6FF] via-[#D9EEFF] to-[#B6DFFF]',
    tabAccent: 'bg-[#8CC3F5]',
    iconBg: 'bg-sky-700/10',
    iconText: 'text-sky-800',
    ring: 'hover:ring-sky-500/40',
  },
  lavender: {
    bg: 'bg-gradient-to-br from-[#F7EEFF] via-[#EFE0FD] to-[#DEC3FA]',
    tabAccent: 'bg-[#C49CF0]',
    iconBg: 'bg-purple-700/10',
    iconText: 'text-purple-800',
    ring: 'hover:ring-purple-500/40',
  },
  periwinkle: {
    bg: 'bg-gradient-to-br from-[#EEF2FF] via-[#DEE6FF] to-[#C2D0FF]',
    tabAccent: 'bg-[#96ADFA]',
    iconBg: 'bg-indigo-700/10',
    iconText: 'text-indigo-800',
    ring: 'hover:ring-indigo-500/40',
  },
  amber: {
    bg: 'bg-gradient-to-br from-[#FFF6DF] via-[#FDECC1] to-[#F7D783]',
    tabAccent: 'bg-[#E5B84B]',
    iconBg: 'bg-amber-800/10',
    iconText: 'text-amber-900',
    ring: 'hover:ring-amber-500/40',
  },
};

interface FolderTileCardProps {
  title: string;
  subtitle?: string;
  fileCount: number;
  tone: FolderColorTone;
  icon: React.ReactNode;
  onClick: () => void;
  testId?: string;
  actionButton?: React.ReactNode;
}

export const FolderTileCard: React.FC<FolderTileCardProps> = ({
  title,
  subtitle,
  fileCount,
  tone,
  icon,
  onClick,
  testId,
  actionButton,
}) => {
  const style = TONE_MAP[tone];

  return (
    <div
      className={`group relative rounded-2xl ${style.bg} p-5 min-h-[172px] flex flex-col justify-between shadow-sm ring-1 ring-slate-900/5 ${style.ring} transition-transform duration-150 hover:-translate-y-0.5`}
    >
      {/* Top-right file-manager folder tab cutout motif matching reference layout */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 w-[44%] h-4 overflow-hidden rounded-tr-2xl"
      >
        <div className={`w-full h-1.5 ${style.tabAccent} opacity-55`} />
        <div className="mt-0.5 mr-2 ml-3 h-2.5 rounded-sm bg-white/85" />
      </div>

      {/* Main clickable folder button covers tile seamlessly */}
      <button
        type="button"
        onClick={onClick}
        data-testid={testId}
        className="text-left flex-1 flex flex-col justify-between w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl"
      >
        <div className="flex items-start justify-between gap-2 pt-2">
          <div
            className={`w-11 h-11 rounded-xl ${style.iconBg} ${style.iconText} flex items-center justify-center shrink-0`}
          >
            {icon}
          </div>
        </div>

        <div className={`mt-5 ${actionButton ? 'pr-9' : ''}`}>
          <div className="font-display font-bold text-lg text-slate-900 leading-snug">
            {title}
          </div>
          {subtitle && (
            <div className="text-xs text-slate-600 mt-0.5 leading-snug">{subtitle}</div>
          )}
          <div className="text-xs font-medium text-slate-600 mt-1 tabular-nums">
            {fileCount} {fileCount === 1 ? 'file' : 'files'}
          </div>
        </div>
      </button>

      {actionButton && (
        <div className="absolute bottom-4 right-4 z-10">{actionButton}</div>
      )}
    </div>
  );
};

interface AddFolderDashedCardProps {
  title: string;
  hint: string;
  onClick: () => void;
  testId?: string;
}

export const AddFolderDashedCard: React.FC<AddFolderDashedCardProps> = ({
  title,
  hint,
  onClick,
  testId,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="group relative rounded-2xl border-2 border-dashed border-emerald-600/40 bg-white/80 hover:bg-emerald-50/50 hover:border-emerald-600/70 p-5 min-h-[172px] flex flex-col justify-between text-left transition duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
    >
      <div>
        <div className="font-display font-semibold text-base text-emerald-700">
          {title}
        </div>
        <div className="text-xs text-slate-500 mt-1 max-w-[16ch] leading-relaxed">
          {hint}
        </div>
      </div>

      <div className="flex justify-end mt-4">
        <span className="w-11 h-11 rounded-full bg-emerald-600 group-hover:bg-emerald-700 text-white flex items-center justify-center shadow-sm transition-transform duration-150 group-hover:scale-105">
          <Plus className="w-5 h-5" />
        </span>
      </div>
    </button>
  );
};
