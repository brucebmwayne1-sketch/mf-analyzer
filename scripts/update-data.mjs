import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const AMFI_JSON_PATH = path.join(ROOT_DIR, 'data', 'amfi_data.json');
const PUBLIC_DATA_DIR = path.join(ROOT_DIR, 'public', 'data');
const CATEGORIES_DIR = path.join(PUBLIC_DATA_DIR, 'categories');
const NAVS_DIR = path.join(PUBLIC_DATA_DIR, 'navs');
const PORTFOLIOS_DIR = path.join(PUBLIC_DATA_DIR, 'portfolios');

// Load local .env if FINAPI_API_KEY is not already in environment
function loadEnvKey() {
  if (process.env.FINAPI_API_KEY) return process.env.FINAPI_API_KEY.trim();
  const envPath = path.join(ROOT_DIR, '.env');
  if (existsSync(envPath)) {
    const content = readFileSync(envPath, 'utf8');
    const m = content.match(/^\s*FINAPI_API_KEY\s*=\s*(.+)\s*$/m);
    if (m && m[1]) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  return '';
}

const FINAPI_API_KEY = loadEnvKey();

// Exact 5 Index Mutual Fund benchmarks in user-specified order
// Nifty 50 & Nifty Next 50 stitch their own pre-2013 Regular Plan NAVs onto post-2013 Direct Plan NAVs
// under dedicated BENCH_* files (keeping the investable Direct fund NAV files untouched).
const OVERLAY_BENCHMARKS = [
  { isin: 'INF789F01XA0', regIsin: 'INF789F01JN2', navKey: 'BENCH_NIFTY50', name: 'Nifty 50 (UTI Index Fund)', shortName: 'Nifty 50' },
  { isin: 'INF109K01Y80', regIsin: 'INF109K01IF1', navKey: 'BENCH_NIFTYNEXT50', name: 'Nifty Next 50 (ICICI Pru Index Fund)', shortName: 'Nifty Next 50' },
  { isin: 'INF247L01916', name: 'Nifty Midcap 150 (Motilal Oswal Index Fund)', shortName: 'Nifty Midcap 150' },
  { isin: 'INF247L01932', name: 'Nifty Smallcap 250 (Motilal Oswal Index Fund)', shortName: 'Nifty Smallcap 250' },
  { isin: 'INF247L01957', name: 'Nifty 500 (Motilal Oswal Index Fund)', shortName: 'Nifty 500' }
];

// Popularity ordering for Category Discovery Homepage (Equity, Hybrid, Debt, Index & FoF)
const POPULARITY_ORDER = [
  // Equity (12)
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
  { slug: 'equity-scheme-sectoral-thematic', displayName: 'Sectoral / Thematic', group: 'Equity' },
  // Hybrid (7)
  { slug: 'hybrid-scheme-aggressive-hybrid-fund', displayName: 'Aggressive Hybrid', group: 'Hybrid' },
  { slug: 'hybrid-scheme-dynamic-asset-allocation-or-balanced-advantage', displayName: 'Balanced Advantage', group: 'Hybrid' },
  { slug: 'hybrid-scheme-multi-asset-allocation', displayName: 'Multi Asset Allocation', group: 'Hybrid' },
  { slug: 'hybrid-scheme-arbitrage-fund', displayName: 'Arbitrage', group: 'Hybrid' },
  { slug: 'hybrid-scheme-equity-savings', displayName: 'Equity Savings', group: 'Hybrid' },
  { slug: 'hybrid-scheme-conservative-hybrid-fund', displayName: 'Conservative Hybrid', group: 'Hybrid' },
  { slug: 'hybrid-scheme-balanced-hybrid-fund', displayName: 'Balanced Hybrid', group: 'Hybrid' },
  // Debt (14)
  { slug: 'debt-scheme-liquid-fund', displayName: 'Liquid', group: 'Debt' },
  { slug: 'debt-scheme-overnight-fund', displayName: 'Overnight', group: 'Debt' },
  { slug: 'debt-scheme-money-market-fund', displayName: 'Money Market', group: 'Debt' },
  { slug: 'debt-scheme-ultra-short-duration-fund', displayName: 'Ultra Short Duration', group: 'Debt' },
  { slug: 'debt-scheme-low-duration-fund', displayName: 'Low Duration', group: 'Debt' },
  { slug: 'debt-scheme-short-duration-fund', displayName: 'Short Duration', group: 'Debt' },
  { slug: 'debt-scheme-corporate-bond-fund', displayName: 'Corporate Bond', group: 'Debt' },
  { slug: 'debt-scheme-banking-and-psu-fund', displayName: 'Banking & PSU Debt', group: 'Debt' },
  { slug: 'debt-scheme-gilt-fund', displayName: 'Gilt', group: 'Debt' },
  { slug: 'debt-scheme-dynamic-bond', displayName: 'Dynamic Bond', group: 'Debt' },
  { slug: 'debt-scheme-medium-duration-fund', displayName: 'Medium Duration', group: 'Debt' },
  { slug: 'debt-scheme-long-duration-fund', displayName: 'Long Duration', group: 'Debt' },
  { slug: 'debt-scheme-credit-risk-fund', displayName: 'Credit Risk', group: 'Debt' },
  { slug: 'debt-scheme-floater-fund', displayName: 'Floater', group: 'Debt' },
  // Index & FoF (4)
  { slug: 'other-scheme-index-funds', displayName: 'Index Funds', group: 'Index & FoF' },
  { slug: 'other-scheme-fof-overseas', displayName: 'International / Overseas FoF', group: 'Index & FoF' },
  { slug: 'other-scheme-fof-domestic', displayName: 'Domestic FoF (Gold/Multi)', group: 'Index & FoF' },
  { slug: 'solution-oriented-retirement-children', displayName: 'Retirement & Children', group: 'Index & FoF' }
];

function mapAmfiCategoryHeader(raw) {
  const s = (raw || '').toLowerCase();
  // Equity
  if (/flexi\s*cap/.test(s)) return 'Open Ended Schemes(Equity Scheme - Flexi Cap Fund)';
  if (/large\s*&\s*mid\s*cap/.test(s)) return 'Open Ended Schemes(Equity Scheme - Large & Mid Cap Fund)';
  if (/large\s*cap/.test(s)) return 'Open Ended Schemes(Equity Scheme - Large Cap Fund)';
  if (/mid\s*cap/.test(s)) return 'Open Ended Schemes(Equity Scheme - Mid Cap Fund)';
  if (/small\s*cap/.test(s)) return 'Open Ended Schemes(Equity Scheme - Small Cap Fund)';
  if (/multi\s*cap/.test(s)) return 'Open Ended Schemes(Equity Scheme - Multi Cap Fund)';
  if (/elss/.test(s)) return 'Open Ended Schemes(Equity Scheme - ELSS)';
  if (/focused/.test(s)) return 'Open Ended Schemes(Equity Scheme - Focused Fund)';
  if (/value\s*fund/.test(s)) return 'Open Ended Schemes(Equity Scheme - Value Fund)';
  if (/contra/.test(s)) return 'Open Ended Schemes(Equity Scheme - Contra Fund)';
  if (/dividend\s*yield/.test(s)) return 'Open Ended Schemes(Equity Scheme - Dividend Yield Fund)';
  if (/equity.*(sectoral|thematic)/.test(s)) return 'Open Ended Schemes(Equity Scheme - Sectoral/ Thematic)';
  // Hybrid
  if (/aggressive\s*hybrid/.test(s)) return 'Open Ended Schemes(Hybrid Scheme - Aggressive Hybrid Fund)';
  if (/balanced\s*advantage|dynamic\s*asset/.test(s)) return 'Open Ended Schemes(Hybrid Scheme - Dynamic Asset Allocation or Balanced Advantage)';
  if (/multi\s*asset/.test(s)) return 'Open Ended Schemes(Hybrid Scheme - Multi Asset Allocation)';
  if (/arbitrage/.test(s)) return 'Open Ended Schemes(Hybrid Scheme - Arbitrage Fund)';
  if (/equity\s*savings/.test(s)) return 'Open Ended Schemes(Hybrid Scheme - Equity Savings)';
  if (/conservative\s*hybrid/.test(s)) return 'Open Ended Schemes(Hybrid Scheme - Conservative Hybrid Fund)';
  if (/balanced\s*hybrid/.test(s)) return 'Open Ended Schemes(Hybrid Scheme - Balanced Hybrid Fund)';
  // Debt
  if (/liquid\s*fund/.test(s)) return 'Open Ended Schemes(Debt Scheme - Liquid Fund)';
  if (/overnight\s*fund/.test(s)) return 'Open Ended Schemes(Debt Scheme - Overnight Fund)';
  if (/money\s*market/.test(s)) return 'Open Ended Schemes(Debt Scheme - Money Market Fund)';
  if (/ultra\s*short\s*to\s*short|low\s*duration/.test(s)) return 'Open Ended Schemes(Debt Scheme - Low Duration Fund)';
  if (/ultra\s*short/.test(s)) return 'Open Ended Schemes(Debt Scheme - Ultra Short Duration Fund)';
  if (/short\s*(duration|term)/.test(s)) return 'Open Ended Schemes(Debt Scheme - Short Duration Fund)';
  if (/corporate\s*bond/.test(s)) return 'Open Ended Schemes(Debt Scheme - Corporate Bond Fund)';
  if (/banking\s*and\s*psu/.test(s)) return 'Open Ended Schemes(Debt Scheme - Banking and PSU Fund)';
  if (/10-year\s*constant\s*maturity|gilt\s*fund/.test(s)) return 'Open Ended Schemes(Debt Scheme - Gilt Fund)';
  if (/dynamic\s*(bond|term)/.test(s)) return 'Open Ended Schemes(Debt Scheme - Dynamic Bond)';
  if (/credit\s*risk/.test(s)) return 'Open Ended Schemes(Debt Scheme - Credit Risk Fund)';
  if (/floating\s*interest|floater/.test(s)) return 'Open Ended Schemes(Debt Scheme - Floater Fund)';
  if (/medium\s*to\s*long|long\s*(duration|term)/.test(s)) return 'Open Ended Schemes(Debt Scheme - Long Duration Fund)';
  if (/medium\s*(duration|term)/.test(s)) return 'Open Ended Schemes(Debt Scheme - Medium Duration Fund)';
  // Index & FoF & Solution
  if (/index\s*funds/.test(s)) return 'Open Ended Schemes(Other Scheme - Index Funds)';
  if (/overseas/.test(s)) return 'Open Ended Schemes(Other Scheme - FoF Overseas)';
  if (/fof\s*domestic|fund\s*of\s*funds\s*scheme\s*\(domestic\)/.test(s)) return 'Open Ended Schemes(Other Scheme - FoF Domestic)';
  if (/retirement|children/.test(s)) return 'Open Ended Schemes(Solution Oriented - Retirement Children)';
  return null;
}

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
  'maxDd7y',
  'expenseRatio',
  'aumCr'
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function finApiHeaders() {
  return FINAPI_API_KEY ? { 'X-API-Key': FINAPI_API_KEY } : {};
}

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
  if (idx !== -1) return { slug, popularityRank: idx + 1, ...POPULARITY_ORDER[idx] };
  const clean = category.replace(/^Open Ended Schemes\(/i, '').replace(/\)$/, '');
  const group = /hybrid/i.test(category) ? 'Hybrid' : 'Equity';
  return { slug, popularityRank: 99, displayName: clean, group };
}

