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
  // Owner PDF catalogue (58 subjects): GE/CGT ARE catalogue subjects now
  // (PDF lists them as common A/L subjects) but still cannot be mains
  // (store validator rejects them — see A/L selection check above).
  assert.ok(CAT.byId['general-english'] && CAT.byId['common-general-test']);
  assert.strictEqual(CAT.ALL.length, 58);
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

check('R3 tombstones: deleted task/unit/topic/note does not resurrect from stale device', () => {
  const base = C.seedDemo(new Date());
  const stale = JSON.parse(JSON.stringify(base)); // other device, still has everything
  const gone = base.tasks[0], goneUnit = base.syllabus[0], goneTopic = base.syllabus[0].topics[0], goneNote = base.notes[0];
  // Device A deletes (same operations the app handlers now perform)
  C.recordTombstone(base, 'tasks', gone.id); base.tasks = base.tasks.filter(x => x.id !== gone.id);
  C.recordTombstone(base, 'syllabus', goneUnit.id); base.syllabus = base.syllabus.filter(u => u.id !== goneUnit.id);
  C.recordTombstone(base, 'topics', goneTopic.id);
  C.recordTombstone(base, 'notes', goneNote.id); base.notes = base.notes.filter(x => x.id !== goneNote.id);
  const merged = C.mergeCloudStates(base, stale);
  assert.ok(!merged.tasks.some(x => x.id === gone.id), 'task resurrected');
  assert.ok(!merged.syllabus.some(u => u.id === goneUnit.id), 'unit resurrected');
  assert.ok(!merged.notes.some(x => x.id === goneNote.id), 'note resurrected');
  // surviving topic deletions inside surviving units:
  const unit2 = merged.syllabus.find(u => u.id === base.syllabus[0].id);
  assert.ok(unit2 && !unit2.topics.some(tp => tp.id === goneTopic.id), 'topic resurrected');
  assert.ok(merged.tombstones.tasks[gone.id], 'tombstone retained after merge');
});

check('R3 savedResources: union across devices; removal tombstone beats stale copy; re-save wins', () => {
  const a = C.blankState({ name: 'A', email: 'a@x.y' });
  const b = C.blankState({ name: 'A', email: 'a@x.y' });
  const item1 = { key: 'textbook:b1', kind: 'textbook', id: 'b1', title: 'Book 1', subject: 'Physics', file: 'b1.pdf', sourceUrl: '', savedAt: '2026-01-01T00:00:00.000Z' };
  const item2 = { key: 'document:d1', kind: 'document', id: 'd1', title: 'Doc 1', subject: 'Maths', file: 'd1.pdf', sourceUrl: '', savedAt: '2026-01-02T00:00:00.000Z' };
  C.toggleSavedResource(a, item1); C.toggleSavedResource(b, item2);
  let merged = C.mergeCloudStates(a, b);
  assert.strictEqual(merged.savedResources.length, 2);
  // A removes item1 (tombstone), B is stale and still has it -> stays removed
  C.toggleSavedResource(a, item1);
  merged = C.mergeCloudStates(a, b);
  assert.ok(!merged.savedResources.some(x => x.key === 'textbook:b1'), 'removed save resurrected');
  assert.ok(merged.savedResources.some(x => x.key === 'document:d1'));
  // A re-saves with a newer savedAt -> wins over the older tombstone
  C.toggleSavedResource(a, Object.assign({}, item1, { savedAt: '2027-01-01T00:00:00.000Z' }));
  merged = C.mergeCloudStates(a, b);
  assert.ok(merged.savedResources.some(x => x.key === 'textbook:b1'), 're-save lost');
});

check('R3 legacy compatibility: states without tombstones/savedResources merge unchanged', () => {
  const a = C.blankState({ name: 'A', email: 'a@x.y' }); delete a.tombstones; delete a.savedResources;
  const b = C.blankState({ name: 'A', email: 'a@x.y' }); delete b.tombstones; delete b.savedResources;
  a.tasks.push({ id: 't1', title: 'legacy', subjectId: '', due: '', priority: 'low', done: false });
  const merged = C.mergeCloudStates(a, b);
  assert.ok(merged.tasks.some(x => x.id === 't1'));
  assert.deepStrictEqual(merged.savedResources, []);
  assert.deepStrictEqual(merged.tombstones, {});
  C.ensureLearningState(a);
  assert.deepStrictEqual(a.tombstones, {});
});

