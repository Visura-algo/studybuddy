#!/usr/bin/env python3
"""Extract official syllabus structures from NIE syllabus PDFs.

Pipeline: for each hosted syllabus document (js/syllabus-docs-generated.js records with a
local file) plus any PDFs downloaded into scripts/.cache-docs/, extract competency-level
headings (unit.topic numbering) from the detailed syllabus section, assemble
units/topics in document order, and validate numbering continuity. Writes
js/official-syllabus-imported.js (merge-if-absent at runtime) and
data/syllabus-extraction-status.json (per-document audit trail).

Run: python scripts/extract-syllabus.py
"""
import fitz  # pymupdf
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_DOCS = os.path.join(ROOT, 'scripts', '.cache-docs')
TOPIC_RE = re.compile(r'^(\d+)\.(\d{1,2})\s*(.*)$')
UNIT_RE = re.compile(r'^(\d+)\.0\s*(.+)$')
UNIT_ONLY_RE = re.compile(r'^(\d+)\.0\s*$')
BULLET_START = ('\ufffd', '•', '-', '–', '*')


def clean_join(parts):
    out = ''
    for p in parts:
        p = p.strip()
        if not p:
            continue
        if out.endswith('-'):
            out = out[:-1] + p
        elif out:
            out += ' ' + p
        else:
            out = p
    return re.sub(r'\s+', ' ', out).strip()


