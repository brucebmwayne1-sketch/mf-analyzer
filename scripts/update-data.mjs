import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const AMFI_JSON_PATH = path.join(ROOT_DIR, 'data', 'amfi_data.json');
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const CATEGORIES_DIR = path.join(PUBLIC_DATA_DIR, 'categories');
const NAVS_DIR = path.join(PUBLIC_DATA_DIR, 'navs');

// Exact 4 Direct-Plan Growth Index Mutual Fund benchmarks in user-specified order
const OVERLAY_BENCHMARKS = [
  { isin: 'INF789F01XA0', name: 'Nifty 50 (UTI Index Fund)', shortName: 'Nifty 50' },
  { isin: 'INF247L01916', name: 'Nifty Midcap 150 (Motilal Oswal Index Fund)', shortName: 'Nifty Midcap 150' },
  { isin: 'INF247L01932', name: 'Nifty Smallcap 250 (Motilal Oswal Index Fund)', shortName: 'Nifty Smallcap 250' },
  { isin: 'INF247L01957', name: 'Nifty 500 (Motilal Oswal Index Fund)', shortName: 'Nifty 500' }
];

// Popularity ordering for Category Discovery Homepage
const POPULARITY_ORDER = [
  { slug: 'equity-scheme-flexi-cap-fund', displayName: 'Flexi Cap', group: 'Equity' },
  { slug: 'equity-scheme-large-cap-fund', displayName: 'Large Cap', group: 'Equity' },
  { slug: 'equity-scheme-mid-cap-fund', displayName: 'Mid Cap', group: 'Equity' },
  { slug: 'equity-scheme-small-cap-fund', displayName: 'Small Cap', group: 'Equity' },
  { slug: 'equity-scheme-large-mid-cap-fund', displayName: 'Large & Mid Cap', group: 'Equity' },
  { slug: 'equity-scheme-elss', displayName: 'ELSS (Tax Saver)', group: 'Equity' },
  { slug: 'equity-scheme-multi-cap-fund', displayName: 'Multi Cap', group: 'Equity' },
  { slug: 'equity-scheme-focused-fund', displayName: 'Focused', group: 'Equity' },
  { slug: 'equity-scheme-value-fund', displayName: 'Value', group: 'Equity' },
  { slug: 'equity-scheme-contra-fund', displayName: 'Contra', group: 'Equity' },
  { slug: 'equity-scheme-dividend-yield-fund', displayName: 'Dividend Yield', group: 'Equity' },
  { slug: 'hybrid-scheme-aggressive-hybrid-fund', displayName: 'Aggressive Hybrid', group: 'Hybrid' },
  { slug: 'hybrid-scheme-dynamic-asset-allocation-or-balanced-advantage', displayName: 'Balanced Advantage', group: 'Hybrid' },
  { slug: 'hybrid-scheme-multi-asset-allocation', displayName: 'Multi Asset Allocation', group: 'Hybrid' },
  { slug: 'hybrid-scheme-arbitrage-fund', displayName: 'Arbitrage', group: 'Hybrid' },
  { slug: 'hybrid-scheme-equity-savings', displayName: 'Equity Savings', group: 'Hybrid' },
  { slug: 'hybrid-scheme-conservative-hybrid-fund', displayName: 'Conservative Hybrid', group: 'Hybrid' },
  { slug: 'hybrid-scheme-balanced-hybrid-fund', displayName: 'Balanced Hybrid', group: 'Hybrid' },
  { slug: 'equity-scheme-sectoral-thematic', displayName: 'Sectoral / Thematic', group: 'Equity' }
];

