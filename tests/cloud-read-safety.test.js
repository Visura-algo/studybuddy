/* Phase C0 cloud-read safety tests — run: node tests/cloud-read-safety.test.js
   Simulates the app.js initial-read + push flow (resolveInitialCloudState /
   canPushCloud / isStaleCloudResponse / singleFlight from js/store.js) against
   a fake cloud row store. No network, no Supabase, no localStorage. */
const assert = require('node:assert');
const C = require('../js/store.js');

let passed = 0;
function check(name, fn) { return Promise.resolve().then(fn).then(() => { passed++; console.log('  ok -', name); }); }

const user = { name: 'Test', email: 't@example.com' };
function localStateWith(taskTitle) {
  const s = C.blankState(user);
  s.subjects = [{ id: 'local-subj', name: 'Mathematics', color: '#7c6cff' }]; // explicit student selection (no auto-assigns)
  s.tasks = [{ id: 'local-task', title: taskTitle, subjectId: '', due: '', priority: 'medium', done: false }];
  return s;
}
function remoteStateWith(taskTitle) {
  const s = C.blankState(user);
  s.tasks = [{ id: 'remote-task', title: taskTitle, subjectId: '', due: '', priority: 'medium', done: false }];
  s.xp = { total: 50, transactions: [{ id: 'tx1', amount: 50 }] };
  return s;
}
/* Fake tri-state fetch mirroring app.js fetchCloudState outcomes. */
function fakeFetch(kind, remoteRow) {
  return async () => {
    if (kind === 'data') return { status: 'data', row: remoteRow };
    if (kind === 'empty') return { status: 'empty' };
    if (kind === 'malformed') return { status: 'error', error: new Error('Malformed cloud state row') };
    return { status: 'error', error: new Error(kind) }; // network|timeout|permission|server
  };
}
/* Simulated enterCloudApp resolution + gated push (mirrors app.js wiring). */
async function simulateEnter({ fetchKind, remoteRow, localCached, blank }) {
  const upserts = [];
  const res = await fakeFetch(fetchKind, remoteRow)();
  const resolved = C.resolveInitialCloudState({
    fetchStatus: res.status,
    remoteState: res.row ? res.row.state : null,
    remoteUpdatedAt: res.row ? res.row.updated_at : null,
    localState: localCached || null,
    blankState: blank
  });
  const sync = { ready: resolved.ready, verifiedEmpty: resolved.verifiedEmpty, degraded: resolved.degraded };
  const push = () => { if (C.canPushCloud(sync)) upserts.push(JSON.parse(JSON.stringify(resolved.initial))); };
  push(); push(); // login-time save() + a later edit save()
  return { resolved, sync, upserts, initial: resolved.initial };
}
const ROW = () => ({ updated_at: '2026-12-12T00:00:00.000Z', state: remoteStateWith('remote task') });

