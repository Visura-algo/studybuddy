#!/usr/bin/env python3
"""Build-time paper catalogue collector for ArrowStudy Paper Hub.

Sources (respecting each site's robots.txt / terms, 2026-12-16):
- PaperVault (papervault.edu.lk): robots permits search indexing (Content-Signal
  search=yes, ai-train=no). Catalogue taxonomy via the explicitly-allowed
  /api/catalog endpoint; paper records via sitemap detail pages whose JSON-LD
  contains the exact question-paper and marking-scheme PDF URLs.
- PastPapersLanka (pastpaperslanka.com): robots permits search indexing.
  Subject pages link direct PDF files under files.pastpaperslanka.com.
- PastPapersWiki: robots NOTICE explicitly prohibits scraping/bulk extraction
  ("Share our links instead") -> link-only source card, no crawl.
- Department of Examinations (doenets.lk / exams.gov.lk): exams.gov.lk was
  unreachable from this environment; referred to as official source link only.
- PaperZone (paperzone.web.lk): root is a bare autoindex with no paper
  directories discoverable; recorded as inaccessible, no links invented.

Outputs (reproducible, cached fetches under scripts/.cache/):
- data/papers-index.json   (canonical records + counts)
- data/source-status.json  (per-source coverage/errors)
- js/papers-data.js        (window.SB_PapersIndex runtime copy)

No PDFs are downloaded or committed — records store links + metadata only.
"""
import concurrent.futures
import hashlib
import json
import os
import re
import sys
import time
import urllib.request
import urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, 'scripts', '.cache')
os.makedirs(CACHE, exist_ok=True)
UA = {'User-Agent': 'ArrowStudyPaperCatalogue/1.0 (+https://visura-algo.github.io/studybuddy/; search-index builder, robots-respecting)'}
TODAY = time.strftime('%Y-%m-%d')


def fetch(url, timeout=30):
    key = hashlib.sha1(url.encode()).hexdigest()
    cf = os.path.join(CACHE, key + '.cache')
    if os.path.exists(cf):
        with open(cf, 'rb') as f:
            return f.read().decode('utf-8', 'ignore')
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        body = r.read()
    text = body.decode('utf-8', 'ignore')
    with open(cf, 'w', encoding='utf-8') as f:
        f.write(text)
    return text


def slug_to_name(slug):
    return ' '.join(w.capitalize() for w in slug.split('-'))


