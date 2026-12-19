/**
 * Archive Excluded Subjects Migration Script
 * 
 * Archives all subjects NOT in the FINAL VERIFIED CURRICULUM CATALOGUE
 * (19 O/L + 22 A/L = 41 subjects total)
 * 
 * This script:
 * 1. Loads the final verified catalogue (curriculum-data.js)
 * 2. Loads the current user state (localStorage or JSON export)
 * 3. Archives all subjects not in the allowed list
 * 4. Preserves ALL data for reversibility
 * 5. Outputs a detailed report
 * 
 * Usage:
 *   node scripts/archive-excluded-subjects.js [--dry-run] [--input <file>] [--output <file>]
 * 
 * Defaults:
 *   --dry-run   : true (set --execute to actually archive)
 *   --input     : localStorage (ArrowStudy_state)
 *   --output    : localStorage (ArrowStudy_state) + migration-report.json
 */

const fs = require('fs');
const path = require('path');

// ---- CONFIG ----
const CURRICULUM_PATH = path.join(__dirname, '..', 'js', 'curriculum-data.js');
const STATE_KEY = 'ArrowStudy_state';
const REPORT_PATH = path.join(__dirname, '..', 'migration-report.json');

const args = process.argv.slice(2);
const DRY_RUN = !args.includes('--execute');
const INPUT_FILE = args.find((a, i) => a === '--input' && args[i + 1]) ? args[args.indexOf('--input') + 1] : null;
const OUTPUT_FILE = args.find((a, i) => a === '--output' && args[i + 1]) ? args[args.indexOf('--output') + 1] : null;

console.log('═══════════════════════════════════════════════════════════');
console.log('  ARROWSTUDY - Archive Excluded Subjects Migration');
console.log('═══════════════════════════════════════════════════════════');
console.log(`Mode: ${DRY_RUN ? 'DRY RUN (use --execute to apply)' : 'EXECUTE'}`);
console.log(`Input: ${INPUT_FILE || 'localStorage (ArrowStudy_state)'}`);
console.log(`Output: ${OUTPUT_FILE || 'localStorage (ArrowStudy_state)'}`);
console.log('');

// ---- LOAD FINAL VERIFIED CATALOGUE ----
function loadCurriculum() {
  // Execute the IIFE in curriculum-data.js to get the module.exports object
  const code = fs.readFileSync(CURRICULUM_PATH, 'utf8');
  
  // Create a sandbox to execute the module
  const sandbox = { module: { exports: {} }, require: require, console: console };
  
  try {
    // Wrap in a function to isolate scope
    const fn = new Function('module', 'require', 'console', 'module.exports', code + '\nreturn module.exports;');
    const result = fn(sandbox.module, sandbox.require, sandbox.console, sandbox.module.exports);
    return result || sandbox.module.exports;
  } catch (e) {
    console.error('Failed to load curriculum-data.js:', e.message);
    process.exit(1);
  }
}

const curriculum = loadCurriculum();
if (!curriculum || !curriculum.byId) {
  console.error('ERROR: curriculum-data.js does not export a byId object');
  process.exit(1);
}

const ALLOWED_SUBJECT_IDS = Object.keys(curriculum.byId);
console.log(`✓ Loaded FINAL VERIFIED CATALOGUE: ${ALLOWED_SUBJECT_IDS.length} subjects`);
console.log(`  O/L: ${Object.values(curriculum.byId).filter(s => s.level === 'OL').length}`);
console.log(`  A/L: ${Object.values(curriculum.byId).filter(s => s.level === 'AL').length}`);
console.log('');

// ---- LOAD USER STATE ----
function loadState() {
  if (INPUT_FILE) {
    if (!fs.existsSync(INPUT_FILE)) {
      console.error(`Input file not found: ${INPUT_FILE}`);
      process.exit(1);
    }
    const json = fs.readFileSync(INPUT_FILE, 'utf8');
    return JSON.parse(json);
  }
  
  // Try to read from localStorage file (Node doesn't have localStorage)
  // We'll simulate by looking for a state file
  const stateFile = path.join(__dirname, '..', 'state.json');
  if (fs.existsSync(stateFile)) {
    return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  }
  
  console.error('No input state found. Use --input <file> or create state.json');
  process.exit(1);
}

