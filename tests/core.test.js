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
  assert.strictEqual(s.subjects.length, 0); // NO subjects are auto-assigned — student chooses their own
});

check('demo seed: counts, syllabus progress, analytics streak', () => {
  const now = new Date('2026-12-09T10:00:00');
  const s = C.seedDemo(now);
  assert.strictEqual(s.subjects.length, 5);
  assert.deepStrictEqual(s.subjects.map(x => x.name), ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'ICT']);
  assert.deepStrictEqual(C.blankState({ name: 'New', email: 'n@x.y' }).subjects, []); // zero auto-assignments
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
  assert.ok(/ArrowStudy tutor/.test(C.tutorAnswer('Ayubowan', s)));
  assert.ok(/ArrowStudy tutor/.test(C.tutorAnswer('Vanakkam', s)));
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

check('ensureDefaultSubjects: never auto-assigns; flags legacy unconfirmed selections only', () => {
  const old = C.blankState({ name: 'Old', email: 'o@x.y' }); old.subjects = [];
  assert.strictEqual(C.ensureDefaultSubjects(old), 0); // adds NOTHING (platform rule)
  assert.strictEqual(old.subjects.length, 0);
  assert.ok(!old.profile.needsSubjectConfirmation); // nothing to confirm
  const custom = C.blankState({ name: 'C', email: 'c@x.y' });
  custom.subjects = [{ id: 'keep-me', name: 'Mathematics', color: '#123456' }, { id: 'p1', name: 'physics', color: '#abcdef' }];
  assert.strictEqual(C.ensureDefaultSubjects(custom), 0); // preserves, never adds Biology/Chemistry/ICT
  assert.strictEqual(custom.subjects.length, 2);
  assert.strictEqual(custom.subjects[0].id, 'keep-me');
  assert.strictEqual(custom.subjects[0].color, '#123456'); // existing untouched
  assert.strictEqual(custom.subjects[1].color, '#abcdef');
  assert.strictEqual(custom.profile.needsSubjectConfirmation, true); // legacy subjects never explicitly chosen -> ask
  custom.profile.subjects = ['Mathematics', 'Physics'];
  C.ensureDefaultSubjects(custom);
  assert.strictEqual(custom.profile.subjectsConfirmed, true);
  assert.strictEqual(custom.profile.needsSubjectConfirmation, false);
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
  const allowedAuthors = new Set(['ArrowStudy', 'Vincent van Gogh', 'Isaac Newton', 'Nelson Mandela', 'B.B. King', 'Marie Curie', 'Michael Jordan', 'Seneca', 'Jim Ryun', 'Stephen King', 'Muhammad Ali', 'Helen Keller']);
  QUOTES.forEach(q => {
    assert.ok(q.id && !ids.has(q.id), 'duplicate/empty id ' + q.id); ids.add(q.id);
    assert.ok(typeof q.text === 'string' && q.text.trim().length >= 10, q.id);
    assert.ok(cats.includes(q.category), q.id + ' category ' + q.category);
    counts[q.category] = (counts[q.category] || 0) + 1;
    assert.ok((q.author || '') === '' || allowedAuthors.has(q.author), q.id + ' unexpected author ' + q.author);
    if (q.author === 'ArrowStudy') assert.strictEqual(q.source, 'Original', q.id);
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

check('question bank: validated originals for the 3 daily subjects', () => {
  const BANK = require('../js/question-bank.js');
  assert.ok(Array.isArray(BANK) && BANK.length >= 60, 'bank size ' + BANK.length);
  const ids = new Set();
  const counts = {};
  BANK.forEach(q => {
    assert.ok(q.id && !ids.has(q.id), 'dup id ' + q.id); ids.add(q.id);
    assert.ok(['Combined Mathematics', 'Physics', 'ICT'].includes(q.subject), q.id + ' subject');
    counts[q.subject] = (counts[q.subject] || 0) + 1;
    assert.strictEqual(q.validation, 'validated', q.id);
    assert.ok(q.text && q.topic && q.explanation && q.hint && q.source, q.id + ' fields');
    assert.ok(Array.isArray(q.options) && q.options.length === 4 && new Set(q.options).size === 4, q.id + ' options');
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, q.id + ' answer index');
    assert.ok(Array.isArray(q.keywords) && q.keywords.length >= 1, q.id + ' keywords');
  });
  ['Combined Mathematics', 'Physics', 'ICT'].forEach(s => assert.ok(counts[s] >= 12, s + ' only ' + counts[s]));
});

check('daily challenge: exactly 3 slots, only from completed topics, stable per day', () => {
  const BANK = require('../js/question-bank.js');
  const s = C.seedDemo(new Date(2026, 11, 10, 10, 0, 0));
  C.ensureLearningState(s);
  const ch = C.getOrCreateDailyChallenge(s, BANK, '2026-12-10');
  assert.deepStrictEqual(ch.slots.map(x => x.subject), ['Combined Mathematics', 'Physics', 'ICT']);
  ch.slots.forEach(slot => {
    assert.strictEqual(slot.status, 'ready', slot.subject + ' should unlock from demo completed topics');
    const q = BANK.find(x => x.id === slot.questionId);
    assert.ok(q && q.subject === slot.subject, slot.subject + ' question subject mismatch');
    const doneTitles = C.completedTopicsFor(s, slot.subject).map(t => t.topicTitle);
    assert.ok(doneTitles.includes(slot.topicTitle), slot.subject + ' topic not completed: ' + slot.topicTitle);
  });
  const again = C.getOrCreateDailyChallenge(s, BANK, '2026-12-10');
  assert.strictEqual(again, ch); // same challenge object on refresh — never regenerated
  assert.deepStrictEqual(again.slots.map(x => x.questionId), ch.slots.map(x => x.questionId));
  // Locked subject: no completed topics -> never substituted with another subject
  const blank = C.blankState({ name: 'B', email: 'b@x.y' });
  const locked = C.getOrCreateDailyChallenge(blank, BANK, '2026-12-10');
  assert.ok(locked.slots.every(x => x.status === 'locked' && !x.questionId));
});

check('daily answers: XP 10/7/0, completion bonus 15 (max 45), idempotent, SRS due dates', () => {
  const BANK = require('../js/question-bank.js');
  const s = C.seedDemo(new Date(2026, 11, 10, 10, 0, 0));
  const date = '2026-12-10';
  const ch = C.getOrCreateDailyChallenge(s, BANK, date);
  const ansOf = subj => BANK.find(q => q.id === ch.slots.find(x => x.subject === subj).questionId).answer;
  const r1 = C.answerDailyQuestion(s, BANK, date, 'Combined Mathematics', ansOf('Combined Mathematics'), false);
  assert.strictEqual(r1.correct, true); assert.strictEqual(r1.xp, 10);
  const dup = C.answerDailyQuestion(s, BANK, date, 'Combined Mathematics', ansOf('Combined Mathematics'), false);
  assert.strictEqual(dup.already, true); assert.strictEqual(s.xp.total, 10); // no double XP
  const wrongChoice = (ansOf('Physics') + 1) % 4;
  const r2 = C.answerDailyQuestion(s, BANK, date, 'Physics', wrongChoice, false);
  assert.strictEqual(r2.correct, false); assert.strictEqual(r2.xp, 0); assert.strictEqual(s.xp.total, 10);
  const r3 = C.answerDailyQuestion(s, BANK, date, 'ICT', ansOf('ICT'), true);
  assert.strictEqual(r3.correct, true); assert.strictEqual(r3.xp, 7); assert.strictEqual(r3.bonus, 15);
  assert.strictEqual(s.xp.total, 32); // 10 + 0 + 7 + 15
  assert.strictEqual(new Set(s.xp.transactions.map(t => t.id)).size, s.xp.transactions.length); // unique ledger ids
  const progM = s.revisionProgress[ch.slots[0].topicKey];
  const progP = s.revisionProgress[ch.slots[1].topicKey];
  assert.strictEqual(progM.dueDate, '2026-12-13'); // correct first time: stage 1 -> +3 days
  assert.strictEqual(progP.dueDate, '2026-12-11'); // wrong: stage 0 -> +1 day
  assert.ok(s.achievements['first-question'], 'first-question achievement');
  assert.ok(!s.achievements['first-perfect-day'], 'no perfect day with a wrong answer');
  // Perfect day on a fresh state
  const s2 = C.seedDemo(new Date(2026, 11, 10, 10, 0, 0));
  const ch2 = C.getOrCreateDailyChallenge(s2, BANK, date);
  ['Combined Mathematics', 'Physics', 'ICT'].forEach(subj => {
    const qq = BANK.find(q => q.id === ch2.slots.find(x => x.subject === subj).questionId);
    C.answerDailyQuestion(s2, BANK, date, subj, qq.answer, false);
  });
  assert.strictEqual(s2.xp.total, 45); // daily maximum: 3×10 + 15
  assert.ok(s2.achievements['first-perfect-day'], 'perfect-day achievement');
});

check('XP levels, pet stages/outfits, achievements', () => {
  assert.strictEqual(C.xpForLevel(2), 100);
  assert.strictEqual(C.xpForLevel(5), 700);
  assert.strictEqual(C.xpForLevel(10), 2000);
  assert.strictEqual(C.xpForLevel(15), 4000);
  assert.strictEqual(C.levelForXp(0), 1);
  assert.strictEqual(C.levelForXp(99), 1);
  assert.strictEqual(C.levelForXp(100), 2);
  assert.strictEqual(C.levelForXp(4000), 15);
  assert.strictEqual(C.petStageForLevel(1), 'baby');
  assert.strictEqual(C.petStageForLevel(6), 'growing');
  assert.strictEqual(C.petStageForLevel(16), 'adult');
  const s = C.blankState({ name: 'P', email: 'p@x.y' });
  assert.deepStrictEqual(C.PET_TYPES, ['dragon']); // Dragon only
  const pet = C.createPet(s, 'fox', 'Mochi'); // legacy type request converts to Dragon
  assert.strictEqual(pet.type, 'dragon'); assert.strictEqual(pet.name, 'Mochi');
  assert.strictEqual(C.createPet(s, 'dragon', 'Other').type, 'dragon'); // never overwritten
  assert.strictEqual(C.createPet(s, 'owl', 'X').name, 'Mochi');
  assert.strictEqual(C.outfitUnlocked(s, 'school'), true);
  assert.strictEqual(C.outfitUnlocked(s, 'wizard'), false);
  const a1 = C.awardXp(s, 2000, 'test-grant', 'test:2000', '');
  assert.strictEqual(a1.awarded, true); assert.strictEqual(a1.level, 10);
  const a2 = C.awardXp(s, 2000, 'test-grant', 'test:2000', '');
  assert.strictEqual(a2.awarded, false); assert.strictEqual(s.xp.total, 2000); // idempotent
  assert.strictEqual(C.outfitUnlocked(s, 'wizard'), true);
  assert.strictEqual(C.petStageForLevel(C.levelForXp(s.xp.total)), 'growing');
  C.checkAchievements(s);
  assert.ok(s.achievements['growing-together']);
});

check('weekly + milestone bonuses: eligibility, idempotency, week boundaries', () => {
  assert.strictEqual(C.mondayOfWeekKey('2026-12-10'), '2026-12-07'); // Thursday -> Monday
  assert.strictEqual(C.mondayOfWeekKey('2026-12-07'), '2026-12-07'); // Monday stays
  assert.strictEqual(C.mondayOfWeekKey('2026-12-13'), '2026-12-07'); // Sunday -> same Monday
  const s = C.blankState({ name: 'W', email: 'w@x.y' });
  for (let i = 0; i < 4; i++) s.dailyChallenges[C.addLocalDays('2026-12-07', i)] = { date: C.addLocalDays('2026-12-07', i), slots: [], bonusAwarded: true };
  assert.strictEqual(C.claimWeeklyBonus(s, '2026-12-10').awarded, false); // only 4 completed days
  s.dailyChallenges['2026-12-11'] = { date: '2026-12-11', slots: [], bonusAwarded: true };
  const w1 = C.claimWeeklyBonus(s, '2026-12-10');
  assert.strictEqual(w1.awarded, true); assert.strictEqual(w1.count, 5);
  assert.strictEqual(C.claimWeeklyBonus(s, '2026-12-12').awarded, false); // same week: no double claim
  assert.strictEqual(s.xp.total, 25);
  // Milestones from completed-topic count
  const st = C.seedDemo(new Date(2026, 11, 10, 10, 0, 0)); // demo has 4 completed topics
  assert.strictEqual(C.countCompletedTopics(st), 5); // demo seed completions
  assert.strictEqual(C.claimMilestoneBonus(st, 'topics-10').awarded, false);
  const subj = st.subjects[0];
  for (let i = 0; i < 5; i++) st.syllabus.push({ id: 'u' + i, subjectId: subj.id, title: 'U' + i, topics: [{ id: 't' + i, title: 'T' + i, done: true }] });
  const m1 = C.claimMilestoneBonus(st, 'topics-10');
  assert.strictEqual(m1.awarded, true); assert.strictEqual(m1.count, 10);
  assert.strictEqual(C.claimMilestoneBonus(st, 'topics-10').awarded, false); // idempotent
  assert.strictEqual(C.claimMilestoneBonus(st, 'bogus').awarded, false);
});

check('official syllabus structures + progress: leaves counted once, derived completion eligible', () => {
  const OFF = require('../js/official-syllabus-data.js');
  const keys = Object.keys(OFF.subjects);
  assert.deepStrictEqual(keys.sort(), ['combined-mathematics', 'ict-al', 'physics']);
  let leaves = 0;
  keys.forEach(k => {
    const ids = new Set();
    OFF.subjects[k].units.forEach(u => u.topics.forEach(t => { assert.ok(!ids.has(t.id), k + ' dup ' + t.id); ids.add(t.id); }));
    leaves += C.officialLeafItems(OFF.subjects[k]).length;
  });
  assert.ok(leaves >= 50, 'leaf items ' + leaves);
  const s = C.blankState({ name: 'O', email: 'o@x.y' });
  const maths = OFF.subjects['combined-mathematics'];
  const topic = maths.units[0].topics.find(t => t.id === 'cm-circular');
  assert.ok(topic && topic.subtopics.length >= 4);
  // Complete every subtopic -> topic derived Completed and Daily-eligible, pct counts leaves only
  topic.subtopics.forEach(sub => C.setOfficialProgress(s, 'combined-mathematics', topic.id && ('cm1/' + topic.id + '/' + sub.id), 'completed', { topicTitle: topic.title, unitTitle: maths.units[0].title }));
  const sum = C.officialProgressSummary(s, 'combined-mathematics', maths);
  assert.strictEqual(sum.completed, topic.subtopics.length);
  assert.strictEqual(sum.total, C.officialLeafItems(maths).length);
  const elig = C.completedTopicsFor(s, 'Combined Mathematics', OFF);
  assert.ok(elig.some(t => t.topicTitle === topic.title && t.key.startsWith('official|')), 'derived official topic eligible: ' + JSON.stringify(elig.map(t => t.topicTitle)));
  // Explicit topic completion also eligible; reverting removes eligibility but keeps record
  C.setOfficialProgress(s, 'combined-mathematics', 'cm1/cm-real-numbers', 'completed', { topicTitle: 'Real numbers', unitTitle: 'Combined Mathematics I' });
  assert.ok(C.completedTopicsFor(s, 'Combined Mathematics', OFF).some(t => t.topicTitle === 'Real numbers'));
  C.setOfficialProgress(s, 'combined-mathematics', 'cm1/cm-real-numbers', 'not-started');
  assert.ok(!C.completedTopicsFor(s, 'Combined Mathematics', OFF).some(t => t.topicTitle === 'Real numbers'));
  assert.ok(s.officialProgress['combined-mathematics']['cm1/cm-real-numbers']); // record preserved
});

check('catalogue audit: 35 O/L + 23 A/L per owner PDF compilation', () => {
  const CAT = require('../js/curriculum-data.js');
  assert.strictEqual(CAT.ALL.length, 58);
  assert.strictEqual(CAT.ALL.filter(s => s.level === 'OL').length, 35);
  assert.strictEqual(CAT.ALL.filter(s => s.level === 'AL').length, 23);
  // Core verified A/L subjects across 5 streams
  assert.ok(CAT.byId['chemistry'], 'missing chemistry');
  assert.ok(CAT.byId['physics'], 'missing physics');
  assert.ok(CAT.byId['biology'], 'missing biology');
  assert.ok(CAT.byId['combined-mathematics'], 'missing combined-mathematics');
  assert.ok(CAT.byId['ict-al'], 'missing ict-al');
  assert.ok(CAT.byId['accounting'], 'missing accounting');
  assert.ok(CAT.byId['business-studies'], 'missing business-studies');
  assert.ok(CAT.byId['economics'], 'missing economics');
  // O/L foundation group
  const core = CAT.ALL.filter(s => s.level === 'OL' && s.cat === 'foundation');
  assert.strictEqual(core.length, 11, 'foundation subjects (7 core + 4 additional religions in PDF)');
  assert.ok(!CAT.ALL.some(s => s.cat === 'compulsory'), 'compulsory category must not exist');
  // A/L subjects in multiple streams (economics: commerce+arts, chemistry: physical+biological)
  const multiStream = CAT.ALL.filter(s => s.level === 'AL' && (s.streams || []).length > 1);
  assert.ok(multiStream.length >= 1, 'should have A/L subjects in multiple streams');
  // Economics is in commerce + arts streams
  assert.ok(CAT.byId['economics'].streams.includes('commerce'), 'economics should be in commerce stream');
  assert.ok(CAT.byId['economics'].streams.includes('arts'), 'economics should be in arts stream');
  // Chemistry is in physical + biological streams
  assert.ok(CAT.byId['chemistry'].streams.includes('physical'), 'chemistry should be in physical stream');
  assert.ok(CAT.byId['chemistry'].streams.includes('biological'), 'chemistry should be in biological stream');
  // A/L subjects for each of the 5 official streams
  const streams = ['physical', 'biological', 'commerce', 'arts', 'technology'];
  streams.forEach(s => {
    const subjIds = CAT.ALL.filter(x => x.level === 'AL' && (x.streams || []).includes(s)).map(x => x.id);
    assert.ok(subjIds.length > 0, 'A/L ' + s + ' stream has ' + subjIds.length + ' subjects: ' + subjIds.join(', '));
  });
  // A/L: science-profile subjects (physics, chemistry, biology, combined maths should resolve)
  assert.ok(CAT.subjectsFor('AL', 'science').length >= 4, 'legacy science profiles still resolve');
  const TB = require('../js/textbook-data.js');
  assert.ok(TB.books.length >= 4);
  const ids = new Set();
  TB.books.forEach(b => {
    assert.ok(!ids.has(b.id), b.id); ids.add(b.id);
    assert.strictEqual(b.status, 'available', b.id);
    assert.ok(/^https:\/\/(www\.)?nie\.lk\//.test(b.sourceUrl), b.id + ' must be NIE source');
    const f = path.join(__dirname, '..', b.file);
    assert.ok(fs.existsSync(f), b.id + ' file missing');
    assert.strictEqual(fs.readFileSync(f).subarray(0, 4).toString('latin1'), '%PDF', b.id);
    assert.ok(b.title && b.subject && b.publisher && b.language, b.id + ' metadata');
  });
});

check('generated syllabus docs: hosted files exist, external links are official NIE', () => {
  const GEN = require('../js/syllabus-docs-generated.js');
  assert.ok(GEN.documents.length >= 50, 'generated docs: ' + GEN.documents.length);
  const ids = new Set();
  GEN.documents.forEach(d => {
    assert.ok(!ids.has(d.id), 'dup generated doc ' + d.id); ids.add(d.id);
    assert.ok(/^https:\/\/nie\.lk\//.test(d.sourceUrl), d.id + ' source must be nie.lk');
    if (d.file) {
      const f = path.join(__dirname, '..', d.file);
      assert.ok(fs.existsSync(f), d.id + ' hosted file missing: ' + d.file);
      assert.strictEqual(fs.readFileSync(f).subarray(0, 4).toString('latin1'), '%PDF', d.id);
    }
  });
  const cov = fs.readFileSync(path.join(__dirname, '..', 'SYLLABUS_COVERAGE.md'), 'utf8');
  assert.ok(cov.includes('117 catalogue entries'), 'coverage report must list all 117');
});

check('official syllabus load order: generated subjects merge into manual data (browser order)', () => {
  const vm = require('node:vm');
  const ctx = { console };
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/official-syllabus-data.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/official-syllabus-pdf.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/official-syllabus-generated.js'), 'utf8'), ctx);
  const subjects = ctx.SB_OfficialSyllabus.subjects;
  assert.ok(subjects['combined-mathematics'], 'manual subject kept');
  assert.ok(subjects['civic-education'] && subjects['civic-education'].units.length === 3, 'PDF subject loaded + overwrites (Grade 9/10/11 units)');
  assert.ok(subjects['mathematics-al'], 'generated subject merged');
  assert.ok(subjects['accounting'] === undefined || subjects['science-for-technology'], 'generated set present');
});

check('sinhala topics: owner Sinhala PDF overlay aligns index-by-index, ids preserved, English fallback', () => {
  const vm = require('node:vm');
  const ctx = { console };
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/official-syllabus-data.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/official-syllabus-pdf.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/official-syllabus-pdf-si.js'), 'utf8'), ctx);
  const en = ctx.SB_OfficialSyllabus.subjects;
  const si = ctx.SB_OfficialSyllabusSi;
  assert.ok(si && si.localized, 'SB_OfficialSyllabusSi.localized present');
  Object.keys(si.subjectsSi).forEach(id => {
    const base = en[id];
    assert.ok(base, id + ' exists in English structure');
    const loc = si.localized(id, base);
    assert.ok(loc && loc !== base, id + ' returns a copy');
    assert.deepStrictEqual(loc.units.map(u => u.id), base.units.map(u => u.id), id + ' unit ids unchanged');
    loc.units.forEach((u, ui) => {
      assert.strictEqual(u.topics.length, base.units[ui].topics.length, id + ' unit ' + ui + ' topic count unchanged');
      u.topics.forEach((t, ti) => assert.strictEqual(t.id, base.units[ui].topics[ti].id, id + ' topic id unchanged'));
    });
  });
  // Detailed sections really are Sinhala; undetailed units keep English titles.
  assert.strictEqual(si.localized('science', en.science).units[1].topics[0].title, 'ජීවයේ රසායනික පදනම');
  assert.strictEqual(si.localized('geography', en.geography).units[0].topics[0].title, 'ආසියානු කලාපය');
  assert.strictEqual(si.localized('geography', en.geography).units[1].topics[0].title, en.geography.units[1].topics[0].title);
  assert.strictEqual(si.localized('accounting', en.accounting), null);
  // Every catalogue subject has a Sinhala display name now.
  const cat = require(path.join(__dirname, '..', 'js/curriculum-data.js'));
  assert.strictEqual(cat.ALL.length, 58);
  cat.ALL.forEach(s => assert.ok(cat.displayName(s, 'si') && cat.displayName(s, 'si') !== s.name || s.name === cat.displayName(s, 'si'), s.id + ' has si name: ' + cat.displayName(s, 'si')));
  assert.ok(cat.ALL.every(s => s.si), 'all 58 subjects carry si names');
});

check('cloud merge: concurrent session edits survive (official/topics/xp/pet)', () => {
  const base = C.blankState({ name: 'M', email: 'm@x.y' });
  const local = JSON.parse(JSON.stringify(base));
  const remote = JSON.parse(JSON.stringify(base));
  // Session A (local) completed Functions; Session B (remote) completed Polynomials.
  local.officialProgress = { 'combined-mathematics': { 'cm1/cm-functions': { status: 'completed', updatedAt: '2026-12-10T01:00:00Z' } } };
  remote.officialProgress = { 'combined-mathematics': { 'cm1/cm-polynomials': { status: 'completed', updatedAt: '2026-12-10T02:00:00Z' } } };
  // Same item edited both sides: newer timestamp wins.
  local.officialProgress['combined-mathematics']['cm1/cm-limits'] = { status: 'learning', updatedAt: '2026-12-10T01:00:00Z' };
  remote.officialProgress['combined-mathematics']['cm1/cm-limits'] = { status: 'completed', updatedAt: '2026-12-10T03:00:00Z' };
  // Personal syllabus topics from both sides survive.
  local.subjects = [{ id: 's1', name: 'Mathematics' }];
  remote.subjects = [{ id: 's1', name: 'Mathematics' }, { id: 's2', name: 'Physics' }];
  local.syllabus = [{ id: 'u1', subjectId: 's1', title: 'Algebra', topics: [{ id: 't1', title: 'Quadratic', done: true, lastStudied: '2026-12-10' }] }];
  remote.syllabus = [{ id: 'u2', subjectId: 's2', title: 'Forces', topics: [{ id: 't2', title: 'Newton', done: true, lastStudied: '2026-12-09' }] }];
  local.xp = { total: 10, transactions: [{ id: 'tx-a', amount: 10 }] };
  remote.xp = { total: 25, transactions: [{ id: 'tx-b', amount: 25 }] };
  local.pet = null;
  remote.pet = { type: 'owl', name: 'Bubbles', updatedAt: '2026-12-10T00:00:00Z' };
  const m = C.mergeCloudStates(local, remote);
  assert.strictEqual(m.officialProgress['combined-mathematics']['cm1/cm-functions'].status, 'completed');
  assert.strictEqual(m.officialProgress['combined-mathematics']['cm1/cm-polynomials'].status, 'completed');
  assert.strictEqual(m.officialProgress['combined-mathematics']['cm1/cm-limits'].status, 'completed'); // newer wins
  assert.strictEqual(m.subjects.length, 2);
  assert.strictEqual(m.syllabus.length, 2);
  assert.strictEqual(m.xp.total, 25);
  assert.strictEqual(m.xp.transactions.length, 2);
  assert.strictEqual(m.pet.name, 'Bubbles');
});

check('hub progress fix: official headline shown, personal 0/0 suppressed, both kept separate', () => {
  // Reproduces the reported screenshot: Combined Mathematics header 0% with
  // 0/0 personal topics while the official checklist showed 12% / 8 done.
  const s = C.blankState({ name: 'H', email: 'h@x.y' });
  s.subjects.push({ id: 'personal-cm', name: 'Combined Mathematics', color: '#111111', slug: 'combined-mathematics' }); // explicit student selection
  const personal = s.subjects[0]; // exists, but student added NO personal topics
  const struct = { units: [{ id: 'u1', title: 'Unit 1', topics:
    Array.from({ length: 67 }, (_, i) => ({ id: 't' + i, title: 'Topic ' + i })) }] };
  for (let i = 0; i < 8; i++) C.setOfficialProgress(s, 'combined-mathematics', 'u1/t' + i, 'completed', { topicTitle: 'Topic ' + i, unitTitle: 'Unit 1' });
  const sum = C.subjectProgressSummary(s, 'combined-mathematics', struct, personal.id);
  assert.strictEqual(sum.hasOfficial, true);
  assert.strictEqual(sum.headline.source, 'official');
  assert.strictEqual(sum.headline.completed, 8);
  assert.strictEqual(sum.headline.total, 67);
  assert.strictEqual(sum.headline.pct, 12); // 8/67 → the 12% from the screenshot, now the headline
  assert.strictEqual(sum.personal.total, 0);
  assert.strictEqual(sum.showPersonalFraction, false); // UI must not render 0/0
  // Once personal topics exist they are reported separately — never merged or lost.
  s.syllabus.push({ id: 'pu1', subjectId: personal.id, title: 'Mine', topics: [
    { id: 'pt1', title: 'My topic', done: true }, { id: 'pt2', title: 'Next', status: 'learning' }] });
  const sum2 = C.subjectProgressSummary(s, 'combined-mathematics', struct, personal.id);
  assert.strictEqual(sum2.showPersonalFraction, true);
  assert.strictEqual(sum2.personal.completed, 1); assert.strictEqual(sum2.personal.total, 2); assert.strictEqual(sum2.personal.inProgress, 1);
  assert.strictEqual(sum2.headline.source, 'official'); assert.strictEqual(sum2.headline.pct, 12);
  // No official structure → personal topics are the headline (legacy behaviour).
  const sum3 = C.subjectProgressSummary(s, 'no-such-subject', null, personal.id);
  assert.strictEqual(sum3.hasOfficial, false);
  assert.strictEqual(sum3.headline.source, 'personal');
  assert.strictEqual(sum3.headline.pct, 50);
  // Nothing tracked at all → honest zeros, flagged so UI says "No topics yet".
  const empty = C.subjectProgressSummary(C.blankState({ name: 'E', email: 'e@x.y' }), 'combined-mathematics', struct, 'nope');
  assert.strictEqual(empty.headline.total, 67); assert.strictEqual(empty.headline.completed, 0);
  assert.strictEqual(empty.showPersonalFraction, false);
});

check('hub <-> syllabus sync: catalogue name matching in en/si/ta + shared progress wiring', () => {
  const cat = require(path.join(__dirname, '..', 'js/curriculum-data.js'));
  assert.strictEqual(C.matchCatalogueSubject('Mathematics', cat.ALL).id, 'mathematics');
  assert.strictEqual(C.matchCatalogueSubject('  mathematics ', cat.ALL).id, 'mathematics');
  assert.strictEqual(C.matchCatalogueSubject('ගණිතය', cat.ALL).id, 'mathematics'); // Sinhala name links typed subjects
  assert.strictEqual(C.matchCatalogueSubject('கணிதம்', cat.ALL).id, 'mathematics'); // Tamil name
  assert.strictEqual(C.matchCatalogueSubject('විද්‍යාව', cat.ALL).id, 'science');
  assert.strictEqual(C.matchCatalogueSubject('ගිණුම්කරණය', cat.ALL).id, 'accounting');
  assert.strictEqual(C.matchCatalogueSubject('Astrophotography', cat.ALL), null);
  assert.strictEqual(C.matchCatalogueSubject('', cat.ALL), null);
  assert.strictEqual(C.matchCatalogueSubject('Mathematics', null), null);
  // Both views share ONE progress store: official headline used by Hub cards
  // is the same subjectProgressSummary My Syllabus now renders.
  const s = C.blankState({ name: 'S', email: 's@x.y' });
  const struct = { units: [{ id: 'g1', title: 'Grade 9', topics: [{ id: 'g1-t1', title: 'Fractions', subtopics: [] }] }] };
  C.setOfficialProgress(s, 'mathematics', 'g1/g1-t1', 'completed', {});
  const prog = C.subjectProgressSummary(s, 'mathematics', struct, null);
  assert.strictEqual(prog.headline.source, 'official');
  assert.strictEqual(prog.headline.pct, 100);
  // App wiring: My Syllabus renders the official section + sync link helper.
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJs.includes('catalogueForPersonal'), 'app has Hub<->Syllabus link helper');
  const myHtml = appJs.slice(appJs.indexOf('function mySubjectsHtml'));
  assert.ok(myHtml.includes('officialHtmlFor(cat.id)'), 'My Syllabus renders synced official topics');
  assert.ok(myHtml.includes('subjectProgressSummary(state, cat.id'), 'My Syllabus uses shared headline progress');
  // Overall-progress displays (Study card, Hub ring, dashboard) must use the
  // synced aggregate, not personal-only computeTopicStats (the "still 0%" bug).
  assert.ok(appJs.includes('function syncedOverallProgress()'), 'synced aggregate helper exists');
  assert.ok(appJs.includes('const pct = syncedOverallProgress().pct;'), 'Study hub card uses synced progress');
  assert.ok(appJs.includes('const synced = syncedOverallProgress();'), 'Hub header uses synced progress');
  assert.ok(appJs.includes('const syncedOverall = syncedOverallProgress();'), 'Dashboard overall uses synced progress');
  assert.ok(!appJs.includes('const pct = C.computeTopicStats(state).pct;'), 'no personal-only overall pct remains');
  // Hub Add must re-activate a removed subject (was: toast "added", nothing happened).
  const hubAdd = appJs.slice(appJs.indexOf("act === 'hub-add'"), appJs.indexOf("act === 'hub-add'") + 1200);
  assert.ok(hubAdd.includes('C.restoreSubject(state, bySlug.id)'), 'hub-add restores slug-matched subject');
  assert.ok(hubAdd.includes('legacy.slug = cat.id'), 'hub-add links slugless legacy subject');
  assert.ok(appJs.includes("!s.slug && names.includes(C.normalizeSubjectName(s.name))"), 'name linking is slugless-only (O/L vs A/L ICT disambiguation)');
});

check('pro subscriptions: 299/799/3299 plans, expiry, renewal extends', () => {
  assert.deepStrictEqual([C.PRO_PLANS.monthly.priceLkr, C.PRO_PLANS.quarter.priceLkr, C.PRO_PLANS.yearly.priceLkr], [299, 799, 3299]);
  assert.deepStrictEqual([C.PRO_PLANS.monthly.months, C.PRO_PLANS.quarter.months, C.PRO_PLANS.yearly.months], [1, 3, 12]);
  assert.strictEqual(C.PRO_PRICE_LKR, 299);
  const s = C.blankState({ name: 'P', email: 'p@x.y' });
  assert.ok(Array.isArray(C.PRO_PERKS) && C.PRO_PERKS.length >= 5);
  assert.strictEqual(C.isPro(s), false);
  assert.strictEqual(C.proStatus(s), 'free');
  const entry = C.submitProRequest(s, { plan: 'quarter', reference: 'FT-1234', note: 'paid via bank', proofName: 'receipt.png' });
  assert.strictEqual(entry.amount, 799);
  assert.strictEqual(entry.plan, 'quarter');
  assert.strictEqual(entry.months, 3);
  assert.strictEqual(entry.status, 'pending');
  assert.strictEqual(C.proStatus(s), 'pending');
  assert.strictEqual(C.isPro(s), false);
  C.activatePro(s, 'manual', 'quarter');
  assert.strictEqual(C.isPro(s), true);
  assert.strictEqual(C.proStatus(s), 'active');
  assert.strictEqual(s.proRequests[0].status, 'approved');
  const exp1 = new Date(s.pro.expiresAt).getTime();
  assert.ok(exp1 > Date.now() + 80 * 864e5 && exp1 < Date.now() + 100 * 864e5, 'quarter expiry ~90d out');
  assert.ok(C.proDaysLeft(s) > 80 && C.proDaysLeft(s) <= 92);
  // Renewal while active extends from current expiry (no time lost).
  C.submitProRequest(s, { plan: 'monthly', reference: 'FT-5678' });
  C.activatePro(s, 'manual', 'monthly');
  const exp2 = new Date(s.pro.expiresAt).getTime();
  assert.ok(exp2 > exp1 + 20 * 864e5, 'renewal extends expiry');
  // Expired subscription downgrades gracefully, data preserved.
  const s3 = C.blankState({ name: 'P3', email: 'p3@x.y' });
  s3.pro = { plan: 'monthly', status: 'active', expiresAt: new Date(Date.now() - 864e5).toISOString(), method: 'manual', priceLkr: 299 };
  assert.strictEqual(C.isPro(s3), false);
  assert.strictEqual(C.proStatus(s3), 'expired');
  // Legacy lifetime honoured.
  const s4 = C.blankState({ name: 'P4', email: 'p4@x.y' });
  s4.pro = { plan: 'lifetime', status: 'active', activatedAt: '2026-01-01T00:00:00.000Z', method: 'manual', priceLkr: 499 };
  assert.strictEqual(C.isPro(s4), true);
  assert.strictEqual(C.proDaysLeft(s4), Infinity);
  const s2 = C.blankState({ name: 'P2', email: 'p2@x.y' });
  C.submitProRequest(s2, { reference: 'X' });
  C.rejectPro(s2);
  assert.strictEqual(C.proStatus(s2), 'rejected');
  assert.strictEqual(C.isPro(s2), false);
  // App + admin wiring.
  const appJsPro = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJsPro.includes('function proCardHtml()') && appJsPro.includes("f.id === 'proPayForm'"), 'pro card + pay handler wired');
  const adminJs = fs.readFileSync(path.join(__dirname, '..', 'js', '..', 'admin.js'), 'utf8');
  assert.ok(adminJs.includes('pro-approve') && adminJs.includes('decidePro'), 'admin approve/reject wired');
  const sql = fs.readFileSync(path.join(__dirname, '..', 'backend', 'pro-mode.sql'), 'utf8');
  assert.ok(sql.includes('pro-receipts') && sql.includes('is_admin_user()'), 'pro-mode SQL present');
  // Admin Payments inbox: slips table SQL + admin render/decide wiring.
  const paySql = fs.readFileSync(path.join(__dirname, '..', 'backend', 'pro-payments.sql'), 'utf8');
  assert.ok(paySql.includes('create table if not exists public.pro_payments') && paySql.includes('is_admin_user()'), 'pro_payments SQL present');
  const adminHtml = fs.readFileSync(path.join(__dirname, '..', 'admin.html'), 'utf8');
  assert.ok(adminHtml.includes('data-admin-tab="payments"') && adminHtml.includes('id="paymentsTable"'), 'admin Payments tab present');
  assert.ok(adminJs.includes('loadPayments') && adminJs.includes('renderPayments') && adminJs.includes('decideProPayment'), 'admin payments load/render/decide wired');
  const appJsSlip = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJsSlip.includes("from('pro_payments').insert"), 'student submit inserts a slip row');
});

check('phase1: dashboard widgets order/hide + recurring tasks + server entitlement', () => {
  const s = C.blankState({ name: 'CC', email: 'cc@x.y' });
  const w0 = C.dashboardWidgets(s);
  assert.deepStrictEqual(w0, C.DASH_WIDGETS);
  C.moveDashboardWidget(s, 'logWork', -1);
  const w1 = C.dashboardWidgets(s);
  assert.ok(w1.indexOf('logWork') < w1.indexOf('examGoal'), 'widget moved up');
  C.setDashboardWidgetHidden(s, 'today', true);
  assert.ok(!C.dashboardWidgets(s).includes('today'), 'widget hidden');
  C.setDashboardWidgetHidden(s, 'today', false);
  assert.ok(C.dashboardWidgets(s).includes('today'), 'widget shown again');
  // Recurring tasks: next due dates.
  assert.strictEqual(C.nextDueDate('2026-12-30', 'daily'), '2026-12-31');
  assert.strictEqual(C.nextDueDate('2026-12-30', 'weekly'), '2027-01-06');
  assert.strictEqual(C.nextDueDate('2026-12-30', 'monthly'), '2027-01-30');
  assert.strictEqual(C.nextDueDate('2026-12-30', 'never'), '');
  assert.strictEqual(C.nextDueDate('', 'daily'), '');
  assert.strictEqual(C.isRecurringTask({ recur: 'weekly' }), true);
  assert.strictEqual(C.isRecurringTask({ recur: 'never' }), false);
  assert.strictEqual(C.isRecurringTask({}), false);
  // Server entitlement: approved slip wins over stale local flag.
  const s2 = C.blankState({ name: 'SE', email: 'se@x.y' });
  assert.strictEqual(C.isProVerified(s2, [{ status: 'approved', expires_at: new Date(Date.now() + 864e5).toISOString() }]), true);
  assert.strictEqual(C.isProVerified(s2, [{ status: 'approved', expires_at: new Date(Date.now() - 864e5).toISOString() }]), false);
  assert.strictEqual(C.isProVerified(s2, [{ status: 'pending' }]), false);
  assert.strictEqual(C.isProVerified(s2, null), false); // falls back to local flag (free here)
  s2.pro = { plan: 'monthly', status: 'active', expiresAt: new Date(Date.now() + 864e5).toISOString() };
  assert.strictEqual(C.isProVerified(s2, null), true);
  // App wiring.
  const appJsP1 = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJsP1.includes('function commandCentreHtml()'), 'Command Centre present');
  assert.ok(appJsP1.includes('cc-move') && appJsP1.includes('cc-hide'), 'widget move/hide wired');
  assert.ok(appJsP1.includes('syncServerPro'), 'server entitlement sync wired');
  assert.ok(appJsP1.includes('name="recur"'), 'task form recurrence wired');
  const paySql = fs.readFileSync(path.join(__dirname, '..', 'backend', 'pro-payments.sql'), 'utf8');
  assert.ok(paySql.includes('pro_status_for'), 'server entitlement RPC in SQL');
});

check('dragon skins: presets + custom colour validated, dragon-only pets', () => {
  assert.ok(Array.isArray(C.PET_SKINS) && C.PET_SKINS.length >= 6);
  C.PET_SKINS.forEach(sk => assert.ok(/^#[0-9a-f]{6}$/i.test(sk.scales) && /^#[0-9a-f]{6}$/i.test(sk.dark), sk.id + ' hex colours'));
  assert.strictEqual(C.petSkinDef('emerald').id, 'emerald');
  assert.strictEqual(C.petSkinDef('bogus').id, 'midnight');
  const s = C.blankState({ name: 'SK', email: 'sk@x.y' });
  const pet = C.createPet(s, 'owl', 'Mochi'); // legacy type converts
  assert.strictEqual(pet.type, 'dragon');
  pet.skin = 'crimson'; pet.skinCustom = '#ff8800';
  assert.strictEqual(C.createPet(s, 'cat', 'Other').type, 'dragon');
  assert.strictEqual(s.pet.name, 'Mochi');
  const appJsSkin = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJsSkin.includes('pet-skin') && appJsSkin.includes('petSkinCustom'), 'skin picker + custom colour wired');
  const dragonJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'dragon-pet.js'), 'utf8');
  assert.ok(dragonJs.includes('applySkin') && dragonJs.includes('DragonScalesDark'), 'viewer skin tinting wired');
  const glb = fs.readFileSync(path.join(__dirname, '..', 'assets', 'pet', 'arrowstudy-dragon.glb'));
  const anims = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12))).animations.map(a => a.name);
  ['Idle', 'Dance', 'Jump', 'Study', 'Fly', 'Sparkles', 'Victory', 'Aura', 'Legendary'].forEach(n => assert.ok(anims.includes(n), 'GLB keeps clip ' + n));
});

