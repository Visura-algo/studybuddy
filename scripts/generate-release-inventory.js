/* Release inventory generator — extracts the COMPLETE subject/topic inventory
   from the actual production data files (no hand-written lists):
     js/curriculum-data.js        (catalogue registry: 46 subjects)
     js/official-syllabus-*.js    (NIE syllabus structures, browser merge order)
     js/textbook-curriculum.js    (NIE/edupub textbook TOC layer)
     data/syllabus-extraction-status.json (syllabus extraction register)
   Outputs:
     reports/curriculum/ARROWSTUDY_COMPLETE_SUBJECT_AND_TOPIC_INVENTORY.md
     reports/curriculum/ARROWSTUDY_OFFICIAL_SYLLABUS_GAP_ANALYSIS.md
   Re-run: node scripts/generate-release-inventory.js            */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = global;
require(path.join(ROOT, 'js/textbook-curriculum.js'));
const TB = window.SB_TextbookCurriculum;
const CAT = require(path.join(ROOT, 'js/curriculum-data.js'));

// Browser merge order (app.html): manual -> PDF (overwrite) ->
// generated (merge-if-absent) -> imported (merge-if-absent).
const official = {};
function loadSubs(f) {
  delete require.cache[require.resolve(path.join(ROOT, f))];
  const m = require(path.join(ROOT, f));
  return (m && m.SB_OfficialSyllabus && m.SB_OfficialSyllabus.subjects) || (m && m.subjects) || {};
}
Object.assign(official, loadSubs('js/official-syllabus-data.js'));
Object.assign(official, loadSubs('js/official-syllabus-pdf.js'));
for (const f of ['js/official-syllabus-generated.js', 'js/official-syllabus-imported.js']) {
  const subs = loadSubs(f);
  Object.keys(subs).forEach(k => { if (!official[k]) official[k] = subs[k]; });
}
const extStatus = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/syllabus-extraction-status.json'), 'utf8'));

const MOJI = /[÷µ¯¤\u00c3\u00e2]|�/;
const isMoji = t => MOJI.test(String(t || '')) && /[÷µ¯¤]/.test(String(t || ''));

function officialStats(slug) {
  const s = official[slug];
  if (!s) return null;
  let topics = 0, leaves = 0, subs = 0;
  (s.units || []).forEach(u => (u.topics || []).forEach(t => {
    topics++;
    const n = (t.subtopics || []).length;
    subs += n; leaves += n ? n : 1;
  }));
  return { units: (s.units || []).length, topics, subtopics: subs, leaves };
}
function textbookStats(slug) {
  const books = TB.books[slug] || [];
  let chapters = 0, topics = 0, subtopics = 0, extracted = 0, moji = 0;
  books.forEach(b => {
    if (b.status === 'extracted') extracted++;
    chapters += b.counts.chapters || 0; topics += b.counts.topics || 0; subtopics += b.counts.subtopics || 0;
    (b.volumes || []).forEach(v => (v.chapters || []).forEach(c => {
      if (isMoji(c.title)) moji++;
      (c.topics || []).forEach(t => { if (isMoji(t.title)) moji++; (t.subtopics || []).forEach(st => { if (isMoji(st.title)) moji++; }); });
    }));
  });
  return { books: books.length, extracted, pending: books.length - extracted, chapters, topics, subtopics, moji };
}
const extByName = {};
extStatus.forEach(e => { (extByName[e.subject] = extByName[e.subject] || []).push(e); });

const STREAM_ORDER = ['physical', 'biological', 'commerce', 'technology', 'arts'];
const STREAM_LABEL = { physical: 'Physical Science', biological: 'Biological Science', commerce: 'Commerce', technology: 'Technology', arts: 'Arts' };

