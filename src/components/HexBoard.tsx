import React, { useMemo, useState } from 'react';
import type { CompInfo, CompUnit, TransitionUnit } from '../types';
import { getCostBorderClass } from '../utils/matchEngine';

interface HexBoardProps {
  comp: CompInfo;
}

interface PlacedUnit {
  key: string;
  name: string;
  cost: number;
  imageUrl: string;
  role?: string;
  isCore?: boolean;
  items?: { key: string; name: string; imageUrl: string }[];
  x: number; // 0..6 (7 columns)
  y: number; // 0..3 (4 rows: 0=最前排, 3=最後排)
}

function autoPlaceFinalUnits(units: CompUnit[]): PlacedUnit[] {
  const occupied = new Set<string>();
  const placeAt = (cols: number[], rows: number[]) => {
    for (const r of rows) {
      for (const c of cols) {
        const k = `${c},${r}`;
        if (!occupied.has(k)) {
          occupied.add(k);
          return { x: c, y: r };
        }
      }
    }
    return { x: 3, y: 1 };
  };

  // Sort: tanks front, carries back, others fill naturally
  const ordered = [...units].sort((a, b) => {
    const rank = (u: CompUnit) =>
      u.role === 'tank' ? 0 : u.role === 'other' ? 1 : u.role === 'cap' ? 2 : 3;
    return rank(a) - rank(b);
  });

  return ordered.slice(0, 10).map((u, idx) => {
    let pos: { x: number; y: number };
    if (u.role === 'tank') {
      pos = placeAt([3, 2, 4, 1, 5, 0, 6], [0, 1]);
    } else if (u.role === 'carry') {
      const carryCols = idx % 2 === 0 ? [6, 0, 5, 1, 4, 2, 3] : [0, 6, 1, 5, 2, 4, 3];
      pos = placeAt(carryCols, [3, 2]);
    } else if (u.role === 'cap') {
      pos = placeAt([1, 5, 2, 4, 0, 6, 3], [2, 3, 0]);
    } else {
      // other units split between mid-front and mid-back
      pos = placeAt([2, 4, 1, 5, 3, 0, 6], [1, 0, 2, 3]);
    }

    return {
      key: u.key,
      name: u.name,
      cost: u.cost,
      imageUrl: u.imageUrl,
      role: u.role,
      isCore: u.isCore,
      items: u.items,
      x: pos.x,
      y: pos.y,
    };
  });
}

function mapTransitionUnits(units: TransitionUnit[]): PlacedUnit[] {
  const occupied = new Set<string>();
  return units.map((u, i) => {
    // OP.GG cell uses y: 1..4 (1=front or 4=back), x: 0..6 or 1..7
    let x = u.cell?.x ?? (i * 2) % 7;
    let y = u.cell?.y !== undefined ? Math.max(0, Math.min(3, u.cell.y - 1)) : i < 3 ? 0 : 3;
    x = Math.max(0, Math.min(6, x));
    while (occupied.has(`${x},${y}`)) {
      x = (x + 1) % 7;
      if (occupied.has(`${x},${y}`)) y = (y + 1) % 4;
    }
    occupied.add(`${x},${y}`);
    return {
      key: u.key,
      name: u.name,
      cost: u.cost,
      imageUrl: u.imageUrl,
      x,
      y,
    };
  });
}