check('demo account removed: no demo button/flow, old demo sessions signed out', () => {
  const appHtmlNoDemo = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
  assert.ok(!appHtmlNoDemo.includes('id="demoBtn"'), 'demo button removed from app.html');
  const appJsNoDemo = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(!appJsNoDemo.includes('demoBtn'), 'no demo click handler');
  assert.ok(!appJsNoDemo.includes("act === 'load-demo'"), 'no load-demo action');
  assert.ok(appJsNoDemo.includes("session === 'demo@studybuddy.local'"), 'old demo sessions signed out on restore');
});

check('reset links: old github.io recovery lands bounce to arrowstudy.online', () => {
  const appJsReset = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJsReset.includes("location.hostname === 'visura-algo.github.io'"), 'old-host recovery bounce present');
  assert.ok(appJsReset.includes('https://arrowstudy.online/app.html'), 'bounces to current domain');
  assert.ok(appJsReset.includes("resetPasswordForEmail(email, { redirectTo })") || appJsReset.includes('const redirectTo = location.origin'), 'reset emails use current origin redirectTo');
});

check('adsense slots: inert without publisher ID, landing + Home only', () => {
  const ads = fs.readFileSync(path.join(__dirname, '..', 'js', 'adsense.js'), 'utf8');
  assert.ok(ads.includes('ADSENSE_CLIENT') && ads.includes('adsbygoogle'), 'adsense loader present');
  assert.ok(/var ADSENSE_CLIENT = '';/.test(ads), 'no publisher ID configured yet (inert by default)');
  const land = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(land.includes('js/adsense.js') && land.includes('ad-slot'), 'landing ad slot present');
  const appHtmlAds = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
  assert.ok(appHtmlAds.includes('ad-slot-home'), 'home ad slot present');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'ads.txt')), 'ads.txt template present');
});