const inv = ['# ArrowStudy — Complete Subject and Topic Inventory', '',
  'Generated mechanically from production data files by `scripts/generate-release-inventory.js`.',
  'No hand-written topic lists. Re-run the generator after any data change.',
  '',
  '- Catalogue registry: `js/curriculum-data.js` (SB_Curriculum.ALL)',
  '- Official syllabus structures: `js/official-syllabus-data.js` + `js/official-syllabus-generated.js` + `js/official-syllabus-imported.js` (browser merge order)',
  '- Textbook layer: `js/textbook-curriculum.js` (SB_TextbookCurriculum.books, NIE/edupub textbook tables of contents)',
  '- Extraction register: `data/syllabus-extraction-status.json`',
  '',
  'Topic counts below count BOTH layers separately. "Official leaves" = official topics/subtopics trackable in the app. ' +
  '"Textbook trackable" = textbook chapters/topics/subtopics trackable in the app. A subject in multiple streams is ONE unique subject.',
  ''];

const rows = CAT.ALL.map(s => {
  const o = officialStats(s.id), t = textbookStats(s.id);
  return { s, o, t };
});
const totalOffLeaves = rows.reduce((a, r) => a + (r.o ? r.o.leaves : 0), 0);
const totalTbCh = rows.reduce((a, r) => a + r.t.chapters, 0);
const totalTbTp = rows.reduce((a, r) => a + r.t.topics, 0);
const totalTbSt = rows.reduce((a, r) => a + r.t.subtopics, 0);

inv.push('## Summary counts (unique subjects)', '',
  '| Level | Unique subjects | With official-syllabus structure | With ≥1 extracted textbook | With neither |',
  '|---|---|---|---|---|');
['OL', 'AL'].forEach(lv => {
  const rs = rows.filter(r => r.s.level === lv);
  inv.push(`| ${lv === 'OL' ? 'O/L (Grades 9–11)' : 'A/L (Grades 12–13)'} | ${rs.length} | ${rs.filter(r => r.o).length} | ${rs.filter(r => r.t.extracted > 0).length} | ${rs.filter(r => !r.o && r.t.extracted === 0).length} |`);
});
inv.push('', `Totals: ${CAT.ALL.length} unique subjects · official-syllabus leaves ${totalOffLeaves} · textbook chapters ${totalTbCh}, topics ${totalTbTp}, subtopics ${totalTbSt} (catalogue subjects only; textbook layer also holds non-catalogue slugs — see gap analysis).`, '');

function subjectSection(r) {
  const { s, o, t } = r;
  const L = [];
  L.push(`### ${s.name} (\`${s.id}\`)`, '');
  L.push(`- Level: ${s.level === 'OL' ? 'O/L' : 'A/L'} · Grades: ${s.grades.join(', ')} · DoE code: ${s.code || '— (none assigned)'}`);
  if (s.level === 'AL') L.push(`- Streams: ${(s.streams || []).map(x => STREAM_LABEL[x] || x).join(', ')}`);
  else L.push(`- Category: ${s.cat || '—'}`);
  L.push(`- Languages (catalogue):${s.si ? ' Sinhala' : ''}${s.ta ? ' Tamil' : ''} English (registry names si/ta where present)`);
  L.push(`- Source: ${s.source}`);
  L.push(`- Official-syllabus structure: ${o ? `YES — ${o.units} unit(s), ${o.topics} topics, ${o.subtopics} subtopics, ${o.leaves} trackable leaves` : 'NO'}`);
  L.push(`- Textbook layer: ${t.books} book(s), ${t.extracted} extracted, ${t.pending} pending · ${t.chapters} chapters, ${t.topics} topics, ${t.subtopics} subtopics${t.moji ? ` · ⚠ ${t.moji} legacy-font mojibake title(s)` : ''}`);
  const done = [];
  if (o && o.leaves > 0) done.push('official topics completable');
  if (t.chapters + t.topics > 0) done.push('textbook chapters/topics completable');
  L.push(`- Topic completion tracking: ${done.length ? done.join(' + ') : 'NONE in data (subject visible; labelled pending-extraction in app)'}`);
  L.push('');
  if (official[s.id]) {
    L.push('**Official-syllabus topics (complete list):**', '');
    (official[s.id].units || []).forEach((u, i) => {
      L.push(`- Unit ${i + 1}: ${u.title}`);
      (u.topics || []).forEach(tp => {
        L.push(`  - ${tp.title}`);
        (tp.subtopics || []).forEach(st => L.push(`    - ${st.title}`));
      });
    });
    L.push('');
  }
  const books = (TB.books[s.id] || []).filter(b => b.status === 'extracted' && (b.volumes || []).length);
  if (books.length) {
    L.push('**Textbook topics (complete list, extracted books only):**', '');
    books.forEach(b => {
      L.push(`- *${b.title}* — G${b.grade}, ${b.language}, ${b.source} (${b.sourceUrl})`);
      (b.volumes || []).forEach(v => (v.chapters || []).forEach(c => {
        L.push(`  - Ch ${c.no || ''}: ${c.title}${isMoji(c.title) ? ' ⚠legacy-font' : ''}`);
        (c.topics || []).forEach(t => {
          L.push(`    - ${t.title}${isMoji(t.title) ? ' ⚠legacy-font' : ''}`);
          (t.subtopics || []).forEach(st => L.push(`      - ${st.title}`));
        });
      }));
    });
    L.push('');
  }
  return L;
}