const METRICS_IDS = [
  'cagr1y',
  'cagr3y',
  'cagr5y',
  'cagr7y',
  'cagr10y',
  'consistency3y',
  'consistency5y',
  'sharpe3y',
  'sharpe5y',
  'sharpe7y',
  'sortino3y',
  'sortino5y',
  'sortino7y',
  'ulcerIndex3y',
  'ulcerIndex5y',
  'ulcerIndex7y',
  'maxDd3y',
  'maxDd5y',
  'maxDd7y'
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/open ended schemes\(/g, '')
    .replace(/\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getCategoryMeta(category) {
  const slug = slugify(category);
  const idx = POPULARITY_ORDER.findIndex((p) => p.slug === slug);
  if (idx !== -1) {
    return { slug, popularityRank: idx + 1, ...POPULARITY_ORDER[idx] };
  }
  const clean = category.replace(/^Open Ended Schemes\(/i, '').replace(/\)$/, '');
  const group = /hybrid/i.test(category) ? 'Hybrid' : 'Equity';
  return { slug, popularityRank: 99, displayName: clean, group };
}

function getCategoryBenchmark(category) {
  const catLower = category.toLowerCase();
  if (catLower.includes('mid cap') && !catLower.includes('large & mid')) {
    return { isin: 'INF247L01916', name: 'Nifty Midcap 150 (Motilal Oswal Index Fund)', shortName: 'Nifty Midcap 150' };
  }
  if (catLower.includes('small cap')) {
    return { isin: 'INF247L01932', name: 'Nifty Smallcap 250 (Motilal Oswal Index Fund)', shortName: 'Nifty Smallcap 250' };
  }
  if (
    catLower.includes('flexi cap') ||
    catLower.includes('focused') ||
    catLower.includes('value') ||
    catLower.includes('contra') ||
    catLower.includes('multi cap') ||
    catLower.includes('large & mid cap')
  ) {
    return { isin: 'INF247L01957', name: 'Nifty 500 (Motilal Oswal Index Fund)', shortName: 'Nifty 500' };
  }
  return { isin: 'INF789F01XA0', name: 'Nifty 50 (UTI Index Fund)', shortName: 'Nifty 50' };
}

function cleanFundName(rawName) {
  let name = rawName;
  const removeStrings = [
    /\s*-\s*Direct\s*Plan\s*-\s*Growth/gi,
    /\s*Direct\s*Plan\s*Growth\s*Option/gi,
    /\s*Direct\s*Plan\s*Growth/gi,
    /\s*Direct\s*Growth\s*Option/gi,
    /\s*Direct\s*Growth/gi,
    /\s*-\s*Direct\s*-\s*Growth/gi,
    /\s*-\s*Growth\s*-\s*Direct\s*Plan/gi,
    /\s*-\s*Growth\s*Option\s*-\s*Direct/gi,
    /\s*-\s*Direct\s*Plan/gi,
    /\s*-\s*Growth\s*Option/gi,
    /\s*-\s*Growth/gi,
    /\s*Direct/gi,
    /\s*Growth/gi
  ];
  removeStrings.forEach((regex) => {
    name = name.replace(regex, '');
  });
  return name.trim().replace(/[-–]+$/, '').trim();
}

function formatDateString(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function roundNum(val, decimals = 2) {
  if (val === null || val === undefined || Number.isNaN(val) || !Number.isFinite(val)) return null;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

async function fetchAmfiMetadataMap() {
  const map = new Map();
  try {
    const res = await fetch('https://portal.amfiindia.com/spages/NAVAll.txt');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const lines = text.split(/\r?\n/);
    let currentFundHouse = '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (!line.includes(';')) {
        if (!line.startsWith('Open Ended') && !line.startsWith('Close Ended') && !line.startsWith('Interval')) {
          currentFundHouse = line;
        }
        continue;
      }
      const parts = line.split(';');
      if (parts.length < 6) continue;
      const schemeCode = parts[0].trim();
      const isin1 = parts[1].trim();
      const isin2 = parts[2].trim();
      const navIdx = parts.length >= 8 ? 6 : 4;
      const dateIdx = parts.length >= 8 ? 7 : 5;
      const navVal = parseFloat(parts[navIdx]);
      const navDate = (parts[dateIdx] || '').trim();
      const entry = {
        schemeCode,
        fundHouse: currentFundHouse,
        latestNav: Number.isNaN(navVal) ? null : navVal,
        latestNavDate: navDate
      };
      if (isin1 && isin1.startsWith('INF')) map.set(isin1, entry);
      if (isin2 && isin2.startsWith('INF') && !map.has(isin2)) map.set(isin2, entry);
    }
    console.log(`Loaded AMFI metadata for ${map.size} ISINs.`);
  } catch (err) {
    console.warn(`Warning: Failed to fetch AMFI NAVAll.txt (${err.message}).`);
  }
  return map;
}

function parseMfapiDate(ddmmyyyy) {
  const [dd, mm, yyyy] = ddmmyyyy.split('-');
  if (!dd || !mm || !yyyy) return null;
  return `${yyyy}-${mm}-${dd}`;
}

async function fetchFromFinApi(isin, startDate, endDate, retries = 5, delayMs = 400) {
  const url = `https://finapi.upvaly.com/api/mf/isin/${isin}/nav?startDate=${startDate}&endDate=${endDate}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 429 || res.status >= 500) {
        await sleep(delayMs * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      const json = await res.json();
      if (json.status === 'success' && json.data && Array.isArray(json.data.navHistory) && json.data.navHistory.length > 0) {
        return json.data.navHistory
          .map((item) => ({ navDate: item.navDate, nav: Number(item.nav) }))
          .filter((item) => item.navDate && Number.isFinite(item.nav) && item.nav > 0)
          .sort((a, b) => a.navDate.localeCompare(b.navDate));
      }
      return null;
    } catch {
      if (attempt === retries) return null;
      await sleep(delayMs * (attempt + 1));
    }
  }
  return null;
}

async function fetchFromMfApi(schemeCode, startDate, retries = 3, delayMs = 400) {
  if (!schemeCode) return null;
  const url = `https://api.mfapi.in/mf/${schemeCode}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 429 || res.status >= 500) {
        await sleep(delayMs * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      const json = await res.json();
      if (Array.isArray(json.data) && json.data.length > 0) {
        return json.data
          .map((item) => ({ navDate: parseMfapiDate(item.date), nav: parseFloat(item.nav) }))
          .filter((item) => item.navDate && item.navDate >= startDate && Number.isFinite(item.nav) && item.nav > 0)
          .sort((a, b) => a.navDate.localeCompare(b.navDate));
      }
      return null;
    } catch {
      if (attempt === retries) return null;
      await sleep(delayMs * (attempt + 1));
    }
  }
  return null;
}

async function readLocalCachedNav(isin) {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(NAVS_DIR, `${isin}.json`), 'utf8'));
    if (!Array.isArray(raw.d) || !Array.isArray(raw.v) || raw.d.length === 0) return null;
    return raw.d.map((navDate, idx) => ({ navDate, nav: Number(raw.v[idx]) })).filter((x) => Number.isFinite(x.nav) && x.nav > 0);
  } catch {
    return null;
  }
}