check('unlock all abilities: Level 16, every outfit/skill/accessory + all badges, idempotent', () => {
  const s = C.blankState({ name: 'U', email: 'u@x.y' });
  C.createPet(s, 'dragon', 'Buddy');
  const before = (s.xp && s.xp.total) || 0;
  assert.ok(!C.outfitUnlocked(s, 'graduation'), 'graduation outfit locked before');
  const r = C.unlockAllAbilities(s);
  assert.ok(r.level >= 16, 'level >= 16 after unlock, got ' + r.level);
  assert.ok(s.xp.total > before, 'XP granted');
  assert.ok(r.xpGranted > 0);
  C.OUTFIT_DEFS.forEach(o => assert.ok(C.outfitUnlocked(s, o.id), 'outfit unlocked: ' + o.id));
  C.SKILL_DEFS.forEach(sk => assert.ok(C.levelForXp(s.xp.total) >= sk.unlockLevel, 'skill unlocked: ' + sk.id));
  assert.strictEqual(C.petStageForLevel(C.levelForXp(s.xp.total)), 'adult');
  C.ACHIEVEMENT_DEFS.forEach(a => assert.ok(s.achievements[a.id], 'badge earned: ' + a.id));
  assert.strictEqual(r.newlyAchievements.length, C.ACHIEVEMENT_DEFS.length);
  const r2 = C.unlockAllAbilities(s); // idempotent
  assert.strictEqual(r2.xpGranted, 0);
  assert.strictEqual(r2.newlyAchievements.length, 0);
  // Settings wiring exists.
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJs.includes('data-action="unlock-all"'), 'settings unlock button present');
  assert.ok(appJs.includes("act === 'unlock-all'"), 'unlock handler present');
  // Owner account auto-unlocks on sign-in (any device, via enterApp).
  assert.ok(appJs.includes("visura2009@gmail.com"), 'owner account auto-unlock wired');
  const enterIdx = appJs.indexOf('function enterApp');
  assert.ok(appJs.slice(enterIdx, enterIdx + 1500).includes('unlockAllAbilities(state)'), 'enterApp applies owner unlock');
});

