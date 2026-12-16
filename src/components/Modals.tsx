import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  Flame,
  RefreshCw,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import type { CompMatchResult, ComponentInfo, TftDataset } from '../types';
import {
  formatPct,
  getCarouselPriority,
  getCostBorderClass,
  getTierBadgeStyle,
} from '../utils/matchEngine';
import { HexBoard } from './HexBoard';

/* ---------- 1. 資料來源 Modal ---------- */
interface DataSourceModalProps {
  open: boolean;
  onClose: () => void;
  meta: TftDataset['meta'];
  isSyncing: boolean;
  syncError: string | null;
  isStaticMode?: boolean;
  onTriggerSync: () => void;
}

export const DataSourceModal: React.FC<DataSourceModalProps> = ({
  open,
  onClose,
  meta,
  isSyncing,
  syncError,
  isStaticMode = false,
  onTriggerSync,
}) => {
  if (!open) return null;
  const syncedDate = new Date(meta.syncedAt).toLocaleString('zh-TW', {
    hour12: false,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-400" />
            資料來源與 OP.GG 即時同步狀態
          </h3>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">主要資料來源</span>
            <span className="font-semibold text-[var(--text-primary)]">{meta.source}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">目前版本</span>
            <span className="font-semibold text-orange-400">
              S{meta.season} · {meta.patch}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">韓服／台服陣容數</span>
            <span className="font-mono text-[var(--text-primary)]">
              韓服 {meta.krCompsCount} 套 · 台服 {meta.twCompsCount} 套（合併 {meta.totalMergedComps} 套）
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">增幅裝置（海克斯）庫</span>
            <span className="font-mono text-[var(--text-primary)]">{meta.augmentsCount} 個</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">最後同步時間</span>
            <span className="font-mono text-[var(--text-secondary)]">{syncedDate}</span>
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          {isStaticMode
            ? '目前運作於 GitHub Pages 靜態分享模式，資料由 GitHub Actions 每 6 小時自動從 OP.GG 抓取韓服（KR）與台服（TW）最新統計並重新發佈，朋友無須安裝即可直接打開網址使用。'
            : '本工具直接透過後端快取抓取 OP.GG 繁體中文版（韓服 KR 與台服 TW）之即時對局統計與陣容評級，並保留最後一次成功快取確保查詢零延遲。'}
        </p>

        {syncError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-400">
            同步發生錯誤：{syncError}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            className="rounded-lg px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            關閉
          </button>
          <button
            onClick={onTriggerSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-60 px-4 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing
              ? '正在同步 OP.GG...'
              : isStaticMode
              ? '重新載入最新雲端快取'
              : '立即從 OP.GG 同步最新數據'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- 2. 我的戰績 Modal (無登入本機記憶 Riot ID) ---------- */
interface SummonerModalProps {
  open: boolean;
  onClose: () => void;
  isStaticMode?: boolean;
}

interface SummonerResult {
  found: boolean;
  opggUrl?: string;
  riotId?: string;
  region?: string;
  rankText?: string;
  recentPlacements?: number[];
  message?: string;
  error?: string;
}

export const SummonerModal: React.FC<SummonerModalProps> = ({
  open,
  onClose,
  isStaticMode = false,
}) => {
  const [riotId, setRiotId] = useState(() => localStorage.getItem('tft_riot_id') || '');
  const [region, setRegion] = useState(() => localStorage.getItem('tft_region') || 'tw2');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SummonerResult | null>(null);

  useEffect(() => {
    if (open && riotId.includes('#') && !data && !isStaticMode) {
      // auto query saved Riot ID on open
      void handleQuery();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleQuery = async () => {
    if (!riotId.includes('#')) {
      setData({ found: false, error: '請輸入完整 Riot ID，例如：玩家名稱#TW2' });
      return;
    }
    localStorage.setItem('tft_riot_id', riotId.trim());
    localStorage.setItem('tft_region', region);

    if (isStaticMode) {
      setData({
        found: true,
        riotId: riotId.trim(),
        region,
        rankText: '已記住帳號',
        message: 'GitHub Pages 靜態分享版無須後端伺服器，已為您記住 Riot ID，請點選右下方「開啟 OP.GG 戰績頁」直接檢視完整對局紀錄。',
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/summoner?riotId=${encodeURIComponent(riotId.trim())}&region=${encodeURIComponent(region)}`
      );
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setData({
          found: true,
          riotId: riotId.trim(),
          region,
          rankText: '已記住帳號',
          message: '目前為純靜態模式，請點擊下方按鈕直接前往您的 OP.GG 戰績頁。',
        });
        return;
      }
      const json = (await res.json()) as SummonerResult;
      setData(json);
    } catch {
      setData({ found: false, error: '查詢失敗，請改由下方按鈕直接開啟 OP.GG 戰績頁。' });
    } finally {
      setLoading(false);
    }
  };

  const directOpggUrl = (() => {
    const [n, t] = riotId.split('#');
    if (!n || !t) return 'https://op.gg/zh-tw/tft';
    return `https://op.gg/zh-tw/tft/summoners/${region}/${encodeURIComponent(n.trim())}-${encodeURIComponent(t.trim())}`;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-orange-400" />
            我的戰績（免登入本機記憶）
          </h3>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-orange-500"
          >
            <option value="tw2">台服 TW2</option>
            <option value="kr">韓服 KR</option>
            <option value="na1">美服 NA</option>
            <option value="jp1">日服 JP</option>
          </select>
          <input
            type="text"
            value={riotId}
            onChange={(e) => setRiotId(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
            placeholder="輸入 Riot ID（例：Faker#KR1）"
            className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-orange-500"
          />
          <button
            onClick={handleQuery}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg bg-orange-500 hover:bg-orange-600 px-3 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <Search className="h-3.5 w-3.5" />
            {loading ? '查詢中' : '查詢'}
          </button>
        </div>

        {data?.error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-400">
            {data.error}
          </div>
        )}

        {data && !data.error && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[var(--text-primary)]">{data.riotId}</span>
              <span className="rounded bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-400">
                {data.rankText}
              </span>
            </div>

            {data.recentPlacements && data.recentPlacements.length > 0 ? (
              <div>
                <div className="text-[11px] text-[var(--text-muted)] mb-1.5">近期對局名次</div>
                <div className="flex flex-wrap gap-1.5">
                  {data.recentPlacements.map((p, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-xs font-bold ${
                        p === 1
                          ? 'bg-amber-500/25 text-amber-300 border border-amber-500/50'
                          : p <= 4
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-zinc-700/40 text-zinc-400 border border-zinc-600/40'
                      }`}
                    >
                      #{p}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[var(--text-muted)]">
                {data.message || '點擊下方按鈕直接於 OP.GG 檢視完整對戰紀錄與細項。'}
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-[var(--text-muted)]">
            帳號僅儲存於本機瀏覽器，無須註冊登入
          </span>
          <a
            href={directOpggUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-orange-500/50 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-400 hover:bg-orange-500/25 transition"
          >
            開啟 OP.GG 戰績頁
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
};

/* ---------- 3. 契合度公式說明 Modal ---------- */
export const FormulaModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl space-y-3.5 text-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[var(--text-primary)]">契合度評分說明</h3>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-[var(--text-secondary)] leading-relaxed">
          <div className="rounded-lg bg-[var(--bg-app)] p-3 border border-[var(--border-subtle)]">
            <div className="font-bold text-orange-400 mb-1">1. 轉職徽章權重（佔比 55%）</div>
            依命中已選徽章比例，並區分「主羈絆」、「已開羈絆」與「補開羈絆」給予不同加成。
          </div>
          <div className="rounded-lg bg-[var(--bg-app)] p-3 border border-[var(--border-subtle)]">
            <div className="font-bold text-emerald-400 mb-1">2. 棋子重疊度（佔比 25%）</div>
            比對最終陣容核心主 C／主坦以及前中期過渡陣容中的橋樑單卡命中數量。
          </div>
          <div className="rounded-lg bg-[var(--bg-app)] p-3 border border-[var(--border-subtle)]">
            <div className="font-bold text-sky-400 mb-1">3. 散件可合成裝備（佔比 20%）</div>
            計算手上散件可直接合成該陣容核心輸出／前排三件套的覆蓋率。
          </div>
          <div className="rounded-lg bg-[var(--bg-app)] p-3 border border-[var(--border-subtle)]">
            <div className="font-bold text-[var(--text-primary)] mb-1">4. 版本強度與開局狀況修正</div>
            結合 OP.GG 韓服平均名次、台韓服時間差偷分指標與「開局狀況」加權微調（總分 0～99）。
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- 4. 陣容詳情 Modal ---------- */
interface CompDetailModalProps {
  result: CompMatchResult | null;
  componentsTable: ComponentInfo[];
  onClose: () => void;
  onCopySuccess?: (compName: string) => void;
}

export const CompDetailModal: React.FC<CompDetailModalProps> = ({
  result,
  componentsTable,
  onClose,
  onCopySuccess,
}) => {
  const [copied, setCopied] = useState(false);
  if (!result) return null;

  const { comp, fitScore, craftableItems } = result;
  const priorityComps = getCarouselPriority(comp, componentsTable);

  const copyCode = async () => {
    if (!comp.teamCode) return;
    try {
      await navigator.clipboard.writeText(comp.teamCode);
      setCopied(true);
      onCopySuccess?.(comp.name);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl space-y-4 my-auto max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-3">
            <img
              src={comp.coreCarryTile}
              alt={comp.name}
              className="h-12 w-12 rounded-xl border border-orange-500/50 object-cover"
            />
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex h-5 min-w-5 items-center justify-center rounded px-1.5 text-xs font-bold ${getTierBadgeStyle(
                    comp.tier
                  )}`}
                >
                  {comp.tier}
                </span>
                <h3 className="text-lg font-bold text-[var(--text-primary)]">{comp.name}</h3>
                {comp.isStealPick && (
                  <span className="inline-flex items-center gap-1 rounded bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-400">
                    <Flame className="h-3 w-3" />
                    韓服偷分推薦
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {comp.strategyTag} · 契合度 {fitScore} · 總費用 {comp.cost} 金
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {comp.teamCode && (
              <button
                onClick={copyCode}
                className="inline-flex items-center gap-1 rounded-lg bg-orange-500 hover:bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? '已複製代碼' : '複製陣容碼'}
              </button>
            )}
            <button
              onClick={onClose}
              className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* KR vs TW Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] p-3">
            <div className="text-[11px] text-[var(--text-muted)]">韓服平均名次</div>
            <div className="text-base font-bold text-orange-400 mt-0.5">
              {comp.krStats ? comp.krStats.avgPlacement.toFixed(2) : '—'}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] p-3">
            <div className="text-[11px] text-[var(--text-muted)]">韓服前四 / 吃雞</div>
            <div className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              {formatPct(comp.krStats?.top4Rate)} / {formatPct(comp.krStats?.winRate)}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] p-3">
            <div className="text-[11px] text-[var(--text-muted)]">台服前四率</div>
            <div className="text-base font-bold text-[var(--text-primary)] mt-0.5">
              {formatPct(comp.twStats?.top4Rate)}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] p-3">
            <div className="text-[11px] text-[var(--text-muted)]">韓／台登場率</div>
            <div className="text-sm font-bold text-emerald-400 mt-0.5">
              {comp.krStats ? `${(comp.krStats.pickRate * 100).toFixed(2)}%` : '—'} /{' '}
              {comp.twStats ? `${(comp.twStats.pickRate * 100).toFixed(2)}%` : '冷門'}
            </div>
          </div>
        </div>

        {/* 選秀搶裝順序 */}
        {priorityComps.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs">
            <span className="font-bold text-orange-400">選秀搶裝優先級：</span>
            {priorityComps.map((pc, idx) => (
              <React.Fragment key={pc.key}>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] px-2 py-0.5">
                  <img src={pc.imageUrl} alt={pc.name} className="h-4 w-4 rounded-sm" />
                  <span className="font-medium text-[var(--text-primary)]">{pc.name}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">×{pc.count}</span>
                </span>
                {idx < priorityComps.length - 1 && (
                  <span className="text-[var(--text-muted)]">&gt;</span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* 7x4 Hex Board */}
        <HexBoard comp={comp} />

        {/* Full Units & Recommended Items */}
        <div>
          <h4 className="text-xs font-bold text-[var(--text-secondary)] mb-2">最終陣容與核心裝備配置</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {comp.units.map((u, idx) => (
              <div
                key={`${u.key}-${idx}`}
                className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2"
              >
                <div
                  className={`h-10 w-10 overflow-hidden rounded border-2 shrink-0 ${getCostBorderClass(
                    u.cost
                  )}`}
                >
                  <img src={u.imageUrl} alt={u.name} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                      {u.name}
                    </span>
                    {u.isCore && (
                      <span className="rounded bg-orange-500/20 px-1 text-[9px] font-bold text-orange-400">
                        核心
                      </span>
                    )}
                  </div>
                  {u.items.length > 0 ? (
                    <div className="mt-1 flex items-center gap-1">
                      {u.items.map((it, i) => (
                        <img
                          key={`${it.key}-${i}`}
                          src={it.imageUrl}
                          alt={it.name}
                          title={it.name}
                          className="h-4 w-4 rounded border border-white/15"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{u.cost} 費羈絆卡</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {craftableItems.length > 0 && (
          <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-3 text-xs">
            <span className="font-bold text-orange-400">目前散件可直接合成：</span>
            <span className="text-[var(--text-primary)]">
              {craftableItems.map((i) => `${i.itemName}（給 ${i.holderName}）`).join('、')}
            </span>
          </div>
        )}

        {/* Early / Middle Transition Boards */}
        {(comp.earlyBoard || comp.middleBoard) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {comp.earlyBoard && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
                <div className="text-xs font-bold text-emerald-400 mb-2">
                  前期過渡參考（Lv.{comp.earlyBoard.level}）
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {comp.earlyBoard.units.map((u, i) => (
                    <div key={`${u.key}-${i}`} className="flex flex-col items-center w-10">
                      <img
                        src={u.imageUrl}
                        alt={u.name}
                        className={`h-8 w-8 rounded border-2 ${getCostBorderClass(u.cost)}`}
                      />
                      <span className="text-[10px] text-[var(--text-secondary)] truncate w-full text-center mt-0.5">
                        {u.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {comp.middleBoard && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-3">
                <div className="text-xs font-bold text-sky-400 mb-2">
                  中期過渡參考（Lv.{comp.middleBoard.level}）
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {comp.middleBoard.units.map((u, i) => (
                    <div key={`${u.key}-${i}`} className="flex flex-col items-center w-10">
                      <img
                        src={u.imageUrl}
                        alt={u.name}
                        className={`h-8 w-8 rounded border-2 ${getCostBorderClass(u.cost)}`}
                      />
                      <span className="text-[10px] text-[var(--text-secondary)] truncate w-full text-center mt-0.5">
                        {u.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Augments */}
        <div>
          <h4 className="text-xs font-bold text-[var(--text-secondary)] mb-2">推薦 2-1 / 核心海克斯</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {comp.recommendedAugments.map((aug) => (
              <div
                key={aug.key}
                className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] p-2.5"
              >
                <img src={aug.imageUrl} alt={aug.name} className="h-7 w-7 rounded shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                    <span>{aug.name}</span>
                    <span className="rounded bg-orange-500/15 px-1 py-0.2 text-[10px] text-orange-400">
                      {aug.opTier}級
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] line-clamp-2 mt-0.5">
                    {aug.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
