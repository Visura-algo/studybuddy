/* StudyBuddy core-logic tests — run: node tests/core.test.js */
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/store.js');

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('  ok -', name); }

console.log('StudyBuddy core tests');

check('email validation', () => {
  assert.strictEqual(C.validEmail('a@b.com'), true);
  assert.strictEqual(C.validEmail('nope'), false);
  assert.strictEqual(C.validEmail(''), false);
});

check('password hash is deterministic and different per password', () => {
  assert.strictEqual(C.hashPassword('secret'), C.hashPassword('secret'));
  assert.notStrictEqual(C.hashPassword('secret'), C.hashPassword('other'));
});

check('blank state has all collections', () => {
  const s = C.blankState({ name: 'A', email: 'a@b.c' });
  ['subjects', 'syllabus', 'tasks', 'notes', 'cards', 'exams', 'mistakes', 'sessions'].forEach(k =>
    assert.ok(Array.isArray(s[k]), k));
  assert.strictEqual(s.profile.complete, false);
  assert.strictEqual(s.subjects.length, 5); // default subjects on new accounts
});

check('demo seed: counts, syllabus progress, analytics streak', () => {
  const now = new Date('2026-12-09T10:00:00');
  const s = C.seedDemo(now);
  assert.strictEqual(s.subjects.length, 5);
  assert.deepStrictEqual(s.subjects.map(x => x.name), ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'ICT']);
  assert.deepStrictEqual(C.blankState({ name: 'New', email: 'n@x.y' }).subjects.map(x => x.name),
    ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'ICT']);
  assert.strictEqual(s.cards.length, 6);
  const math = s.subjects.find(x => x.name === 'Mathematics');
  assert.deepStrictEqual(C.syllabusProgress(s, math.id), { done: 2, total: 3, pct: 67 });
  const a = C.computeAnalytics(s, now);
  assert.strictEqual(a.streak, 5);            // sessions on days 0,1,2,3,4 (gap at 5,6 has one)
  assert.strictEqual(a.totalMinutes, 180);    // 25+15+40+20+30+35+15
  assert.ok(a.dueCards >= 3);
  assert.strictEqual(a.openMistakes, 1);
  assert.strictEqual(a.last7.length, 7);
  assert.strictEqual(a.last7[6].minutes, 40); // today: 25 + 15
});

check('SRS grading: again / good / easy scheduling', () => {
  const now = new Date('2026-12-09T10:00:00');
  const base = { reps: 0, lapses: 0, interval: 0, ease: 250, dueAt: now.toISOString() };
  const again = C.srsGrade(base, 'again', now);
  assert.strictEqual(again.reps, 0); assert.strictEqual(again.lapses, 1);
  assert.ok(new Date(again.dueAt) > now && new Date(again.dueAt) <= new Date(now.getTime() + 11 * 60 * 1000));
  const g1 = C.srsGrade(base, 'good', now);
  assert.strictEqual(g1.interval, 1);
  const g2 = C.srsGrade(g1, 'good', now);
  assert.strictEqual(g2.interval, 3);
  const g3 = C.srsGrade(g2, 'good', now);
  assert.ok(g3.interval >= 7, 'interval grows with ease (got ' + g3.interval + ')');
  const easy = C.srsGrade(base, 'easy', now);
  assert.ok(easy.interval >= 4 && easy.ease > 250);
  assert.strictEqual(C.isDue(base, now), true);
  assert.strictEqual(C.isDue(g1, now), false);
});

check('quiz generation: correct answer present, 4 unique options', () => {
  const s = C.seedDemo(new Date());
  const quiz = C.generateQuiz(s.cards, 4, () => 0.42);
  assert.strictEqual(quiz.length, 4);
  quiz.forEach(q => {
    assert.strictEqual(q.options.length, 4);
    assert.strictEqual(new Set(q.options).size, 4);
    assert.strictEqual(q.options[q.answer], q.correct);
  });
});