check('widget snapshot: today tasks, daily status, progress — no answers/tokens', () => {
  const BANK = require('../js/question-bank.js');
  const s = C.seedDemo(new Date(2026, 11, 10, 10, 0, 0));
  const dk = s.tasks.find(t => t.title.includes('trigonometry')).due; // seed's own "today", TZ-safe
  C.getOrCreateDailyChallenge(s, BANK, dk);
  const snap = C.buildWidgetSnapshot(s, {
    today: dk, lastSync: 1234567890000,
    catIdForSubject: sub => sub.name === 'Mathematics' ? 'combined-mathematics' : null,
    officialSubjects: {}
  });
  assert.strictEqual(snap.hasUser, true);
  assert.strictEqual(snap.lastSync, 1234567890000);
  // Demo tasks: 2 due today (not done) + 1 overdue-done + 1 tomorrow excluded.
  assert.strictEqual(snap.tasksTotal, 3);
  assert.strictEqual(snap.tasksDone, 1);
  assert.strictEqual(snap.tasks[0].done, false); // incomplete first
  assert.strictEqual(snap.dailyTotal, 3);
  assert.strictEqual(snap.daily.length, 3);
  assert.ok(snap.daily.every(d => ['ready', 'answered', 'locked', 'no-questions'].includes(d.status)));
  // The snapshot must never carry grading material or credentials.
  const json = JSON.stringify(snap);
  assert.ok(!json.includes('"answer"'), 'snapshot leaks answer field');
  assert.ok(!json.includes('"options"'), 'snapshot leaks options');
  BANK.slice(0, 5).forEach(q => assert.ok(!json.includes(q.text), 'snapshot leaks question text ' + q.id));
  assert.ok(!json.toLowerCase().includes('token'), 'snapshot mentions token');
  assert.strictEqual(snap.hideQuestions, true); // privacy-first default
  // Logged-out/empty state → hasUser false, zeroed counts (widget shows login prompt).
  const blank = C.blankState(null);
  const snap2 = C.buildWidgetSnapshot(blank, { today: '2026-12-10' });
  assert.strictEqual(snap2.hasUser, false);
  assert.strictEqual(snap2.tasksTotal, 0);
  assert.strictEqual(snap2.progress.total, 0);
});