check('revision flashcard: auto-created with correct answer, short note, SRS fields', () => {
  const s = C.blankState({ name: 'R', email: 'r@x.y' });
  const now = new Date('2026-12-14T10:00:00.000Z');
  const made = C.ensureRevisionFlashcard(s, {
    questionId: 'q-deriv', front: 'What is the derivative of x²?', back: '2x',
    explanation: 'Apply the power rule: bring the exponent down and subtract one from the exponent. That is the whole method.',
    subjectName: 'Combined Mathematics', topicTitle: 'Differentiation', correct: true,
    dateKey: '2026-12-14', nowISO: now.toISOString()
  });
  assert.strictEqual(made.created, true);
  const c = made.card;
  assert.strictEqual(c.front.includes('x²'), true); // notation preserved verbatim
  assert.strictEqual(c.back, '2x');
  assert.ok(c.note.includes('power rule'));
  assert.strictEqual(c.source, 'revision');
  assert.strictEqual(c.revisionQuestionId, 'q-deriv');
  assert.strictEqual(c.topic, 'Differentiation');
  assert.strictEqual(c.lastResult, 'correct');
  assert.strictEqual(c.revisionDate, '2026-12-14');
  assert.strictEqual(c.dueAt.slice(0, 10), '2026-12-15'); // correct → +1 day schedule
  assert.strictEqual(s.cards.length, 1);
});

check('revision flashcard: repeats dedupe by questionId, history preserved; incorrect gets priority', () => {
  const s = C.blankState({ name: 'R', email: 'r@x.y' });
  const info = { questionId: 'q1', front: 'Roots of x² − 5x + 6 = 0?', back: '2 and 3', explanation: 'Factorise: (x − 2)(x − 3) = 0.', subjectName: 'Combined Mathematics', topicTitle: 'Quadratic functions', dateKey: '2026-12-14', nowISO: '2026-12-14T10:00:00.000Z' };
  const first = C.ensureRevisionFlashcard(s, Object.assign({}, info, { correct: true }));
  first.card.reps = 4; first.card.ease = 260; first.card.dueAt = '2026-12-20T00:00:00.000Z';
  const again = C.ensureRevisionFlashcard(s, Object.assign({}, info, { correct: true, dateKey: '2026-12-15', nowISO: '2026-12-15T10:00:00.000Z' }));
  assert.strictEqual(again.created, false);
  assert.strictEqual(s.cards.length, 1);
  assert.strictEqual(again.card.reps, 4); // history NOT reset on correct re-answer
  assert.strictEqual(again.card.dueAt, '2026-12-20T00:00:00.000Z'); // schedule preserved
  assert.strictEqual(again.card.lastRevised, '2026-12-15');
  const wrong = C.ensureRevisionFlashcard(s, Object.assign({}, info, { correct: false, dateKey: '2026-12-16', nowISO: '2026-12-16T09:00:00.000Z' }));
  assert.strictEqual(wrong.created, false);
  assert.strictEqual(s.cards.length, 1);
  assert.strictEqual(wrong.card.lastResult, 'incorrect');
  assert.strictEqual(wrong.card.dueAt, '2026-12-16T09:00:00.000Z'); // due now = highest priority
  assert.strictEqual(wrong.card.reps, 4); // still preserved
  // dedupe also by normalised front text when questionId differs/missing
  const dup = C.ensureRevisionFlashcard(s, { questionId: '', front: '  Roots of x² − 5x + 6 = 0? ', back: '2 and 3', explanation: '', subjectName: 'Combined Mathematics', correct: true, dateKey: '2026-12-17', nowISO: '2026-12-17T10:00:00.000Z' });
  assert.strictEqual(dup.created, false);
  assert.strictEqual(s.cards.length, 1);
});