// Risk Metrics (Ulcer Index & Max Drawdown) for any horizon
function getRiskMetrics(sortedNavs, targetYears) {
  if (!sortedNavs || sortedNavs.length < 2) return { ulcerIndex: null, maxDd: null };
  const oldest = new Date(sortedNavs[0].navDate);
  const newest = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const daysDiff = (newest - oldest) / (1000 * 60 * 60 * 24);
  if (daysDiff < targetYears * 365 - 20) return { ulcerIndex: null, maxDd: null };

  let maxNavSoFar = sortedNavs[0].nav;
  let squaredDrawdownsSum = 0;
  let maxDd = 0;

  for (let i = 0; i < sortedNavs.length; i++) {
    const nav = sortedNavs[i].nav;
    if (nav > maxNavSoFar) maxNavSoFar = nav;
    const pctDd = ((nav - maxNavSoFar) / maxNavSoFar) * 100;
    const ddMag = Math.abs(pctDd);
    if (ddMag > maxDd) maxDd = ddMag;
    squaredDrawdownsSum += pctDd * pctDd;
  }

  return { ulcerIndex: Math.sqrt(squaredDrawdownsSum / sortedNavs.length), maxDd };
}

function calculateCagrFromNav(sortedNavs, years) {
  if (!sortedNavs || sortedNavs.length < 2) return null;
  const newest = sortedNavs[sortedNavs.length - 1];
  const newestDate = new Date(newest.navDate);
  const targetDate = new Date(newestDate);
  targetDate.setFullYear(targetDate.getFullYear() - years);
  const targetTime = targetDate.getTime();

  let closest = sortedNavs[0];
  let minDiff = Math.abs(new Date(closest.navDate).getTime() - targetTime);
  for (let i = 1; i < sortedNavs.length; i++) {
    const diff = Math.abs(new Date(sortedNavs[i].navDate).getTime() - targetTime);
    if (diff < minDiff) {
      minDiff = diff;
      closest = sortedNavs[i];
    }
  }

  const actualDays = (newestDate.getTime() - new Date(closest.navDate).getTime()) / (1000 * 60 * 60 * 24);
  if (Math.abs(actualDays - years * 365) > 30) return null;

  const ratio = newest.nav / closest.nav;
  if (years === 1 && actualDays <= 380) return (ratio - 1) * 100;
  return (Math.pow(ratio, 365 / actualDays) - 1) * 100;
}