check('text tools: summary + flashcards from text', () => {
  const text = 'Photosynthesis is the process by which plants make food. Chlorophyll is a green pigment. Plants need sunlight for photosynthesis.';
  const sum = C.summarizeText(text, 2);
  assert.ok(sum.includes('Photosynthesis'), sum);
  const cards = C.makeFlashcardsFromText(text, 'x');
  assert.ok(cards.length >= 2);
  assert.ok(cards[0].front.toLowerCase().includes('photosynthesis'));
});

check('AI tutor: topics, notes search, greeting, fallback', () => {
  const s = C.seedDemo(new Date('2026-12-09T10:00:00'));
  assert.ok(C.tutorAnswer('Explain photosynthesis please', s).includes('glucose'));
  assert.ok(C.tutorAnswer('What is the quadratic formula?', s).includes('discriminant'));
  assert.ok(C.tutorAnswer('hello', s).includes('Demo Student'));
  assert.ok(C.tutorAnswer('summarise my photosynthesis note', s).includes('Photosynthesis'));
  assert.ok(C.tutorAnswer('How do I remember better?', s).includes('flashcard'));
  assert.ok(C.tutorAnswer('quantum zebra flux', s).length > 40);
  // Expanded lessons (previously fell back with "don't have that topic")
  assert.ok(C.tutorAnswer('What is pH and indicators in chemistry?', s).includes('litmus') || C.tutorAnswer('What is pH?', s).toLowerCase().includes('ph'));
  assert.ok(C.tutorAnswer('Explain acids and bases', s).includes('7'));
  assert.ok(C.tutorAnswer('How does digestion work?', s).toLowerCase().includes('small intestine'));
  assert.ok(C.tutorAnswer('What is voltage?', s).includes('Ohm'));
  assert.ok(C.tutorAnswer('What is probability?', s).includes('outcomes'));
  // Flashcard search (CPU card exists in demo deck)
  const cpu = C.tutorAnswer('What does CPU stand for in ICT?', s);
  assert.ok(cpu.includes('Central Processing Unit'), cpu.slice(0, 120));
  // Numeric solvers
  assert.ok(C.tutorAnswer('What is 25% of 200?', s).includes('= 50'));
  assert.ok(C.tutorAnswer('A car travels 100 km in 2 hours, what is its speed?', s).includes('= 50'));
  // Fallback now lists real topics instead of a dead end
  assert.ok(C.tutorAnswer('quantum zebra flux', s).includes('Chemistry'));
  // Conversations: greeting-only, greeting+question, and follow-ups with context
  assert.ok(/StudyBuddy tutor/.test(C.tutorAnswer('Ayubowan', s)));
  assert.ok(/StudyBuddy tutor/.test(C.tutorAnswer('Vanakkam', s)));
  assert.ok(C.tutorAnswer('Hi, what is photosynthesis?', s).includes('glucose'));
  const fu1 = C.tutorAnswer('Give a simple example of that', s, 'What is photosynthesis?');
  assert.ok(/glucose|oxygen|sunlight/i.test(fu1) && !fu1.startsWith('Here are topics'), fu1.slice(0, 120));
  const fu2 = C.tutorAnswer('Explain that more simply', s, 'What is the quadratic formula?');
  assert.ok(fu2.includes('In simple words'), fu2.slice(0, 120));
});

check('export/import round-trip + invalid import rejected', () => {
  const s = C.seedDemo(new Date());
  const restored = C.importJSON(C.exportJSON(s));
  assert.strictEqual(restored.subjects.length, s.subjects.length);
  assert.strictEqual(restored.cards.length, s.cards.length);
  assert.throws(() => C.importJSON('{"nope":1}'), /Invalid/);
  assert.throws(() => C.importJSON('not json'));
});

