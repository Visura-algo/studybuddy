import fitz, os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'probe5-out.txt'), 'w', encoding='utf-8')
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

log('### HOME-ECO L108-146')
hl = lines_of('home-economics-al.pdf')
for i in range(108, 147):
    log(f'L{i} p{hl[i][0]}: {hl[i][1][:150]}')

log('')
log('### DANCING L25-130 (contents/summary)')
dl = lines_of('dancing-indigenous.pdf')
for i in range(25, 130):
    log(f'L{i} p{dl[i][0]}: {dl[i][1][:150]}')

log('')
log('### CIVIC L190-262 (summary)')
cl = lines_of('civic-education.pdf')
for i in range(190, 263):
    log(f'L{i} p{cl[i][0]}: {cl[i][1][:150]}')

log('')
log('### GEOGRAPHY Competency Level contexts (first 14)')
gl = lines_of('geography-al.pdf')
hits = 0
for i, (p, t) in enumerate(gl):
    if t.strip() == 'Competency Level' or t.strip() == 'Competency Level :':
        prev = ' | '.join(x[1][:80] for x in gl[max(0,i-3):i])
        log(f'p{p} L{i}: PREV[{prev[:240]}]')
        hits += 1
        if hits >= 14: break
OUT.close()
print('done')