check('revision flashcard: incorrect first answer is due immediately; short note truncated', () => {
  const s = C.blankState({ name: 'R', email: 'r@x.y' });
  s.subjects.push({ id: 'subj-math', name: 'Mathematics', color: '#7c6cff' }); // explicit student selection
  s.subjects.push({ id: 'subj-phys', name: 'Physics', color: '#f472b6' });
  const longExpl = ('Important concept follows here. ').repeat(30);
  const m = C.ensureRevisionFlashcard(s, { questionId: 'q9', front: 'SI unit of force?', back: 'Newton (N)', explanation: longExpl, subjectName: 'Physics', correct: false, dateKey: '2026-12-14', nowISO: '2026-12-14T08:00:00.000Z' });
  assert.strictEqual(m.created, true);
  assert.strictEqual(m.card.dueAt, '2026-12-14T08:00:00.000Z');
  assert.strictEqual(m.card.lapses, 1);
  assert.ok(m.card.note.length <= 240);
  assert.strictEqual(C.shortNoteFromExplanation(''), '');
  // 'Combined Mathematics' falls back to the personal 'Mathematics' subject by partial name
  assert.strictEqual(C.resolveSubjectIdForRevision(s, 'Combined Mathematics'), s.subjects.find(x => x.name === 'Mathematics').id);
});

check('smart daily: permanent no-repeat across days, stable set, assignments ledger', () => {
  const BANK = require('../js/question-bank.js');
  const s = C.seedDemo(new Date(2026, 11, 10, 10, 0, 0));
  const seen = new Set();
  let prevIds = null;
  for (let d = 0; d < 6; d++) {
    const date = C.addLocalDays('2026-12-10', d);
    const ch = C.getOrCreateDailyChallenge(s, BANK, date);
    const ids = ch.slots.map(x => x.questionId).filter(Boolean);
    ids.forEach(id => { assert.ok(!seen.has(id), 'question repeated: ' + id); seen.add(id); });
    // stable: re-generating the same day returns the identical set
    const again = C.getOrCreateDailyChallenge(s, BANK, date);
    assert.deepStrictEqual(again.slots.map(x => x.questionId), ch.slots.map(x => x.questionId));
    if (prevIds) assert.ok(ids.every(id => !prevIds.includes(id)));
    prevIds = ids;
  }
  // ledger recorded every assignment exactly once
  const ledgerIds = s.questionAssignments.map(a => a.questionId);
  assert.strictEqual(new Set(ledgerIds).size, ledgerIds.length);
  assert.ok(s.questionAssignments.length >= 6);
  // usedQuestionIds unions ledger + slots + history
  const used = C.usedQuestionIds(s);
  seen.forEach(id => assert.ok(used.has(id)));
});

