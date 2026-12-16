import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, ChevronUp, Copy, Flame, Info } from 'lucide-react';
import type { CompMatchResult, ComponentInfo } from '../types';
import {
  formatPct,
  getCarouselPriority,
  getCostBorderClass,
  getDifficultyLabel,
  getTierBadgeStyle,
  getTraitStyleClass,
} from '../utils/matchEngine';
import { HexBoard } from './HexBoard';

interface CompCompactRowProps {
  index: number;
  result: CompMatchResult;
  componentsTable: ComponentInfo[];
  onOpenDetail: (result: CompMatchResult) => void;
  onCopySuccess: (compName: string) => void;
}

export const CompCompactRow: React.FC<CompCompactRowProps> = ({
  index,
  result,
  componentsTable,
  onOpenDetail,
  onCopySuccess,
}) => {
  const { comp, fitScore, matchedUnits } = result;
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const diff = getDifficultyLabel(comp.difficulty);
  const priorityComps = getCarouselPriority(comp, componentsTable).slice(0, 3);
  const krStats = comp.krStats ?? comp.stats;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!comp.teamCode) return;
    try {
      await navigator.clipboard.writeText(comp.teamCode);
      setCopied(true);
      onCopySuccess(comp.name);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className={`rounded-xl border bg-[var(--bg-card)] transition overflow-hidden ${
        result.isFullEmblemMatch
          ? 'border-orange-500/60'
          : 'border-[var(--border-subtle)] hover:border-orange-500/45'
      }`}
    >
      <div
        onClick={() => setExpanded((v) => !v)}
        className="flex flex-wrap xl:flex-nowrap items-center justify-between gap-3 px-4 py-3 cursor-pointer"
      >
        {/* Left: Rank + Tier + Name + Tags */}
        <div className="flex items-center gap-3 min-w-[230px] flex-1">
          <span className="font-mono text-xs text-[var(--text-muted)] w-5 shrink-0">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span
            className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-xs font-bold shrink-0 ${getTierBadgeStyle(
              comp.tier
            )}`}
          >
            {comp.tier}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-[var(--text-primary)]">{comp.name}</span>
              <span className={`rounded border px-1.5 py-0 text-[10px] font-medium ${diff.colorClass}`}>
                {diff.label}
              </span>
              {comp.isStealPick && (
                <span className="inline-flex items-center gap-0.5 rounded bg-orange-500/15 px-1.5 py-0 text-[10px] font-semibold text-orange-400">
                  <Flame className="h-2.5 w-2.5" />
                  偷分
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <span className="text-[11px] text-[var(--text-muted)]">{comp.strategyTag}</span>
              {comp.traits.slice(0, 3).map((tr) => (
                <span
                  key={tr.key}
                  className={`inline-flex items-center gap-0.5 rounded border px-1 py-0 text-[10px] ${getTraitStyleClass(
                    tr.style
                  )}`}
                >
                  <img src={tr.imageUrl} alt={tr.name} className="h-2.5 w-2.5 object-contain" />
                  {tr.count}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Center: Units + Items */}
        <div className="flex items-start gap-1 flex-wrap">
          {comp.units.slice(0, 9).map((unit, uIdx) => {
            const isHi = matchedUnits.some((mu) => mu.key === unit.key);
            return (
              <div key={`${unit.key}-${uIdx}`} className="flex flex-col items-center" title={unit.name}>
                <div
                  className={`h-8 w-8 overflow-hidden rounded border-2 ${getCostBorderClass(
                    unit.cost
                  )} ${isHi ? 'ring-2 ring-orange-400' : ''}`}
                >
                  <img src={unit.imageUrl} alt={unit.name} className="h-full w-full object-cover" />
                </div>
                {unit.items.length > 0 && (
                  <div className="mt-0.5 flex gap-[1px]">
                    {unit.items.slice(0, 3).map((it, i) => (
                      <img key={`${it.key}-${i}`} src={it.imageUrl} alt={it.name} className="h-2.5 w-2.5 rounded-[2px]" />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Carousel Priority + Stats + Actions */}
        <div className="flex items-center gap-4 ml-auto shrink-0">
          {priorityComps.length > 0 && (
            <div className="hidden 2xl:flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <span>搶裝</span>
              {priorityComps.map((pc, i) => (
                <React.Fragment key={pc.key}>
                  <img
                    src={pc.imageUrl}
                    alt={pc.name}
                    title={`搶裝優先：${pc.name}`}
                    className="h-5 w-5 rounded border border-white/15"
                  />
                  {i < priorityComps.length - 1 && <ChevronRight className="h-2.5 w-2.5 opacity-50" />}
                </React.Fragment>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 text-right text-xs">
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">契合度</div>
              <div className="font-extrabold text-orange-400">{fitScore}</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">均名</div>
              <div className="font-mono font-bold text-[var(--text-primary)]">
                {krStats.avgPlacement.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">前四率</div>
              <div className="font-mono font-bold text-emerald-400">
                {formatPct(krStats.top4Rate)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {comp.teamCode && (
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] hover:border-orange-500/60 hover:text-orange-400 px-2 py-1 text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
                title="複製陣容碼"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? '已複製' : '陣容碼'}</span>
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetail(result);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-elevated)] hover:bg-orange-500/20 hover:text-orange-400 px-2 py-1 text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
            >
              <Info className="h-3 w-3" />
              <span>詳情</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((v) => !v);
              }}
              className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              title="展開／收合擺位棋盤"
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Inline HexBoard (OP.GG style!) */}
      {expanded && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-panel)]/60 p-4">
          <HexBoard comp={comp} />
        </div>
      )}
    </div>
  );
};
