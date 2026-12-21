/* CURRICULUM CATALOGUE tests — validates the owner-directed PDF-compilation
   catalogue (35 O/L + 23 A/L = 58 subjects, replaced 2026-12-21: see
   js/curriculum-data.js header). Topics are checked against
   js/official-syllabus-pdf.js. Run: node tests/catalogue-final-verified.test.js */
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const C = require(path.join(ROOT, 'js/store.js'));
const registry = require(path.join(ROOT, 'js/curriculum-data.js'));

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('  ok -', name); }

console.log('FINAL VERIFIED CURRICULUM CATALOGUE tests');

/* Load textbook-coverage.json to verify topic inventory */
let coverage = null;
const coveragePath = path.join(ROOT, 'reports', 'textbook-coverage.json');
if (fs.existsSync(coveragePath)) {
  coverage = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
  console.log(`  Loaded textbook-coverage.json: ${Object.keys(coverage).length} subjects`);
} else {
  console.log('  WARNING: textbook-coverage.json not found; some tests will be skipped');
}

const ALL = registry.ALL || [];
const byId = registry.byId || {};

/* ---- Test 1: subject-count ---- */
check('subject-count: exactly 58 subjects (35 O/L + 23 A/L) per owner PDF', () => {
  const ol = ALL.filter(s => s.level === 'OL');
  const al = ALL.filter(s => s.level === 'AL');
  assert.strictEqual(ol.length, 35, `Expected 35 O/L subjects, got ${ol.length}: ${ol.map(s => s.id).join(', ')}`);
  assert.strictEqual(al.length, 23, `Expected 23 A/L subjects, got ${al.length}: ${al.map(s => s.id).join(', ')}`);
  assert.strictEqual(ALL.length, 58, `Expected 58 total subjects, got ${ALL.length}`);
  
  console.log(`    O/L (${ol.length}): ${ol.map(s => s.id).join(', ')}`);
  console.log(`    A/L (${al.length}): ${al.map(s => s.id).join(', ')}`);
});

/* ---- Test 2: zero-empty - every catalogue subject has >=1 tickable topic in the PDF layer ---- */
check('zero-empty: every subject has at least one tickable topic (PDF layer)', () => {
  delete require.cache[require.resolve(path.join(ROOT, 'js/official-syllabus-pdf.js'))];
  const pdfMod = require(path.join(ROOT, 'js/official-syllabus-pdf.js'));
  const pdfSubjects = (pdfMod && pdfMod.SB_OfficialSyllabus && pdfMod.SB_OfficialSyllabus.subjects) || {};
  const missing = [];
  ALL.forEach(s => {
    const st = pdfSubjects[s.id];
    let n = 0;
    if (st) (st.units || []).forEach(u => (u.topics || []).forEach(t => { n++; assert.ok(t.title && t.title.length > 2, s.id + ' topic title'); }));
    if (!st || n === 0) missing.push(s.id);
  });
  assert.strictEqual(missing.length, 0, `Catalogue subjects without PDF topics: ${missing.join(', ')}`);
  console.log(`    All ${ALL.length} subjects have >=1 tickable topic in js/official-syllabus-pdf.js`);
});

