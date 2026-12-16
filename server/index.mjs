import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncOpgg } from './sync-opgg.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CACHE_FILE = path.join(ROOT_DIR, 'data', 'opgg-cache.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PORT = Number(process.env.PORT || 3456);

let syncInProgress = null;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

async function readCache() {
  try {
    const raw = await fs.readFile(CACHE_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function fetchSummonerOpgg(region, riotId) {
  const [rawName, rawTag] = riotId.split('#');
  if (!rawName || !rawTag) {
    throw new Error('請輸入完整 Riot ID 格式，例如：玩家名稱#TW2');
  }
  const slug = `${encodeURIComponent(rawName.trim())}-${encodeURIComponent(rawTag.trim())}`;
  const opggUrl = `https://op.gg/zh-tw/tft/summoners/${encodeURIComponent(region)}/${slug}`;

  const res = await fetch(opggUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
    },
  });

  const html = await res.text();
  if (!res.ok) {
    return {
      found: false,
      opggUrl,
      riotId,
      region,
      message: '找不到此召喚師資料，請確認 Riot ID 與伺服器是否正確，或直接前往 OP.GG 查看。',
    };
  }

  // Extract basic summary info from OP.GG RSC payload or meta tags
  const titleMatch = html.match(/<title>(.*?)<\/title>/);
  const descMatch = html.match(/<meta name="description" content="([^"]*)"/);

  // Try to extract recent placements from embedded JSON chunks
  const chunks = [];
  const regex = /self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g;
  let m;
  while ((m = regex.exec(html)) !== null) {
    try {
      chunks.push(JSON.parse(`"${m[1]}"`));
    } catch {
      // ignore
    }
  }
  const combined = chunks.join('\n');
  const placements = [];
  const placementMatches = combined.matchAll(/"placement":([1-8])/g);
  for (const pm of placementMatches) {
    placements.push(Number(pm[1]));
    if (placements.length >= 20) break;
  }

  const tierMatch = combined.match(/"tier":"(CHALLENGER|GRANDMASTER|MASTER|DIAMOND|EMERALD|PLATINUM|GOLD|SILVER|BRONZE|IRON)"/);
  const divisionMatch = combined.match(/"division":(\d+)/);
  const lpMatch = combined.match(/"lp":(\d+)/);

  const tierMap = {
    CHALLENGER: '菁英',
    GRANDMASTER: '宗師',
    MASTER: '大師',
    DIAMOND: '鑽石',
    EMERALD: '翡翠',
    PLATINUM: '白金',
    GOLD: '金牌',
    SILVER: '銀牌',
    BRONZE: '銅牌',
    IRON: '鐵牌',
  };

  return {
    found: true,
    opggUrl,
    riotId,
    region,
    title: titleMatch?.[1] || riotId,
    summary: descMatch?.[1] || '',
    rankText: tierMatch
      ? `${tierMap[tierMatch[1]] || tierMatch[1]}${divisionMatch ? ` ${divisionMatch[1]}` : ''}${lpMatch ? ` · ${lpMatch[1]} LP` : ''}`
      : '請點擊前往 OP.GG 檢視完整牌階',
    recentPlacements: placements.slice(0, 10),
  };
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (pathname === '/api/tft-data' && req.method === 'GET') {
    let data = await readCache();
    if (!data) {
      data = await syncOpgg({ includeDetails: true });
    }
    sendJson(res, 200, data);
    return;
  }

  if (pathname === '/api/sync' && req.method === 'POST') {
    try {
      if (!syncInProgress) {
        syncInProgress = syncOpgg({ includeDetails: true }).finally(() => {
          syncInProgress = null;
        });
      }
      const data = await syncInProgress;
      sendJson(res, 200, { ok: true, data });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err?.message || '同步失敗' });
    }
    return;
  }

  if (pathname === '/api/summoner' && req.method === 'GET') {
    const riotId = urlObj.searchParams.get('riotId') || '';
    const region = urlObj.searchParams.get('region') || 'tw2';
    try {
      const info = await fetchSummonerOpgg(region, riotId);
      sendJson(res, 200, info);
    } catch (err) {
      sendJson(res, 400, { found: false, error: err?.message || '查詢失敗' });
    }
    return;
  }

  // Static files from dist/
  try {
    let filePath = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
    let stat = await fs.stat(filePath).catch(() => null);
    if (!stat || stat.isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
      stat = await fs.stat(filePath).catch(() => null);
    }
    if (stat) {
      const ext = path.extname(filePath).toLowerCase();
      const content = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(content);
      return;
    }
  } catch {
    // ignore
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('找不到頁面');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[戰棋工具後端] 已啟動於 http://localhost:${PORT}`);
});
