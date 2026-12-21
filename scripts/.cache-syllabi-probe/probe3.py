import fitz, os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'probe3-out.txt'), 'w', encoding='utf-8')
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

log('### HOME-ECO summary-table candidate lines (number + sentence)')
hl = lines_of('home-economics-al.pdf')
for i, (p, t) in enumerate(hl):
    m = re.match(r'^(\d{1,2})[\.\)]\s+([A-Z].{25,120})$', t)
    if m and p < 14:
        log(f'p{p} L{i}: {t[:150]}')
log('')
log('### HOME-ECO lines containing "Competencies" headings pages')
for i, (p, t) in enumerate(hl):
    if 'Competencies, Competency' in t or 'Competency Levels' in t:
        log(f'p{p} L{i}: {t[:150]}')

log('')
log('### DANCING around unit 0 (lines 920-960)')
dl = lines_of('dancing-indigenous.pdf')
for p, t in dl[920:965]:
    log(f'p{p}: {t[:150]}')

log('')
log('### CIVIC unit summary (pages 7-9, lines with 9.X alone or competency)')
cl = lines_of('civic-education.pdf')
for i, (p, t) in enumerate(cl):
    if p in (7, 8, 9) and re.match(r'^9\.[1-6]\.?$', t):
        nxt = ' | '.join(x[1][:90] for x in cl[i+1:i+5])
        log(f'p{p} L{i}: {t} || {nxt[:260]}')

log('')
log('### GEOGRAPHY detailed-section markers')
gl = lines_of('geography-al.pdf')
for i, (p, t) in enumerate(gl):
    if re.search(r'Competenc(y|ies), Competency|Proposed competencies|Content, learning outcomes', t):
        log(f'p{p} L{i}: {t[:150]}')
log('total geography lines', len(gl))
OUT.close()
print('done')
