import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const CATS_DIR = path.join(PUBLIC_DATA_DIR, 'categories');
const REG_CATS_DIR = path.join(PUBLIC_DATA_DIR, 'categories-regular');
const NAVS_DIR = path.join(PUBLIC_DATA_DIR, 'navs');
const REG_TER_PATH = path.join(PUBLIC_DATA_DIR, 'regular-ter.json');

let FINAPI_KEY = process.env.FINAPI_API_KEY || '';
if (!FINAPI_KEY && existsSync(path.join(ROOT_DIR, '.env'))) {
  const txt = readFileSync(path.join(ROOT_DIR, '.env'), 'utf8');
  const m = txt.match(/^FINAPI_API_KEY\s*=\s*(.+)$/m);
  if (m) FINAPI_KEY = m[1].trim().replace(/^["']|["']$/g, '');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const roundNum = (n, d = 2) => (n === null || n === undefined || !Number.isFinite(n) ? null : Number(n.toFixed(d)));
const round4 = (n) => Math.round(n * 10000) / 10000;

function parseCleanNumber(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const n = parseFloat(String(v).replace(/[%,₹,\s]/g, ''));
  return Number.isFinite(n) ? n : null;
}

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/\b(direct|regular|plan|option|growth|gr|fund|mutual|scheme|erstwhile|formerly)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function parseMfapiDate(ddmmyyyy) {
  const [dd, mm, yyyy] = String(ddmmyyyy || '').split('-');
  if (!dd || !mm || !yyyy) return null;
  return `${yyyy}-${mm}-${dd}`;
}

function formatDateString(iso) {
  if (!iso) return 'NA';
  const [y, m] = iso.split('-').map(Number);
  if (!y || !m) return iso;
  const mos = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${mos[m - 1]} ${y}`;
}

function normalizeFaceValueSplits(sortedNavs) {
  if (!sortedNavs || sortedNavs.length < 2) return;
  for (let i = sortedNavs.length - 1; i >= 1; i--) {
    const prev = sortedNavs[i - 1].nav;
    const curr = sortedNavs[i].nav;
    if (!prev || !curr) continue;
    const ratio = prev / curr;
    let factor = null;
    if (ratio >= 9.5 && ratio <= 10.5) factor = 0.1;
    else if (ratio >= 95 && ratio <= 105) factor = 0.01;
    else if (ratio >= 0.095 && ratio <= 0.105) factor = 10;
    else if (ratio >= 0.0095 && ratio <= 0.0105) factor = 100;
    if (factor !== null) {
      for (let j = 0; j < i; j++) sortedNavs[j].nav = round4(sortedNavs[j].nav * factor);
    }
  }
}

function hasStrictMinimumHistory(sortedNavs, years, officialInceptionDate = '') {
  if (!sortedNavs || sortedNavs.length < 2) return false;
  const newestDate = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const targetDate = new Date(newestDate);
  targetDate.setFullYear(targetDate.getFullYear() - years);
  const targetTime = targetDate.getTime();
  const DAY_MS = 86400000;
  const firstNavTime = new Date(sortedNavs[0].navDate).getTime();
  if (firstNavTime > targetTime + 4 * DAY_MS) return false;
  if (officialInceptionDate && /^\d{4}-\d{2}-\d{2}/.test(officialInceptionDate)) {
    const incTime = new Date(officialInceptionDate.slice(0, 10)).getTime();
    if (Number.isFinite(incTime) && incTime > targetTime + 4 * DAY_MS) return false;
  }
  return true;
}

function calcCagr(sortedNavs, years, inc = '') {
  if (!hasStrictMinimumHistory(sortedNavs, years, inc)) return null;
  const newest = sortedNavs[sortedNavs.length - 1];
  const newestDate = new Date(newest.navDate);
  const targetDate = new Date(newestDate);
  targetDate.setFullYear(targetDate.getFullYear() - years);
  const targetTime = targetDate.getTime();
  const DAY_MS = 86400000;
  let startNav = null;
  for (let i = 0; i < sortedNavs.length; i++) {
    const t = new Date(sortedNavs[i].navDate).getTime();
    if (t <= targetTime) startNav = sortedNavs[i];
    else {
      if (!startNav && t - targetTime <= 4 * DAY_MS) startNav = sortedNavs[i];
      break;
    }
  }
  if (!startNav) return null;
  const startTime = new Date(startNav.navDate).getTime();
  if (Math.abs(startTime - targetTime) > 7 * DAY_MS) return null;
  const actualDays = (newestDate.getTime() - startTime) / DAY_MS;
  if (actualDays < years * 365 - 5) return null;
  const ratio = newest.nav / startNav.nav;
  if (years === 1 && actualDays <= 375) return (ratio - 1) * 100;
  return (Math.pow(ratio, 365 / actualDays) - 1) * 100;
}

function calcRisk(sortedNavs, years, inc = '') {
  if (!hasStrictMinimumHistory(sortedNavs, years, inc)) return { ulcerIndex: null, maxDd: null };
  const newestDate = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const t = new Date(newestDate);
  t.setFullYear(t.getFullYear() - years);
  const iso = t.toISOString().slice(0, 10);
  const sub = sortedNavs.filter((h) => h.navDate >= iso);
  if (sub.length < 2) return { ulcerIndex: null, maxDd: null };
  let maxNav = sub[0].nav, sumSq = 0, maxDd = 0;
  for (let i = 0; i < sub.length; i++) {
    if (sub[i].nav > maxNav) maxNav = sub[i].nav;
    const dd = ((sub[i].nav - maxNav) / maxNav) * 100;
    if (Math.abs(dd) > maxDd) maxDd = Math.abs(dd);
    sumSq += dd * dd;
  }
  return { ulcerIndex: Math.sqrt(sumSq / sub.length), maxDd };
}

function calcSharpeSortino(sortedNavs, years, inc = '', rfPct = 6.0) {
  if (!hasStrictMinimumHistory(sortedNavs, years, inc)) return { sharpe: null, sortino: null };
  if (sortedNavs.length < years * 230) return { sharpe: null, sortino: null };
  const newestDate = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const t = new Date(newestDate);
  t.setFullYear(t.getFullYear() - years);
  const iso = t.toISOString().slice(0, 10);
  const sub = sortedNavs.filter((h) => h.navDate >= iso);
  if (sub.length < 200) return { sharpe: null, sortino: null };
  const dailyRf = rfPct / 100 / 252;
  const ex = [];
  for (let i = 1; i < sub.length; i++) {
    const r = (sub[i].nav - sub[i - 1].nav) / sub[i - 1].nav;
    if (Number.isFinite(r)) ex.push(r - dailyRf);
  }
  if (ex.length < 180) return { sharpe: null, sortino: null };
  const mean = ex.reduce((a, b) => a + b, 0) / ex.length;
  const varTot = ex.reduce((a, r) => a + (r - mean) ** 2, 0) / (ex.length - 1);
  const stdTot = Math.sqrt(varTot);
  const downSq = ex.reduce((a, r) => a + (r < 0 ? r * r : 0), 0) / ex.length;
  const downDev = Math.sqrt(downSq);
  const annFactor = Math.sqrt(252);
  return {
    sharpe: stdTot > 1e-8 ? roundNum((mean / stdTot) * annFactor, 2) : null,
    sortino: downDev > 1e-8 ? roundNum((mean / downDev) * annFactor, 2) : null
  };
}

function calcConsistency(fundNavs, benchNavs, windowYears) {
  if (!fundNavs?.length || !benchNavs?.length) return null;
  const bMap = new Map(benchNavs.map((x) => [x.navDate, x.nav]));
  const aligned = [];
  for (const f of fundNavs) {
    if (bMap.has(f.navDate)) aligned.push({ dateMs: new Date(f.navDate).getTime(), f: f.nav, b: bMap.get(f.navDate) });
  }
  if (aligned.length < windowYears * 250) return null;
  const wDays = windowYears * 365, wMs = wDays * 86400000;
  let wins = 0, tot = 0, j = 0;
  for (let i = 0; i < aligned.length; i++) {
    const tgt = aligned[i].dateMs + wMs;
    while (j < aligned.length && aligned[j].dateMs < tgt) j++;
    if (j >= aligned.length) break;
    const days = (aligned[j].dateMs - aligned[i].dateMs) / 86400000;
    if (Math.abs(days - wDays) <= 15) {
      if (aligned[j].f / aligned[i].f > aligned[j].b / aligned[i].b) wins++;
      tot++;
    }
  }
  return tot >= 100 ? (wins / tot) * 100 : null;
}

const RANK_METRICS = [
  'cagr1y', 'cagr3y', 'cagr5y', 'cagr7y', 'cagr10y',
  'consistency3y', 'consistency5y',
  'ulcerIndex3y', 'ulcerIndex5y', 'ulcerIndex7y',
  'maxDd3y', 'maxDd5y', 'maxDd7y',
  'sharpe3y', 'sharpe5y', 'sharpe7y',
  'sortino3y', 'sortino5y', 'sortino7y',
  'expenseRatio'
];

function computeRanksAndScores(funds) {
  const ranksMap = {};
  for (const m of RANK_METRICS) {
    const valid = funds.filter((f) => f[m] !== null && f[m] !== undefined && Number.isFinite(f[m]));
    const lowerBetter = m.startsWith('ulcer') || m.startsWith('maxDd') || m === 'expenseRatio';
    valid.sort((a, b) => (lowerBetter ? a[m] - b[m] : b[m] - a[m]));
    const map = new Map();
    let r = 1;
    for (let i = 0; i < valid.length; i++) {
      if (i > 0 && valid[i][m] !== valid[i - 1][m]) r = i + 1;
      map.set(valid[i].isin, r);
    }
    ranksMap[m] = { total: valid.length, map };
  }

  const rankToPct = (rankObj) => {
    if (!rankObj || !rankObj.total || rankObj.total < 2 || !rankObj.rank) return null;
    return ((rankObj.total - rankObj.rank) / (rankObj.total - 1)) * 100;
  };

  const bayesianWeightedAvg = (pairs, prior = 50, priorStrength = 0.40) => {
    let obsSum = 0, obsW = 0, missW = 0;
    for (const [val, w] of pairs) {
      if (val !== null && val !== undefined && Number.isFinite(val)) {
        obsSum += val * w;
        obsW += w;
      } else {
        missW += w;
      }
    }
    if (obsW <= 0) return null;
    const effMiss = missW * priorStrength;
    return Math.round((obsSum + effMiss * prior) / (obsW + effMiss));
  };

  for (const f of funds) {
    f.ranks = {};
    for (const m of RANK_METRICS) {
      f.ranks[m] = f[m] !== null && f[m] !== undefined && Number.isFinite(f[m])
        ? { rank: ranksMap[m].map.get(f.isin), total: ranksMap[m].total }
        : null;
    }
  }

  const hasCons = funds.some((x) => x.consistency3y !== null || x.consistency5y !== null);
  for (const f of funds) {
    const eligible3y = f.cagr3y !== null && f.cagr3y !== undefined && Number.isFinite(f.cagr3y);
    if (!eligible3y) {
      f.returnScore = null;
      f.safetyScore = null;
      f.managerScore = null;
      continue;
    }
    const retPairs = hasCons
      ? [
          [rankToPct(f.ranks.cagr3y), 25],
          [rankToPct(f.ranks.cagr5y), 30],
          [rankToPct(f.ranks.cagr7y), 20],
          [rankToPct(f.ranks.consistency3y), 10],
          [rankToPct(f.ranks.consistency5y), 15]
        ]
      : [
          [rankToPct(f.ranks.cagr3y), 35],
          [rankToPct(f.ranks.cagr5y), 40],
          [rankToPct(f.ranks.cagr7y), 25]
        ];
    f.returnScore = bayesianWeightedAvg(retPairs, 50, 0.40);
    f.safetyScore = bayesianWeightedAvg([
      [rankToPct(f.ranks.maxDd3y), 20],
      [rankToPct(f.ranks.maxDd5y), 25],
      [rankToPct(f.ranks.maxDd7y), 10],
      [rankToPct(f.ranks.ulcerIndex3y), 15],
      [rankToPct(f.ranks.ulcerIndex5y), 20],
      [rankToPct(f.ranks.ulcerIndex7y), 10]
    ], 50, 0.40);
    // managerScore stays inherited from Direct (exact same fund manager & tenure)
  }
}

async function fetchMfApi(code, retries = 3) {
  for (let a = 0; a <= retries; a++) {
    try {
      const res = await fetch(`https://api.mfapi.in/mf/${code}`);
      if (res.status === 429 || res.status >= 500) { await sleep(500 * (a + 1)); continue; }
      if (!res.ok) return null;
      const json = await res.json();
      if (!Array.isArray(json.data) || !json.data.length) return null;
      const navs = json.data
        .map((x) => ({ navDate: parseMfapiDate(x.date), nav: parseFloat(x.nav) }))
        .filter((x) => x.navDate && Number.isFinite(x.nav) && x.nav > 0)
        .sort((a, b) => a.navDate.localeCompare(b.navDate));
      normalizeFaceValueSplits(navs);
      return navs;
    } catch {
      if (a === retries) return null;
      await sleep(500 * (a + 1));
    }
  }
  return null;
}

async function fetchRegularTer(regIsin, retries = 3) {
  if (!FINAPI_KEY) return null;
  for (let a = 0; a <= retries; a++) {
    try {
      const res = await fetch(`https://finapi.upvaly.com/api/mf/isin/${regIsin}`, {
        headers: { 'x-api-key': FINAPI_KEY, Accept: 'application/json' }
      });
      if (res.status === 429 || res.status >= 500) {
        const ra = parseInt(res.headers.get('retry-after') || '0', 10);
        await sleep(ra > 0 ? ra * 1000 + 200 : 450 * (a + 1));
        continue;
      }
      if (!res.ok) return null;
      const j = await res.json();
      const raw = j?.data?.totalExpensesRatio ?? j?.data?.expenseRatio;
      const v = roundNum(parseCleanNumber(raw), 2);
      return v !== null && v >= 0 && v < 10 ? v : null;
    } catch {
      if (a === retries) return null;
      await sleep(450 * (a + 1));
    }
  }
  return null;
}

async function readNav(isin) {
  try {
    const j = JSON.parse(await fs.readFile(path.join(NAVS_DIR, `${isin}.json`), 'utf8'));
    if (!Array.isArray(j.d) || !j.d.length) return null;
    return j.d.map((navDate, i) => ({ navDate, nav: Number(j.v[i]) })).filter((x) => Number.isFinite(x.nav) && x.nav > 0);
  } catch {
    return null;
  }
}

async function main() {
  const fromCache = process.argv.includes('--from-cache');
  const refreshTer = process.argv.includes('--refresh-ter');
  await fs.mkdir(REG_CATS_DIR, { recursive: true });
  const manifest = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'manifest.json'), 'utf8'));
  const fundIndex = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'fund-index.json'), 'utf8'));

  let verifiedMap = {};
  if (fromCache && existsSync(path.join(PUBLIC_DATA_DIR, 'regular-map.json'))) {
    verifiedMap = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'regular-map.json'), 'utf8'));
    console.log(`Loaded ${Object.keys(verifiedMap).length} cached Regular Plan pairings from regular-map.json.`);
  } else {
    console.log('Fetching AMFI NAVAll.txt to pair Direct -> Regular Plan Growth schemes...');
    const txt = await (await fetch('https://portal.amfiindia.com/spages/NAVAll.txt')).text();
    const regByKey = new Map();
    const dirByIsin = new Map();
    for (const line of txt.split('\n')) {
      const p = line.trim().split(';');
      if (p.length < 7) continue;
      const code = p[0].trim(), isin = p[1].trim(), scheme = p[3].trim(), plan = (p[4] || '').trim(), opt = (p[5] || '').trim();
      if (!/^\d+$/.test(code) || !/^INF[A-Z0-9]{9}$/.test(isin)) continue;
      const fullLow = `${scheme} ${plan} ${opt}`.toLowerCase();
      if (fullLow.includes('idcw') || fullLow.includes('dividend') || fullLow.includes('bonus')) continue;
      if (!fullLow.includes('growth')) continue;
      if (fullLow.includes('direct')) {
        dirByIsin.set(isin, { code, scheme, normScheme: norm(scheme) });
        continue;
      }
      const k = norm(scheme);
      if (!regByKey.has(k) || plan.toLowerCase().includes('regular')) {
        regByKey.set(k, { code, isin, name: scheme });
      }
    }

    const regularMap = {};
    const toFetch = [];
    for (const f of fundIndex) {
      const dMeta = dirByIsin.get(f.isin);
      const hit = (dMeta && regByKey.get(dMeta.normScheme)) || regByKey.get(norm(f.rawName || f.name)) || regByKey.get(norm(f.name));
      if (hit && hit.isin !== f.isin) {
        regularMap[f.isin] = { isin: hit.isin, code: hit.code, name: `${f.name} (Regular)` };
        toFetch.push({ directIsin: f.isin, regIsin: hit.isin, code: hit.code });
      }
    }
    console.log(`Paired ${toFetch.length} / ${fundIndex.length} Direct funds with Regular Plan Growth equivalents.`);

    let fetched = 0, cached = 0, failed = 0;
    const seenReg = new Set();
    const uniqueTasks = toFetch.filter((t) => {
      if (seenReg.has(t.regIsin)) return false;
      seenReg.add(t.regIsin);
      return true;
    });

    const CONC = 14;
    for (let i = 0; i < uniqueTasks.length; i += CONC) {
      const batch = uniqueTasks.slice(i, i + CONC);
      await Promise.all(batch.map(async (t) => {
        const outPath = path.join(NAVS_DIR, `${t.regIsin}.json`);
        if (fromCache && existsSync(outPath)) { cached++; return; }
        const navs = await fetchMfApi(t.code);
        if (navs && navs.length > 0) {
          await fs.writeFile(outPath, JSON.stringify({ d: navs.map((x) => x.navDate), v: navs.map((x) => round4(x.nav)) }));
          fetched++;
        } else {
          failed++;
        }
      }));
      const done = Math.min(i + CONC, uniqueTasks.length);
      if (done % 210 === 0 || done === uniqueTasks.length) {
        console.log(`Regular NAVs: ${done}/${uniqueTasks.length} (live:${fetched}, cache:${cached}, fail:${failed})`);
      }
    }

    for (const [dIsin, info] of Object.entries(regularMap)) {
      if (existsSync(path.join(NAVS_DIR, `${info.isin}.json`))) {
        verifiedMap[dIsin] = info;
      }
    }
  }

  // Load cached Regular TERs and fetch missing entries from FinAPI (fast parallel pool)
  let regTerCache = {};
  if (existsSync(REG_TER_PATH)) {
    try { regTerCache = JSON.parse(await fs.readFile(REG_TER_PATH, 'utf8')); } catch {}
  }
  const allRegIsins = [...new Set(Object.values(verifiedMap).map((x) => x.isin))];
  const terTargets = FINAPI_KEY
    ? allRegIsins.filter((isin) => refreshTer || !(isin in regTerCache))
    : [];
  if (terTargets.length > 0) {
    console.log(`Fetching Regular Plan expense ratios for ${terTargets.length} schemes from FinAPI...`);
    let ptr = 0, terHits = 0;
    const worker = async () => {
      while (ptr < terTargets.length) {
        const isin = terTargets[ptr++];
        const ter = await fetchRegularTer(isin);
        regTerCache[isin] = ter;
        if (ter !== null) terHits++;
        if (ptr % 250 === 0 || ptr === terTargets.length) {
          console.log(`Regular TER progress: ${ptr}/${terTargets.length} (populated: ${terHits})`);
        }
      }
    };
    await Promise.all(Array.from({ length: 12 }, () => worker()));
    await fs.writeFile(REG_TER_PATH, JSON.stringify(regTerCache));
  }

  // Attach ter into regular-map.json so Deep Analyzer also displays true Regular Plan TER
  for (const info of Object.values(verifiedMap)) {
    const ter = regTerCache[info.isin];
    if (ter !== null && ter !== undefined && Number.isFinite(ter)) info.ter = ter;
    else delete info.ter;
  }
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'regular-map.json'), JSON.stringify(verifiedMap));
  console.log(`Wrote regular-map.json (${Object.keys(verifiedMap).length} Regular plans ready).`);

  // Build Regular Plan category screener files with recalculated beatBenchmark5y, averages, medians & Regular scores
  const benchKeyMap = new Map();
  const benchCagr5Map = new Map();
  try {
    const bList = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'benchmarks.json'), 'utf8'));
    for (const b of bList) {
      if (b.isin && b.navKey) benchKeyMap.set(b.isin, b.navKey);
      if (b.isin && b.cagr5y !== null && b.cagr5y !== undefined) benchCagr5Map.set(b.isin, b.cagr5y);
    }
  } catch {}
  const benchNavCache = new Map();
  let totalRegFunds = 0;

  for (const cat of manifest.categories || []) {
    const dirCat = JSON.parse(await fs.readFile(path.join(CATS_DIR, `${cat.slug}.json`), 'utf8'));
    let benchNavs = null;
    if (dirCat.benchmarkIsin) {
      const bKey = benchKeyMap.get(dirCat.benchmarkIsin) || dirCat.benchmarkIsin;
      if (!benchNavCache.has(bKey)) benchNavCache.set(bKey, await readNav(bKey));
      benchNavs = benchNavCache.get(bKey);
    }

    const regFunds = [];
    for (const f of dirCat.funds || []) {
      const rInfo = verifiedMap[f.isin];
      if (!rInfo) continue;
      const navs = await readNav(rInfo.isin);
      if (!navs || navs.length < 2) continue;
      const inc = f.schemeInceptionDate || '';
      const r3 = calcRisk(navs, 3, inc);
      const r5 = calcRisk(navs, 5, inc);
      const r7 = calcRisk(navs, 7, inc);
      const ss3 = calcSharpeSortino(navs, 3, inc);
      const ss5 = calcSharpeSortino(navs, 5, inc);
      const ss7 = calcSharpeSortino(navs, 7, inc);
      const c3 = calcConsistency(navs, benchNavs, 3);
      const c5 = calcConsistency(navs, benchNavs, 5);
      const navStart = navs[0].navDate;
      const newest = navs[navs.length - 1];
      const regTer = (rInfo.ter !== null && rInfo.ter !== undefined && Number.isFinite(rInfo.ter)) ? rInfo.ter : null;

      regFunds.push({
        ...f,
        isin: rInfo.isin,
        directIsin: f.isin,
        isRegular: true,
        name: `${f.name} (Regular)`,
        navStartDate: navStart,
        navStartStr: formatDateString(navStart),
        latestNav: round4(newest.nav),
        latestNavDate: newest.navDate,
        expenseRatio: regTer,
        cagr1y: roundNum(calcCagr(navs, 1, inc), 2),
        cagr3y: roundNum(calcCagr(navs, 3, inc), 2),
        cagr5y: roundNum(calcCagr(navs, 5, inc), 2),
        cagr7y: roundNum(calcCagr(navs, 7, inc), 2),
        cagr10y: roundNum(calcCagr(navs, 10, inc), 2),
        maxDd3y: roundNum(r3.maxDd, 2),
        maxDd5y: roundNum(r5.maxDd, 2),
        maxDd7y: roundNum(r7.maxDd, 2),
        ulcerIndex3y: roundNum(r3.ulcerIndex, 2),
        ulcerIndex5y: roundNum(r5.ulcerIndex, 2),
        ulcerIndex7y: roundNum(r7.ulcerIndex, 2),
        sharpe3y: ss3.sharpe,
        sharpe5y: ss5.sharpe,
        sharpe7y: ss7.sharpe,
        sortino3y: ss3.sortino,
        sortino5y: ss5.sortino,
        sortino7y: ss7.sortino,
        consistency3y: roundNum(c3, 2),
        consistency5y: roundNum(c5, 2)
      });
    }

    // Recompute true Regular-plan peer ranks and Return/Safety scores
    computeRanksAndScores(regFunds);

    // Recalculate Regular-plan medians & averages
    const medField = (k) => {
      const vals = regFunds.map((x) => x[k]).filter((v) => v !== null && v !== undefined && Number.isFinite(v)).sort((a, b) => a - b);
      if (!vals.length) return null;
      const mid = Math.floor(vals.length / 2);
      return roundNum(vals.length % 2 === 1 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2, 2);
    };
    const avgField = (k, d = 2) => {
      const vals = regFunds.map((x) => x[k]).filter((v) => v !== null && v !== undefined && Number.isFinite(v));
      if (!vals.length) return null;
      return roundNum(vals.reduce((a, b) => a + b, 0) / vals.length, d);
    };
    const regMedians = {
      ...(dirCat.medians || {}),
      cagr1y: medField('cagr1y'),
      cagr3y: medField('cagr3y'),
      cagr5y: medField('cagr5y'),
      cagr7y: medField('cagr7y'),
      cagr10y: medField('cagr10y')
    };
    const regAverages = {
      ...(dirCat.averages || {}),
      cagr1y: avgField('cagr1y'),
      cagr3y: avgField('cagr3y'),
      cagr5y: avgField('cagr5y'),
      cagr7y: avgField('cagr7y'),
      cagr10y: avgField('cagr10y'),
      expenseRatio: avgField('expenseRatio', 2)
    };

    // Recalculate true Regular-plan beatBenchmark5y against the category benchmark's 5Y CAGR
    let regBeat5y = null;
    const benchCagr5y = dirCat.beatBenchmark5y?.benchmarkCagr5y ?? benchCagr5Map.get(dirCat.benchmarkIsin) ?? (benchNavs ? roundNum(calcCagr(benchNavs, 5), 2) : null);
    if (benchCagr5y !== null && benchCagr5y !== undefined && dirCat.benchmarkShortName) {
      const eligible = regFunds.filter((x) => x.cagr5y !== null && Number.isFinite(x.cagr5y));
      if (eligible.length > 0) {
        const beatCount = eligible.filter((x) => x.cagr5y > benchCagr5y).length;
        regBeat5y = {
          beatCount,
          totalEligible: eligible.length,
          beatPct: Math.round((beatCount / eligible.length) * 100),
          benchmarkCagr5y: benchCagr5y,
          benchmarkShortName: dirCat.beatBenchmark5y?.benchmarkShortName || dirCat.benchmarkShortName
        };
      }
    }

    totalRegFunds += regFunds.length;
    await fs.writeFile(
      path.join(REG_CATS_DIR, `${cat.slug}.json`),
      JSON.stringify({
        ...dirCat,
        isRegular: true,
        count: regFunds.length,
        fundCount: regFunds.length,
        medians: regMedians,
        averages: regAverages,
        beatBenchmark5y: regBeat5y,
        funds: regFunds
      })
    );
  }
  console.log(`Built ${manifest.categories.length} Regular Plan category datasets (${totalRegFunds} funds total).`);
}

main().catch((err) => { console.error(err); process.exit(1); });