function alignSeries(fundNavs, indexNavs) {
  if (!fundNavs || !indexNavs) return [];
  const indexMap = new Map();
  for (let i = 0; i < indexNavs.length; i++) indexMap.set(indexNavs[i].navDate, indexNavs[i].nav);
  const aligned = [];
  for (let i = 0; i < fundNavs.length; i++) {
    const date = fundNavs[i].navDate;
    if (indexMap.has(date)) {
      aligned.push({ date, dateMs: new Date(date).getTime(), fundNav: fundNavs[i].nav, indexNav: indexMap.get(date) });
    }
  }
  return aligned;
}

function calculateConsistencyScore(alignedSeries, windowYears) {
  if (alignedSeries.length < windowYears * 250) return null;
  let winCount = 0;
  let totalWindows = 0;
  const windowDays = windowYears * 365;
  const windowMs = windowDays * 24 * 60 * 60 * 1000;

  let j = 0;
  for (let i = 0; i < alignedSeries.length; i++) {
    const start = alignedSeries[i];
    const targetEndDateMs = start.dateMs + windowMs;
    while (j < alignedSeries.length && alignedSeries[j].dateMs < targetEndDateMs) j++;
    if (j >= alignedSeries.length) break;
    const end = alignedSeries[j];
    const actualDays = (end.dateMs - start.dateMs) / (1000 * 60 * 60 * 24);
    if (Math.abs(actualDays - windowDays) <= 15) {
      const fundRet = (end.fundNav - start.fundNav) / start.fundNav;
      const indexRet = (end.indexNav - start.indexNav) / start.indexNav;
      if (fundRet > indexRet) winCount++;
      totalWindows++;
    }
  }
  if (totalWindows < 100) return null;
  return (winCount / totalWindows) * 100;
}

