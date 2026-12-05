# FundPulse — Product Roadmap & Future Ideas

Saved roadmap of high-impact, layman-friendly features to build next for **FundPulse** (`https://dashing-capybara-ddb2ac.netlify.app/`).

---

## Tier 1 — High-Impact Quick Wins (₹0 Extra Cost)
1. **Free Daily Expense Ratio (TER):**
   - Pull daily SEBI-mandated TER disclosures via the automated open-source AMFI TER tracker (`captn3m0/india-mutual-fund-ter-tracker`) inside `scripts/update-data.mjs`.
   - Show Direct Plan TER cleanly in the Screener (toggleable pill) and inside Deep Analyzer.
2. **Shareable Comparison Links:**
   - Sync Deep Analyzer comparisons to the URL (`?compare=INF879O01027,INF179K01UT0&bench=INF247L01957`) so viewers can share a single WhatsApp/YouTube link directly to any side-by-side comparison.
3. **Recovery Time in Months (Inside Falls & Crashes):**
   - Alongside Max Fall %, show plain-English recovery duration (e.g., *"Fell 24%, recovered in 8 months"*) — much easier for everyday investors to grasp than Ulcer Index alone.
4. **Step-Up SIP Toggle (`+10% Yearly`):**
   - Inside Overview's Monthly SIP simulator, add a simple `+10% yearly step-up` toggle so investors see realistic salary-linked SIP wealth creation.
5. **Saved Watchlist / Shortlist (`localStorage`, Zero Login):**
   - Let visitors star/heart 3–5 finalist funds across categories and compare them anytime they come back.
6. **Direct vs. Regular "Hidden Cost" Calculator:**
   - Simple standalone tab/calculator showing how much a ₹10,000/month SIP loses over 15–20 years in a Regular Plan (~1% commission) vs. a Direct Plan.
7. **Clean Domain / Subdomain:**
   - Rename `dashing-capybara-ddb2ac.netlify.app` to `fundpulse.netlify.app` (or connect a custom domain like `fundpulse.in`).

---

## Tier 2 — Unlocked by FinAPI Pro (₹3,990/yr) or B2B Data Feed
*(Keep API key strictly inside GitHub Actions Secrets — never in browser code — and confirm written public-display permission with Upvaly first.)*
1. **AUM (Fund Size)** — Including historical AUM trend so investors can spot bloated small-cap funds.
2. **Fund Manager Name & Tenure** — Crucial for checking whether the manager who delivered the 5Y returns is still managing the fund!
3. **Portfolio Overlap Checker & Top 10 Holdings** — Compare 2–4 funds to see exact % stock overlap and top common stocks.
4. **Category & Valuation Snapshot** — Portfolio P/E, P/B, and Large/Mid/Small Cap split inside Deep Analyzer.

---

## Tier 3 — Commercial / Scale Upgrades (Stage 2: Accord Fintech / CMOTS + NSE TRI)
- Official **NSE Total Return Index (TRI)** benchmarks going back 15–20+ years (Nifty 50 TRI, Nifty 500 TRI, Midcap 150 TRI, Smallcap 250 TRI).
- Full B2B commercial licensing for heavy monetization (subscriptions, brand sponsorships, MFD/RIA integrations).
- Debt Fund Analytics (Credit Quality AAA/AA, YTM, Modified Duration).
