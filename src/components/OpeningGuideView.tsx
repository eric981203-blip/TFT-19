import React, { useMemo, useState } from 'react';
import { Flame, Globe2, TrendingUp } from 'lucide-react';
import type { CompMatchResult } from '../types';
import { formatPct, getCostBorderClass, getTierBadgeStyle } from '../utils/matchEngine';

interface OpeningGuideViewProps {
  results: CompMatchResult[];
  onOpenDetail: (result: CompMatchResult) => void;
}

export const OpeningGuideView: React.FC<OpeningGuideViewProps> = ({
  results,
  onOpenDetail,
}) => {
  const [onlyStealPicks, setOnlyStealPicks] = useState(false);

  const sortedByGap = useMemo(() => {
    return [...results]
      .filter((r) => (onlyStealPicks ? r.comp.isStealPick : true))
      .sort((a, b) => b.comp.timeGapScore - a.comp.timeGapScore);
  }, [results, onlyStealPicks]);

  const stealHighlights = useMemo(() => {
    return [...results]
      .filter((r) => r.comp.isStealPick)
      .sort((a, b) => b.comp.timeGapScore - a.comp.timeGapScore)
      .slice(0, 4);
  }, [results]);

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* KR vs TW Steal Pick Highlights */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-400" />
              台韓服時間差偷分榜（韓服高勝率 · 台服低同行）
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              即時比對 OP.GG 韓服（KR）與台服（TW）白金以上對局之登場率與前四率落差，幫你避開同行捲度。
            </p>
          </div>
          <button
            onClick={() => setOnlyStealPicks((v) => !v)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
              onlyStealPicks
                ? 'border-orange-500 bg-orange-500 text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {onlyStealPicks ? '顯示全部陣容' : '僅看偷分推薦'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {stealHighlights.map((res) => {
            const { comp } = res;
            return (
              <button
                key={comp.id}
                onClick={() => onOpenDetail(res)}
                className="text-left rounded-xl border border-orange-500/35 bg-gradient-to-br from-orange-500/10 via-[var(--bg-card)] to-[var(--bg-card)] p-4 hover:border-orange-500 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-orange-400">
                    <TrendingUp className="h-3 w-3" />
                    偷分指數 {comp.timeGapScore}
                  </span>
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[11px] font-bold ${getTierBadgeStyle(
                      comp.tier
                    )}`}
                  >
                    {comp.tier}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <img
                    src={comp.coreCarryTile}
                    alt={comp.name}
                    className="h-10 w-10 rounded-lg border border-orange-500/40 object-cover"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {comp.name}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">{comp.strategyTag}</div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs rounded-lg bg-[var(--bg-app)]/70 p-2 border border-[var(--border-subtle)]">
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">韓服前四率</div>
                    <div className="font-bold text-orange-400">
                      {formatPct(comp.krStats?.top4Rate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">台服登場率</div>
                    <div className="font-bold text-emerald-400">
                      {comp.twStats ? `${(comp.twStats.pickRate * 100).toFixed(2)}%` : '尚未流行'}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Full Dual-Region Data Comparison Table */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <Globe2 className="h-4 w-4 text-sky-400" />
            OP.GG 韓服 vs 台服完整數據對比表
          </div>
          <span className="text-xs text-[var(--text-muted)]">點擊任一列即可開啟陣容攻略詳情</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-app)] text-[var(--text-muted)] border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">評級</th>
                <th className="px-4 py-2.5 font-semibold">陣容與核心棋子</th>
                <th className="px-4 py-2.5 font-semibold">節奏</th>
                <th className="px-4 py-2.5 font-semibold text-right">韓服前四率</th>
                <th className="px-4 py-2.5 font-semibold text-right">韓服均名</th>
                <th className="px-4 py-2.5 font-semibold text-right">台服前四率</th>
                <th className="px-4 py-2.5 font-semibold text-right">台服登場率</th>
                <th className="px-4 py-2.5 font-semibold text-right">偷分指標</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {sortedByGap.map((res) => {
                const { comp } = res;
                return (
                  <tr
                    key={comp.id}
                    onClick={() => onOpenDetail(res)}
                    className="hover:bg-[var(--bg-elevated)]/70 transition cursor-pointer"
                  >
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex h-5 min-w-5 items-center justify-center rounded px-1.5 text-[11px] font-bold ${getTierBadgeStyle(
                          comp.tier
                        )}`}
                      >
                        {comp.tier}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {comp.name}
                        </span>
                        <div className="hidden sm:flex items-center gap-0.5">
                          {comp.units.slice(0, 6).map((u, i) => (
                            <img
                              key={`${u.key}-${i}`}
                              src={u.imageUrl}
                              alt={u.name}
                              className={`h-5 w-5 rounded border ${getCostBorderClass(u.cost)}`}
                              loading="lazy"
                            />
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)] whitespace-nowrap">
                      {comp.strategyTag}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-orange-400">
                      {formatPct(comp.krStats?.top4Rate)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[var(--text-primary)]">
                      {comp.krStats ? comp.krStats.avgPlacement.toFixed(2) : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[var(--text-secondary)]">
                      {formatPct(comp.twStats?.top4Rate)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-[var(--text-secondary)]">
                      {comp.twStats ? `${(comp.twStats.pickRate * 100).toFixed(2)}%` : '冷門'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {comp.isStealPick ? (
                        <span className="inline-flex items-center gap-1 rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold text-orange-400">
                          推薦 +{comp.timeGapScore}
                        </span>
                      ) : (
                        <span className="font-mono text-[var(--text-muted)]">{comp.timeGapScore}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