// Compute both Sharpe and Sortino ratios for a given horizon (3Y, 5Y, or 7Y)
function calculateSharpeAndSortino(sortedNavs, years, riskFreeRatePercent = 6.0) {
  if (!sortedNavs || sortedNavs.length < years * 240 - 20) return { sharpe: null, sortino: null };

  const endDateMs = new Date(sortedNavs[sortedNavs.length - 1].navDate).getTime();
  const startDateMs = endDateMs - years * 365 * 24 * 60 * 60 * 1000;
  const startIndex = sortedNavs.findIndex((d) => new Date(d.navDate).getTime() >= startDateMs);
  if (startIndex === -1 || sortedNavs.length - startIndex < years * 240 - 40) {
    return { sharpe: null, sortino: null };
  }

  const subset = sortedNavs.slice(startIndex);
  const dailyReturns = [];
  for (let i = 1; i < subset.length; i++) {
    dailyReturns.push((subset[i].nav - subset[i - 1].nav) / subset[i - 1].nav);
  }
  const n = dailyReturns.length;
  if (n < 100) return { sharpe: null, sortino: null };

  const meanDaily = dailyReturns.reduce((a, b) => a + b, 0) / n;
  const varianceDaily = dailyReturns.reduce((acc, r) => acc + (r - meanDaily) * (r - meanDaily), 0) / (n - 1);
  const stdDevAnnualized = Math.sqrt(varianceDaily) * Math.sqrt(250);

  const targetDailyReturn = Math.pow(1 + riskFreeRatePercent / 100, 1 / 250) - 1;
  let sumSquaredDownside = 0;
  for (let i = 0; i < n; i++) {
    if (dailyReturns[i] < targetDailyReturn) {
      const dev = dailyReturns[i] - targetDailyReturn;
      sumSquaredDownside += dev * dev;
    }
  }
  const downsideDevAnnualized = Math.sqrt(sumSquaredDownside / n) * Math.sqrt(250);

  const firstNav = subset[0].nav;
  const lastNav = subset[subset.length - 1].nav;
  const actualDays = (new Date(subset[subset.length - 1].navDate).getTime() - new Date(subset[0].navDate).getTime()) / (1000 * 60 * 60 * 24);
  const annualizedReturn = (Math.pow(lastNav / firstNav, 365 / actualDays) - 1) * 100;

  const sharpe = stdDevAnnualized === 0 ? null : (annualizedReturn - riskFreeRatePercent) / (stdDevAnnualized * 100);
  const sortino = downsideDevAnnualized === 0 ? null : (annualizedReturn - riskFreeRatePercent) / (downsideDevAnnualized * 100);

  return { sharpe, sortino };
}

function computeRanks(funds) {
  const ranksMap = {};
  for (const metric of METRICS_IDS) {
    const valid = funds.filter((f) => f[metric] !== null && !Number.isNaN(f[metric]));
    const isLowerBetter = metric.startsWith('ulcer') || metric.startsWith('maxDd');
    valid.sort((a, b) => (isLowerBetter ? a[metric] - b[metric] : b[metric] - a[metric]));

    const map = new Map();
    let currentRank = 1;
    for (let i = 0; i < valid.length; i++) {
      if (i > 0 && valid[i][metric] !== valid[i - 1][metric]) currentRank = i + 1;
      map.set(valid[i].isin, currentRank);
    }
    ranksMap[metric] = { total: valid.length, map };
  }

  for (const f of funds) {
    f.ranks = {};
    for (const metric of METRICS_IDS) {
      f.ranks[metric] = f[metric] !== null && !Number.isNaN(f[metric])
        ? { rank: ranksMap[metric].map.get(f.isin), total: ranksMap[metric].total }
        : null;
    }
  }
}

function computeMedians(funds) {
  const medians = {};
  for (const metric of METRICS_IDS) {
    const vals = funds
      .filter((f) => !f.isBenchmark && f[metric] !== null && !Number.isNaN(f[metric]))
      .map((f) => f[metric])
      .sort((a, b) => a - b);
    if (vals.length === 0) {
      medians[metric] = null;
    } else {
      const mid = Math.floor(vals.length / 2);
      const med = vals.length % 2 === 0 ? (vals[mid - 1] + vals[mid]) / 2 : vals[mid];
      medians[metric] = roundNum(med, 2);
    }
  }
  return medians;
}

