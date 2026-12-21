import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = os.path.dirname(os.path.abspath(__file__))
final = json.load(open(os.path.join(D, 'final-structures.json'), encoding='utf-8'))

p = os.path.join(ROOT, 'js', 'official-syllabus-imported.js')
s = open(p, encoding='utf-8').read()
a = s.index('var extra = ') + len('var extra = ')
b = s.index(';\n  if (root')
extra = json.loads(s[a:b])

meta = {
    'business-statistics': {
        'name': 'Business Statistics', 'docId': '/pdffiles/tg/eALSyl Sta.pdf',
        'sourceUrl': 'https://nie.lk/pdffiles/tg/eALSyl Sta.pdf', 'version': 'Implemented from 2017',
        'extractionStatus': 'validated', 'extractionIssues': []},
    'dancing-indigenous': {
        'name': 'Dancing (Indigenous)', 'docId': '/pdffiles/tg/eALsyl dance.pdf',
        'sourceUrl': 'https://nie.lk/pdffiles/tg/eALsyl dance.pdf', 'version': 'Implemented from 2017',
        'extractionStatus': 'issues',
        'extractionIssues': ['unit-0-title-missing (supplied verbatim from source statement 0.1)']},
    'civic-education': {
        'name': 'Civic Education', 'docId': '/pdffiles/tg/eGr09Syl Civic.pdf',
        'sourceUrl': 'https://nie.lk/pdffiles/tg/eGr09Syl Civic.pdf', 'version': 'To be implemented from 2018 (Grade 9)',
        'extractionStatus': 'issues',
        'extractionIssues': ['custom 9.x.y parse (standard extractor needs 2-level numbering); unit titles from detailed-section competency statements']},
    'geography-al': {
        'name': 'Geography', 'docId': '/pdffiles/tg/eGr12TG Geography.pdf',
        'sourceUrl': 'https://nie.lk/pdffiles/tg/eGr12TG Geography.pdf', 'version': "Teachers' Guide Grade 12 (2017), syllabus section",
        'extractionStatus': 'issues',
        'extractionIssues': ['data-table artifacts filtered (Teacher Guide interleaves statistical tables); Grade 12 Units 1-7 only, Grade 13 competencies pending']},
}
for slug, m in meta.items():
    assert slug not in extra, slug
    entry = dict(m)
    entry['units'] = final[slug]
    # keep field order like existing entries: name, docId, sourceUrl, version, units, extractionStatus, extractionIssues
    ordered = {k: entry[k] for k in ('name', 'docId', 'sourceUrl', 'version', 'units', 'extractionStatus', 'extractionIssues')}
    extra[slug] = ordered

head = s[:a]
tail = s[b:]
open(p, 'w', encoding='utf-8').write(head + json.dumps(extra, ensure_ascii=False) + tail)
print('imported subjects now:', sorted(extra.keys()))

# --- extraction register updates
rp = os.path.join(ROOT, 'data', 'syllabus-extraction-status.json')
reg = json.load(open(rp, encoding='utf-8'))
def find(subject, level, urlpart):
    for r in reg:
        if r.get('subject') == subject and r.get('levelKey') == level and urlpart in (r.get('sourceUrl') or ''):
            return r
    return None
bs = find('Business Statistics', 'AL', 'Sta.pdf')
if not bs:
    reg.append({'subject': 'Business Statistics', 'levelKey': 'AL', 'language': 'English',
                'file': 'scripts/.cache-docs/business-statistics__AL__English.pdf',
                'sourceUrl': 'https://nie.lk/pdffiles/tg/eALSyl Sta.pdf', 'version': 'Implemented from 2017',
                'status': 'validated', 'issues': [], 'pages': 79, 'units': 11, 'topics': 80,
                'appStructure': 'js/official-syllabus-imported.js (business-statistics)'})
da = find('Dancing (Indigenous)', 'AL', 'dance.pdf')
if da:
    da['appStructure'] = 'js/official-syllabus-imported.js (dancing-indigenous)'
    da['status'] = 'issues'
    da['issues'] = ['unit-0-title-missing (supplied verbatim from source statement 0.1)']
geo = find('Geography', 'AL', 'eGr12TG')
if geo:
    geo['status'] = 'issues'
    geo['issues'] = ['data-table artifacts filtered; Grade 12 Units 1-7 imported (26 topics), Grade 13 pending']
    geo['units'] = 7; geo['topics'] = 26
    geo['appStructure'] = 'js/official-syllabus-imported.js (geography-al)'
civ = find('Civic Education', 'OL', 'Civic')
if not civ:
    reg.append({'subject': 'Civic Education', 'levelKey': 'OL', 'language': 'English',
                'file': 'scripts/.cache-docs/civic-education__OL__English.pdf',
                'sourceUrl': 'https://nie.lk/pdffiles/tg/eGr09Syl Civic.pdf', 'version': 'To be implemented from 2018 (Grade 9)',
                'status': 'issues',
                'issues': ['custom 9.x.y parse; unit titles from detailed-section competency statements'],
                'pages': 35, 'units': 6, 'topics': 35,
                'appStructure': 'js/official-syllabus-imported.js (civic-education)'})
json.dump(reg, open(rp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('register rows:', len(reg))
