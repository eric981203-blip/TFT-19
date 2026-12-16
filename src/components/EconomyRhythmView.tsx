import React, { useState } from 'react';
import { Coins, Compass, Gauge } from 'lucide-react';
import type { CompMatchResult } from '../types';
import { formatPct, getTierBadgeStyle } from '../utils/matchEngine';

interface EconomyRhythmViewProps {
  results: CompMatchResult[];
  onOpenDetail: (result: CompMatchResult) => void;
}

interface ArchetypeGuide {
  id: string;
  title: string;
  subtitle: string;
  targetCarryCost: string;
  rounds: { stage: string; level: string; gold: string; action: string }[];
  tips: string[];
  matcher: (res: CompMatchResult) => boolean;
}

const ARCHETYPES: ArchetypeGuide[] = [
  {
    id: 'fast8',
    title: '速八營運（標準四費主C）',
    subtitle: '2-1 搶四等、保血吃利息，4-1 或 4-2 拉八等大刷四費核心成型',
    targetCarryCost: '主力四費 2 星 ＋ 五費補羈絆',
    rounds: [
      { stage: '2-1', level: 'Lv.4', gold: '10 金目標', action: '連勝或強勢羈絆直接升 4 等，保留二星過渡前排。' },
      { stage: '2-5', level: 'Lv.5', gold: '20 金目標', action: '自然或小花 4 金升 5 等，持續保血量勿亂按 D 鍵。' },
      { stage: '3-2', level: 'Lv.6', gold: '30~40 金', action: '升 6 等補上中期羈絆；若血量低於 60 可小刷 1～2 次穩場。' },
      { stage: '4-1 / 4-2', level: 'Lv.8', gold: '剩餘 30+ 金', action: '選完第三個海克斯或 4-2 拉 8 等開抽，優先湊齊核心四費二星。' },
      { stage: '5-1+', level: 'Lv.9', gold: '依血量決定', action: '四費全二星鎖血後存錢上 9 等，補傳說五費提升上限。' },
    ],
    tips: [
      '選秀優先搶核心輸出裝散件（暴風之劍、反曲弓、巨型魔棒），其次前排坦裝。',
      '若 4-2 同行超過 2 家搶同一隻四費，可先用同體系過渡卡或提早 4-1 搶先啟動。',
    ],
    matcher: (r) => !r.comp.isReroll && r.comp.strategyLevel === 8,
  },
  {
    id: 'fast9',
    title: '速九大陣（高費橙卡上限）',
    subtitle: '適合經濟海克斯或超級連勝開局，直衝 9 等靠五費 2 星碾壓全場',
    targetCarryCost: '五費雙星 ＋ 高費主坦',
    rounds: [
      { stage: '2-1', level: 'Lv.4', gold: '最大化利息', action: '僅在有雙星打工或連勝機會時升 4，優先拿經濟／經驗海克斯。' },
      { stage: '3-2', level: 'Lv.6', gold: '50 金利息', action: '維持滿 50 金利息，利用高性價比過渡小隊控血（70 血以上最佳）。' },
      { stage: '4-2', level: 'Lv.8', gold: '40+ 金', action: '升 8 等只小抽 10～20 金確保不暴斃，找到四費打工核心即可停手。' },
      { stage: '4-5 / 5-1', level: 'Lv.9', gold: '30+ 金開抽', action: '拉上 9 等賣掉打工牌，全面換成目標五費核心與高羈絆陣型。' },
    ],
    tips: [
      '切記不要在 7 等或 8 等把錢花光，血量就是速九最重要的資源。',
      '沒有經濟海克斯或連勝時，建議轉回「速八營運」避免老八出局。',
    ],
    matcher: (r) => !r.comp.isReroll && r.comp.strategyLevel >= 9,
  },
  {
    id: 'reroll2',
    title: '二費追三（6 等慢 D 節奏）',
    subtitle: '2 階段吃連敗或自然存滿 50 金，3-2 升 6 等卡 50 利息慢抽二費三星',
    targetCarryCost: '核心二費 3 星 ＋ 前排 3 星',
    rounds: [
      { stage: '2-1 ~ 2-6', level: 'Lv.4 -> Lv.5', gold: '不花錢升等', action: '不按 F 升等也不按 D，只留體系內一費與目標二費卡，吃滿利息。' },
      { stage: '3-2', level: 'Lv.6', gold: '40~50 金', action: '升上 6 等並確保二費卡機率最大化（6 等二費機率 40%）。' },
      { stage: '3-3 ~ 4-2', level: '維持 Lv.6', gold: '卡 50 金慢 D', action: '每回合只用超過 50 金的利息刷牌；剩 1～2 張或血線危急時再梭哈。' },
      { stage: '4-5+', level: 'Lv.7 -> Lv.8', gold: '補齊高費羈絆', action: '核心二費追到三星後立刻拉人口，補上高費功能卡與終極羈絆。' },
    ],
    tips: [
      '開局必須先觀察全場是否有同行，若超過 2 家都在留同一隻二費建議果斷轉陣。',
      '二費追三非常吃重裝備契合度，確保三件套能及時合成再鎖定該路線。',
    ],
    matcher: (r) => r.comp.isReroll,
  },
];

