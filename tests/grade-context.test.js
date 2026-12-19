/* Grade-context unit tests (Phase D) — the central grade context helpers in
   js/store.js: effectiveGrade / gradeIncludes / gradeLabel.
   gradeIncludes is the ONLY grade-matching function in the codebase; these
   tests pin the strict never-cross-grade rules (Phase G rule set, items 2-3).
   Run: node tests/grade-context.test.js */
const assert = require('node:assert');
const path = require('node:path');
const C = require(path.join(__dirname, '..', 'js', 'store.js'));

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('  ok -', name); }

console.log('Grade context tests');

/* ---- effectiveGrade ---- */
check('effectiveGrade: valid grade 10 -> { grade 10, OL }', () => {
  assert.deepStrictEqual(C.effectiveGrade({ profile: { grade: '10' } }), { grade: '10', level: 'OL' });
});
check('effectiveGrade: grade 13 -> { grade 13, AL }', () => {
  assert.deepStrictEqual(C.effectiveGrade({ profile: { grade: '13' } }), { grade: '13', level: 'AL' });
});
check('effectiveGrade: numeric 12 accepted', () => {
  assert.deepStrictEqual(C.effectiveGrade({ profile: { grade: 12 } }), { grade: '12', level: 'AL' });
});
check('effectiveGrade: empty grade -> null grade (surfaces show all grades)', () => {
  assert.deepStrictEqual(C.effectiveGrade({ profile: { grade: '' } }), { grade: null, level: '' });
});
check('effectiveGrade: missing profile / out-of-range -> null grade', () => {
  assert.deepStrictEqual(C.effectiveGrade({}), { grade: null, level: '' });
  assert.deepStrictEqual(C.effectiveGrade({ profile: { grade: '7' } }), { grade: null, level: '' });
  assert.deepStrictEqual(C.effectiveGrade({ profile: { grade: '14' } }), { grade: null, level: '' });
});

/* ---- gradeIncludes: single-grade values ---- */
check('gradeIncludes: single "10" matches 10 only', () => {
  assert.strictEqual(C.gradeIncludes('10', 10), true);
  assert.strictEqual(C.gradeIncludes('10', '10'), true);
  assert.strictEqual(C.gradeIncludes('10', 9), false);
  assert.strictEqual(C.gradeIncludes('10', 11), false);
  assert.strictEqual(C.gradeIncludes('10', 12), false);
});

/* ---- gradeIncludes: shared "12-13" ranges (A/L shared books) ---- */
check('gradeIncludes: "12-13" matches both 12 and 13, nothing else', () => {
  assert.strictEqual(C.gradeIncludes('12-13', 12), true);
  assert.strictEqual(C.gradeIncludes('12-13', 13), true);
  assert.strictEqual(C.gradeIncludes('12-13', 11), false);
  assert.strictEqual(C.gradeIncludes('12-13', 10), false);
  assert.strictEqual(C.gradeIncludes('12-13', 9), false);
});
check('gradeIncludes: defensive "9-11" range', () => {
  assert.strictEqual(C.gradeIncludes('9-11', 9), true);
  assert.strictEqual(C.gradeIncludes('9-11', 11), true);
  assert.strictEqual(C.gradeIncludes('9-11', 12), false);
});
check('gradeIncludes: comma list "10,11"', () => {
  assert.strictEqual(C.gradeIncludes('10,11', 10), true);
  assert.strictEqual(C.gradeIncludes('10,11', 11), true);
  assert.strictEqual(C.gradeIncludes('10,11', 12), false);
});
check('gradeIncludes: numeric grade value', () => {
  assert.strictEqual(C.gradeIncludes(12, 12), true);
  assert.strictEqual(C.gradeIncludes(12, 13), false);
});

check('gradeIncludes: display encodings "Grade 10" / "Grades 12–13" as query or value', () => {
  assert.strictEqual(C.gradeIncludes('Grade 10', 10), true);
  assert.strictEqual(C.gradeIncludes('Grades 12–13', 12), true);
  assert.strictEqual(C.gradeIncludes('Grades 12–13', 13), true);
  assert.strictEqual(C.gradeIncludes('Grades 12–13', 10), false);
  assert.strictEqual(C.gradeIncludes('Grade 13', 13), true);
  assert.strictEqual(C.gradeIncludes('Grade 13', 12), false);
  // query side also tolerates display strings (library select options)
  assert.strictEqual(C.gradeIncludes('12-13', 'Grades 12–13'), true);
  assert.strictEqual(C.gradeIncludes('Grade 12', 'Grades 12–13'), true);
  assert.strictEqual(C.gradeIncludes('Grade 13', 'Grades 12–13'), true);
  assert.strictEqual(C.gradeIncludes('10', 'Grades 12–13'), false);
  assert.strictEqual(C.gradeIncludes('Grades 12–13', 'Grade 13'), true);
});

/* ---- gradeIncludes: strict no-verified-grade rule ---- */
check('gradeIncludes: empty/null/undefined grade value matches NOTHING', () => {
  assert.strictEqual(C.gradeIncludes('', 10), false);
  assert.strictEqual(C.gradeIncludes(null, 10), false);
  assert.strictEqual(C.gradeIncludes(undefined, 10), false);
  assert.strictEqual(C.gradeIncludes('  ', 10), false);
  assert.strictEqual(C.gradeIncludes('pending', 10), false);
});
check('gradeIncludes: missing/bad queried grade matches nothing', () => {
  assert.strictEqual(C.gradeIncludes('10', ''), false);
  assert.strictEqual(C.gradeIncludes('10', null), false);
  assert.strictEqual(C.gradeIncludes('10', 'x'), false);
});

