import React, { useMemo, useState } from 'react';
import { Check, Plus, Shield, Sparkles, Swords } from 'lucide-react';
import type { ChampionInfo, CompInfo } from '../types';
import { getCostBorderClass, getCostTextClass } from '../utils/matchEngine';

interface TransitionUnitsViewProps {
  champions: ChampionInfo[];
  comps: CompInfo[];
  selectedChampions: string[];
  onToggleChampion: (champKey: string) => void;
}

export const TransitionUnitsView: React.FC<TransitionUnitsViewProps> = ({
  champions,
  comps,
  selectedChampions,
  onToggleChampion,
}) => {
  const [costFilter, setCostFilter] = useState<'all' | 1 | 2 | 3>('all');

  const unitStats = useMemo(() => {
    const lowCostChamps = champions.filter((c) => c.cost >= 1 && c.cost <= 3);
    return lowCostChamps
      .map((champ) => {
        const finalComps = comps.filter((c) => c.units.some((u) => u.key === champ.key));
        const earlyComps = comps.filter(
          (c) =>
            (c.earlyBoard?.units || []).some((u) => u.key === champ.key) ||
            (c.middleBoard?.units || []).some((u) => u.key === champ.key)
        );
        const relatedIds = new Set([...finalComps.map((c) => c.id), ...earlyComps.map((c) => c.id)]);

        // Infer holder role from ability description or comp usage
        const desc = champ.abilityDesc || '';
        let roleTag = '萬用打工';
        if (/(護盾|治療|物理防禦|魔法防禦|減傷|嘲諷)/.test(desc)) {
          roleTag = '前排坦度';
        } else if (/(魔法傷害|法力|技能)/.test(desc)) {
          roleTag = '法系打工';
        } else if (/(物理傷害|攻速|暴擊)/.test(desc)) {
          roleTag = '物理打工';
        }

        return {
          champ,
          finalCount: finalComps.length,
          earlyCount: earlyComps.length,
          totalReach: relatedIds.size,
          sampleComps: finalComps.slice(0, 3),
          roleTag,
        };
      })
      .filter((item) => (costFilter === 'all' ? true : item.champ.cost === costFilter))
      .sort((a, b) => b.totalReach - a.totalReach || b.finalCount - a.finalCount);
  }, [champions, comps, costFilter]);

  return (
    <div className="p-4 lg:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-orange-400" />
            高價值過渡單卡（1～3 費打工與轉陣橋樑）
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            依 S19 全主流陣容登場頻率與前中期出場率排序，點選可直接加入「開局條件」反推陣容。
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-panel)] p-1 border border-[var(--border-subtle)] text-xs">
          {(['all', 1, 2, 3] as const).map((cost) => (
            <button
              key={String(cost)}
              onClick={() => setCostFilter(cost)}
              className={`px-3 py-1 rounded-md font-medium transition cursor-pointer ${
                costFilter === cost
                  ? 'bg-orange-500 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cost === 'all' ? '1～3 費全部' : `${cost} 費單卡`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {unitStats.map(({ champ, finalCount, earlyCount, totalReach, sampleComps, roleTag }) => {
          const isSelected = selectedChampions.includes(champ.key);
          const maxed = !isSelected && selectedChampions.length >= 6;
          return (
            <div
              key={champ.key}
              className={`rounded-xl border p-3.5 bg-[var(--bg-card)] flex flex-col justify-between transition ${
                isSelected ? 'border-orange-500 bg-orange-500/5' : 'border-[var(--border-subtle)]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`h-11 w-11 overflow-hidden rounded-lg border-2 shrink-0 ${getCostBorderClass(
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
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {champ.name}
                        </span>
                        <span className={`text-xs font-bold ${getCostTextClass(champ.cost)}`}>
                          {champ.cost}費
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {champ.traits.map((t) => (
                          <span
                            key={t.key}
                            className="inline-flex items-center gap-0.5 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                          >
                            {t.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded bg-zinc-500/15 px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] shrink-0">
                    {roleTag === '前排坦度' ? (
                      <Shield className="h-2.5 w-2.5 text-sky-400" />
                    ) : (
                      <Swords className="h-2.5 w-2.5 text-orange-400" />
                    )}
                    {roleTag}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center rounded-lg bg-[var(--bg-app)]/70 p-2 border border-[var(--border-subtle)]">
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">泛用陣容</div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">{totalReach} 套</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">終盤保留</div>
                    <div className="text-xs font-bold text-orange-400">{finalCount} 套</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">前中過渡</div>
                    <div className="text-xs font-bold text-emerald-400">{earlyCount} 套</div>
                  </div>
                </div>

                {sampleComps.length > 0 && (
                  <div className="mt-2.5 text-[11px] text-[var(--text-muted)] line-clamp-1">
                    常見歸宿：{sampleComps.map((c) => c.name).join('、')}
                  </div>
                )}
              </div>

              <button
                onClick={() => onToggleChampion(champ.key)}
                disabled={maxed}
                className={`mt-3 w-full flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold border transition cursor-pointer ${
                  isSelected
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : maxed
                    ? 'border-[var(--border-subtle)] text-[var(--text-muted)] opacity-50 cursor-not-allowed'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-orange-500/60'
                }`}
              >
                {isSelected ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    已加入開局條件
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    加入開局反推
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