check('smart daily: exhaustion never repeats; deselected subject excluded; rotation prefers fewest-assigned', () => {
  const miniBank = [
    { id: 'm1', subject: 'Combined Mathematics', text: 'Q m1 x²?', options: ['a', 'b'], answer: 0, explanation: 'E1', hint: 'h', topic: 'Algebra', keywords: ['algebra'], difficulty: 1, type: 'mcq', validation: 'validated', source: 'test' },
    { id: 'm2', subject: 'Combined Mathematics', text: 'Q m2 x²?', options: ['a', 'b'], answer: 0, explanation: 'E2', hint: 'h', topic: 'Algebra', keywords: ['algebra'], difficulty: 1, type: 'mcq', validation: 'validated', source: 'test' },
    { id: 'p1', subject: 'Physics', text: 'Q p1 force?', options: ['a', 'b'], answer: 0, explanation: 'E3', hint: 'h', topic: 'Forces', keywords: ['forces'], difficulty: 1, type: 'mcq', validation: 'validated', source: 'test' },
    { id: 'p2', subject: 'Physics', text: 'Q p2 force?', options: ['a', 'b'], answer: 0, explanation: 'E4', hint: 'h', topic: 'Forces', keywords: ['forces'], difficulty: 1, type: 'mcq', validation: 'validated', source: 'test' },
    { id: 'i1', subject: 'ICT', text: 'Q i1 cpu?', options: ['a', 'b'], answer: 0, explanation: 'E5', hint: 'h', topic: 'Computer Basics', keywords: ['computer'], difficulty: 1, type: 'mcq', validation: 'validated', source: 'test' }
  ];
  const s = C.blankState({ name: 'X', email: 'x@x.y' });
  s.subjects.push({ id: 'subj-maths', name: 'Mathematics', color: '#7c6cff' }, { id: 'subj-phys', name: 'Physics', color: '#f472b6' }, { id: 'subj-ict', name: 'ICT', color: '#22d3ee' }); // explicit student selection
  const maths = s.subjects.find(x => x.name === 'Mathematics');
  const phys = s.subjects.find(x => x.name === 'Physics');
  const ict = s.subjects.find(x => x.name === 'ICT');
  s.syllabus = [
    { id: 'u-m', subjectId: maths.id, title: 'Algebra', topics: [{ id: 't-m', title: 'Algebra basics', done: true }] },
    { id: 'u-p', subjectId: phys.id, title: 'Forces', topics: [{ id: 't-p', title: 'Forces intro', done: true }] },
    { id: 'u-i', subjectId: ict.id, title: 'Computer Basics', topics: [{ id: 't-i', title: 'Computer basics', done: true }] }
  ];
  const d1 = C.getOrCreateDailyChallenge(s, miniBank, '2026-12-10');
  assert.strictEqual(d1.slots.length, 3);
  const d2 = C.getOrCreateDailyChallenge(s, miniBank, '2026-12-11');
  const all = [...d1.slots, ...d2.slots].filter(x => x.questionId).map(x => x.questionId);
  assert.strictEqual(new Set(all).size, all.length, 'repeat across days');
  // Day 3: Maths+Physics each have 1 fresh left; ICT has none fresh -> exhausted slot, others still fresh
  const d3 = C.getOrCreateDailyChallenge(s, miniBank, '2026-12-12');
  const ictSlot = d3.slots.find(x => x.subject === 'ICT');
  assert.strictEqual(ictSlot.status, 'exhausted');
  assert.strictEqual(d3.slots.filter(x => x.questionId).length, 0); // mini-bank fully used: all exhausted, none repeated
  assert.ok(!d3.slots.some(x => x.questionId === d1.slots.find(s2 => s2.subject === 'ICT').questionId));
  // Deselect Physics: archived data kept, Physics drops out of eligibility entirely
  C.archiveSubject(s, phys.id);
  const elig = C.dailyEligibleSubjects(s, miniBank);
  assert.ok(!elig.includes('Physics'));
  assert.ok(s.syllabus.some(u => u.subjectId === phys.id && u.topics[0].done)); // history preserved
  C.restoreSubject(s, phys.id);
  assert.ok(C.dailyEligibleSubjects(s, miniBank).includes('Physics'));
});

check('paper hub: every paper resource carries marking-scheme access', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js/app.js'), 'utf8');
  const ids = ['doe-past-papers', 'past-papers-wiki', 'paperpotha', 'past-papers-lanka'];
  ids.forEach(id => assert.ok(src.includes("id: '" + id + "'"), id + ' present'));
  const markingCount = (src.match(/marking: true/g) || []).length;
  assert.strictEqual(markingCount, 4, 'all 4 paper resources flagged marking:true, got ' + markingCount);
  assert.ok(src.includes("t('markingSchemes')"), 'marking chip/button uses i18n key');
  assert.ok(src.includes("t('markingNote')"), 'marking note rendered');
});

