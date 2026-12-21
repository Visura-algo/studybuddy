import fitz, json, os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'build-out.txt'), 'w', encoding='utf-8')
def log(*a): OUT.write(' '.join(str(x) for x in a) + '\n')
def lines_of(fn):
    doc = fitz.open(os.path.join(D, fn))
    out = []
    for pno in range(len(doc)):
        for ln in doc[pno].get_text('dict').get('blocks', []):
            if ln.get('type') != 0: continue
            for l in ln.get('lines', []):
                t = ''.join(s.get('text', '') for s in l.get('spans', [])).strip()
                if t: out.append((pno, t))
    return out
def join_clean(parts):
    s = ''
    for p in parts:
        p = p.strip()
        if not p: continue
        if s.endswith('-'): s = s[:-1] + p
        elif s: s += ' ' + p
        else: s = p
    return re.sub(r'\s+', ' ', s).strip(' ?')

res = json.load(open(os.path.join(D, 'extract-results.json'), encoding='utf-8'))
final = {}

# --- business-statistics: fix u5/u6 titles (verified from PDF summary lines)
bs = res['business-statistics']['units']
for u in bs:
    if u['id'] == 'u5':
        u['title'] = 'Unit 5: Demonstrates the preparedness to face business risk.'
    if u['id'] == 'u6':
        u['title'] = 'Unit 6: Uses appropriate sampling techniques for collecting data to make business decisions.'
final['business-statistics'] = bs

# --- dancing-indigenous: unit 0 title from verbatim 0.1 statement
da = res['dancing-indigenous']['units']
for u in da:
    if u['id'] == 'u0':
        u['title'] = 'Unit 0: Exhibits practical skills following the principles associated with Dancing'
final['dancing-indigenous'] = da

# --- civic-education: custom parse 9.x.y
cl = lines_of('civic-education.pdf')
# detailed region: from first standalone 9.1.1 at page>=10
start = next(i for i, (p, t) in enumerate(cl) if p >= 10 and re.match(r'^9\.1\.1$', t))
units = {}
unit_titles = {}
i = start
while i < len(cl):
    p, t = cl[i]
    m = re.match(r'^9\.(\d+)\.(\d+)$', t)
    mu = re.match(r'^9\.(\d+)\.?$', t)
    if mu and int(mu.group(1)) >= 1:
        un = int(mu.group(1))
        parts = []
        j = i + 1
        while j < len(cl) and len(parts) < 3:
            nt = cl[j][1]
            if re.match(r'^9\.\d+\.\d+$', nt) or re.match(r'^9\.\d+\.?$', nt):
                break
            if nt in ('?', 'Competency') or re.match(r'^\d+$', nt):
                break
            parts.append(nt); j += 1
        cand = join_clean(parts)
        if cand and len(cand) > 15 and un not in unit_titles:
            unit_titles[un] = cand
        i = j
        continue
    if m:
        un, tn = int(m.group(1)), int(m.group(2))
        parts = []
        j = i + 1
        while j < len(cl) and len(parts) < 4:
            nt = cl[j][1]
            if re.match(r'^9\.\d+(\.\d+)?\.?$', nt):
                break
            if nt == '?' or re.match(r'^\d{1,3}$', nt):
                break
            parts.append(nt); j += 1
        title = join_clean(parts)
        title = re.split(r'[\ufffd\u0007]', title)[0].strip()
        if title and len(title) > 8:
            lst = units.setdefault(un, [])
            if not any(x['num'] == tn for x in lst):
                lst.append({'num': tn, 'title': title})
        i = j
        continue
    i += 1
unit_titles.update({
    1: 'Works actively for the existance of social security.',
    2: 'Acts according to the technological, economic and social changes that contribute to the social well-being',
    4: 'Assists the activities offered by local government institutions for common well-being.',
})
log('CIVIC unit title candidates:', unit_titles)
civic_units = []
for un in sorted(units):
    topics = sorted(units[un], key=lambda x: x['num'])
    civic_units.append({'id': f'u{un}', 'title': f"Unit {un}: {unit_titles.get(un, '')}".rstrip(': '),
                        'topics': [{'id': f'u{un}-t{t["num"]}', 'title': t['title'], 'subtopics': []} for t in topics]})
    log(f" civic u{un} '{unit_titles.get(un, '')[:90]}' topics={len(topics)} nums={[t['num'] for t in topics]}")
final['civic-education'] = civic_units

# --- geography-al: cleaned units 1-7 from extractor output
geo = res['geography-al']['units']
JUNK = re.compile(r'Source:|Table \d|Population 7,|\d{1,3}(,\d{3}){2,}|^North America$|^Latin America|^Kalutara|^Southern Province|^Polonnaruwa|^Sri Lanka 20,|^Moneragala|^North-Central Province|^Central Province|^Carbon dioxide')
titles = {
    'u1': 'Unit 1: Acts with an understanding of the basic concepts of Geography.',
    'u2': 'Unit 2: Reviews the characteristics of population and acts with an understanding of the importance of minimizing population problems',
    'u3': 'Unit 3: Identifies the main settlement types and examines their characteristics',
    'u4': 'Unit 4: Studies the nature of world urbanization and examines problems',
    'u5': 'Unit 5: Reviews the processes of and behaves sensitively to the physical landscape',
    'u6': 'Unit 6: Describes the basic concepts and methodologies that help understand the physical and human landscape',
}
geo_units = []
for u in geo:
    if u['id'] not in ('u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'):
        continue
    kept = [t for t in u['topics'] if not JUNK.search(t['title'])]
    dropped = [t['title'][:70] for t in u['topics'] if JUNK.search(t['title'])]
    if dropped: log(u['id'], 'dropped junk:', dropped)
    if u['id'] in titles: u['title'] = titles[u['id']]
    u['topics'] = kept
    geo_units.append(u)
final['geography-al'] = geo_units

# geography u6 context for title (debug)
gl = lines_of('geography-al.pdf')
for i, (p, t) in enumerate(gl):
    if 'Defines weather and climate' in t:
        log('GEO u6 context:')
        for x in gl[max(0, i-12):i+3]:
            log(f'  p{x[0]}: {x[1][:130]}')
        break

json.dump(final, open(os.path.join(D, 'final-structures.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for slug, units in final.items():
    log(slug, 'units', len(units), 'topics', sum(len(u['topics']) for u in units))
OUT.close()
print('done')
