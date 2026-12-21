import importlib.util, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
spec = importlib.util.spec_from_file_location('exs', os.path.join(ROOT, 'scripts', 'extract-syllabus.py'))
exs = importlib.util.module_from_spec(spec); spec.loader.exec_module(exs)
D = os.path.dirname(os.path.abspath(__file__))
OUT = open(os.path.join(D, 'extract-out.txt'), 'w', encoding='utf-8')
def log(*a): OUT.write(' '.join(str(x) for x in a) + '\n')
def score(L):
    share = 1.0
    for x in L:
        if x.startswith('blob-topics'):
            try: share = float(x.split('longShare=')[1].split(':')[0])
            except Exception: pass
    return (share, len(L))
targets = {
    'business-statistics.pdf': 'business-statistics',
    'geography-al.pdf': 'geography-al',
    'dancing-indigenous.pdf': 'dancing-indigenous',
    'civic-education.pdf': 'civic-education',
    'home-economics-al.pdf': 'home-economics-al',
}
results = {}
for fn, slug in targets.items():
    p = os.path.join(D, fn)
    best = None
    for lim in (None, 0.52, 0.42, 0.34):
        ext = exs.extract(p, col_limit=lim) if lim else exs.extract(p)
        iss = exs.validate(ext)
        log('=' * 60)
        log(slug, 'col_limit=', lim, 'issues=', iss)
        if best is None or score(iss) < score(best[1]):
            best = (ext, iss, lim)
    ext, iss, lim = best
    units = []
    for u in sorted(ext['topics'].keys()):
        units.append({'id': f'u{u}', 'title': f"Unit {u}: {ext['unit_titles'].get(u, '')}".strip(': '),
                      'topics': [{'id': f'u{u}-t{t["num"]}', 'title': t['title'], 'subtopics': []} for t in ext['topics'][u]]})
    results[slug] = {'colLimit': lim, 'issues': iss, 'pages': ext['pages'], 'units': units}
    log('BEST', slug, 'limit', lim, 'units', len(units), 'topics', sum(len(u['topics']) for u in units))
    for u in units[:3]:
        log(' ', u['title'])
        for t in u['topics'][:5]:
            log('   -', t['title'][:140])
json.dump(results, open(os.path.join(D, 'extract-results.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
log('DONE')
OUT.close()
