import fitz, os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'probe7-out.txt'), 'w', encoding='utf-8')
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
cl = lines_of('civic-education.pdf')
log('lines 259-300 (unit 1 start):')
for i in range(259, 301):
    log(f'L{i} p{cl[i][0]}: {cl[i][1][:150]}')
log('')
log('context around 9.2. unit line:')
for i, (p, t) in enumerate(cl):
    if t.strip() == '9.2.' and p >= 10:
        for x in cl[i-3:i+8]:
            log(f'  p{x[0]}: {x[1][:150]}')
        break
log('')
log('context around 9.4 unit line:')
for i, (p, t) in enumerate(cl):
    if t.strip() == '9.4' and p >= 10:
        for x in cl[i-3:i+8]:
            log(f'  p{x[0]}: {x[1][:150]}')
        break
OUT.close()
print('done')
