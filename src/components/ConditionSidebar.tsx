import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Plus, Search, X } from 'lucide-react';
import type {
  ChampionInfo,
  ComponentInfo,
  ConditionState,
  ConditionTab,
  OpeningSituation,
  TraitInfo,
} from '../types';
import { getCostBorderClass } from '../utils/matchEngine';

interface ConditionSidebarProps {
  traits: TraitInfo[];
  champions: ChampionInfo[];
  components: ComponentInfo[];
  season: number;
  conditions: ConditionState;
  onToggleEmblem: (traitKey: string) => void;
  onToggleChampion: (champKey: string) => void;
  onAddComponent: (compKey: string) => void;
  onRemoveComponent: (compKey: string) => void;
  onToggleSituation: (sit: OpeningSituation) => void;
  activeSubTab: ConditionTab;
  onSubTabChange: (tab: ConditionTab) => void;
}

const SITUATION_OPTIONS: { id: OpeningSituation; label: string; hint: string }[] = [
  { id: 'econ', label: '經濟開局', hint: '加權速八／速九營運陣容' },
  { id: 'winstreak', label: '連勝高血', hint: '優先推薦高上限營運體系' },
  { id: 'losestreak', label: '連敗賣血', hint: '提高二費／低費追三權重' },
  { id: 'prismatic', label: '稜彩海克斯', hint: '偏好高上限頂級評級陣容' },
  { id: 'double_emblem', label: '雙重轉職', hint: '額外加分可開多羈絆體系' },
];