export const HexBoard: React.FC<HexBoardProps> = ({ comp }) => {
  const [stage, setStage] = useState<'final' | 'middle' | 'early'>('final');

  const placedMap = useMemo(() => {
    let list: PlacedUnit[];
    if (stage === 'early' && comp.earlyBoard) {
      list = mapTransitionUnits(comp.earlyBoard.units);
    } else if (stage === 'middle' && comp.middleBoard) {
      list = mapTransitionUnits(comp.middleBoard.units);
    } else {
      list = autoPlaceFinalUnits(comp.units);
    }

    const map = new Map<string, PlacedUnit>();
    for (const p of list) {
      map.set(`${p.x},${p.y}`, p);
    }
    return map;
  }, [comp, stage]);

  const rows = [0, 1, 2, 3];
  const cols = [0, 1, 2, 3, 4, 5, 6];

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-primary)]">7×4 戰棋站位棋盤</span>
          <span className="text-[11px] text-[var(--text-muted)]">
            {stage === 'final' ? '依角色定位建議站位（上為前排、下為後排）' : 'OP.GG 實戰過渡對局站位'}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[var(--bg-panel)] p-0.5 border border-[var(--border-subtle)] text-[11px]">
          {comp.earlyBoard && (
            <button
              onClick={() => setStage('early')}
              className={`px-2 py-0.5 rounded font-medium cursor-pointer transition ${
                stage === 'early'
                  ? 'bg-emerald-500 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              前期 Lv.{comp.earlyBoard.level}
            </button>
          )}
          {comp.middleBoard && (
            <button
              onClick={() => setStage('middle')}
              className={`px-2 py-0.5 rounded font-medium cursor-pointer transition ${
                stage === 'middle'
                  ? 'bg-sky-500 text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              中期 Lv.{comp.middleBoard.level}
            </button>
          )}
          <button
            onClick={() => setStage('final')}
            className={`px-2 py-0.5 rounded font-medium cursor-pointer transition ${
              stage === 'final'
                ? 'bg-orange-500 text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            最終成型
          </button>
        </div>
      </div>

      {/* 7x4 Staggered Hex Grid */}
      <div className="flex flex-col items-center justify-center py-2 overflow-x-auto">
        <div className="space-y-1.5 min-w-[360px]">
          {rows.map((r) => (
            <div
              key={r}
              className={`flex items-center gap-1.5 ${r % 2 === 1 ? 'pl-6' : 'pr-6'}`}
            >
              {cols.map((c) => {
                const unit = placedMap.get(`${c},${r}`);
                const isFront = r <= 1;
                return (
                  <div
                    key={`${c}-${r}`}
                    className="relative group/hex flex items-center justify-center w-11 h-12"
                    title={
                      unit
                        ? `${unit.name}（${unit.cost}費）${
                            unit.items?.length ? ' · ' + unit.items.map((i) => i.name).join(' / ') : ''
                          }`
                        : isFront
                        ? '前排格'
                        : '後排格'
                    }
                  >
                    {unit ? (
                      <>
                        <div
                          className={`w-11 h-12 p-[2px] hex-portrait transition-transform group-hover/hex:scale-110 ${
                            unit.role === 'carry' || unit.isCore
                              ? 'bg-gradient-to-b from-orange-400 to-amber-600 shadow-md shadow-orange-500/30'
                              : unit.role === 'tank'
                              ? 'bg-gradient-to-b from-sky-400 to-blue-600'
                              : 'bg-zinc-500/70'
                          }`}
                        >
                          <div className="w-full h-full overflow-hidden bg-zinc-900 hex-portrait">
                            <img
                              src={unit.imageUrl}
                              alt={unit.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>

                        {/* Item Strip */}
                        {unit.items && unit.items.length > 0 && (
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-10 flex items-center gap-[1px] bg-black/75 rounded px-0.5 py-[1px]">
                            {unit.items.slice(0, 3).map((it, idx) => (
                              <img
                                key={`${it.key}-${idx}`}
                                src={it.imageUrl}
                                alt={it.name}
                                className="h-3 w-3 rounded-[2px]"
                              />
                            ))}
                          </div>
                        )}

                        {/* Name Pill */}
                        <span
                          className={`absolute -top-1.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded px-1 py-0 text-[9px] font-bold bg-zinc-950/90 text-zinc-100 border ${getCostBorderClass(
                            unit.cost
                          )}`}
                        >
                          {unit.name}
                        </span>
                      </>
                    ) : (
                      <div
                        className={`w-10 h-11 hex-portrait border transition ${
                          isFront
                            ? 'bg-zinc-800/35 dark:bg-zinc-800/50 border-white/5'
                            : 'bg-zinc-800/20 dark:bg-zinc-900/55 border-white/5'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