const state = loadState();
if (!state || !Array.isArray(state.subjects)) {
  console.error('Invalid state: missing subjects array');
  process.exit(1);
}

console.log(`✓ Loaded user state: ${state.subjects.length} personal subjects`);

// ---- ARCHIVE LOGIC ----
const allowedSet = new Set(ALLOWED_SUBJECT_IDS);
const results = {
  archived: [],
  skipped: [],
  errors: [],
  details: {}
};

state.subjects.forEach(subj => {
  if (!subj || !subj.id) return;
  
  if (allowedSet.has(subj.id)) {
    results.skipped.push(subj.id);
    results.details[subj.id] = { action: 'kept', reason: 'in-final-catalogue' };
    return;
  }
  
  if (DRY_RUN) {
    results.archived.push(subj.id);
    results.details[subj.id] = { action: 'would-archive', reason: 'not-in-final-catalogue' };
    return;
  }
  
  // EXECUTE: Archive this subject using the store's archiveSubjectFull logic
  try {
    // We need to simulate the archiveSubjectFull function from store.js
    // Since we can't easily import it, we'll inline the logic here
    
    if (!state.archivedSubjects) state.archivedSubjects = {};
    if (state.archivedSubjects[subj.id]) {
      results.errors.push({ id: subj.id, reason: 'already-archived' });
      return;
    }
    
    // Get original registry entry
    const regEntry = curriculum.byId[subj.id] || null;
    
    // Collect all subject-scoped data
    const archiveRecord = {
      subjectId: subj.id,
      originalRegistry: regEntry,
      progress: {
        officialProgress: state.officialProgress ? (state.officialProgress[subj.id] || {}) : {},
        textbookProgress: state.textbookProgress ? (state.textbookProgress[subj.id] || {}) : {}
      },
      notes: state.notes ? state.notes.filter(n => n.subjectId === subj.id) : [],
      xp: state.xp && state.xp.bySubject ? (state.xp.bySubject[subj.id] || 0) : 0,
      revisionHistory: state.revisionHistory ? state.revisionHistory.filter(r => r.subjectId === subj.id) : [],
      quizResults: state.quizResults ? state.quizResults.filter(q => q.subjectId === subj.id) : [],
      sessions: state.sessions ? state.sessions.filter(s => s.subjectId === subj.id) : [],
      exams: state.exams ? state.exams.filter(e => e.subjectId === subj.id) : [],
      tasks: state.tasks ? state.tasks.filter(t => t.subjectId === subj.id) : [],
      cards: state.cards ? state.cards.filter(c => c.subjectId === subj.id) : [],
      syllabus: state.syllabus ? state.syllabus.filter(s => s.subjectId === subj.id) : [],
      archivedAt: new Date().toISOString(),
      archivedBy: 'feat/final-verified-catalogue'
    };
    
    state.archivedSubjects[subj.id] = archiveRecord;
    
    // Remove from active subject selection
    const s = state.subjects.find(x => x.id === subj.id);
    if (s) { s.deselected = true; s.archived = true; }
    
    // Remove from profile selections
    if (state.profile) {
      ['subjects', 'subjectIds', 'mainSubjects'].forEach(key => {
        if (Array.isArray(state.profile[key])) {
          state.profile[key] = state.profile[key].filter(id => id !== subj.id);
        }
      });
    }
    
    results.archived.push(subj.id);
    results.details[subj.id] = { 
      action: 'archived', 
      reason: 'not-in-final-catalogue',
      dataPreserved: {
        officialProgressKeys: Object.keys(archiveRecord.progress.officialProgress).length,
        textbookProgressKeys: Object.keys(archiveRecord.progress.textbookProgress).length,
        notesCount: archiveRecord.notes.length,
        xp: archiveRecord.xp,
        revisionHistoryCount: archiveRecord.revisionHistory.length,
        quizResultsCount: archiveRecord.quizResults.length,
        sessionsCount: archiveRecord.sessions.length,
        examsCount: archiveRecord.exams.length,
        tasksCount: archiveRecord.tasks.length,
        cardsCount: archiveRecord.cards.length,
        syllabusUnitsCount: archiveRecord.syllabus.length
      }
    };
    
  } catch (e) {
    results.errors.push({ id: subj.id, reason: 'archive-failed', error: e.message });
  }
});

