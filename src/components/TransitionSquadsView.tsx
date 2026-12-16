import React, { useMemo, useState } from 'react';
import { ArrowRight, Layers, Trophy } from 'lucide-react';
import type { CompMatchResult } from '../types';
import { formatPct, getCostBorderClass, getTierBadgeStyle } from '../utils/matchEngine';

interface TransitionSquadsViewProps {
  results: CompMatchResult[];
  onOpenDetail: (result: CompMatchResult) => void;
}

export const TransitionSquadsView: React.FC<TransitionSquadsViewProps> = ({
  results,
  onOpenDetail,
}) => {
  const [modeFilter, setModeFilter] = useState<'all' | 'fast' | 'reroll'>('all');

  const squads = useMemo(() => {
    return results
      .filter((r) => r.comp.earlyBoard || r.comp.middleBoard)
      .filter((r) => {
        if (modeFilter === 'fast') return !r.comp.isReroll;
        if (modeFilter === 'reroll') return r.comp.isReroll;
        return true;
      });
  }, [results, modeFilter]);

  return (
    <div className="p-4 lg:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Layers className="h-5 w-5 text-orange-400" />
            OP.GG 實戰過渡小隊（Lv.5 前期 / Lv.7 中期）
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            彙整韓服高分段對局之實戰過渡陣型，協助你在成型前穩住血量並保留裝備過渡空間。
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-panel)] p-1 border border-[var(--border-subtle)] text-xs">
          {[
            { id: 'all', label: '全部陣容' },
            { id: 'fast', label: '速八／速九營運' },
            { id: 'reroll', label: '追三賭狗體系' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setModeFilter(btn.id as 'all' | 'fast' | 'reroll')}
              className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                modeFilter === btn.id
                  ? 'bg-orange-500 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {squads.map((res) => {
          const { comp, fitScore } = res;
          return (
            <div
              key={comp.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 hover:border-orange-500/50 transition"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-xs font-bold ${getTierBadgeStyle(
                      comp.tier
                    )}`}
                  >
                    {comp.tier}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {comp.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {comp.strategyTag} · 契合度 {fitScore} · 韓服前四{' '}
                      {formatPct(comp.krStats?.top4Rate ?? comp.stats?.top4Rate)}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onOpenDetail(res)}
                  className="rounded-md bg-[var(--bg-elevated)] hover:bg-orange-500/20 hover:text-orange-400 px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition cursor-pointer shrink-0"
                >
                  檢視完整陣容
                </button>
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Lv.5 Early Board */}
                {comp.earlyBoard && (
                  <div className="rounded-lg bg-[var(--bg-app)]/70 border border-[var(--border-subtle)] p-3">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-emerald-400">
                        前期過渡 · Lv.{comp.earlyBoard.level}
                      </span>
                      {comp.earlyBoard.winRate !== null && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                          <Trophy className="h-3 w-3 text-amber-400" />
                          過渡勝率 {comp.earlyBoard.winRate}%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {comp.earlyBoard.units.map((u, idx) => (
                        <div key={`${u.key}-${idx}`} className="flex flex-col items-center w-10">
                          <div
                            className={`h-9 w-9 overflow-hidden rounded border-2 ${getCostBorderClass(
                              u.cost
                            )}`}
                          >
                            <img
                              src={u.imageUrl}
                              alt={u.name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          </div>
                          <span className="mt-0.5 text-[10px] text-[var(--text-secondary)] truncate w-full text-center">
                            {u.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Lv.7 Middle Board */}
                {comp.middleBoard && (
                  <div className="rounded-lg bg-[var(--bg-app)]/70 border border-[var(--border-subtle)] p-3">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-semibold text-sky-400 flex items-center gap-1">
                        <ArrowRight className="h-3 w-3" />
                        中期轉陣 · Lv.{comp.middleBoard.level}
                      </span>
                      {comp.middleBoard.winRate !== null && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                          <Trophy className="h-3 w-3 text-amber-400" />
                          過渡勝率 {comp.middleBoard.winRate}%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {comp.middleBoard.units.map((u, idx) => (
                        <div key={`${u.key}-${idx}`} className="flex flex-col items-center w-10">
                          <div
                            className={`h-9 w-9 overflow-hidden rounded border-2 ${getCostBorderClass(
                              u.cost
                            )}`}
                          >
                            <img
                              src={u.imageUrl}
                              alt={u.name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          </div>
                          <span className="mt-0.5 text-[10px] text-[var(--text-secondary)] truncate w-full text-center">
                            {u.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
