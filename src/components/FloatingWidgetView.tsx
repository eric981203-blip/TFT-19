import React, { useMemo, useState } from 'react';
import { Check, Copy, Search, X } from 'lucide-react';
import type { CompMatchResult, ConditionState, TraitInfo } from '../types';
import { formatPct, getCostBorderClass, getTierBadgeStyle } from '../utils/matchEngine';

interface FloatingWidgetViewProps {
  traits: TraitInfo[];
  conditions: ConditionState;
  results: CompMatchResult[];
  onToggleEmblem: (traitKey: string) => void;
  onClearAll: () => void;
}

export const FloatingWidgetView: React.FC<FloatingWidgetViewProps> = ({
  traits,
  conditions,
  results,
  onToggleEmblem,
  onClearAll,
}) => {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredTraits = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return traits.slice(0, 12);
    return traits.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 12);
  }, [traits, search]);

  const top3 = results.slice(0, 3);

  const handleCopy = async (id: string, code: string) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0f14] text-zinc-100 p-2.5 space-y-2.5 text-xs select-none">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5 font-bold text-orange-400">
          <span>戰棋精簡浮窗</span>
          <span className="rounded bg-white/10 px-1 py-0.5 text-[10px] text-zinc-300">
            徽章 {conditions.emblems.length}/3
          </span>
        </div>
        {(conditions.emblems.length > 0 ||
          conditions.champions.length > 0 ||
          conditions.components.length > 0) && (
          <button
            onClick={onClearAll}
            className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
          >
            清空
          </button>
        )}
      </div>

      {/* Quick Emblem Search & Chips */}
      <div className="space-y-1.5">
        <div className="relative flex items-center">
          <Search className="absolute left-2 h-3 w-3 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="快搜徽章..."
            className="w-full rounded bg-zinc-900 border border-white/10 pl-6 pr-6 py-1 text-[11px] text-zinc-100 focus:outline-none focus:border-orange-500"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-1.5 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {filteredTraits.map((tr) => {
            const active = conditions.emblems.includes(tr.key);
            return (
              <button
                key={tr.key}
                onClick={() => onToggleEmblem(tr.key)}
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] border transition cursor-pointer ${
                  active
                    ? 'border-orange-500 bg-orange-500/20 text-orange-300'
                    : 'border-white/10 bg-zinc-900 text-zinc-300 hover:border-white/25'
                }`}
              >
                <img src={tr.imageUrl} alt={tr.name} className="h-3 w-3 object-contain" />
                {tr.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 3 Comps */}
      <div className="space-y-2 pt-1">
        {top3.map((res, idx) => (
          <div
            key={res.comp.id}
            className="rounded-lg border border-white/10 bg-[#14171f] p-2 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-mono text-[10px] text-zinc-500">0{idx + 1}</span>
                <span
                  className={`inline-flex h-4 min-w-4 items-center justify-center rounded px-1 text-[10px] font-bold ${getTierBadgeStyle(
                    res.comp.tier
                  )}`}
                >
                  {res.comp.tier}
                </span>
                <span className="font-bold text-zinc-100 truncate">{res.comp.name}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-bold text-orange-400">{res.fitScore}分</span>
                {res.comp.teamCode && (
                  <button
                    onClick={() => handleCopy(res.comp.id, res.comp.teamCode)}
                    className="rounded bg-white/10 hover:bg-orange-500/30 px-1.5 py-0.5 text-[10px] text-zinc-200 cursor-pointer inline-flex items-center gap-0.5"
                  >
                    {copiedId === res.comp.id ? (
                      <Check className="h-2.5 w-2.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-2.5 w-2.5" />
                    )}
                    {copiedId === res.comp.id ? '已複製' : '陣容碼'}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {res.comp.units.slice(0, 8).map((u, uIdx) => (
                <img
                  key={`${u.key}-${uIdx}`}
                  src={u.imageUrl}
                  alt={u.name}
                  title={u.name}
                  className={`h-6 w-6 rounded border ${getCostBorderClass(u.cost)}`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>{res.comp.strategyTag}</span>
              <span>韓服前四 {formatPct(res.comp.krStats?.top4Rate)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