check('paper search: spec examples, combined filters, facets, sorting, entire-web independence', () => {
  const PS = require('../js/paper-search.js');
  const R = [
    { id: '1', level: 'AL', subject: 'Physics', subjectSi: 'භෞතික විද්‍යාව', year: 2024, medium: 'English', type: 'National past paper', component: 'Paper II', stream: 'Physical Science', title: '2024 Physics English', source: 'PaperVault', paperUrl: 'https://x/p.pdf', markingUrl: 'https://x/m.pdf' },
    { id: '2', level: 'AL', subject: 'Combined Mathematics', subjectSi: 'සංයුක්ත ගණිතය', year: 2020, medium: 'Sinhala', type: 'National past paper', component: 'Paper I', stream: 'Physical Science', title: '2020 Combined Mathematics Sinhala', source: 'PaperVault', paperUrl: 'https://x/p2.pdf', markingUrl: '' },
    { id: '3', level: 'OL', subject: 'Science', year: 2019, medium: 'Tamil', type: 'National past paper', component: 'Paper I', stream: '', title: '2019 Science Tamil', source: 'Past Papers Lanka', paperUrl: 'https://y/p.pdf', markingUrl: 'https://y/m.pdf' },
    { id: '4', level: 'AL', subject: 'Accounting', year: 2022, medium: 'English', type: 'National past paper', component: 'Complete paper', stream: 'Commerce', title: '2022 Accounting English', source: 'Past Papers Lanka', paperUrl: 'https://y/a.pdf', markingUrl: '' },
    { id: '5', level: 'AL', subject: 'General English', year: 2021, medium: 'English', type: 'National past paper', component: 'Paper I', stream: '', title: '2021 General English', source: 'PaperVault', paperUrl: 'https://x/g.pdf', markingUrl: 'https://x/gm.pdf' }
  ];
  const ids = list => list.map(r => r.id).join(',');
  assert.strictEqual(ids(PS.searchPapers(R, { q: '2024 A/L Physics English' })), '1');
  assert.strictEqual(ids(PS.searchPapers(R, { q: 'Combined Maths 2020 Sinhala' })), '2'); // maths alias
  assert.strictEqual(ids(PS.searchPapers(R, { q: 'O/L Science 2019 Tamil' })), '3');
  assert.strictEqual(ids(PS.searchPapers(R, { q: 'A/L Accounting 2022' })), '4');
  assert.strictEqual(ids(PS.searchPapers(R, { q: 'General English 2021' })), '5');
  assert.strictEqual(ids(PS.searchPapers(R, { q: 'Chemistry Paper II' })), ''); // absent subject: empty, no fake hits
  // marking-scheme query matches only records with marking URLs via haystack term
  assert.ok(PS.searchPapers(R, { q: 'marking scheme' }).every(r => r.markingUrl));
  // combined filters
  assert.strictEqual(ids(PS.searchPapers(R, { level: 'AL', medium: 'English', year: '2024' })), '1');
  assert.strictEqual(ids(PS.searchPapers(R, { level: 'OL', subject: 'Science', medium: 'Tamil' })), '3');
  assert.strictEqual(ids(PS.searchPapers(R, { component: 'Paper II' })), '1');
  assert.strictEqual(ids(PS.searchPapers(R, { stream: 'Commerce' })), '4');
  // facets reflect other filters (no impossible options)
  const years = PS.facetOptions(R, { level: 'OL' }, 'year').map(o => o.value);
  assert.deepStrictEqual(years, ['2019']);
  const subjects = PS.facetOptions(R, { level: 'AL', medium: 'Sinhala' }, 'subject').map(o => o.value);
  assert.deepStrictEqual(subjects, ['Combined Mathematics']);
  // sorting
  assert.strictEqual(PS.searchPapers(R, { sort: 'oldest' })[0].id, '3');
  assert.strictEqual(PS.searchPapers(R, { sort: 'subject' })[0].subject, 'Accounting');
  // Grade 5 must not exist as a level anywhere in search results/facets
  assert.ok(!PS.facetOptions(R, {}, 'level').some(o => o.value === 'G5'));
});

