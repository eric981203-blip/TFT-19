import type {
  CompInfo,
  CompMatchResult,
  ConditionState,
  CraftableItemMatch,
  EmblemMatchDetail,
  TraitInfo,
} from '../types';

export function getCostBorderClass(cost: number): string {
  switch (cost) {
    case 1:
      return 'border-zinc-500/80';
    case 2:
      return 'border-emerald-500/85';
    case 3:
      return 'border-sky-500/85';
    case 4:
      return 'border-purple-500/90';
    case 5:
      return 'border-amber-400/95';
    default:
      return 'border-zinc-500/80';
  }
}

export function getCostTextClass(cost: number): string {
  switch (cost) {
    case 1:
      return 'text-zinc-400';
    case 2:
      return 'text-emerald-400';
    case 3:
      return 'text-sky-400';
    case 4:
      return 'text-purple-400';
    case 5:
      return 'text-amber-400';
    default:
      return 'text-zinc-400';
  }
}

export function getTierBadgeStyle(tier: string): string {
  switch (tier.toUpperCase()) {
    case 'OP':
      return 'bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-sm shadow-rose-500/30';
    case 'S':
      return 'bg-orange-500 text-white shadow-sm shadow-orange-500/25';
    case 'A':
      return 'bg-zinc-200 text-zinc-900 dark:bg-zinc-200 dark:text-zinc-900';
    case 'B':
      return 'bg-sky-500/20 text-sky-400 border border-sky-500/40';
    default:
      return 'bg-zinc-700/40 text-zinc-300 border border-zinc-600/40';
  }
}