export const EconomyRhythmView: React.FC<EconomyRhythmViewProps> = ({
  results,
  onOpenDetail,
}) => {
  const [selectedId, setSelectedId] = useState<string>('fast8');
  const active = ARCHETYPES.find((a) => a.id === selectedId) || ARCHETYPES[0];
  const matchedComps = results.filter(active.matcher).slice(0, 6);

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Gauge className="h-5 w-5 text-orange-400" />
          S19 營運與經濟節奏速查表
        </h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          依照你本場決定的陣容類型切換節奏指南，掌握每一階段的升等與存錢關鍵點。
        </p>
      </div>

      {/* Archetype Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {ARCHETYPES.map((arch) => {
          const isCurrent = arch.id === active.id;
          return (
            <button
              key={arch.id}
              onClick={() => setSelectedId(arch.id)}
              className={`text-left rounded-xl border p-4 transition cursor-pointer ${
                isCurrent
                  ? 'border-orange-500 bg-orange-500/12 shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="text-sm font-bold text-[var(--text-primary)]">{arch.title}</div>
              <div className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                {arch.subtitle}
              </div>
              <div className="mt-2.5 inline-flex items-center gap-1 rounded bg-[var(--bg-app)] px-2 py-0.5 text-[11px] font-medium text-orange-400 border border-[var(--border-subtle)]">
                <Compass className="h-3 w-3" />
                {arch.targetCarryCost}
              </div>
            </button>
          );
        })}
      </div>

      {/* Round-by-round Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 mb-3">
            <Coins className="h-4 w-4 text-amber-400" />
            回合操作時間軸：{active.title}
          </h3>
          <div className="space-y-2.5">
            {active.rounds.map((row) => (
              <div
                key={row.stage}
                className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-lg bg-[var(--bg-app)]/70 border border-[var(--border-subtle)] p-3"
              >
                <div className="flex items-center gap-2 shrink-0 min-w-[140px]">
                  <span className="rounded bg-orange-500/15 px-2 py-0.5 font-mono text-xs font-bold text-orange-400">
                    {row.stage}
                  </span>
                  <span className="text-xs font-bold text-[var(--text-primary)]">{row.level}</span>
                  <span className="text-[11px] text-amber-400 font-medium">{row.gold}</span>
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{row.action}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg bg-orange-500/8 border border-orange-500/25 p-3">
            <div className="text-xs font-bold text-orange-400 mb-1.5">關鍵提醒</div>
            <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc list-inside">
              {active.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Matching Comps */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">
            適用此節奏之 OP.GG 熱門陣容
          </h3>
          <div className="space-y-2">
            {matchedComps.map((res) => (
              <button
                key={res.comp.id}
                onClick={() => onOpenDetail(res)}
                className="w-full flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-app)]/70 border border-[var(--border-subtle)] hover:border-orange-500/60 p-2.5 text-left transition cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={res.comp.coreCarryTile}
                    alt={res.comp.name}
                    className="h-8 w-8 rounded border border-white/15 object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {res.comp.name}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      韓服前四 {formatPct(res.comp.krStats?.top4Rate)}
                    </div>
                  </div>
                </div>
                <span
                  className={`inline-flex h-5 min-w-5 items-center justify-center rounded px-1.5 text-[10px] font-bold shrink-0 ${getTierBadgeStyle(
                    res.comp.tier
                  )}`}
                >
                  {res.comp.tier}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