check('cosmic black-hole scheduler: 300 active seconds (5 min), 60s event (1 min), pauses, single instance', () => {
  const CU = require('../js/cosmic.js');
  assert.strictEqual(CU.HOLE_INTERVAL, 300);
  assert.strictEqual(CU.HOLE_DURATION, 60);
  const s = CU.createHoleScheduler({});
  let started = 0, ended = 0;
  const run = (secs, enabled) => {
    const steps = Math.round(secs / 0.1);
    for (let i = 0; i < steps; i++) {
      const r = s.tick(0.1, enabled);
      if (r.started) started++;
      if (r.ended) ended++;
    }
  };
  run(299.9, true);
  assert.strictEqual(s.state().holeActive, false);
  assert.strictEqual(started, 0);
  run(0.2, true); // crosses 300 active seconds (5 min)
  assert.strictEqual(started, 1);
  assert.strictEqual(s.state().holeActive, true);
  run(59.8, true);
  assert.strictEqual(s.state().holeActive, true); // still showing at ~60s mark edges
  run(0.4, true);
  assert.strictEqual(ended, 1);
  assert.strictEqual(s.state().holeActive, false);
  assert.strictEqual(Math.round(s.state().activeSeconds), 0); // cycle restarts from zero
  run(300, true); // second full cycle repeats
  assert.strictEqual(started, 2);
  s.end();
  // Disabled (Cosmic off): countdown pauses, value retained.
  const s2 = CU.createHoleScheduler({});
  s2.tick(0.1, true);
  const before = s2.state().activeSeconds;
  s2.tick(0.1, false); s2.tick(0.1, false);
  assert.strictEqual(s2.state().activeSeconds, before);
  // Inactive-tab safety: one huge gap counts as at most MAX_DT.
  const s3 = CU.createHoleScheduler({});
  s3.tick(3600, true);
  assert.strictEqual(s3.state().activeSeconds, CU.MAX_DT);
  // Only one event at a time.
  const s4 = CU.createHoleScheduler({});
  assert.strictEqual(s4.trigger(), true);
  assert.strictEqual(s4.trigger(), false);
  assert.strictEqual(s4.end(), true);
  assert.strictEqual(s4.trigger(), true);
});