function getCategoryBenchmark(category) {
  const catLower = category.toLowerCase();
  if (catLower.includes('debt scheme') || catLower.includes('arbitrage')) {
    return null;
  }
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

function parseCleanNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const n = parseFloat(String(val).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

function cleanManagerName(s) {
  if (!s || typeof s !== 'string') return '';
  return s
    .replace(/\s+/g, ' ')
    .replace(/\b\d{2}-[A-Za-z]{3}-\d{4}\b/g, '')
    .replace(/^\s*FM\s*\d*\s*[-–:]\s*/i, '')
    .replace(/^\s*(Mr\.?|Ms\.?|Mrs\.?|Dr\.?)\s*/i, '')
    .replace(/\s*[-–:]\s*$/, '')
    .trim();
}

function cleanManagersList(raw) {
  if (!raw || typeof raw !== 'string') return [];
  return raw
    .split(/[,;]/)
    .map(cleanManagerName)
    .filter(Boolean);
}

function normalizeSchemeKey(str) {
  return (str || '')
    .toLowerCase()
    .replace(/\b(direct|regular|plan|growth|option|fund|mutual|scheme|idcw|formerly|known|as)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeStockKey(str) {
  return (str || '')
    .toLowerCase()
    .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s*[-/]?\s*\d{2,4}\b/gi, '')
    .replace(/\b\d{1,2}\s*[-/]?\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s*[-/]?\s*\d{2,4}\b/gi, '')
    .replace(/\b(ltd|limited|india|inc|corp|corporation|futures?|fut|eq|equity|the|co|company)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function computeMaxManagerTenureYrs(managerDetails) {
  if (!Array.isArray(managerDetails) || !managerDetails.length) return null;
  let maxYrs = null;
  const now = Date.now();
  for (const m of managerDetails) {
    if (!m?.since) continue;
    const t = new Date(m.since).getTime();
    if (!Number.isFinite(t) || t > now) continue;
    const yrs = (now - t) / 31557600000;
    if (maxYrs === null || yrs > maxYrs) maxYrs = yrs;
  }
  return maxYrs !== null ? roundNum(maxYrs, 1) : null;
}

async function fetchGrowwSearchIndex() {
  const bySchemeCode = new Map();
  const byNormName = new Map();
  const directGrowthCodes = new Set();
  try {
    for (let page = 0; page < 8; page++) {
      const url = `https://groww.in/v1/api/search/v1/derived/scheme?doc_type=scheme&page=${page}&plan_type=Direct&q=&size=500&sort_by=3`;
      const res = await fetch(url);
      if (!res.ok) break;
      const json = await res.json();
      const items = Array.isArray(json.content) ? json.content : [];
      if (!items.length) break;
      for (const it of items) {
        const sid = it.search_id || it.direct_search_id || it.id;
        if (!sid) continue;
        const entry = { sid, logoUrl: it.logo_url || '' };
        if (it.scheme_code) {
          const sc = String(it.scheme_code).trim();
          bySchemeCode.set(sc, entry);
          if (it.scheme_type === 'Growth' && it.plan_type === 'Direct') directGrowthCodes.add(sc);
        }
        const nk = normalizeSchemeKey(it.direct_scheme_name || it.scheme_name || it.fund_name);
        if (nk && !byNormName.has(nk)) byNormName.set(nk, entry);
      }
      if (items.length < 500) break;
    }
    console.log(`Loaded Groww scheme index: ${bySchemeCode.size} by schemeCode (${directGrowthCodes.size} Direct Growth), ${byNormName.size} by name.`);
  } catch (err) {
    console.warn(`Warning: Failed to fetch Groww scheme index (${err.message}).`);
  }
  return { bySchemeCode, byNormName, directGrowthCodes };
}

async function fetchGrowwSchemeExtras(searchId, expectedIsin, retries = 2) {
  if (!searchId) return null;
  const url = `https://groww.in/v1/api/data/mf/web/v4/scheme/search/${encodeURIComponent(searchId)}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 429 || res.status >= 500) {
        await sleep(400 * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      const d = await res.json();
      if (expectedIsin && d.isin && d.isin.trim() !== expectedIsin.trim()) return null;

      // 1. Fund Manager Details + Tenure
      const rawDetails = Array.isArray(d.fund_manager_details) ? d.fund_manager_details : [];
      const seen = new Set();
      const managerDetails = [];
      for (const m of rawDetails) {
        const name = cleanManagerName(m.person_name || m.name || '');
        if (!name || seen.has(name.toLowerCase())) continue;
        seen.add(name.toLowerCase());
        let since = '';
        if (m.date_from) {
          const dt = new Date(m.date_from);
          if (!Number.isNaN(dt.getTime()) && dt.getFullYear() >= 1990) {
            since = dt.toISOString().slice(0, 10);
          }
        }
        managerDetails.push({ name, since });
      }
      if (managerDetails.length > 0) {
        managerDetails.sort((a, b) => {
          if (a.since && b.since) return a.since.localeCompare(b.since);
          if (a.since) return -1;
          if (b.since) return 1;
          return 0;
        });
      } else if (d.fund_manager) {
        cleanManagersList(d.fund_manager).forEach((name) => managerDetails.push({ name, since: '' }));
      }

      // 2. Short Futures Map for Mechanical Arbitrage-Netting
      const rawHoldings = Array.isArray(d.holdings) ? d.holdings : [];
      const futMap = new Map();
      for (const h of rawHoldings) {
        const instr = (h.instrument_name || '').toLowerCase();
        const pct = parseFloat(h.corpus_per);
        if ((instr.includes('future') || (Number.isFinite(pct) && pct < 0)) && h.company_name) {
          const k = normalizeStockKey(h.company_name);
          if (k) futMap.set(k, (futMap.get(k) || 0) + Math.abs(Number.isFinite(pct) ? pct : 0));
        }
      }

      return {
        managerDetails,
        logoUrl: d.logo_url || '',
        officialBenchmark: d.benchmark_name || d.benchmark || '',
        futMap
      };
    } catch {
      if (attempt === retries) return null;
      await sleep(350 * (attempt + 1));
    }
  }
  return null;
}

async function fetchKuveraNameIndex() {
  const byNormName = new Map();
  try {
    const res = await fetch('https://api.kuvera.in/mf/api/v4/fund_schemes/list.json');
    if (!res.ok) return byNormName;
    const list = await res.json();
    for (const cat of Object.values(list)) {
      for (const sub of Object.values(cat || {})) {
        for (const amc of Object.values(sub || {})) {
          for (const f of amc || []) {
            if (!f.c || !f.n || !/growth/i.test(f.n) || !/direct/i.test(f.n)) continue;
            const nk = normalizeSchemeKey(f.n);
            if (nk && !byNormName.has(nk)) byNormName.set(nk, f.c);
          }
        }
      }
    }
    console.log(`Loaded Kuvera fallback index: ${byNormName.size} Direct Growth schemes.`);
  } catch (err) {
    console.warn(`Warning: Failed to fetch Kuvera index (${err.message}).`);
  }
  return byNormName;
}

async function fetchKuveraManagers(code, expectedIsin) {
  if (!code) return null;
  try {
    const res = await fetch(`https://api.kuvera.in/mf/api/v5/fund_schemes/${encodeURIComponent(code)}.json`);
    if (!res.ok) return null;
    const arr = await res.json();
    const d = Array.isArray(arr) ? arr[0] : arr;
    if (!d || (expectedIsin && d.ISIN && d.ISIN.trim() !== expectedIsin.trim())) return null;
    const names = cleanManagersList(d.fund_manager);
    return names.length ? names.map((name) => ({ name, since: '' })) : null;
  } catch {
    return null;
  }
}

async function fetchAmfiLiveCatalogAndMeta(directGrowthCodes = new Set()) {
  const metaMap = new Map();
  const categoriesMap = {};
  const seenIsin = new Set();
  let recoveredBlankPlan = 0;
  try {
    const res = await fetch('https://portal.amfiindia.com/spages/NAVAll.txt');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const lines = text.split(/\r?\n/);
    let currentFundHouse = '';
    let currentCategory = '';
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (!line.includes(';')) {
        if (line.startsWith('Open Ended')) {
          currentCategory = line;
        } else if (line.startsWith('Close Ended') || line.startsWith('Interval')) {
          currentCategory = '';
        } else {
          currentFundHouse = line;
        }
        continue;
      }
      const parts = line.split(';');
      if (parts.length < 6) continue;
      const schemeCode = parts[0].trim();
      const isin1 = parts[1].trim();
      const isin2 = parts[2].trim();
      const schemeName = parts[3].trim();
      const planStr = parts.length >= 8 ? (parts[4] || '').trim() : '';
      const optStr = parts.length >= 8 ? (parts[5] || '').trim() : '';
      const navIdx = parts.length >= 8 ? 6 : 4;
      const dateIdx = parts.length >= 8 ? 7 : 5;
      const navVal = parseFloat(parts[navIdx]);
      const navDate = (parts[dateIdx] || '').trim();
      const entry = { schemeCode, fundHouse: currentFundHouse, latestNav: Number.isNaN(navVal) ? null : navVal, latestNavDate: navDate };
      if (isin1 && isin1.startsWith('INF')) metaMap.set(isin1, entry);
      if (isin2 && isin2.startsWith('INF') && !metaMap.has(isin2)) metaMap.set(isin2, entry);

      // Build clean Direct Plan Growth catalog (strictly excluding Bonus, IDCW, Dividend [except Dividend Yield], Institutional, Segregated, Unclaimed)
      if (!currentCategory || !isin1 || !isin1.startsWith('INF') || seenIsin.has(isin1)) continue;
      const mappedCat = mapAmfiCategoryHeader(currentCategory);
      if (!mappedCat) continue;
      const fullLabel = `${schemeName} ${planStr} ${optStr}`;
      const isExcluded = /\b(idcw|bonus|payout|reinvest|institutional|unclaimed|segregated|retail\s*plan)\b/i.test(fullLabel)
        || /\bdividend(?!\s*yield)\b/i.test(fullLabel);
      if (isExcluded) continue;
      const isDirectByText = /\bdirect\b/i.test(fullLabel) && !/\bregular\b/i.test(fullLabel);
      const isGrowthByText = /\bgrowth\b/i.test(fullLabel);
      const isRecoveredByCode = !planStr && !optStr && directGrowthCodes.has(schemeCode);
      if (!(isDirectByText && isGrowthByText) && !isRecoveredByCode) continue;
      if (isRecoveredByCode && !(isDirectByText && isGrowthByText)) recoveredBlankPlan++;

      seenIsin.add(isin1);
      if (!categoriesMap[mappedCat]) categoriesMap[mappedCat] = [];
      categoriesMap[mappedCat].push({ isin: isin1, name: schemeName });
    }
    const catCount = Object.keys(categoriesMap).length;
    console.log(`Loaded AMFI live catalog: ${seenIsin.size} Direct Growth funds across ${catCount} categories (recovered ${recoveredBlankPlan} blank-plan AMFI schemes, metadata for ${metaMap.size} ISINs).`);
  } catch (err) {
    console.warn(`Warning: Failed to fetch AMFI NAVAll.txt (${err.message}).`);
  }
  return { metaMap, categoriesMap: Object.keys(categoriesMap).length > 0 ? categoriesMap : null };
}

function isRealCashOrReceivable(h) {
  const nm = (h.name || h.displayName || '').trim();
  const catL = (h.cat || h.category || '').toLowerCase();
  const isin = (h.isin || '').trim().toUpperCase();
  if (/^(treps|trp_|reverse\s*repo|tri-?\s*party\s*repo|cblo|net\s+current|net\s+receivable|receivables?\s*\/\s*\(?payables?\)?|accrued\s+interest|cash\s*(&|and)?\s*(cash|call|equivalents|margin)|clearing\s+corp|margin\s+money)/i.test(nm)) {
    return true;
  }
  if (/^INF[A-Z0-9]{9}$/.test(isin) || /\b(etf|fof|be?es|goldbees|silverbees|juniorbees|niftybees|bankbees|fund|scheme)\b/i.test(nm)) {
    return false;
  }
  return catL.includes('reverse repo') || catL.includes('treps') || catL.includes('net current') || catL.includes('cash');
}

function filterFofHoldings(holdings) {
  if (!Array.isArray(holdings)) return [];
  return holdings
    .filter((h) => {
      const w = parseCleanNumber(h.w ?? h.weightage);
      if (w === null || w <= 0) return false;
      return !isRealCashOrReceivable(h);
    })
    .sort((a, b) => (parseCleanNumber(b.w ?? b.weightage) || 0) - (parseCleanNumber(a.w ?? a.weightage) || 0));
}

function normFofSchemeName(n) {
  return String(n || '')
    .toLowerCase()
    .replace(/\b(direct|regular|plan|growth|option|gr|idcw|dividend|payout|reinvestment|mutual|fund|scheme)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function classifyFallbackFofHolding(h) {
  const nm = (h.displayName || h.name || '').trim();
  const catL = (h.category || h.cat || '').toLowerCase();
  const sec = (h.sectorClassification?.broaderSector || h.sector || '').trim();
  const isin = (h.isin || '').trim().toUpperCase();
  const isForeign = /^[A-Z]{2}[A-Z0-9]{10}$/.test(isin) && !isin.startsWith('IN');

  if (/\bgold\b|\bgoldbees\b/i.test(nm) || /^gold$/i.test(sec)) return 'gold';
  if (/\bsilver\b|\bsilverbees\b/i.test(nm) || /^silver$/i.test(sec)) return 'silver';
  if (/^IN[EF][A-Z0-9]{3}25\d{4}$/.test(isin) || /\b(reit|invit|realty trust|real estate trust|infra trust)\b/i.test(nm)) return 'reitInvit';
  if (isForeign || /\b(s&p\s*500|nasdaq|us\s+equity|us\s+tech|us\s+treasury|global|world|europe|japan|china|taiwan|brazil|asean|hang\s+seng|msci\s+world|msci\s+em|spdr|ishares|vanguard|invesco\s+qqq|jpmorgan|franklin\s+u\.?s\.?|blackrock|schroder|fidelity\s+global|pgim\s+jennison)\b/i.test(nm)) {
    return /\btreasury|bond|debt\b/i.test(nm) ? 'debt' : 'intlEquity';
  }
  if (catL === 'debt' || catL === 'money market' || /\b(liquid|overnight|gilt|sdl|bharat\s*bond|corporate\s*bond|debt|bond|short\s*term|ultra\s*short|low\s*duration|short\s*duration|medium\s*duration|medium\s*term|long\s*duration|dynamic\s*bond|dynamic\s*term|floating|floater|credit\s*risk|money\s*market|banking\s*(&|and)\s*psu|treasury|t-?bill|target\s*maturity|constant\s*maturity|psu\s*debt)\b/i.test(nm)) {
    return 'debt';
  }
  if (/\b(midcap|mid\s*cap|mid150|nifty\s*mid)\b/i.test(nm)) return 'mid';
  if (/\b(smallcap|small\s*cap|small250)\b/i.test(nm)) return 'small';
  if (/\b(nifty\s*50(?!\s*value|\s*equal)?\b|nifty\s*100\b|nifty\s*200\b|nifty\s*next\s*50|sensex|nifty\s*bank|bankbees|nifty\s*it|itbees|large\s*cap|bluechip|top\s*100|top\s*200|niftybees|juniorbees|bharat\s*22|cpse\s*etf|psu\s*bank\s*etf|private\s*bank\s*etf|pharma\s*etf|fmcg\s*etf|auto\s*etf|infra\s*etf|healthcare\s*etf|energy\s*etf|bse\s*hospitals|bse\s*power|nifty\s*500\s*momentum|capital\s*markets\s*etf|ev\s*&|defence\s*etf|internet\s*etf|pse\s*etf)\b/i.test(nm)) {
    return 'large';
  }
  if (catL === 'equity') {
    const capL = (h.categorization || h.cap || '').toLowerCase();
    if (capL.includes('large')) return 'large';
    if (capL.includes('mid')) return 'mid';
    if (capL.includes('small')) return 'small';
  }
  return 'other';
}

async function enrichFofLookThroughAll(fundIndex) {
  let regToDirect = {};
  try {
    const rm = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'regular-map.json'), 'utf8'));
    for (const [d, r] of Object.entries(rm)) if (r?.isin) regToDirect[r.isin] = d;
  } catch {}

  const nameToIsin = new Map();
  for (const f of fundIndex) {
    const k = normFofSchemeName(f.name);
    if (k && !nameToIsin.has(k)) nameToIsin.set(k, f.isin);
  }

  const cache = new Map();
  async function loadPort(isin) {
    if (!isin) return null;
    const dir = regToDirect[isin] || isin;
    if (cache.has(dir)) return cache.get(dir);
    try {
      const p = JSON.parse(await fs.readFile(path.join(PORTFOLIOS_DIR, `${dir}.json`), 'utf8'));
      cache.set(dir, p);
      return p;
    } catch {
      cache.set(dir, null);
      return null;
    }
  }

  const fofFunds = fundIndex.filter((f) => /fof|fund of fund/i.test(`${f.category || ''} ${f.name || ''}`));
  let enriched = 0;

  for (const f of fofFunds) {
    const fp = path.join(PORTFOLIOS_DIR, `${f.isin}.json`);
    let p;
    try { p = JSON.parse(await fs.readFile(fp, 'utf8')); } catch { continue; }
    if (!Array.isArray(p.holdings) || !p.holdings.length) continue;

    const cleanHoldings = filterFofHoldings(p.holdings);
    if (!cleanHoldings.length) continue;

    const b = { large: 0, mid: 0, small: 0, intlEquity: 0, debt: 0, gold: 0, silver: 0, reitInvit: 0, cash: 0, other: 0 };
    const secMap = new Map();
    let matchedW = 0, matchedCount = 0, totalW = 0;

    for (const h of cleanHoldings) {
      const w = parseCleanNumber(h.w);
      if (w === null || w <= 0) continue;
      totalW += w;
      let uIsin = h.isin && h.isin !== f.isin ? (regToDirect[h.isin] || h.isin) : '';
      let uPort = uIsin ? await loadPort(uIsin) : null;
      if (!uPort && h.name) {
        const byName = nameToIsin.get(normFofSchemeName(h.name));
        if (byName && byName !== f.isin) {
          uIsin = byName;
          uPort = await loadPort(byName);
        }
      }
      if (uPort && !uPort.isFof && uPort.allocationBreakdown) {
        const uAb = uPort.allocationBreakdown;
        const uSum = Object.values(uAb).reduce((s, v) => s + (Number(v) || 0), 0);
        if (uSum > 0) {
          for (const k of Object.keys(b)) b[k] += (w * (Number(uAb[k]) || 0)) / uSum;
          (uPort.sectors || []).forEach((sec) => {
            if (sec.name && sec.w > 0 && sec.name.toLowerCase() !== 'others') {
              secMap.set(sec.name, (secMap.get(sec.name) || 0) + (w * sec.w) / 100);
            }
          });
          matchedW += w;
          matchedCount++;
          continue;
        }
      }
      b[classifyFallbackFofHolding(h)] += w;
    }

    if (totalW < 99.5 && totalW > 50) {
      const aaCash = parseCleanNumber(p.assetAllocation?.cash);
      const residual = 100 - totalW;
      b.cash += (aaCash !== null && aaCash >= 0 && aaCash <= residual + 1) ? Math.min(residual, aaCash) : residual;
    }
    for (const k of Object.keys(b)) if (b[k] < 0) b[k] = 0;
    const sum = Object.values(b).reduce((s, v) => s + v, 0);
    if (sum <= 0) continue;
    if (sum > 100.2 || sum < 99.5) {
      const scale = 100 / sum;
      for (const k of Object.keys(b)) b[k] *= scale;
    }

    const ab = {};
    for (const k of Object.keys(b)) ab[k] = roundNum(Math.max(0, b[k]), 2) || 0;
    const sectors = [...secMap.entries()]
      .map(([name, w]) => ({ name, w: roundNum(w, 2), chg: null }))
      .filter((s) => s.w >= 0.2)
      .sort((a, b2) => b2.w - a.w)
      .slice(0, 10);

    p.isFof = true;
    p.holdings = cleanHoldings;
    p.equityHoldingsCount = null;
    p.hedgedArbitrageCount = 0;
    p.concentration = {
      ...(p.concentration || {}),
      count: cleanHoldings.length,
      top5: roundNum(cleanHoldings.slice(0, 5).reduce((s, h) => s + (h.w || 0), 0), 2),
      top10: roundNum(cleanHoldings.slice(0, 10).reduce((s, h) => s + (h.w || 0), 0), 2)
    };
    p.allocationBreakdown = ab;
    if (sectors.length > 0) p.sectors = sectors;
    else if ((p.sectors || []).every((s) => /^(others|mutual fund|capital markets)$/i.test(s.name))) p.sectors = [];
    p.fofLookThroughPct = totalW > 0 ? Math.min(100, Math.round((matchedW / totalW) * 100)) : 0;
    p.fofLookThroughCount = matchedCount;

    const eqTot = (ab.large || 0) + (ab.mid || 0) + (ab.small || 0);
    if (p.styleBox && p.styleBox.type === 'equity' && eqTot >= 15 && !p.styleBox.size) {
      const lg = (ab.large || 0) / eqTot * 100;
      const md = (ab.mid || 0) / eqTot * 100;
      const sm = (ab.small || 0) / eqTot * 100;
      p.styleBox.size = lg >= 65 ? 'Large' : ((sm >= 45 || (lg < 25 && sm > md)) ? 'Small' : 'Mid');
    }

    await fs.writeFile(fp, JSON.stringify(p));
    enriched++;
  }
  if (enriched > 0) console.log(`Enriched ${enriched} FoF portfolios with underlying fund look-through.`);
}

function applyArbitrageAndEquityFilter(holdings, futMap, isDebtOrArbitrage) {
  if (!Array.isArray(holdings) || !holdings.length) return { cleaned: [], arbRemoved: 0 };
  if (isDebtOrArbitrage) return { cleaned: holdings, arbRemoved: 0 };

  const hasExplicitCat = holdings.some((h) => h.cat);
  const equityOnly = hasExplicitCat
    ? holdings.filter((h) => h.cat === 'Equity')
    : holdings.filter((h) => !/^(Debt|Money Market|Reverse Repo|Net Current Assets|Others)$/i.test(h.cat || ''));

  if (!equityOnly.length) return { cleaned: holdings, arbRemoved: 0 };

  let arbRemoved = 0;
  const cleaned = [];
  for (const h of equityOnly) {
    const k = normalizeStockKey(h.name);
    const fw = (futMap && futMap.size > 0 && k) ? (futMap.get(k) || 0) : 0;
    if (fw > 0 && (h.w - fw) <= 0.08) {
      arbRemoved++;
      continue;
    }
    const netW = fw > 0 ? roundNum(Math.max(0.01, h.w - fw), 2) : h.w;
    cleaned.push({ ...h, w: netW });
  }
  cleaned.sort((a, b) => b.w - a.w);
  return { cleaned, arbRemoved };
}

function parseMfapiDate(ddmmyyyy) {
  const [dd, mm, yyyy] = ddmmyyyy.split('-');
  if (!dd || !mm || !yyyy) return null;
  return `${yyyy}-${mm}-${dd}`;
}

async function fetchFromFinApi(isin, startDate, endDate, retries = 5, delayMs = 500) {
  const url = `https://finapi.upvaly.com/api/mf/isin/${isin}/nav?startDate=${startDate}&endDate=${endDate}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: finApiHeaders() });
      if (res.status === 429 || res.status >= 500) {
        const retryAfter = parseInt(res.headers.get('retry-after') || '0', 10);
        await sleep(retryAfter > 0 ? retryAfter * 1000 : delayMs * (attempt + 1));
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

async function fetchProDetails(isin, retries = 5, delayMs = 600) {
  if (!FINAPI_API_KEY) return null;
  const url = `https://finapi.upvaly.com/api/mf/isin/${isin}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: finApiHeaders() });
      if (res.status === 429 || res.status >= 500) {
        const retryAfter = parseInt(res.headers.get('retry-after') || '0', 10);
        await sleep(retryAfter > 0 ? (retryAfter * 1000 + 250) : delayMs * (attempt + 1));
        continue;
      }
      if (!res.ok) return null;
      const json = await res.json();
      if (json.status !== 'success' || !json.data) return null;
      return normalizeProDetails(json.data);
    } catch {
      if (attempt === retries) return null;
      await sleep(delayMs * (attempt + 1));
    }
  }
  return null;
}

