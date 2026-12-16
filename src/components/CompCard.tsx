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

interface CompCardProps {
  index: number;
  result: CompMatchResult;
  totalSelectedEmblems: number;
  patch: string;
  componentsTable: ComponentInfo[];
  onOpenDetail: (result: CompMatchResult) => void;
  onCopySuccess?: (compName: string) => void;
}

export const CompCard: React.FC<CompCardProps> = ({
  index,
  result,
  totalSelectedEmblems,
  patch,
  componentsTable,
  onOpenDetail,
  onCopySuccess,
}) => {
  const { comp, fitScore, matchedEmblems, matchedUnits, craftableItems } = result;
  const [augOpen, setAugOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  const filledSegments = Math.max(1, Math.min(10, Math.round(fitScore / 10)));
  const indexStr = String(index + 1).padStart(2, '0');
  const diff = getDifficultyLabel(comp.difficulty);
  const carouselPriority = getCarouselPriority(comp, componentsTable).slice(0, 3);

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!comp.teamCode) return;
    try {
      await navigator.clipboard.writeText(comp.teamCode);
      setCopied(true);
      onCopySuccess?.(comp.name);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const krTop4 = comp.krStats?.top4Rate ?? comp.stats?.top4Rate;
  const twTop4 = comp.twStats?.top4Rate;

  return (
    <article
      className={`group relative flex flex-col rounded-xl border bg-[var(--bg-card)] transition-all hover:border-orange-500/60 overflow-hidden ${
        result.isFullEmblemMatch
          ? 'border-orange-500/60 shadow-lg shadow-orange-500/5'
          : 'border-[var(--border-subtle)]'
      }`}
    >
      {/* Top Bar: 01 + Difficulty + Steal Pick Badge + Tier */}
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
            {indexStr}
          </span>
          <span className={`rounded border px-1.5 py-0 text-[10px] font-medium ${diff.colorClass}`}>
            {diff.label}
          </span>
          {comp.isStealPick && (
            <span className="inline-flex items-center gap-0.5 rounded bg-orange-500/15 border border-orange-500/35 px-1.5 py-0 text-[10px] font-semibold text-orange-400">
              <Flame className="h-2.5 w-2.5" />
              韓服偷分
            </span>
          )}
        </div>

        <span
          className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-xs font-bold ${getTierBadgeStyle(
            comp.tier
          )}`}
        >
          {comp.tier}
        </span>
      </div>

      {/* Hero Hex Portrait + Comp Name */}
      <div className="relative flex flex-col items-center px-4 pt-1 pb-3">
        <div className="relative flex items-center justify-center my-1">
          <div className="absolute h-24 w-24 rounded-full bg-orange-500/15 blur-xl pointer-events-none" />
          <div className="relative h-20 w-20 p-[2px] bg-gradient-to-b from-orange-400/90 via-amber-500/60 to-orange-700/70 hex-portrait">
            <div className="h-full w-full overflow-hidden bg-zinc-900 hex-portrait">
              <img
                src={comp.coreCarrySplash || comp.coreCarryTile}
                alt={comp.name}
                className="h-full w-full object-cover scale-110"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        <h3 className="mt-1.5 text-base font-bold tracking-wide text-[var(--text-primary)] text-center">
          {comp.name}
        </h3>
        <p className="text-[11px] font-medium text-[var(--text-muted)] mt-0.5">
          {comp.strategyTag} · 平均名次 {(comp.krStats?.avgPlacement ?? comp.stats?.avgPlacement ?? 4.2).toFixed(2)}
        </p>

        {/* Unit Strip */}
        <div className="mt-3 flex flex-wrap items-start justify-center gap-1">
          {comp.units.slice(0, 9).map((unit, uIdx) => {
            const isHighlighted = matchedUnits.some((mu) => mu.key === unit.key);
            return (
              <div
                key={`${unit.key}-${uIdx}`}
                className="flex flex-col items-center"
                title={`${unit.name} (${unit.cost}費)${
                  unit.items.length ? ' · ' + unit.items.map((i) => i.name).join(' / ') : ''
                }`}
              >
                <div
                  className={`relative h-7 w-7 overflow-hidden rounded border-2 transition ${getCostBorderClass(
                    unit.cost
                  )} ${isHighlighted ? 'ring-2 ring-orange-400 ring-offset-1 ring-offset-[var(--bg-card)]' : ''}`}
                >
                  <img
                    src={unit.imageUrl}
                    alt={unit.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                {unit.items.length > 0 && (
                  <div className="mt-0.5 flex items-center gap-[1px]">
                    {unit.items.slice(0, 3).map((it, iIdx) => (
                      <img
                        key={`${it.key}-${iIdx}`}
                        src={it.imageUrl}
                        alt={it.name}
                        className="h-2.5 w-2.5 rounded-[2px] border border-black/40"
                        loading="lazy"
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Fit Score + 10-Bar Meter */}
      <div className="px-4 pb-3">
        <div className="flex items-baseline justify-between mb-1.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">契合度</span>
            <span className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {fitScore}
            </span>
          </div>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {totalSelectedEmblems > 0
              ? `徽章 ${matchedEmblems.length}/${totalSelectedEmblems}`
              : `韓服前四 ${formatPct(krTop4)}`}
          </span>
        </div>

        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx < filledSegments
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500'
                  : 'bg-zinc-700/35 dark:bg-zinc-800'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Matched Emblems / Craftable Items Breakdown */}
      <div className="px-4 pb-3 space-y-1.5 text-xs border-b border-[var(--border-subtle)] min-h-[76px]">
        {matchedEmblems.length > 0 ? (
          matchedEmblems.map((em) => (
            <div
              key={em.traitKey}
              className="flex items-center justify-between gap-2 py-0.5"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <img
                  src={em.traitImageUrl}
                  alt={em.traitName}
                  className="h-4 w-4 object-contain shrink-0 brightness-125"
                />
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  {em.traitName}
                </span>
                <span className="rounded bg-zinc-500/15 px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] shrink-0">
                  {em.statusLabel}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <img
                  src={em.holderImageUrl}
                  alt={em.holderName}
                  className="h-4 w-4 rounded border border-white/15 object-cover"
                />
                <span className="text-[var(--text-secondary)]">{em.holderName}</span>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {em.sampleGames} 盤
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-wrap items-center gap-1 pt-1">
            {comp.traits.slice(0, 5).map((tr) => (
              <span
                key={tr.key}
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-medium ${getTraitStyleClass(
                  tr.style
                )}`}
                title={`${tr.count} ${tr.name}`}
              >
                <img src={tr.imageUrl} alt={tr.name} className="h-3 w-3 object-contain" />
                {tr.count} {tr.name}
              </span>
            ))}
          </div>
        )}

        {carouselPriority.length > 0 && (
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <span className="font-semibold text-[var(--text-secondary)]">選秀搶裝：</span>
              {carouselPriority.map((pc, idx) => (
                <React.Fragment key={pc.key}>
                  <span className="inline-flex items-center gap-0.5" title={pc.name}>
                    <img src={pc.imageUrl} alt={pc.name} className="h-4 w-4 rounded border border-white/15" />
                  </span>
                  {idx < carouselPriority.length - 1 && (
                    <ChevronRight className="h-2.5 w-2.5 opacity-60" />
                  )}
                </React.Fragment>
              ))}
            </div>
            <span className="text-[10px] text-[var(--text-muted)]">
              吃雞 {formatPct(comp.krStats?.winRate ?? comp.stats?.winRate)}
            </span>
          </div>
        )}

        {craftableItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-orange-400 font-medium">可合核心裝：</span>
            {craftableItems.slice(0, 3).map((ci) => (
              <span
                key={ci.itemKey}
                className="inline-flex items-center gap-1 rounded bg-orange-500/10 border border-orange-500/25 px-1.5 py-0.5 text-[10px] text-orange-300"
                title={`推薦配給 ${ci.holderName}`}
              >
                <img src={ci.itemImageUrl} alt={ci.itemName} className="h-3.5 w-3.5 rounded-sm" />
                {ci.itemName}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible 2-1 海克斯 */}
      <div className="px-4 py-2.5 flex-1 flex flex-col justify-between">
        <div>
          <button
            onClick={() => setAugOpen((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <span>2-1 海克斯 · {comp.recommendedAugments.length} 個</span>
            {augOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {augOpen && (
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {comp.recommendedAugments.map((aug) => (
                <div
                  key={aug.key}
                  title={`${aug.name} (${aug.opTier}級) · ${aug.description}`}
                  className="flex items-center gap-1.5 rounded-md bg-[var(--bg-app)]/70 border border-[var(--border-subtle)] px-1.5 py-1 min-w-0"
                >
                  <img
                    src={aug.imageUrl}
                    alt={aug.name}
                    className="h-4 w-4 rounded-sm shrink-0"
                    loading="lazy"
                  />
                  <span className="text-[11px] text-[var(--text-primary)] truncate">
                    {aug.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Card Footer: OP.GG KR vs TW + Copy Code + Detail */}
        <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]">
          <div className="text-[var(--text-muted)] truncate">
            OP.GG · {patch}
            {twTop4 !== undefined && twTop4 !== null && (
              <span className="ml-1.5 text-[var(--text-secondary)]">
                韓 {formatPct(krTop4)} / 台 {formatPct(twTop4)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {comp.teamCode && (
              <button
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 border border-[var(--border-subtle)] hover:border-orange-500/60 hover:text-orange-400 text-[var(--text-secondary)] transition cursor-pointer"
                title="複製遊戲內陣容代碼"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? '已複製' : '陣容碼'}</span>
              </button>
            )}
            <button
              onClick={() => onOpenDetail(result)}
              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 bg-[var(--bg-elevated)] hover:bg-orange-500/20 hover:text-orange-400 text-[var(--text-secondary)] transition cursor-pointer"
            >
              <Info className="h-3 w-3" />
              <span>詳情</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