check('dragon pet: Blender GLB asset, viewer module, importmap and fallback wiring', () => {
  const fs = require('fs');
  const glbPath = 'assets/pet/arrowstudy-dragon.glb';
  assert.ok(fs.existsSync(glbPath), 'GLB missing');
  const buf = fs.readFileSync(glbPath);
  assert.ok(buf.length > 500000, 'GLB suspiciously small: ' + buf.length);
  assert.strictEqual(buf.toString('ascii', 0, 4), 'glTF');
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
  const animNames = (gltf.animations || []).map(a => a.name);
  for (const want of ['Idle', 'Dance', 'Jump', 'Study', 'Fly', 'Sparkles', 'Victory', 'Aura', 'Legendary']) {
    assert.ok(animNames.includes(want), 'missing animation clip ' + want + ' (have: ' + animNames.join(',') + ')');
  }
  assert.ok(fs.existsSync('assets/pet/blender/build_pet_animations.py'), 'Blender animation authoring script missing');
  const dragonJs = fs.readFileSync('js/dragon-pet.js', 'utf8');
  for (const want of ["dance: 'Dance'", "jump: 'Jump'", "study: 'Study'", "fly: 'Fly'", "sparkles: 'Sparkles'", "victory: 'Victory'", "aura: 'Aura'", "legendary: 'Legendary'"]) {
    assert.ok(dragonJs.includes(want), 'dragon-pet clip mapping missing ' + want);
  }
  assert.ok((gltf.skins || []).length >= 1, 'GLB has no skin/rig');
  assert.ok(fs.existsSync('assets/pet/blender/arrowstudy-dragon.blend'), 'Blender source missing');
  assert.ok(fs.existsSync('assets/pet/blender/build_dragon.py'), 'Blender build script missing');
  assert.ok(fs.existsSync('js/dragon-pet.js'), 'dragon viewer missing');
  const appHtml = fs.readFileSync('app.html', 'utf8');
  assert.ok(appHtml.includes('importmap') && appHtml.includes('js/dragon-pet.js'), 'app.html does not load dragon viewer/importmap');
  const appJs = fs.readFileSync('js/app.js', 'utf8');
  assert.ok(appJs.includes('SBDragonPet') && appJs.includes("state.pet.type === 'dragon'"), 'app.js dragon branch missing');
  assert.ok(appJs.includes('falling back') || appJs.includes('procedural pet'), 'procedural fallback path missing');
  // Regression: cosmetic animation used `dt` before its declaration (TDZ throw
  // every frame before mixer.update froze the dragon whenever a scarf/star existed).
  assert.ok(dragonJs.indexOf('const dt =') < dragonJs.indexOf('cosmeticStars.forEach'), 'dt declared before cosmeticStars use in tick');
});

check('mobile experience: dedicated mobile home, 5-tab bottom nav, responsive CSS', () => {
  const fs = require('fs');
  const appJs = fs.readFileSync('js/app.js', 'utf8');
  assert.ok(appJs.includes('mobile-home') && appJs.includes('mh-cont-row') && appJs.includes('mh-quick-btn'), 'mobile home markup missing');
  assert.ok(appJs.includes('"pet"') && appJs.includes('mobileTabPapers') && appJs.includes('mobileTabPet'), 'mobile primary tabs (papers/pet short labels) missing');
  assert.ok(appJs.includes("moreViews = ['planner', 'revisionHub', 'library', 'tutor', 'progress']"), 'More sheet destinations changed unexpectedly');
  assert.ok(!appJs.includes("data-nav=\"pet\"") || appJs.includes("view: 'pet'"), 'pet tab must route to existing pet view');
  const css = fs.readFileSync('styles.css', 'utf8');
  assert.ok(css.includes('.mobile-home{') && css.includes('.mh-quick') && css.includes('safe-area-inset-bottom'), 'mobile CSS missing');
  assert.ok(css.includes('@media(max-width:430px)') && css.includes('@media(max-width:359px)'), 'small-phone breakpoints missing');
  const i18n = fs.readFileSync('js/i18n.js', 'utf8');
  for (const k of ['mobileReady', 'mobileStartDaily', 'mobileTabPapers', 'mobileTabPet']) {
    assert.strictEqual((i18n.match(new RegExp(k + ':', 'g')) || []).length, 3, k + ' must exist in en/si/ta');
  }
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(idx.includes('body .hero::before') && idx.includes('body .hero p.lead'), 'public mobile hero repair missing');
});