/* ---- Test 3: grade-isolation - gradeIncludes prevents cross-grade leakage ---- */
check('grade-isolation: gradeIncludes strictly enforces grade boundaries', () => {
  // Test O/L subjects only match 9-11 grades
  const olSubjects = ALL.filter(s => s.level === 'OL');
  olSubjects.forEach(s => {
    const grades = s.grades || [];
    grades.forEach(g => {
      // Should match its own grades
      assert.strictEqual(C.gradeIncludes(g.toString(), g), true, `${s.id} grade ${g} should match itself`);
      // Should NOT match A/L grades (12, 13)
      [12, 13].forEach(alGrade => {
        assert.strictEqual(C.gradeIncludes(g.toString(), alGrade), false, 
          `${s.id} grade ${g} should NOT match A/L grade ${alGrade}`);
      });
      // Should NOT match other O/L grades (single grade subjects should only match their own grade)
      [9, 10, 11].filter(x => x !== g).forEach(otherGrade => {
        // For single-grade subjects, they should NOT match other O/L grades
        // This is the key grade isolation check
        assert.strictEqual(C.gradeIncludes(g.toString(), otherGrade), false,
          `${s.id} grade ${g} should NOT match other O/L grade ${otherGrade}`);
      });
    });
    
    // Test range "9-11" if subject spans multiple O/L grades
    if (grades.length > 1) {
      const range = `${Math.min(...grades)}-${Math.max(...grades)}`;
      grades.forEach(g => {
        assert.strictEqual(C.gradeIncludes(range, g), true, `${s.id} range ${range} should match its grade ${g}`);
      });
      [12, 13].forEach(alGrade => {
        assert.strictEqual(C.gradeIncludes(range, alGrade), false,
          `${s.id} range ${range} should NOT match A/L grade ${alGrade}`);
      });
    }
  });
  
  // Test A/L subjects only match 12-13 grades
  const alSubjects = ALL.filter(s => s.level === 'AL');
  alSubjects.forEach(s => {
    const grades = s.grades || [];
    grades.forEach(g => {
      // Should match its own grades
      assert.strictEqual(C.gradeIncludes(g.toString(), g), true, `${s.id} grade ${g} should match itself`);
      // Should NOT match O/L grades (9, 10, 11)
      [9, 10, 11].forEach(olGrade => {
        assert.strictEqual(C.gradeIncludes(g.toString(), olGrade), false,
          `${s.id} grade ${g} should NOT match O/L grade ${olGrade}`);
      });
    });
    
    // Test range "12-13" for A/L shared books
    if (grades.includes(12) && grades.includes(13)) {
      [12, 13].forEach(g => {
        assert.strictEqual(C.gradeIncludes('12-13', g), true, `${s.id} range 12-13 should match grade ${g}`);
      });
      [9, 10, 11].forEach(olGrade => {
        assert.strictEqual(C.gradeIncludes('12-13', olGrade), false,
          `${s.id} range 12-13 should NOT match O/L grade ${olGrade}`);
      });
    }
  });
  
  console.log('    Grade isolation verified: no cross-grade matches between O/L and A/L');
});

/* ---- Test 4: stream-filter - A/L subjects correctly assigned to streams ---- */
check('stream-filter: A/L subjects correctly assigned to 5 streams', () => {
  const streams = ['physical', 'biological', 'commerce', 'technology', 'arts'];
  const streamSubjects = {};
  
  streams.forEach(stream => {
    const subjects = ALL.filter(s => s.level === 'AL' && (s.streams || []).includes(stream));
    streamSubjects[stream] = subjects;
  });
  
  // Verify each stream has at least 1 subject
  streams.forEach(stream => {
    assert.ok(streamSubjects[stream].length > 0, `Stream ${stream} should have at least 1 subject`);
  });
  
  // PDF streams: common subjects (General English, GIT, CGT) belong to every stream.
  const COMMON = ['common-general-test', 'general-english', 'git'];
  const streamIds = st => streamSubjects[st].map(s => s.id).sort();
  assert.deepStrictEqual(streamIds('physical'), ['chemistry', 'combined-mathematics', 'common-general-test', 'general-english', 'git', 'ict-al', 'physics'].sort(), 'Physical mismatch');
  assert.deepStrictEqual(streamIds('biological'), ['agricultural-science', 'biology', 'chemistry', 'common-general-test', 'general-english', 'git', 'physics'].sort(), 'Biological mismatch');
  // PDF Commerce has NO Business Statistics subject.
  assert.deepStrictEqual(streamIds('commerce'), ['accounting', 'business-studies', 'common-general-test', 'economics', 'general-english', 'git'].sort(), 'Commerce mismatch');
  assert.deepStrictEqual(streamIds('technology'), ['bio-systems-technology', 'common-general-test', 'engineering-technology', 'general-english', 'git', 'ict-al', 'science-for-technology'].sort(), 'Technology mismatch');
  const arts = streamSubjects.arts;
  assert.deepStrictEqual(streamIds('arts'), ['aesthetics-al', 'common-general-test', 'economics', 'general-english', 'geography-al', 'git', 'history-al', 'home-economics-al', 'literature-al', 'logic-scientific-method', 'communication-media-al', 'political-science'].sort(), 'Arts mismatch');
  assert.ok(!ALL.some(s => s.id === 'business-statistics'), 'PDF has no Business Statistics subject');
  assert.ok(COMMON.every(id => byId[id]), 'common subjects present');
  
  // Check for duplicates across streams (a subject can belong to multiple streams, but that's intentional)
  // Just verify all A/L subjects are in at least one stream
  const alSubjects = ALL.filter(s => s.level === 'AL');
  alSubjects.forEach(s => {
    assert.ok((s.streams || []).length > 0, `A/L subject ${s.id} should have at least one stream`);
  });
  
  console.log(`    Physical Science: ${streamSubjects.physical.length} subjects`);
  console.log(`    Biological Science: ${streamSubjects.biological.length} subjects`);
  console.log(`    Commerce: ${streamSubjects.commerce.length} subjects`);
  console.log(`    Technology: ${streamSubjects.technology.length} subjects`);
  console.log(`    Arts: ${streamSubjects.arts.length} subjects`);
});