# ---------------- PaperVault ----------------
def collect_papervault(status):
    records = []
    errors = []
    # Taxonomy (subject si/ta names, streams) from the allowed catalog endpoint.
    subjects_by_slug = {}
    streams_by_id = {}
    try:
        cat = json.loads(fetch('https://papervault.edu.lk/api/catalog'))['data']
        for s in cat.get('streams', []):
            streams_by_id[s['id']] = s['name']
        for s in cat.get('subjects', []):
            subjects_by_slug.setdefault(s['slug'], s)
    except Exception as e:
        errors.append(f'catalog taxonomy: {type(e).__name__} {e}')
    # Sitemap detail pages
    sm = fetch('https://papervault.edu.lk/sitemap.xml')
    locs = re.findall(r'<loc>([^<]+)</loc>', sm)
    detail_re = re.compile(r'^https://papervault\.edu\.lk/(\d{4})-(al|ol)-(.+?)-past-paper-(?:(new|old)-syllabus-)?(sinhala|tamil|english)-medium/$')
    details = [u for u in locs if detail_re.match(u)]
    status['papervault'] = {'detailPagesFound': len(details), 'records': 0, 'errors': []}

    def process(url):
        time.sleep(0.12)
        m = detail_re.match(url)
        year, level, subj_slug, variant, medium = m.groups()
        html = fetch(url)
        # JSON-LD MediaObjects: "name":"...","contentUrl":"https://files.papervault...pdf"
        pairs = re.findall(r'"name"\s*:\s*"([^"]{1,80})"[^}]{0,200}?"contentUrl"\s*:\s*"(https://files\.papervault\.edu\.lk/[^"]+\.pdf)"', html)
        paper_url, marking_url, marking_title = None, None, None
        for name, curl in pairs:
            low = name.lower()
            if 'marking' in low or 'scheme' in low or 'answer' in low:
                if not marking_url:
                    marking_url, marking_title = curl, name
            elif not paper_url:
                paper_url = curl
        subj = subjects_by_slug.get(subj_slug, {})
        streams = [streams_by_id[sid] for sid in (subj.get('stream_ids') or []) if sid in streams_by_id]
        return {
            'id': 'pv-' + hashlib.sha1(url.encode()).hexdigest()[:12],
            'source': 'PaperVault', 'sourceLabel': 'PaperVault (papervault.edu.lk)',
            'level': level.upper(), 'subject': subj.get('name') or slug_to_name(subj_slug),
            'subjectSlug': subj_slug, 'subjectSi': subj.get('name_si') or '', 'subjectTa': subj.get('name_ta') or '',
            'year': int(year), 'medium': medium.capitalize(),
            'stream': ', '.join(streams), 'type': 'National past paper',
            'component': None, 'syllabusVariant': variant or '',
            'title': f"{year} G.C.E. {level.upper()} {subj.get('name') or slug_to_name(subj_slug)} — {medium.capitalize()} medium",
            'pageUrl': url, 'paperUrl': paper_url or url, 'isDirectFile': bool(paper_url),
            'markingUrl': marking_url or '', 'markingTitle': marking_title or '',
            'lastChecked': TODAY,
        }

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        futs = {ex.submit(process, u): u for u in details}
        done = 0
        for fut in concurrent.futures.as_completed(futs):
            done += 1
            try:
                records.append(fut.result())
            except Exception as e:
                errors.append(f"{futs[fut]}: {type(e).__name__}")
                if len(errors) > 20:
                    break
            if done % 500 == 0:
                print(f'  papervault {done}/{len(details)}', flush=True)
    status['papervault']['records'] = len(records)
    status['papervault']['errors'] = errors[:20]
    status['papervault']['directPdfRecords'] = sum(1 for r in records if r['isDirectFile'])
    return records


# ---------------- Past Papers Lanka ----------------
def collect_lanka(status):
    records = []
    errors = []
    base = 'https://www.pastpaperslanka.com'
    subjects = {}  # (level, slug) -> display name
    for level_path, level in [('advanced-level', 'AL'), ('ordinary-level', 'OL')]:
        try:
            html = fetch(f'{base}/{level_path}/subjects')
        except Exception as e:
            errors.append(f'{level_path}/subjects: {e}')
            continue
        for href, txt in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', html, re.S):
            m = re.match(rf'^/{level_path}/([a-z0-9-]+)$', href)
            if m:
                name = re.sub(r'<[^>]+>', '', txt).strip().replace(' papers', '').strip()
                subjects[(level, m.group(1))] = name or slug_to_name(m.group(1))
    status['lanka'] = {'subjectsFound': len(subjects), 'records': 0, 'errors': []}
    pdf_re = re.compile(r'/public-pdfs/(advanced-level|ordinary-level)/(\d{4})/([a-z0-9-]+)/(sinhala|tamil|english)/([a-z0-9-]+)/([^\s"\']+\.pdf)')
    # group files by (level, year, subjectSlug, medium, componentHint) -> paper/scheme
    grouped = {}
    for (level, slug), disp in sorted(subjects.items()):
        time.sleep(0.2)
        page = f"{base}/{'advanced-level' if level == 'AL' else 'ordinary-level'}/{slug}"
        try:
            html = fetch(page)
        except Exception as e:
            errors.append(f'{page}: {type(e).__name__}')
            continue
        for pdf in re.findall(r'href="([^"]+\.pdf[^"]*)"', html):
            m = pdf_re.search(pdf)
            if not m:
                continue
            lvl_path, year, sslug, medium, kind_seg, fname = m.groups()
            comp = None
            low = fname.lower()
            if 'paper-i' in low or 'paper-1' in low: comp = 'Paper I'
            elif 'paper-ii' in low or 'paper-2' in low: comp = 'Paper II'
            elif 'complete' in low: comp = 'Complete paper'
            key = (level, int(year), sslug, medium, comp)
            g = grouped.setdefault(key, {'paper': None, 'marking': None, 'pageUrl': page})
            if 'marking' in kind_seg or 'marking' in low or 'scheme' in low:
                if not g['marking']: g['marking'] = pdf
            elif not g['paper']:
                g['paper'] = pdf
    for (level, year, sslug, medium, comp), g in sorted(grouped.items()):
        if not g['paper'] and not g['marking']:
            continue
        disp = subjects.get((level, sslug), slug_to_name(sslug))
        records.append({
            'id': 'pl-' + hashlib.sha1(f"{level}|{year}|{sslug}|{medium}|{comp}|{g['paper'] or g['marking']}".encode()).hexdigest()[:12],
            'source': 'Past Papers Lanka', 'sourceLabel': 'Past Papers Lanka (pastpaperslanka.com)',
            'level': level, 'subject': disp.replace(' A/L papers', '').replace(' O/L papers', '').strip(),
            'subjectSlug': sslug, 'subjectSi': '', 'subjectTa': '',
            'year': year, 'medium': medium.capitalize(), 'stream': '',
            'type': 'National past paper', 'component': comp,
            'syllabusVariant': '', 'title': f"{year} G.C.E. {level} {disp} — {medium.capitalize()} medium",
            'pageUrl': g['pageUrl'], 'paperUrl': g['paper'] or g['pageUrl'], 'isDirectFile': bool(g['paper']),
            'markingUrl': g['marking'] or '', 'markingTitle': 'Marking scheme' if g['marking'] else '',
            'lastChecked': TODAY,
        })
    status['lanka']['records'] = len(records)
    status['lanka']['errors'] = errors[:20]
    return records


