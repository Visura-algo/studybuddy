/**
 * Unarchive Subjects Rollback Script
 * 
 * Restores subjects archived by archive-excluded-subjects.js
 * 
 * Usage:
 *   node scripts/unarchive-subjects.js [--all] [--subject <id>] [--input <file>] [--output <file>]
 * 
 * Options:
 *   --all            : Restore ALL archived subjects
 *   --subject <id>   : Restore a specific subject (can be repeated)
 *   --input <file>   : Input state file (default: state.json)
 *   --output <file>  : Output state file (default: state.json)
 * 
 * At least one of --all or --subject must be provided.
 */

const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const RESTORE_ALL = args.includes('--all');
const SUBJECT_IDS = [];
let i = 0;
while (i < args.length) {
  if (args[i] === '--subject' && args[i + 1]) {
    SUBJECT_IDS.push(args[i + 1]);
    i += 2;
  } else {
    i++;
  }
}
const INPUT_FILE = args.find((a, i) => a === '--input' && args[i + 1]) ? args[args.indexOf('--input') + 1] : null;
const OUTPUT_FILE = args.find((a, i) => a === '--output' && args[i + 1]) ? args[args.indexOf('--output') + 1] : null;

if (!RESTORE_ALL && SUBJECT_IDS.length === 0) {
  console.error('ERROR: Must specify --all or --subject <id>');
  process.exit(1);
}

console.log('═══════════════════════════════════════════════════════════');
console.log('  ARROWSTUDY - Unarchive Subjects Rollback');
console.log('═══════════════════════════════════════════════════════════');
console.log(`Mode: ${RESTORE_ALL ? 'RESTORE ALL' : 'RESTORE SELECTED: ' + SUBJECT_IDS.join(', ')}`);
console.log('');

// ---- LOAD STATE ----
function loadState() {
  if (INPUT_FILE) {
    if (!fs.existsSync(INPUT_FILE)) {
      console.error(`Input file not found: ${INPUT_FILE}`);
      process.exit(1);
    }
    return JSON.parse(fs.readFileSync(INPUT_FILE, 'utf8'));
  }
  
  const stateFile = path.join(__dirname, '..', 'state.json');
  if (fs.existsSync(stateFile)) {
    return JSON.parse(fs.readFileSync(stateFile, 'utf8'));
  }
  
  console.error('No state file found. Use --input <file>');
  process.exit(1);
}

const state = loadState();
if (!state || !state.archivedSubjects) {
  console.error('No archivedSubjects found in state. Nothing to restore.');
  process.exit(0);
}

console.log(`✓ Loaded state with ${Object.keys(state.archivedSubjects).length} archived subjects`);

// ---- DETERMINE WHAT TO RESTORE ----
const toRestore = RESTORE_ALL 
  ? Object.keys(state.archivedSubjects)
  : SUBJECT_IDS.filter(id => state.archivedSubjects[id]);

if (toRestore.length === 0) {
  console.log('No matching archived subjects to restore.');
  process.exit(0);
}

console.log(`\nRestoring ${toRestore.length} subject(s):`);
toRestore.forEach(id => console.log(`  - ${id}`));

// ---- RESTORE LOGIC ----
const results = { restored: [], skipped: [], errors: [] };

toRestore.forEach(subjectId => {
  const record = state.archivedSubjects[subjectId];
  if (!record) {
    results.skipped.push({ id: subjectId, reason: 'not-found-in-archive' });
    return;
  }
  
  try {
    // Restore progress
    if (state.officialProgress && record.progress?.officialProgress) {
      state.officialProgress[subjectId] = record.progress.officialProgress;
    }
    if (state.textbookProgress && record.progress?.textbookProgress) {
      state.textbookProgress[subjectId] = record.progress.textbookProgress;
    }
    
    // Restore notes
    if (Array.isArray(state.notes) && record.notes?.length) {
      state.notes.push(...record.notes);
    }
    
    // Restore XP
    if (state.xp && state.xp.bySubject && record.xp) {
      state.xp.bySubject[subjectId] = record.xp;
      if (state.xp.transactions && record.xpTransactions) {
        state.xp.transactions.push(...record.xpTransactions);
        state.xp.total = (state.xp.total || 0) + record.xpTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      }
    }
    
    // Restore revision history
    if (Array.isArray(state.revisionHistory) && record.revisionHistory?.length) {
      state.revisionHistory.push(...record.revisionHistory);
    }
    
    // Restore quiz results
    if (Array.isArray(state.quizResults) && record.quizResults?.length) {
      state.quizResults.push(...record.quizResults);
    }
    
    // Restore sessions
    if (Array.isArray(state.sessions) && record.sessions?.length) {
      state.sessions.push(...record.sessions);
    }
    
    // Restore exams
    if (Array.isArray(state.exams) && record.exams?.length) {
      state.exams.push(...record.exams);
    }
    
    // Restore tasks
    if (Array.isArray(state.tasks) && record.tasks?.length) {
      state.tasks.push(...record.tasks);
    }
    
    // Restore cards
    if (Array.isArray(state.cards) && record.cards?.length) {
      state.cards.push(...record.cards);
    }
    
    // Restore syllabus
    if (Array.isArray(state.syllabus) && record.syllabus?.length) {
      state.syllabus.push(...record.syllabus);
    }
    
    // Remove from archive
    delete state.archivedSubjects[subjectId];
    
    // Restore active selection flag
    if (Array.isArray(state.subjects)) {
      const s = state.subjects.find(x => x.id === subjectId);
      if (s) { delete s.deselected; delete s.archived; }
    }
    
    results.restored.push(subjectId);
    console.log(`  ✓ Restored: ${subjectId}`);
    
  } catch (e) {
    results.errors.push({ id: subjectId, reason: 'restore-failed', error: e.message });
    console.log(`  ✗ Failed: ${subjectId} - ${e.message}`);
  }
});

// ---- SAVE STATE ----
const outputPath = OUTPUT_FILE || path.join(__dirname, '..', 'state.json');
fs.writeFileSync(outputPath, JSON.stringify(state, null, 2), 'utf8');
console.log(`\n✓ State saved to: ${outputPath}`);

// ---- SUMMARY ----
console.log('\n═══════════════════════════════════════════════════════════');
console.log('  ROLLBACK SUMMARY');
console.log('═══════════════════════════════════════════════════════════');
console.log(`  Restored: ${results.restored.length}`);
console.log(`  Skipped: ${results.skipped.length}`);
console.log(`  Errors: ${results.errors.length}`);

if (results.errors.length > 0) {
  console.log('\n  Errors:');
  results.errors.forEach(e => console.log(`    - ${e.id}: ${e.reason} - ${e.error}`));
}

console.log('\n═══════════════════════════════════════════════════════════');
console.log('  ROLLBACK COMPLETE');
console.log('═══════════════════════════════════════════════════════════');