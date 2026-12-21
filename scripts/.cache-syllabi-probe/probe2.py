import fitz, os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'probe2-out.txt'), 'w', encoding='utf-8')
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

log('### HOME ECONOMICS unit headings (X.0 lines)')
hl = lines_of('home-economics-al.pdf')
for i, (p, t) in enumerate(hl):
    if re.match(r'^\d{1,2}\.0\s', t) or re.match(r'^\d{1,2}\.0$', t):
        nxt = ' '.join(x[1] for x in hl[i+1:i+4])
        log(f'p{p} L{i}: {t[:80]} || NEXT: {nxt[:160]}')

log('')
log('### DANCING unit 0 context')
dl = lines_of('dancing-indigenous.pdf')
for i, (p, t) in enumerate(dl):
    if re.match(r'^0\.\d', t) or re.match(r'^Unit\s*0\b', t, re.I):
        log(f'p{p} L{i}: {t[:160]}')
        if i > 400: break

log('')
log('### CIVIC lines around 9.1 / detailed section')
cl = lines_of('civic-education.pdf')
shown = 0
for i, (p, t) in enumerate(cl):
    if re.match(r'^9\.\d', t) and shown < 40:
        ctx = ' | '.join(x[1][:60] for x in cl[i:i+4])
        log(f'p{p} L{i}: {ctx[:300]}')
        shown += 1
log('total civic lines', len(cl))
OUT.close()
print('done')
