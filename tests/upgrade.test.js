/* Upgrade tests (Phase C1): academic rules, archive semantics, i18n parity,
   Paper Hub data integrity. Run: node tests/upgrade.test.js */
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../js/store.js');

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('  ok -', name); }

console.log('StudyBuddy upgrade tests');

check('grade rules: O/L 9-11, A/L 12-13, cross-level rejected', () => {
  assert.deepStrictEqual(C.gradesForLevel('O/L'), [9, 10, 11]);
  assert.deepStrictEqual(C.gradesForLevel('A/L'), [12, 13]);
  assert.deepStrictEqual(C.gradesForLevel('OL'), [9, 10, 11]);
  assert.deepStrictEqual(C.gradesForLevel('AL'), [12, 13]);
  assert.strictEqual(C.isValidGradeForLevel('O/L', 9), true);
  assert.strictEqual(C.isValidGradeForLevel('O/L', 12), false);
  assert.strictEqual(C.isValidGradeForLevel('A/L', 12), true);
  assert.strictEqual(C.isValidGradeForLevel('A/L', 11), false);
  assert.strictEqual(C.isValidGradeForLevel('A/L', 6), false);
  assert.strictEqual(C.isValidGradeForLevel('', 10), false);
});

check('A/L selection: exactly 3 distinct ordered mains; GE/CGT cannot be mains', () => {
  assert.strictEqual(C.validateMainSubjectSelection(['physics', 'chemistry', 'biology'], 'A/L').ok, true);
  assert.strictEqual(C.validateMainSubjectSelection(['physics', 'chemistry'], 'A/L').ok, false);
  assert.strictEqual(C.validateMainSubjectSelection(['physics', 'physics', 'chemistry'], 'A/L').ok, false);
  assert.strictEqual(C.validateMainSubjectSelection(['physics', 'chemistry', 'biology', 'ict'], 'A/L').ok, false);
  const ge = C.validateMainSubjectSelection(['physics', 'chemistry', 'general-english'], 'A/L');
  assert.strictEqual(ge.ok, false); assert.ok(ge.errors.includes('general-not-main'));
  const cgt = C.validateMainSubjectSelection(['physics', 'common-general-test', 'chemistry'], 'A/L');
  assert.strictEqual(cgt.ok, false); assert.ok(cgt.errors.includes('general-not-main'));
  assert.strictEqual(C.validateMainSubjectSelection(['anything'], 'O/L').ok, true); // rule applies to A/L only
});

check('archive preserves all records; restore is lossless and idempotent', () => {
  const s = C.seedDemo(new Date());
  const counts = ['tasks', 'notes', 'cards', 'exams', 'mistakes', 'sessions'].map(k => s[k].length);
  const subj = s.subjects[0];
  const unitsBefore = s.syllabus.filter(u => u.subjectId === subj.id).length;
  assert.strictEqual(C.archiveSubject(s, subj.id), true);
  const after = s.subjects.find(x => x.id === subj.id);
  assert.strictEqual(after.deselected, true); assert.strictEqual(after.archived, true);
  assert.strictEqual(s.syllabus.filter(u => u.subjectId === subj.id).length, unitsBefore);
  assert.deepStrictEqual(['tasks', 'notes', 'cards', 'exams', 'mistakes', 'sessions'].map(k => s[k].length), counts);
  assert.strictEqual(C.restoreSubject(s, subj.id), true);
  assert.strictEqual(after.deselected, undefined); assert.strictEqual(after.archived, undefined);
  assert.strictEqual(C.archiveSubject(s, 'no-such-id'), false);
});