function computeAllocationBreakdown(rawHoldings, aa = {}, mc = {}) {
  const list = Array.isArray(rawHoldings) ? rawHoldings : [];
  if (!list.length) return null;

  const b = { large: 0, mid: 0, small: 0, intlEquity: 0, debt: 0, gold: 0, silver: 0, reitInvit: 0, cash: 0, other: 0 };
  let shortDerivTotal = 0;
  let longDerivTotal = 0;

  for (const h of list) {
    const w = parseCleanNumber(h.weightage ?? h.w);
    if (w === null || w === 0) continue;
    const cat = (h.category || h.cat || '').trim();
    const catL = cat.toLowerCase();
    const nm = (h.displayName || h.name || '').trim();
    const sec = (h.sectorClassification?.broaderSector || h.sector || '').trim();
    const cap = (h.categorization || h.cap || '').trim().toLowerCase();
    const isin = (h.isin || '').trim().toUpperCase();
    const combo = `${nm} ${sec}`;
    const isForeignIsin = /^[A-Z]{2}[A-Z0-9]{10}$/.test(isin) && !isin.startsWith('IN');

    if (catL === 'derivatives' || /\bfuture\b/i.test(nm)) {
      if (w < 0) shortDerivTotal += Math.abs(w);
      else longDerivTotal += w;
    }

    // 1. Gold (Gold ETFs, Gold FoFs, Gold Futures, SGBs, Bullion — MUST run before Reverse Repo/Cash because some AMCs tag Gold/Silver ETFs under Reverse Repo or Money Market!)
    if (
      (/\bgold\b|\bgoldbees\b/i.test(nm) && (catL !== 'equity' || (!isForeignIsin && /\b(etf|fof|fund|be?es|future|commodity|sgb|sovereign\s+gold|bullion|exchange\s+traded|mini|grams|gms|kg)\b/i.test(combo)))) ||
      (/^gold$/i.test(sec) && catL !== 'equity')
    ) {
      b.gold += w;
      continue;
    }

    // 2. Silver (Silver ETFs, Silver FoFs, Silver Futures, Bullion — MUST run before Reverse Repo/Cash!)
    if (
      (/\bsilver\b|\bsilverbees\b/i.test(nm) && (catL !== 'equity' || (!isForeignIsin && /\b(etf|fof|fund|be?es|future|commodity|bullion|exchange\s+traded|mini|grams|gms|kg)\b/i.test(combo)))) ||
      (/^silver$/i.test(sec) && catL !== 'equity')
    ) {
      b.silver += w;
      continue;
    }

    // 3. Overseas Equity stocks (foreign listed stocks like Newmont Corp, Digital Realty Trust, Alphabet, Apple)
    if (isForeignIsin && catL === 'equity') {
      b.intlEquity += w;
      continue;
    }

    // 4. REITs & InvITs (SEBI ISIN security-type code 25, or explicit domestic trust name)
    if (
      /^IN[EF][A-Z0-9]{3}25\d{4}$/.test(isin) ||
      (!isForeignIsin && /\b(reit|invit|real\s+estate\s+(investment\s+)?trust|realty\s+trust|infrastructure\s+investment\s+trust|infra\s+trust|indigrid)\b/i.test(nm))
    ) {
      b.reitInvit += w;
      continue;
    }

    // 5. Cash, TREPS, Reverse Repo, Net Current Assets / Net Receivables
    if (
      catL.includes('reverse repo') || catL.includes('treps') || catL.includes('net current') || catL.includes('cash') ||
      /\b(treps|trp_|reverse repo|tri-?party\s*repo|cblo|net current|net\s+receivable|receivables?\s*\/\s*\(?payables?\)?|accrued\s+interest|cash\s*(&|and)?\s*(cash|call|equivalents|margin)|clearing\s+corp|margin\s+money)\b/i.test(nm)
    ) {
      b.cash += w;
      continue;
    }

    // 5. Other Commodities (Copper, Crude, Zinc, Aluminium, etc. — before foreign ISIN check)
    if (/\b(commodity|copper|zinc|crude|aluminium|aluminum|natural\s+gas|nickel|lead|cotton|mentha)\b/i.test(combo) && (catL !== 'equity' || !isin || !cap)) {
      b.other += w;
      continue;
    }

    // 6. Short Stock / Index Futures (hedged equity arbitrage -> nets against its market cap)
    if ((catL === 'derivatives' || /\bfuture\b/i.test(nm)) && w < 0) {
      if (cap.includes('large')) b.large += w;
      else if (cap.includes('mid')) b.mid += w;
      else if (cap.includes('small')) b.small += w;
      else b.large += w;
      continue;
    }

    // 7. Debt & Money Market (bonds, G-Secs, T-Bills, CPs, CDs, Debt/Liquid MFs)
    if (catL === 'debt' || catL === 'money market') {
      if (/\b(etf|fof|fund|scheme)\b/i.test(nm) && !/\b(liquid|overnight|gilt|debt|bond|money\s+market|ultra\s+short|low\s+duration|short\s+duration|short\s+term|corporate\s+bond|treasury|sdl|goi|t-?bill|floater|banking\s*(&|and)\s*psu)\b/i.test(nm)) {
        b.other += w;
      } else {
        b.debt += w;
      }
      continue;
    }

    // 8. Overseas Equity (valid non-IN ISIN: US/LU/IE/GB/JP/etc.)
    if (isForeignIsin) {
      b.intlEquity += w;
      continue;
    }

    // 9. Domestic Equity by Market Cap
    if (catL === 'equity') {
      if (cap.includes('large')) b.large += w;
      else if (cap.includes('mid')) b.mid += w;
      else if (cap.includes('small')) b.small += w;
      else b.other += w;
      continue;
    }

    // 10. Underlying Debt/Liquid Mutual Fund units held inside FoFs
    if (/\b(liquid|overnight|money\s+market|ultra\s+short|low\s+duration|short\s+duration|short\s+term|medium\s+duration|long\s+duration|dynamic\s+bond|gilt|corporate\s+bond|banking\s*(&|and)\s*psu|debt|bond|floater|credit\s+risk)\b/i.test(nm) && /\b(fund|etf|plan|scheme|growth)\b/i.test(nm)) {
      b.debt += w;
      continue;
    }

    b.other += w;
  }

  for (const k of Object.keys(b)) {
    if (b[k] < 0) b[k] = 0;
  }

  let sum = Object.values(b).reduce((s, v) => s + v, 0);
  if (sum <= 0) return null;

  if (sum > 100.2) {
    const excess = sum - 100;
    if (longDerivTotal > 0 && b.cash > 0) {
      const deduct = Math.min(b.cash, excess, longDerivTotal + 0.5);
      b.cash -= deduct;
      sum -= deduct;
    }
    if (sum > 100.2) {
      const scale = 100 / sum;
      for (const k of Object.keys(b)) b[k] *= scale;
    }
  } else if (sum < 99.5) {
    const gap = 100 - sum;
    if (shortDerivTotal > 0.2) {
      const toCash = Math.min(gap, shortDerivTotal);
      b.cash += toCash;
      if (gap - toCash > 0.05) b.other += (gap - toCash);
    } else {
      const aaCash = parseCleanNumber(aa.cashAllocation ?? aa.cash) || 0;
      const aaDebt = parseCleanNumber(aa.debtAllocation ?? aa.debt) || 0;
      let rem = gap;
      if (aaCash > b.cash + 0.2) {
        const addC = Math.min(rem, aaCash - b.cash);
        b.cash += addC;
        rem -= addC;
      }
      if (rem > 0.2 && aaDebt > b.debt + 0.2) {
        const addD = Math.min(rem, aaDebt - b.debt);
        b.debt += addD;
        rem -= addD;
      }
      if (rem > 0.05) b.other += rem;
    }
  }

  const out = {};
  for (const k of Object.keys(b)) {
    out[k] = roundNum(Math.max(0, b[k]), 2) || 0;
  }
  return out;
}