(async () => {
  console.log('Phase C0 cloud-read safety tests');

  await check('1. existing cloud record loads and merges; pushes allowed', async () => {
    const r = await simulateEnter({ fetchKind: 'data', remoteRow: ROW(), localCached: localStateWith('local task'), blank: C.blankState(user) });
    assert.strictEqual(r.sync.ready, true);
    assert.strictEqual(r.resolved.baseSyncedAt, '2026-12-12T00:00:00.000Z');
    assert.ok(r.initial.tasks.some(t => t.id === 'local-task') && r.initial.tasks.some(t => t.id === 'remote-task'));
    assert.strictEqual(r.initial.xp.total, 50);
    assert.strictEqual(r.upserts.length, 2);
  });

  await check('2. confirmed missing record (empty) handled as genuine new cloud state', async () => {
    const local = localStateWith('my task');
    const r = await simulateEnter({ fetchKind: 'empty', remoteRow: null, localCached: local, blank: C.blankState(user) });
    assert.strictEqual(r.sync.ready, true); assert.strictEqual(r.sync.verifiedEmpty, true);
    assert.deepStrictEqual(r.initial.tasks.map(t => t.title), ['my task']);
    assert.strictEqual(r.upserts.length, 2);
  });

  for (const [n, kind] of [[3, 'network'], [4, 'timeout'], [5, 'permission'], [6, 'malformed']]) {
    await check(`${n}. ${kind} failure preserves local data and blocks pushes`, async () => {
      const local = localStateWith('precious local task');
      const before = JSON.stringify(local);
      const r = await simulateEnter({ fetchKind: kind, remoteRow: ROW(), localCached: local, blank: C.blankState(user) });
      assert.strictEqual(r.sync.ready, false); assert.strictEqual(r.sync.degraded, true); assert.strictEqual(r.sync.verifiedEmpty, false);
      assert.strictEqual(r.upserts.length, 0); // no unsafe initialisation / overwrite
      assert.strictEqual(JSON.stringify(local), before); // local intact
      assert.strictEqual(r.initial, local);
    });
  }

  await check('7. account switch during pending request: response is stale', async () => {
    const tokenA = { seq: 1, userId: 'A' };
    const currentAfterSwitch = { seq: 2, userId: 'B' };
    assert.strictEqual(C.isStaleCloudResponse(tokenA, currentAfterSwitch), true);
    assert.strictEqual(C.isStaleCloudResponse(tokenA, { seq: 1, userId: 'A' }), false);
    assert.strictEqual(C.isStaleCloudResponse(tokenA, { seq: 1, userId: null }), true);
    assert.strictEqual(C.isStaleCloudResponse(null, currentAfterSwitch), true);
  });

  await check('8. old-account response cannot overwrite the new account', async () => {
    // B entered (seq2). A's late 'data' response arrives: app discards before applying.
    const tokenA = { seq: 1, userId: 'A' };
    const bInitial = localStateWith('B local');
    const wouldApply = !C.isStaleCloudResponse(tokenA, { seq: 2, userId: 'B' });
    assert.strictEqual(wouldApply, false);
    assert.deepStrictEqual(bInitial.tasks.map(t => t.title), ['B local']);
  });

  await check('9. failed read followed by successful retry merges and unblocks', async () => {
    const local = localStateWith('offline edit');
    const first = await simulateEnter({ fetchKind: 'network', remoteRow: ROW(), localCached: local, blank: C.blankState(user) });
    assert.strictEqual(first.upserts.length, 0);
    // retry resolves with data: merge current (degraded) state with remote
    const resolved = C.resolveInitialCloudState({ fetchStatus: 'data', remoteState: ROW().state, remoteUpdatedAt: ROW().updated_at, localState: first.initial, blankState: first.initial });
    assert.strictEqual(resolved.ready, true);
    assert.ok(resolved.initial.tasks.some(t => t.id === 'local-task'));
    assert.ok(resolved.initial.tasks.some(t => t.id === 'remote-task'));
    assert.strictEqual(resolved.initial.xp.total, 50);
  });

  await check('10. failed read on fresh device cannot trigger unsafe cloud initialisation', async () => {
    const r = await simulateEnter({ fetchKind: 'network', remoteRow: ROW(), localCached: null, blank: C.blankState(user) });
    assert.strictEqual(r.sync.ready, false);
    assert.strictEqual(r.upserts.length, 0); // blank state NEVER reaches cloud
  });

  await check('11. local data remains intact after failed read (no mutation)', async () => {
    const local = localStateWith('keep me');
    local.syllabus = [{ id: 'u1', subjectId: local.subjects[0].id, title: 'U', topics: [{ id: 't1', title: 'T', done: true }] }];
    const snapshot = JSON.stringify(local);
    const r = await simulateEnter({ fetchKind: 'server', remoteRow: ROW(), localCached: local, blank: C.blankState(user) });
    assert.strictEqual(JSON.stringify(r.initial), snapshot);
    assert.strictEqual(r.upserts.length, 0);
  });

  await check('12. confirmed empty state can be initialised safely (fresh device)', async () => {
    const blank = C.blankState(user);
    const r = await simulateEnter({ fetchKind: 'empty', remoteRow: null, localCached: null, blank });
    assert.strictEqual(r.sync.ready, true); assert.strictEqual(r.sync.verifiedEmpty, true);
    assert.strictEqual(r.initial, blank);
    assert.strictEqual(r.upserts.length, 2); // first push creates the cloud row
  });

  await check('single-flight: concurrent pushes execute once, next call after settle runs again', async () => {
    let runs = 0;
    const fn = C.singleFlight(async () => { runs++; await new Promise(res => setTimeout(res, 20)); return runs; });
    const p1 = fn(), p2 = fn(), p3 = fn();
    assert.strictEqual(p1, p2); assert.strictEqual(p2, p3);
    await Promise.all([p1, p2, p3]);
    assert.strictEqual(runs, 1);
    await fn();
    assert.strictEqual(runs, 2);
  });

  console.log(`\nAll ${passed} Phase C0 safety tests passed ✅`);
})().catch(e => { console.error('FAILED:', e); process.exit(1); });
