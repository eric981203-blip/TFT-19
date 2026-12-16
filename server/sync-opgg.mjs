import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const CACHE_FILE = path.join(DATA_DIR, 'opgg-cache.json');
const PUBLIC_CACHE_FILE = path.join(PUBLIC_DATA_DIR, 'opgg-cache.json');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
};

async function fetchText(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) {
    throw new Error(`抓取失敗 (${res.status}): ${url}`);
  }
  return res.text();
}

function extractNextFRows(html) {
  const regex = /self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g;
  const rows = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    try {
      const decoded = JSON.parse(`"${match[1]}"`);
      for (const line of decoded.split('\n')) {
        const colonIdx = line.indexOf(':');
        if (colonIdx > 0 && colonIdx <= 6) {
          const id = line.slice(0, colonIdx);
          const body = line.slice(colonIdx + 1);
          if (body.startsWith('[') || body.startsWith('{')) {
            try {
              rows.push({ id, data: JSON.parse(body) });
            } catch {
              // ignore non-JSON rows
            }
          }
        }
      }
    } catch {
      // ignore malformed chunk
    }
  }
  return rows;
}

function findDeep(obj, predicate) {
  if (!obj || typeof obj !== 'object') return null;
  if (predicate(obj)) return obj;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const found = findDeep(item, predicate);
      if (found) return found;
    }
  } else {
    for (const val of Object.values(obj)) {
      const found = findDeep(val, predicate);
      if (found) return found;
    }
  }
  return null;
}

function parseCompsHtml(html) {
  const rows = extractNextFRows(html);
  for (const row of rows) {
    const payloadWrap = findDeep(
      row.data,
      (o) =>
        o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        o.payload &&
        o.payload.tables &&
        o.payload.value &&
        Array.isArray(o.payload.value.comps)
    );
    if (payloadWrap) {
      return payloadWrap.payload;
    }
  }
  throw new Error('無法從 OP.GG 陣容頁面解析結構化資料');
}

function parseAugmentsHtml(html) {
  const rows = extractNextFRows(html);
  for (const row of rows) {
    const dataWrap = findDeep(
      row.data,
      (o) =>
        o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        Array.isArray(o.augments) &&
        o.metadata &&
        Array.isArray(o.metadata.augments)
    );
    if (dataWrap) {
      return dataWrap;
    }
  }
  return null;
}

function parseCompDetailHtml(html) {
  const rows = extractNextFRows(html);
  for (const row of rows) {
    const payloadWrap = findDeep(
      row.data,
      (o) =>
        o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        o.payload &&
        o.payload.value &&
        o.payload.value.comp
    );
    if (payloadWrap) {
      return payloadWrap.payload;
    }
  }
  return null;
}