def extract(pdf_path, col_limit=None):
    doc = fitz.open(pdf_path)
    lines = []  # (page, text, x0, page_width)
    for pno in range(len(doc)):
        page = doc[pno]
        pw = page.rect.width or 600
        d = page.get_text('dict')
        for block in d.get('blocks', []):
            if block.get('type') != 0:
                continue
            for ln in block.get('lines', []):
                txt = ''.join(span.get('text', '') for span in ln.get('spans', [])).strip()
                if txt:
                    lines.append((pno, txt, ln['bbox'][0], pw))
    if col_limit:
        # NIE detailed tables are multi-column (Competency | Competency level |
        # Contents): restricting to left columns yields clean topic titles when
        # plain reading-order extraction merges the Contents column into titles.
        lines = [ln for ln in lines if ln[2] <= col_limit * ln[3] or TOPIC_RE.match(ln[1]) or UNIT_RE.match(ln[1])]
    # detailed syllabus section start: explicit heading if present, else the
    # first dense cluster of plausible topic headings (skips TOC number lists
    # because their 'titles' fail the sane-title check).
    start = None
    for i, (_, s, *_x) in enumerate(lines):
        if 'Proposed competencies' in s or ('Content, learning outcomes' in s and 'Competenc' in s) or ('Competency levels, Content' in s):
            start = i
            break
    if start is None:
        for i, (_, s, *_x) in enumerate(lines):
            if re.match(r'^7\.0\s', s) and 'ompeten' in s:
                start = i
                break
    if start is None:
        for i, (_, s, *_x) in enumerate(lines):
            m0 = TOPIC_RE.match(s)
            if not m0 or int(m0.group(2)) == 0:
                continue
            if len(re.findall(r'[A-Za-z]{3,}', m0.group(3) or '')) < 2:
                continue
            window = lines[i:i + 45]
            hits = sum(1 for _ln in window if TOPIC_RE.match(_ln[1]) and len(re.findall(r'[A-Za-z]{3,}', (TOPIC_RE.match(_ln[1]).group(3) or ''))) >= 2)
            if hits >= 3:
                start = i
                break
    if start is None:
        _SUB3 = re.compile(r'^(\d+)\.(\d+)\.(\d{1,2})\s*(.*)$')
        for i, (_, s, *_x) in enumerate(lines):
            mm = _SUB3.match(s)
            if not mm or len(re.findall(r'[A-Za-z]{3,}', mm.group(4) or '')) < 2:
                continue
            window = lines[i:i + 60]
            hits = sum(1 for _ln in window if _SUB3.match(_ln[1]) and len(re.findall(r'[A-Za-z]{3,}', (_SUB3.match(_ln[1]).group(4) or ''))) >= 2)
            if hits >= 4:
                start = i
                break
    if start is None:
        return {'pages': len(doc), 'unit_titles': {}, 'topics': {}, 'noSection': True}
    # unit titles from anywhere (prefer detailed section, fall back to summary table)
    unit_titles = {}
    def tidy(title):
        title = ''.join(c for c in title if 32 <= ord(c) < 0xFFFE and not (0xE000 <= ord(c) <= 0xF8FF))
        title = re.sub(r'[\-\.\s]{4,}$', '', title).strip()
        return title
    _prio = {}
    FRONT_MATTER = ('objectives of the syllabus', 'common national goals', 'basic competencies', 'rationale')
    def offer(u, title, idx):
        title = tidy(title)
        low = title.lower()
        if not title or len(title) > 120 or low.startswith(FRONT_MATTER):
            return
        if 'objectives of the syllabus' in low or 'school policies and programs' in low or 'common national goals' in low:
            return
        pr = 2 if idx >= start else 1
        cur = unit_titles.get(u)
        if cur is None or (pr > _prio.get(u, 0) and len(title) >= 15) or (pr == _prio.get(u, 0) and ((len(cur) < 15 and len(title) <= 110) or (len(title) > len(cur) and len(title) <= 90))):
            unit_titles[u] = title
            _prio[u] = pr
    for idx, (_, s, *_x) in enumerate(lines):
        mu = re.match(r'^Unit\s+0*(\d{1,2})(?:\s*[:.\-]\s*|\s+)(.+)$', s)
        if mu and len(mu.group(2)) > 3:
            joined = clean_join([mu.group(2)] + [lines[idx + k][1] for k in range(1, 3)
                        if idx + k < len(lines) and not re.match(r'^\d{1,3}$', lines[idx + k][1])
                        and not TOPIC_RE.match(lines[idx + k][1]) and not UNIT_RE.match(lines[idx + k][1])])
            offer(int(mu.group(1)), joined, idx)
            continue
        m = UNIT_RE.match(s)
        if m and len(m.group(2)) > 3 and not s.lower().startswith('contents'):
            u = int(m.group(1))
            title = clean_join([m.group(2)] + [lines[idx + k][1] for k in range(1, 3)
                                               if idx + k < len(lines) and not re.match(r'^\d{1,3}$', lines[idx + k][1])
                                               and not TOPIC_RE.match(lines[idx + k][1]) and not UNIT_RE.match(lines[idx + k][1])])
            offer(u, title, idx)
        m2 = UNIT_ONLY_RE.match(s)
        if m2 and idx + 1 < len(lines):
            u = int(m2.group(1))
            nxt = lines[idx + 1][1]
            if len(nxt) > 3 and not TOPIC_RE.match(nxt):
                offer(u, nxt, idx)
    # Three-level numbering documents (e.g. Biology/Chemistry competency
    # levels x.y.z): flatten x.y.z items into topics, preserving numbering
    # in the title text. Only when such headings are dense in the section.
    SUB3_RE = re.compile(r'^(\d+)\.(\d+)\.(\d{1,2})\s*(.*)$')
    sub3_hits = 0
    for idx in range(start, len(lines)):
        mm = SUB3_RE.match(lines[idx][1])
        if mm and len(re.findall(r'[A-Za-z]{3,}', mm.group(4) or '')) >= 2:
            sub3_hits += 1
    if sub3_hits >= 10:
        topics = {}
        seen3 = set()
        i = start
        while i < len(lines):
            s = lines[i][1]
            mm = SUB3_RE.match(s)
            if mm:
                unit, y, z = int(mm.group(1)), int(mm.group(2)), int(mm.group(3))
                key3 = (unit, y, z)
                title_parts = [mm.group(4)] if mm.group(4) else []
                j = i + 1
                _joined = 0
                while j < len(lines) and _joined < 3:
                    ns = lines[j][1]
                    if SUB3_RE.match(ns) or TOPIC_RE.match(ns) or UNIT_RE.match(ns):
                        break
                    if ns.startswith(BULLET_START) and title_parts:
                        break
                    if ns in ('Competency Level', 'Competency', 'Subject content', 'Learning outcomes', 'Content'):
                        break
                    if re.match(r'^\d{1,3}$', ns):
                        break
                    title_parts.append(ns)
                    _joined += 1
                    j += 1
                title = tidy(clean_join(title_parts))
                words = re.findall(r'[A-Za-z]{3,}', title)
                if key3 not in seen3 and len(words) >= 2:
                    seen3.add(key3)
                    lst = topics.setdefault(unit, [])
                    lst.append({'num': len(lst) + 1, 'title': f'{y}.{z} ' + title})
                i = j
                continue
            i += 1
        return {'pages': len(doc), 'unit_titles': unit_titles, 'topics': topics}
    # topics from detailed section
    topics = {}  # unit -> list of {num, title}
    i = start
    while i < len(lines):
        s = lines[i][1]
        m = TOPIC_RE.match(s)
        if m and int(m.group(2)) != 0:
            unit, num = int(m.group(1)), int(m.group(2))
            title_parts = [m.group(3)] if m.group(3) else []
            j = i + 1
            _joined = 0
            while j < len(lines) and _joined < 3:
                ns = lines[j][1]
                if TOPIC_RE.match(ns) or UNIT_RE.match(ns):
                    break
                if ns.startswith(BULLET_START) and title_parts:
                    break
                if ns in ('Competency Level', 'Competency', 'Subject content', 'Learning outcomes'):
                    break
                if re.match(r'^\d{1,3}$', ns):  # page numbers / counts
                    break
                title_parts.append(ns)
                _joined += 1
                j += 1
            title = tidy(clean_join(title_parts))
            if re.search(r'syllabus\s*-{3,}', title, re.I) or '----' in title or re.match(r'^(grade\s*)?1[0-9](\s*[-–]\s*1[0-9])?\s*syllabus', title, re.I):
                i = j
                continue
            words = re.findall(r'[A-Za-z]{3,}', title)
            lst = topics.setdefault(unit, [])
            if not any(t['num'] == num for t in lst) and len(words) >= 2:
                lst.append({'num': num, 'title': title})
            i = j
            continue
        i += 1
    for u in topics:
        topics[u].sort(key=lambda t: t['num'])
    return {'pages': len(doc), 'unit_titles': unit_titles, 'topics': topics}