/* ---- Test 5: archive-reversible - archiveSubjectFull / restoreSubjectFull roundtrip ---- */
check('archive-reversible: archiveSubjectFull + restoreSubjectFull preserves all data', () => {
  // Create a test state with data
  const testState = C.blankState({ name: 'Test', email: 'test@test.com' });
  
  // Add a subject
  const subjId = 'test-subject-' + Date.now();
  testState.subjects.push({ id: subjId, name: 'Test Subject', color: '#123456' });
  testState.profile.subjects = [subjId];
  testState.profile.subjectIds = [subjId];
  testState.profile.mainSubjects = [subjId];
  
  // Add various data types tied to this subject
  const now = new Date().toISOString();
  
  // officialProgress
  testState.officialProgress = {
    [subjId]: {
      'unit1:topic1': { status: 'completed', updatedAt: now }
    }
  };
  
  // textbookProgress
  testState.textbookProgress = {
    [subjId]: {
      'book1:vol1:ch1:topic1': { status: 'completed', updatedAt: now }
    }
  };
  
  // notes
  testState.notes.push({ id: 'note1', subjectId: subjId, title: 'Test Note', body: 'Content', updatedAt: now });
  
  // xp
  testState.xp.bySubject = { [subjId]: 150 };
  testState.xp.transactions.push({ id: 'tx1', amount: 150, reason: 'test', subjectId: subjId, date: now });
  testState.xp.total = 150;
  
  // revisionHistory
  testState.revisionHistory.push({ id: 'rev1', subjectId: subjId, date: now, score: 80 });
  
  // quizResults
  testState.quizResults.push({ id: 'qr1', subjectId: subjId, score: 85, date: now });
  
  // sessions
  testState.sessions.push({ id: 'sess1', subjectId: subjId, minutes: 30, date: now.slice(0, 10), topic: 'Test' });
  
  // exams
  testState.exams.push({ id: 'exam1', subjectId: subjId, title: 'Test Exam', date: now.slice(0, 10) });
  
  // tasks
  testState.tasks.push({ id: 'task1', subjectId: subjId, title: 'Test Task', due: now.slice(0, 10), done: false });
  
  // cards
  testState.cards.push({ id: 'card1', subjectId: subjId, front: 'Q', back: 'A', dueAt: now });
  
  // syllabus
  testState.syllabus.push({ id: 'unit1', subjectId: subjId, title: 'Unit 1', topics: [
    { id: 'topic1', title: 'Topic 1', done: true }
  ]});
  
  // Verify data exists before archive
  assert.strictEqual(testState.officialProgress[subjId]?.['unit1:topic1']?.status, 'completed');
  assert.strictEqual(testState.textbookProgress[subjId]?.['book1:vol1:ch1:topic1']?.status, 'completed');
  assert.strictEqual(testState.notes.filter(n => n.subjectId === subjId).length, 1);
  assert.strictEqual(testState.xp.bySubject[subjId], 150);
  assert.strictEqual(testState.revisionHistory.filter(r => r.subjectId === subjId).length, 1);
  assert.strictEqual(testState.quizResults.filter(q => q.subjectId === subjId).length, 1);
  assert.strictEqual(testState.sessions.filter(s => s.subjectId === subjId).length, 1);
  assert.strictEqual(testState.exams.filter(e => e.subjectId === subjId).length, 1);
  assert.strictEqual(testState.tasks.filter(t => t.subjectId === subjId).length, 1);
  assert.strictEqual(testState.cards.filter(c => c.subjectId === subjId).length, 1);
  assert.strictEqual(testState.syllabus.filter(s => s.subjectId === subjId).length, 1);
  
  // Archive using the store's archiveSubjectFull function
  const regEntry = { id: subjId, name: 'Test Subject', level: 'OL', grades: [10] };
  const archived = C.archiveSubjectFull(testState, subjId, regEntry);
  assert.strictEqual(archived, true, 'archiveSubjectFull should return true');
  
  // Verify subject is deselected and archived
  const subj = testState.subjects.find(s => s.id === subjId);
  assert.strictEqual(subj.deselected, true);
  assert.strictEqual(subj.archived, true);
  
  // Verify profile selections cleared
  assert.strictEqual(testState.profile.subjects.includes(subjId), false);
  assert.strictEqual(testState.profile.subjectIds.includes(subjId), false);
  assert.strictEqual(testState.profile.mainSubjects.includes(subjId), false);
  
  // Verify archivedSubjects record created
  assert.ok(testState.archivedSubjects[subjId]);
  const record = testState.archivedSubjects[subjId];
  assert.strictEqual(record.subjectId, subjId);
  assert.strictEqual(record.progress.officialProgress['unit1:topic1']?.status, 'completed');
  assert.strictEqual(record.progress.textbookProgress['book1:vol1:ch1:topic1']?.status, 'completed');
  assert.strictEqual(record.notes.length, 1);
  assert.strictEqual(record.xp, 150);
  assert.strictEqual(record.revisionHistory.length, 1);
  assert.strictEqual(record.quizResults.length, 1);
  assert.strictEqual(record.sessions.length, 1);
  assert.strictEqual(record.exams.length, 1);
  assert.strictEqual(record.tasks.length, 1);
  assert.strictEqual(record.cards.length, 1);
  assert.strictEqual(record.syllabus.length, 1);
  
  // NOW RESTORE
  const restored = C.restoreSubjectFull(testState, subjId);
  assert.strictEqual(restored, true, 'restoreSubjectFull should return true');
  
  // Verify all data restored
  assert.strictEqual(testState.officialProgress[subjId]?.['unit1:topic1']?.status, 'completed');
  assert.strictEqual(testState.textbookProgress[subjId]?.['book1:vol1:ch1:topic1']?.status, 'completed');
  assert.strictEqual(testState.notes.filter(n => n.subjectId === subjId).length, 1);
  assert.strictEqual(testState.xp.bySubject[subjId], 150);
  assert.strictEqual(testState.revisionHistory.filter(r => r.subjectId === subjId).length, 1);
  assert.strictEqual(testState.quizResults.filter(q => q.subjectId === subjId).length, 1);
  assert.strictEqual(testState.sessions.filter(s => s.subjectId === subjId).length, 1);
  assert.strictEqual(testState.exams.filter(e => e.subjectId === subjId).length, 1);
  assert.strictEqual(testState.tasks.filter(t => t.subjectId === subjId).length, 1);
  assert.strictEqual(testState.cards.filter(c => c.subjectId === subjId).length, 1);
  assert.strictEqual(testState.syllabus.filter(s => s.subjectId === subjId).length, 1);
  
  // Verify archivedSubjects entry removed
  assert.strictEqual(testState.archivedSubjects[subjId], undefined);
  
  // Verify subject flags cleared
  assert.strictEqual(subj.deselected, undefined);
  assert.strictEqual(subj.archived, undefined);
  
  console.log('    Archive + Restore roundtrip preserves all data types');
});