function computeMetricsForNavs(sortedNavs, benchmarkNavs, dateCutoffs) {
  const nav3y = sortedNavs.filter((h) => h.navDate >= dateCutoffs.y3);
  const nav5y = sortedNavs.filter((h) => h.navDate >= dateCutoffs.y5);
  const nav7y = sortedNavs.filter((h) => h.navDate >= dateCutoffs.y7);

  const risk3y = getRiskMetrics(nav3y, 3);
  const risk5y = getRiskMetrics(nav5y, 5);
  const risk7y = getRiskMetrics(nav7y, 7);

  const ss3y = calculateSharpeAndSortino(sortedNavs, 3, 6.0);
  const ss5y = calculateSharpeAndSortino(sortedNavs, 5, 6.0);
  const ss7y = calculateSharpeAndSortino(sortedNavs, 7, 6.0);

  let consistency3y = null;
  let consistency5y = null;
  if (benchmarkNavs && benchmarkNavs.length > 0) {
    const aligned = alignSeries(sortedNavs, benchmarkNavs);
    if (aligned.length >= 5 * 240) consistency3y = calculateConsistencyScore(aligned, 3);
    if (aligned.length >= 7 * 240) consistency5y = calculateConsistencyScore(aligned, 5);
  }

  return {
    cagr1y: roundNum(calculateCagrFromNav(sortedNavs, 1), 2),
    cagr3y: roundNum(calculateCagrFromNav(sortedNavs, 3), 2),
    cagr5y: roundNum(calculateCagrFromNav(sortedNavs, 5), 2),
    cagr7y: roundNum(calculateCagrFromNav(sortedNavs, 7), 2),
    cagr10y: roundNum(calculateCagrFromNav(sortedNavs, 10), 2),
    consistency3y: roundNum(consistency3y, 2),
    consistency5y: roundNum(consistency5y, 2),
    sharpe3y: roundNum(ss3y.sharpe, 2),
    sharpe5y: roundNum(ss5y.sharpe, 2),
    sharpe7y: roundNum(ss7y.sharpe, 2),
    sortino3y: roundNum(ss3y.sortino, 2),
    sortino5y: roundNum(ss5y.sortino, 2),
    sortino7y: roundNum(ss7y.sortino, 2),
    ulcerIndex3y: roundNum(risk3y.ulcerIndex, 2),
    ulcerIndex5y: roundNum(risk5y.ulcerIndex, 2),
    ulcerIndex7y: roundNum(risk7y.ulcerIndex, 2),
    maxDd3y: roundNum(risk3y.maxDd, 2),
    maxDd5y: roundNum(risk5y.maxDd, 2),
    maxDd7y: roundNum(risk7y.maxDd, 2)
  };
}

async function writeCompactNavFile(isin, sortedNavs) {
  const payload = {
    d: sortedNavs.map((x) => x.navDate),
    v: sortedNavs.map((x) => roundNum(x.nav, 4))
  };
  await fs.writeFile(path.join(NAVS_DIR, `${isin}.json`), JSON.stringify(payload));
}

