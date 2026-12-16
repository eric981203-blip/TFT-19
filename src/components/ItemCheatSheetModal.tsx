import React, { useMemo, useState } from 'react';
import { Hammer, X } from 'lucide-react';
import type { CompInfo, ComponentInfo, ItemInfo } from '../types';

interface ItemCheatSheetModalProps {
  open: boolean;
  onClose: () => void;
  components: ComponentInfo[];
  items: ItemInfo[];
  comps: CompInfo[];
}

export const ItemCheatSheetModal: React.FC<ItemCheatSheetModalProps> = ({
  open,
  onClose,
  components,
  items,
  comps,
}) => {
  const [selectedCompKey, setSelectedCompKey] = useState<string | null>(null);

  const activeCompKey = selectedCompKey || components[0]?.key || null;

  const craftableRecipes = useMemo(() => {
    if (!activeCompKey) return [];
    const compMap = new Map(components.map((c) => [c.key, c]));

    return items
      .filter((it) => it.components && it.components.includes(activeCompKey))
      .map((it) => {
        const usedInComps = comps.filter((c) =>
          c.units.some((u) => u.items.some((ui) => ui.key === it.key))
        );
        const partnerKey =
          it.components[0] === activeCompKey ? it.components[1] : it.components[0];
        const partner = compMap.get(partnerKey);
        return {
          item: it,
          partner,
          usedInComps: usedInComps.slice(0, 3),
          usageCount: usedInComps.length,
        };
      })
      .sort((a, b) => b.usageCount - a.usageCount);
  }, [activeCompKey, components, items, comps]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Hammer className="h-4 w-4 text-orange-400" />
              S19 裝備合成速查圖鑑（點擊散件查合成與適用陣容）
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              參考 Blitz 與戰棋資料站設計：選定手上的基礎散件，立即檢視可合成之成裝配方與熱門出場陣容。
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 10 Basic Components Picker */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {components.map((cp) => {
            const active = cp.key === activeCompKey;
            return (
              <button
                key={cp.key}
                onClick={() => setSelectedCompKey(cp.key)}
                className={`flex flex-col items-center rounded-xl border p-2 transition cursor-pointer ${
                  active
                    ? 'border-orange-500 bg-orange-500/15 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-app)] hover:border-[var(--border-strong)]'
                }`}
              >
                <img src={cp.imageUrl} alt={cp.name} className="h-8 w-8 rounded" />
                <span className="mt-1 text-[10px] font-medium text-center leading-tight line-clamp-1">
                  {cp.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Craftable Completed Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {craftableRecipes.map(({ item, partner, usedInComps, usageCount }) => (
            <div
              key={item.key}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/70 p-3 flex flex-col justify-between space-y-2"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-10 w-10 rounded-lg border border-orange-500/40 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {item.name}
                      </div>
                      {partner && (
                        <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                          <span>搭配：</span>
                          <img src={partner.imageUrl} alt={partner.name} className="h-3.5 w-3.5 rounded-sm" />
                          <span>{partner.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-orange-400 shrink-0">
                    {usageCount} 套愛用
                  </span>
                </div>

                <p className="mt-2 text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                  {item.description || '核心成型裝備'}
                </p>
              </div>

              {usedInComps.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-1">
                  {usedInComps.map((c) => (
                    <span
                      key={c.id}
                      className="rounded bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] border border-[var(--border-subtle)]"
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
