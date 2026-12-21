import fitz, os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'probe4-out.txt'), 'w', encoding='utf-8')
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

log('### HOME-ECO lines 145-195')
hl = lines_of('home-economics-al.pdf')
for i in range(145, 196):
    if i < len(hl): log(f'L{i} p{hl[i][0]}: {hl[i][1][:150]}')

log('')
log('### BUSINESS-STATS lines matching 6.0 / Demonstrates the preparedness')
bl = lines_of('business-statistics.pdf')
for i, (p, t) in enumerate(bl):
    if re.match(r'^6\.0\b', t) or 'preparedness to face' in t:
        log(f'p{p} L{i}: {t[:150]} || NEXT: {" | ".join(x[1][:80] for x in bl[i+1:i+4])[:240]}')

log('')
log('### DANCING competency summary search')
dl = lines_of('dancing-indigenous.pdf')
for i, (p, t) in enumerate(dl):
    if 'Exhibits practical skills following the principles' in t or re.match(r'^0\.0\b', t):
        log(f'p{p} L{i}: {t[:160]}')

log('')
log('### CIVIC unit competency lines ^9.X.$ in detailed section')
cl = lines_of('civic-education.pdf')
for i, (p, t) in enumerate(cl):
    if re.match(r'^9\.[1-6]\.$', t) and p >= 10:
        nxt = ' '.join(x[1] for x in cl[i+1:i+4])
        log(f'p{p} L{i}: {t} -> {nxt[:180]}')

log('')
log('### GEOGRAPHY "Acts with an understanding" occurrences')
gl = lines_of('geography-al.pdf')
for i, (p, t) in enumerate(gl):
    if 'Acts with an understanding' in t:
        log(f'p{p} L{i}: {t[:120]} || NEXT: {" | ".join(x[1][:90] for x in gl[i+1:i+4])[:260]}')
OUT.close()
print('done')