export const ConditionSidebar: React.FC<ConditionSidebarProps> = ({
  traits,
  champions,
  components,
  season,
  conditions,
  onToggleEmblem,
  onToggleChampion,
  onAddComponent,
  onRemoveComponent,
  onToggleSituation,
  activeSubTab,
  onSubTabChange,
}) => {
  const [query, setQuery] = useState('');
  const [costFilter, setCostFilter] = useState<number | 'all'>('all');
  const [situationsOpen, setSituationsOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  // Hotkey "/" focuses search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        setQuery('');
        searchRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredTraits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return traits;
    return traits.filter(
      (t) => t.name.toLowerCase().includes(q) || t.key.toLowerCase().includes(q)
    );
  }, [traits, query]);

  const filteredChampions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return champions.filter((c) => {
      if (costFilter !== 'all' && c.cost !== costFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.traits.some((t) => t.name.toLowerCase().includes(q))
      );
    });
  }, [champions, query, costFilter]);

  const filteredComponents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return components;
    return components.filter((c) => c.name.toLowerCase().includes(q));
  }, [components, query]);

  const componentCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const key of conditions.components) {
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [conditions.components]);

  const placeholderText =
    activeSubTab === 'emblems'
      ? '找徽章'
      : activeSubTab === 'champions'
      ? '找棋子或羈絆'
      : '找散件';

  return (
    <aside className="w-full lg:w-[295px] xl:w-[310px] shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
        <h2 className="text-[15px] font-bold tracking-wide text-[var(--text-primary)]">
          開局條件
        </h2>
        <span className="text-xs font-semibold text-[var(--text-muted)]">S{season}</span>
      </div>

      {/* Search Bar */}
      <div className="px-3.5 pb-2.5">
        <div className="relative flex items-center">
          <Search className="absolute left-3 h-3.5 w-3.5 text-[var(--text-muted)] pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholderText}
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] pl-8 pr-8 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-orange-500/70 transition"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              title="清除搜尋"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="absolute right-2.5 rounded border border-[var(--border-subtle)] px-1.5 py-0.2 text-[10px] text-[var(--text-muted)] font-mono">
              /
            </span>
          )}
        </div>
      </div>

      {/* 3 Tabs: 徽章 / 棋子 / 散件 */}
      <div className="px-3.5 pb-2.5">
        <div className="grid grid-cols-3 rounded-lg bg-[var(--bg-app)] p-1 border border-[var(--border-subtle)]">
          <button
            onClick={() => onSubTabChange('emblems')}
            className={`rounded-md py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeSubTab === 'emblems'
                ? 'bg-[var(--text-primary)] text-[var(--bg-panel)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            徽章 {conditions.emblems.length}/3
          </button>
          <button
            onClick={() => onSubTabChange('champions')}
            className={`rounded-md py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeSubTab === 'champions'
                ? 'bg-[var(--text-primary)] text-[var(--bg-panel)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            棋子 {conditions.champions.length}/6
          </button>
          <button
            onClick={() => onSubTabChange('components')}
            className={`rounded-md py-1.5 text-xs font-semibold transition cursor-pointer ${
              activeSubTab === 'components'
                ? 'bg-[var(--text-primary)] text-[var(--bg-panel)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            散件 {conditions.components.length}/6
          </button>
        </div>
      </div>

      {/* Cost Filter for Champions */}
      {activeSubTab === 'champions' && (
        <div className="px-3.5 pb-2 flex items-center gap-1">
          {(['all', 1, 2, 3, 4, 5] as const).map((cost) => (
            <button
              key={String(cost)}
              onClick={() => setCostFilter(cost)}
              className={`flex-1 rounded py-1 text-[11px] font-semibold border transition cursor-pointer ${
                costFilter === cost
                  ? 'border-orange-500/70 bg-orange-500/15 text-orange-400'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cost === 'all' ? '全部' : `${cost}費`}
            </button>
          ))}
        </div>
      )}

      {/* Condition Grid */}
      <div className="flex-1 overflow-y-auto px-3.5 pb-3 max-h-[420px] lg:max-h-[calc(100vh-260px)]">
        {activeSubTab === 'emblems' && (
          <div className="grid grid-cols-3 gap-2">
            {filteredTraits.map((trait) => {
              const selected = conditions.emblems.includes(trait.key);
              const disabled = !selected && conditions.emblems.length >= 3;
              return (
                <button
                  key={trait.key}
                  onClick={() => onToggleEmblem(trait.key)}
                  disabled={disabled}
                  title={trait.description || trait.name}
                  className={`relative flex flex-col items-center justify-center rounded-lg border p-2 transition cursor-pointer ${
                    selected
                      ? 'border-orange-500 bg-orange-500/15 text-[var(--text-primary)] shadow-sm shadow-orange-500/10'
                      : disabled
                      ? 'border-[var(--border-subtle)] opacity-40 cursor-not-allowed'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {selected && (
                    <span className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-orange-500 text-white">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900/70 p-1.5 mb-1.5 border border-white/10">
                    <img
                      src={trait.imageUrl}
                      alt={trait.name}
                      className="h-full w-full object-contain brightness-125"
                      loading="lazy"
                    />
                  </div>
                  <span className="text-[11px] font-medium leading-tight text-center line-clamp-1">
                    {trait.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {activeSubTab === 'champions' && (
          <div className="grid grid-cols-4 gap-1.5">
            {filteredChampions.map((champ) => {
              const selected = conditions.champions.includes(champ.key);
              const disabled = !selected && conditions.champions.length >= 6;
              return (
                <button
                  key={champ.key}
                  onClick={() => onToggleChampion(champ.key)}
                  disabled={disabled}
                  title={`${champ.name} (${champ.cost}費) · ${champ.traits.map((t) => t.name).join(' / ')}`}
                  className={`relative flex flex-col items-center rounded-lg border p-1 transition cursor-pointer ${
                    selected
                      ? 'border-orange-500 bg-orange-500/15'
                      : disabled
                      ? 'border-[var(--border-subtle)] opacity-40 cursor-not-allowed'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)]/60 hover:border-[var(--border-strong)]'
                  }`}
                >
                  {selected && (
                    <span className="absolute -top-1 -right-1 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white shadow">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  <div
                    className={`h-11 w-11 overflow-hidden rounded-md border-2 ${getCostBorderClass(
                      champ.cost
                    )}`}
                  >
                    <img
                      src={champ.imageUrl}
                      alt={champ.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <span className="mt-1 text-[10px] font-medium leading-tight line-clamp-1">
                    {champ.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {activeSubTab === 'components' && (
          <div className="space-y-2">
            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              可重複點選同一散件（最多合計 6 件），系統將自動比對各陣容可合成之核心裝備。
            </p>
            <div className="grid grid-cols-2 gap-2">
              {filteredComponents.map((comp) => {
                const count = componentCounts.get(comp.key) || 0;
                const maxed = conditions.components.length >= 6;
                return (
                  <div
                    key={comp.key}
                    className={`flex items-center justify-between rounded-lg border p-2 transition ${
                      count > 0
                        ? 'border-orange-500/70 bg-orange-500/12'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-app)]/60'
                    }`}
                  >
                    <button
                      onClick={() => !maxed && onAddComponent(comp.key)}
                      disabled={maxed}
                      className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer disabled:opacity-45"
                    >
                      <img
                        src={comp.imageUrl}
                        alt={comp.name}
                        className="h-7 w-7 rounded border border-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium truncate">{comp.name}</div>
                        {count > 0 && (
                          <div className="text-[10px] font-semibold text-orange-400">
                            已選 ×{count}
                          </div>
                        )}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 ml-1">
                      {count > 0 && (
                        <button
                          onClick={() => onRemoveComponent(comp.key)}
                          className="h-5 w-5 flex items-center justify-center rounded bg-zinc-800/80 text-zinc-300 hover:bg-rose-500/80 hover:text-white text-xs cursor-pointer"
                          title="減少一件"
                        >
                          -
                        </button>
                      )}
                      <button
                        onClick={() => !maxed && onAddComponent(comp.key)}
                        disabled={maxed}
                        className="h-5 w-5 flex items-center justify-center rounded bg-zinc-800/80 text-zinc-300 hover:bg-orange-500 hover:text-white disabled:opacity-40 cursor-pointer"
                        title="新增一件"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible 開局狀況 (選填) */}
      <div className="border-t border-[var(--border-subtle)] px-3.5 py-2.5 bg-[var(--bg-panel)]">
        <button
          onClick={() => setSituationsOpen((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <div className="flex items-center gap-1.5">
            <span>開局狀況</span>
            <span className="text-[11px] font-normal text-[var(--text-muted)]">
              選填{conditions.situations.length > 0 ? ` · 已選 ${conditions.situations.length}` : ''}
            </span>
          </div>
          {situationsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {situationsOpen && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {SITUATION_OPTIONS.map((opt) => {
              const active = conditions.situations.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  onClick={() => onToggleSituation(opt.id)}
                  title={opt.hint}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium border transition cursor-pointer ${
                    active
                      ? 'border-orange-500 bg-orange-500/15 text-orange-400'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