// ---- SAVE STATE ----
if (!DRY_RUN) {
  if (OUTPUT_FILE) {
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(state, null, 2), 'utf8');
    console.log(`\n✓ State saved to: ${OUTPUT_FILE}`);
  } else {
    // Save to state.json for next run / browser import
    const stateFile = path.join(__dirname, '..', 'state.json');
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2), 'utf8');
    console.log(`\n✓ State saved to: ${stateFile}`);
  }
}

// ---- GENERATE REPORT ----
const report = {
  timestamp: new Date().toISOString(),
  mode: DRY_RUN ? 'dry-run' : 'execute',
  catalogue: {
    version: 'FINAL VERIFIED CURRICULUM CATALOGUE',
    totalAllowed: ALLOWED_SUBJECT_IDS.length,
    olCount: Object.values(curriculum.byId).filter(s => s.level === 'OL').length,
    alCount: Object.values(curriculum.byId).filter(s => s.level === 'AL').length,
    allowedSubjectIds: ALLOWED_SUBJECT_IDS
  },
  input: {
    totalPersonalSubjects: state.subjects.length,
    personalSubjectIds: state.subjects.map(s => s.id)
  },
  results: {
    archived: results.archived.length,
    skipped: results.skipped.length,
    errors: results.errors.length
  },
  details: results.details
};

fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');
console.log(`✓ Migration report saved to: ${REPORT_PATH}`);

// ---- PRINT SUMMARY ----
console.log('\n═══════════════════════════════════════════════════════════');
console.log('  MIGRATION SUMMARY');
console.log('═══════════════════════════════════════════════════════════');
console.log(`  Personal subjects in state: ${state.subjects.length}`);
console.log(`  Subjects in final catalogue: ${ALLOWED_SUBJECT_IDS.length}`);
console.log(`  ${DRY_RUN ? 'Would archive' : 'Archived'}: ${results.archived.length}`);
console.log(`  Kept (in catalogue): ${results.skipped.length}`);
console.log(`  Errors: ${results.errors.length}`);
console.log('');

if (results.archived.length > 0) {
  console.log(`  ${DRY_RUN ? 'Subjects to archive' : 'Archived subjects'}:`);
  results.archived.forEach(id => {
    const detail = results.details[id];
    console.log(`    - ${id}${detail?.dataPreserved ? ` (data: ${detail.dataPreserved.notesCount} notes, ${detail.dataPreserved.xp} XP, ${detail.dataPreserved.sessionsCount} sessions, ${detail.dataPreserved.cardsCount} cards)` : ''}`);
  });
}

if (results.errors.length > 0) {
  console.log('\n  Errors:');
  results.errors.forEach(e => console.log(`    - ${e.id}: ${e.reason} ${e.error ? '- ' + e.error : ''}`));
}

console.log('\n═══════════════════════════════════════════════════════════');
if (DRY_RUN) {
  console.log('  DRY RUN COMPLETE - No changes made.');
  console.log('  Run with --execute to apply the migration.');
} else {
  console.log('  MIGRATION COMPLETE - Changes applied.');
  console.log('  All archived data is preserved in state.archivedSubjects');
  console.log('  Use scripts/unarchive-subjects.js to rollback if needed.');
}
console.log('═══════════════════════════════════════════════════════════');