def validate(ext):
    ext['topics'] = {u: v for u, v in ext['topics'].items() if v}
    units = sorted(ext['topics'].keys())
    issues = []
    if ext.get('noSection'):
        return ['no-detailed-section']
    if not units:
        return ['no-topics-found']
    if sum(len(v) for v in ext['topics'].values()) < 5:
        issues.append('too-few-topics')
    all_titles = [x['title'] for v in ext['topics'].values() for x in v]
    if all_titles:
        long_share = sum(1 for x in all_titles if len(x) > 220) / len(all_titles)
        if long_share > 0.3 or max(len(x) for x in all_titles) > 600:
            issues.append(f'blob-topics:longShare={long_share:.2f}:maxLen={max(len(x) for x in all_titles)}')
    if units != list(range(units[0], units[-1] + 1)):
        issues.append(f'unit-gaps:{units}')
    for u in units:
        nums = [t['num'] for t in ext['topics'][u]]
        if nums != list(range(1, max(nums) + 1)):
            issues.append(f'unit-{u}-nonsequential:{nums[:14]}')
        if u not in ext['unit_titles']:
            issues.append(f'unit-{u}-title-missing')
    return issues


def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def main():
    # hosted docs from syllabus-docs-generated.js (loaded via node UMD)
    import subprocess
    node_code = "const G=require('./js/syllabus-docs-generated.js'); console.log(JSON.stringify(G.documents));"
    out = subprocess.run(['node', '-e', node_code], cwd=ROOT, capture_output=True, timeout=60)
    stdout = out.stdout.decode('utf-8', 'ignore') if out.stdout else ''
    docs = json.loads(stdout) if out.returncode == 0 and stdout.strip() else []
    jobs = []
    for d in docs:
        if d.get('file'):
            jobs.append({'subject': d['subject'], 'levelKey': d.get('levelKey'), 'language': d.get('language'),
                         'file': d['file'], 'sourceUrl': d.get('sourceUrl'), 'version': d.get('version')})
    # downloaded docs cache: files named <subject-slug>__<level>__<lang>.pdf with sidecar json
    cat_js = open(os.path.join(ROOT, 'js/curriculum-data.js'), encoding='utf-8').read()
    if os.path.isdir(CACHE_DOCS):
        for fn in sorted(os.listdir(CACHE_DOCS)):
            if fn.endswith('.pdf'):
                meta_p = os.path.join(CACHE_DOCS, fn[:-4] + '.json')
                if not os.path.exists(meta_p):
                    continue  # only sidecar-verified downloads enter extraction
                meta = json.load(open(meta_p, encoding='utf-8'))
                jobs.append({'subject': meta.get('subject', fn), 'levelKey': meta.get('levelKey'),
                             'language': meta.get('language', 'English'), 'file': 'scripts/.cache-docs/' + fn,
                             'sourceUrl': meta.get('sourceUrl'), 'version': meta.get('version')})
    # catalogue id lookup by level+name
    catalogue = {}
    for mm in re.finditer(r"\{\s*id:\s*'([a-z0-9-]+)',\s*name:\s*'((?:[^'\\]|\\.)*)'", cat_js):
        catalogue.setdefault(mm.group(1), mm.group(2))
    by_name_level = {}
    # level from following .map level assignment is hard in regex; use known id suffixes + catalogue file order instead via node dump if present
    status = []
    imported = {}
    for job in jobs:
        pdf_path = os.path.join(ROOT, job['file'])
        if not os.path.exists(pdf_path):
            status.append({**job, 'status': 'file-missing'})
            continue
        try:
            ext = extract(pdf_path)
            _iss = validate(ext)
            if _iss:
                def _score(L):
                    _share = 1.0
                    for _x in L:
                        if _x.startswith('blob-topics'):
                            try: _share = float(_x.split('longShare=')[1].split(':')[0])
                            except Exception: pass
                    return (_share, len(L))
                for _lim in (0.52, 0.42, 0.34):
                    ext2 = extract(pdf_path, col_limit=_lim)
                    _iss2 = validate(ext2)
                    # validate() may prune topics dict in ext2 — acceptable
                    if _score(_iss2) < _score(_iss):
                        ext, _iss = ext2, _iss2
        except Exception as e:
            status.append({**job, 'status': 'extract-error', 'error': f'{type(e).__name__}: {e}'})
            continue
        issues = validate(ext)
        n_topics = sum(len(v) for v in ext['topics'].values())
        units = []
        for u in sorted(ext['topics'].keys()):
            units.append({
                'id': f'u{u}',
                'title': f"Unit {u}: {re.sub(r'[\-\.\s]{4,}$', '', ext['unit_titles'].get(u, '')).strip()}".strip(': '),
                'topics': [{'id': f'u{u}-t{t["num"]}', 'title': t['title'], 'subtopics': []} for t in ext['topics'][u]],
            })
        rec = {**job, 'status': 'validated' if not issues else 'issues', 'issues': issues,
               'pages': ext['pages'], 'units': len(units), 'topics': n_topics}
        status.append(rec)
        rec['_existing'] = False
        # subject key resolution deferred to merge step in JS (by name+level there); key here by slug guess
        rec['_units'] = units
    # resolve subject keys using node catalogue dump written by caller if present, else slug of subject name
    keymap_path = os.path.join(ROOT, 'scripts', '.cache-docs', 'keymap.json')
    keymap = json.load(open(keymap_path, encoding='utf-8')) if os.path.exists(keymap_path) else {}
    # keys already present in reference/generated structures (never overwritten)
    present = set()
    for fn in ('js/official-syllabus-data.js', 'js/official-syllabus-generated.js'):
        src = open(os.path.join(ROOT, fn), encoding='utf-8').read()
        present |= set(re.findall(r'"([a-z0-9][a-z0-9-]*)"\s*:\s*\{', src))
        present |= set(re.findall(r"\b([a-z0-9][a-z0-9-]*)\s*:\s*\{\s*name:", src))
    for rec in status:
        if rec.get('_units'):
            key = keymap.get(f"{rec.get('levelKey')}|{rec.get('subject')}")
            if not key:
                # guess: slugified subject name (merge step verifies against catalogue)
                key = slugify(rec.get('subject', ''))
            rec['subjectKeyGuess'] = key
            if rec['status'] != 'validated':
                rec.pop('_units', None)
                continue
            if key in present:
                rec['status'] = 'already-present'
                rec.pop('_units', None)
                continue
            def _ntopics(u): return sum(len(x.get('topics', [])) for x in u)
            if key not in imported:
                imported[key] = {'name': rec.get('subject'), 'docId': rec.get('file'), 'sourceUrl': rec.get('sourceUrl'),
                                 'version': rec.get('version'), 'units': rec['_units'],
                                 'extractionStatus': rec['status'], 'extractionIssues': rec.get('issues', [])}
            else:
                # second doc for same subject (other grade): keep the richer
                # (more topics) structure only — merging two grade structures
                # by unit id produced mixed/duplicated units (observed defect).
                existing = imported[key]
                if _ntopics(rec['_units']) > _ntopics(existing['units']):
                    existing['units'] = rec['_units']
                    existing['docId'] = rec.get('file')
                    existing['sourceUrl'] = rec.get('sourceUrl')
                    existing['version'] = rec.get('version')
                existing.setdefault('extraDocs', []).append(rec.get('file'))
            imported[key]['units'].sort(key=lambda u: int(u['id'][1:]) if u['id'][1:].isdigit() else 99)
        rec.pop('_units', None)
    os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
    with open(os.path.join(ROOT, 'data', 'syllabus-extraction-status.json'), 'w', encoding='utf-8') as f:
        json.dump(status, f, ensure_ascii=False, indent=1)
    out_js = os.path.join(ROOT, 'js', 'official-syllabus-imported.js')
    with open(out_js, 'w', encoding='utf-8') as f:
        f.write('/* Auto-extracted from verified NIE syllabus PDFs by scripts/extract-syllabus.py.\n')
        f.write('   Merge-if-absent: never overwrites reference structures. See\n')
        f.write('   data/syllabus-extraction-status.json for per-document validation. */\n')
        f.write('(function (root) {\n  var extra = ' + json.dumps(imported, ensure_ascii=False) + ';\n')
        f.write("  if (root.SB_OfficialSyllabus && root.SB_OfficialSyllabus.subjects) {\n")
        f.write("    Object.keys(extra).forEach(function (k) { if (!root.SB_OfficialSyllabus.subjects[k]) root.SB_OfficialSyllabus.subjects[k] = extra[k]; });\n")
        f.write('  } else { root.SB_OfficialSyllabus = { subjects: extra }; }\n')
        f.write("})(typeof self !== 'undefined' ? self : this);\n")
    validated = sum(1 for s in status if s['status'] == 'validated')
    print(f"jobs={len(jobs)} validated={validated} importedSubjects={len(imported)}")
    for s in status:
        print(s.get('status'), '|', s.get('subject'), '| units', s.get('units'), 'topics', s.get('topics'), '|', ','.join(s.get('issues') or [])[:120])


if __name__ == '__main__':
    main()