check('ensureDefaultSubjects migrates older accounts without duplicating', () => {
  const old = C.blankState({ name: 'Old', email: 'o@x.y' }); old.subjects = [];
  assert.strictEqual(C.ensureDefaultSubjects(old), 5);
  assert.strictEqual(old.subjects.length, 5);
  assert.strictEqual(C.ensureDefaultSubjects(old), 0); // idempotent
  const custom = C.blankState({ name: 'C', email: 'c@x.y' });
  custom.subjects = [{ id: 'keep-me', name: 'Mathematics', color: '#123456' }, { id: 'p1', name: 'physics', color: '#abcdef' }];
  assert.strictEqual(C.ensureDefaultSubjects(custom), 3); // adds Biology, Chemistry, ICT only
  assert.strictEqual(custom.subjects[0].id, 'keep-me');
  assert.strictEqual(custom.subjects[0].color, '#123456'); // existing untouched
  assert.strictEqual(custom.subjects[1].color, '#abcdef');
});

check('task deadlines: optional, statuses, invalid dates never block creation', () => {
  assert.deepStrictEqual(C.normalizeDeadline('', ''), { date: '', time: '' });
  assert.deepStrictEqual(C.normalizeDeadline('2026-12-20', '14:30'), { date: '2026-12-20', time: '14:30' });
  assert.deepStrictEqual(C.normalizeDeadline('2026-13-40', '99:99'), { date: '', time: '' });
  assert.deepStrictEqual(C.normalizeDeadline('not-a-date', '08:00'), { date: '', time: '' });
  const today = '2026-12-10';
  assert.strictEqual(C.taskDeadlineStatus({ due: '', done: false }, today), 'none');
  assert.strictEqual(C.taskDeadlineStatus({ due: '2026-12-09', done: false }, today), 'overdue');
  assert.strictEqual(C.taskDeadlineStatus({ due: '2026-12-10', done: false }, today), 'due-today');
  assert.strictEqual(C.taskDeadlineStatus({ due: '2026-12-11', done: false }, today), 'upcoming');
  assert.strictEqual(C.taskDeadlineStatus({ due: '2026-12-01', done: true }, today), 'completed');
  // legacy tasks without dueTime field remain valid
  assert.strictEqual(C.taskDeadlineStatus({ due: '2026-12-10' }, today), 'due-today');
});

check('curriculum topic statuses: backward-compatible done sync + stats', () => {
  const legacy = { title: 'Old topic', done: true };
  assert.strictEqual(C.topicStatus(legacy), 'completed');
  assert.strictEqual(C.topicStatus({ title: 'New' }), 'not-started');
  const t = { title: 'X' };
  C.setTopicStatus(t, 'learning');
  assert.strictEqual(t.done, false); assert.ok(t.lastStudied);
  C.setTopicStatus(t, 'completed');
  assert.strictEqual(t.done, true);
  C.setTopicStatus(t, 'bogus');
  assert.strictEqual(t.status, 'completed'); // invalid ignored
  const st = C.blankState({ name: 'S', email: 's@x.y' });
  st.syllabus = [{ id: 'u1', subjectId: 's1', title: 'Unit', topics: [
    { id: '1', title: 'A', done: true },
    { id: '2', title: 'B', status: 'learning' },
    { id: '3', title: 'C', status: 'needs-revision', difficult: true },
    { id: '4', title: 'D' } ] }];
  assert.deepStrictEqual(C.computeTopicStats(st),
    { total: 4, completed: 1, learning: 1, notStarted: 1, needsRevision: 1, difficult: 1, pct: 25 });
});