function normalizeProDetails(d) {
  const expenseRatio = roundNum(parseCleanNumber(d.totalExpensesRatio ?? d.expenseRatio), 2);
  let aumCr = parseCleanNumber(d.aum);
  if (aumCr === null && d.averageAumForQuarter !== undefined) {
    const qVal = parseCleanNumber(d.averageAumForQuarter);
    if (qVal !== null) aumCr = /lakh/i.test(d.averageAumUnit || '') ? qVal / 100 : qVal;
  }
  aumCr = roundNum(aumCr, 0);

  const managers = cleanManagersList(d.schemeFundManagers);
  const managerShort = managers.length > 1 ? `${managers[0]} +${managers.length - 1}` : (managers[0] || '');

  const rawBroaderSectors = d.sectorClassificationWeightage?.broaderSector;
  const rawSectors = Array.isArray(rawBroaderSectors) && rawBroaderSectors.length > 0
    ? rawBroaderSectors.map((s) => ({ name: s.name, w: roundNum(parseCleanNumber(s.weightage), 2), chg: roundNum(parseCleanNumber(s.change1M), 2) }))
    : (Array.isArray(d.sectors) ? d.sectors.map((s) => ({ name: s.sector || s.name, w: roundNum(parseCleanNumber(s.weightage), 2), chg: roundNum(parseCleanNumber(s.change1M), 2) })) : []);
  const sectors = rawSectors.filter((s) => s.name && s.w !== null && s.w > 0).sort((a, b) => b.w - a.w).slice(0, 12);

  const rawHoldings = Array.isArray(d.holdings) ? d.holdings : [];
  const holdings = rawHoldings
    .map((h) => ({
      isin: (h.isin || '').trim(),
      name: (h.displayName || h.name || '').replace(/[£*]+$/g, '').trim(),
      sector: h.sectorClassification?.broaderSector || h.sector || '',
      cap: h.categorization || '',
      cat: h.category || '',
      w: roundNum(parseCleanNumber(h.weightage), 2),
      chg: roundNum(parseCleanNumber(h.change1M), 2),
      ...(h.rating ? { rating: String(h.rating).trim() } : {}),
      ...(parseCleanNumber(h.ytmPercent) !== null ? { ytm: roundNum(parseCleanNumber(h.ytmPercent), 2) } : {})
    }))
    .filter((h) => h.name && h.w !== null && h.w > 0)
    .sort((a, b) => b.w - a.w);

  const f = d.fundamentals || {};
  const aa = d.portfolio?.assetAllocation || {};
  const mc = d.portfolio?.marketCapWeightage || {};
  const conc = d.portfolio?.concentration || {};
  const allocationBreakdown = computeAllocationBreakdown(rawHoldings, aa, mc);

  const rawStars = parseInt(d.morningStarRating, 10);
  const morningStarRating = (Number.isFinite(rawStars) && rawStars >= 1 && rawStars <= 5) ? rawStars : null;
  const rawAvgMc = parseCleanNumber(conc.averageMarketCap);
  const avgMarketCapCr = (rawAvgMc !== null && rawAvgMc > 0) ? roundNum(rawAvgMc, 0) : null;

  // Debt metrics & credit quality split
  const ytm = roundNum(parseCleanNumber(f.yieldToMaturity), 2);
  const modDuration = roundNum(parseCleanNumber(f.modifiedDuration), 2);
  const avgMaturity = roundNum(parseCleanNumber(f.avgEffMaturity), 2);
  const creditQuality = (f.avgCreditQualityName || '').trim();
  let sovW = 0, aaaW = 0, aaW = 0, belowAaW = 0, debtRatedTotal = 0;
  for (const h of rawHoldings) {
    const w = parseCleanNumber(h.weightage);
    if (!w || w <= 0) continue;
    const cat = (h.category || '').toLowerCase();
    const nm = (h.displayName || h.name || '').toUpperCase();
    const rt = (h.rating || '').toUpperCase();
    if (cat === 'equity') continue;
    const isSov = /\b(SOV|SOVEREIGN|GOI|G-SEC|GSEC|SDL|T-BILL|TBILL|TREASURY|STATE DEVELOPMENT)\b/.test(rt + ' ' + nm) || /^\d{3}GOI\d{2,4}$/.test(nm.trim());
    if (isSov) { sovW += w; debtRatedTotal += w; continue; }
    if (!rt) continue;
    debtRatedTotal += w;
    if (/\b(AAA|A1\+|P1\+|F1\+|PR1\+|IND A1\+|CRISIL A1\+|ICRA A1\+|CARE A1\+)\b/.test(rt) || /AAA|A1\+/.test(rt)) aaaW += w;
    else if (/AA/.test(rt)) aaW += w;
    else belowAaW += w;
  }
  const hasDebtInfo = ytm !== null || modDuration !== null || Boolean(creditQuality) || debtRatedTotal >= 15;
  const aaaSovPct = debtRatedTotal >= 15 ? roundNum(Math.min(100, sovW + aaaW), 1) : null;
  const debtObj = hasDebtInfo ? {
    ytm,
    modDuration,
    avgMaturity,
    creditQuality,
    aaaSovPct,
    creditSplit: debtRatedTotal >= 15 ? {
      sov: roundNum(sovW, 1),
      aaa: roundNum(aaaW, 1),
      aa: roundNum(aaW, 1),
      other: roundNum(belowAaW, 1)
    } : null
  } : null;

  return {
    summary: {
      expenseRatio,
      aumCr,
      turnover: roundNum(parseCleanNumber(d.portfolioTurnover), 1),
      pe: roundNum(parseCleanNumber(f.pe), 2),
      pb: roundNum(parseCleanNumber(f.pb), 2),
      roe: roundNum(parseCleanNumber(f.roe), 2),
      divYield: roundNum(parseCleanNumber(f.dividendYield), 2),
      morningStarRating,
      avgMarketCapCr,
      ytm,
      modDuration,
      creditQuality,
      aaaSovPct,
      fundManager: managerShort,
      holdingsCount: conc.numberOfHoldings ?? (holdings.length || null),
      fundHouse: d.fundHouse || d.companyName || '',
      inceptionDate: d.inceptionDate || ''
    },
    portfolio: {
      asOf: d.holdingsAsOf || d.portfolioAsOf || '',
      expenseRatio,
      expenseRatioAsOf: d.expenseRatioAsOf || '',
      aumCr,
      morningStarRating,
      turnover: roundNum(parseCleanNumber(d.portfolioTurnover), 1),
      exitLoad: d.exitLoadMessage || '',
      riskLevel: d.schemeRisk || '',
      minAmt: parseCleanNumber(d.schemeMinAmt),
      fundHouse: d.fundHouse || d.companyName || '',
      officialBenchmark: d.benchmarkIndex || '',
      inceptionDate: d.inceptionDate || '',
      managers,
      managerNote: d.fundManagerTypePrimaryComanageDescription || '',
      fundamentals: {
        pe: roundNum(parseCleanNumber(f.pe), 2),
        catPe: roundNum(parseCleanNumber(f.categoryAveragePe), 2),
        pb: roundNum(parseCleanNumber(f.pb), 2),
        catPb: roundNum(parseCleanNumber(f.categoryAveragePb), 2),
        roe: roundNum(parseCleanNumber(f.roe), 2),
        catRoe: roundNum(parseCleanNumber(f.categoryAverageRoe), 2),
        divYield: roundNum(parseCleanNumber(f.dividendYield), 2),
        catDivYield: roundNum(parseCleanNumber(f.categoryAverageDividendYield), 2)
      },
      ...(debtObj ? { debt: debtObj } : {}),
      assetAllocation: {
        equity: roundNum(parseCleanNumber(aa.equityAllocation), 2),
        debt: roundNum(parseCleanNumber(aa.debtAllocation), 2),
        cash: roundNum(parseCleanNumber(aa.cashAllocation), 2),
        other: roundNum(parseCleanNumber(aa.otherAllocation), 2)
      },
      marketCap: {
        large: roundNum(parseCleanNumber(mc.largeCap), 2),
        mid: roundNum(parseCleanNumber(mc.midCap), 2),
        small: roundNum(parseCleanNumber(mc.smallCap), 2),
        other: roundNum(parseCleanNumber(mc.others), 2)
      },
      ...(allocationBreakdown ? { allocationBreakdown } : {}),
      concentration: {
        count: conc.numberOfHoldings ?? (holdings.length || null),
        avgMarketCapCr,
        top5: roundNum(parseCleanNumber(conc.top5StocksWeight), 2),
        top10: roundNum(parseCleanNumber(conc.top10StocksWeight), 2),
        top3Sectors: roundNum(parseCleanNumber(conc.top3SectorWeight), 2)
      },
      sectors,
      holdings
    }
  };
}

