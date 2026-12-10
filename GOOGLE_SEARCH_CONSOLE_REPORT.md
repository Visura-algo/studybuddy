# StudyBuddy — Google Search Console Report (2026-12-10)

Status labels: **COMPLETED** = verified successfully · **PENDING** = waiting for Google ·
**ACTION REQUIRED** = needs the site owner's involvement · **FAILED** = attempted, unsuccessful.

## 1. SEO files created or modified — COMPLETED
- `index.html` head: exact title “StudyBuddy – Learn Better. Go Further.”, meta description
  (StudyBuddy Sri Lanka · G.C.E. O/L & A/L · planner/tracker/revision · EN/SI/TA),
  canonical `https://visura-algo.github.io/studybuddy/`, Open Graph (incl. hosted
  `assets/og-image.png` 1200×630), Twitter card, and WebSite JSON-LD. No keyword stuffing;
  target terms appear naturally in existing copy.
- `robots.txt` (new): allows the homepage + rendering assets (`/assets/`, `/js/`, CSS),
  disallows `/app.html`, `/admin.html` and the two QA test pages; declares the sitemap.
- `sitemap.xml` (new): single canonical homepage URL, lastmod 2026-12-10 — XML validated
  locally and after deployment.
- `noindex, nofollow` added to `app.html`, `admin.html`, `tutor-check.html`,
  `tutor-conversations.html` (private/demo surfaces). Homepage has **no** noindex (verified in live fetch).
- Social profile links (Instagram/Facebook): **ACTION REQUIRED** — owner to paste the actual
  page URLs; they will then be added to the homepage footer + JSON-LD `sameAs` in one small commit.
  (Search Console's “Add platform account” entries for Instagram etc. also need those handles.)

## 2. Exact deployed commit
- Site code: `644d77f` (verification-token correction on top of SEO commit `b5949af`) — GitHub Pages built ✅.
- This report is committed on top as documentation only.

## 3. Live homepage URL
https://visura-algo.github.io/studybuddy/ — COMPLETED (200, title tag verified in live fetch, H1 “Learn Better. Go Further.”)

## 4. robots.txt URL — COMPLETED
https://visura-algo.github.io/studybuddy/robots.txt — fetched live, contains the Sitemap declaration.

## 5. sitemap.xml URL — COMPLETED (submitted; fetch PENDING)
https://visura-algo.github.io/studybuddy/sitemap.xml — fetched live (200, valid XML, homepage entry).

## 6. Google Search Console property — COMPLETED
URL-prefix property `https://visura-algo.github.io/studybuddy/` created in the owner's
signed-in Search Console account and now shows in the property switcher/Overview.

## 7. Ownership verification — COMPLETED
HTML-tag method. Google's copy-box token (regenerated when the section was expanded) was
deployed as `<meta name="google-site-verification" content="Mv-aiYrpuHUdJi_gRr1jPonNrnQnKm0iSdi98wsX6Ds" />`,
confirmed present in the live homepage HTML, then **Verify** returned:
“Ownership verified — Verification method: HTML tag”. Keep the tag permanently.

## 8. Sitemap submission — COMPLETED (submission) / PENDING (Google fetch)
Submitted `sitemap.xml` → “✓ Sitemap submitted successfully”. The row initially showed
Status “Couldn't fetch”, Last read blank, 0 discovered pages — normal immediately after
submission; Google fetches periodically. Re-check Sitemaps in a few days for “Success”
and discovered-pages count. Submission alone does **not** mean indexed.

## 9. URL Inspection result — COMPLETED (inspection ran; outcome: not indexed yet)
Google reports: “URL is not on Google — Page is not indexed: URL is unknown to Google”,
Sitemaps “No referring sitemaps detected” (at inspection time, before its first fetch),
Last crawl N/A. This is expected for a brand-new property and is **not** a failure of the site.

## 10. Indexing status — PENDING
**Request Indexing was clicked** and Google confirmed: “Indexing requested — URL was added to a
priority crawl queue.” The page is **not indexed yet**; do not claim indexing/ranking until a
re-inspection shows “URL is on Google”. The “Test Live URL” check could not be completed through
the available browser tooling (button not reachable after requesting) — canonical detection will
be confirmed on Google's first crawl instead.

## Privacy/indexing audit (Phase 5)
- Homepage: public, crawlable, single H1, canonical self-referencing, no noindex ✓
- App/admin/QA pages: `noindex` + robots disallow; real protection is authentication
  (Supabase Auth + RLS) — robots.txt is not the security boundary ✓
- Sitemap contains only the public homepage; no student data, usernames or private URLs ✓
- Mobile rendering unchanged (no layout changes in this round) ✓

## 11. Remaining actions requiring the owner
1. **ACTION REQUIRED** — paste your Instagram + Facebook page URLs so they can be added to the
   homepage footer/JSON-LD and connected as platform accounts in Search Console.
2. **PENDING (Google)** — wait for sitemap fetch + first crawl (days), then re-check
   Sitemaps status and URL Inspection; expect “URL is on Google” only after that crawl.
3. Keep the verification meta tag and `robots.txt`/`sitemap.xml` permanently deployed.
4. Netlify host still serves the older build (deploy credits paused until Dec 28) — the
   canonical URL consolidates search to GitHub Pages, which is the intended indexing target.
