import React from 'react';
import { Database, ExternalLink, Hammer, MonitorUp, Moon, Sun, Swords } from 'lucide-react';
import type { MainTab } from '../types';

interface HeaderProps {
  activeTab: MainTab;
  onTabChange: (tab: MainTab) => void;
  patch: string;
  season: number;
  theme: 'dark' | 'light';
  onToggleTheme: (next: 'dark' | 'light') => void;
  onOpenDataSource: () => void;
  onOpenSummoner: () => void;
  onOpenItemSheet: () => void;
  onOpenFloating: () => void;
  isFloatingActive: boolean;
  isSyncing: boolean;
}

const NAV_TABS: { id: MainTab; label: string }[] = [
  { id: 'opening', label: '2-1 開局' },
  { id: 'transition-squads', label: '過渡小隊' },
  { id: 'transition-units', label: '過渡單卡' },
  { id: 'opening-guide', label: '開局攻略' },
  { id: 'economy-rhythm', label: '經濟節奏' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  patch,
  season,
  theme,
  onToggleTheme,
  onOpenDataSource,
  onOpenSummoner,
  onOpenItemSheet,
  onOpenFloating,
  isFloatingActive,
  isSyncing,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 backdrop-blur-md">
      <div className="flex h-13 items-center justify-between px-4 gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-sm shadow-orange-500/30">
            <Swords className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-bold tracking-wide text-[var(--text-primary)]">
              戰棋工具
            </span>
            <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-orange-400 border border-orange-500/25">
              S{season} · {patch}
            </span>
          </div>
        </div>

        {/* Top Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto">
          {NAV_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--bg-panel)] font-semibold shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenItemSheet}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition cursor-pointer"
            title="S19 散件合成圖鑑與成裝速查"
          >
            <Hammer className="h-3.5 w-3.5 text-orange-400" />
            <span className="hidden sm:inline">裝備表</span>
          </button>

          <button
            onClick={onOpenDataSource}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition cursor-pointer"
            title="檢視與更新 OP.GG 韓服／台服數據"
          >
            <Database className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-orange-400' : 'text-emerald-400'}`} />
            <span className="hidden sm:inline">資料來源</span>
          </button>

          <button
            onClick={onOpenSummoner}
            className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)] transition cursor-pointer"
            title="綁定個人 Riot ID 查詢 OP.GG 戰績"
          >
            <span>我的戰績</span>
            <ExternalLink className="h-3 w-3 opacity-75" />
          </button>

          <button
            onClick={onOpenFloating}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
              isFloatingActive
                ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
            }`}
            title="開啟置頂精簡浮窗（需搭配遊戲無邊界視窗）"
          >
            <MonitorUp className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isFloatingActive ? '浮窗開啟中' : '開浮窗'}</span>
          </button>

          {/* Theme Switcher */}
          <div className="flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-app)] p-0.5 text-[10px] font-semibold">
            <button
              onClick={() => onToggleTheme('light')}
              className={`flex items-center gap-1 rounded px-2 py-1 transition cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sun className="h-3 w-3" />
              <span className="hidden lg:inline">淺色</span>
            </button>
            <button
              onClick={() => onToggleTheme('dark')}
              className={`flex items-center gap-1 rounded px-2 py-1 transition cursor-pointer ${
                theme === 'dark'
                  ? 'bg-zinc-800 text-white shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Moon className="h-3 w-3" />
              <span className="hidden lg:inline">深色</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex md:hidden items-center gap-1 overflow-x-auto px-3 pb-2">
        {NAV_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[var(--text-primary)] text-[var(--bg-panel)] font-semibold'
                  : 'text-[var(--text-secondary)] bg-[var(--bg-elevated)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
