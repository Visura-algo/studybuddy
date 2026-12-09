/* StudyBuddy tutor 1000-question coverage check (built-in tutor, blank state:
   no notes/cards/cloud — pass = on-topic answer, not the topic-menu fallback).
   Run: node tests/tutor-coverage.js  (also part of npm test) */
const assert = require('node:assert');
const C = require('../js/store.js');
const { TOPICS, TEMPLATES } = require('./tutor-topics.js');
const state = C.blankState({ name: 'Coverage Test', email: 'cov@test.local' });
let total = 0, pass = 0;
const fails = [];
for (const [subject, topics] of Object.entries(TOPICS)) {
  let sPass = 0, sTotal = 0;
  topics.forEach(([topic, keys]) => {
    TEMPLATES.forEach(makeQ => {
      const a = C.tutorAnswer(makeQ(topic), state);
      const ok = !a.startsWith('Here are topics') && keys.some(k => a.toLowerCase().includes(k.toLowerCase()));
      total++; sTotal++;
      if (ok) { pass++; sPass++; } else fails.push(subject + ': ' + topic);
    });
  });
  console.log(subject + ': ' + sPass + '/' + sTotal);
}
console.log('TOTAL ' + pass + '/' + total);
if (fails.length) console.log('Failing:', [...new Set(fails)].join('; '));
assert.strictEqual(pass, total, 'built-in tutor must answer all 1000 coverage questions on-topic');
console.log('Tutor coverage 1000/1000 OK');