check('profile defaults are additive for legacy states', () => {
  const legacy = C.blankState({ name: 'Old', email: 'o@x.y' });
  delete legacy.profile.grade; delete legacy.profile.school; delete legacy.profile.mainSubjects;
  legacy.profile.level = 'A/L'; legacy.profile.grade = '12';
  C.ensureLearningState(legacy);
  assert.strictEqual(legacy.profile.grade, '12'); // existing value kept
  assert.strictEqual(legacy.profile.school, '');
  assert.deepStrictEqual(legacy.profile.mainSubjects, []);
  assert.strictEqual(legacy.profile.registrationStatus, 'not_started');
  assert.strictEqual(legacy.profile.schoolVisibility, 'private');
});

check('i18n parity: si and ta cover every English key', () => {
  const ctx = { window: {} }; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/i18n.js'), 'utf8'), ctx);
  const I = ctx.window.SB_I18N;
  const en = Object.keys(I.en);
  assert.ok(en.length >= 200, 'en keys: ' + en.length);
  ['si', 'ta'].forEach(lang => {
    const missing = en.filter(k => !(k in I[lang]));
    assert.deepStrictEqual(missing, [], lang + ' missing: ' + missing.join(','));
  });
  // New upgrade keys exist in all three languages
  ['navPapers', 'navCommunity', 'more', 'papersSub', 'communitySub'].forEach(k => {
    assert.ok(I.en[k] && I.si[k] && I.ta[k], k);
  });
});

check('paper hub data: only repo-verified NIE documents/books, files exist, no invented sources', () => {
  const GEN = require('../js/syllabus-docs-generated.js');
  const BASE = require('../js/syllabus-data.js');
  const TB = require('../js/textbook-data.js');
  const all = [...BASE.documents, ...GEN.documents];
  assert.ok(all.length >= 50);
  all.forEach(d => {
    assert.ok(/^https:\/\/(www\.)?nie\.lk\//.test(d.sourceUrl), d.id + ' source must be nie.lk');
    assert.strictEqual(d.status, 'available', d.id);
    if (d.file) assert.ok(fs.existsSync(path.join(__dirname, '..', d.file)), d.id + ' missing file');
    assert.ok(d.levelKey === 'OL' || d.levelKey === 'AL', d.id + ' levelKey');
  });
  TB.books.forEach(b => {
    assert.ok(/^https:\/\/(www\.)?nie\.lk\//.test(b.sourceUrl), b.id);
    assert.ok(fs.existsSync(path.join(__dirname, '..', b.file)), b.id);
  });
  // No duplicate paper/document ids across the merged hub sources
  const ids = all.map(d => d.id);
  assert.strictEqual(new Set(ids).size, ids.length);
});

check('catalogue: O/L and A/L never mix in subjectsFor', () => {
  const CAT = require('../js/curriculum-data.js');
  assert.ok(CAT.subjectsFor('OL', '').every(s => s.level === 'OL'));
  assert.ok(CAT.subjectsFor('AL', '').every(s => s.level === 'AL'));
  assert.ok(CAT.subjectsFor('AL', 'physical').every(s => s.level === 'AL' && (s.streams || []).includes('physical')));
  // GE / CGT exist as separate general components, not stream mains
  assert.ok(CAT.byId['general-english'] && CAT.byId['common-general-test']);
});

check('saved resources: toggle saves/removes, defaults exist on blank+legacy states', () => {
  const s = C.blankState({ name: 'S', email: 's@x.y' });
  assert.deepStrictEqual(s.savedResources, []);
  const item = { key: 'textbook:b1', kind: 'textbook', id: 'b1', title: 'Physics Book', subject: 'Physics', file: 'x.pdf', sourceUrl: '' };
  assert.strictEqual(C.toggleSavedResource(s, item), true);
  assert.strictEqual(C.isSavedResource(s, 'textbook:b1'), true);
  assert.strictEqual(C.toggleSavedResource(s, item), false);
  assert.strictEqual(s.savedResources.length, 0);
  const legacy = C.blankState({ name: 'L', email: 'l@x.y' }); delete legacy.savedResources;
  C.ensureLearningState(legacy);
  assert.deepStrictEqual(legacy.savedResources, []);
});

console.log(`\nAll ${passed} upgrade tests passed ✅`);
