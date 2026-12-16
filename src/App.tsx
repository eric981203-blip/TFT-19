import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CheckCircle2,
  Flame,
  Gauge,
  Hammer,
  HelpCircle,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CompMatchResult,
  ConditionState,
  ConditionTab,
  MainTab,
  OpeningSituation,
  TftDataset,
} from './types';
import { evaluateComps } from './utils/matchEngine';
import { Header } from './components/Header';
import { ConditionSidebar } from './components/ConditionSidebar';
import { CompCard } from './components/CompCard';
import { CompCompactRow } from './components/CompCompactRow';
import { TransitionSquadsView } from './components/TransitionSquadsView';
import { TransitionUnitsView } from './components/TransitionUnitsView';
import { OpeningGuideView } from './components/OpeningGuideView';
import { EconomyRhythmView } from './components/EconomyRhythmView';
import { FloatingWidgetView } from './components/FloatingWidgetView';
import { ItemCheatSheetModal } from './components/ItemCheatSheetModal';
import {
  CompDetailModal,
  DataSourceModal,
  FormulaModal,
  SummonerModal,
} from './components/Modals';

interface DocumentPipWindow extends Window {
  documentPictureInPicture?: {
    requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
  };
}

export function App() {
  const isPopupFloatMode = useMemo(() => {
    return new URLSearchParams(window.location.search).get('mode') === 'float';
  }, []);

  const [dataset, setDataset] = useState<TftDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('tft_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [activeTab, setActiveTab] = useState<MainTab>('opening');
  const [conditionSubTab, setConditionSubTab] = useState<ConditionTab>('emblems');
  const [conditions, setConditions] = useState<ConditionState>({
    emblems: [],
    champions: [],
    components: [],
    situations: [],
  });

  const [prioritizeStealPick, setPrioritizeStealPick] = useState(false);
  const [onlyFullMatch, setOnlyFullMatch] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [stylePreset, setStylePreset] = useState<
    'all' | 'top-tier' | 'fast8' | 'fast9' | 'reroll' | 'easy'
  >('all');
  const [compSearch, setCompSearch] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals
  const [dataSourceOpen, setDataSourceOpen] = useState(false);
  const [summonerOpen, setSummonerOpen] = useState(false);
  const [itemSheetOpen, setItemSheetOpen] = useState(false);
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [detailResult, setDetailResult] = useState<CompMatchResult | null>(null);

  // Sync status
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isStaticMode, setIsStaticMode] = useState(false);

  // Document Picture-in-Picture state
  const [pipContainer, setPipContainer] = useState<HTMLElement | null>(null);
  const pipWindowRef = useRef<Window | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('tft_theme', theme);
  }, [theme]);

  const fetchDataset = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      let loadedFromApi = false;
      try {
        const res = await fetch('/api/tft-data');
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const json = (await res.json()) as TftDataset;
          if (json && Array.isArray(json.comps)) {
            setDataset(json);
            setIsStaticMode(false);
            loadedFromApi = true;
          }
        }
      } catch {
        // Fallback to static JSON below
      }

      if (!loadedFromApi) {
        const staticRes = await fetch(`./data/opgg-cache.json?t=${Date.now()}`);
        if (!staticRes.ok) throw new Error('讀取資料失敗');
        const json = (await staticRes.json()) as TftDataset;
        setDataset(json);
        setIsStaticMode(true);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : '無法讀取陣容資料');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDataset();
  }, [fetchDataset]);

  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      if (isStaticMode) {
        const res = await fetch(`./data/opgg-cache.json?t=${Date.now()}`);
        if (!res.ok) throw new Error('重新讀取靜態快取失敗');
        const json = (await res.json()) as TftDataset;
        setDataset(json);
        return;
      }
      const res = await fetch('/api/sync', { method: 'POST' });
      const json = (await res.json()) as { ok: boolean; data?: TftDataset; error?: string };
      if (!res.ok || !json.ok || !json.data) {
        throw new Error(json.error || '同步失敗');
      }
      setDataset(json.data);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : '同步失敗');
    } finally {
      setIsSyncing(false);
    }
  };

  // Condition mutators
  const toggleEmblem = (traitKey: string) => {
    setConditions((prev) => {
      if (prev.emblems.includes(traitKey)) {
        return { ...prev, emblems: prev.emblems.filter((k) => k !== traitKey) };
      }
      if (prev.emblems.length >= 3) return prev;
      return { ...prev, emblems: [...prev.emblems, traitKey] };
    });
  };

  const toggleChampion = (champKey: string) => {
    setConditions((prev) => {
      if (prev.champions.includes(champKey)) {
        return { ...prev, champions: prev.champions.filter((k) => k !== champKey) };
      }
      if (prev.champions.length >= 6) return prev;
      return { ...prev, champions: [...prev.champions, champKey] };
    });
  };

  const addComponent = (compKey: string) => {
    setConditions((prev) => {
      if (prev.components.length >= 6) return prev;
      return { ...prev, components: [...prev.components, compKey] };
    });
  };

  const removeComponent = (compKey: string) => {
    setConditions((prev) => {
      const idx = prev.components.lastIndexOf(compKey);
      if (idx === -1) return prev;
      const next = [...prev.components];
      next.splice(idx, 1);
      return { ...prev, components: next };
    });
  };

  const toggleSituation = (sit: OpeningSituation) => {
    setConditions((prev) => {
      if (prev.situations.includes(sit)) {
        return { ...prev, situations: prev.situations.filter((s) => s !== sit) };
      }
      return { ...prev, situations: [...prev.situations, sit] };
    });
  };

  const clearAllConditions = () => {
    setConditions({ emblems: [], champions: [], components: [], situations: [] });
    setOnlyFullMatch(false);
  };

  // Evaluate comps
  const allResults = useMemo(() => {
    if (!dataset) return [];
    return evaluateComps(dataset.comps, dataset.traits, conditions, {
      prioritizeStealPick,
    });
  }, [dataset, conditions, prioritizeStealPick]);

  const fullEmblemMatchCount = useMemo(() => {
    if (conditions.emblems.length === 0) return 0;
    return allResults.filter((r) => r.isFullEmblemMatch).length;
  }, [allResults, conditions.emblems.length]);

  const showCopyToast = useCallback((compName: string) => {
    setToastMsg(`已複製「${compName}」陣容碼，可於遊戲內直接貼上`);
    setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const visibleResults = useMemo(() => {
    let list = allResults;
    if (onlyFullMatch) {
      if (conditions.emblems.length > 0) {
        list = list.filter((r) => r.isFullEmblemMatch);
      } else {
        list = list.filter((r) => r.matchedConditionsCount > 0);
      }
    }
    if (stylePreset === 'top-tier') {
      list = list.filter((r) => r.comp.tier === 'OP' || r.comp.tier === 'S');
    } else if (stylePreset === 'fast8') {
      list = list.filter((r) => !r.comp.isReroll && r.comp.strategyLevel === 8);
    } else if (stylePreset === 'fast9') {
      list = list.filter((r) => !r.comp.isReroll && r.comp.strategyLevel >= 9);
    } else if (stylePreset === 'reroll') {
      list = list.filter((r) => r.comp.isReroll);
    } else if (stylePreset === 'easy') {
      list = list.filter((r) => r.comp.difficulty <= 2);
    }
    const q = compSearch.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (r) =>
          r.comp.name.toLowerCase().includes(q) ||
          r.comp.units.some((u) => u.name.toLowerCase().includes(q)) ||
          r.comp.traits.some((t) => t.name.toLowerCase().includes(q))
      );
    }
    return list;
  }, [allResults, onlyFullMatch, conditions.emblems.length, stylePreset, compSearch]);

  // Document Picture-in-Picture handler
  const handleToggleFloating = async () => {
    if (pipWindowRef.current && !pipWindowRef.current.closed) {
      pipWindowRef.current.close();
      pipWindowRef.current = null;
      setPipContainer(null);
      return;
    }

    const docPip = (window as DocumentPipWindow).documentPictureInPicture;
    if (docPip) {
      try {
        const pipWin = await docPip.requestWindow({ width: 380, height: 560 });
        // Clone stylesheets into PiP window
        for (const sheet of Array.from(document.styleSheets)) {
          try {
            const cssRules = Array.from(sheet.cssRules)
              .map((r) => r.cssText)
              .join('\n');
            const style = pipWin.document.createElement('style');
            style.textContent = cssRules;
            pipWin.document.head.appendChild(style);
          } catch {
            if (sheet.href) {
              const link = pipWin.document.createElement('link');
              link.rel = 'stylesheet';
              link.href = sheet.href;
              pipWin.document.head.appendChild(link);
            }
          }
        }
        pipWin.document.title = '戰棋工具 · 精簡置頂浮窗';
        pipWin.document.documentElement.classList.add('dark');
        const mount = pipWin.document.createElement('div');
        pipWin.document.body.style.margin = '0';
        pipWin.document.body.style.backgroundColor = '#0d0f14';
        pipWin.document.body.appendChild(mount);

        pipWin.addEventListener('pagehide', () => {
          pipWindowRef.current = null;
          setPipContainer(null);
        });

        pipWindowRef.current = pipWin;
        setPipContainer(mount);
        return;
      } catch {
        // Fallback to popup window below
      }
    }

    window.open(
      `${window.location.pathname}?mode=float`,
      'tft_floating_helper',
      'width=380,height=580,menubar=no,toolbar=no,location=no,status=no'
    );
  };

  // Lookup maps for condition chips
  const traitByKey = useMemo(
    () => new Map((dataset?.traits || []).map((t) => [t.key, t])),
    [dataset]
  );
  const champByKey = useMemo(
    () => new Map((dataset?.champions || []).map((c) => [c.key, c])),
    [dataset]
  );
  const compItemByKey = useMemo(
    () => new Map((dataset?.components || []).map((c) => [c.key, c])),
    [dataset]
  );

  const hasAnyCondition =
    conditions.emblems.length > 0 ||
    conditions.champions.length > 0 ||
    conditions.components.length > 0 ||
    conditions.situations.length > 0;

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[var(--bg-app)] text-[var(--text-primary)]">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        <p className="text-sm font-medium">正在載入 OP.GG S19 韓服與台服即時數據...</p>
      </div>
    );
  }

  if (loadError || !dataset) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[var(--bg-app)] text-[var(--text-primary)] p-4">
        <p className="text-sm text-rose-400">{loadError || '無法載入資料'}</p>
        <button
          onClick={fetchDataset}
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          重新載入
        </button>
      </div>
    );
  }

  // Standalone popup float window mode
  if (isPopupFloatMode) {
    return (
      <FloatingWidgetView
        traits={dataset.traits}
        conditions={conditions}
        results={allResults}
        onToggleEmblem={toggleEmblem}
        onClearAll={clearAllConditions}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-app)] text-[var(--text-primary)]">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        patch={dataset.meta.patch}
        season={dataset.meta.season}
        theme={theme}
        onToggleTheme={setTheme}
        onOpenDataSource={() => setDataSourceOpen(true)}
        onOpenSummoner={() => setSummonerOpen(true)}
        onOpenItemSheet={() => setItemSheetOpen(true)}
        onOpenFloating={handleToggleFloating}
        isFloatingActive={Boolean(pipContainer)}
        isSyncing={isSyncing}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Narrow Icon Rail (desktop) */}
        <div className="hidden xl:flex flex-col items-center gap-2 w-12 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] py-3">
          {[
            { id: 'opening' as MainTab, icon: SlidersHorizontal, title: '2-1 開局反推' },
            { id: 'transition-squads' as MainTab, icon: Layers, title: '過渡小隊' },
            { id: 'transition-units' as MainTab, icon: Sparkles, title: '過渡單卡' },
            { id: 'opening-guide' as MainTab, icon: BookOpen, title: '台韓服偷分攻略' },
            { id: 'economy-rhythm' as MainTab, icon: Gauge, title: '經濟節奏' },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={item.title}
                className={`h-9 w-9 flex items-center justify-center rounded-lg transition cursor-pointer ${
                  active
                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
          <div className="my-1 w-6 border-t border-[var(--border-subtle)]" />
          <button
            onClick={() => setItemSheetOpen(true)}
            title="S19 裝備合成速查圖鑑"
            className="h-9 w-9 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-orange-400 hover:bg-[var(--bg-elevated)] transition cursor-pointer"
          >
            <Hammer className="h-4 w-4" />
          </button>
        </div>

        {/* Left 開局條件 Sidebar */}
        <ConditionSidebar
          traits={dataset.traits}
          champions={dataset.champions}
          components={dataset.components}
          season={dataset.meta.season}
          conditions={conditions}
          onToggleEmblem={toggleEmblem}
          onToggleChampion={toggleChampion}
          onAddComponent={addComponent}
          onRemoveComponent={removeComponent}
          onToggleSituation={toggleSituation}
          activeSubTab={conditionSubTab}
          onSubTabChange={setConditionSubTab}
        />

        {/* Right Main Content */}
        <main className="flex-1 min-w-0 overflow-y-auto lg:max-h-[calc(100vh-53px)]">
          {activeTab === 'opening' && (
            <div className="p-4 lg:p-5 space-y-4">
              {/* Filter & Selected Chips Summary Bar */}
              <div className="space-y-2.5 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      匹配 {visibleResults.length} 套
                    </span>

                    {conditions.emblems.length > 0 && (
                      <button
                        onClick={() => setOnlyFullMatch((v) => !v)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium border transition cursor-pointer ${
                          onlyFullMatch
                            ? 'border-orange-500 bg-orange-500/20 text-orange-400'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        {conditions.emblems.length === 3 ? '三枚全中' : '徽章全中'} ·{' '}
                        {fullEmblemMatchCount}
                      </button>
                    )}

                    <button
                      onClick={() => setPrioritizeStealPick((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border transition cursor-pointer ${
                        prioritizeStealPick
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:border-orange-500/50'
                      }`}
                    >
                      <Flame className="h-3 w-3" />
                      韓服偷分優先
                    </button>

                    {/* Selected Emblem Chips */}
                    {conditions.emblems.map((key) => {
                      const tr = traitByKey.get(key);
                      if (!tr) return null;
                      return (
                        <button
                          key={`chip-em-${key}`}
                          onClick={() => toggleEmblem(key)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-orange-500/40 bg-orange-500/12 px-2 py-0.5 text-xs font-medium text-[var(--text-primary)] hover:bg-orange-500/25 transition cursor-pointer"
                        >
                          <img src={tr.imageUrl} alt={tr.name} className="h-3.5 w-3.5 object-contain" />
                          <span>{tr.name}</span>
                          <X className="h-3 w-3 text-[var(--text-muted)]" />
                        </button>
                      );
                    })}

                    {/* Selected Champion Chips */}
                    {conditions.champions.map((key) => {
                      const ch = champByKey.get(key);
                      if (!ch) return null;
                      return (
                        <button
                          key={`chip-ch-${key}`}
                          onClick={() => toggleChampion(key)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/12 px-2 py-0.5 text-xs font-medium text-[var(--text-primary)] hover:bg-sky-500/25 transition cursor-pointer"
                        >
                          <img src={ch.imageUrl} alt={ch.name} className="h-3.5 w-3.5 rounded-sm" />
                          <span>{ch.name}</span>
                          <X className="h-3 w-3 text-[var(--text-muted)]" />
                        </button>
                      );
                    })}

                    {/* Selected Component Chips */}
                    {conditions.components.map((key, idx) => {
                      const cp = compItemByKey.get(key);
                      if (!cp) return null;
                      return (
                        <button
                          key={`chip-cp-${key}-${idx}`}
                          onClick={() => removeComponent(key)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 text-xs font-medium text-[var(--text-primary)] hover:bg-emerald-500/25 transition cursor-pointer"
                        >
                          <img src={cp.imageUrl} alt={cp.name} className="h-3.5 w-3.5 rounded-sm" />
                          <span>{cp.name}</span>
                          <X className="h-3 w-3 text-[var(--text-muted)]" />
                        </button>
                      );
                    })}

                    {hasAnyCondition && (
                      <button
                        onClick={clearAllConditions}
                        className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] px-1.5 py-0.5 cursor-pointer"
                      >
                        清空
                      </button>
                    )}
                  </div>

                  {/* Right: View Mode Switch + Formula */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-0.5 text-xs">
                      <button
                        onClick={() => setViewMode('cards')}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition cursor-pointer ${
                          viewMode === 'cards'
                            ? 'bg-orange-500 text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="卡片視圖"
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">卡片</span>
                      </button>
                      <button
                        onClick={() => setViewMode('list')}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition cursor-pointer ${
                          viewMode === 'list'
                            ? 'bg-orange-500 text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="OP.GG 緊湊列表視圖（可展開 7×4 站位棋盤）"
                      >
                        <List className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">列表</span>
                      </button>
                    </div>

                    <button
                      onClick={() => setFormulaOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>契合度怎麼算 +</span>
                    </button>
                  </div>
                </div>

                {/* Secondary Quick Filter Bar (Blitz / OP.GG Style) */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'all', label: '全部陣容' },
                      { id: 'top-tier', label: 'OP / S 強勢' },
                      { id: 'fast8', label: '速八營運' },
                      { id: 'fast9', label: '速九大陣' },
                      { id: 'reroll', label: '賭狗追三' },
                      { id: 'easy', label: '新手友善' },
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        onClick={() => setStylePreset(pill.id as typeof stylePreset)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition cursor-pointer ${
                          stylePreset === pill.id
                            ? 'border-orange-500/70 bg-orange-500/15 text-orange-400'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-panel)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative flex items-center w-full sm:w-56">
                    <Search className="absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)] pointer-events-none" />
                    <input
                      type="text"
                      value={compSearch}
                      onChange={(e) => setCompSearch(e.target.value)}
                      placeholder="快搜陣容名稱／主 C 英雄"
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)] pl-8 pr-7 py-1 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-orange-500"
                    />
                    {compSearch && (
                      <button
                        onClick={() => setCompSearch('')}
                        className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Recommendation Cards Grid or Compact List */}
              {visibleResults.length === 0 ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    目前沒有同時符合所有條件的陣容
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    可嘗試切換上方的陣容篩選標籤，或減少部分冷門徽章組合查看接近推薦。
                  </p>
                </div>
              ) : viewMode === 'cards' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {visibleResults.map((res, idx) => (
                    <CompCard
                      key={res.comp.id}
                      index={idx}
                      result={res}
                      totalSelectedEmblems={conditions.emblems.length}
                      patch={dataset.meta.patch}
                      componentsTable={dataset.components}
                      onOpenDetail={setDetailResult}
                      onCopySuccess={showCopyToast}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleResults.map((res, idx) => (
                    <CompCompactRow
                      key={res.comp.id}
                      index={idx}
                      result={res}
                      componentsTable={dataset.components}
                      onOpenDetail={setDetailResult}
                      onCopySuccess={showCopyToast}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'transition-squads' && (
            <TransitionSquadsView results={allResults} onOpenDetail={setDetailResult} />
          )}

          {activeTab === 'transition-units' && (
            <TransitionUnitsView
              champions={dataset.champions}
              comps={dataset.comps}
              selectedChampions={conditions.champions}
              onToggleChampion={toggleChampion}
            />
          )}

          {activeTab === 'opening-guide' && (
            <OpeningGuideView results={allResults} onOpenDetail={setDetailResult} />
          )}

          {activeTab === 'economy-rhythm' && (
            <EconomyRhythmView results={allResults} onOpenDetail={setDetailResult} />
          )}
        </main>
      </div>

      {/* Document Picture-in-Picture Portal */}
      {pipContainer &&
        createPortal(
          <FloatingWidgetView
            traits={dataset.traits}
            conditions={conditions}
            results={allResults}
            onToggleEmblem={toggleEmblem}
            onClearAll={clearAllConditions}
          />,
          pipContainer
        )}

      {/* Modals */}
      <DataSourceModal
        open={dataSourceOpen}
        onClose={() => setDataSourceOpen(false)}
        meta={dataset.meta}
        isSyncing={isSyncing}
        syncError={syncError}
        isStaticMode={isStaticMode}
        onTriggerSync={handleTriggerSync}
      />

      <SummonerModal
        open={summonerOpen}
        onClose={() => setSummonerOpen(false)}
        isStaticMode={isStaticMode}
      />

      <ItemCheatSheetModal
        open={itemSheetOpen}
        onClose={() => setItemSheetOpen(false)}
        components={dataset.components}
        items={dataset.items}
        comps={dataset.comps}
      />

      <FormulaModal open={formulaOpen} onClose={() => setFormulaOpen(false)} />

      <CompDetailModal
        result={detailResult}
        componentsTable={dataset.components}
        onClose={() => setDetailResult(null)}
        onCopySuccess={showCopyToast}
      />

      {/* Copy Success Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-zinc-900/95 px-4 py-2.5 text-xs font-semibold text-emerald-300 shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}

export default App;
