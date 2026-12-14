import React from 'react';
import {
  Clapperboard,
  Cloud,
  FolderKanban,
  Home,
  UserCircle2,
  Wrench,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/studio';

interface WorkspaceNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  driveConnected: boolean;
  onOpenDriveSettings: () => void;
  projectCount: number;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'tools', label: 'Tools', icon: Wrench },
  { id: 'content', label: 'Content', icon: Clapperboard },
  { id: 'profile', label: 'Profile', icon: UserCircle2 },
];

export const WorkspaceNav: React.FC<WorkspaceNavProps> = ({
  activeTab,
  onSelectTab,
  driveConnected,
  onOpenDriveSettings,
}) => {
  const isDarkStudio = activeTab === 'content';

  return (
    <>
      {/* Desktop Left Side Rail */}
      <aside
        aria-label="Main navigation"
        className={`hidden lg:flex w-[224px] shrink-0 flex-col justify-between border-r transition-colors ${
          isDarkStudio
            ? 'bg-[#0E121B] border-[#22293A] text-slate-300'
            : 'bg-white border-slate-200/90 text-slate-700'
        }`}
      >
        <div className="p-4 space-y-6">
          <div className="flex items-center gap-2.5 px-1.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
              RM
            </div>
            <div className="min-w-0">
              <div
                className={`font-display font-bold text-[13px] leading-tight whitespace-nowrap ${
                  isDarkStudio ? 'text-white' : 'text-slate-900'
                }`}
              >
                Reel · Motion Studio
              </div>
              <div
                className={`text-[11px] truncate ${
                  isDarkStudio ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                9:16 Motion &amp; Audio Studio
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  data-testid={`nav-desktop-${item.id}`}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                    active
                      ? isDarkStudio
                        ? 'bg-indigo-600 text-white'
                        : 'bg-emerald-50 text-emerald-800 font-semibold'
                      : isDarkStudio
                      ? 'text-slate-400 hover:bg-[#171E2E] hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4.5 h-4.5 shrink-0 ${
                      active
                        ? isDarkStudio
                          ? 'text-white'
                          : 'text-emerald-700'
                        : ''
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div
          className={`p-3 border-t ${
            isDarkStudio ? 'border-[#22293A]' : 'border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={onOpenDriveSettings}
            className={`w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
              isDarkStudio
                ? 'bg-[#151B28] hover:bg-[#1C2436] text-slate-200'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <Cloud
              className={`w-4 h-4 shrink-0 ${
                driveConnected ? 'text-emerald-500' : 'text-sky-500'
              }`}
            />
            <span className="truncate">
              {driveConnected ? 'Drive Connected' : 'Cloud Drive Setup'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Fixed Bottom Navigation Bar (<= 64px height) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t backdrop-blur-md grid grid-cols-5 items-center px-1 ${
          isDarkStudio
            ? 'bg-[#10141D]/95 border-[#22293A] text-slate-400'
            : 'bg-white/95 border-slate-200 text-slate-500'
        }`}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              data-testid={`nav-mobile-${item.id}`}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 transition cursor-pointer ${
                active
                  ? isDarkStudio
                    ? 'text-indigo-400 font-semibold'
                    : 'text-emerald-700 font-semibold'
                  : isDarkStudio
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] leading-none whitespace-nowrap truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
