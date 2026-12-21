import fitz, os, re, sys
OUT = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'probe-out.txt'), 'w', encoding='utf-8')
def print(*a):
    OUT.write(' '.join(str(x) for x in a) + '\n')
D = os.path.dirname(os.path.abspath(__file__))
TOPIC_RE = re.compile(r'^(\d+)\.(\d{1,2})\s*(.*)$')
for fn in sorted(os.listdir(D)):
    if not fn.endswith('.pdf'):
        continue
    path = os.path.join(D, fn)
    try:
        doc = fitz.open(path)
    except Exception as e:
        print(fn, 'OPEN-ERR', e); continue
    all_lines = []
    for pno in range(min(len(doc), 60)):
        for ln in doc[pno].get_text('dict').get('blocks', []):
            if ln.get('type') != 0: continue
            for l in ln.get('lines', []):
                t = ''.join(s.get('text', '') for s in l.get('spans', [])).strip()
                if t: all_lines.append(t)
    sample = ' '.join(all_lines[:40])
    nonascii = sum(1 for c in sample if ord(c) > 127)
    topics = [l for l in all_lines if TOPIC_RE.match(l)]
    en_topics = [l for l in topics if len(re.findall(r'[A-Za-z]{3,}', TOPIC_RE.match(l).group(3) or '')) >= 2]
    print('=' * 70)
    print(fn, '| pages:', len(doc), '| lines(60p):', len(all_lines), '| topic-like:', len(topics), '| en-topic-like:', len(en_topics), '| nonascii in first40:', nonascii)
    print('SAMPLE:', sample[:420].replace('\n', ' '))
    for t in topics[:4]:
        print('  T:', t[:130])