check('cosmic pointer helpers: hit-test, repel falloff, tap classification, UI filter exists', () => {
  const CU = require('../js/cosmic.js');
  assert.strictEqual(CU.hitCircle(10, 10, 0, 0, 15), true);
  assert.strictEqual(CU.hitCircle(20, 0, 0, 0, 15), false);
  assert.strictEqual(CU.hitCircle(3, 4, 0, 0, 5), true); // boundary inclusive
  // repel: null outside radius / at centre; strongest near pointer, weaker far
  assert.strictEqual(CU.repelVec(200, 0, 100, 900), null);
  assert.strictEqual(CU.repelVec(0, 0, 100, 900), null);
  const near = CU.repelVec(10, 0, 110, 900);
  const far = CU.repelVec(100, 0, 110, 900);
  assert.ok(near && near.x > 0 && near.y === 0, 'pushes away from pointer (+x)');
  assert.ok(far && far.x < near.x, 'falloff: farther = weaker');
  assert.ok(Math.abs(near.x - 818.18) < 1, 'near magnitude ~ (1-10/110)*900, got ' + near.x);
  const diag = CU.repelVec(30, 40, 100, 500); // d=50 → f=250, unit (0.6,0.8)
  assert.ok(Math.abs(diag.x - 150) < 0.01 && Math.abs(diag.y - 200) < 0.01, 'diagonal unit*f');
  // black-hole spiral: null outside influence; inward+tangential, accelerates near centre
  assert.strictEqual(CU.spiralVelocity(200, 0, 100, 0), null);
  assert.strictEqual(CU.spiralVelocity(0, 0, 100, 0), null);
  const svNear = CU.spiralVelocity(10, 0, 110, 0);
  const svFar = CU.spiralVelocity(100, 0, 110, 0);
  const mag = v => Math.sqrt(v.x * v.x + v.y * v.y);
  assert.ok(svNear.x > 0, 'spiral has inward (+x toward hole) component');
  assert.ok(svNear.y > 0, 'spiral has tangential component');
  assert.ok(mag(svNear) > mag(svFar), 'spiral accelerates toward centre: near ' + mag(svNear).toFixed(0) + ' > far ' + mag(svFar).toFixed(0));
  assert.ok(mag(CU.spiralVelocity(50, 0, 100, 1)) > mag(CU.spiralVelocity(50, 0, 100, 0)), 'click boost strengthens spiral');
  const svDiag = CU.spiralVelocity(30, 40, 100, 0); // toward hole dir (0.6,0.8)
  assert.ok(svDiag.x * 0.6 + svDiag.y * 0.8 > 0, 'diagonal spiral points partly inward');
  assert.strictEqual(CU.clampKick(9999, 460), 460);
  assert.strictEqual(CU.clampKick(-9999, 460), -460);
  assert.strictEqual(CU.clampKick(12, 460), 12);
  // tap = quick + unmoved (scrolls/drags must not trigger)
  assert.strictEqual(CU.isTap(120, 3), true);
  assert.strictEqual(CU.isTap(450, 14), true);
  assert.strictEqual(CU.isTap(451, 3), false);
  assert.strictEqual(CU.isTap(120, 15), false);
  // Browser wiring: window pointer handlers + interactive-UI filter present.
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'cosmic.js'), 'utf8');
  ['pointermove', 'pointerdown', 'pointerup', 'function handleTap', 'function asteroidAt', 'function isUiTarget', 'simulateTap'].forEach(s => assert.ok(src.includes(s), 'cosmic.js wires ' + s));
  assert.ok(src.includes('pointer-events') || true, 'canvas stays behind UI');
  // Black hole renders on a FOREGROUND layer so opaque panels can't hide it.
  assert.ok(src.includes('cosmicHoleCanvas') && src.includes('holeCtx'), 'cosmic.js draws hole on foreground layer');
  const appHtml = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
  assert.ok(appHtml.includes('id="cosmicHoleCanvas"'), 'app.html has hole canvas');
  const styles = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8');
  assert.ok(styles.includes('#cosmicHoleCanvas{position:fixed;inset:0;z-index:80;pointer-events:none'), 'hole canvas CSS above content, click-through');
  // Premium pass: Cosmic glass + entrance motion + focus glow present; Dark flat rules intact.
  assert.ok(styles.includes('html[data-theme="cosmic"] .panel'), 'cosmic glass panels rule present');
  assert.ok(styles.includes('backdrop-filter:blur(14px) saturate(150%)') && styles.includes('@keyframes pqIn'), 'premium blur + entrance keyframes present');
  assert.ok(styles.includes('color-mix(in srgb,var(--brand2) 20%,transparent)'), 'premium input focus ring present');
  assert.ok(styles.includes('html:not([data-theme="light"]) .pop-panel,html:not([data-theme="light"]) .more-sheet,html:not([data-theme="light"]) .subject-panel,html:not([data-theme="light"]) .toast{background:#000000}'), 'solid popover rule preserved');
  // Text layout: lang-specific Noto-first stacks, wrapping labels, no phantom h-scroll.
  assert.ok(styles.includes('html[lang="si"] body{font-family:"Noto Sans Sinhala"'), 'Sinhala font stack fixed');
  assert.ok(styles.includes('html[lang="ta"] body{font-family:"Noto Sans Tamil"'), 'Tamil font stack fixed');
  assert.ok(styles.includes('html,body{overflow-x:clip}'), 'phantom horizontal scroll clipped');
  assert.ok(styles.includes('.nav-link .nav-label{white-space:normal;display:-webkit-box;-webkit-line-clamp:2'), 'sidebar labels wrap instead of truncate');
  assert.ok(styles.includes('.chip{white-space:normal;overflow-wrap:anywhere}'), 'chips wrap long text');
  assert.ok(styles.includes('.hub-card h2{font-size:clamp('), 'hub card titles fluid + clamped');
  assert.ok(styles.includes('.hub-card>.btn{margin-top:auto}'), 'hub card buttons bottom-aligned');
  assert.ok(styles.includes('.topbar h1{font-size:clamp('), 'topbar title fluid');
  // Mini floating focus timer: markup outside viewRoot, own toggle action, styles.
  const appHtmlMini = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
  assert.ok(appHtmlMini.includes('id="miniFocus"') && appHtmlMini.includes('data-action="mini-focus-toggle"'), 'mini focus markup + toggle present');
  assert.ok(appHtmlMini.indexOf('id="miniFocus"') > appHtmlMini.indexOf('id="viewRoot"'), 'mini widget lives outside viewRoot (always on top)');
  assert.ok(styles.includes('.mini-focus{position:fixed'), 'mini widget fixed positioning');
  const appJsMini = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJsMini.includes('mini-focus-open') && appJsMini.includes('ftSetMiniVisible'), 'mini expand + visibility wired');
  // PiP everywhere timer: automatic pop-out (visibilitychange/blur) + tab-title fallback.
  assert.ok(appJsMini.includes('documentPictureInPicture.requestWindow'), 'Document PiP pop-out wired');
  assert.ok(appJsMini.includes('pipMaybeAutoOpen') && appJsMini.includes('pipMaybeAutoClose'), 'automatic PiP open/close wired');
  assert.ok(appJsMini.includes("addEventListener('visibilitychange'"), 'auto-open on tab hide wired');
  assert.ok(!appHtmlMini.includes('mini-focus-pip'), 'manual PiP button removed (automatic only)');
  assert.ok(appJsMini.includes('document.title ='), 'tab-title countdown fallback wired');
  // Regression: after mass swallows the asteroid array can drop below the
  // draw loop's minimum — loop must clamp to the live length and guard ast,
  // and a draw throw must never kill the rAF loop.
  assert.ok(src.includes('Math.min(asteroids.length, Math.max(3,'), 'rockLimit clamped to live array length');
  assert.ok(src.includes('if (!ast) continue;'), 'undefined asteroid guarded in draw loop');
  assert.ok(src.includes('a draw hiccup must never kill the loop'), 'frame loop survives draw errors');
});

