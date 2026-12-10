# Atlas Capacity Plan (Phase Seven)

Facts are labelled; projections are **ESTIMATED** from the smoke measurements
and stated assumptions — not measurements. Concurrent ≠ monthly users:
capacity is governed by *peak concurrent sessions × requests per session*.

## Measured anchors

- Smoke journey (1 user): ~6 API calls (signin, state read, XP read,
  profile read) in ≈0.9s of API time; typical interactive session does
  dozens of such calls plus statics (cached).
- Previously measured: 20 concurrent synthetic students, 0 errors,
  p95 ≤339ms (`PERFORMANCE_AUDIT.md`).
- Recorded free-plan snapshot (stale, from `BETA_READINESS.md`): DB
  29/500 MB, MAU 27/50,000. **Re-measure in dashboard before acting.**

## Working assumptions (explicit, adjust when staging data exists)

- Active user session ≈ 30–60 API calls over ~10 min, peak concurrency ≈
  8–12% of DAU during evening study hours → **1,000 DAU ≈ 80–120 concurrent**.
- `study_state` document ≈ 20–80 KB per active student (grows with history);
  XP ledger ≈ 100 B/row, ~5 rows/active-day.
- AI tutor: ≤12 req/min/user enforced; assume ≤5% of sessions use cloud AI
  heavily → cost scales with DAU, capped by rate limit.

## Growth table (ESTIMATED bottlenecks & triggers)

| Target (MAU) | Est. peak concurrent | First bottleneck | Est. monthly egress* | Upgrade trigger (act when…) |
|---|---:|---|---|---|
| Beta 100 | ~2–5 | none observed | <1 GB | — (current plan fits) |
| Early growth 500 | ~10–25 | none observed at 20 tested | ~2–4 GB | DB >350 MB or egress >3.5 GB/mo |
| Expansion 1,000 | ~25–50 | Auth/PostgREST latency under burst — **untested** | ~5–9 GB | p95 >500ms sustained, or connection saturation |
| Established 5,000 | ~150–300 | DB compute + egress; whole-doc sync payloads | ~25–45 GB | Requires paid compute tier evaluation |
| Large 10,000 | ~300–600 | Compute + AI cost; needs staging-proven scaling | ~50–90 GB | Paid tier + read scaling review |
| Long-term 25,000+ | ~800–1,500+ | Architecture review (sharding/normalized sync) justified by data | 125 GB+ | Dedicated capacity project |

\* Egress dominated by `study_state` reads/writes (whole-document JSON) and
auth; static assets are served by GitHub Pages/Netlify, not Supabase.

## Cost notes

- Supabase: free tier until triggers above hit; paid tiers are an **owner
  approval** item (Atlas rule) — this plan recommends thresholds, not spend.
- Groq AI: usage is rate-limited per user (12/min) and logged (`ai_logs`);
  actual consumption/quota headroom is **UNKNOWN** here — check the Groq
  console before forecasting AI cost at 5,000+ MAU.
- Hosting (Pages/Netlify free) and GitHub Releases (APK) are $0 at these
  scales; bandwidth for statics is the host's problem, not Supabase's.

## What to build before 1,000 MAU (in order)

1. **Staging Supabase project** + k6 ladder to 100 VU (load report runbook).
2. Dashboard packet: DB size, egress, compute, connection graph — replace
   every ESTIMATED cell in this table with MEASURED.
3. Backup/restore test (disaster-recovery report) before growth makes
   manual export impractical.
4. Only then: paid-tier decision with real numbers.
