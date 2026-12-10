# Atlas Optimization Report (Phase Nine)

Measure-first pass. No optimization was shipped this round except where
noted already-live (Cosmic adaptive quality, PDF.js lazy load); the rest
are ranked recommendations with the measurement that justifies them.

## Frontend — MEASURED sizes (local, unminified)

| Asset | Size | Notes |
|---|---:|---|
| `js/app.js` | 221 KB | whole SPA — largest single file |
| `js/store.js` | 117 KB | pure logic (tutor knowledge base is much of it) |
| `styles.css` | 43 KB | all themes incl. Cosmic |
| generated data (syllabus docs, official syllabus, i18n) | ~107 KB | static module scripts |
| `js/cosmic.js` | 25 KB | only runs under Cosmic theme |
| `assets/` (web-served) | ~45 MB | mostly PDFs; fetched on demand, not precached by SW |

- **No bundler/minifier today.** A CI minify step (e.g. esbuild via npx in
  GitHub Actions, output committed or built at deploy) would cut JS/CSS
  transfer roughly 40–60% — but Pages serves the repo as-is, so this needs
  a build-step decision + regression round. **Recommendation:** adopt when
  MAU makes egress matter (capacity plan triggers), not before.
- **Caching:** Pages `Cache-Control: max-age=600` + service-worker
  network-first for JS/CSS (fresh code on reload, offline fallback).
  Returning-visitor freshness is already handled without manual clearing.
- **Duplicate requests:** app.js lazy-loads PDF.js once (`window.pdfjsLib`
  guard); dashboard data comes from 3 parallel calls (state, XP, daily).
  No N+1 pattern found in reviewed paths; curriculum docs use bounded
  `.limit(200)` queries.
- **Cosmic overhead:** adaptive quality + viewport-tiered counts +
  reduced-motion static frame (measured behaviour in Cosmic reports);
  zero cost in Light/Dark/System (controller dormant).

## Backend — VERIFIED patterns

- Hot reads are PK/index lookups (DB report). Payloads: `study_state`
  whole-document reads scale with user history — the known structural cost
  of the sync model; mitigated by per-collection merge client-side.
  **Watch item:** if average document size grows past ~200 KB, consider a
  normalized sync (measured trigger in capacity plan).
- No public caching of private data exists or is proposed; statics (JS/CSS/
  PDFs) are the only cached layer, keyed by URL (user-independent).

## Database

- Indexes already match analysed hot paths (DB stabilization report).
- No index/query change made without EXPLAIN evidence — none taken, by
  design (needs staging).

## Ranked recommendations

1. **Staging + k6 ladder** (unlocks measured optimization instead of guesses).
2. **CI minification** when egress/counts justify the build complexity.
3. **Vendoring Supabase JS** (removes a CDN float) — security round.
4. **Netlify `_headers`** at deploy resumption (CSP etc. — security audit S1).
5. Split `app.js` only if a second measured pain point appears (load time
   on low-end Android WebView is the metric to watch once the APK ships).

## Explicitly not done

No code-splitting overhaul, no framework migration, no caching changes for
user data, no premature index adds — each would be unmeasured churn
against Atlas rules.