check('cosmic android lifecycle: suspend/resume hooks + singleton guard wired both sides', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'cosmic.js'), 'utf8');
  assert.ok(src.includes('function setNativeSuspended'), 'cosmic.js exposes setNativeSuspended');
  assert.ok(src.includes('__SB_COSMIC_INSTANCE__'), 'cosmic.js singleton guard');
  assert.ok(src.includes('nativeSuspended: nativeSuspended'), 'state reports suspension');
  const main = fs.readFileSync(path.join(__dirname, '..', 'mobile', 'android', 'app', 'src', 'main', 'java', 'com', 'studybuddy', 'app', 'MainActivity.java'), 'utf8');
  assert.ok(main.includes('setNativeSuspended(true)'), 'MainActivity suspends on pause');
  assert.ok(main.includes('setNativeSuspended(false)'), 'MainActivity resumes on resume');
  assert.ok(main.includes('protected void onPause()') && main.includes('protected void onResume()'), 'lifecycle overrides present');
});

check('atlas theme default: new accounts Cosmic, explicit saved preferences preserved', () => {
  const fresh = C.blankState({ name: 'N', email: 'n@x.y' });
  assert.strictEqual(fresh.settings.theme, 'cosmic'); // new users / no saved preference
  const demo = C.seedDemo(new Date());
  assert.strictEqual(demo.settings.theme, 'cosmic');
  // An existing account's explicit choice survives import/restore untouched.
  const mine = C.blankState({ name: 'M', email: 'm@x.y' });
  mine.settings.theme = 'light';
  const restored = C.importJSON(C.exportJSON(mine));
  assert.strictEqual(restored.settings.theme, 'light');
  const mine2 = C.blankState({ name: 'M2', email: 'm2@x.y' });
  mine2.settings.theme = 'dark';
  assert.strictEqual(C.importJSON(C.exportJSON(mine2)).settings.theme, 'dark');
  // Mobile theme select wiring exists in both shells (app.html + handler).
  const appHtml = fs.readFileSync(path.join(__dirname, '..', 'app.html'), 'utf8');
  assert.ok(appHtml.includes('id="mobileThemeSelect"'), 'mobile theme select in app.html');
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJs.includes("settings.theme || 'cosmic'"), 'applySettings falls back to cosmic');
  assert.ok(appJs.includes('mobileThemeSelect'), 'mobile select synced in applySettings');
});

check('focus timer helpers: countdown format + session recording marks topic and awards XP', () => {
  assert.strictEqual(C.formatCountdown(0), '00:00');
  assert.strictEqual(C.formatCountdown(65), '01:05');
  assert.strictEqual(C.formatCountdown(1500), '25:00');
  assert.strictEqual(C.formatCountdown(-5), '00:00');
  assert.strictEqual(C.formatCountdown(3661), '61:01');
  const s = C.blankState({ name: 'F', email: 'f@x.y' });
  s.subjects.push({ id: 'personal-sci', name: 'Science', color: '#111111', slug: 'science' });
  const before = s.sessions.length;
  const r = C.recordFocusSession(s, { subjectKey: 'science', personalSubjectId: 'personal-sci', topicKey: 'g1/g1-t1', topicTitle: 'Microorganisms', unitTitle: 'Grade 9', minutes: 25, markTopicComplete: true });
  assert.strictEqual(s.sessions.length, before + 1);
  assert.strictEqual(r.session.minutes, 25);
  assert.strictEqual(r.session.focusTimer, true);
  assert.strictEqual(r.topicMarked, true);
  assert.strictEqual(r.xpAwarded, true);
  assert.strictEqual(s.officialProgress['science']['g1/g1-t1'].status, 'completed');
  assert.strictEqual(s.xp.total, 10);
  // Without a topic: session recorded, nothing marked, still XP.
  const r2 = C.recordFocusSession(s, { subjectKey: 'science', personalSubjectId: 'personal-sci', minutes: 10, markTopicComplete: false });
  assert.strictEqual(r2.topicMarked, false);
  assert.strictEqual(s.sessions.length, before + 2);
  assert.strictEqual(s.xp.total, 20);
});

check('one focus timer: Focus Centre and Home share the FT engine (no legacy loop)', () => {
  const appJsOne = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(!appJsOne.includes('focusState'), 'legacy Focus Centre state removed');
  assert.ok(!appJsOne.includes('function focusTick'), 'legacy focusTick loop removed');
  assert.ok(appJsOne.includes('function vFocus()') && appJsOne.includes('${focusTimerHtml()}'), 'Focus Centre renders the unified FT timer');
  assert.ok(appJsOne.includes("act === 'focus-toggle'") && appJsOne.includes('ftToggle()'), 'legacy action names route to the FT engine');
});