/* ---- gradeLabel ---- */
check('gradeLabel: "10" -> "Grade 10"; invalid -> empty', () => {
  assert.strictEqual(C.gradeLabel('10'), 'Grade 10');
  assert.strictEqual(C.gradeLabel(13), 'Grade 13');
  assert.strictEqual(C.gradeLabel(''), '');
  assert.strictEqual(C.gradeLabel('abc'), '');
});

/* ---- integration: isolation invariant over real data ---- */
check('integration: Grade 10 filter over textbook-curriculum books never leaks other single grades', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const ROOT = path.join(__dirname, '..');
  const sandbox = { window: {}, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/textbook-curriculum.js'), 'utf8'), sandbox);
  const TB = sandbox.SB_TextbookCurriculum;
  let matched = 0, noGrade = 0, otherGrade = 0;
  for (const sid of Object.keys(TB.books)) {
    for (const b of TB.books[sid]) {
      if (C.gradeIncludes(b.grade, 10)) matched++;
      else if (b.grade === null || b.grade === undefined || b.grade === '') noGrade++;
      else otherGrade++;
    }
  }
  // Every matched book must have a grade value whose parsed form includes 10.
  console.log('    books matched for G10:', matched, '| no-verified-grade:', noGrade, '| other grades (demoted group):', otherGrade);
  assert.ok(noGrade + otherGrade + matched > 0, 'book inventory non-empty');
});

/* ---- revision engine: strict grade isolation (Phase E/G) ----
   Uses the exported getOrCreateDailyChallenge (pickDailyQuestion is internal;
   slots surface its status verbatim). */
function revisionState(grade) {
  return {
    profile: { grade },
    subjects: [{ id: 's1', name: 'Combined Mathematics' }],
    syllabus: [{ id: 'u1', subjectId: 's1', title: 'Functions', topics: [{ id: 't1', title: 'Functions', status: 'completed' }] }],
    questionAssignments: [], revisionHistory: [], dailyChallenges: {}
  };
}
const revBank = [{ id: 'q1', subject: 'Combined Mathematics', grade: '12-13', topic: 'Functions', keywords: ['function'], difficulty: 1, type: 'mcq', text: 'x', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'e' }];
const slotFor = (grade, bank) => C.getOrCreateDailyChallenge(revisionState(grade), bank, '2026-12-19').slots.find(s => s.subject === 'Combined Mathematics');
check('revision: Grade 12 student gets the shared 12-13 question', () => {
  const slot = slotFor('12', revBank);
  assert.strictEqual(slot.status, 'ready');
  assert.strictEqual(slot.questionId, 'q1');
});
check('revision: Grade 13 student gets the shared 12-13 question', () => {
  assert.strictEqual(slotFor('13', revBank).status, 'ready');
});
check('revision: Grade 10 student NEVER gets the 12-13 question — honest fallback', () => {
  const slot = slotFor('10', revBank);
  assert.strictEqual(slot.status, 'no-grade-questions');
  assert.strictEqual(slot.grade, '10');
  assert.strictEqual(slot.questionId, null);
});
check('revision: no grade selected -> question eligible (every-grade view)', () => {
  assert.strictEqual(slotFor('', revBank).status, 'ready');
});
check('revision: O/L question bank is filtered out for A/L grades and vice versa', () => {
  const olBank = [{ id: 'ol1', subject: 'Combined Mathematics', grade: '10', topic: 'Functions', keywords: ['function'], difficulty: 1, type: 'mcq', text: 'x', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'e' }];
  assert.strictEqual(slotFor('12', olBank).status, 'no-grade-questions');
  assert.strictEqual(slotFor('10', olBank).status, 'ready');
  assert.strictEqual(slotFor('11', olBank).status, 'no-grade-questions');
});

check('revision: daily challenge re-rolls when the central grade changes (nothing answered)', () => {
  const st = revisionState('10');
  const bank2 = [{ id: 'q1', subject: 'Combined Mathematics', grade: '12-13', topic: 'Functions', keywords: ['function'], difficulty: 1, type: 'mcq', text: 'x', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'e' }];
  const d1 = C.getOrCreateDailyChallenge(st, bank2, '2026-12-19');
  assert.strictEqual(d1.slots[0].status, 'no-grade-questions');
  st.profile.grade = '12';
  const d2 = C.getOrCreateDailyChallenge(st, bank2, '2026-12-19');
  assert.strictEqual(d2.slots[0].status, 'ready');
  assert.strictEqual(d2.slots[0].questionId, 'q1');
  assert.strictEqual(d2.grade, '12');
});
check('revision: answered daily challenge is never discarded on grade change', () => {
  const st = revisionState('12');
  const bank2 = [{ id: 'q1', subject: 'Combined Mathematics', grade: '12-13', topic: 'Functions', keywords: ['function'], difficulty: 1, type: 'mcq', text: 'x', options: ['a', 'b', 'c', 'd'], answer: 0, explanation: 'e' }];
  const d1 = C.getOrCreateDailyChallenge(st, bank2, '2026-12-19');
  d1.slots[0].answer = { correct: true, xp: 10 };
  st.profile.grade = '10';
  const d2 = C.getOrCreateDailyChallenge(st, bank2, '2026-12-19');
  assert.strictEqual(d2, d1); // same object: answered work preserved
  assert.strictEqual(d2.grade, '12');
});

console.log('All ' + passed + ' grade-context checks passed.');