def main():
    status = {'generatedAt': TODAY, 'wiki': {'mode': 'link-only (robots prohibits scraping/bulk extraction)', 'records': 0},
              'examsGovLk': {'mode': 'unreachable from collector environment', 'records': 0},
              'paperzone': {'mode': 'root autoindex only; no paper directories discoverable', 'records': 0}}
    only = sys.argv[1] if len(sys.argv) > 1 else 'all'
    records = []
    if only in ('all', 'papervault'):
        records += collect_papervault(status)
    if only in ('all', 'lanka'):
        records += collect_lanka(status)
    # dedupe exact canonical paper URLs (keep first), count merges
    seen = set(); deduped = []; merged = 0
    for r in records:
        key = (r['paperUrl'] or r['pageUrl']).split('?')[0].rstrip('/').lower()
        if key in seen:
            merged += 1; continue
        seen.add(key); deduped.append(r)
    deduped.sort(key=lambda r: (-(r['year'] or 0), r['level'], r['subject']))
    counts = {
        'total': len(deduped),
        'AL': sum(1 for r in deduped if r['level'] == 'AL'),
        'OL': sum(1 for r in deduped if r['level'] == 'OL'),
        'withMarking': sum(1 for r in deduped if r['markingUrl']),
        'subjects': len({(r['level'], r['subjectSlug']) for r in deduped}),
        'years': sorted({r['year'] for r in deduped if r['year']}),
        'byMedium': {m: sum(1 for r in deduped if r['medium'] == m) for m in ['Sinhala', 'Tamil', 'English']},
        'duplicatesMerged': merged,
    }
    status['counts'] = counts
    os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
    with open(os.path.join(ROOT, 'data', 'papers-index.json'), 'w', encoding='utf-8') as f:
        json.dump({'generatedAt': TODAY, 'counts': counts, 'records': deduped}, f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(ROOT, 'data', 'source-status.json'), 'w', encoding='utf-8') as f:
        json.dump(status, f, ensure_ascii=False, indent=2)
    with open(os.path.join(ROOT, 'js', 'papers-data.js'), 'w', encoding='utf-8') as f:
        f.write('/* Auto-generated by scripts/collect-papers.py — do not edit by hand. Source: data/papers-index.json */\n')
        f.write('window.SB_PapersIndex = ' + json.dumps(deduped, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('window.SB_PapersMeta = ' + json.dumps({'generatedAt': TODAY, 'counts': counts}, ensure_ascii=False) + ';\n')
    print(json.dumps(counts, ensure_ascii=False))
    print('status:', json.dumps(status, ensure_ascii=False)[:800])


if __name__ == '__main__':
    main()
