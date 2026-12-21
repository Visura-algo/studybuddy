import fitz, os, re
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'probe6-out.txt'), 'w', encoding='utf-8')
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

log('### CIVIC context before first topic of each unit')
cl = lines_of('civic-education.pdf')
for pat in [r'^9\.1\.1\b', r'^9\.4\.1\b', r'^9\.5\.1\b', r'^9\.6\.1\b']:
    for i, (p, t) in enumerate(cl):
        if re.match(pat, t):
            log(f'--- before {pat} at p{p} L{i}')
            for x in cl[max(0, i-14):i+2]:
                log(f'  p{x[0]}: {x[1][:140]}')
            break

log('')
log('### GEOGRAPHY unit title completions')
gl = lines_of('geography-al.pdf')
frags = ['Reviews the characteristics of population', 'Identifies the main settlement types', 'Studies the nature of world urbanization', 'Reviews the processes of', 'Exhibits practical']
for f in frags:
    for i, (p, t) in enumerate(gl):
        if f in t:
            log(f'{f[:30]}... p{p} L{i}: {" | ".join(x[1][:90] for x in gl[i:i+4])[:300]}')
            break
# geography unit 6 and 8 titles: search climate competency statements in summary pages 15-28
log('--- geography summary candidates (lines 440-1500, sentence-like, p15-28)')
for i in range(440, 1500):
    p, t = gl[i]
    if 12 < p < 30 and len(t) > 45 and t[0].isupper() and re.search(r'(geograph|climate|population|settlement|urban|environment|weather|landscape)', t, re.I) and not re.match(r'^\d', t):
        log(f'p{p} L{i}: {t[:160]}')
OUT.close()
print('done')