check('platform: zero auto-assigned subjects, legacy confirmation flag, foundation category, mobile bg', () => {
  const fs = require('fs');
  const blank = C.blankState({ name: 'N', email: 'n@x.y' });
  assert.deepStrictEqual(blank.subjects, []); // nothing auto-selected for new accounts
  assert.deepStrictEqual(C.defaultSubjects(), []);
  // legacy state carrying old auto-added defaults: migration adds NOTHING and flags confirmation
  const legacy = C.blankState({ name: 'L', email: 'l@x.y' });
  legacy.subjects = [{ id: 'a', name: 'Mathematics', color: '#111' }, { id: 'b', name: 'Physics', color: '#222' }];
  assert.strictEqual(C.ensureDefaultSubjects(legacy), 0);
  assert.strictEqual(legacy.subjects.length, 2); // preserved, not deleted
  assert.strictEqual(legacy.profile.needsSubjectConfirmation, true);
  // explicit selections are confirmed and not flagged
  const explicit = C.blankState({ name: 'E', email: 'e@x.y' });
  explicit.subjects = [{ id: 'a', name: 'Physics', color: '#111', slug: 'physics-al' }];
  explicit.profile.subjects = ['Physics'];
  C.ensureDefaultSubjects(explicit);
  assert.strictEqual(explicit.profile.subjectsConfirmed, true);
  assert.strictEqual(explicit.profile.needsSubjectConfirmation, false);
  // deselected subjects stay out of daily revision eligibility
  const bank = [{ id: 'q1', subject: 'Physics' }, { id: 'q2', subject: 'Chemistry' }];
  const st = C.blankState({ name: 'D', email: 'd@x.y' });
  st.subjects = [{ id: 'p', name: 'Physics', color: '#111' }, { id: 'c', name: 'Chemistry', color: '#222', deselected: true }];
  assert.deepStrictEqual(C.dailyEligibleSubjects(st, bank), ['Physics']);
  // catalogue: foundation group exists, compulsory/core language gone from app code
  const CAT = require('../js/curriculum-data.js');
  assert.strictEqual(CAT.ALL.filter(s => s.level === 'OL' && s.cat === 'foundation').length, 11); // owner PDF catalogue
  assert.ok(!CAT.ALL.some(s => s.cat === 'compulsory'));
  const appJs = fs.readFileSync('js/app.js', 'utf8');
  assert.ok(!appJs.includes('Core subject'), 'app.js must not present core subjects');
  assert.ok(appJs.includes("cat: 'compulsory'") === false && appJs.includes('foundationSubjects'), 'foundation filter missing');
  assert.ok(appJs.includes('data-change-official'), 'official topic checkbox missing');
  assert.ok(appJs.includes('needsSubjectConfirmation'), 'confirmation banner wiring missing');
  assert.ok(fs.existsSync('assets/images/mobile-bg.webp') && fs.statSync('assets/images/mobile-bg.webp').size > 4000, 'mobile background asset missing');
  const css = fs.readFileSync('styles.css', 'utf8');
  assert.ok(!css.includes("url('assets/images/mobile-bg.webp')"), 'flat backgrounds: mobile photo must not be applied');
});

check('national registry: DoE codes unique/complete, grades by level, textbook coverage honest', () => {
  const CAT = require('../js/curriculum-data.js');
  const ol = CAT.ALL.filter(s => s.level === 'OL');
  const al = CAT.ALL.filter(s => s.level === 'AL');
  assert.strictEqual(ol.length, 35); // owner PDF catalogue
  assert.strictEqual(al.length, 23);
  const olCoded = ol.filter(s => s.code);
  assert.ok(olCoded.every(s => /^[0-9]{2}$/.test(s.code)), 'coded O/L subjects need 2-digit DoE codes');
  assert.strictEqual(olCoded.length, 17);
  assert.strictEqual(new Set(olCoded.map(s => s.code)).size, 17);
  const alCoded = al.filter(s => s.code);
  assert.strictEqual(alCoded.length, 17); // PDF-only A/L subjects (common subjects, History, literature, aesthetics) have no verified code
  assert.strictEqual(new Set(alCoded.map(s => s.code)).size, 17);
  assert.strictEqual(CAT.byId['history-al'].code, null);
  assert.strictEqual(CAT.byId['combined-mathematics'].code, '10');
  assert.ok(ol.every(s => s.grades.every(g => [9, 10, 11].includes(g)) && s.grades.length >= 1), 'O/L grades within 9-11');
  assert.ok(al.every(s => JSON.stringify(s.grades) === '[12,13]'), 'every A/L subject spans Grades 12-13');
  assert.ok(CAT.ALL.every(s => s.curriculumVersion === 'current'));
  assert.ok(CAT.verification.status.startsWith('nie-textbooks-owner-compilation'), 'registry verification status');
  // Textbook coverage: only the 6 verified NIE records exist; nothing invented
  const TB = require('../js/textbook-data.js');
  assert.strictEqual(TB.books.length, 6);
  assert.ok(TB.books.every(b => b.sourceUrl.startsWith('https://nie.lk/')));
  const appJs = fs.readFileSync('js/app.js', 'utf8');
  assert.ok(appJs.includes('textbookCoverage') && appJs.includes('tb-cov-grid'), 'textbook coverage panel missing');
  assert.ok(fs.existsSync('scripts/coverage-report.js'), 'coverage generator missing');
  assert.ok(fs.existsSync('reports/ARROWSTUDY_SUBJECT_COVERAGE_MATRIX.md'), 'coverage matrix report missing');
});

