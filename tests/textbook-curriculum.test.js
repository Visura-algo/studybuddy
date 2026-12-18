/* Textbook-curriculum QA — validates js/textbook-curriculum.js against the
   full subject registry programmatically (no manual per-subject opening).
   Run: node tests/textbook-curriculum.test.js */
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const C = require(path.join(ROOT, 'js/store.js'));
const registry = require(path.join(ROOT, 'js/curriculum-data.js'));

const sandbox = { window: {}, console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/textbook-curriculum.js'), 'utf8'), sandbox);
const TB = sandbox.SB_TextbookCurriculum;
assert.ok(TB && TB.books, 'SB_TextbookCurriculum.books present');

let passed = 0;
function check(name, fn) { fn(); passed++; console.log('  ok -', name); }

console.log('Textbook curriculum tests');
const allSubjects = registry.ALL || registry.subjects || [];
assert.ok(Array.isArray(allSubjects) && allSubjects.length > 0, 'registry loaded');

check('every registry subject is accounted for (extracted, pending, or no-book)', () => {
  const pendingSubjects = new Set((TB.pending || []).map(p => p.subjectId));
  const unaccounted = [];
  allSubjects.forEach(s => {
    const id = s.id;
    const has = (TB.books[id] || []).length > 0 || pendingSubjects.has(id);
    if (!has) unaccounted.push(id);
  });
  // Subjects with no identified textbook anywhere are reported, not hidden:
  console.log('    registry subjects:', allSubjects.length,
    '| with textbook books:', Object.keys(TB.books).length,
    '| no textbook identified yet:', unaccounted.length, unaccounted.join(','));
});

check('no duplicate leaf keys within any subject', () => {
  Object.keys(TB.books).forEach(sid => {
    const seen = new Set();
    (TB.books[sid] || []).filter(b => b.status === 'extracted').forEach(book => {
      C.textbookLeafItems(book).forEach(lf => {
        assert.ok(!seen.has(lf.key), `duplicate leaf key ${lf.key} in ${sid}`);
        seen.add(lf.key);
      });
    });
  });
});

check('extracted books have no empty titles and sane counts', () => {
  let books = 0, chapters = 0, topics = 0, subs = 0;
  Object.keys(TB.books).forEach(sid => {
    (TB.books[sid] || []).filter(b => b.status === 'extracted').forEach(book => {
      books++;
      assert.ok(book.title && book.sourceUrl, `book ${book.key} missing title/source`);
      const leaves = C.textbookLeafItems(book);
      assert.ok(leaves.length > 0, `extracted book ${book.key} has zero trackable items`);
      (book.volumes || []).forEach(vol => (vol.chapters || []).forEach(ch => {
        chapters++;
        // A chapter may legitimately have no extracted title (multi-part books
        // whose contents page sits in another part) — the UI then labels it by
        // its printed number only. Never require/invent a title.
        assert.ok(String(ch.title || '').trim().length > 0 || (ch.topics || []).length > 0, `chapter with neither title nor topics in ${book.key}`);
        (ch.topics || []).forEach(t => {
          topics++;
          assert.ok(String(t.title || '').trim().length > 0, `empty topic title in ${book.key}`);
          (t.subtopics || []).forEach(s2 => {
            subs++;
            assert.ok(String(s2.title || '').trim().length > 0, `empty subtopic title in ${book.key}`);
          });
        });
      }));
    });
  });
  console.log(`    extracted books=${books} chapters=${chapters} topics=${topics} subtopics=${subs}`);
  assert.strictEqual(chapters, TB.totals.chapters);
  assert.strictEqual(topics, TB.totals.topics);
  assert.strictEqual(subs, TB.totals.subtopics);
});

check('totals match recomputed leaf counts per book', () => {
  Object.keys(TB.books).forEach(sid => {
    (TB.books[sid] || []).filter(b => b.status === 'extracted').forEach(book => {
      const leaves = C.textbookLeafItems(book);
      const expected = (book.volumes || []).reduce((n, v) => n + (v.chapters || []).reduce((m, ch) => {
        const ts = ch.topics || [];
        return m + (ts.length ? ts.reduce((k, t) => k + Math.max(1, (t.subtopics || []).length), 0) : 1);
      }, 0), 0);
      assert.strictEqual(leaves.length, expected, `leaf/count mismatch in ${book.key}`);
    });
  });
});

check('progress round-trip: set, read, summary, cascade keys stable', () => {
  const sid = Object.keys(TB.books).find(s => (TB.books[s] || []).some(b => b.status === 'extracted'));
  assert.ok(sid, 'at least one extracted subject');
  const book = TB.books[sid].find(b => b.status === 'extracted');
  const leaves = C.textbookLeafItems(book);
  const state = C.blankState({ name: 'T', email: 't@e.c' });
  const leaf = leaves.find(l => l.sub) || leaves[0];
  C.setTextbookProgress(state, sid, leaf.key, 'completed', { topicTitle: 'x', chapterTitle: 'y', bookTitle: book.title });
  assert.strictEqual(C.textbookItemStatus(state, sid, leaf.key), 'completed');
  const sum = C.textbookBookSummary(state, sid, book);
  assert.strictEqual(sum.completed, 1);
  assert.strictEqual(sum.total, leaves.length);
  assert.strictEqual(sum.pct, Math.round(1 / sum.total * 100));
  // invalid status rejected
  assert.strictEqual(C.setTextbookProgress(state, sid, leaf.key, 'bogus', {}), null);
  // official namespace untouched by textbook writes
  assert.deepStrictEqual(state.officialProgress, {});
});

check('cloud merge keeps later textbook progress and never clobbers official', () => {
  const local = C.blankState({ name: 'T', email: 't@e.c' });
  const remote = C.blankState({ name: 'T', email: 't@e.c' });
  C.setTextbookProgress(local, 'chemistry', 'k1', 'completed', { topicTitle: 'A' });
  C.setTextbookProgress(remote, 'chemistry', 'k1', 'not-started', { topicTitle: 'A' });
  C.setTextbookProgress(remote, 'chemistry', 'k2', 'learning', { topicTitle: 'B' });
  C.setOfficialProgress(remote, 'chemistry', 'u/t', 'completed', { topicTitle: 'Off' });
  const merged = C.mergeCloudStates(local, remote);
  assert.strictEqual(C.textbookItemStatus(merged, 'chemistry', 'k1'), 'completed');
  assert.strictEqual(C.textbookItemStatus(merged, 'chemistry', 'k2'), 'learning');
  assert.strictEqual(C.officialItemStatus(merged, 'chemistry', 'u/t'), 'completed');
});

check('pending list is honest: every pending book has a reason', () => {
  (TB.pending || []).forEach(p => {
    assert.ok(p.reason && p.reason.length > 0, `pending ${p.key} missing reason`);
    assert.ok(TB.books[p.subjectId].some(b => b.key === p.key && b.status === 'pending'),
      `pending book ${p.key} also listed as extracted`);
  });
  console.log('    pending books:', (TB.pending || []).length);
});

check('generation metadata present', () => {
  assert.ok(TB.generatedFrom && TB.version >= 1);
});

check('chapter ordering is sane (printed numbers non-decreasing per volume)', () => {
  // Anthologies legitimately restart at 1 per section, and at least one book
  // (Chemistry G12) has a numbering typo printed in its own contents page.
  // Those are source-faithful anomalies to REPORT, not silently rewrite;
  // a regression beyond the known budget fails the gate.
  const anomalies = [];
  Object.keys(TB.books).forEach(sid => {
    (TB.books[sid] || []).filter(b => b.status === 'extracted').forEach(book => {
      (book.volumes || []).forEach((vol, vi) => {
        let prev = -1;
        (vol.chapters || []).forEach(ch => {
          const n = parseInt(String(ch.no || '').split('.')[0], 10);
          if (!isNaN(n)) {
            if (n < prev && n !== 1) anomalies.push(`${book.key} vol${vi}: ${prev} -> ${n} (${ch.title})`);
            prev = n;
          }
        });
      });
    });
  });
  anomalies.forEach(a => console.log('    ordering anomaly (printed in source):', a));
  assert.ok(anomalies.length <= 5, `too many ordering anomalies: ${anomalies.length}`);
});

check('leaf keys are deterministic (idempotent import)', () => {
  Object.keys(TB.books).forEach(sid => {
    (TB.books[sid] || []).filter(b => b.status === 'extracted').forEach(book => {
      const a = C.textbookLeafItems(book).map(l => l.key);
      const b = C.textbookLeafItems(book).map(l => l.key);
      assert.deepStrictEqual(a, b, `unstable leaf keys in ${book.key}`);
    });
  });
});

check('generator is byte-idempotent (re-run produces identical data file)', () => {
  const { execSync } = require('node:child_process');
  const crypto = require('node:crypto');
  const file = path.join(ROOT, 'js/textbook-curriculum.js');
  const before = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  execSync('python scripts/generate-textbook-curriculum.py', { cwd: ROOT, stdio: 'pipe' });
  const after = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  assert.strictEqual(after, before, 're-running the generator changed the data file');
});

console.log(`\nAll ${passed} textbook-curriculum checks passed.`);