async function main() {
  const startTime = Date.now();
  const args = process.argv.slice(2);
  const fromCache = args.includes('--from-cache');
  const onlyIdx = args.indexOf('--only');
  const onlyFilter = onlyIdx !== -1 ? (args[onlyIdx + 1] || '').toLowerCase() : null;

  await fs.mkdir(CATEGORIES_DIR, { recursive: true });
  await fs.mkdir(NAVS_DIR, { recursive: true });

  const amfiRaw = await fs.readFile(AMFI_JSON_PATH, 'utf8');
  const categoriesMap = JSON.parse(amfiRaw);

  const today = new Date();
  const endDateStr = today.toISOString().split('T')[0];

  const makeCutoff = (yearsBack) => {
    const d = new Date(today);
    d.setFullYear(d.getFullYear() - yearsBack);
    return d.toISOString().split('T')[0];
  };

  const fetchStartStr = makeCutoff(11);
  const dateCutoffs = { y3: makeCutoff(3), y5: makeCutoff(5), y7: makeCutoff(7) };

  const amfiMetaMap = fromCache ? new Map() : await fetchAmfiMetadataMap();
  const navMemoryCache = new Map();
  let finApiHits = 0;
  let mfApiFallbacks = 0;
  let cacheHits = 0;
  let failedFetches = 0;

  async function getNavHistory(isin) {
    if (navMemoryCache.has(isin)) return navMemoryCache.get(isin);

    let navs = null;
    if (fromCache) {
      navs = await readLocalCachedNav(isin);
      if (navs) cacheHits++;
      else failedFetches++;
    } else {
      navs = await fetchFromFinApi(isin, fetchStartStr, endDateStr);
      if (navs && navs.length > 0) {
        finApiHits++;
      } else {
        const meta = amfiMetaMap.get(isin);
        navs = await fetchFromMfApi(meta?.schemeCode, fetchStartStr);
        if (navs && navs.length > 0) mfApiFallbacks++;
        else failedFetches++;
      }
      if (navs && navs.length > 0) {
        await writeCompactNavFile(isin, navs);
      }
    }

    navMemoryCache.set(isin, navs);
    return navs;
  }

  // 1. Pre-compute the 4 Direct-Plan Index Fund benchmarks in exact order
  console.log(`\nComputing ${OVERLAY_BENCHMARKS.length} Direct-Plan Index Fund benchmarks (${fromCache ? 'from cache' : 'live'})...`);
  const precomputedBenchmarks = [];
  const benchmarkByIsin = new Map();

  for (const b of OVERLAY_BENCHMARKS) {
    const navs = await getNavHistory(b.isin);
    if (!navs || navs.length === 0) {
      console.warn(`  [WARN] Benchmark unavailable: ${b.shortName} (${b.isin})`);
      continue;
    }
    const metrics = computeMetricsForNavs(navs, null, dateCutoffs);
    const meta = amfiMetaMap.get(b.isin);
    const newest = navs[navs.length - 1];
    const obj = {
      isin: b.isin,
      name: `★ ${b.shortName}`,
      label: b.shortName,
      fullLabel: b.name,
      inceptionDate: navs[0].navDate,
      inceptionStr: formatDateString(navs[0].navDate),
      latestNav: roundNum(newest.nav, 4),
      latestNavDate: newest.navDate,
      fundHouse: meta?.fundHouse || '',
      schemeCode: meta?.schemeCode || '',
      isBenchmark: true,
      ...metrics
    };
    precomputedBenchmarks.push(obj);
    benchmarkByIsin.set(b.isin, obj);
    console.log(`  [OK] ${b.shortName}: ${navs.length} days (5Y CAGR: ${obj.cagr5y}%)`);
    if (!fromCache) await sleep(120);
  }

  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'benchmarks.json'), JSON.stringify(precomputedBenchmarks, null, 2));

  // 2. Process all categories
  const allCategoryNames = Object.keys(categoriesMap).sort();
  const targetCategories = onlyFilter
    ? allCategoryNames.filter((c) => c.toLowerCase().includes(onlyFilter))
    : allCategoryNames;

  const concurrencyLimit = fromCache ? 12 : 3;
  const manifestCategories = [];

  for (const category of targetCategories) {
    const funds = categoriesMap[category];
    const catMeta = getCategoryMeta(category);
    const benchmark = getCategoryBenchmark(category);
    const benchmarkNavs = await getNavHistory(benchmark.isin);
    const benchMetrics = benchmarkByIsin.get(benchmark.isin);

    const results = [];
    for (let i = 0; i < funds.length; i += concurrencyLimit) {
      const batch = funds.slice(i, i + concurrencyLimit);
      const batchResults = await Promise.all(
        batch.map(async (fund) => {
          const navs = await getNavHistory(fund.isin);
          if (!navs || navs.length === 0) return null;

          const metrics = computeMetricsForNavs(navs, benchmarkNavs, dateCutoffs);
          const meta = amfiMetaMap.get(fund.isin);
          const newest = navs[navs.length - 1];

          return {
            isin: fund.isin,
            name: cleanFundName(fund.name),
            rawName: fund.name,
            inceptionDate: navs[0].navDate,
            inceptionStr: formatDateString(navs[0].navDate),
            latestNav: roundNum(newest.nav, 4),
            latestNavDate: newest.navDate,
            fundHouse: meta?.fundHouse || '',
            schemeCode: meta?.schemeCode || '',
            ...metrics
          };
        })
      );
      results.push(...batchResults.filter(Boolean));
      if (!fromCache && i + concurrencyLimit < funds.length) await sleep(120);
    }

    computeRanks(results);
    const medians = computeMedians(results);

    // Calculate how many funds beat the category's default benchmark over 5Y
    const benchCagr5y = benchMetrics?.cagr5y ?? null;
    let beatBenchmark5y = null;
    if (benchCagr5y !== null) {
      const eligible = results.filter((f) => f.cagr5y !== null && !Number.isNaN(f.cagr5y));
      const beatCount = eligible.filter((f) => f.cagr5y > benchCagr5y).length;
      if (eligible.length > 0) {
        beatBenchmark5y = {
          beatCount,
          totalEligible: eligible.length,
          beatPct: roundNum((beatCount / eligible.length) * 100, 0),
          benchmarkCagr5y: benchCagr5y,
          benchmarkShortName: benchmark.shortName
        };
      }
    }

    const categoryPayload = {
      category,
      displayName: catMeta.displayName,
      group: catMeta.group,
      slug: catMeta.slug,
      updatedAt: new Date().toISOString(),
      asOfDate: results[0]?.latestNavDate || endDateStr,
      benchmarkIsin: benchmark.isin,
      benchmarkName: benchmark.name,
      benchmarkShortName: benchmark.shortName,
      beatBenchmark5y,
      fundCount: results.length,
      medians,
      funds: results
    };

    await fs.writeFile(path.join(CATEGORIES_DIR, `${catMeta.slug}.json`), JSON.stringify(categoryPayload));

    manifestCategories.push({
      name: category,
      displayName: catMeta.displayName,
      group: catMeta.group,
      popularityRank: catMeta.popularityRank,
      slug: catMeta.slug,
      count: results.length,
      benchmarkIsin: benchmark.isin,
      benchmarkName: benchmark.name,
      benchmarkShortName: benchmark.shortName,
      medianCagr3y: medians.cagr3y,
      medianCagr5y: medians.cagr5y,
      beatBenchmark5y
    });
  }

  // Sort manifest categories by investor popularity order
  manifestCategories.sort((a, b) => a.popularityRank - b.popularityRank || a.displayName.localeCompare(b.displayName));

  const manifest = {
    updatedAt: new Date().toISOString(),
    dataSource: 'AMFI Public NAV Disclosures (Direct Plan Growth Schemes)',
    totalCategories: manifestCategories.length,
    totalFunds: manifestCategories.reduce((sum, c) => sum + c.count, 0),
    categories: manifestCategories
  };
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));

  // Build compact global fund search index
  const globalFundMap = new Map();
  for (const cat of manifestCategories) {
    try {
      const catJson = JSON.parse(await fs.readFile(path.join(CATEGORIES_DIR, `${cat.slug}.json`), 'utf8'));
      for (const f of catJson.funds || []) {
        if (!globalFundMap.has(f.isin)) {
          globalFundMap.set(f.isin, {
            isin: f.isin,
            name: f.name,
            rawName: f.rawName || f.name,
            category: cat.displayName,
            slug: cat.slug,
            benchmarkIsin: cat.benchmarkIsin,
            inceptionDate: f.inceptionDate
          });
        }
      }
    } catch {
      // ignore
    }
  }
  const fundIndex = Array.from(globalFundMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'fund-index.json'), JSON.stringify(fundIndex));

  const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\nDone in ${elapsedSec}s! Cache: ${cacheHits}, FinAPI: ${finApiHits}, mfapi.in: ${mfApiFallbacks}, Failed: ${failedFetches}`);
}

main().catch((err) => {
  console.error('Pipeline failed:', err);
  process.exit(1);
});