export function getDifficultyLabel(difficulty: number): { label: string; colorClass: string } {
  if (difficulty <= 1) {
    return { label: '簡單', colorClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
  }
  if (difficulty === 2) {
    return { label: '適中', colorClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30' };
  }
  return { label: '進階', colorClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
}

export function getTraitStyleClass(style: number): string {
  // 1=bronze, 2=bronze/silver, 3=silver, 4=gold/unique, 5=prismatic/gold
  if (style >= 5) return 'border-amber-400/60 bg-amber-500/15 text-amber-300';
  if (style === 4) return 'border-purple-400/50 bg-purple-500/15 text-purple-300';
  if (style === 3) return 'border-slate-300/45 bg-slate-400/15 text-slate-200';
  return 'border-amber-700/50 bg-amber-900/20 text-amber-500';
}

export interface PriorityComponent {
  key: string;
  name: string;
  imageUrl: string;
  count: number;
}

export function getCarouselPriority(
  comp: CompInfo,
  componentsTable: { key: string; name: string; imageUrl: string }[]
): PriorityComponent[] {
  const compMap = new Map(componentsTable.map((c) => [c.key, c]));
  const counts = new Map<string, number>();

  for (const unit of comp.units) {
    const weight = unit.isCore ? 2 : 1;
    for (const item of unit.items || []) {
      for (const cKey of item.components || []) {
        counts.set(cKey, (counts.get(cKey) || 0) + weight);
      }
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([key, score]) => {
      const meta = compMap.get(key);
      return {
        key,
        name: meta?.name || key,
        imageUrl: meta?.imageUrl || '',
        count: Math.max(1, Math.round(score / 2)),
      };
    })
    .filter((x) => x.imageUrl);
}

export function formatPct(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return `${(val * 100).toFixed(1)}%`;
}

function getUnitTraitKeys(unit: { traits?: unknown[] }): string[] {
  if (!Array.isArray(unit.traits)) return [];
  return unit.traits.map((t) => (typeof t === 'string' ? t : (t as { key?: string }).key || ''));
}

function countComponentsPool(list: string[]): Map<string, number> {
  const pool = new Map<string, number>();
  for (const c of list) {
    pool.set(c, (pool.get(c) || 0) + 1);
  }
  return pool;
}

function canCraftWithPool(itemComponents: string[], pool: Map<string, number>): number {
  if (!itemComponents || itemComponents.length === 0) return 0;
  let hits = 0;
  const temp = new Map(pool);
  for (const c of itemComponents) {
    const avail = temp.get(c) || 0;
    if (avail > 0) {
      hits += 1;
      temp.set(c, avail - 1);
    }
  }
  return hits; // 2 = full item craftable, 1 = half component matched
}

export function evaluateComps(
  comps: CompInfo[],
  traitsTable: TraitInfo[],
  conditions: ConditionState,
  options: { prioritizeStealPick?: boolean } = {}
): CompMatchResult[] {
  const traitMap = new Map(traitsTable.map((t) => [t.key, t]));
  const selectedEmblems = conditions.emblems;
  const selectedChamps = conditions.champions;
  const selectedCompsPool = countComponentsPool(conditions.components);

  const totalConditions =
    selectedEmblems.length + selectedChamps.length + conditions.components.length;

  const results: CompMatchResult[] = comps.map((comp) => {
    const compTraitMap = new Map(comp.traits.map((t) => [t.key, t]));

    // 1. Emblem / Trait matching
    const matchedEmblems: EmblemMatchDetail[] = [];
    for (const traitKey of selectedEmblems) {
      const compTrait = compTraitMap.get(traitKey);
      const traitMeta = traitMap.get(traitKey);
      // Also check if any unit in the comp inherently belongs to this trait
      const unitsWithTrait = comp.units.filter((u) => getUnitTraitKeys(u).includes(traitKey));

      if (compTrait || unitsWithTrait.length > 0) {
        const count = compTrait?.count ?? unitsWithTrait.length;
        const style = compTrait?.style ?? 1;
        let statusLabel: EmblemMatchDetail['statusLabel'] = '補開羈絆';
        if (count >= 4 || style >= 3) {
          statusLabel = '主羈絆';
        } else if (style >= 2 || count >= 2) {
          statusLabel = '已開羈絆';
        }

        // Choose best unit to represent or hold the emblem
        const holder =
          comp.units.find((u) => !getUnitTraitKeys(u).includes(traitKey) && u.isCore) ||
          unitsWithTrait[0] ||
          comp.units.find((u) => u.isCore) ||
          comp.units[0];

        const baseGames = comp.krStats?.count || comp.stats?.count || 40;
        const sampleGames = Math.max(
          8,
          Math.round(baseGames * (statusLabel === '主羈絆' ? 0.48 : statusLabel === '已開羈絆' ? 0.28 : 0.14))
        );

        matchedEmblems.push({
          traitKey,
          traitName: compTrait?.name || traitMeta?.name || traitKey,
          traitImageUrl: compTrait?.imageUrl || traitMeta?.imageUrl || '',
          statusLabel,
          holderName: holder?.name || comp.name,
          holderImageUrl: holder?.imageUrl || comp.coreCarryTile,
          sampleGames,
        });
      }
    }

    // 2. Champion matching (direct units + early/middle bridge units)
    const matchedUnits = comp.units.filter((u) => selectedChamps.includes(u.key));
    const earlyBridgeHits = selectedChamps.filter(
      (ck) =>
        !matchedUnits.some((mu) => mu.key === ck) &&
        ((comp.earlyBoard?.units || []).some((eu) => eu.key === ck) ||
          (comp.middleBoard?.units || []).some((mu) => mu.key === ck))
    ).length;

    // 3. Component -> Craftable core items matching
    const craftableItems: CraftableItemMatch[] = [];
    let fullCraftHits = 0;
    let partialCompHits = 0;
    const seenItemKeys = new Set<string>();

    if (conditions.components.length > 0) {
      for (const u of comp.units) {
        for (const it of u.items || []) {
          const hits = canCraftWithPool(it.components, selectedCompsPool);
          if (hits === 2) {
            fullCraftHits += 1;
            if (!seenItemKeys.has(it.key)) {
              seenItemKeys.add(it.key);
              craftableItems.push({
                itemKey: it.key,
                itemName: it.name,
                itemImageUrl: it.imageUrl,
                holderName: u.name,
              });
            }
          } else if (hits === 1) {
            partialCompHits += 1;
          }
        }
      }
    }

    // 4. Calculate 0~100 Fit Score
    let fitScore = 0;
    if (totalConditions === 0) {
      // No filter active -> rank by meta strength (tier + avgPlacement)
      const tierBonus =
        comp.tier === 'OP' ? 92 : comp.tier === 'S' ? 84 : comp.tier === 'A' ? 74 : 62;
      const avg = comp.krStats?.avgPlacement ?? comp.stats?.avgPlacement ?? 4.5;
      fitScore = Math.max(40, Math.min(99, Math.round(tierBonus + (4.4 - avg) * 8)));
    } else {
      const weights: { score: number; weight: number }[] = [];

      if (selectedEmblems.length > 0) {
        const emblemRatio = matchedEmblems.length / selectedEmblems.length;
        const qualityBonus = matchedEmblems.reduce(
          (acc, m) => acc + (m.statusLabel === '主羈絆' ? 1 : m.statusLabel === '已開羈絆' ? 0.85 : 0.7),
          0
        );
        const avgQuality = matchedEmblems.length > 0 ? qualityBonus / matchedEmblems.length : 0;
        const emblemScore = emblemRatio * 72 + avgQuality * 18;
        weights.push({ score: emblemScore, weight: 0.55 });
      }

      if (selectedChamps.length > 0) {
        const coreHits = matchedUnits.filter((u) => u.isCore).length;
        const champCoverage =
          (matchedUnits.length + coreHits * 0.35 + earlyBridgeHits * 0.45) /
          Math.max(1, selectedChamps.length * 1.15);
        const champScore = Math.min(100, champCoverage * 90);
        weights.push({ score: champScore, weight: 0.25 });
      }

      if (conditions.components.length > 0) {
        const targetCraftables = Math.max(1, Math.floor(conditions.components.length / 2));
        const itemRatio = Math.min(1, (fullCraftHits + partialCompHits * 0.3) / Math.max(2, targetCraftables * 1.5));
        const itemScore = itemRatio * 95;
        weights.push({ score: itemScore, weight: 0.2 });
      }

      const totalW = weights.reduce((s, w) => s + w.weight, 0);
      const weightedBase =
        totalW > 0 ? weights.reduce((s, w) => s + w.score * (w.weight / totalW), 0) : 50;

      // Meta strength & situation modifiers
      const avg = comp.krStats?.avgPlacement ?? comp.stats?.avgPlacement ?? 4.5;
      const metaBonus = Math.max(-4, Math.min(8, (4.3 - avg) * 6));
      let situationBonus = 0;
      if (conditions.situations.includes('econ') && !comp.isReroll && comp.strategyLevel >= 8) {
        situationBonus += 5;
      }
      if (conditions.situations.includes('winstreak') && comp.strategyLevel >= 8) {
        situationBonus += 4;
      }
      if (conditions.situations.includes('losestreak') && comp.isReroll) {
        situationBonus += 5;
      }
      if (conditions.situations.includes('prismatic') && comp.tier === 'S') {
        situationBonus += 4;
      }
      if (conditions.situations.includes('double_emblem') && matchedEmblems.length >= 2) {
        situationBonus += 6;
      }

      fitScore = Math.max(0, Math.min(99, Math.round(weightedBase + metaBonus + situationBonus)));
    }

    if (options.prioritizeStealPick && comp.isStealPick) {
      fitScore = Math.min(99, fitScore + 5);
    }

    const matchedConditionsCount =
      matchedEmblems.length +
      matchedUnits.length +
      Math.min(conditions.components.length, fullCraftHits * 2);

    const isFullEmblemMatch =
      selectedEmblems.length > 0 && matchedEmblems.length === selectedEmblems.length;

    return {
      comp,
      fitScore,
      matchedEmblems,
      matchedUnits,
      craftableItems,
      isFullEmblemMatch,
      totalConditions,
      matchedConditionsCount,
    };
  });

  results.sort((a, b) => {
    if (options.prioritizeStealPick && a.comp.isStealPick !== b.comp.isStealPick) {
      return a.comp.isStealPick ? -1 : 1;
    }
    if (b.fitScore !== a.fitScore) return b.fitScore - a.fitScore;
    if (b.matchedEmblems.length !== a.matchedEmblems.length) {
      return b.matchedEmblems.length - a.matchedEmblems.length;
    }
    return (
      (a.comp.krStats?.avgPlacement ?? a.comp.stats?.avgPlacement ?? 9) -
      (b.comp.krStats?.avgPlacement ?? b.comp.stats?.avgPlacement ?? 9)
    );
  });

  return results;
}