function cleanDescription(desc = '') {
  return String(desc)
    .replace(/%i:[^%]+%/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferStrategyTag(comp) {
  const level = comp.strategyLevel || comp.level || 8;
  if (comp.isReroll) {
    const carry = comp.units?.find((u) => u.isCore && u.role === 'carry') || comp.units?.[0];
    const carryCost = carry?.cost || 2;
    if (carryCost <= 1) return `一費追三 · ${level} 人`;
    if (carryCost === 2) return `二費追三 · ${level} 人`;
    if (carryCost === 3) return `三費追三 · ${level} 人`;
    return `賭狗追三 · ${level} 人`;
  }
  if (level >= 9) return `速九 · ${level} 人`;
  if (level === 8) return `速八 · ${level} 人`;
  return `標準節奏 · ${level} 人`;
}

function buildRecommendedAugments(comp, augmentsPool) {
  const compText = [
    comp.name,
    ...(comp.traits || []).map((t) => t.name),
    ...(comp.units || []).map((u) => u.name),
  ].join(' ');

  const isReroll = Boolean(comp.isReroll);
  const isFast9 = (comp.strategyLevel || comp.level || 8) >= 9;
  const hasMagic = (comp.units || []).some((u) =>
    (u.items || []).some((it) =>
      (it.components || []).some((c) => c.includes('NeedlesslyLargeRod') || c.includes('TearOfTheGoddess'))
    )
  );
  const hasPhysical = (comp.units || []).some((u) =>
    (u.items || []).some((it) =>
      (it.components || []).some((c) => c.includes('BFSword') || c.includes('RecurveBow'))
    )
  );

  const scored = augmentsPool
    .filter((a) => a.opTier === 'OP' || a.opTier === 'S' || a.opTier === 'A')
    .map((aug) => {
      let score = aug.opTier === 'OP' ? 30 : aug.opTier === 'S' ? 20 : 10;
      const text = `${aug.name} ${aug.description}`;

      // Trait emblem/crown direct match
      for (const tr of comp.traits || []) {
        if (tr.name && text.includes(tr.name)) {
          score += 55;
        }
      }
      if (isReroll && /(重抽|刷新|2費|1費|3費|三星|交易|賭|小型禮包)/.test(text)) {
        score += 22;
      }
      if (isFast9 && /(經驗|升級|金幣|利息|連勝|升等|錢從天降|皇冠)/.test(text)) {
        score += 22;
      }
      if (hasMagic && /(魔攻|法力|魔棒|女神之淚|技能|施放)/.test(text)) {
        score += 12;
      }
      if (hasPhysical && /(物攻|攻速|暴擊|暴風之劍|反曲弓|吸血)/.test(text)) {
        score += 12;
      }
      if (/(道具|打鐵|重鑄|散件|潘朵拉|聖物|戰利品)/.test(text)) {
        score += 8;
      }
      if (compText.includes(aug.name)) {
        score += 25;
      }
      // Deterministic tiny tie-breaker per comp
      const hash = (comp.id.charCodeAt(0) + aug.key.charCodeAt(3)) % 5;
      return { aug, score: score + hash };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5).map(({ aug }) => ({
    key: aug.key,
    name: aug.name,
    tier: aug.tier,
    opTier: aug.opTier,
    imageUrl: aug.imageUrl,
    description: aug.description,
  }));
}

export async function syncOpgg({ includeDetails = true } = {}) {
  console.log('[OP.GG 同步] 開始抓取聯盟戰棋 S19 韓服與台服即時數據...');

  const [krHtml, twHtml, augHtml] = await Promise.all([
    fetchText('https://op.gg/zh-tw/tft/meta-trends/comps?region=kr'),
    fetchText('https://op.gg/zh-tw/tft/meta-trends/comps?region=tw'),
    fetchText('https://op.gg/zh-tw/tft/meta-trends/augments'),
  ]);

  const krPayload = parseCompsHtml(krHtml);
  const twPayload = parseCompsHtml(twHtml);
  const augData = parseAugmentsHtml(augHtml);

  const patchMatch = krHtml.match(/（(\d+\.\d+[a-z]?)版本）/);
  const patch = patchMatch?.[1] || '19.2';

  // Build lookup tables from KR payload (same zh-tw metadata)
  const championsTable = krPayload.tables.champions || [];
  const traitsTable = krPayload.tables.traits || [];
  const itemsTable = krPayload.tables.items || [];

  // Extract 10 basic component items
  const componentMap = new Map();
  for (const item of itemsTable) {
    for (const ci of item.componentItems || []) {
      if (!componentMap.has(ci.key)) {
        componentMap.set(ci.key, {
          key: ci.key,
          name: ci.name,
          imageUrl: ci.imageUrl,
        });
      }
    }
  }
  const components = Array.from(componentMap.values());

  // Normalize augments pool
  let augments = [];
  if (augData) {
    const tierByKey = new Map((augData.augments || []).map((a) => [a.key, a.opTier]));
    augments = (augData.metadata?.augments || []).map((a) => ({
      key: a.key,
      name: a.name,
      tier: a.tier, // silver | gold | prismatic
      opTier: tierByKey.get(a.key) || 'B',
      imageUrl: a.imageUrl,
      description: cleanDescription(a.description),
    }));
  }

  // Helper to resolve a raw OP.GG payload's comp
  const resolveComps = (payload, region) => {
    const cTable = payload.tables.champions || [];
    const tTable = payload.tables.traits || [];
    const iTable = payload.tables.items || [];

    return (payload.value.comps || []).map((raw) => {
      const units = (raw.units || []).map((u) => {
        const champ = cTable[u.champion] || {};
        const unitItems = (u.items || []).map((idx) => {
          const it = iTable[idx] || {};
          return {
            key: it.key || String(idx),
            name: it.name || '',
            imageUrl: it.imageUrl || '',
            components: it.components || [],
          };
        });
        return {
          key: champ.key || String(u.champion),
          name: champ.name || '',
          cost: champ.cost || 1,
          imageUrl: champ.imageUrl || '',
          splashImageUrl: champ.splashImageUrl || '',
          traits: champ.traits || [],
          star: u.star || 2,
          isCore: Boolean(u.isCore),
          priority: u.priority || null,
          role: u.role || 'other',
          items: unitItems,
        };
      });

      const traits = (raw.traits || [])
        .map((tr) => {
          const traitMeta = tTable[tr.trait] || {};
          return {
            key: traitMeta.key || String(tr.trait),
            name: traitMeta.name || '',
            imageUrl: traitMeta.imageUrl || '',
            count: tr.count || 0,
            style: tr.style || 0,
            levels: traitMeta.levels || [],
          };
        })
        .filter((t) => t.name && t.style > 0);

      const coreCarry =
        units.find((u) => u.isCore && u.role === 'carry') ||
        units.find((u) => u.isCore) ||
        units[0];

      return {
        id: raw.id,
        labDeckId: raw.labDeckId,
        name: raw.name,
        tier: raw.integratedTier?.tier || raw.stats?.tier || 'A',
        rank: raw.integratedTier?.rank || 99,
        cost: raw.cost || 0,
        teamCode: raw.teamCode || '',
        strategyLevel: raw.strategyLevel || raw.level || 8,
        level: raw.level || 8,
        isReroll: Boolean(raw.isReroll),
        difficulty: raw.difficulty || 2,
        strategyTag: '', // populated below
        coreCarryKey: coreCarry?.key || '',
        coreCarrySplash: coreCarry?.splashImageUrl || coreCarry?.imageUrl || '',
        coreCarryTile: coreCarry?.imageUrl || '',
        stats: raw.stats,
        region,
        units,
        traits,
      };
    });
  };

  const krComps = resolveComps(krPayload, 'kr');
  const twComps = resolveComps(twPayload, 'tw');

  // Index TW comps by id & normalized name
  const twById = new Map(twComps.map((c) => [c.id, c]));
  const twByName = new Map(twComps.map((c) => [c.name, c]));

  // Merge KR + TW
  const mergedMap = new Map();
  for (const kr of krComps) {
    const tw = twById.get(kr.id) || twByName.get(kr.name) || null;
    mergedMap.set(kr.id, {
      ...kr,
      krStats: kr.stats,
      twStats: tw?.stats || null,
    });
  }
  for (const tw of twComps) {
    if (!mergedMap.has(tw.id) && !Array.from(mergedMap.values()).some((m) => m.name === tw.name)) {
      mergedMap.set(tw.id, {
        ...tw,
        krStats: null,
        twStats: tw.stats,
      });
    }
  }

  let comps = Array.from(mergedMap.values()).map((comp) => {
    const krTop4 = comp.krStats?.top4Rate ?? comp.stats?.top4Rate ?? 0.5;
    const krAvg = comp.krStats?.avgPlacement ?? comp.stats?.avgPlacement ?? 4.5;
    const krPick = comp.krStats?.pickRate ?? comp.stats?.pickRate ?? 0.01;
    const twTop4 = comp.twStats?.top4Rate ?? null;
    const twPick = comp.twStats?.pickRate ?? 0;

    // Steal-pick score: strong in KR (high top4, low avg) while relatively underplayed in TW
    const pickGap = twPick > 0 ? (krPick - twPick) * 100 : krPick * 100;
    const top4Advantage = (krTop4 - 0.52) * 100;
    const timeGapScore = Math.round((top4Advantage * 1.4 + pickGap * 3.5 + (4.3 - krAvg) * 12) * 10) / 10;
    const isStealPick =
      (krTop4 >= 0.54 || krAvg <= 4.15) &&
      (!comp.twStats || twPick < krPick * 0.9 || twPick < 0.008);

    const strategyTag = inferStrategyTag(comp);
    const recommendedAugments = buildRecommendedAugments(comp, augments);

    return {
      ...comp,
      strategyTag,
      krTop4GapPct: twTop4 !== null ? Math.round((krTop4 - twTop4) * 1000) / 10 : null,
      krPickGapPct: comp.twStats ? Math.round((krPick - twPick) * 10000) / 100 : null,
      timeGapScore,
      isStealPick,
      recommendedAugments,
      earlyBoard: null,
      middleBoard: null,
    };
  });

  // Sort by integrated rank / tier
  const tierOrder = { OP: 0, S: 1, A: 2, B: 3, C: 4, D: 5 };
  comps.sort((a, b) => {
    const ta = tierOrder[a.tier] ?? 9;
    const tb = tierOrder[b.tier] ?? 9;
    if (ta !== tb) return ta - tb;
    return (a.krStats?.avgPlacement ?? 9) - (b.krStats?.avgPlacement ?? 9);
  });

  // Optionally fetch early & middle transition boards for top 15 comps
  if (includeDetails) {
    const targets = comps.slice(0, 15);
    console.log(`[OP.GG 同步] 抓取前 ${targets.length} 套熱門陣容的前中期過渡陣型...`);
    const batchSize = 5;
    for (let i = 0; i < targets.length; i += batchSize) {
      const batch = targets.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (comp) => {
          try {
            const html = await fetchText(`https://op.gg/zh-tw/tft/meta-trends/comps/${comp.id}`);
            const detail = parseCompDetailHtml(html);
            if (!detail) return;
            const cTable = detail.tables?.champions || [];
            const mapBoard = (board) => {
              if (!board || !Array.isArray(board.units)) return null;
              return {
                level: board.level || 5,
                winRate: board.play ? Math.round((board.win / board.play) * 100) : null,
                play: board.play || 0,
                units: board.units.map((u) => {
                  const ch = cTable[u.champion] || {};
                  return {
                    key: ch.key || String(u.champion),
                    name: ch.name || '',
                    cost: ch.cost || 1,
                    imageUrl: ch.imageUrl || '',
                    cell: u.cell || null,
                  };
                }),
              };
            };
            comp.earlyBoard = mapBoard(detail.value?.early);
            comp.middleBoard = mapBoard(detail.value?.middle);
          } catch {
            // Skip detail errors gracefully
          }
        })
      );
    }
  }

  // Build selectable traits (multi-unit traits used in S19 meta)
  const usedTraitKeys = new Set();
  for (const c of comps) {
    for (const t of c.traits) usedTraitKeys.add(t.key);
  }
  const traits = traitsTable
    .filter((t) => (Array.isArray(t.champions) ? t.champions.length : 0) >= 2 || usedTraitKeys.has(t.key))
    .filter((t) => (Array.isArray(t.champions) ? t.champions.length : 0) >= 2)
    .map((t) => ({
      key: t.key,
      name: t.name,
      imageUrl: t.imageUrl,
      description: cleanDescription(t.description),
      levels: (Array.isArray(t.levels) ? t.levels : []).map((lv) => ({
        count: lv.count,
        description: cleanDescription(lv.description),
        style: lv.style,
      })),
      champions: (Array.isArray(t.champions) ? t.champions : []).map((c) => ({
        key: c.key,
        name: c.name,
        cost: c.cost,
        imageUrl: c.tileImageUrl,
      })),
    }));

  // Clean champions list
  const champions = championsTable
    .map((c) => ({
      key: c.key,
      name: c.name,
      cost: c.cost || 1,
      imageUrl: c.imageUrl,
      splashImageUrl: c.splashImageUrl,
      traits: (c.traits || []).map((tr) => ({
        key: tr.key || tr,
        name: tr.name || '',
        imageUrl: tr.imageUrl || '',
      })),
      abilityName: c.ability?.name || '',
      abilityDesc: cleanDescription(c.ability?.description || ''),
    }))
    .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, 'zh-Hant'));

  const result = {
    meta: {
      season: 19,
      patch,
      source: 'OP.GG (韓服 KR + 台服 TW)',
      syncedAt: new Date().toISOString(),
      krCompsCount: krComps.length,
      twCompsCount: twComps.length,
      totalMergedComps: comps.length,
      augmentsCount: augments.length,
    },
    traits,
    champions,
    components,
    items: itemsTable.map((it) => ({
      key: it.key,
      name: it.name,
      imageUrl: it.imageUrl,
      category: it.category,
      components: it.components || [],
      description: cleanDescription(it.description),
    })),
    augments,
    comps,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CACHE_FILE, JSON.stringify(result, null, 2), 'utf-8');
  await fs.mkdir(PUBLIC_DATA_DIR, { recursive: true });
  await fs.writeFile(PUBLIC_CACHE_FILE, JSON.stringify(result), 'utf-8');
  console.log(
    `[OP.GG 同步完成] 版本 ${patch} · 合併陣容 ${comps.length} 套 (KR ${krComps.length} / TW ${twComps.length}) · 羈絆 ${traits.length} 個 · 英雄 ${champions.length} 位`
  );
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  syncOpgg().catch((err) => {
    console.error('[OP.GG 同步失敗]', err);
    process.exit(1);
  });
}