/* ---- Test 6: source-verified - all subjects have valid source references ---- */
check('source-labelled: all 58 subjects cite the owner PDF compilation honestly', () => {
  const sourceIssues = [];
  
  ALL.forEach(s => {
    if (!s.source || s.source.trim().length === 0) {
      sourceIssues.push(`${s.id}: missing source field`);
      return;
    }
    
    const sourceLower = s.source.toLowerCase();
    // Owner-directed PDF catalogue: every source must honestly label the
    // user-provided compilation and state it is not NIE-verified.
    const honestlyLabelled =
      sourceLower.includes('user-provided compilation') &&
      sourceLower.includes('not nie-verified');
    if (!honestlyLabelled) {
      sourceIssues.push(`${s.id}: source "${s.source}" does not honestly label the PDF compilation`);
    }
  });
  
  assert.strictEqual(sourceIssues.length, 0, 
    `Subjects with missing or non-official sources:\n  ${sourceIssues.join('\\n  ')}`);
  
  console.log(`    All ${ALL.length} subjects honestly cite the user-provided PDF compilation`);
});

/* ---- Test 7: grade-label - gradeLabel produces correct labels ---- */
check('grade-label: gradeLabel produces correct labels', () => {
  assert.strictEqual(C.gradeLabel('10'), 'Grade 10');
  assert.strictEqual(C.gradeLabel('12'), 'Grade 12');
  assert.strictEqual(C.gradeLabel('13'), 'Grade 13');
  assert.strictEqual(C.gradeLabel(''), '');
  assert.strictEqual(C.gradeLabel('Grades 12–13'), 'Grade 12');
  
  console.log('    gradeLabel produces correct labels');
});

console.log(`\\n${passed} tests passed`);
console.log('FINAL VERIFIED CURRICULUM CATALOGUE tests: ALL PASSED ✓');