check('cloud sanitiser strips manual Supabase URL/key from synced state', () => {
  const s = C.seedDemo(new Date());
  s.settings.supabaseUrl = 'https://xyz.supabase.co';
  s.settings.supabaseKey = 'eyJ-secret-looking';
  s.settings.aiApiKey = 'gsk-secret-looking';
  const clean = C.sanitizeForCloud(s);
  assert.strictEqual(clean.settings.supabaseUrl, '');
  assert.strictEqual(clean.settings.supabaseKey, '');
  assert.strictEqual(clean.settings.aiApiKey, ''); // AI key never leaves the device
  assert.strictEqual(s.settings.supabaseKey, 'eyJ-secret-looking'); // original untouched
  assert.strictEqual(clean.notes.length, s.notes.length);
});

check('daily quote: local-day key is stable all day and never repeats back-to-back', () => {
  assert.strictEqual(C.localDateKey(new Date(2026, 11, 10, 0, 1)), '2026-12-10');
  assert.strictEqual(C.localDateKey(new Date(2026, 11, 10, 23, 59)), '2026-12-10'); // local time, not UTC
  assert.strictEqual(C.localDateKey(new Date(2026, 0, 5, 9, 0)), '2026-01-05');
  const q1 = C.quoteForDateKey('2026-12-10');
  assert.deepStrictEqual(C.quoteForDateKey('2026-12-10'), q1); // same throughout the day
  let prev = null;
  for (let i = 0; i < 90; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i));
    const key = d.toISOString().slice(0, 10);
    const q = C.quoteForDateKey(key);
    assert.ok(C.QUOTES.some(x => x.id === q.id), key);
    if (prev) assert.notStrictEqual(q.id, prev, 'consecutive-day repeat at ' + key);
    prev = q.id;
  }
  const seen = new Set();
  for (let i = 0; i < C.QUOTES.length; i++) seen.add(C.quoteForDateKey(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)).id);
  assert.strictEqual(seen.size, C.QUOTES.length); // a full cycle visits every quote
});

check('quote persistence: manual pick survives the day, resets next day, invalid data falls back', () => {
  const today = '2026-12-10';
  const scheduled = C.resolveQuoteState(null, today);
  assert.strictEqual(scheduled.quoteId, C.quoteForDateKey(today).id);
  assert.strictEqual(scheduled.manual, false);
  assert.strictEqual(scheduled.rotationDate, today);
  // manual refresh: always different, keeps the day's rotation date, marks manual
  [0, 0.25, 0.5, 0.999].forEach(r => {
    const m = C.manualQuoteState(scheduled, today, () => r);
    assert.notStrictEqual(m.quoteId, scheduled.quoteId);
    assert.strictEqual(m.rotationDate, today);
    assert.strictEqual(m.manual, true);
    const kept = C.resolveQuoteState(m, today); // survives reloads within the day
    assert.strictEqual(kept.quoteId, m.quoteId);
    assert.strictEqual(kept.manual, true);
    assert.strictEqual(kept.text, (C.QUOTES.find(q => q.id === m.quoteId) || {}).text);
  });
  // next day: manual status resets to that day's scheduled quote
  const nextDay = C.resolveQuoteState(C.manualQuoteState(scheduled, today, () => 0), '2026-12-11');
  assert.strictEqual(nextDay.quoteId, C.quoteForDateKey('2026-12-11').id);
  assert.strictEqual(nextDay.manual, false);
  assert.strictEqual(nextDay.rotationDate, '2026-12-11');
  // invalid stored data never breaks resolution
  ['garbage', 42, {}, { quoteId: 'nope', rotationDate: today }, { quoteId: scheduled.quoteId }].forEach(bad => {
    const r = C.resolveQuoteState(bad, today);
    assert.strictEqual(r.quoteId, C.quoteForDateKey(today).id);
    assert.strictEqual(r.manual, false);
  });
  // nextQuote excludes the current quote for any random value
  assert.notStrictEqual(C.nextQuote(scheduled.quoteId, () => 0).id, scheduled.quoteId);
  assert.notStrictEqual(C.nextQuote(scheduled.quoteId, () => 0.99999).id, scheduled.quoteId);
});

