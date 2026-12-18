#!/usr/bin/env node
/* Generates reports/textbook-coverage.json + the subject matrix section.
   Run: node scripts/generate-coverage.js */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const registry = require(path.join(ROOT, 'js/curriculum-data.js'));
const C = require(path.join(ROOT, 'js/store.js'));

function loadGlobal(file, name) {
  const sb = { window: {}, console };
  sb.window = sb;
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sb);
  return sb[name] || sb.window[name] || null;
}
const TB = loadGlobal('js/textbook-curriculum.js', 'SB_TextbookCurriculum');
let officialKeys = [];
try {
  const off = loadGlobal('js/official-syllabus-data.js', 'SB_OfficialSyllabus');
  if (off && off.subjects) officialKeys = Object.keys(off.subjects);
} catch (e) { /* audit column only */ }

const subjects = (registry.ALL || []).map(s => {
  const books = TB.books[s.id] || [];
  const extracted = books.filter(b => b.status === 'extracted');
  const pending = books.filter(b => b.status !== 'extracted');
  let chapters = 0, topics = 0, subtopics = 0, leaves = 0;
  extracted.forEach(b => {
    chapters += b.counts.chapters; topics += b.counts.topics; subtopics += b.counts.subtopics;
    leaves += C.textbookLeafItems(b).length;
  });
  const grades = [...new Set(books.map(b => b.grade))].sort();
  const langs = [...new Set(books.map(b => b.language))].sort();
  let status;
  if (extracted.length && !pending.length) status = 'complete';
  else if (extracted.length) status = 'partial';
  else if (pending.length) status = 'pending-verification';
  else status = 'no-textbook-identified';
  return {
    subjectId: s.id, name: s.name || s.title || s.id, level: s.level || '',
    grades: grades.join(',') || (s.grades || []).join(','),
    // Honest provenance: textbook-derived grades only when books exist;
    // otherwise the registry's level-based grades (DoE-verified O/L 9-11,
    // A/L 12-13 in curriculum-data.js), never invented per-subject detail.
    gradeSource: books.length ? 'textbook-grades' : 'registry-level',
    languages: langs.join(','),
    textbooksIdentified: books.length, textbooksExtracted: extracted.length,
    textbooksPending: pending.length, chapters, topics, subtopics, trackableItems: leaves,
    pendingReasons: [...new Set(pending.map(b => b.pendingReason || 'pending'))],
    officialSyllabusPresent: officialKeys.includes(s.id),
    status
  };
});

const totals = {
  registeredSubjects: subjects.length,
  complete: subjects.filter(s => s.status === 'complete').length,
  partial: subjects.filter(s => s.status === 'partial').length,
  pendingVerification: subjects.filter(s => s.status === 'pending-verification').length,
  noTextbookIdentified: subjects.filter(s => s.status === 'no-textbook-identified').length,
  textbooksIdentified: subjects.reduce((n, s) => n + s.textbooksIdentified, 0),
  textbooksExtracted: subjects.reduce((n, s) => n + s.textbooksExtracted, 0),
  chapters: subjects.reduce((n, s) => n + s.chapters, 0),
  topics: subjects.reduce((n, s) => n + s.topics, 0),
  subtopics: subjects.reduce((n, s) => n + s.subtopics, 0),
  trackableItems: subjects.reduce((n, s) => n + s.trackableItems, 0)
};
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/textbook-coverage.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), totals, subjects }, null, 1));
console.log(JSON.stringify(totals, null, 1));
fs.writeFileSync(path.join(ROOT, 'reports/_matrix.md'),
  subjects.map(s => `| ${s.subjectId} | ${s.level} | ${s.grades || '—'} | ${s.textbooksExtracted}/${s.textbooksIdentified} | ${s.chapters} | ${s.topics} | ${s.languages || '—'} | ${s.status} |`).join('\n'));
