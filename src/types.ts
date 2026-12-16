export interface TraitLevel {
  count: number;
  description: string;
  style: number;
}

export interface TraitChampion {
  key: string;
  name: string;
  cost: number;
  imageUrl: string;
}

export interface TraitInfo {
  key: string;
  name: string;
  imageUrl: string;
  description: string;
  levels: TraitLevel[];
  champions: TraitChampion[];
}

export interface ChampionTraitRef {
  key: string;
  name: string;
  imageUrl: string;
}

export interface ChampionInfo {
  key: string;
  name: string;
  cost: number;
  imageUrl: string;
  splashImageUrl: string;
  traits: ChampionTraitRef[];
  abilityName: string;
  abilityDesc: string;
}

export interface ComponentInfo {
  key: string;
  name: string;
  imageUrl: string;
}

export interface ItemInfo {
  key: string;
  name: string;
  imageUrl: string;
  category: string;
  components: string[];
  description: string;
}

export interface AugmentInfo {
  key: string;
  name: string;
  tier: string; // silver | gold | prismatic
  opTier: string;
  imageUrl: string;
  description: string;
}

export interface CompUnitItem {
  key: string;
  name: string;
  imageUrl: string;
  components: string[];
}

export interface CompUnit {
  key: string;
  name: string;
  cost: number;
  imageUrl: string;
  splashImageUrl: string;
  traits: (string | ChampionTraitRef)[];
  star: number;
  isCore: boolean;
  priority: number | null;
  role: string;
  items: CompUnitItem[];
}

export interface CompTrait {
  key: string;
  name: string;
  imageUrl: string;
  count: number;
  style: number;
  levels: TraitLevel[];
}

export interface RegionStats {
  tier: string;
  score: number;
  avgPlacement: number;
  winRate: number;
  top2Rate?: number;
  top4Rate: number;
  pickRate: number;
  pickRatePerLobby?: number;
  smallSample?: boolean;
  count: number;
}

export interface TransitionUnit {
  key: string;
  name: string;
  cost: number;
  imageUrl: string;
  cell: { x: number; y: number } | null;
}

export interface TransitionBoard {
  level: number;
  winRate: number | null;
  play: number;
  units: TransitionUnit[];
}

export interface CompInfo {
  id: string;
  labDeckId?: string;
  name: string;
  tier: string;
  rank: number;
  cost: number;
  teamCode: string;
  strategyLevel: number;
  level: number;
  isReroll: boolean;
  difficulty: number;
  strategyTag: string;
  coreCarryKey: string;
  coreCarrySplash: string;
  coreCarryTile: string;
  stats: RegionStats;
  krStats: RegionStats | null;
  twStats: RegionStats | null;
  krTop4GapPct: number | null;
  krPickGapPct: number | null;
  timeGapScore: number;
  isStealPick: boolean;
  units: CompUnit[];
  traits: CompTrait[];
  recommendedAugments: AugmentInfo[];
  earlyBoard: TransitionBoard | null;
  middleBoard: TransitionBoard | null;
}

export interface TftDataset {
  meta: {
    season: number;
    patch: string;
    source: string;
    syncedAt: string;
    krCompsCount: number;
    twCompsCount: number;
    totalMergedComps: number;
    augmentsCount: number;
  };
  traits: TraitInfo[];
  champions: ChampionInfo[];
  components: ComponentInfo[];
  items: ItemInfo[];
  augments: AugmentInfo[];
  comps: CompInfo[];
}

export type OpeningSituation =
  | 'econ'
  | 'winstreak'
  | 'losestreak'
  | 'prismatic'
  | 'double_emblem';

export interface ConditionState {
  emblems: string[]; // trait keys (max 3)
  champions: string[]; // champion keys (max 6)
  components: string[]; // component keys (max 6, duplicates allowed)
  situations: OpeningSituation[];
}

export interface EmblemMatchDetail {
  traitKey: string;
  traitName: string;
  traitImageUrl: string;
  statusLabel: '已開羈絆' | '主羈絆' | '補開羈絆';
  holderName: string;
  holderImageUrl: string;
  sampleGames: number;
}

export interface CraftableItemMatch {
  itemKey: string;
  itemName: string;
  itemImageUrl: string;
  holderName: string;
}

export interface CompMatchResult {
  comp: CompInfo;
  fitScore: number;
  matchedEmblems: EmblemMatchDetail[];
  matchedUnits: CompUnit[];
  craftableItems: CraftableItemMatch[];
  isFullEmblemMatch: boolean;
  totalConditions: number;
  matchedConditionsCount: number;
}

export type MainTab =
  | 'opening'
  | 'transition-squads'
  | 'transition-units'
  | 'opening-guide'
  | 'economy-rhythm';

export type ConditionTab = 'emblems' | 'champions' | 'components';