check('quote library data: expandable, categorized, no invented authors', () => {
  const QUOTES = require('../js/quotes-data.js');
  assert.ok(Array.isArray(QUOTES) && QUOTES.length >= 60, 'library should hold 60+ quotes, got ' + QUOTES.length);
  const cats = ['Discipline', 'Consistency', 'Focus', 'Education', 'Success', 'Productivity', 'Personal Growth', 'Determination'];
  const ids = new Set(), counts = {};
  // Only well-documented attributions (plus our own originals) may carry a name.
  const allowedAuthors = new Set(['StudyBuddy', 'Vincent van Gogh', 'Isaac Newton', 'Nelson Mandela', 'B.B. King', 'Marie Curie', 'Michael Jordan', 'Seneca', 'Jim Ryun', 'Stephen King', 'Muhammad Ali', 'Helen Keller']);
  QUOTES.forEach(q => {
    assert.ok(q.id && !ids.has(q.id), 'duplicate/empty id ' + q.id); ids.add(q.id);
    assert.ok(typeof q.text === 'string' && q.text.trim().length >= 10, q.id);
    assert.ok(cats.includes(q.category), q.id + ' category ' + q.category);
    counts[q.category] = (counts[q.category] || 0) + 1;
    assert.ok((q.author || '') === '' || allowedAuthors.has(q.author), q.id + ' unexpected author ' + q.author);
    if (q.author === 'StudyBuddy') assert.strictEqual(q.source, 'Original', q.id);
  });
  cats.forEach(c => assert.ok(counts[c] >= 6, c + ' has only ' + counts[c]));
});

check('quote engine uses the full production library when loaded (js/quotes-data.js)', () => {
  globalThis.SB_QUOTES = require('../js/quotes-data.js');
  delete require.cache[require.resolve('../js/store.js')];
  const CP = require('../js/store.js');
  assert.strictEqual(CP.QUOTES.length, globalThis.SB_QUOTES.length);
  assert.ok(CP.QUOTES.length >= 60);
  let prev = null;
  for (let i = 0; i < 120; i++) {
    const key = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const q = CP.quoteForDateKey(key);
    if (prev) assert.notStrictEqual(q.id, prev, 'repeat at ' + key);
    prev = q.id;
  }
  const st = CP.resolveQuoteState(null, '2026-12-10');
  assert.ok(st.category && catsSafe(st), st.quoteId);
  function catsSafe(s) { return ['Discipline', 'Consistency', 'Focus', 'Education', 'Success', 'Productivity', 'Personal Growth', 'Determination'].includes(s.category); }
  delete globalThis.SB_QUOTES;
});

check('syllabus library: official NIE PDFs present with verified metadata', () => {
  const lib = require('../js/syllabus-data.js');
  assert.ok(lib && Array.isArray(lib.documents) && lib.documents.length >= 3);
  const subjects = lib.documents.map(d => d.subject).join(' | ');
  ['Combined Mathematics', 'Physics', 'ICT'].forEach(s => assert.ok(subjects.includes(s), subjects));
  lib.documents.forEach(d => {
    assert.strictEqual(d.status, 'available', d.id);
    assert.ok(/^https:\/\/(www\.)?nie\.lk\//.test(d.sourceUrl), d.id + ' source must be NIE');
    assert.ok(/2017/.test(d.version), d.id + ' version');
    assert.strictEqual(d.language, 'English', d.id);
    assert.ok(d.pages > 0 && d.retrieved && d.lastVerified, d.id);
    const file = path.join(__dirname, '..', d.file);
    assert.ok(fs.existsSync(file), d.id + ' file missing: ' + d.file);
    const head = fs.readFileSync(file).subarray(0, 4).toString('latin1');
    assert.strictEqual(head, '%PDF', d.id + ' is not a PDF');
    assert.ok(fs.statSync(file).size > 100000, d.id + ' suspiciously small');
  });
});

console.log(`\nAll ${passed} tests passed ✅`);