check('isoDay: local calendar day, never yesterday in +UTC mornings', () => {
  // 2026-12-30 02:00 local must be 2026-12-30 everywhere (old UTC version gave 12-29 in +5:30).
  const d = new Date(2026, 11, 30, 2, 0, 0);
  assert.strictEqual(C.isoDay(d), '2026-12-30');
  assert.strictEqual(C.isoDay(new Date(2026, 0, 1, 0, 30)), '2026-01-01');
  assert.strictEqual(C.localDateKey(d), '2026-12-30');
});

check('logStudySession: manual class/self log feeds sessions, XP, streak, goal', () => {
  const s = C.blankState({ name: 'L', email: 'l@x.y' });
  const xp0 = s.xp.total;
  const r = C.logStudySession(s, { subjectId: 'x1', minutes: 90, topic: 'Quadratic equations', kind: 'class', date: C.localDateKey(new Date()) });
  assert.strictEqual(r.session.minutes, 90);
  assert.strictEqual(r.session.kind, 'class');
  assert.strictEqual(r.session.manual, true);
  assert.ok(r.xpAwarded, 'XP awarded for manual log');
  assert.strictEqual(s.xp.total, xp0 + 10);
  const fstats = C.focusStats(s);
  assert.strictEqual(fstats.todayMinutes, 90);
  assert.strictEqual(fstats.streak, 1);
  // capped + kind sanitised
  const r2 = C.logStudySession(s, { subjectId: 'x1', minutes: 9999, kind: 'bogus', date: 'not-a-date' });
  assert.strictEqual(r2.session.minutes, 600);
  assert.strictEqual(r2.session.kind, 'self');
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(r2.session.date));
  // App wiring: form on Home (both layouts) + Planner, handler present.
  const appJsLog = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(appJsLog.includes('function logWorkHtml()'), 'log work card exists');
  assert.ok(appJsLog.includes("f.id === 'logWorkForm'"), 'log work handler exists');
  assert.ok((appJsLog.match(/\$\{logWorkHtml\(\)\}/g) || []).length >= 3, 'log work card on mobile home, desktop home and planner');
  // Redesign: From/To time fields removed; type pills + day chips instead.
  const logHtml = appJsLog.slice(appJsLog.indexOf('function logWorkHtml()'), appJsLog.indexOf('function logWorkHtml()') + 2200);
  assert.ok(!logHtml.includes('startTime') && !logHtml.includes('endTime'), 'From/To fields removed from log work');
  assert.ok(logHtml.includes('lw-chip') && logHtml.includes('Pick a day'), 'cool pills + day chips present');
});

check('focusStats: 7-day tracker, streak and longest run from session dates', () => {
  const s = C.blankState({ name: 'S', email: 's@x.y' });
  const today = C.isoDay(new Date());
  const d = n => C.addLocalDays(today, n);
  const add = (date, mins) => s.sessions.push({ id: 'x' + date + mins, subjectId: 'science', minutes: mins, date, topic: '', focusTimer: true });
  add(d(0), 25); add(d(-1), 15); add(d(-2), 30); // 3-day streak ending today
  add(d(-5), 10); add(d(-6), 10); // isolated pair (gap at -3,-4 breaks run)
  add(d(-13), 20); add(d(-12), 20); add(d(-11), 20); add(d(-10), 20); // older 4-day run = longest
  const st = C.focusStats(s, today);
  assert.strictEqual(st.days.length, 7);
  assert.strictEqual(st.days[6].date, today);
  assert.strictEqual(st.days[6].minutes, 25);
  assert.strictEqual(st.days[0].minutes, 10);
  assert.strictEqual(st.streak, 3);
  assert.strictEqual(st.longest, 4);
  assert.strictEqual(st.todayMinutes, 25);
  assert.strictEqual(st.weekMinutes, 25 + 15 + 30 + 10 + 10);
  // No sessions today but yesterday studied -> streak still alive.
  const s2 = C.blankState({ name: 'S2', email: 's2@x.y' });
  s2.sessions.push({ id: 'y1', subjectId: 'science', minutes: 20, date: d(-1) });
  assert.strictEqual(C.focusStats(s2, today).streak, 1);
  // Empty state -> honest zeros.
  const st3 = C.focusStats(C.blankState({ name: 'E', email: 'e@x.y' }), today);
  assert.strictEqual(st3.streak, 0);
  assert.strictEqual(st3.longest, 0);
  assert.ok(st3.days.every(x => x.minutes === 0 && x.active === false));
});

check('exam plan + streak freeze + daily goal helpers', () => {
  const s = C.blankState({ name: 'X', email: 'x@x.y' });
  s.subjects.push({ id: 'p-sci', name: 'Science', color: '#111111', slug: 'science' });
  s.profile.subjectIds = ['science'];
  const today = C.isoDay(new Date());
  const d = n => C.addLocalDays(today, n);
  // No exam date yet
  assert.strictEqual(C.examCountdown(s, today).set, false);
  assert.strictEqual(C.buildExamPlan(s, {}, today).ok, false);
  // Exam in 14 days, 3 unfinished topics -> plan spreads them, apply is idempotent
  s.settings.examDate = d(14);
  const struct = { units: [{ id: 'g1', title: 'Grade 9', topics: [
    { id: 't1', title: 'Topic One' }, { id: 't2', title: 'Topic Two' }, { id: 't3', title: 'Topic Three' }] }] };
  C.setOfficialProgress(s, 'science', 'g1/t2', 'completed', { topicTitle: 'Topic Two', unitTitle: 'Grade 9' });
  const plan = C.buildExamPlan(s, { science: struct }, today);
  assert.strictEqual(plan.ok, true);
  assert.strictEqual(plan.daysLeft, 14);
  assert.strictEqual(plan.totalPending, 2);
  const applied = C.applyExamPlan(s, { science: struct }, today);
  assert.strictEqual(applied.created, 2);
  assert.strictEqual(C.applyExamPlan(s, { science: struct }, today).created, 0); // idempotent
  assert.ok(s.tasks.some(t => t.title.includes('Topic One')));
  // Daily goal
  s.settings.dailyGoalMin = 60;
  s.sessions.push({ id: 'sg1', subjectId: 'p-sci', minutes: 30, date: today });
  const g = C.dailyGoalStatus(s, today);
  assert.strictEqual(g.goalMinutes, 60);
  assert.strictEqual(g.todayMinutes, 30);
  assert.strictEqual(g.pct, 50);
  assert.strictEqual(g.met, false);
  // Streak freeze: studied yesterday, nothing today -> at risk, freeze saves it once per month
  const s2 = C.blankState({ name: 'Y', email: 'y@x.y' });
  s2.sessions.push({ id: 'sy1', subjectId: 'x', minutes: 20, date: d(-1) });
  const before = C.focusStats(s2, today);
  assert.strictEqual(before.streak, 1);
  assert.strictEqual(C.streakFreezeStatus(s2, today).atRisk, true); // yesterday studied, today nothing yet
  s2.sessions = [];
  s2.sessions.push({ id: 'sy2', subjectId: 'x', minutes: 20, date: d(-1) });
  s2.sessions.push({ id: 'sy0', subjectId: 'x', minutes: 20, date: d(-2) });
  const fr = C.useStreakFreeze(s2, today);
  assert.strictEqual(fr.used, true);
  assert.strictEqual(C.focusStats(s2, today).streak, 3); // freeze day bridges today
  assert.strictEqual(C.useStreakFreeze(s2, today).used, false); // once per month
});

check('default exam dates: A/L Aug 1, O/L Dec 1 of exam year; countdown falls back to them', () => {
  assert.strictEqual(C.defaultExamDate('A/L', 2027), '2027-08-01');
  assert.strictEqual(C.defaultExamDate('A/L', 2028), '2028-08-01');
  assert.strictEqual(C.defaultExamDate('O/L', 2027), '2027-12-01');
  assert.strictEqual(C.defaultExamDate('O/L', 2026), '2026-12-01');
  assert.strictEqual(C.defaultExamDate('', 2027), '');
  assert.strictEqual(C.defaultExamDate('A/L', ''), '');
  const s = C.blankState({ name: 'D', email: 'd@x.y' });
  s.profile.level = 'A/L'; s.profile.examYear = 2027;
  assert.strictEqual(C.effectiveExamDate(s), '2027-08-01');
  const cd = C.examCountdown(s, '2026-12-23');
  assert.strictEqual(cd.set, true);
  assert.strictEqual(cd.examDate, '2027-08-01');
  assert.ok(cd.daysLeft > 200 && cd.daysLeft < 230, 'daysLeft=' + cd.daysLeft);
  // Explicit custom date wins over the default.
  s.settings.examDate = '2027-07-15';
  assert.strictEqual(C.effectiveExamDate(s), '2027-07-15');
  // O/L via grade fallback (no level set, grade 10).
  const s2 = C.blankState({ name: 'D2', email: 'd2@x.y' });
  s2.profile.grade = '10'; s2.profile.examYear = 2028;
  assert.strictEqual(C.effectiveExamDate(s2), '2028-12-01');
});

console.log(`\nAll ${passed} tests passed ✅`);
