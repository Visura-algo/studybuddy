import importlib.util, json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
spec = importlib.util.spec_from_file_location('exs', os.path.join(ROOT, 'scripts', 'extract-syllabus.py'))
exs = importlib.util.module_from_spec(spec); spec.loader.exec_module(exs)
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'geo13-out.txt'), 'w', encoding='utf-8')
def log(*a): OUT.write(' '.join(str(x) for x in a) + '\n')
def score(L):
    share = 1.0
    for x in L:
        if x.startswith('blob-topics'):
            try: share = float(x.split('longShare=')[1].split(':')[0])
            except Exception: pass
    return (share, len(L))
p = os.path.join(D, 'geography-al-g13.pdf')
best = None
for lim in (None, 0.52, 0.42, 0.34):
    ext = exs.extract(p, col_limit=lim) if lim else exs.extract(p)
    iss = exs.validate(ext)
    log('col_limit=', lim, 'issues=', [x[:80] for x in iss][:12])
    if best is None or score(iss) < score(best[1]):
        best = (ext, iss, lim)
ext, iss, lim = best
units = []
for u in sorted(ext['topics'].keys()):
    units.append({'id': f'u{u}', 'title': f"Unit {u}: {ext['unit_titles'].get(u, '')}".strip(': '),
                  'topics': [{'id': f'u{u}-t{t["num"]}', 'title': t['title'], 'subtopics': []} for t in ext['topics'][u]]})
json.dump({'colLimit': lim, 'issues': iss, 'pages': ext['pages'], 'units': units},
          open(os.path.join(D, 'geo13-results.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for u in units:
    log(u['id'], '|', u['title'][:110], '| topics', len(u['topics']))
    for t in u['topics']:
        log('   -', t['title'][:140])
OUT.close()
print('done')