async function readLocalPortfolio(isin) {
  try {
    const p = JSON.parse(await fs.readFile(path.join(PORTFOLIOS_DIR, `${isin}.json`), 'utf8'));
    const details = Array.isArray(p.managerDetails) && p.managerDetails.length
      ? p.managerDetails
      : (Array.isArray(p.managers) ? p.managers.map((name) => ({ name, since: '' })) : []);
    const leadMgr = details[0]?.name || '';
    const mgrCount = details.length;
    const managerShort = mgrCount > 1 ? `${leadMgr} +${mgrCount - 1} more` : leadMgr;
    const maxTenureYrs = computeMaxManagerTenureYrs(details);
    return {
      summary: {
        expenseRatio: p.expenseRatio ?? null,
        aumCr: p.aumCr ?? null,
        turnover: p.turnover ?? null,
        pe: p.fundamentals?.pe ?? null,
        pb: p.fundamentals?.pb ?? null,
        roe: p.fundamentals?.roe ?? null,
        divYield: p.fundamentals?.divYield ?? null,
        morningStarRating: p.morningStarRating ?? null,
        avgMarketCapCr: p.concentration?.avgMarketCapCr ?? null,
        ytm: p.debt?.ytm ?? null,
        modDuration: p.debt?.modDuration ?? null,
        creditQuality: p.debt?.creditQuality || '',
        aaaSovPct: p.debt?.aaaSovPct ?? null,
        fundManager: managerShort,
        leadManager: leadMgr,
        leadManagerSince: details[0]?.since || '',
        managerCount: mgrCount,
        maxManagerTenureYrs: maxTenureYrs,
        logoUrl: p.logoUrl || '',
        officialBenchmark: p.officialBenchmark || '',
        holdingsCount: p.equityHoldingsCount ?? p.concentration?.count ?? (p.holdings?.length || null),
        fundHouse: p.fundHouse || '',
        inceptionDate: p.inceptionDate || ''
      },
      portfolio: p
    };
  } catch {
    return null;
  }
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

function hasStrictMinimumHistory(sortedNavs, years, officialInceptionDate = '') {
  if (!sortedNavs || sortedNavs.length < 2) return false;
  const newestDate = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const targetDate = new Date(newestDate);
  targetDate.setFullYear(targetDate.getFullYear() - years);
  const targetTime = targetDate.getTime();
  const DAY_MS = 24 * 60 * 60 * 1000;

  // Earliest NAV must exist on or before targetDate (allow <= 4 calendar days strictly for Sat/Sun/holiday gap)
  const firstNavTime = new Date(sortedNavs[0].navDate).getTime();
  if (firstNavTime > targetTime + 4 * DAY_MS) return false;

  // Also enforce official scheme inception date when known (cannot be strictly after targetDate + 4d)
  if (officialInceptionDate && /^\d{4}-\d{2}-\d{2}/.test(officialInceptionDate)) {
    const incTime = new Date(officialInceptionDate.slice(0, 10)).getTime();
    if (Number.isFinite(incTime) && incTime > targetTime + 4 * DAY_MS) return false;
  }
  return true;
}

function getRiskMetrics(sortedNavs, targetYears, officialInceptionDate = '') {
  if (!hasStrictMinimumHistory(sortedNavs, targetYears, officialInceptionDate)) {
    return { ulcerIndex: null, maxDd: null };
  }
  const oldest = new Date(sortedNavs[0].navDate);
  const newest = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const daysDiff = (newest - oldest) / (1000 * 60 * 60 * 24);
  if (daysDiff < targetYears * 365 - 5) return { ulcerIndex: null, maxDd: null };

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

function calculateCagrFromNav(sortedNavs, years, officialInceptionDate = '') {
  if (!hasStrictMinimumHistory(sortedNavs, years, officialInceptionDate)) return null;
  const newest = sortedNavs[sortedNavs.length - 1];
  const newestDate = new Date(newest.navDate);
  const targetDate = new Date(newestDate);
  targetDate.setFullYear(targetDate.getFullYear() - years);
  const targetTime = targetDate.getTime();
  const DAY_MS = 24 * 60 * 60 * 1000;

  // Standard convention: last available NAV on or before targetDate; else earliest NAV within <= 4 days
  let startNav = null;
  for (let i = 0; i < sortedNavs.length; i++) {
    const t = new Date(sortedNavs[i].navDate).getTime();
    if (t <= targetTime) startNav = sortedNavs[i];
    else {
      if (!startNav && (t - targetTime) <= 4 * DAY_MS) startNav = sortedNavs[i];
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

function calculateConsistencyStats(alignedSeries, windowYears) {
  if (!alignedSeries || alignedSeries.length < windowYears * 250) return { beatPct: null, avgAlpha: null };
  let winCount = 0;
  let totalWindows = 0;
  let sumAlpha = 0;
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
      const fundCagr = (Math.pow(end.fundNav / start.fundNav, 365 / actualDays) - 1) * 100;
      const indexCagr = (Math.pow(end.indexNav / start.indexNav, 365 / actualDays) - 1) * 100;
      if (fundCagr > indexCagr) winCount++;
      sumAlpha += (fundCagr - indexCagr);
      totalWindows++;
    }
  }
  if (totalWindows < 100) return { beatPct: null, avgAlpha: null };
  return {
    beatPct: (winCount / totalWindows) * 100,
    avgAlpha: sumAlpha / totalWindows
  };
}

function calculateSharpeAndSortino(sortedNavs, years, riskFreeRatePercent = 6.0, officialInceptionDate = '') {
  if (!hasStrictMinimumHistory(sortedNavs, years, officialInceptionDate)) return { sharpe: null, sortino: null };
  if (sortedNavs.length < years * 230) return { sharpe: null, sortino: null };
  const newestDate = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const targetDate = new Date(newestDate);
  targetDate.setFullYear(targetDate.getFullYear() - years);
  const startDateMs = targetDate.getTime();
  const startIndex = sortedNavs.findIndex((d) => new Date(d.navDate).getTime() >= startDateMs);
  if (startIndex === -1) return { sharpe: null, sortino: null };

  const subset = sortedNavs.slice(startIndex);
  if (subset.length < 100) return { sharpe: null, sortino: null };
  const actualDaysCheck = (newestDate.getTime() - new Date(subset[0].navDate).getTime()) / (1000 * 60 * 60 * 24);
  if (actualDaysCheck < years * 365 - 7) return { sharpe: null, sortino: null };
  const dailyReturns = [];
  for (let i = 1; i < subset.length; i++) dailyReturns.push((subset[i].nav - subset[i - 1].nav) / subset[i - 1].nav);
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

  return {
    sharpe: stdDevAnnualized === 0 ? null : (annualizedReturn - riskFreeRatePercent) / (stdDevAnnualized * 100),
    sortino: downsideDevAnnualized === 0 ? null : (annualizedReturn - riskFreeRatePercent) / (downsideDevAnnualized * 100)
  };
}

function computeRanks(funds) {
  const ranksMap = {};
  for (const metric of METRICS_IDS) {
    const valid = funds.filter((f) => f[metric] !== null && f[metric] !== undefined && !Number.isNaN(f[metric]));
    const isLowerBetter = metric.startsWith('ulcer') || metric.startsWith('maxDd') || metric === 'expenseRatio';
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
      f.ranks[metric] = f[metric] !== null && f[metric] !== undefined && !Number.isNaN(f[metric])
        ? { rank: ranksMap[metric].map.get(f.isin), total: ranksMap[metric].total }
        : null;
    }
  }
}

function rankObjToPercentile(rankObj) {
  if (!rankObj || !rankObj.total || rankObj.total < 2 || !rankObj.rank) return null;
  return ((rankObj.total - rankObj.rank) / (rankObj.total - 1)) * 100;
}

function avgNonNull(arr) {
  const valid = arr.filter((v) => v !== null && v !== undefined && Number.isFinite(v));
  if (!valid.length) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function bayesianWeightedAvg(pairs, prior = 50, priorStrength = 0.40) {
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
}

function computeManagerReliabilityScore(yrs) {
  if (yrs === null || yrs === undefined || !Number.isFinite(yrs) || yrs <= 0) return null;
  if (yrs < 1) return Math.round(15 + yrs * 15);
  if (yrs < 3) return Math.round(30 + ((yrs - 1) / 2) * 25);
  if (yrs < 5) return Math.round(55 + ((yrs - 3) / 2) * 20);
  if (yrs < 8) return Math.round(75 + ((yrs - 5) / 3) * 15);
  return Math.min(100, Math.round(90 + ((yrs - 8) / 4) * 10));
}

function computePercentileValue(sortedVals, p) {
  if (!sortedVals.length) return null;
  const idx = Math.min(sortedVals.length - 1, Math.max(0, Math.floor((sortedVals.length - 1) * p)));
  return sortedVals[idx];
}

function enrichCategoryScoresAndStyle(funds, catMeta, portfolioMap) {
  const peVals = funds.map((f) => f.pe).filter((v) => v !== null && v > 0).sort((a, b) => a - b);
  const pbVals = funds.map((f) => f.pb).filter((v) => v !== null && v > 0).sort((a, b) => a - b);
  const roeVals = funds.map((f) => f.roe).filter((v) => v !== null && Number.isFinite(v)).sort((a, b) => a - b);
  const catMedPe = computePercentileValue(peVals, 0.5);
  const catMedPb = computePercentileValue(pbVals, 0.5);
  const catRoeP70 = computePercentileValue(roeVals, 0.7);
  const isDebt = catMeta.group === 'Debt';
  const hasConsistencyInCat = funds.some((x) => x.consistency3y !== null || x.consistency5y !== null);

  for (const f of funds) {
    // Strictly require >= 3Y NAV history for scores
    const eligible3y = f.cagr3y !== null && f.cagr3y !== undefined && Number.isFinite(f.cagr3y);
    let returnScore = null;
    let safetyScore = null;
    let managerScore = null;

    if (eligible3y && f.ranks) {
      // Return Score: Bayesian shrinkage (prior=50, strength=0.40) prevents untested young funds from leapfrogging proven leaders
      const retPairs = hasConsistencyInCat
        ? [
            [rankObjToPercentile(f.ranks.cagr3y), 25],
            [rankObjToPercentile(f.ranks.cagr5y), 30],
            [rankObjToPercentile(f.ranks.cagr7y), 20],
            [rankObjToPercentile(f.ranks.consistency3y), 10],
            [rankObjToPercentile(f.ranks.consistency5y), 15]
          ]
        : [
            [rankObjToPercentile(f.ranks.cagr3y), 35],
            [rankObjToPercentile(f.ranks.cagr5y), 40],
            [rankObjToPercentile(f.ranks.cagr7y), 25]
          ];
      returnScore = bayesianWeightedAvg(retPairs, 50, 0.40);

      // Safety Score: Pure downside protection (55% Worst Fall + 45% Ulcer Index across 3Y/5Y/7Y, zero return contamination)
      safetyScore = bayesianWeightedAvg([
        [rankObjToPercentile(f.ranks.maxDd3y), 20],
        [rankObjToPercentile(f.ranks.maxDd5y), 25],
        [rankObjToPercentile(f.ranks.maxDd7y), 10],
        [rankObjToPercentile(f.ranks.ulcerIndex3y), 15],
        [rankObjToPercentile(f.ranks.ulcerIndex5y), 20],
        [rankObjToPercentile(f.ranks.ulcerIndex7y), 10]
      ], 50, 0.40);

      managerScore = computeManagerReliabilityScore(f.maxManagerTenureYrs);
    }

    f.returnScore = returnScore;
    f.safetyScore = safetyScore;
    f.managerScore = managerScore;

    // Mechanical Style Matrix
    const p = portfolioMap.get(f.isin);
    let styleBox = null;
    if (p) {
      if (isDebt) {
        const aaaSov = p.debt?.aaaSovPct ?? null;
        const modDur = p.debt?.modDuration ?? null;
        const rawCredit = String(p.debt?.creditQuality || '').toUpperCase();
        const fallbackCreditTier = rawCredit ? ((/SOV|AAA|A1\+/.test(rawCredit)) ? 'High Safety' : (/AA/.test(rawCredit) ? 'Moderate Credit' : 'Credit Tilt')) : null;
        const creditTier = aaaSov !== null ? (aaaSov >= 90 ? 'High Safety' : (aaaSov >= 70 ? 'Moderate Credit' : 'Credit Tilt')) : fallbackCreditTier;
        const durationTier = modDur !== null ? (modDur <= 1 ? 'Short' : (modDur <= 4 ? 'Medium' : 'Long')) : null;
        styleBox = { type: 'debt', creditTier, durationTier, ytm: p.debt?.ytm ?? null, modDuration: modDur, aaaSovPct: aaaSov };
      } else {
        const mc = p.marketCap || {};
        const lg = mc.large || 0, md = mc.mid || 0, sm = mc.small || 0;
        let size = null;
        if (lg || md || sm) {
          if (lg >= 65) size = 'Large';
          else if (sm >= 45 || (lg < 25 && sm > md)) size = 'Small';
          else size = 'Mid';
        }
        const peRatio = (f.pe && catMedPe) ? f.pe / catMedPe : null;
        const pbRatio = (f.pb && catMedPb) ? f.pb / catMedPb : null;
        const valRatio = avgNonNull([peRatio, pbRatio]);
        let style = null, valTag = null;
        if (valRatio !== null) {
          if (valRatio < 0.78) { style = 'Value'; valTag = 'Deep Value'; }
          else if (valRatio < 0.90) { style = 'Value'; valTag = 'Value'; }
          else if (valRatio <= 1.12) { style = 'Blend'; valTag = 'Blend'; }
          else if (valRatio <= 1.28) { style = 'Growth'; valTag = 'Growth'; }
          else { style = 'Growth'; valTag = 'High Growth'; }
        }
        const pDd3 = rankObjToPercentile(f.ranks?.maxDd3y);
        const pUlc3 = rankObjToPercentile(f.ranks?.ulcerIndex3y);
        const tempScore = safetyScore !== null ? safetyScore : avgNonNull([pDd3, pUlc3]);
        const temperament = tempScore !== null ? (tempScore >= 67 ? 'Defensive' : (tempScore <= 33 ? 'Aggressive' : 'Balanced')) : null;
        const quality = (f.roe !== null && catRoeP70 !== null) ? (f.roe >= catRoeP70 ? 'High Quality' : 'Standard') : null;
        const turnoverStyle = f.turnover !== null ? (f.turnover < 30 ? 'Buy & Hold' : (f.turnover > 100 ? 'Active Churn' : 'Moderate')) : null;
        const conviction = f.holdingsCount !== null ? (f.holdingsCount <= 35 ? 'Concentrated' : (f.holdingsCount >= 75 ? 'Well Diversified' : 'Balanced')) : null;
        styleBox = {
          type: 'equity',
          size,
          style,
          valTag,
          valRatio: valRatio !== null ? roundNum(valRatio, 2) : null,
          catMedPe: catMedPe !== null ? roundNum(catMedPe, 2) : null,
          catMedPb: catMedPb !== null ? roundNum(catMedPb, 2) : null,
          temperament,
          quality,
          turnoverStyle,
          conviction
        };
      }
      p.scores = { return: returnScore, safety: safetyScore, manager: managerScore };
      p.styleBox = styleBox;
    }
  }
}

function computeMedians(funds) {
  const medians = {};
  for (const metric of METRICS_IDS) {
    const vals = funds
      .filter((f) => !f.isBenchmark && f[metric] !== null && f[metric] !== undefined && !Number.isNaN(f[metric]))
      .map((f) => f[metric])
      .sort((a, b) => a - b);
    if (vals.length === 0) medians[metric] = null;
    else {
      const mid = Math.floor(vals.length / 2);
      const med = vals.length % 2 === 0 ? (vals[mid - 1] + vals[mid]) / 2 : vals[mid];
      medians[metric] = roundNum(med, metric === 'aumCr' ? 0 : 2);
    }
  }
  return medians;
}

function computeMetricsForNavs(sortedNavs, benchmarkNavs, dateCutoffs, officialInceptionDate = '') {
  const newestDate = new Date(sortedNavs[sortedNavs.length - 1].navDate);
  const sliceWindow = (yrs) => {
    const t = new Date(newestDate);
    t.setFullYear(t.getFullYear() - yrs);
    const iso = t.toISOString().slice(0, 10);
    return sortedNavs.filter((h) => h.navDate >= iso);
  };
  const nav3y = hasStrictMinimumHistory(sortedNavs, 3, officialInceptionDate) ? sliceWindow(3) : [];
  const nav5y = hasStrictMinimumHistory(sortedNavs, 5, officialInceptionDate) ? sliceWindow(5) : [];
  const nav7y = hasStrictMinimumHistory(sortedNavs, 7, officialInceptionDate) ? sliceWindow(7) : [];

  const risk3y = getRiskMetrics(nav3y, 3, officialInceptionDate);
  const risk5y = getRiskMetrics(nav5y, 5, officialInceptionDate);
  const risk7y = getRiskMetrics(nav7y, 7, officialInceptionDate);

  const ss3y = calculateSharpeAndSortino(sortedNavs, 3, 6.0, officialInceptionDate);
  const ss5y = calculateSharpeAndSortino(sortedNavs, 5, 6.0, officialInceptionDate);
  const ss7y = calculateSharpeAndSortino(sortedNavs, 7, 6.0, officialInceptionDate);

  let consistency3y = null;
  let consistency5y = null;
  let rolling5yAvgAlpha = null;
  if (benchmarkNavs && benchmarkNavs.length > 0) {
    const aligned = alignSeries(sortedNavs, benchmarkNavs);
    if (aligned.length >= 5 * 240) consistency3y = calculateConsistencyStats(aligned, 3).beatPct;
    if (aligned.length >= 7 * 240) {
      const r5 = calculateConsistencyStats(aligned, 5);
      consistency5y = r5.beatPct;
      rolling5yAvgAlpha = r5.avgAlpha;
    }
  }

  return {
    cagr1y: roundNum(calculateCagrFromNav(sortedNavs, 1, officialInceptionDate), 2),
    cagr3y: roundNum(calculateCagrFromNav(sortedNavs, 3, officialInceptionDate), 2),
    cagr5y: roundNum(calculateCagrFromNav(sortedNavs, 5, officialInceptionDate), 2),
    cagr7y: roundNum(calculateCagrFromNav(sortedNavs, 7, officialInceptionDate), 2),
    cagr10y: roundNum(calculateCagrFromNav(sortedNavs, 10, officialInceptionDate), 2),
    consistency3y: roundNum(consistency3y, 2),
    consistency5y: roundNum(consistency5y, 2),
    rolling5yAvgAlpha: roundNum(rolling5yAvgAlpha, 2),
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
  const benchmarksOnly = args.includes('--benchmarks-only');
  const syncMissing = args.includes('--sync-missing');
  const refreshProFields = args.includes('--refresh-pro-fields');
  const enrichPro = args.includes('--enrich-pro') || syncMissing || refreshProFields || (!fromCache && Boolean(FINAPI_API_KEY));
  const enrichManagers = !refreshProFields && (args.includes('--enrich-managers') || args.includes('--enrich-groww') || enrichPro);
  const skipExistingPortfolios = !refreshProFields && (args.includes('--skip-existing') || syncMissing);
  const onlyIdx = args.indexOf('--only');
  const onlyFilter = onlyIdx !== -1 ? (args[onlyIdx + 1] || '').toLowerCase() : null;

  await fs.mkdir(CATEGORIES_DIR, { recursive: true });
  await fs.mkdir(NAVS_DIR, { recursive: true });
  await fs.mkdir(PORTFOLIOS_DIR, { recursive: true });

  console.log(`Mode: NAVs=${(fromCache || refreshProFields) ? 'cache' : (syncMissing ? 'cache+fetch-missing' : 'live')}, ProDetails=${refreshProFields ? 'merge-new-fields' : (enrichPro && FINAPI_API_KEY ? (skipExistingPortfolios ? 'cache+fetch-missing' : 'live') : 'local cache')}, GrowwExtras=${enrichManagers ? 'live (tenure+logos+arb)' : 'cache'}`);

  const today = new Date();
  const endDateStr = today.toISOString().split('T')[0];
  const makeCutoff = (yearsBack) => {
    const d = new Date(today);
    d.setFullYear(d.getFullYear() - yearsBack);
    return d.toISOString().split('T')[0];
  };

  // No artificial history cap: fetch complete NAV history since Day 1 of every scheme
  const fetchStartStr = '1990-01-01';
  const dateCutoffs = { y3: makeCutoff(3), y5: makeCutoff(5), y7: makeCutoff(7) };

  const growwIndex = (enrichManagers || syncMissing) ? await fetchGrowwSearchIndex() : { bySchemeCode: new Map(), byNormName: new Map(), directGrowthCodes: new Set() };
  const liveAmfi = ((fromCache || refreshProFields) && !syncMissing && !enrichManagers)
    ? { metaMap: new Map(), categoriesMap: null }
    : await fetchAmfiLiveCatalogAndMeta(growwIndex.directGrowthCodes);
  const amfiMetaMap = liveAmfi.metaMap;
  let categoriesMap = liveAmfi.categoriesMap;
  if (categoriesMap) {
    await fs.writeFile(AMFI_JSON_PATH, JSON.stringify(categoriesMap, null, 2));
  } else {
    const amfiRaw = await fs.readFile(AMFI_JSON_PATH, 'utf8');
    categoriesMap = JSON.parse(amfiRaw);
  }

  const kuveraIndex = enrichManagers ? await fetchKuveraNameIndex() : new Map();
  const navMemoryCache = new Map();
  const proMemoryCache = new Map();
  let finApiNavHits = 0, mfApiFallbacks = 0, navCacheHits = 0, proLiveHits = 0, proCacheHits = 0, mgrTenureHits = 0, mgrFallbackHits = 0, arbCleanedFunds = 0, failedNavs = 0;

  function normalizeFaceValueSplits(sortedNavs) {
    if (!sortedNavs || sortedNavs.length < 2) return false;
    let adjusted = false;
    // Scan from newest back to oldest so today's actual AMFI NAV stays unchanged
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
        for (let j = 0; j < i; j++) {
          sortedNavs[j].nav = roundNum(sortedNavs[j].nav * factor, 4);
        }
        adjusted = true;
      }
    }
    return adjusted;
  }

  async function getNavHistory(isin) {
    if (navMemoryCache.has(isin)) return navMemoryCache.get(isin);
    let navs = null;
    if (fromCache || syncMissing || refreshProFields) {
      navs = await readLocalCachedNav(isin);
      if (navs) {
        if (normalizeFaceValueSplits(navs)) {
          await writeCompactNavFile(isin, navs);
        }
        navCacheHits++;
        navMemoryCache.set(isin, navs);
        return navs;
      }
      if ((fromCache || refreshProFields) && !syncMissing) {
        failedNavs++;
        navMemoryCache.set(isin, null);
        return null;
      }
    }
    navs = await fetchFromFinApi(isin, fetchStartStr, endDateStr);
    if (navs && navs.length > 0) finApiNavHits++;
    else {
      const meta = amfiMetaMap.get(isin);
      navs = await fetchFromMfApi(meta?.schemeCode, fetchStartStr);
      if (navs && navs.length > 0) mfApiFallbacks++;
      else failedNavs++;
    }
    if (navs && navs.length > 0) {
      normalizeFaceValueSplits(navs);
      await writeCompactNavFile(isin, navs);
    }
    navMemoryCache.set(isin, navs);
    return navs;
  }

  async function getProData(isin, fundName = '', isDebtOrArbitrage = false, isFof = false) {
    if (proMemoryCache.has(isin)) return proMemoryCache.get(isin);
    const treatAsFof = isFof || /\bfof\b|fund of fund/i.test(fundName);
    let pro = null;
    let portfolioDirty = false;
    let fetchedLivePro = false;
    if (refreshProFields && FINAPI_API_KEY) {
      const existing = await readLocalPortfolio(isin);
      const fresh = await fetchProDetails(isin);
      if (fresh && existing?.portfolio) {
        proLiveHits++;
        fetchedLivePro = true;
        const p = existing.portfolio;
        const fp = fresh.portfolio;
        p.morningStarRating = fp.morningStarRating;
        p.officialBenchmark = fp.officialBenchmark || p.officialBenchmark || '';
        p.fundamentals = { ...(p.fundamentals || {}), ...(fp.fundamentals || {}) };
        p.concentration = { ...(p.concentration || {}), avgMarketCapCr: fp.concentration?.avgMarketCapCr ?? null };
        if (fp.debt) p.debt = fp.debt;
        if (fp.allocationBreakdown) p.allocationBreakdown = fp.allocationBreakdown;
        if ((isDebtOrArbitrage || treatAsFof) && Array.isArray(fp.holdings) && fp.holdings.length) {
          p.holdings = treatAsFof ? filterFofHoldings(fp.holdings) : fp.holdings;
          if (treatAsFof) {
            p.isFof = true;
            p.equityHoldingsCount = null;
            if (p.concentration) p.concentration.count = p.holdings.length;
          }
        }
        portfolioDirty = true;
        pro = {
          summary: {
            ...existing.summary,
            morningStarRating: p.morningStarRating ?? null,
            roe: p.fundamentals?.roe ?? null,
            divYield: p.fundamentals?.divYield ?? null,
            avgMarketCapCr: p.concentration?.avgMarketCapCr ?? null,
            ytm: p.debt?.ytm ?? null,
            modDuration: p.debt?.modDuration ?? null,
            creditQuality: p.debt?.creditQuality || '',
            aaaSovPct: p.debt?.aaaSovPct ?? null
          },
          portfolio: p
        };
      } else if (fresh) {
        proLiveHits++;
        fetchedLivePro = true;
        portfolioDirty = true;
        pro = fresh;
      } else if (existing) {
        proCacheHits++;
        pro = existing;
      }
    } else if (skipExistingPortfolios) {
      pro = await readLocalPortfolio(isin);
      if (pro) proCacheHits++;
    }
    if (!pro && !refreshProFields && enrichPro && FINAPI_API_KEY) {
      pro = await fetchProDetails(isin);
      if (pro) {
        proLiveHits++;
        fetchedLivePro = true;
        portfolioDirty = true;
      } else {
        pro = await readLocalPortfolio(isin);
        if (pro) proCacheHits++;
      }
    } else if (!pro) {
      pro = await readLocalPortfolio(isin);
      if (pro) proCacheHits++;
    }

    const needsGrowwForThisFund = enrichManagers && (!syncMissing || fetchedLivePro || !pro?.portfolio?.logoUrl || !Array.isArray(pro?.portfolio?.managerDetails));
    if (pro?.portfolio && needsGrowwForThisFund) {
      const p = pro.portfolio;
      if (Array.isArray(p.managers) && p.managers.length > 0) {
        const cleaned = p.managers.map(cleanManagerName).filter(Boolean);
        if (JSON.stringify(cleaned) !== JSON.stringify(p.managers)) {
          p.managers = cleaned;
          portfolioDirty = true;
        }
      }

      const meta = amfiMetaMap.get(isin);
      const gEntry = (meta?.schemeCode && growwIndex.bySchemeCode.get(String(meta.schemeCode)))
        || growwIndex.byNormName.get(normalizeSchemeKey(fundName))
        || null;
      const gExtras = gEntry?.sid ? await fetchGrowwSchemeExtras(gEntry.sid, isin) : null;

      if (gEntry?.logoUrl && p.logoUrl !== gEntry.logoUrl) {
        p.logoUrl = gEntry.logoUrl;
        portfolioDirty = true;
      }
      if (gExtras?.logoUrl && p.logoUrl !== gExtras.logoUrl) {
        p.logoUrl = gExtras.logoUrl;
        portfolioDirty = true;
      }
      if (gExtras?.officialBenchmark && !p.officialBenchmark) {
        p.officialBenchmark = gExtras.officialBenchmark;
        portfolioDirty = true;
      }

      let details = gExtras?.managerDetails?.length ? gExtras.managerDetails : null;
      if (details && details.length > 0) {
        mgrTenureHits++;
      } else if (!p.managers || p.managers.length === 0) {
        const kCode = kuveraIndex.get(normalizeSchemeKey(fundName));
        details = kCode ? await fetchKuveraManagers(kCode, isin) : null;
        if (details && details.length > 0) mgrFallbackHits++;
      }

      if (details && details.length > 0) {
        p.managerDetails = details;
        p.managers = details.map((m) => m.name);
        portfolioDirty = true;
      } else if (!Array.isArray(p.managerDetails) && Array.isArray(p.managers) && p.managers.length > 0) {
        p.managerDetails = p.managers.map((name) => ({ name, since: '' }));
        portfolioDirty = true;
      }

      // Mechanically filter non-equity & hedged arbitrage positions for Equity / non-Arbitrage Hybrid funds (NEVER strip FoF underlying fund holdings!)
      if (treatAsFof && Array.isArray(p.holdings) && p.holdings.length > 0) {
        const cleanedFof = filterFofHoldings(p.holdings);
        if (cleanedFof.length !== p.holdings.length || !p.isFof) {
          p.holdings = cleanedFof;
          p.isFof = true;
          p.equityHoldingsCount = null;
          if (p.concentration) p.concentration.count = cleanedFof.length;
          portfolioDirty = true;
        }
      } else if (!isDebtOrArbitrage && !treatAsFof && Array.isArray(p.holdings) && p.holdings.length > 0) {
        const { cleaned, arbRemoved } = applyArbitrageAndEquityFilter(p.holdings, gExtras?.futMap || null, false);
        if (cleaned.length !== p.holdings.length || arbRemoved > 0 || p.equityHoldingsCount !== cleaned.length) {
          p.holdings = cleaned;
          p.equityHoldingsCount = cleaned.length;
          p.hedgedArbitrageCount = arbRemoved;
          if (p.concentration) p.concentration.count = cleaned.length;
          if (arbRemoved > 0) arbCleanedFunds++;
          portfolioDirty = true;
        }
      }

      const finalDetails = Array.isArray(p.managerDetails) && p.managerDetails.length
        ? p.managerDetails
        : (p.managers || []).map((name) => ({ name, since: '' }));
      const leadMgr = finalDetails[0]?.name || '';
      const mgrCount = finalDetails.length;
      pro.summary.fundManager = mgrCount > 1 ? `${leadMgr} +${mgrCount - 1} more` : leadMgr;
      pro.summary.leadManager = leadMgr;
      pro.summary.leadManagerSince = finalDetails[0]?.since || '';
      pro.summary.managerCount = mgrCount;
      pro.summary.maxManagerTenureYrs = computeMaxManagerTenureYrs(finalDetails);
      pro.summary.logoUrl = p.logoUrl || '';
      pro.summary.officialBenchmark = p.officialBenchmark || '';
      pro.summary.holdingsCount = p.equityHoldingsCount ?? p.concentration?.count ?? (p.holdings?.length || null);
    }

    if (portfolioDirty && pro?.portfolio) {
      await fs.writeFile(path.join(PORTFOLIOS_DIR, `${isin}.json`), JSON.stringify(pro.portfolio));
    }

    proMemoryCache.set(isin, { ...pro, _fetchedLivePro: fetchedLivePro });
    return proMemoryCache.get(isin);
  }

  // 1. Pre-compute the Index Fund benchmarks (with pre-2013 Regular Plan stitching for Nifty 50 & Nifty Next 50)
  console.log(`\nComputing ${OVERLAY_BENCHMARKS.length} benchmarks...`);
  const precomputedBenchmarks = [];
  const benchmarkByIsin = new Map();
  const benchmarkNavsByIsin = new Map();

  async function stitchBenchmarkNavs(directNavs, b) {
    if (!b.regIsin || !b.navKey || !directNavs?.length) {
      return { navs: directNavs, navKey: b.isin, stitchedNote: '' };
    }
    const regNavs = await readLocalCachedNav(b.regIsin);
    if (!regNavs || regNavs.length < 2) {
      return { navs: directNavs, navKey: b.isin, stitchedNote: '' };
    }
    const firstDirect = directNavs[0];
    // Find the Regular NAV on or immediately before the first Direct NAV date for an exact seamless join
    let seamReg = null;
    for (let i = regNavs.length - 1; i >= 0; i--) {
      if (regNavs[i].navDate <= firstDirect.navDate) {
        seamReg = regNavs[i];
        break;
      }
    }
    if (!seamReg || !seamReg.nav) {
      return { navs: directNavs, navKey: b.isin, stitchedNote: '' };
    }
    const pre = regNavs.filter((r) => r.navDate < firstDirect.navDate);
    if (pre.length === 0) {
      return { navs: directNavs, navKey: b.isin, stitchedNote: '' };
    }
    const scale = firstDirect.nav / seamReg.nav;
    const adjustedPre = pre.map((r) => ({
      navDate: r.navDate,
      nav: roundNum(r.nav * scale, 4)
    }));
    const stitched = [...adjustedPre, ...directNavs];
    await writeCompactNavFile(b.navKey, stitched);
    const stitchedNote = `Direct since ${formatDateString(firstDirect.navDate)} · Regular-adjusted ${formatDateString(adjustedPre[0].navDate)}–${formatDateString(adjustedPre[adjustedPre.length - 1].navDate)}`;
    return { navs: stitched, navKey: b.navKey, stitchedNote };
  }

  for (const b of OVERLAY_BENCHMARKS) {
    const directNavs = await getNavHistory(b.isin);
    if (!directNavs || directNavs.length === 0) continue;
    const { navs, navKey, stitchedNote } = await stitchBenchmarkNavs(directNavs, b);
    const pro = await getProData(b.isin, b.name);
    const metrics = computeMetricsForNavs(navs, null, dateCutoffs);
    const meta = amfiMetaMap.get(b.isin);
    const newest = navs[navs.length - 1];
    const obj = {
      isin: b.isin,
      navKey,
      name: `★ ${b.shortName}`,
      label: b.shortName,
      fullLabel: b.name,
      stitchedNote,
      inceptionDate: navs[0].navDate,
      inceptionStr: formatDateString(navs[0].navDate),
      latestNav: roundNum(newest.nav, 4),
      latestNavDate: newest.navDate,
      fundHouse: pro?.summary.fundHouse || meta?.fundHouse || '',
      schemeCode: meta?.schemeCode || '',
      expenseRatio: pro?.summary.expenseRatio ?? null,
      aumCr: pro?.summary.aumCr ?? null,
      fundManager: pro?.summary.fundManager || '',
      isBenchmark: true,
      ...metrics
    };
    precomputedBenchmarks.push(obj);
    benchmarkByIsin.set(b.isin, obj);
    benchmarkNavsByIsin.set(b.isin, navs);
    console.log(`  [OK] ${b.shortName}: ${navs[0].navDate} -> ${newest.navDate} (${navs.length} pts), 10Y=${obj.cagr10y ?? 'NA'}%, TER=${obj.expenseRatio ?? 'NA'}%${stitchedNote ? ` [${stitchedNote}]` : ''}`);
    if (enrichPro && FINAPI_API_KEY) await sleep(280);
  }
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'benchmarks.json'), JSON.stringify(precomputedBenchmarks, null, 2));
  if (benchmarksOnly) {
    console.log(`\nBenchmarks-only update complete (${precomputedBenchmarks.length} benchmarks written).`);
    return;
  }

  // 2. Process categories
  const allCategoryNames = Object.keys(categoriesMap).sort();
  const targetCategories = onlyFilter
    ? allCategoryNames.filter((c) => c.toLowerCase().includes(onlyFilter))
    : allCategoryNames;

  // Preserve existing manifest entries if running --only
  const existingManifestMap = new Map();
  if (onlyFilter) {
    try {
      const prev = JSON.parse(await fs.readFile(path.join(PUBLIC_DATA_DIR, 'manifest.json'), 'utf8'));
      for (const c of prev.categories || []) existingManifestMap.set(c.slug, c);
    } catch {}
  }

  // Respect Pro rate limits (~200 req/min max -> batch of 3 every 1000ms = 180 req/min safe ceiling)
  const needsLivePro = enrichPro && Boolean(FINAPI_API_KEY);
  const concurrencyLimit = needsLivePro ? 3 : (enrichManagers ? 8 : (fromCache ? 12 : 3));
  const batchDelayMs = needsLivePro ? 950 : (enrichManagers ? 120 : (fromCache ? 0 : 120));

  const manifestCategories = [];

  for (const category of targetCategories) {
    const funds = categoriesMap[category];
    const catMeta = getCategoryMeta(category);
    const benchmark = getCategoryBenchmark(category);
    const benchmarkNavs = benchmark ? (benchmarkNavsByIsin.get(benchmark.isin) || await getNavHistory(benchmark.isin)) : null;
    const benchMetrics = benchmark ? benchmarkByIsin.get(benchmark.isin) : null;
    const isDebtOrArbitrage = catMeta.group === 'Debt' || /arbitrage/i.test(catMeta.displayName);
    const isFofCategory = /fof|fund of fund/i.test(catMeta.displayName) || /fof/i.test(catMeta.slug || '');

    console.log(`Processing "${catMeta.displayName}" (${funds.length} funds)...`);
    const results = [];

    for (let i = 0; i < funds.length; i += concurrencyLimit) {
      const batch = funds.slice(i, i + concurrencyLimit);
      let batchHadLiveFinApi = false;
      const batchResults = await Promise.all(
        batch.map(async (fund) => {
          const prevNavLive = finApiNavHits;
          const navs = await getNavHistory(fund.isin);
          if (finApiNavHits > prevNavLive) batchHadLiveFinApi = true;
          if (!navs || navs.length === 0) return null;
          const pro = await getProData(fund.isin, fund.name, isDebtOrArbitrage, isFofCategory);
          if (pro?._fetchedLivePro) batchHadLiveFinApi = true;
          const schemeInc = pro?.summary.inceptionDate && /^\d{4}-\d{2}-\d{2}/.test(pro.summary.inceptionDate)
            ? pro.summary.inceptionDate.slice(0, 10)
            : '';
          const metrics = computeMetricsForNavs(navs, benchmarkNavs, dateCutoffs, schemeInc);
          const meta = amfiMetaMap.get(fund.isin);
          const newest = navs[navs.length - 1];
          const navStartDate = navs[0].navDate;

          return {
            isin: fund.isin,
            name: cleanFundName(fund.name),
            rawName: fund.name,
            schemeInceptionDate: schemeInc || null,
            navStartDate,
            hasTrueInception: Boolean(schemeInc),
            inceptionDate: schemeInc || navStartDate,
            inceptionStr: formatDateString(schemeInc || navStartDate),
            navStartStr: formatDateString(navStartDate),
            latestNav: roundNum(newest.nav, 4),
            latestNavDate: newest.navDate,
            fundHouse: pro?.summary.fundHouse || meta?.fundHouse || '',
            schemeCode: meta?.schemeCode || '',
            expenseRatio: pro?.summary.expenseRatio ?? null,
            aumCr: pro?.summary.aumCr ?? null,
            turnover: pro?.summary.turnover ?? null,
            pe: pro?.summary.pe ?? null,
            pb: pro?.summary.pb ?? null,
            roe: pro?.summary.roe ?? null,
            divYield: pro?.summary.divYield ?? null,
            morningStarRating: pro?.summary.morningStarRating ?? null,
            avgMarketCapCr: pro?.summary.avgMarketCapCr ?? null,
            ytm: pro?.summary.ytm ?? null,
            modDuration: pro?.summary.modDuration ?? null,
            creditQuality: pro?.summary.creditQuality || '',
            aaaSovPct: pro?.summary.aaaSovPct ?? null,
            fundManager: pro?.summary.fundManager || '',
            leadManager: pro?.summary.leadManager || '',
            leadManagerSince: pro?.summary.leadManagerSince || '',
            managerCount: pro?.summary.managerCount ?? 0,
            maxManagerTenureYrs: pro?.summary.maxManagerTenureYrs ?? null,
            logoUrl: pro?.summary.logoUrl || '',
            holdingsCount: pro?.summary.holdingsCount ?? null,
            ...metrics
          };
        })
      );
      results.push(...batchResults.filter(Boolean));
      if (i + concurrencyLimit < funds.length) {
        if (batchHadLiveFinApi) await sleep(920);
        else if (enrichManagers) await sleep(120);
      }
    }

    computeRanks(results);
    const catPortfolioMap = new Map();
    for (const f of results) {
      const cachedPro = proMemoryCache.get(f.isin);
      if (cachedPro?.portfolio) catPortfolioMap.set(f.isin, cachedPro.portfolio);
    }
    enrichCategoryScoresAndStyle(results, catMeta, catPortfolioMap);
    // Persist updated scores & styleBox into each fund's portfolio JSON
    await Promise.all(
      results.map(async (f) => {
        const p = catPortfolioMap.get(f.isin);
        if (p) await fs.writeFile(path.join(PORTFOLIOS_DIR, `${f.isin}.json`), JSON.stringify(p));
      })
    );
    const medians = computeMedians(results);
    const avgField = (key, dec = 2) => {
      const vals = results.map((r) => r[key]).filter((v) => v !== null && v !== undefined && Number.isFinite(v) && (key !== 'avgMarketCapCr' || v > 0));
      if (!vals.length) return null;
      return roundNum(vals.reduce((a, b) => a + b, 0) / vals.length, dec);
    };
    const averages = {
      expenseRatio: avgField('expenseRatio', 2),
      aumCr: avgField('aumCr', 0),
      pe: avgField('pe', 2),
      pb: avgField('pb', 2),
      roe: avgField('roe', 2),
      divYield: avgField('divYield', 2),
      avgMarketCapCr: avgField('avgMarketCapCr', 0),
      holdingsCount: avgField('holdingsCount', 0),
      turnover: avgField('turnover', 0),
      ytm: avgField('ytm', 2),
      modDuration: avgField('modDuration', 2),
      aaaSovPct: avgField('aaaSovPct', 1)
    };

    const benchCagr5y = benchMetrics?.cagr5y ?? null;
    let beatBenchmark5y = null;
    if (benchmark && benchCagr5y !== null) {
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
      benchmarkIsin: benchmark?.isin || null,
      benchmarkName: benchmark?.name || '',
      benchmarkShortName: benchmark?.shortName || '',
      beatBenchmark5y,
      fundCount: results.length,
      medians,
      averages,
      funds: results
    };

    await fs.writeFile(path.join(CATEGORIES_DIR, `${catMeta.slug}.json`), JSON.stringify(categoryPayload));

    const avgCagr3y = avgField('cagr3y', 2);
    const avgCagr5y = avgField('cagr5y', 2);

    // Modal risk level from FinAPI portfolios (fallback by group/slug)
    const riskCounts = new Map();
    for (const r of results) {
      const rl = catPortfolioMap.get(r.isin)?.riskLevel;
      if (rl) {
        const clean = String(rl).replace(/\s+risk$/i, '').trim();
        riskCounts.set(clean, (riskCounts.get(clean) || 0) + 1);
      }
    }
    let riskLabel = '';
    let maxRc = 0;
    for (const [k, v] of riskCounts.entries()) {
      if (v > maxRc) { maxRc = v; riskLabel = k; }
    }
    if (!riskLabel) {
      if (catMeta.group === 'Equity') riskLabel = 'Very High';
      else if (catMeta.group === 'Hybrid') riskLabel = catMeta.slug.includes('arbitrage') ? 'Low' : (catMeta.slug.includes('conservative') ? 'Moderately High' : 'High');
      else if (catMeta.group === 'Debt') riskLabel = catMeta.slug.includes('overnight') || catMeta.slug.includes('liquid') ? 'Low' : (catMeta.slug.includes('credit') ? 'High' : 'Moderate');
      else riskLabel = 'Very High';
    }

    // Hybrid category average Equity / Debt / Other split
    let hybridAlloc = null;
    if (catMeta.group === 'Hybrid') {
      const eqVals = [], dbVals = [], othVals = [];
      for (const r of results) {
        const aa = catPortfolioMap.get(r.isin)?.assetAllocation;
        if (aa && (aa.equity || aa.debt || aa.cash || aa.other)) {
          const e = Number(aa.equity) || 0;
          const d = (Number(aa.debt) || 0) + (Number(aa.cash) || 0);
          const o = Number(aa.other) || 0;
          const tot = e + d + o;
          if (tot > 20) {
            eqVals.push((e / tot) * 100);
            dbVals.push((d / tot) * 100);
            othVals.push((o / tot) * 100);
          }
        }
      }
      if (eqVals.length) {
        const eq = Math.round(eqVals.reduce((a, b) => a + b, 0) / eqVals.length);
        const oth = Math.round(othVals.reduce((a, b) => a + b, 0) / othVals.length);
        const db = Math.max(0, 100 - eq - oth);
        const isHedged = catMeta.slug.includes('arbitrage') || catMeta.slug.includes('equity-savings');
        hybridAlloc = { equity: eq, debt: db, other: oth, isHedged };
      }
    }

    // Plain-English Debt category description using actual avg duration + credit quality
    let debtSummary = '';
    if (catMeta.group === 'Debt') {
      const slug = catMeta.slug;
      const aaaTxt = averages.aaaSovPct !== null ? `${Math.round(averages.aaaSovPct)}% AAA/Sov` : 'High-grade bonds';
      const durTxt = averages.modDuration !== null ? `~${averages.modDuration.toFixed(1)}y dur.` : '';
      if (slug.includes('overnight')) debtSummary = `1-day maturity · ${aaaTxt} · lowest risk`;
      else if (slug.includes('liquid')) debtSummary = `Up to 91-day T-bills & CDs · ${aaaTxt}`;
      else if (slug.includes('ultra-short')) debtSummary = `3–6 mo duration bonds · ${aaaTxt}`;
      else if (slug.includes('low-duration')) debtSummary = `6–12 mo duration bonds · ${aaaTxt}`;
      else if (slug.includes('money-market')) debtSummary = `Up to 1Y money market paper · ${aaaTxt}`;
      else if (slug.includes('short-duration')) debtSummary = `1–3Y short duration bonds (${durTxt || '~2y'}) · ${aaaTxt}`;
      else if (slug.includes('medium-duration')) debtSummary = `3–4Y medium duration (${durTxt || '~3.5y'}) · ${aaaTxt}`;
      else if (slug.includes('long-duration')) debtSummary = `7Y+ long bonds (${durTxt || '~8y'}) · high rate sensitivity`;
      else if (slug.includes('corporate-bond')) debtSummary = `Top-rated corporate bonds · ${aaaTxt}${durTxt ? ' · ' + durTxt : ''}`;
      else if (slug.includes('banking-and-psu')) debtSummary = `Bank & PSU bonds · ${aaaTxt}${durTxt ? ' · ' + durTxt : ''}`;
      else if (slug.includes('credit-risk')) debtSummary = `Lower-rated bonds for higher yield · ${aaaTxt}`;
      else if (slug.includes('gilt')) debtSummary = `Govt securities (zero default risk) · ${durTxt || 'rate sensitive'}`;
      else if (slug.includes('dynamic-bond')) debtSummary = `Flexible duration across rate cycles · ${aaaTxt}`;
      else if (slug.includes('floater')) debtSummary = `Floating-rate bonds · adjusts with RBI rates · ${aaaTxt}`;
      else debtSummary = [durTxt, aaaTxt].filter(Boolean).join(' · ');
    }

    const entry = {
      name: category,
      displayName: catMeta.displayName,
      group: catMeta.group,
      popularityRank: catMeta.popularityRank,
      slug: catMeta.slug,
      count: results.length,
      benchmarkIsin: benchmark?.isin || null,
      benchmarkName: benchmark?.name || '',
      benchmarkShortName: benchmark?.shortName || '',
      avgCagr3y,
      avgCagr5y,
      medianCagr3y: medians.cagr3y,
      medianCagr5y: medians.cagr5y,
      riskLabel,
      hybridAlloc,
      debtSummary,
      averages,
      beatBenchmark5y
    };
    manifestCategories.push(entry);
    existingManifestMap.set(catMeta.slug, entry);
  }

  const finalCategories = onlyFilter
    ? Array.from(existingManifestMap.values())
    : manifestCategories;
  finalCategories.sort((a, b) => a.popularityRank - b.popularityRank || a.displayName.localeCompare(b.displayName));

  const manifest = {
    updatedAt: new Date().toISOString(),
    dataSource: 'AMFI Public NAV Disclosures + FinAPI Pro Portfolio Data',
    totalCategories: finalCategories.length,
    totalFunds: finalCategories.reduce((sum, c) => sum + c.count, 0),
    categories: finalCategories
  };
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));

  const globalFundMap = new Map();
  for (const cat of finalCategories) {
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
            benchmarkIsin: cat.benchmarkIsin || 'INF789F01XA0',
            inceptionDate: f.inceptionDate,
            expenseRatio: f.expenseRatio ?? null,
            aumCr: f.aumCr ?? null,
            logoUrl: f.logoUrl || ''
          });
        }
      }
    } catch {}
  }
  const fundIndex = Array.from(globalFundMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'fund-index.json'), JSON.stringify(fundIndex));

  await enrichFofLookThroughAll(fundIndex);

  // Build lightweight pre-computed discover.json for instant Discover tab loading
  const allFundsFlat = [];
  const categorySpotlights = [];
  const spotlightSlugs = new Set([
    'equity-scheme-flexi-cap-fund',
    'equity-scheme-large-cap-fund',
    'equity-scheme-mid-cap-fund',
    'equity-scheme-small-cap-fund',
    'equity-scheme-large-mid-cap-fund',
    'equity-scheme-elss',
    'equity-scheme-multi-cap-fund',
    'equity-scheme-focused-fund',
    'equity-scheme-value-fund',
    'equity-scheme-contra-fund',
    'hybrid-scheme-aggressive-hybrid-fund',
    'hybrid-scheme-dynamic-asset-allocation-or-balanced-advantage',
    'hybrid-scheme-multi-asset-allocation',
    'debt-scheme-corporate-bond-fund',
    'debt-scheme-gilt-fund',
    'debt-scheme-liquid-fund'
  ]);
  const compactFund = (f, cat) => ({
    isin: f.isin,
    name: f.name,
    category: cat.displayName,
    slug: cat.slug,
    group: cat.group,
    benchmarkIsin: cat.benchmarkIsin || 'INF789F01XA0',
    cagr3y: f.cagr3y ?? null,
    cagr5y: f.cagr5y ?? null,
    cagr10y: f.cagr10y ?? null,
    consistency5y: f.consistency5y ?? null,
    rolling5yAvgAlpha: f.rolling5yAvgAlpha ?? null,
    maxDd3y: f.maxDd3y ?? null,
    ulcerIndex3y: f.ulcerIndex3y ?? null,
    expenseRatio: f.expenseRatio ?? null,
    pe: f.pe ?? null,
    pb: f.pb ?? null,
    turnover: f.turnover ?? null,
    leadManager: f.leadManager || '',
    leadManagerSince: f.leadManagerSince || '',
    maxManagerTenureYrs: f.maxManagerTenureYrs ?? null,
    morningStarRating: f.morningStarRating ?? null,
    returnScore: f.returnScore ?? null,
    safetyScore: f.safetyScore ?? null,
    managerScore: f.managerScore ?? null
  });

  for (const cat of finalCategories) {
    try {
      const catJson = JSON.parse(await fs.readFile(path.join(CATEGORIES_DIR, `${cat.slug}.json`), 'utf8'));
      const cFunds = (catJson.funds || []).map((f) => compactFund(f, cat));
      allFundsFlat.push(...cFunds);

      if (spotlightSlugs.has(cat.slug)) {
        const elig5 = cFunds.filter((f) => f.cagr5y !== null).sort((a, b) => b.cagr5y - a.cagr5y);
        const elig3 = cFunds.filter((f) => f.cagr3y !== null).sort((a, b) => b.cagr3y - a.cagr3y);
        if (elig3.length >= 3) {
          const slimSpot = (x) => ({
            isin: x.isin,
            name: x.name,
            cagr3y: x.cagr3y,
            cagr5y: x.cagr5y,
            cagr10y: x.cagr10y,
            consistency5y: x.consistency5y,
            rolling5yAvgAlpha: x.rolling5yAvgAlpha,
            leadManager: x.leadManager,
            maxManagerTenureYrs: x.maxManagerTenureYrs,
            turnover: x.turnover,
            expenseRatio: x.expenseRatio,
            morningStarRating: x.morningStarRating,
            returnScore: x.returnScore,
            safetyScore: x.safetyScore,
            managerScore: x.managerScore
          });
          const activeInCat = cFunds.filter((f) => !/index|etf|nifty|sensex/i.test(f.name));
          categorySpotlights.push({
            slug: cat.slug,
            displayName: cat.displayName,
            group: cat.group,
            benchmarkIsin: cat.benchmarkIsin || 'INF789F01XA0',
            top3_5y: elig5.slice(0, 3).map(slimSpot),
            bottom3_5y: (elig5.length >= 6 ? elig5.slice(-3).reverse() : elig5.slice(-Math.min(3, elig5.length)).reverse()).map(slimSpot),
            top3_3y: elig3.slice(0, 3).map(slimSpot),
            bottom3_3y: (elig3.length >= 6 ? elig3.slice(-3).reverse() : elig3.slice(-Math.min(3, elig3.length)).reverse()).map(slimSpot),
            consistentPerformers: activeInCat
              .filter((f) => f.consistency5y !== null && f.consistency5y >= 75 && f.rolling5yAvgAlpha !== null && f.rolling5yAvgAlpha > 0)
              .sort((a, b) => b.rolling5yAvgAlpha - a.rolling5yAvgAlpha || b.consistency5y - a.consistency5y)
              .slice(0, 3)
              .map(slimSpot),
            veteranManagers: activeInCat
              .filter((f) => f.maxManagerTenureYrs !== null && f.maxManagerTenureYrs >= 10)
              .sort((a, b) => b.maxManagerTenureYrs - a.maxManagerTenureYrs || (b.cagr5y ?? -99) - (a.cagr5y ?? -99))
              .slice(0, 3)
              .map(slimSpot),
            highestReturnScore: activeInCat
              .filter((f) => f.returnScore !== null)
              .sort((a, b) => b.returnScore - a.returnScore || (b.cagr5y ?? -99) - (a.cagr5y ?? -99))
              .slice(0, 3)
              .map(slimSpot),
            highestSafetyScore: activeInCat
              .filter((f) => f.safetyScore !== null)
              .sort((a, b) => b.safetyScore - a.safetyScore || (b.cagr5y ?? -99) - (a.cagr5y ?? -99))
              .slice(0, 3)
              .map(slimSpot),
            lowChurn: activeInCat
              .filter((f) => f.group === 'Equity' && f.turnover !== null && f.turnover > 0 && f.turnover < 25 && f.maxManagerTenureYrs !== null && f.maxManagerTenureYrs >= 5 && f.cagr3y !== null)
              .sort((a, b) => (b.cagr5y ?? b.cagr3y ?? -99) - (a.cagr5y ?? a.cagr3y ?? -99))
              .slice(0, 3)
              .map(slimSpot),
            lowestExpense: activeInCat
              .filter((f) => f.expenseRatio !== null && f.expenseRatio > 0 && f.cagr3y !== null)
              .sort((a, b) => a.expenseRatio - b.expenseRatio || (b.cagr5y ?? -99) - (a.cagr5y ?? -99))
              .slice(0, 3)
              .map(slimSpot)
          });
        }
      }
    } catch {}
  }

  const discoverPayload = {
    updatedAt: manifest.updatedAt,
    categorySpotlights
  };
  await fs.writeFile(path.join(PUBLIC_DATA_DIR, 'discover.json'), JSON.stringify(discoverPayload));
  console.log(`Generated discover.json (${categorySpotlights.length} unified category spotlights across 8 lenses).`);

  const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\nDone in ${elapsedSec}s! NAVs(cache:${navCacheHits}, live:${finApiNavHits}, mfapi:${mfApiFallbacks}, fail:${failedNavs}) | Pro(live:${proLiveHits}, cache:${proCacheHits}) | Groww(tenure:${mgrTenureHits}, kuvera:${mgrFallbackHits}, arbCleaned:${arbCleanedFunds})`);
}

main().catch((err) => {
  console.error('Pipeline failed:', err);
  process.exit(1);
});