check('syllabus expansion: imported structures merge-safe, sequential topics, progress reconciles', () => {
  const fs = require('fs');
  assert.ok(fs.existsSync('js/official-syllabus-imported.js'), 'imported syllabus data missing');
  assert.ok(fs.existsSync('scripts/extract-syllabus.py'), 'extractor missing');
  assert.ok(fs.existsSync('data/syllabus-extraction-status.json'), 'extraction status missing');
  // Runtime merge semantics (app.html order): manual -> PDF (overwrite) ->
  // generated (merge-if-absent) -> imported (merge-if-absent).
  const merged = {};
  const loadSubs = f => {
    delete require.cache[require.resolve(f)];
    const m = require(f);
    return (m && m.SB_OfficialSyllabus && m.SB_OfficialSyllabus.subjects) || (m && m.subjects) || {};
  };
  Object.assign(merged, loadSubs('../js/official-syllabus-data.js'));
  Object.assign(merged, loadSubs('../js/official-syllabus-pdf.js'));
  for (const f of ['../js/official-syllabus-generated.js', '../js/official-syllabus-imported.js']) {
    const subs = loadSubs(f);
    Object.keys(subs).forEach(k => { if (!merged[k]) merged[k] = subs[k]; });
  }
  // Owner PDF structures win where defined (Grade 12 / Grade 13 units).
  assert.ok(merged['physics'] && merged['physics'].units.length === 2, 'physics PDF structure (G12+G13 units)');
  assert.ok(merged['combined-mathematics'] && merged['combined-mathematics'].units.length === 2, 'CM PDF structure');
  assert.ok(merged['ict-al'], 'ICT PDF structure present');
  for (const k of ['accounting', 'economics', 'business-studies']) {
    assert.ok(merged[k], k + ' PDF structure missing');
    assert.ok(merged[k].units.length >= 2, k + ' units');
  }
  assert.ok(merged['civic-education'] && merged['civic-education'].units.length === 3, 'civic PDF structure (per-grade units)');
  assert.ok(Object.keys(merged).length >= 58, 'expected >=58 subjects with structures, got ' + Object.keys(merged).length);
  // every structure: topic ids unique per subject, progress math reconciles via store engine
  const st = C.blankState({ name: 'T', email: 't@x.y' });
  for (const [key, struct] of Object.entries(merged)) {
    const ids = new Set();
    let total = 0;
    (struct.units || []).forEach(u => (u.topics || []).forEach(tp => {
      assert.ok(tp.id && tp.title && tp.title.length > 3, key + ' topic shape: ' + JSON.stringify(tp).slice(0, 80));
      assert.ok(!ids.has(tp.id), key + ' duplicate topic id ' + tp.id);
      ids.add(tp.id);
      total += (tp.subtopics && tp.subtopics.length) ? tp.subtopics.length : 1; // engine counts leaves
    }));
    assert.ok(total > 0, key + ' has no topics');
    // simulate: complete first LEAF topic -> 1 completed, pct = round(100/total)
    const firstUnit = struct.units[0];
    const firstTopic = firstUnit.topics[0];
    const leafKey = (firstTopic.subtopics && firstTopic.subtopics.length)
      ? firstUnit.id + '/' + firstTopic.id + '/' + firstTopic.subtopics[0].id
      : firstUnit.id + '/' + firstTopic.id;
    C.setOfficialProgress(st, key, leafKey, 'completed', { topicTitle: firstTopic.title, unitTitle: firstUnit.title });
    const sum = C.officialProgressSummary(st, key, struct);
    assert.strictEqual(sum.completed, 1, key + ' completed count');
    assert.strictEqual(sum.total, total, key + ' total = leaf topics');
    assert.strictEqual(sum.completed + sum.inProgress + sum.remaining, sum.total, key + ' counts reconcile');
    assert.strictEqual(sum.pct, Math.round(100 / total), key + ' pct');
    // reset for next subject isolation check
    C.setOfficialProgress(st, key, leafKey, 'not-started', {});
  }
});

console.log(`\nAll ${passed} upgrade tests passed ✅`);