inv.push('## 1. O/L subjects (Grades 9–11)', '');
rows.filter(r => r.s.level === 'OL').forEach(r => inv.push(...subjectSection(r)));
STREAM_ORDER.forEach(st => {
  inv.push(`## A/L ${STREAM_LABEL[st]} (stream assignment: ${(rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).includes(st))).length} of 28 unique A/L subjects)`, '');
  rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).includes(st)).forEach(r => inv.push(...subjectSection(r)));
});
inv.push('## Shared / cross-stream subjects', '');
rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).length > 1).forEach(r =>
  inv.push(`- \`${r.s.id}\` ${r.s.name} — streams: ${(r.s.streams || []).join(', ')} (counted ONCE in the 28 unique A/L subjects)`));
inv.push('', '## Subjects without topics (no trackable topics in either layer)', '');
const noTopics = rows.filter(r => !r.o && r.t.chapters + r.t.topics === 0);
if (!noTopics.length) inv.push('- None. Every catalogue subject has at least one trackable topic in at least one layer.');
noTopics.forEach(r => inv.push(`- \`${r.s.id}\` ${r.s.name}`));
inv.push('', '## Topics without source verification', '',
  'Textbook-layer titles flagged ⚠legacy-font are mojibake (legacy Sinhala/Tamil font bytes decoded as Latin-1) — the underlying textbook is official (edupub.gov.lk) but the extracted title text is NOT faithful and must not be presented as verified topic names. Pending books (204) contribute no topics. Subjects whose only layer is textbook TOC are textbook-verified, NOT official-syllabus-verified.',
  '');

