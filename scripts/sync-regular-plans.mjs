import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const CATS_DIR = path.join(PUBLIC_DATA_DIR, 'categories');
const REG_CATS_DIR = path.join(PUBLIC_DATA_DIR, 'categories-regular');
const NAVS_DIR = path.join(PUBLIC_DATA_DIR, 'navs');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const roundNum = (n, d = 2) => (n === null || n === undefined || !Number.isFinite(n) ? null : Number(n.toFixed(d)));
const round4 = (n) => Math.round(n * 10000) / 10000;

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

function calcConsistency5y(fundNavs, benchNavs) {
  if (!fundNavs?.length || !benchNavs?.length) return null;
  const bMap = new Map(benchNavs.map((x) => [x.navDate, x.nav]));
  const aligned = [];
  for (const f of fundNavs) {
    if (bMap.has(f.navDate)) aligned.push({ dateMs: new Date(f.navDate).getTime(), f: f.nav, b: bMap.get(f.navDate) });
  }
  if (aligned.length < 5 * 250) return null;
  const wDays = 5 * 365, wMs = wDays * 86400000;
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
  await fs.mkdir(REG_CATS_DIR, { recursive: true });
  const manifest = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'manifest.json'), 'utf8'));
  const fundIndex = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'fund-index.json'), 'utf8'));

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

  // Fetch Regular Plan NAV histories via MFAPI in parallel batches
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

  // Write compact regular-map.json (only entries whose NAV file exists)
  const verifiedMap = {};
  for (const [dIsin, info] of Object.entries(regularMap)) {
    if (existsSync(path.join(NAVS_DIR, `${info.isin}.json`))) {
      verifiedMap[dIsin] = info;
    }
  }
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'regular-map.json'), JSON.stringify(verifiedMap));
  console.log(`Wrote regular-map.json (${Object.keys(verifiedMap).length} Regular plans ready).`);

  // Build Regular Plan category screener files in public/data/categories-regular/
  const benchKeyMap = new Map();
  try {
    const bList = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'benchmarks.json'), 'utf8'));
    for (const b of bList) {
      if (b.isin && b.navKey) benchKeyMap.set(b.isin, b.navKey);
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
      const c5 = calcConsistency5y(navs, benchNavs);
      const navStart = navs[0].navDate;
      const newest = navs[navs.length - 1];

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
        expenseRatio: null, // Direct TER does not apply to Regular Plan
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
        consistency5y: roundNum(c5, 2)
      });
    }
    totalRegFunds += regFunds.length;
    await fs.writeFile(
      path.join(REG_CATS_DIR, `${cat.slug}.json`),
      JSON.stringify({ ...dirCat, isRegular: true, count: regFunds.length, funds: regFunds })
    );
  }
  console.log(`Built ${manifest.categories.length} Regular Plan category datasets (${totalRegFunds} funds total).`);
}

main().catch((err) => { console.error(err); process.exit(1); });
