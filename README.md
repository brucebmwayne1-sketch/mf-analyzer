# MF Analyzer (Stage 1 — Pre-Computed Static Architecture)

An instant-loading Indian Mutual Fund quantitative screener covering Direct Plan Growth schemes.

## How It Works
- **Zero live browser API calls:** Visitors load tiny pre-computed JSON files directly from Netlify's CDN (`< 100ms`), eliminating loading delays and HTTP 429 rate limits.
- **No Upstox / Exchange Feeds:** Benchmarks use transparent Direct-Plan Growth Index Mutual Funds (UTI Nifty 50, Motilal Oswal Nifty 500 / Midcap 150 / Smallcap 250, etc.).
- **Dual-Provider Resilience:** `scripts/update-data.mjs` fetches daily NAV history via `finapi.upvaly.com` with automatic fallback to `api.mfapi.in` using AMFI scheme codes.

## Local Commands
```bash
# Refresh all 19 categories (~3 minutes)
npm run update-data

# Quick test for a single category (e.g., Small Cap)
node scripts/update-data.mjs --only "Small Cap"

# Preview locally at http://localhost:4173
npm run dev
```

## Deploying to Netlify (₹0/month)
1. Push this folder to a new GitHub repository.
2. In **Netlify**, click **Add new site → Import an existing project → GitHub** and pick your repo.
3. Netlify reads `netlify.toml` automatically (`publish = "public"`, no build command needed).
4. GitHub Actions (`.github/workflows/daily-update.yml`) runs every weekday at **11:30 PM IST**, updates `public/data/`, and pushes — triggering an automatic Netlify redeploy!