fs.mkdirSync(path.join(ROOT, 'reports/curriculum'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/curriculum/ARROWSTUDY_COMPLETE_SUBJECT_AND_TOPIC_INVENTORY.md'), inv.join('\n') + '\n');

/* ---------------- Gap analysis ---------------- */
const G = ['# ArrowStudy — Official Syllabus Gap Analysis', '',
  'Generated by `scripts/generate-release-inventory.js` from production data + `data/syllabus-extraction-status.json`, cross-checked against NIE sources on nie.lk (see Methodology).',
  '',
  '## Methodology and evidence classes (read first)', '',
  '- **Verified (structure-match):** extraction register status `validated` AND the app official-syllabus structure has the same unit/topic counts as the extracted NIE syllabus PDF. Only for these subjects is a coverage percentage stated, and it means *structure coverage* (units/topics present in app vs extracted source), not word-level topic-title identity.',
  '- **Partial:** an official structure exists in the app but the extraction register records `issues`, or app unit/topic counts are BELOW the extracted source counts, or only a textbook TOC layer exists (textbook ≠ syllabus).',
  '- **Unverified:** source `SOURCE NOT VERIFIED` for syllabus-level topics (no extracted official structure; textbook pending or legacy-font only). No percentage is claimed.',
  '- Textbook TOC titles are NEVER counted as official syllabus topics. Mojibake (legacy-font) titles are listed in the inventory as stored, flagged, and excluded from "verified" claims.',
  '- Independent NIE cross-checks performed for this release (nie.lk apex reachable; www.nie.lk returned 503):',
  '  - Chemistry A/L syllabus (2017): “The syllabus comprises 14 units” — `https://nie.lk/pdffiles/tg/eALSyl%20Chemistry.pdf`. App: 14 units / 69 topics. MATCH.',
  '  - Political Science A/L syllabus (2017): “consists of 15 topics” — `https://nie.lk/pdffiles/tg/eALSyl%20Political.pdf`. App merged structure: 1 unit / 8 topics (partial extraction). GAP.',
  '  - Accounting A/L syllabus (2017), Grades 12–13 — `https://nie.lk/pdffiles/tg/eALSyl%20Account.pdf`. App: 16 units / 75 topics = register `validated`. MATCH.',
  '  - Economics A/L syllabus (2017), Grades 12–13 — `https://nie.lk/pdffiles/tg/eALSyl%20Econ.pdf`. App: 12 units / 83 topics = register `validated`. MATCH.',
  '  - Business Studies A/L syllabus (2017) — `https://nie.lk/pdffiles/tg/eAL_Syl%20BusinessSt.pdf`. App: 18 units / 115 topics = register `validated`. MATCH.',
  '  - Logic & Scientific Method A/L syllabus (2017), Grades 12–13 — `https://nie.lk/pdffiles/tg/eALSyl%20Logic.pdf`. Register: 18 units / 52 topics (`issues`); app: 1 unit / 4 topics. GAP.',
  '  - Biosystems Technology A/L syllabus (2017), Grades 12–13 — `https://nie.lk/pdffiles/tg/eALSyl%20BST.pdf`. Register: 18 units / 70 topics (`issues`); app: 1 unit / 8 topics. GAP.',
  '  - Combined Mathematics / Physics / ICT A/L manual structures derive from NIE A/L 2017 syllabuses preserved in `assets/syllabus/` (`js/official-syllabus-data.js` source note).',
  '- Supplementary (non-authoritative) discovery: Department of Examinations subject lists and paper catalogues were used only to check subject existence/codes, never as syllabus-topic sources.',
  ''];

function registerFor(s) {
  // Match extraction-register rows by subject name AND level (register names
  // collide across levels, e.g. OL "Mathematics" vs the A/L Mathematics syllabus).
  return (extByName[s.name] || []).filter(e => e.levelKey === s.level);
}
function accuracyFor(r) {
  const s = r.s;
  const reg = registerFor(s);
  const regOk = reg.find(e => e.topics > 0);
  if (r.o && regOk && regOk.status === 'validated' && regOk.units === r.o.units && regOk.topics === r.o.topics)
    return { acc: 'Verified (structure-match)', pct: '100% structure', note: `Register: ${regOk.status}, ${regOk.units}u/${regOk.topics}t = app ${r.o.units}u/${r.o.topics}t. Source: ${regOk.sourceUrl}` };
  if (r.o && regOk && (regOk.units !== r.o.units || regOk.topics !== r.o.topics))
    return { acc: 'Partial', pct: '—', note: `App ${r.o.units}u/${r.o.topics}t vs extracted source ${regOk.units}u/${regOk.topics}t (register status: ${regOk.status}). Source: ${regOk.sourceUrl}` };
  if (r.o) return { acc: 'Partial (no validated register entry)', pct: '—', note: 'Official structure present from earlier NIE extraction; no `validated` register row with matching counts.' };
  if (r.t.chapters + r.t.topics > 0) return { acc: 'Partial (textbook TOC only)', pct: '—', note: 'No official-syllabus structure; topics derive from NIE/edupub textbook TOCs. Textbook ≠ syllabus.' };
  return { acc: 'Unverified', pct: '—', note: 'No official structure and no extracted textbook topics. SOURCE NOT VERIFIED at syllabus level.' };
}

G.push('## Subject-level gap table (all 46 catalogue subjects)', '',
  '| Subject | Level | ArrowStudy topics (official leaves / textbook ch+tp+st) | Official source topics (register) | Covered | Missing | Extra / questionable | Accuracy | Source |',
  '|---|---|---|---|---|---|---|---|---|');
rows.forEach(r => {
  const a = accuracyFor(r);
  const reg = registerFor(r.s).find(e => e.topics > 0);
  const off = r.o ? `${r.o.leaves} leaves (${r.o.units}u/${r.o.topics}t)` : 'none';
  const tb = `${r.t.chapters}ch/${r.t.topics}tp/${r.t.subtopics}st`;
  const cov = a.pct !== '—' ? 'all extracted' : (r.o ? 'partial (see note)' : 'textbook only / none');
  const miss = reg && r.o && (reg.topics > r.o.topics) ? `${reg.topics - r.o.topics} topics below extracted source` : (reg && !r.o ? 'entire official structure' : '—');
  const extra = r.t.moji ? `${r.t.moji} mojibake titles` : '—';
  G.push(`| ${r.s.name} (\`${r.s.id}\`) | ${r.s.level} | ${off} / ${tb} | ${reg ? reg.topics + ' topics / ' + reg.units + ' units (' + reg.status + ')' : 'not extracted'} | ${cov} | ${miss} | ${extra} | ${a.acc} | ${r.s.source.split(';')[0]} |`);
});
G.push('', '### Detailed notes per non-Verified subject', '');
rows.forEach(r => {
  const a = accuracyFor(r);
  if (a.acc.startsWith('Verified')) return;
  G.push(`- **${r.s.name}** (\`${r.s.id}\`, ${r.s.level}): ${a.acc}. ${a.note}` +
    (r.t.moji ? ` ${r.t.moji} textbook title(s) are legacy-font mojibake — questionable, must not be shown as verified names.` : '') +
    (r.t.pending ? ` ${r.t.pending} textbook book(s) pending extraction.` : ''));
});

const nonCatOff = Object.keys(official).filter(k => !CAT.byId[k]);
const nonCatTb = Object.keys(TB.books).filter(k => !CAT.byId[k]);
G.push('', '## Structural anomalies', '',
  `### Non-catalogue slugs still present in data files (not rendered as catalogue subjects)` +
  `\n- Official-syllabus data: ${nonCatOff.length ? nonCatOff.join(', ') : 'none'}` +
  `\n- Textbook-curriculum data: ${nonCatTb.length} slugs (${nonCatTb.join(', ')})` +
  `\nThese inflate raw data-file subject counts (official 24 slugs vs 19 catalogue subjects with structures; textbook 55 slugs vs 33 catalogue subjects with books). The app renders subjects from the 46-subject catalogue, so these are inert data leftovers — flagged for a future cleanup PR, NOT deleted in this release (no data destruction).`,
  '',
  '### Duplicates / collisions',
  '- `dancing-bharata` official structure (5 units/16 topics) matches the O/L Grade 10 Bharata syllabus extraction (`eGr10Syl Baratha.pdf`, validated) — slug collision with A/L Bharata extractions (G12 5u/15t, G13 4u/23t, both `issues`) is documented here; the app structure is the O/L one.',
  '- Textbook layer occassionally contains the same book in extracted+pending states across mediums (204 pending books) — pending entries contribute no topics and are not duplicates in the rendered inventory.',
  '',
  '## Coverage statistics (evidence-based; structure-match only where stated)', '',
  '| Group | Unique subjects | Verified (structure-match) | Partial | Unverified |', '|---|---|---|---|---|');
[['O/L', rows.filter(r => r.s.level === 'OL')],
 ['A/L Physical Science', rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).includes('physical'))],
 ['A/L Biological Science', rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).includes('biological'))],
 ['A/L Commerce', rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).includes('commerce'))],
 ['A/L Technology', rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).includes('technology'))],
 ['A/L Arts', rows.filter(r => r.s.level === 'AL' && (r.s.streams || []).includes('arts'))]
].forEach(([label, rs]) => {
  const c = { v: 0, p: 0, u: 0 };
  rs.forEach(r => { const a = accuracyFor(r).acc; if (a.startsWith('Verified')) c.v++; else if (a.startsWith('Partial')) c.p++; else c.u++; });
  const note = label.startsWith('A/L') ? ' (unique subjects in stream; cross-stream subjects appear in each of their streams, once in the 28 total)' : ' (unique subjects)';
  G.push(`| ${label} | ${rs.length}${note} | ${c.v} | ${c.p} | ${c.u} |`);
});
G.push('', 'No “100% syllabus coverage” claim is made for any subject except the structure-match sense defined above. DoE/O/L official topic structures for most O/L subjects have NOT been extracted into official-syllabus structures in this app (textbook TOCs only) — that is the largest gap.', '',
  '## Recommended corrections (priority-ranked)', '',
  '1. **Critical:** Complete official-syllabus extractions for A/L subjects whose app structure is far below the NIE source (Science for Technology 25u source vs 1u app; Logic 18u vs 1u; Biosystems Technology 18u vs 1u; Political Science 15 topics vs 8; English A/L 13u vs 8 topics; Home Economics A/L 14u vs 9 topics; Communication & Media 12u vs 12 topics). Re-extract from the NIE PDFs in the register; do not hand-write topics.',
  '2. **Critical:** Extract official O/L syllabus structures (9–11) for the 18 O/L subjects — currently textbook-TOC only for most. Register sources exist for ICT O/L (6u/33t) and others; Sinhala/Tamil require legacy-font OCR/conversion first.',
  '3. **High:** Fix legacy-font mojibake extraction (Sinhala/Tamil) so flagged textbook titles become faithful; until then keep the ⚠ flag and exclude from verified claims.',
  '4. **High:** Extract pending textbooks (204 books) — every pending book already carries an honest reason in the data.',
  '5. **Medium:** Add official structures for catalogue subjects that have register sources but no app structure (Agricultural Science A/L 19u/117t register `issues`; Geography A/L 22u/59t register `issues`).',
  '6. **Medium:** Remove or archive non-catalogue slugs (chinese-al, general-english, mathematics-al, music-oriental, russian-al, dancing-oriental and 22 textbook-only slugs) in a separate reviewed PR — data cleanup, not this release.',
  '7. **Low:** Naming consistency — catalogue `dancing-bharata` is O/L Bharata; ensure UI labels never imply the A/L Bharata structure. `music-western` O/L (G10 only) vs `music-western-al` are distinct subjects — keep codes distinct.',
  '');

fs.writeFileSync(path.join(ROOT, 'reports/curriculum/ARROWSTUDY_OFFICIAL_SYLLABUS_GAP_ANALYSIS.md'), G.join('\n') + '\n');
console.log('inventory + gap analysis written');
console.log('official leaves (catalogue):', totalOffLeaves, '| textbook ch/tp/st:', totalTbCh, totalTbTp, totalTbSt);
console.log('non-catalogue official slugs:', nonCatOff.join(','));
console.log('non-catalogue textbook slugs:', nonCatTb.length);
