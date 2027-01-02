/* ArrowStudy UI — vanilla JS, local-first (localStorage). All data stays on device
   until Supabase cloud sync is connected (see BLOCKERS.md / backend/). */
(function () {
  'use strict';
  const C = window.StudyCore;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => [...(c || document).querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const val = (f, n) => { const el = f.elements.namedItem(n); return el ? el.value.trim() : ''; };
  const todayISO = () => C.isoDay(new Date());

  const ACC_KEY = 'sb_accounts_v1', SES_KEY = 'sb_session_v1';
  const stateKey = email => 'sb_state_v1_' + email;

  let state = null;
  let view = 'dashboard';
  let calOffset = 0, selectedDay = null, taskSubjectFilter = '';
  let flipped = false, editingNoteId = null, noteQuery = '', editingTaskId = null, pendingNoteSubject = '';
  let quiz = null, labResult = '';
  let navFocus = '';
  let ovPeriod = 'this';
  /* One focus timer only: the FT engine (initialized with the focus-timer
     block below) drives Home, Focus Centre, mini pill and PiP alike. */
  let chat = [];
  let openDocId = null;
  let dailyReaction = '';
  const PET_FB = { dragon: '🐲', fox: '🦊', owl: '🦉', cat: '🐱', panda: '🐼', rabbit: '🐰' };
  const PET_NAMES = { dragon: 'Dragon', fox: 'Fox', owl: 'Owl', cat: 'Cat', panda: 'Panda', rabbit: 'Rabbit' };
  let tutorBusy = false, lastFailedQ = '';

  /* ---------- cloud (Supabase) — optional; local-only mode if not configured ---------- */
  const SB_CFG = window.SB_CONFIG || {};
  const SB_RECOVERY = location.hash.includes('type=recovery'); // capture before supabase-js parses/clears the URL
  let cloud = null, cloudUser = null, cloudTimer = null, suppressCloud = false;
  /* Phase C0: cloud writes stay blocked until the initial read conclusively
     resolves ('data' or confirmed 'empty'); 'error' = degraded, never empty. */
  let cloudSyncState = { ready: false, verifiedEmpty: false, degraded: false };
  let cloudSessionSeq = 0; // bumped on login/logout; stale async responses are discarded
  try {
    if (SB_CFG.supabaseUrl && SB_CFG.supabaseAnonKey && window.supabase) {
      cloud = window.supabase.createClient(SB_CFG.supabaseUrl, SB_CFG.supabaseAnonKey);
    }
  } catch (e) { cloud = null; }

  function scheduleCloudSave() {
    if (!cloud || !cloudUser || suppressCloud) return;
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(pushCloudState, 800);
  }
  function flushCloudSave() {
    if (cloudTimer) { clearTimeout(cloudTimer); cloudTimer = null; }
    return pushCloudState();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushCloudSave(); });
  window.addEventListener('pagehide', () => flushCloudSave());
  let baseSyncedAt = null, pushRetries = 0;
  async function doPushCloudState() {
    if (!cloud || !cloudUser || !state) return;
    if (!C.canPushCloud(cloudSyncState)) {
      /* Initial cloud read inconclusive: pushing now could overwrite unseen
         cloud progress with stale local state. Local saves already happened
         synchronously in save(); retry resolution runs in the background. */
      const el = $('#syncStatus');
      if (el) el.textContent = '⚠ Waiting for a safe cloud check before syncing — progress is saved on this device meanwhile.';
      return;
    }
    try {
      // Conflict check: if the server row changed since we loaded it (another
      // device/session saved meanwhile), merge per-collection instead of
      // blindly overwriting with this session's stale whole document.
      const { data: row, error: fetchErr } = await cloud.from('study_state').select('updated_at').eq('user_id', cloudUser.id).maybeSingle();
      if (fetchErr) throw fetchErr;
      if (row && baseSyncedAt && row.updated_at !== baseSyncedAt) {
        const { data: fullRow, error: fullErr } = await cloud.from('study_state').select('state').eq('user_id', cloudUser.id).maybeSingle();
        if (fullErr) throw fullErr;
        state = C.mergeCloudStates(state, (fullRow && fullRow.state) || {});
        C.ensureLearningState(state);
        suppressCloud = true; save(); suppressCloud = false;
      }
      const nowIso = new Date().toISOString();
      const { error } = await cloud.from('study_state').upsert(
        { user_id: cloudUser.id, state: C.sanitizeForCloud(state), updated_at: nowIso },
        { onConflict: 'user_id' });
      if (error) throw error;
      baseSyncedAt = nowIso; pushRetries = 0;
      suppressCloud = true; state.lastSyncedAt = nowIso; save(); suppressCloud = false;
      const el = $('#syncStatus');
      if (el) el.textContent = `synced ${new Date(nowIso).toLocaleString()} · also saved on this device`;
    } catch (e) {
      pushRetries++;
      const el = $('#syncStatus');
      if (el) el.textContent = '⚠ Cloud save failed — retrying automatically… (progress is kept on this device meanwhile)';
      if (pushRetries <= 3) {
        clearTimeout(cloudTimer);
        cloudTimer = setTimeout(() => { pushCloudState(); }, 4000);
      } else if (pushRetries === 4) {
        toast('⚠ Cloud save is failing — your progress is saved on this device and will sync when the connection is back.');
      }
    }
  }
  /* Single-flight (Phase C0): save/debounce/flush/retry can never run two
     pushes concurrently against interleaved snapshots. */
  const pushCloudState = C.singleFlight(doPushCloudState);
  /* Tri-state fetch (Phase C0): 'data' | confirmed 'empty' | inconclusive 'error'.
     maybeSingle: data=null + error=null means genuinely no row. A row without
     state, any PostgREST error, or an exception is inconclusive — never 'empty'. */
  /* DB assignment backstop (migration 20261217): best-effort only. When the
     migration is not applied the RPC errors and is swallowed — the local
     ledger (synced in study_state) remains authoritative. Never blocks C0 gate. */
  function cloudAssignDailyQuestion(slot, dateKey) {
    if (!cloud || !cloudUser || !slot || !slot.questionId || !C.canPushCloud(cloudSyncState)) return;
    cloud.rpc('sb_assign_daily_question', { p_date: dateKey, p_subject: slot.subject, p_question_id: slot.questionId }).then(() => {}, () => {});
  }
  function cloudImportAssignments() {
    if (!cloud || !cloudUser || !state || !C.canPushCloud(cloudSyncState)) return;
    if (!Array.isArray(state.questionAssignments) || !state.questionAssignments.length) return;
    const rows = state.questionAssignments.slice(0, 5000).map(a => ({ question_id: a.questionId, subject: a.subject || '', date: a.date || a.setId || '', correct: a.correct, answered_at: a.answeredAt || '' }));
    const sigKey = 'sb_daily_import_' + cloudUser.id;
    const sig = rows.length + ':' + rows[0].question_id + ':' + rows[rows.length - 1].question_id;
    try { if (localStorage.getItem(sigKey) === sig) return; } catch (e) {}
    cloud.rpc('sb_import_daily_assignments', { p_rows: rows }).then(({ error }) => {
      if (!error) { try { localStorage.setItem(sigKey, sig); } catch (e) {} }
    }, () => {});
  }
  async function fetchCloudState(user) {
    try {
      const { data, error } = await cloud.from('study_state').select('updated_at,state').eq('user_id', user.id).maybeSingle();
      if (error) return { status: 'error', error };
      if (data && data.state) return { status: 'data', row: data };
      if (data) return { status: 'error', error: new Error('Malformed cloud state row') };
      return { status: 'empty' };
    } catch (e) { return { status: 'error', error: e }; }
  }
  function setSyncStatusDegraded() {
    const el = $('#syncStatus');
    if (el) el.textContent = '⚠ Could not verify cloud data yet — syncing paused, progress saved on this device. Retrying…';
  }
  /* After a degraded (inconclusive) initial read: keep retrying the read only —
     never push — until it conclusively resolves, then merge and unblock. */
  function scheduleInitialCloudRetry(token) {
    setTimeout(async () => {
      if (C.isStaleCloudResponse(token, { seq: cloudSessionSeq, userId: cloudUser && cloudUser.id }) || !cloudUser || !state) return;
      const res = await fetchCloudState(cloudUser);
      if (C.isStaleCloudResponse(token, { seq: cloudSessionSeq, userId: cloudUser && cloudUser.id })) return;
      if (res.status === 'error') { setSyncStatusDegraded(); scheduleInitialCloudRetry(token); return; }
      const resolved = C.resolveInitialCloudState({
        fetchStatus: res.status,
        remoteState: res.row ? res.row.state : null,
        remoteUpdatedAt: res.row ? res.row.updated_at : null,
        localState: state, blankState: state
      });
      state = resolved.initial;
      baseSyncedAt = resolved.baseSyncedAt;
      cloudSyncState = { ready: resolved.ready, verifiedEmpty: resolved.verifiedEmpty, degraded: resolved.degraded };
      C.ensureLearningState(state); // merged state may predate learning fields (mirrors enterApp)
      suppressCloud = true; save(); suppressCloud = false;
      toast('☁️ Cloud check complete — syncing resumed safely.');
      pushCloudState();
    }, 5000);
  }
  async function fetchProfileStatus(userId) {
    try { const { data } = await cloud.from('profiles').select('status').eq('id', userId).maybeSingle(); return data && data.status; } catch (e) { return null; }
  }
  async function syncProfile(user) {
    try {
      const payload = {
        display_name: state.user.name,
        language: state.settings.lang, level: (state.profile && state.profile.level) || null,
        last_login_at: new Date().toISOString(), updated_at: new Date().toISOString()
      };
      /* Typed academic fields (migration 20261216): separate best-effort update so
         pre-migration projects keep the legacy payload above working unchanged. */
      try {
        const p = state.profile || {};
        const acad = {
          first_name: p.firstName || null, last_name: p.lastName || null,
          grade: p.grade ? +p.grade : null, school_name: p.school || null,
          school_visibility: p.schoolVisibility || 'private',
          medium: p.medium || null, exam_year: p.examYear ? +p.examYear : null,
          stream: p.stream || null,
          registration_status: p.registrationStatus === 'completed' ? 'complete' : (p.registrationStatus || 'incomplete'),
          updated_at: new Date().toISOString()
        };
        cloud.from('profiles').update(acad).eq('id', user.id).then(() => {}, () => {});
      } catch (e) { /* columns absent until migration applies — ignore */ }
      // Profile rows are created by the handle_new_user trigger at sign-up, and the
      // authenticated role has UPDATE (own-row RLS) but not INSERT on profiles —
      // an upsert therefore 403s on its insert step. Update first; only insert
      // when the trigger row is genuinely missing (legacy accounts).
      const { error } = await cloud.from('profiles').update(payload).eq('id', user.id);
      if (error) throw error;
      const { data: existing } = await cloud.from('profiles').select('id').eq('id', user.id).maybeSingle();
      if (!existing) {
        await cloud.from('profiles').insert(Object.assign({ id: user.id }, payload));
      }
    } catch (e) { /* profiles are best-effort; app data sync is unaffected */ }
  }
  function trackActivity(type, feature) {
    if (cloud && cloudUser) { cloud.from('user_activity').insert({ user_id: cloudUser.id, event_type: type, feature: feature || null }).then(() => {}, () => {}); }
  }
  async function enterCloudApp(user, fallbackName) {
    if ((await fetchProfileStatus(user.id)) === 'suspended') {
      cloudUser = null;
      try { await cloud.auth.signOut(); } catch (e) {}
      logout();
      setTimeout(() => toast('🚫 This account is suspended. Please contact support.'), 300);
      return false;
    }
    const token = { seq: ++cloudSessionSeq, userId: user.id };
    cloudUser = user;
    cloudSyncState = { ready: false, verifiedEmpty: false, degraded: false }; // blocked until conclusive read
    const email = user.email;
    const name = (user.user_metadata && user.user_metadata.full_name) || fallbackName || email.split('@')[0];
    const res = await fetchCloudState(user);
    if (C.isStaleCloudResponse(token, { seq: cloudSessionSeq, userId: cloudUser && cloudUser.id })) return false; // account switched/logged out mid-request: discard
    const resolved = C.resolveInitialCloudState({
      fetchStatus: res.status,
      remoteState: res.row ? res.row.state : null,
      remoteUpdatedAt: res.row ? res.row.updated_at : null,
      localState: loadState(email),
      blankState: C.blankState({ name, email })
    });
    baseSyncedAt = resolved.baseSyncedAt;
    cloudSyncState = { ready: resolved.ready, verifiedEmpty: resolved.verifiedEmpty, degraded: resolved.degraded };
    const initial = resolved.initial;
    initial.user = { name: (initial.user && initial.user.name && initial.user.name !== 'Student') ? initial.user.name : name, email };
    enterApp(email, initial);
    if (cloudSyncState.degraded) { setSyncStatusDegraded(); scheduleInitialCloudRetry(token); }
    else cloudImportAssignments(); // reconcile historical local assignments into the DB table (idempotent)
    syncServerXp().then(() => { if (state) { save(); if (['dashboard', 'daily', 'pet'].includes(view)) renderView(); } });
    syncServerPro().then(() => { if (state) { save(); renderNav(); if (view === 'dashboard' || view === 'settings') renderView(); } });
    loadServerDaily().then(() => syncPendingDaily());
    syncProfile(user);
    trackActivity('sign_in');
    return true;
  }

      /* Simplification (2026-12): six top-level areas. Study/Planner/Revision/
     Progress are hub views linking to the existing views below — every old
     route stays reachable and unchanged; hubs only reorganize discovery. */
  const NAV_GROUPS = [
    { label: 'navMain', items: [
      { view: 'dashboard', focus: '', icon: 'home', fb: '🏠', key: 'home' },
      { view: 'study', focus: '', icon: 'book-open', fb: '📚', key: 'areaStudy' },
      { view: 'planner', focus: '', icon: 'calendar', fb: '🗓️', key: 'areaPlanner', badge: 'overdue' },
      { view: 'revisionHub', focus: '', icon: 'refresh-ccw', fb: '🔁', key: 'areaRevision', badge: 'revision' },
      { view: 'library', focus: '', icon: 'library', fb: '📚', key: 'navLibrary' },
      { view: 'papers', focus: '', icon: 'file-text', fb: '📄', key: 'navPapers' },
      { view: 'community', focus: '', icon: 'users', fb: '👥', key: 'navCommunity' },
      { view: 'tutor', focus: '', icon: 'bot', fb: '🤖', key: 'askAi' },
      { view: 'progress', focus: '', icon: 'trending-up', fb: '📊', key: 'areaProgress' } ] }
  ];
  /* Community study rooms: enabled locally (data stays on this device via
     commLoad/localStorage until the server migration + RLS pgTAP suite pass;
     cloud sync for community remains gated off — see communityLocalNote). */
  const COMMUNITY_ENABLED = true;
  const NAV_ITEMS = NAV_GROUPS.flatMap(g => g.items).filter(it => COMMUNITY_ENABLED || it.view !== 'community');
  /* Which area highlights while a sub-view is open (routes themselves unchanged). */
  const VIEW_AREA = { curriculum: 'study', syllabus: 'study', syllabusLibrary: 'study', notes: 'study',
    tasks: 'planner', exams: 'planner', focus: 'planner',
    revision: 'revisionHub', daily: 'revisionHub', mistakes: 'revisionHub',
    analytics: 'progress', achievements: 'progress', pet: 'progress', settings: 'progress', papers: 'papers', community: 'community', library: 'library', saved: 'library', textbooks: 'library' };
  const t = k => window.sbT(k, state ? state.settings.lang : 'en');
  const subj = id => (state.subjects.find(s => s.id === id) || {}).name || '—';
  const subjColor = id => (state.subjects.find(s => s.id === id) || {}).color || '#7c6cff';
  const subjectOptions = (sel, allLabel) =>
    (allLabel ? `<option value="">${esc(allLabel)}</option>` : '') +
    state.subjects.filter(s => !s.deselected).map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');

  /* ---------- persistence ---------- */
  const accounts = () => { try { return JSON.parse(localStorage.getItem(ACC_KEY)) || {}; } catch { return {}; } };
  const saveAccounts = a => localStorage.setItem(ACC_KEY, JSON.stringify(a));
  function save() {
    if (!state || !state.user) return;
    localStorage.setItem(stateKey(state.user.email), JSON.stringify(state));
    const el = $('#syncStatus');
    if (el) el.textContent = state.lastSyncedAt
      ? `synced ${new Date(state.lastSyncedAt).toLocaleString()} · also saved on this device`
      : 'saved on this device (offline-first)';
    scheduleCloudSave();
    sbSchedulePush();
  }
  /* ---------- Android app bridge (Capacitor SbBridge plugin; no-op on the web) ----------
     Pushes a sanitized display snapshot to the native home-screen widgets and
     consumes widget-originated actions (deep links, queued task toggles).
     NEVER sends tokens/passwords/question answers — see WidgetStore.java. */
  const sbBridge = () => { try { return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SbBridge) || null; } catch (e) { return null; } };
  let _sbPushTimer = null;
  function sbCatIdForSubject(s) {
    if (!window.SB_Curriculum || !s) return null;
    if (s.slug && SB_Curriculum.byId[s.slug]) return s.slug;
    const hit = SB_Curriculum.ALL.find(c => c.name === s.name);
    return hit ? hit.id : null;
  }
  function sbPushSnapshot() {
    const b = sbBridge();
    if (!b || !state || !state.user) return;
    try {
      const snap = C.buildWidgetSnapshot(state, {
        today: C.localDateKey(new Date()),
        officialSubjects: (window.SB_OfficialSyllabus && SB_OfficialSyllabus.subjects) || {},
        catIdForSubject: sbCatIdForSubject,
        hideQuestions: state.settings && state.settings.widgetHideQuestions === false ? false : true,
        lastSync: state.lastSyncedAt ? new Date(state.lastSyncedAt).getTime() : Date.now()
      });
      snap.route = view; // lets Android back-navigation return to Dashboard first
      b.pushSnapshot(snap).catch(() => {});
    } catch (e) { /* widgets are best-effort; the web app never depends on them */ }
  }
  function sbSchedulePush() {
    if (!sbBridge()) return;
    clearTimeout(_sbPushTimer);
    _sbPushTimer = setTimeout(sbPushSnapshot, 800);
  }
  async function sbConsumeNativeIntents() {
    const b = sbBridge();
    if (!b || !state) return;
    try {
      const t = await b.consumePendingToggles();
      const ids = (t && t.taskIds) || [];
      let applied = 0;
      ids.forEach(id => {
        const tk = (state.tasks || []).find(x => x.id === id);
        if (tk) { tk.done = !tk.done; applied++; }
      });
      if (applied) { save(); toast(`📱 Synced ${applied} task change${applied > 1 ? 's' : ''} from your home-screen widget`); }
      const r = await b.consumeRoute();
      const route = r && r.route;
      const routes = ['dashboard', 'tasks', 'syllabus', 'curriculum', 'daily', 'tutor', 'pet', 'achievements', 'textbooks', 'syllabusLibrary', 'settings', 'focus', 'revision', 'notes', 'exams', 'mistakes', 'analytics'];
      if (route && routes.includes(route) && route !== view) showView(route);
    } catch (e) { /* offline/not native: nothing to consume */ }
  }
  window.__sbShowView = v => { if (state && v) showView(v); };
  /* ---- Pro payment proof upload (Supabase storage, best-effort) ---- */
  async function uploadProProof(file) {
    try {
      if (!cloud || !cloudUser || !file) return '';
      const path = cloudUser.id + '/pro-' + Date.now() + '-' + String(file.name || 'receipt').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
      const { error } = await cloud.storage.from('pro-receipts').upload(path, file, { upsert: false });
      if (error) { console.warn('ArrowStudy: receipt upload failed', error.message); return ''; }
      const pub = cloud.storage.from('pro-receipts').getPublicUrl(path);
      return (pub && pub.data && pub.data.publicUrl) || '';
    } catch (e) { return ''; }
  }
  function loadState(email) {
    try { const raw = localStorage.getItem(stateKey(email)); if (raw) return JSON.parse(raw); } catch (e) { /* fall through */ }
    return null;
  }
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 3800);
  }

  /* ---------- client error log (beta diagnostics; attached to bug reports) ---------- */
  const errorLog = [];
  try { (JSON.parse(localStorage.getItem('sb_error_log') || '[]') || []).forEach(e => errorLog.push(e)); } catch (e) {}
  function logClientError(msg, src) {
    const entry = { msg: String(msg || 'Unknown error').slice(0, 300), src: String(src || '').slice(0, 160), at: new Date().toISOString(), page: location.pathname + '#' + view };
    errorLog.push(entry);
    if (errorLog.length > 20) errorLog.shift();
    try { localStorage.setItem('sb_error_log', JSON.stringify(errorLog)); } catch (e) {}
  }
  window.addEventListener('error', e => logClientError(e.message || 'Script error', e.filename || ''));
  window.addEventListener('unhandledrejection', e => logClientError((e.reason && e.reason.message) || String(e.reason || 'Unhandled rejection'), 'promise'));
  function recentErrorLog() { return errorLog.slice(-5); }

  /* ---------- daily quote (device preference, like theme; synced across tabs via storage events) ---------- */
  const QUOTE_KEY = 'sb_quote_pref_v1';
  let quoteMem = null, quoteState = null;
  function writeQuoteState(st) {
    quoteState = st; quoteMem = st;
    try { localStorage.setItem(QUOTE_KEY, JSON.stringify(st)); } catch (e) { /* in-memory fallback keeps this session working */ }
    return st;
  }
  function loadQuoteState() {
    let stored = null;
    try { const raw = localStorage.getItem(QUOTE_KEY); stored = raw ? JSON.parse(raw) : quoteMem; } catch (e) { stored = quoteMem; }
    const resolved = C.resolveQuoteState(stored, C.localDateKey(new Date()));
    const changed = !stored || stored.quoteId !== resolved.quoteId || stored.rotationDate !== resolved.rotationDate || !!stored.manual !== resolved.manual;
    quoteState = (!changed && stored && stored.updatedAt) ? Object.assign({}, resolved, { updatedAt: stored.updatedAt }) : resolved;
    if (changed) writeQuoteState(quoteState);
    return quoteState;
  }
  function quoteCardHTML(q) {
    const meta = [q.author, q.category].filter(Boolean).join(' · ');
    return `<div class="quote-head"><span class="eyebrow">Daily quote</span>`
      + `<button type="button" class="quote-refresh" data-action="quote-refresh" aria-label="Show another quote" title="Show another quote"><i data-lucide="refresh-cw">↻</i></button></div>`
      + `<blockquote class="quote-text">&ldquo;${esc(q.text)}&rdquo;</blockquote>`
      + (meta ? `<p class="quote-author">${q.author ? '— ' : ''}${esc(meta)}</p>` : '');
  }
  function updateQuoteCardDom(animate) {
    const card = $('.quote-panel');
    if (!card || !quoteState) return;
    if (animate) card.classList.add('quote-updating');
    card.innerHTML = quoteCardHTML(quoteState);
    if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) {} }
    if (animate) setTimeout(() => card.classList.remove('quote-updating'), 550);
  }
  function refreshQuote() {
    const cur = loadQuoteState();
    writeQuoteState(C.manualQuoteState(cur, C.localDateKey(new Date()), Math.random));
    updateQuoteCardDom(true);
  }
  function checkQuoteDay() {
    if (!quoteState || quoteState.rotationDate !== C.localDateKey(new Date())) { loadQuoteState(); updateQuoteCardDom(false); }
  }
  window.addEventListener('storage', e => {
    if (e.key !== QUOTE_KEY && e.key !== null) return;
    loadQuoteState();
    updateQuoteCardDom(false);
  });

  /* ---------- server-side XP (Supabase RPCs; authoritative when signed in) ---------- */
  let serverDailyCh = null;
  async function syncServerXp() {
    if (!cloud || !cloudUser || !state) return;
    try {
      const { data, error } = await cloud.rpc('sb_my_xp');
      if (error || !data || !state.xp) return;
      state.xp.total = +data.total || 0;
      if (Array.isArray(data.transactions)) {
        state.xp.transactions = data.transactions.map(t => ({ id: t.id, amount: t.amount, type: t.type, ref: t.ref, createdAt: t.createdAt }));
      }
    } catch (e) { /* offline: local mirror stays until next sign-in sync */ }
  }
  /* Server-verified Pro entitlement (Phase 1 hardening): ask Supabase for
     pro_status_for(me); when it answers, mirror the verdict into local state.
     Falls back silently to the synced-state flag (demo/offline/pre-SQL). */
  async function syncServerPro() {
    if (!cloud || !cloudUser || !state) return;
    try {
      const { data, error } = await cloud.rpc('pro_status_for', { uid: cloudUser.id });
      if (error || !data) return;
      const serverActive = data === 'active';
      const localActive = C.isPro(state);
      if (serverActive && !localActive) {
        state.pro = Object.assign({}, state.pro, { plan: (state.pro && state.pro.plan) || 'monthly', status: 'active', method: 'manual' });
      } else if (!serverActive && localActive && state.pro && state.pro.status === 'active' && state.pro.expiresAt) {
        state.pro = Object.assign({}, state.pro, { status: 'expired' });
      }
    } catch (e) { /* offline: synced-state flag stands until next sign-in */ }
  }
  async function loadServerDaily() {
    if (!cloud || !cloudUser) return null;
    try {
      const { data, error } = await cloud.rpc('sb_get_daily_challenge', { p_date: C.localDateKey(new Date()) });
      if (error) throw error;
      serverDailyCh = data;
      return data;
    } catch (e) { return null; }
  }
  function mirrorServerChallenge(srv) {
    if (!srv || !srv.date) return null;
    const prevLocal = (state.dailyChallenges && state.dailyChallenges[srv.date]) || null;
    const local = {
      date: srv.date,
      bonusAwarded: !!srv.bonusAwarded,
      createdAt: new Date().toISOString(),
      slots: (srv.slots || []).map(s => {
        const prevSlot = prevLocal && prevLocal.slots ? prevLocal.slots.find(x => x.subject === s.subject) : null;
        const serverAns = s.answer ? { choice: s.answer.choice, correct: s.answer.correct, hintUsed: s.answer.hintUsed, xp: s.answer.xp } : null;
        const pendingAns = !serverAns && prevSlot && prevSlot.answer && prevSlot.pendingSync ? prevSlot.answer : null;
        return {
          subject: s.subject, status: s.status, questionId: s.questionId || null,
          topicKey: s.topicKey || null, topicTitle: s.topicTitle || null,
          hintShown: !!(s.answer && s.answer.hintUsed) || !!(pendingAns && pendingAns.hintUsed),
          answer: serverAns || pendingAns,
          pendingSync: !!pendingAns
        };
      })
    };
    if (!state.dailyChallenges) state.dailyChallenges = {};
    state.dailyChallenges[srv.date] = local;
    return local;
  }
  async function claimBonus(kind, milestoneId) {
    const dateKey = C.localDateKey(new Date());
    if (cloud && cloudUser) {
      try {
        const { data, error } = kind === 'weekly'
          ? await cloud.rpc('sb_claim_weekly_bonus', { p_date: dateKey })
          : await cloud.rpc('sb_claim_milestone_bonus', { p_milestone: milestoneId });
        if (error) throw error;
        if (data && typeof data.total === 'number' && state.xp) state.xp.total = data.total;
        if (data && data.awarded) {
          const txId = kind === 'weekly' ? 'weekly:' + data.weekStart : 'milestone:' + milestoneId;
          if (state.xp && !state.xp.transactions.some(t => t.id === txId)) {
            state.xp.transactions.push({ id: txId, amount: kind === 'weekly' ? 25 : 30, type: kind === 'weekly' ? 'weekly-complete' : 'syllabus-milestone', ref: kind === 'weekly' ? data.weekStart : milestoneId, createdAt: new Date().toISOString() });
          }
          toast('🎉 Bonus claimed! +' + (kind === 'weekly' ? 25 : 30) + ' XP');
        } else {
          toast(kind === 'weekly' ? `Weekly bonus: complete the daily challenge on 5 different days this week (${(data && data.count) || 0}/5 so far).` : 'Milestone not reached yet — keep completing topics!');
        }
        save(); renderView();
        return;
      } catch (e) { /* fall through to local claim below */ }
    }
    const r = kind === 'weekly' ? C.claimWeeklyBonus(state, dateKey) : C.claimMilestoneBonus(state, milestoneId);
    save(); renderView();
    if (r.awarded) toast('🎉 Bonus claimed! +' + (kind === 'weekly' ? 25 : 30) + ' XP');
    else toast(kind === 'weekly' ? `Weekly bonus: complete the daily challenge on 5 different days this week (${r.count || 0}/5 so far).` : `Milestone needs ${r.threshold || ''} completed topics (${r.count || 0} so far).`);
  }

  async function syncPendingDaily() {
    if (!cloud || !cloudUser || !state) return;
    const dateKey = C.localDateKey(new Date());
    const local = C.peekDailyChallenge(state, dateKey);
    if (!local || !local.slots.some(s => s.pendingSync && s.answer)) return;
    const srv = await loadServerDaily();
    if (!srv) return;
    let changed = false;
    for (const slot of local.slots) {
      if (!slot.pendingSync || !slot.answer) continue;
      const sSlot = (srv.slots || []).find(s => s.subject === slot.subject);
      if (sSlot && sSlot.questionId === slot.questionId && !sSlot.answer) {
        try {
          const { data, error } = await cloud.rpc('sb_submit_daily_answer', { p_date: dateKey, p_subject: slot.subject, p_choice: slot.answer.choice, p_hint: !!slot.answer.hintUsed });
          if (!error && data && typeof data.total === 'number' && state.xp) state.xp.total = data.total;
          changed = true;
        } catch (e) { /* stay pending for next sync */ }
      } else if (!sSlot || sSlot.questionId !== slot.questionId) {
        slot.answer = null; slot.pendingSync = false; changed = true; // server challenge differs: re-present it cleanly
      }
    }
    if (changed) { mirrorServerChallenge(serverDailyCh); save(); if (view === 'daily') renderView(); }
  }

  /* ---------- auth ---------- */
  function enterApp(email, freshState) {
    state = freshState || loadState(email) || C.blankState(accounts()[email] ? { name: accounts()[email].name, email } : { name: 'Student', email });
    C.ensureLearningState(state); // defaults incl. profile normalization first (safe for older accounts)
    /* Owner account (requested 2026-12-24): visura2009@gmail.com always has
       every ability unlocked — applied on sign-in (idempotent) and persisted
       via the normal save/cloud sync below. */
    try {
      if (String(email || '').toLowerCase() === 'visura2009@gmail.com') C.unlockAllAbilities(state);
    } catch (e) { /* never block sign-in for the perk */ }
    /* R2: subjects are NEVER auto-assigned. For legacy accounts the migration
       only flags subjects that were never explicitly confirmed (banner in
       Curriculum Hub) — it adds/removes nothing. */
    const regStatus = (state.profile && state.profile.registrationStatus) || 'not_started';
    if (regStatus === 'not_started' && !(state.profile && state.profile.subjectsPending)) {
      C.ensureDefaultSubjects(state); // older accounts get any missing default subjects (Maths/Bio/Physics/Chemistry/ICT)
    }
    if (!chat.length) chat = [{ role: 'bot', text: C.tutorAnswer('hello', state) }];
    localStorage.setItem(SES_KEY, email);
    $('#authScreen').classList.add('hidden');
    $('#app').classList.remove('hidden');
    const initialHash = location.hash; // capture BEFORE first pushState rewrites it
    applySettings(); renderNav(); showView('dashboard'); save();
    /* Deep link: #<view>/<focus?> restores the section (e.g. shared or widget links). */
    try {
      const parts = initialHash.replace(/^#/, '').split('/');
      const known = ['study', 'planner', 'revisionHub', 'library', 'papers', 'tutor', 'progress', 'saved', 'curriculum', 'syllabus', 'syllabusLibrary', 'textbooks', 'tasks', 'notes', 'revision', 'daily', 'mistakes', 'exams', 'focus', 'analytics', 'achievements', 'pet', 'settings'];
      if (parts[0] && known.includes(parts[0])) showView(parts[0], parts[1] || '');
    } catch (e) { /* no hash deep link */ }
    sbConsumeNativeIntents(); // Android widget taps / deep links (no-op on web)
    /* Mini floating focus timer: shown when a session is started; if the user
       previously showed it (pref '1'), restore it. Hidden by default. */
    try { if (localStorage.getItem('sb_mini_focus') === '1') { ftSetMiniVisible(true); ftSyncDom(); } } catch (e) {}
    try {
      const pipBtn = document.querySelector('[data-action="mini-focus-pip"]');
      if (pipBtn && !pipSupported()) { pipBtn.textContent = '⏱'; pipBtn.title = 'Timer shows in the browser tab title — floating window needs Chrome/Edge'; }
    } catch (e) {}
    checkReminders();
    if (!window.__sbRemindTimer) window.__sbRemindTimer = setInterval(checkReminders, 60000);
    if (!window.__sbQuoteTimer) window.__sbQuoteTimer = setInterval(checkQuoteDay, 60000);
    maybeShowOnboarding();
  }
  async function logout() {
    try { const b = sbBridge(); if (b) await b.clearSnapshot(); } catch (e) {} // widgets must not show the previous student
    if (cloud && cloudUser) { try { await flushCloudSave(); } catch (e) {} cloudSessionSeq++; cloudSyncState = { ready: false, verifiedEmpty: false, degraded: false }; cloud.auth.signOut().catch(() => {}); cloudUser = null; }
    localStorage.removeItem(SES_KEY);
    state = null; chat = []; quiz = null;
    $('#app').classList.add('hidden'); $('#authScreen').classList.remove('hidden');
  }
  function hideOnboarding() { const root = $('#onboardingRoot'); if (root) { root.innerHTML = ''; root.classList.add('hidden'); } }
    function obChipsHtml() {
    const f = $('#onboardingForm');
    const level = (f && (f.querySelector('input[name="level"]:checked') || {}).value) || state.profile.level || '';
    const stream = (f && (f.querySelector('select[name="tStream"]') || {}).value) || state.profile.stream || '';
    const levelKey = level === 'A/L' ? 'AL' : 'OL';
    const list = window.SB_Curriculum ? SB_Curriculum.subjectsFor(levelKey, levelKey === 'AL' && stream ? stream : '') : [];
    /* A/L: exactly three ordered main-subject selectors (never a checkbox list).
       General English / Common General Test are separate optional entries. */
    if (level === 'A/L') {
      const mains = (state.profile.mainSubjects || []).map(m => (typeof m === 'string' ? m : m && m.id));
      const pool = list.filter(c => c.cat !== 'general');
      const selHtml = n => `<label>Subject ${n}<select name="main${n}"><option value="">—</option>${pool.map(cat => `<option value="${esc(cat.id)}" ${mains[n - 1] === cat.id ? 'selected' : ''}>${esc(SB_Curriculum.displayName(cat, state.settings.lang))}</option>`).join('')}</select></label>`;
      return `<div style="display:grid;gap:10px">${selHtml(1)}${selHtml(2)}${selHtml(3)}
        <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" class="check" name="subjectsPending" ${state.profile.subjectsPending ? 'checked' : ''} /> ${esc(t('subjectsNotDecided'))}</label>
        <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" class="check" name="generalEnglish" ${state.profile.generalEnglish ? 'checked' : ''} /> General English (optional, not a main subject)</label>
        <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" class="check" name="commonGeneralTest" ${state.profile.commonGeneralTest ? 'checked' : ''} /> Common General Test (optional, not a main subject)</label></div>`;
    }
    const selIds = new Set(state.profile.subjectIds || []);
    const selNames = new Set(state.profile.subjects || []);
    /* Nothing is ever pre-selected from existing personal subjects (they may
       be legacy auto-assigns) — only the student's explicit profile choices. */
    return list.map(cat => {
      const checked = selIds.has(cat.id) || selNames.has(cat.name);
      return `<label class="chip-choice"><input type="checkbox" name="subject" value="${esc(cat.id)}" ${checked ? 'checked' : ''} /><span><span class="pill-dot" style="background:${esc(cat.color || '#7c6cff')}"></span>${esc(SB_Curriculum.displayName(cat, state.settings.lang))}</span></label>`;
    }).join('') || '<p class="micro">No subjects available for this selection.</p>';
  }
  function maybeShowOnboarding() {
    if (!state || !state.profile || state.profile.complete) return;
    const root = $('#onboardingRoot'); if (!root) return;
    const prof = state.profile, lang = state.settings.lang || 'en';
    root.innerHTML = `
    <div class="overlay"><div class="dialog-card glass" role="dialog" aria-modal="true" aria-labelledby="obTitle">
      <div class="brand" style="margin-bottom:14px"><img class="brand-logo" src="logo.svg" alt="" width="34" height="34" /><span>ArrowStudy</span></div>
      <h2 id="obTitle">${esc(t('onboardingTitle'))}</h2><p class="sub">${esc(t('onboardingSub'))}</p>
      <form id="onboardingForm">
        <div class="ob-section"><label>${esc(t('name'))}<input type="text" name="name" value="${esc(state.user.name)}" required autocomplete="name" /></label></div>
        <div class="ob-section"><b>${esc(t('level'))}</b><div class="choice-row">
          <label class="choice"><input type="radio" name="level" value="O/L" ${prof.level === 'O/L' ? 'checked' : ''} /><span>${esc(t('ol'))}<small>G.C.E. O/L</small></span></label>
          <label class="choice"><input type="radio" name="level" value="A/L" ${prof.level === 'A/L' ? 'checked' : ''} /><span>${esc(t('al'))}<small>G.C.E. A/L</small></span></label>
          <label class="choice"><input type="radio" name="level" value="" ${!prof.level ? 'checked' : ''} /><span>${esc(t('skipForNow'))}</span></label>
        </div></div>
        <div class="ob-section" style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          <label>Grade<select name="tGrade"><option value="">—</option>${C.gradesForLevel(prof.level).map(g => `<option value="${g}" ${String(prof.grade || '') === String(g) ? 'selected' : ''}>Grade ${g}</option>`).join('')}</select></label>
          <label>Exam year<select name="tYear"><option value="">—</option>${[2026, 2027, 2028, 2029, 2030, 2031].map(y => `<option value="${y}" ${String(prof.examYear || '') === String(y) ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
          <label>Medium<select name="tMedium"><option value="si" ${(prof.medium || lang) === 'si' ? 'selected' : ''}>සිංහල</option><option value="ta" ${(prof.medium || lang) === 'ta' ? 'selected' : ''}>தமிழ்</option><option value="en" ${(prof.medium || lang) === 'en' ? 'selected' : ''}>English</option></select></label>
          <label>${esc(t('language'))}<select name="lang"><option value="en" ${lang === 'en' ? 'selected' : ''}>English</option><option value="si" ${lang === 'si' ? 'selected' : ''}>සිංහල (Sinhala)</option><option value="ta" ${lang === 'ta' ? 'selected' : ''}>தமிழ் (Tamil)</option></select></label>
        </div>
        <div class="ob-section" id="obStreamWrap" style="display:${prof.level === 'A/L' ? '' : 'none'}"><label>Stream (A/L)<select name="tStream"><option value="">—</option>${[['physical', 'Physical Science'], ['biological', 'Biological Science'], ['commerce', 'Commerce'], ['arts', 'Arts'], ['technology', 'Technology'], ['common', 'Common (undecided)']].map(([x, l]) => `<option value="${x}" ${prof.stream === x ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <p class="micro" style="margin-top:8px">Subject combinations must follow official examination rules for your stream.</p></div>
        <div class="ob-section"><b>${esc(t('chooseSubjects'))}</b><div class="subject-chips" id="obSubjects">${obChipsHtml()}</div>
          <p class="micro">Only pick subjects you actually study — you can change these anytime in the Curriculum Hub.</p></div>
        <p class="form-error" id="obError" role="alert"></p>
        <div class="ob-actions">
          <button type="submit" class="btn btn-primary">${esc(t('startStudying'))} →</button>
          <button type="button" class="btn btn-ghost" data-action="onboarding-skip">${esc(t('skipForNow'))}</button>
        </div>
      </form>
    </div></div>`;
    root.classList.remove('hidden');
    const refresh = () => {
      const lvl = ($('input[name="level"]:checked', root) || {}).value || '';
      const isAL = lvl === 'A/L';
      const wrap = $('#obStreamWrap'); if (wrap) wrap.style.display = isAL ? '' : 'none';
      const gsel = $('select[name="tGrade"]', root);
      if (gsel) { const cur = gsel.value; const grades = C.gradesForLevel(lvl); gsel.innerHTML = '<option value="">—</option>' + grades.map(g => `<option value="${g}">Grade ${g}</option>`).join(''); if (grades.includes(+cur)) gsel.value = cur; }
      const holder = $('#obSubjects'); if (holder) holder.innerHTML = obChipsHtml();
    };
    $$('input[name="level"]', root).forEach(r => r.addEventListener('change', refresh));
    const streamSel = $('select[name="tStream"]', root);
    if (streamSel) streamSel.addEventListener('change', refresh);
  }
  function initAuth() {
    const setAuthMode = mode => {
      $('#loginForm').classList.toggle('hidden', mode !== 'login');
      $('#signupForm').classList.toggle('hidden', mode !== 'signup');
      const ff = $('#forgotForm'); if (ff) ff.classList.toggle('hidden', mode !== 'forgot');
      const nf = $('#newPassForm'); if (nf) nf.classList.toggle('hidden', mode !== 'newpass');
      const tabsEl = $('.auth-tabs'); if (tabsEl) tabsEl.style.display = (mode === 'login' || mode === 'signup') ? '' : 'none';
    };
    $$('.auth-tab').forEach(b => b.addEventListener('click', () => {
      $$('.auth-tab').forEach(x => x.classList.toggle('active', x === b));
      setAuthMode(b.dataset.authTab === 'login' ? 'login' : 'signup');
    }));
    const forgotBtn = $('#forgotBtn');
    if (forgotBtn) forgotBtn.addEventListener('click', () => setAuthMode('forgot'));
    const forgotBack = $('#forgotBack');
    if (forgotBack) forgotBack.addEventListener('click', () => {
      $$('.auth-tab').forEach(x => x.classList.toggle('active', x.dataset.authTab === 'login'));
      setAuthMode('login');
    });
    const forgotForm = $('#forgotForm');
    if (forgotForm) forgotForm.addEventListener('submit', async e => {
      e.preventDefault();
      const email = val(e.target, 'email').toLowerCase();
      const errEl = $('#forgotError'), msgEl = $('#forgotMsg');
      if (errEl) errEl.textContent = ''; if (msgEl) msgEl.textContent = '';
      if (!C.validEmail(email)) { if (errEl) errEl.textContent = 'Please enter a valid email address.'; return; }
      if (!cloud) { if (errEl) errEl.textContent = 'Password reset works for cloud accounts (sign up above).'; return; }
      const redirectTo = location.origin + location.pathname;
      const { error } = await cloud.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) { if (errEl) errEl.textContent = error.message; return; }
      if (msgEl) msgEl.textContent = '✓ If an account exists for ' + email + ', a reset link is on its way. Check your spam folder too.';
    });
    const newPassForm = $('#newPassForm');
    if (newPassForm) newPassForm.addEventListener('submit', async e => {
      e.preventDefault();
      const pw = val(e.target, 'password');
      const errEl = $('#newPassError');
      if (pw.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; return; }
      if (!cloud) { errEl.textContent = 'Password reset needs a cloud account.'; return; }
      const { error } = await cloud.auth.updateUser({ password: pw });
      if (error) { errEl.textContent = error.message; return; }
      errEl.textContent = '';
      history.replaceState(null, '', location.pathname);
      const { data } = await cloud.auth.getSession();
      setAuthMode('login');
      if (data && data.session && data.session.user) {
        const ok = await enterCloudApp(data.session.user);
        if (ok) toast('🔐 Password updated — welcome back!');
      }
    });
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const email = val(e.target, 'email').toLowerCase(), pass = val(e.target, 'password');
      const loginErr = $('#loginError');
      if (cloud) {
        loginErr.textContent = 'Signing in…';
        const { data, error } = await cloud.auth.signInWithPassword({ email, password: pass });
        if (error) { loginErr.textContent = /invalid/i.test(error.message) ? 'Email or password is incorrect. New here? Create an account above.' : error.message; return; }
        loginErr.textContent = '';
        const okLogin = await enterCloudApp(data.user);
        if (okLogin) toast('☁️ Welcome back — your data is synced across devices!');
        return;
      }
      const acc = accounts()[email];
      if (!acc || acc.passHash !== C.hashPassword(pass)) { loginErr.textContent = 'Email or password is incorrect. New here? Create an account or try the demo.'; return; }
      enterApp(email);
    });
    $('#signupForm').addEventListener('submit', async e => {
      e.preventDefault();
      const name = val(e.target, 'name'), email = val(e.target, 'email').toLowerCase(), pass = val(e.target, 'password');
      const err = $('#signupError');
      if (name.length < 2) return err.textContent = 'Please enter your name.';
      if (!C.validEmail(email)) return err.textContent = 'Please enter a valid email address.';
      if (pass.length < (cloud ? 6 : 4)) return err.textContent = `Password must be at least ${cloud ? 6 : 4} characters.`;
      if (cloud) {
        err.textContent = 'Creating your cloud account…';
        const { data, error } = await cloud.auth.signUp({ email, password: pass, options: { data: { full_name: name } } });
        if (error) { err.textContent = /already|registered|exists/i.test(error.message) ? 'An account with this email already exists. Please log in.' : error.message; return; }
        if (!data.session) { err.textContent = 'Account created — please check your email to confirm, then log in.'; return; }
        err.textContent = '';
        await enterCloudApp(data.user, name);
        toast(`Welcome to ArrowStudy, ${name}! 🎓 Your account now works on every device.`);
        return;
      }
      const accs = accounts();
      if (accs[email]) return err.textContent = 'An account with this email already exists. Please log in.';
      accs[email] = { name, passHash: C.hashPassword(pass) }; saveAccounts(accs);
      enterApp(email, C.blankState({ name, email }));
      toast(`Welcome to ArrowStudy, ${name}! 🎓 Add a subject in Syllabus Tracker to begin.`);
    });
    $('#demoBtn').addEventListener('click', () => {
      cloudUser = null; // demo mode is local-only, never pushed to cloud
      const email = 'demo@studybuddy.local';
      const accs = accounts(); accs[email] = { name: 'Demo Student', passHash: C.hashPassword('demo1234') }; saveAccounts(accs);
      const seeded = C.seedDemo(); seeded.user = { name: 'Demo Student', email };
      localStorage.setItem(stateKey(email), JSON.stringify(seeded));
      enterApp(email, seeded);
      toast('Demo loaded — explore Tasks, Revision, the AI Tutor and more! 🚀');
    });
    if (location.hash.includes('signup')) { const b = document.querySelector('[data-auth-tab="signup"]'); if (b) b.click(); }
    if (location.hash.includes('demo')) { setTimeout(() => { const b = $('#demoBtn'); if (b) b.click(); }, 500); }
    const restoreLocal = () => {
      if (SB_RECOVERY) return; // password-reset landing: show set-new-password form instead of entering
      const session = localStorage.getItem(SES_KEY);
      if (session && accounts()[session]) enterApp(session);
    };
    if (cloud) {
      const note = document.querySelector('[data-i18n-auth]');
      if (note) note.textContent = 'Your account syncs securely — log in on any device with the same email and password.';
      cloud.auth.getSession().then(async ({ data }) => {
        if (SB_RECOVERY) { setAuthMode('newpass'); return; }
        if (data && data.session && data.session.user) await enterCloudApp(data.session.user);
        else restoreLocal();
      }).catch(restoreLocal);
    } else {
      restoreLocal();
    }
  }

  /* ---------- chrome ---------- */
  function badges() {
    const a = C.computeAnalytics(state);
    return { overdue: a.overdueTasks, revision: a.dueCards, mistakes: a.openMistakes, exams: state.exams.filter(e => e.date >= todayISO()).length };
  }
    function renderNav() {
    const b = badges();
    const itemHtml = it => {
      const active = it.view === view || VIEW_AREA[view] === it.view;
      const count = it.badge === 'revision' ? (b.revision + b.mistakes) : it.badge === 'overdue' ? b.overdue : 0;
      return `<button type="button" class="nav-link ${active ? 'active' : ''}" data-nav="${it.view}" data-focus="${it.focus || ''}" title="${esc(t(it.key))}" aria-current="${active ? 'page' : 'false'}"><span class="nav-ico"><i data-lucide="${it.icon}">${it.fb || ''}</i></span><span class="nav-label">${esc(t(it.key))}</span>${count ? `<span class="count">${count}</span>` : ''}</button>`;
    };
    $('#sideNav').innerHTML = NAV_GROUPS.map(g => `<div class="nav-group-label">${esc(t(g.label))}</div>` + g.items.filter(it => COMMUNITY_ENABLED || it.view !== 'community').map(itemHtml).join('')).join('');
    /* Mobile bottom nav: Home / Study / Papers / Pet / Profile (spec §5) plus a
       More sheet holding the remaining existing destinations (no route removed). */
    const findNav = v => NAV_ITEMS.find(it => it.view === v);
    const papersNav = findNav('papers');
    const mobilePrimary = [
      findNav('dashboard'), findNav('study'),
      papersNav ? { ...papersNav, key: 'mobileTabPapers' } : null,
      { view: 'pet', focus: '', icon: 'paw-print', fb: '🐾', key: 'mobileTabPet' },
      { view: 'settings', focus: '', icon: 'circle-user-round', fb: '👤', key: 'profile' }
    ].filter(Boolean);
    const moreViews = ['planner', 'revisionHub', 'library', 'tutor', 'progress'];
    const moreActive = moreViews.includes(view) || (VIEW_AREA[view] && moreViews.includes(VIEW_AREA[view]));
    const moreCount = b.revision + b.mistakes + b.overdue;
    $('#mobileNav').innerHTML = mobilePrimary.map(itemHtml).join('')
      + `<button type="button" class="nav-link ${moreActive ? 'active' : ''}" data-action="more-toggle" aria-haspopup="true"><span class="nav-ico"><i data-lucide="menu">⋯</i></span><span class="nav-label">${esc(t('more'))}</span>${moreCount ? `<span class="count">${moreCount}</span>` : ''}</button>`;
    const sheet = $('#moreSheet');
    if (sheet) {
      sheet.innerHTML = NAV_ITEMS.filter(it => moreViews.includes(it.view)).map(itemHtml).join('')
        + itemHtml({ view: 'achievements', focus: '', icon: 'trophy', fb: '🏆', key: 'achievements' });
    }
    if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) { /* emoji fallbacks inside <i> remain */ } }
    const aiBtn = $('#aiCardBtn'); if (aiBtn) aiBtn.textContent = '🤖 ' + t('askAi'); // guarded: sidebar promo card removed in simplification, AI Tutor is a top-level area
    const topName = $('#topName'); if (topName) topName.textContent = state.user.name + (C.isPro(state) ? ' 👑' : '');
    ['#goProBtn', '#goProBtnMobile'].forEach(sel => {
      const b = $(sel); if (!b) return;
      const st = C.proStatus(state);
      if (st === 'active') {
        const dl = C.proDaysLeft(state);
        b.textContent = dl === Infinity ? '👑 PRO' : `👑 PRO · ${dl}d left`;
        b.classList.add('is-pro');
        b.title = dl === Infinity ? 'You are Pro (lifetime)' : 'ArrowStudy Pro — renews ' + String(C.proExpiresAt(state) || '').slice(0, 10);
      }
      else if (st === 'pending') { b.textContent = '⏳ Pro pending'; b.title = 'Payment being verified'; }
      else if (st === 'expired') { b.textContent = '👑 Renew Pro'; b.classList.remove('is-pro'); b.title = 'Your Pro plan expired — renew to keep perks'; }
      else { b.textContent = '👑 Go Pro · from Rs 299'; b.classList.remove('is-pro'); b.title = 'ArrowStudy Pro — Monthly Rs 299 · 3 Months Rs 799 · Yearly Rs 3,299'; }
    });
    ['#topAvatar', '#mobAvatar', '#userAvatar'].forEach(sel => { const a = $(sel); if (a) a.classList.toggle('pro-frame', C.isPro(state)); });
    const topSub = $('#topSub');
    if (topSub) { const p = state.profile || {}; topSub.textContent = [p.level, p.stream ? (p.stream[0].toUpperCase() + p.stream.slice(1)) : ''].filter(Boolean).join(' · ') || 'Student'; }
    const ini = (state.user.name[0] || 'S').toUpperCase();
    const ta = $('#topAvatar'); if (ta) ta.textContent = ini;
    const ma = $('#mobAvatar'); if (ma) ma.textContent = ini;
    const pl = $('#profileLogoutLabel'); if (pl) pl.textContent = t('logout');
    updateNotifBadge();
    $('#userNameSide').textContent = state.user.name;
    $('#userAvatar').textContent = (state.user.name[0] || 'S').toUpperCase();
    $('#logoutBtn').textContent = '🚪 ' + t('logout');
    let titleKey = view;
    if (view === 'tasks') titleKey = navFocus === 'calendar' ? 'calendar' : 'myTasks';
    if (view === 'notes') titleKey = navFocus === 'list' ? 'resourceLibrary' : 'studyLab';
    if (view === 'syllabus') titleKey = 'mySyllabus';
    if (view === 'focus') titleKey = 'focusTitle';
    if (view === 'curriculum') titleKey = 'curriculumHub';
    if (view === 'syllabusLibrary') titleKey = 'syllabusLibrary';
    if (view === 'daily') titleKey = 'dailyRevision';
    if (view === 'pet') titleKey = 'petCompanion';
    if (view === 'textbooks') titleKey = 'textbookLibrary';
    if (view === 'achievements') titleKey = 'achievements';
    if (view === 'study') titleKey = 'areaStudy';
    if (view === 'planner') titleKey = 'areaPlanner';
    if (view === 'revisionHub') titleKey = 'areaRevision';
    if (view === 'progress') titleKey = 'areaProgress';
    if (view === 'library') titleKey = 'navLibrary';
    if (view === 'saved') titleKey = 'librarySaved';
    if (view === 'papers') titleKey = 'navPapers';
    if (view === 'community') titleKey = 'navCommunity';
    $('#viewTitle').textContent = view === 'dashboard'
      ? t('welcomeBack') + ', ' + state.user.name.split(' ')[0] + ' 👋'
      : t(titleKey);
    $('#viewSub').textContent = { dashboard: new Date().toLocaleDateString(state.settings.lang === 'si' ? 'si-LK' : state.settings.lang === 'ta' ? 'ta-LK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), tutor: t('tutorHint'), notes: 'Notes + AI tools: summarise text and auto-make flashcards.', revision: t('revisionDue'), focus: t('focusSub'), study: t('areaStudySub'), planner: t('areaPlannerSub'), revisionHub: t('areaRevisionSub'), progress: t('areaProgressSub') }[view] || '';
  }
  function applySettings() {
    const pref = state.settings.theme || 'cosmic'; // Atlas: Cosmic is the default for accounts without a saved preference; explicit choices are never overwritten
    const resolved = pref === 'system' ? (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.lang = state.settings.lang === 'si' ? 'si' : state.settings.lang === 'ta' ? 'ta' : 'en';
    const ls = $('#langSelect'); if (ls) ls.value = state.settings.lang;
    const mts = $('#mobileThemeSelect'); if (mts) mts.value = pref; // keep mobile switcher showing the active theme
    $$('.theme-seg button').forEach(b => b.classList.toggle('active', b.dataset.val === pref));
    try { localStorage.setItem('sb_theme_pref', pref); } catch (e) {}
    // Cosmic Universe canvas follows the theme (its own MutationObserver also
    // catches this; the explicit call is idempotent and covers load order).
    try { if (window.SB_Cosmic) SB_Cosmic.setEnabled(resolved === 'cosmic'); } catch (e) {}
    // Accent colour + font scale (owner settings; empty/100 = theme defaults).
    const acc = (state.settings && state.settings.accent) || '';
    if (acc) {
      document.documentElement.style.setProperty('--brand', acc);
      document.documentElement.style.setProperty('--grad', acc);
    } else {
      document.documentElement.style.removeProperty('--brand');
      document.documentElement.style.removeProperty('--grad');
    }
    const fsPct = Math.max(80, Math.min(150, +((state.settings && state.settings.fontScale) || 100) || 100));
    try { document.body.style.zoom = String(fsPct / 100); } catch (e) {}
    document.documentElement.style.fontSize = fsPct + '%';
  }
  function closePops() {
    const n = $('#notifPanel'), p = $('#profilePanel');
    if (n) n.classList.add('hidden');
    if (p) p.classList.add('hidden');
  }
  function showView(v, focus, opts) {
    if (v === 'community' && !COMMUNITY_ENABLED) v = 'dashboard'; // hard gate: Community disabled in production
    view = v; flipped = false;
    if (v !== 'syllabusLibrary') openDocId = null;
    if (v !== 'textbooks') openBookId = null;
    navFocus = focus || (v === 'tasks' ? 'tasks' : v === 'notes' ? 'lab' : '');
    closePops();
    const ms = $('#moreSheet'); if (ms) ms.classList.add('hidden');
    renderNav(); renderView();
    /* Browser history (Phase: completion): back/forward restores the section.
       Pushes carry {sb, sbF}; initial load replaces so Back never loops. */
    if (!(opts && opts.fromPop) && window.history && history.pushState) {
      try {
        const hash = v === 'dashboard' ? '' : '#' + v + (navFocus ? '/' + navFocus : '');
        if ((history.state && history.state.sb === v && (history.state.sbF || '') === navFocus && !hash) || (location.hash === hash && history.state && history.state.sb === v)) {
          history.replaceState({ sb: v, sbF: navFocus }, '', location.pathname + location.search + hash);
        } else {
          history.pushState({ sb: v, sbF: navFocus }, '', location.pathname + location.search + hash);
        }
      } catch (e) { /* sandboxed iframes may block pushState — navigation still works */ }
    }
    const anchors = { calendar: '#calPanel', tasks: '#taskListPanel', subjects: '#subjectsPanel', lab: '#labPanel', list: '#notesList' };
    const target = anchors[navFocus] ? $(anchors[navFocus]) : null;
    if (target) { try { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { window.scrollTo({ top: 0 }); } }
    else window.scrollTo({ top: 0 });
  }
  /* Back/forward: restore the section recorded by pushState (or dashboard for the initial entry). */
  window.addEventListener('popstate', e => {
    if (!state) return;
    const s = e.state;
    if (s && s.sb) showView(s.sb, s.sbF || '', { fromPop: true });
    else showView('dashboard', '', { fromPop: true });
  });
  function renderView() {
    const root = $('#viewRoot');
    const renders = { dashboard: vDashboard, tasks: vTasks, syllabus: vSyllabus, notes: vNotes, tutor: vTutor, exams: vExams, mistakes: vMistakes, revision: vRevision, analytics: vAnalytics, settings: vSettings, focus: vFocus, curriculum: vCurriculum, syllabusLibrary: vSyllabusLibrary, daily: vDaily, pet: vPet, textbooks: vTextbooks, achievements: vAchievements, study: vStudyHub, planner: vPlannerHub, revisionHub: vRevisionHub, progress: vProgressHub, papers: vPapers, community: vCommunity, library: vLibrary, saved: vSaved };
    root.innerHTML = (renders[view] || vDashboard)();
    if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) {} }
    if (view === 'curriculum') loadHubDocs();
    /* Paper catalogue (2 MB) loads lazily the first time Paper Hub opens. */
    if (view === 'papers' && !window.SB_PapersIndex && !window.__sbPapersLoading) {
      window.__sbPapersLoading = true;
      const s = document.createElement('script');
      s.src = 'js/papers-data.js';
      s.onload = () => { window.__sbPapersLoading = false; if (view === 'papers') renderView(); };
      s.onerror = () => { window.__sbPapersLoading = false; };
      document.head.appendChild(s);
    }
  }
  const barsHtml = data => `<div class="bars">${data.map(d => `<div class="col"><small>${d.minutes ? d.minutes + 'm' : ''}</small><div class="bar" style="height:${Math.max(3, data._max ? d.minutes / data._max * 100 : 0)}%"></div><small>${esc(d.label || d.date.slice(5))}</small></div>`).join('')}</div>`;
  const taskItem = tk => {
    const st = C.taskDeadlineStatus(tk, todayISO());
    const dl = C.normalizeDeadline(tk.due, tk.dueTime);
    const statusChip = st === 'overdue' ? `<span class="chip high">${esc(t('overdue'))}</span>`
      : st === 'due-today' ? `<span class="chip warn">${esc(t('todayTasks'))}</span>`
      : st === 'upcoming' ? `<span class="chip low">${esc(t('upcoming'))}</span>`
      : st === 'completed' && dl.date ? `<span class="chip">${esc(t('completedStatus'))}</span>` : '';
    return `
    <div class="item ${tk.done ? 'done' : ''}">
      <input type="checkbox" class="check" data-change-task="${tk.id}" ${tk.done ? 'checked' : ''} aria-label="Mark done" />
      <div class="grow"><span class="title">${esc(tk.title)}</span>
      <small><span class="pill-dot" style="background:${subjColor(tk.subjectId)}"></span>${esc(subj(tk.subjectId))}${dl.date ? ` · 📅 ${esc(dl.date)}${dl.time ? ' ' + esc(dl.time) : ''}` : ''}${tk.recur && tk.recur !== 'never' ? ' · 🔁 ' + esc(tk.recur) : ''}${tk.estMinutes ? ' · ⏱ ' + esc(tk.estMinutes) + 'm' : ''}</small></div>
      <span class="chip ${esc(tk.priority)}">${esc(t(tk.priority) !== tk.priority ? t(tk.priority) : tk.priority)}</span>
      ${statusChip}
      <button type="button" class="icon-btn" data-action="task-edit" data-id="${tk.id}" title="Edit">✏️</button>
      <button type="button" class="icon-btn" data-action="task-del" data-id="${tk.id}">🗑</button>
    </div>`;
  };

  /* ---------- views ---------- */
    /* ---------- Curriculum Hub ---------- */
  let hubLevel = '', hubStream = '', hubCategory = '', hubSearchQ = '', selectedHubSlug = '';
  let libLevelF = 'ALL', libStreamF = 'ALL', libSubjectF = 'ALL', libVersionF = 'ALL';
  let tbLevelF = 'ALL', tbSubjectF = 'ALL', tbLangF = 'ALL', tbGradeF = 'ALL', openBookId = null;
  let tbGradeFTouched = false; // manual 'All grades' explicitly overrides the central grade for the session
  let myFilter = 'all', mySearchQ = '';
  function personalSubjectFor(cat) {
    if (!cat) return null;
    if (state.subjects.some(s => s.slug === cat.id)) return state.subjects.find(s => s.slug === cat.id);
    // Name-linked legacy subjects (no slug yet): match English, Sinhala, or
    // Tamil name. Slug-bearing subjects are authoritative by slug only —
    // otherwise O/L ICT and A/L ICT (same display name) would claim each other.
    const names = [cat.name, cat.si, cat.ta].filter(Boolean).map(x => C.normalizeSubjectName(x));
    return state.subjects.find(s => !s.slug && names.includes(C.normalizeSubjectName(s.name))) || null;
  }
  /* Catalogue entry for a personal (My Syllabus) subject — slug first, then
     name in any language. This is the Hub <-> My Syllabus sync link. */
  function catalogueForPersonal(s) {
    if (!s || !window.SB_Curriculum) return null;
    if (s.slug && SB_Curriculum.byId[s.slug]) return SB_Curriculum.byId[s.slug];
    return C.matchCatalogueSubject(s.name, SB_Curriculum.ALL);
  }
  /* Synced overall progress across all active subjects: catalogue-linked
     subjects contribute their Hub headline (official syllabus), unlinked
     subjects contribute their personal topics. One aggregate used by the
     Study hub card, Hub header ring, and dashboard overall displays. */
  function syncedOverallProgress() {
    let completed = 0, inProgress = 0, total = 0;
    (state.subjects || []).filter(s => !s.deselected).forEach(s => {
      const cat = catalogueForPersonal(s);
      const prog = cat ? C.subjectProgressSummary(state, cat.id, officialStructFor(cat.id), s.id) : null;
      const h = prog ? prog.headline : null;
      if (h && h.total > 0) { completed += h.completed; inProgress += h.inProgress; total += h.total; }
      else { const pp = C.personalProgressFor(state, s.id); completed += pp.completed; inProgress += pp.inProgress; total += pp.total; }
    });
    return { completed, inProgress, remaining: Math.max(0, total - completed - inProgress), total, pct: total ? Math.round(completed / total * 100) : 0 };
  }
  function topicWeakList() {
    const out = [];
    state.syllabus.forEach(u => (u.topics || []).forEach(tp => {
      const st = C.topicStatus(tp);
      if (st === 'needs-revision' || tp.difficult) out.push({ subject: subj(u.subjectId), title: tp.title, status: st, unitId: u.id, topicId: tp.id });
    }));
    return out;
  }
  function hubFilteredSubjects() {
    const level = hubLevel === 'AL' ? 'AL' : 'OL';
    let list = (window.SB_Curriculum ? SB_Curriculum.ALL : []).filter(s => s.level === level);
    if (level === 'AL' && hubStream && hubStream !== 'all') list = list.filter(s => (s.streams || []).includes(hubStream));
    if (hubCategory) list = list.filter(s => level === 'OL' ? s.cat === hubCategory : (s.cat === hubCategory || (s.streams || []).includes(hubCategory)));
    const q = hubSearchQ.trim().toLowerCase();
    if (q) list = list.filter(s => (s.name + ' ' + (s.si || '') + ' ' + (s.ta || '') + ' ' + s.id).toLowerCase().includes(q));
    return list;
  }
  /* Official struct for display: when the UI language is Sinhala, topic
     titles come from the owner's Sinhala PDF (js/official-syllabus-pdf-si.js)
     mapped index-by-index onto the English structure — unit/topic ids are
     unchanged, so ticked progress is identical in every language. Subjects/
     units the Sinhala PDF does not list in detail keep their English titles. */
  function officialStructFor(catId) {
    const base = (window.SB_OfficialSyllabus && SB_OfficialSyllabus.subjects) ? SB_OfficialSyllabus.subjects[catId] : null;
    if (!base) return null;
    try {
      if (state && state.settings && state.settings.lang === 'si' && window.SB_OfficialSyllabusSi && SB_OfficialSyllabusSi.localized) {
        return SB_OfficialSyllabusSi.localized(catId, base) || base;
      }
    } catch (e) { /* fall back to the English struct */ }
    return base;
  }
  function officialSubjectsMap() {
    const src = (window.SB_OfficialSyllabus && SB_OfficialSyllabus.subjects) || {};
    const map = {};
    Object.keys(src).forEach(k => { map[k] = officialStructFor(k) || src[k]; });
    return map;
  }
  function hubCardsHtml() {
    const lang = state.settings.lang;
    return hubFilteredSubjects().map(cat => {
      const personalRaw = personalSubjectFor(cat);
      const personal = personalRaw && !personalRaw.deselected ? personalRaw : null;
      const struct = officialStructFor(cat.id);
      const prog = C.subjectProgressSummary(state, cat.id, struct, personal ? personal.id : null);
      const h = prog.headline;
      const catLabel = cat.level === 'OL' ? (cat.cat === 'foundation' ? t('foundationSubject') : t(cat.cat === 'cat1' ? 'catI' : cat.cat === 'cat2' ? 'catII' : 'catIII')) : (cat.cat === 'general' ? 'Common subject' : (cat.streams || []).join(' · '));
      const progLine = prog.hasOfficial
        ? `<div style="margin:12px 0 6px"><div class="progress"><span style="width:${h.pct}%"></span></div><small style="color:var(--muted)"><b>${h.pct}%</b> · ${h.completed}/${h.total} official items completed · ${h.inProgress} in progress · ${h.remaining} remaining${prog.showPersonalFraction ? `<br/>Personal topics: ${prog.personal.completed}/${prog.personal.total} completed` : ''}</small></div>`
        : prog.showPersonalFraction
          ? `<div style="margin:12px 0 6px"><div class="progress"><span style="width:${h.pct}%"></span></div><small style="color:var(--muted)"><b>${h.pct}%</b> · ${h.completed}/${h.total} personal topics completed · ${h.inProgress} in progress · ${h.remaining} remaining</small></div>`
          : `<div style="margin:12px 0 6px"><div class="progress"><span style="width:0%"></span></div><small style="color:var(--muted)">No topics tracked yet — open the syllabus to start.</small></div>`;
      return `<article class="panel hub-card" style="margin:0">
        <div class="hub-ico" style="--sc:${esc(cat.color || '#7c6cff')}"><i data-lucide="${esc(cat.icon || 'book-open')}">${esc(cat.fb || '📚')}</i></div>
        <h2>${esc(SB_Curriculum.displayName(cat, lang))}</h2>
        <p class="sub">${esc(catLabel)}${cat.group === 'religion' ? ' · Religion (choose one)' : ''}</p>
        ${personal
          ? `${progLine}
             <button type="button" class="btn btn-primary btn-sm" data-action="hub-open" data-slug="${esc(cat.id)}">Open syllabus</button>`
          : `<p class="sub" style="margin:10px 0">Not in your subjects yet.</p>
             <button type="button" class="btn btn-ghost btn-sm" data-action="hub-add" data-slug="${esc(cat.id)}">+ ${esc(t('addSubject'))}</button>`}
      </article>`;
    }).join('') || '<p class="empty">No subjects match your search/filter.</p>';
  }
  function officialDisplayStatus(subjectKey, itemKey, structSubject) {
    const explicit = C.officialItemStatus(state, subjectKey, itemKey);
    if (explicit !== 'not-started') return explicit;
    const parts = itemKey.split('/');
    if (parts.length === 2 && structSubject) {
      const unit = (structSubject.units || []).find(u => u.id === parts[0]);
      const topic = unit && (unit.topics || []).find(t => t.id === parts[1]);
      if (topic && topic.subtopics && topic.subtopics.length) {
        const sts = topic.subtopics.map(s => C.officialItemStatus(state, subjectKey, itemKey + '/' + s.id));
        if (sts.every(s => s === 'completed')) return 'completed';
        if (sts.some(s => s !== 'not-started')) return 'learning';
      }
    }
    return 'not-started';
  }
  function triBtnHtml(subjectKey, itemKey, current) {
    const icon = current === 'completed' ? '☑' : (current === 'learning' || current === 'needs-revision') ? '◐' : '☐';
    const label = current === 'completed' ? 'Completed' : (current === 'learning' || current === 'needs-revision') ? 'In Progress' : 'Not Started';
    return `<button type="button" class="tri-btn st-${esc(current)}" data-action="official-cycle" data-subject="${esc(subjectKey)}" data-item="${esc(itemKey)}" aria-label="${esc(label)}. Activate to change status."><span aria-hidden="true">${icon}</span> ${label}</button>`;
  }
  function officialHtmlFor(catId) {
    const struct = officialStructFor(catId);
    if (!struct) return '';
    const summary = C.officialProgressSummary(state, catId, struct);
    const topicDoneCount = (struct.units || []).reduce((n, u) => n + (u.topics || []).filter(tp => officialDisplayStatus(catId, u.id + '/' + tp.id, struct) === 'completed').length, 0);
    const unitHtml = (struct.units || []).map((u, ui) => {
      const us = summary.byUnit[u.id] || { completed: 0, total: 0 };
      const upct = us.total ? Math.round(us.completed / us.total * 100) : 0;
      const topicHtml = (u.topics || []).map(tp => {
        const tKey = u.id + '/' + tp.id;
        const tStatus = officialDisplayStatus(catId, tKey, struct);
        const subHtml = (tp.subtopics || []).map(s2 => {
          const sKey = tKey + '/' + s2.id;
          const sSt = C.officialItemStatus(state, catId, sKey);
          return `<div class="item topic-row sub-row"><input type="checkbox" class="check" data-change-official="${esc(catId)}|${esc(sKey)}" ${sSt === 'completed' ? 'checked' : ''} aria-label="Mark subtopic completed: ${esc(s2.title)}" /><div class="grow"><b>${esc(s2.title)}</b></div>${triBtnHtml(catId, sKey, sSt)}</div>`;
        }).join('');
        return `<details class="chap sub-chap"><summary><input type="checkbox" class="check" data-change-official="${esc(catId)}|${esc(tKey)}" ${tStatus === 'completed' ? 'checked' : ''} aria-label="Mark topic completed: ${esc(tp.title)}" /><span class="grow"><b>${esc(tp.title)}</b></span>${triBtnHtml(catId, tKey, tStatus)}</summary>${subHtml || '<p class="sub" style="padding:8px 12px">This topic is tracked as a whole above.</p>'}</details>`;
      }).join('');
      return `<details class="chap" ${ui === 0 ? 'open' : ''}><summary><b>${esc(u.title)}</b> <span class="chip">${us.completed}/${us.total} · ${upct}%</span></summary>${topicHtml}</details>`;
    }).join('');
    return `<div class="official-box">
      <h2 style="margin-top:6px">📘 Official syllabus — ${esc(struct.name)} <span class="chip low">${summary.pct}%</span></h2>
      <p class="sub">${esc(struct.source || SB_OfficialSyllabus.source)}${struct.source ? '' : ' · ' + esc(SB_OfficialSyllabus.version)}. Tap ☐ → ◐ → ☑ (or click again to cycle). Topics you mark Completed become eligible for Daily Revision.</p>
      <div class="progress" style="margin:8px 0"><span style="width:${summary.pct}%"></span></div>
      <p class="micro" style="margin:0 0 10px">✓ ${summary.completed} items completed (${topicDoneCount} topics) · ◐ ${summary.inProgress} in progress · ${summary.remaining} remaining of ${summary.total} items</p>
      ${unitHtml}
    </div>`;
  }
  function tbTriBtnHtml(subjectKey, itemKey, current, title) {
    const icon = current === 'completed' ? '✓' : (current === 'learning' || current === 'needs-revision') ? '◑' : '○';
    const label = current === 'completed' ? 'Completed' : (current === 'learning' || current === 'needs-revision') ? 'In Progress' : 'Not Started';
    return `<button type="button" class="tri-btn st-${esc(current)}" data-action="textbook-cycle" data-subject="${esc(subjectKey)}" data-item="${esc(itemKey)}" aria-label="${esc(label)}: ${esc(title)}. Activate to change status."><span aria-hidden="true">${icon}</span> ${label}</button>`;
  }
  function findTextbookLeaf(subjectKey, leafKey) {
    const all = (window.SB_TextbookCurriculum && SB_TextbookCurriculum.books[subjectKey]) || [];
    for (const book of all) {
      if (book.status !== 'extracted') continue;
      const hit = C.textbookLeafItems(book).find(lf => lf.key === leafKey || lf.topicKey === leafKey || lf.chapKey === leafKey);
      if (hit) return { book, leaf: hit };
    }
    return null;
  }
  function textbookDisplayStatus(subjectKey, leafKey, leaves) {
    const explicit = C.textbookItemStatus(state, subjectKey, leafKey);
    if (explicit !== 'not-started') return explicit;
    const subs = leaves.filter(lf => lf.topicKey === leafKey && lf.sub);
    if (subs.length) {
      const sts = subs.map(lf => C.textbookItemStatus(state, subjectKey, lf.key));
      if (sts.every(s => s === 'completed')) return 'completed';
      if (sts.some(s => s !== 'not-started')) return 'learning';
    }
    return 'not-started';
  }
  function textbookHtmlFor(catId) {
    const data = window.SB_TextbookCurriculum;
    if (!data || !data.books) return '';
    const books = data.books[catId] || [];
    if (!books.length) return '';
    /* Central grade context (Phase E): when a grade is selected, its verified
       books come first; every other grade's books are demoted into a clearly
       labelled collapsed group — visible, never silently mixed in. Books with
       no verified grade match nothing (gradeIncludes rule) and get their own
       honest group. With no grade selected: every grade, clearly labelled. */
    const eg = C.effectiveGrade(state);
    const extractedAll = books.filter(b => b.status === 'extracted');
    let extracted = extractedAll, otherGradeBooks = [], noGradeBooks = [];
    if (eg.grade) {
      extracted = extractedAll.filter(b => C.gradeIncludes(b.grade, eg.grade));
      const rest = extractedAll.filter(b => !C.gradeIncludes(b.grade, eg.grade));
      noGradeBooks = rest.filter(b => b.grade === null || b.grade === undefined || b.grade === '');
      otherGradeBooks = rest.filter(b => !(b.grade === null || b.grade === undefined || b.grade === ''));
    }
    const pending = books.filter(b => b.status !== 'extracted');
    const pendHtml = pending.length
      ? `<p class="micro" style="margin:8px 0 0">Textbook verification in progress for ${pending.length} book${pending.length === 1 ? '' : 's'} (${pending.map(b => 'Grade ' + esc(b.grade) + ' ' + esc(b.language)).join('; ')}). Chapters appear here once extracted from the official textbook.</p>`
      : '';
    if (!extractedAll.length) {
      return `<div class="official-box"><h2 style="margin-top:6px">📖 Textbook chapters</h2><p class="sub">Textbook contents are being verified against the official publications for this subject. Nothing is shown until real textbook chapters are extracted.</p>${pendHtml}</div>`;
    }
    const bookBlockHtml = book => {
      const summary = C.textbookBookSummary(state, catId, book);
      const leaves = C.textbookLeafItems(book);
      const volHtml = (book.volumes || []).map((vol, vi) => {
        const chapHtml = (vol.chapters || []).map((ch, ci) => {
          const ck = vi + ':' + ci;
          const cs = summary.byChapter[ck] || { completed: 0, total: 0 };
          const cpct = cs.total ? Math.round(cs.completed / cs.total * 100) : 0;
          const chapKey = book.key + '#' + vi + ':' + (ch.no || ('c' + ci));
          const chTitle = ch.title ? ((ch.no ? ch.no + ' ' : '') + ch.title) : ('Chapter ' + (ch.no || (ci + 1))); // no invented titles: printed number only
          const pageBit = ch.page ? ` <span class="micro">pp. ${esc(ch.page)}${ch.pageEnd ? '–' + esc(ch.pageEnd) : ''}</span>` : '';
          if (!(ch.topics || []).length) {
            const chapLeaf = leaves.find(lf => lf.volIdx === vi && lf.chapIdx === ci);
            const leafKey = chapLeaf ? chapLeaf.key : chapKey;
            const st = C.textbookItemStatus(state, catId, leafKey);
            return `<div class="item topic-row"><input type="checkbox" class="check" data-change-textbook="${esc(catId)}|${esc(leafKey)}" ${st === 'completed' ? 'checked' : ''} aria-label="Mark chapter completed: ${esc(ch.title)}" /><div class="grow"><b>${esc(chTitle)}</b>${pageBit}</div>${tbTriBtnHtml(catId, leafKey, st, ch.title)}</div>`;
          }
          const topicHtml = (ch.topics || []).map((tp, ti) => {
            const tLeaf = leaves.find(lf => lf.volIdx === vi && lf.chapIdx === ci && lf.topic === tp);
            const tKey = tLeaf ? tLeaf.topicKey : chapKey + '/' + (tp.no || ('t' + ti));
            const tStatus = textbookDisplayStatus(catId, tKey, leaves);
            const tPage = tp.page ? ` <span class="micro">p. ${esc(tp.page)}</span>` : '';
            const subHtml = (tp.subtopics || []).map((s2, si) => {
              const sLeaf = leaves.find(lf => lf.volIdx === vi && lf.chapIdx === ci && lf.sub === s2);
              const sKey = sLeaf ? sLeaf.key : tKey + '/' + (s2.no || ('s' + si));
              const sSt = C.textbookItemStatus(state, catId, sKey);
              return `<div class="item topic-row sub-row"><input type="checkbox" class="check" data-change-textbook="${esc(catId)}|${esc(sKey)}" ${sSt === 'completed' ? 'checked' : ''} aria-label="Mark subtopic completed: ${esc(s2.title)}" /><div class="grow"><b>${esc(s2.title)}</b></div>${tbTriBtnHtml(catId, sKey, sSt, s2.title)}</div>`;
            }).join('');
            return `<details class="chap sub-chap"><summary><input type="checkbox" class="check" data-change-textbook="${esc(catId)}|${esc(tKey)}" ${tStatus === 'completed' ? 'checked' : ''} aria-label="Mark topic completed: ${esc(tp.title)}" /><span class="grow"><b>${esc(tp.title)}</b>${tPage}</span>${tbTriBtnHtml(catId, tKey, tStatus, tp.title)}</summary>${subHtml || '<p class="sub" style="padding:8px 12px">This topic is tracked as a whole above.</p>'}</details>`;
          }).join('');
          return `<details class="chap" ${ci === 0 ? 'open' : ''}><summary><b>${esc(chTitle)}</b>${pageBit} <span class="chip">${cs.completed}/${cs.total} • ${cpct}%</span></summary>${topicHtml}</details>`;
        }).join('');
        const volBit = (book.volumes || []).length > 1 ? `<p class="micro" style="margin:10px 0 4px"><b>Volume ${vi + 1}</b> — ${esc(vol.file || '')}</p>` : '';
        return volBit + chapHtml;
      }).join('');
      return `<div style="margin-top:14px">
        <h3 style="margin:0 0 4px">${esc(book.title || 'Textbook')} <span class="chip low">Grade ${esc(book.grade)} • ${esc(book.language)} • ${summary.pct}%</span></h3>
        <p class="micro" style="margin:0 0 8px">${summary.completed}/${summary.total} items completed • ${summary.inProgress} in progress • ${summary.remaining} remaining${book.sourceUrl ? ` • <a href="${esc(book.sourceUrl)}" target="_blank" rel="noopener">Official source</a>` : ''}</p>
        <div class="progress" style="margin:0 0 8px"><span style="width:${summary.pct}%"></span></div>
        ${volHtml}
      </div>`;
    };
    const matchedHtml = extracted.map(bookBlockHtml).join('');
    const gradeBit = eg.grade
      ? `<p class="micro" style="margin:0 0 8px">Showing verified <b>Grade ${esc(eg.grade)}</b> books first${extracted.length ? '' : ' — no verified textbook for this grade yet'}.</p>`
      : `<p class="micro" style="margin:0 0 8px">Showing <b>every grade</b> — pick a grade in the header to focus this list.</p>`;
    const otherGradeHtml = otherGradeBooks.length
      ? `<details class="chap" style="margin-top:10px"><summary><b>Other grades</b> <span class="chip low">${otherGradeBooks.length} book${otherGradeBooks.length === 1 ? '' : 's'} — not part of Grade ${esc(eg.grade)}</span></summary><p class="micro" style="margin:6px 0">Books for other grades, kept visible but demoted so they are never ticked off against Grade ${esc(eg.grade)}. Their progress is stored separately per grade.</p>${otherGradeBooks.map(bookBlockHtml).join('')}</details>`
      : '';
    const noGradeHtml = noGradeBooks.length
      ? `<details class="chap" style="margin-top:10px"><summary><b>No verified grade</b> <span class="chip low">${noGradeBooks.length} book${noGradeBooks.length === 1 ? '' : 's'}</span></summary><p class="micro" style="margin:6px 0">These books have no verified grade record yet, so they are never assigned to any grade.</p>${noGradeBooks.map(bookBlockHtml).join('')}</details>`
      : '';
    const agg = C.textbookProgressSummary(state, catId, books);
    return `<div class="official-box">
      <h2 style="margin-top:6px">📖 Textbook chapters <span class="chip low">${agg.pct}%</span></h2>
      <p class="sub">Chapters and topics exactly as printed in the official textbook contents. Tick them off as you study — progress is saved on this device and synced to your account. The official syllabus checklist above remains the separate syllabus record.</p>
      ${gradeBit}${matchedHtml}${otherGradeHtml}${noGradeHtml}${pendHtml}
    </div>`;
  }
  function hubDetailHtml() {
    if (!selectedHubSlug) return '';
    const cat = SB_Curriculum.byId[selectedHubSlug];
    const personalRaw = personalSubjectFor(cat);
    const personal = personalRaw && !personalRaw.deselected ? personalRaw : null;
    if (!cat || !personal) return '';
    const units = state.syllabus.filter(u => u.subjectId === personal.id);
    const topics = units.flatMap(u => u.topics || []);
    const done = topics.filter(x => C.topicStatus(x) === 'completed').length;
    const structHere = officialStructFor(cat.id);
    const prog = C.subjectProgressSummary(state, cat.id, structHere, personal.id);
    const pct = prog.headline.pct;
    const statusOpts = ['not-started', 'learning', 'completed', 'needs-revision'];
    const statusLabel = s => s === 'completed' ? t('completedStatus') : s === 'learning' ? t('statusLearning') : s === 'needs-revision' ? t('statusNeedsRevision') : t('statusNotStarted');
    return `<div class="panel" id="hubDetail">
      <h2>${esc(SB_Curriculum.displayName(cat, state.settings.lang))} <span class="chip">${pct}%</span></h2>
      <button type="button" class="btn btn-ghost btn-sm" data-action="print-sheet" data-slug="${esc(cat.id)}" style="margin-bottom:10px">🖨️ Print revision sheet</button>
      <p class="sub">${structHere
        ? `📄 ${esc(structHere.source || 'Official syllabus (2017) — National Institute of Education')}`
        : ''}${prog.hasOfficial
          ? ` · <b>${prog.official.pct}% official</b> (${prog.official.completed}/${prog.official.total} items)${prog.showPersonalFraction ? ` · ${done}/${topics.length} personal topics` : ' · No personal topics yet — track the official syllabus below'}`
          : prog.showPersonalFraction
            ? ` · ${done}/${topics.length} personal topics`
            : ` · No topics tracked yet`}</p>
      ${officialHtmlFor(cat.id)}
      ${textbookHtmlFor(cat.id)}
      ${units.length ? units.map((u, ui) => {
        const ud = (u.topics || []).filter(x => C.topicStatus(x) === 'completed').length;
        return `<details class="chap" ${ui === 0 ? 'open' : ''}><summary><b>${esc(u.title)}</b> <span class="chip">${ud}/${(u.topics || []).length}</span></summary>
        ${(u.topics || []).map(tp => {
          const st = C.topicStatus(tp);
          return `<div class="item topic-row">
            <input type="checkbox" class="check" data-change-topic="${tp.id}" data-unit="${u.id}" ${st === 'completed' ? 'checked' : ''} aria-label="Mark topic completed: ${esc(tp.title)}" />
            <div class="grow"><b>${esc(tp.title)}</b>
              <small>${esc(statusLabel(st))}${tp.lastStudied ? ' · studied ' + esc(tp.lastStudied) : ''}</small>
              <input data-change-topic-note data-unit="${u.id}" data-topic="${tp.id}" value="${esc(tp.note || '')}" placeholder="Personal note…" aria-label="Topic note" />
            </div>
            <select data-change-topic-status data-unit="${u.id}" data-topic="${tp.id}" aria-label="Topic status" style="width:auto">
              ${statusOpts.map(o => `<option value="${o}" ${st === o ? 'selected' : ''}>${esc(statusLabel(o))}</option>`).join('')}
            </select>
            <span class="row-actions" title="Confidence">
              ${[1, 2, 3].map(n => `<button type="button" class="icon-btn conf-btn ${tp.confidence === n ? 'active' : ''}" data-action="topic-conf" data-unit="${u.id}" data-topic="${tp.id}" data-val="${n}" aria-label="Confidence ${n}">${n}</button>`).join('')}
            </span>
            <button type="button" class="icon-btn ${tp.difficult ? 'active' : ''}" data-action="topic-difficult" data-unit="${u.id}" data-topic="${tp.id}">⚑</button>
            <button type="button" class="icon-btn" data-action="topic-task" data-unit="${u.id}" data-topic="${tp.id}" title="Add task">+ Task</button>
            <button type="button" class="icon-btn" data-action="topic-note" data-subject="${personal.id}" title="Add note in Study Lab">+ Note</button>
            ${st === 'needs-revision' ? `<button type="button" class="btn btn-primary btn-sm" data-action="topic-revised" data-unit="${u.id}" data-topic="${tp.id}">Mark revised</button>` : ''}
          </div>`;
        }).join('') || '<p class="sub">No topics yet.</p>'}
        </details>`;
      }).join('') : '<p class="empty">No chapters yet — add units and topics in the Syllabus tab, or import an official syllabus (admin).</p>'}
      <button type="button" class="btn btn-ghost btn-sm" data-nav="syllabus" data-focus="subjects">Manage in Syllabus →</button>
      <button type="button" class="btn btn-ghost btn-sm" data-action="subject-deselect" data-id="${personal.id}" style="margin-left:8px">✕ ${esc(t('removeSubjectBtn'))}</button>
      <p class="micro" style="margin:8px 0 0">Removing a subject hides it from your active curriculum, dashboard, planner choices and revision. Your notes and completed topics are preserved and return if you add it again.</p>
    </div>`;
  }
  async function loadHubDocs() {
    if (!cloud || view !== 'curriculum') return;
    try {
      const { data } = await cloud.from('syllabus_documents').select('subject_slug,title,source_url,version_year').eq('status', 'verified').limit(200);
      (data || []).forEach(doc => {
        $$(`[data-doc-for="${doc.subject_slug}"]`).forEach(el => {
          el.innerHTML = doc.source_url
            ? `📄 <a href="${esc(doc.source_url)}" target="_blank" rel="noopener" style="color:var(--brand2);text-decoration:underline">Official syllabus (${esc(doc.version_year || '')})</a>`
            : `📄 Official syllabus (${esc(doc.version_year || '')}) verified`;
        });
      });
    } catch (e) { /* offline/absent docs: keep pending labels */ }
  }
  function vCurriculum() {
    const prof = state.profile || {};
    if (!hubLevel) hubLevel = prof.level === 'A/L' ? 'AL' : 'OL';
    const egGrade = C.effectiveGrade(state).grade;
    const stats = C.computeTopicStats(state);
    const synced = syncedOverallProgress();
    const a = C.computeAnalytics(state);
    const lang = state.settings.lang;
    const catChips = hubLevel === 'OL'
      ? [['', 'All'], ['foundation', t('foundationSubjects')], ['cat1', t('catI')], ['cat2', t('catII')], ['cat3', t('catIII')]]
      : [['', 'All'], ['physical', 'Physical Science'], ['biological', 'Biological Science'], ['commerce', 'Commerce'], ['arts', 'Arts'], ['technology', 'Technology'], ['general', lang === 'si' ? 'සාමාන්‍ය' : lang === 'ta' ? 'பொது' : 'General']];
    return `
    <div class="panel glass-strong photo-band photo-books">
      <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start">
        <div>
          <h2>🧭 ${esc(t('curriculumHub'))}</h2>
          <p class="sub" style="margin:2px 0 10px">Explore your syllabus, organize your learning and track your progress.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px" role="group" aria-label="Examination level">
            <button type="button" class="preset ${hubLevel === 'OL' ? 'active' : ''}" data-action="hub-level" data-level="OL">GCE Ordinary Level (O/L)</button>
            <button type="button" class="preset ${hubLevel === 'AL' ? 'active' : ''}" data-action="hub-level" data-level="AL">GCE Advanced Level (A/L)</button>
          </div>
          ${hubLevel === 'AL' ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px" role="group" aria-label="Stream">${[['', 'All streams'], ['physical', 'Physical Science'], ['biological', 'Biological Science'], ['commerce', 'Commerce'], ['arts', 'Arts'], ['technology', 'Technology'], ['common', 'Common']].map(([v, l]) => `<button type="button" class="chip ${hubStream === v ? 'warn' : ''}" data-action="hub-streamval" data-val="${v}" style="cursor:pointer;border:1px solid var(--border)">${l}</button>`).join('')}</div>` : ''}
          <label style="display:block;max-width:360px;margin-bottom:10px">🔍 <input type="search" id="hubSearch" value="${esc(hubSearchQ)}" placeholder="Search subjects…" aria-label="Search subjects" /></label>
          <p class="sub" style="margin-bottom:10px">
            ${prof.level ? `<span class="chip">${esc(prof.level)}</span> ` : ''}${prof.examYear ? `<span class="chip">${esc(prof.examYear)}</span> ` : ''}${prof.medium ? `<span class="chip">${esc(prof.medium.toUpperCase())}</span> ` : ''}${prof.stream ? `<span class="chip">${esc(prof.stream)}</span> ` : ''}
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px" role="group" aria-label="Grade (central — controls textbooks, papers, revision and progress everywhere)">
            <span class="micro" style="margin:0">Grade:</span>
            ${(hubLevel === 'AL' ? ['12', '13'] : ['9', '10', '11']).map(g => `<button type="button" class="chip ${egGrade === g ? 'warn' : ''}" data-action="hub-grade" data-val="${g}" style="cursor:pointer;border:1px solid var(--border)">${g}</button>`).join('')}
            <button type="button" class="chip ${!egGrade ? 'warn' : ''}" data-action="hub-grade" data-val="" style="cursor:pointer;border:1px solid var(--border)">All grades</button>
          </div>
          ${egGrade ? '' : '<p class="micro" style="margin:0 0 8px">Showing every verified grade — pick a grade above to focus textbooks, papers and revision.</p>'}
          <div style="display:flex;gap:9px;flex-wrap:wrap">
            <span class="chip">✓ ${synced.completed}/${synced.total} topics</span>
            <span class="chip warn">${synced.remaining} remaining</span>
            <span class="chip low">${esc(t('statusLearning'))}: ${stats.learning}</span>
            <span class="chip high">${esc(t('statusNeedsRevision'))}: ${stats.needsRevision}</span>
            <span class="chip warn">🔁 ${a.dueCards} flashcards due</span>
          </div>
        </div>
        <div style="text-align:center">
          <div style="position:relative;width:104px;height:104px;margin:0 auto">
            <svg width="104" height="104" viewBox="0 0 104 104" style="transform:rotate(-90deg)" aria-hidden="true">
              <circle cx="52" cy="52" r="44" fill="none" stroke="var(--card2)" stroke-width="10"/>
              <circle cx="52" cy="52" r="44" fill="none" stroke="url(#goalGrad)" stroke-width="10" stroke-linecap="round" stroke-dasharray="276" stroke-dashoffset="${Math.round(276 * (1 - synced.pct / 100))}"/>
            </svg>
            <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.15rem">${synced.pct}%</div>
          </div>
          <small style="color:var(--muted)">${esc(t('subjectProgress'))}</small>
        </div>
      </div>
      ${prof.needsSubjectConfirmation ? `<p class="sub" style="margin:10px 0 0">⚠️ ${esc(t('confirmSubjects'))} <button type="button" class="btn btn-primary btn-sm" data-action="hub-edit-profile">${esc(t('editProfile'))}</button></p>` : ''}
      <p class="micro" style="margin:10px 0 0">${esc(t('yourSubjects'))}: ${(state.subjects || []).filter(s => !s.deselected).length}</p>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" data-action="hub-edit-profile">✏️ ${esc(t('editProfile'))}</button>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px;margin-left:8px" data-action="hub-clear-selection" ${(state.subjects || []).some(s => !s.deselected) ? '' : 'disabled'}>${esc(t('clearSelection'))}</button>
      <button type="button" class="btn btn-ghost btn-sm" style="margin-top:14px;margin-left:8px" data-nav="syllabusLibrary">🏛️ ${esc(t('syllabusLibrary'))}</button>
    </div>
    ${hubDetailHtml()}
    <div class="panel">
      <div class="inline-form" style="margin-bottom:14px"><span class="micro" style="margin:0">Choose a subject below to open its syllabus. ${hubLevel === 'AL' ? 'Use the stream chips at the top to filter.' : ''}</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        ${catChips.map(([v, l]) => `<button type="button" class="chip ${hubCategory === v ? 'warn' : ''}" data-action="hub-cat" data-cat="${v}" style="cursor:pointer;border:1px solid var(--border)">${esc(l)}</button>`).join('')}
      </div>
      <div class="hub-grid" id="hubGrid">${hubCardsHtml()}</div>
      <p class="micro">📄 Official syllabus documents are added by admins from verified NIE/Department of Examinations sources. Until then, each subject works with your personal topics — nothing unofficial is presented as official.</p>
    </div>`;
  }

    /* ---------- Area hubs (simplification): links to existing views only ---------- */
    const hubCard = (view, focus, icon, fb, key, sub) => `<button type="button" class="hub-link" data-nav="${view}" data-focus="${focus || ''}"><span class="q-ico"><i data-lucide="${icon}">${fb}</i></span><span class="grow"><b>${esc(t(key))}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="ov-chev">›</span></button>`;
    const hubPage = cards => `<div class="hub-links">${cards}</div>`;
    function vStudyHub() {
      const pct = syncedOverallProgress().pct;
      return hubPage(
        hubCard('syllabus', '', 'graduation-cap', '📚', 'mySyllabus', pct + '% · ' + t('overallProgress'))
        + hubCard('curriculum', 'subjects', 'map', '🧭', 'curriculumHub', t('mySubjects'))
        + hubCard('syllabusLibrary', '', 'landmark', '🏛️', 'syllabusLibrary', '')
        + hubCard('textbooks', '', 'book-open', '📖', 'textbookLibrary', '')
        + hubCard('notes', 'lab', 'flask-conical', '🧪', 'studyLab', '')
        + hubCard('notes', 'list', 'library', '🗂️', 'resourceLibrary', ''));
    }
    function vPlannerHub() {
      const b = badges();
      const nextExam = [...state.exams].filter(e => e.date >= todayISO()).sort((x, y) => x.date.localeCompare(y.date))[0];
      return hubPage(
        hubCard('tasks', 'tasks', 'list-checks', '✅', 'myTasks', b.overdue ? b.overdue + ' ' + t('overdue') : t('todayTasks'))
        + hubCard('tasks', 'calendar', 'calendar', '📅', 'calendar', '')
        + hubCard('exams', '', 'clipboard-list', '📝', 'exams', nextExam ? nextExam.title + ' · ' + nextExam.date : '')
        + hubCard('focus', '', 'target', '🎯', 'focusCentre', ''));
    }
    function vRevisionHub() {
      const b = badges();
      return hubPage(
        hubCard('revision', '', 'refresh-ccw', '🔁', 'flashcards', b.revision + ' ' + t('cardsDue'))
        + hubCard('daily', '', 'zap', '⚡', 'dailyRevision', '')
        + hubCard('mistakes', '', 'flag', '⚠️', 'mistakes', b.mistakes + ' ' + t('openMistakes')))
      + selfCheckHtml();
    }
    function vProgressHub() {
      const earned = Object.keys(state.achievements || {}).length;
      return hubPage(
        hubCard('analytics', '', 'trending-up', '📊', 'analytics', '')
        + hubCard('achievements', '', 'trophy', '🏆', 'achievements', earned ? String(earned) : '')
        + hubCard('pet', '', 'paw-print', '🐾', 'petCompanion', state.pet ? state.pet.name : '')
        + hubCard('settings', '', 'settings', '⚙️', 'settings', ''));
    }
    /* ---------- Paper Hub: past papers, wikis and paper archives only.
       Syllabuses live exclusively in the Syllabus Library; textbooks remain in
       the Textbook Library. Paper Hub links out to the original paper providers. ---------- */
    let paperFilter = { q: '', level: '', stream: '', subject: '', year: '', medium: '', type: '', component: '', sort: 'newest' };
    let paperLevelTouched = false; // manual level filter overrides the central grade for the session
    let revOnly = false; // Revision Flashcards filter (show generated cards only)
    function paperItems() {
      return [
        {
          id: 'doe-past-papers',
          kind: 'Official source',
          title: 'Department of Examinations — Sri Lanka',
          description: 'The official examination authority: find past papers, prototype questions, marking schemes and evaluation reports.',
          coverage: 'Official examination resources',
          levels: ['OL', 'AL'],
          mediums: 'Sinhala · Tamil · English',
          sourceUrl: 'https://www.doenets.lk/', marking: true,
          },
        {
          id: 'past-papers-wiki',
          kind: 'Past Papers Wiki',
          title: 'Past Papers WiKi',
          description: 'Browse G.C.E. O/L and A/L past papers and marking schemes, plus school term-test papers.',
          coverage: 'O/L · A/L · Term tests',
          levels: ['OL', 'AL', 'TERM'],
          mediums: 'Sinhala · Tamil · English',
          sourceUrl: 'https://pastpapers.wiki/', marking: true,
        },
        {
          id: 'paperpotha',
          kind: 'Past-paper archive',
          title: 'PaperPotha.lk',
          description: 'A searchable library of O/L and A/L past papers, with marking schemes where available.',
          coverage: 'O/L · A/L',
          levels: ['OL', 'AL'],
          mediums: 'Sinhala · Tamil · English',
          sourceUrl: 'https://paperpotha.lk/', marking: true,
          sourceLabel: 'Independent past-paper archive'
        },
        {
          id: 'past-papers-lanka',
          kind: 'Past-paper archive',
          title: 'Past Papers Lanka',
          description: 'Browse O/L and A/L papers by subject, year and medium, with marking schemes where available; selected NVQ papers are also listed.',
          coverage: 'O/L · A/L · Selected NVQ',
          levels: ['OL', 'AL'],
          mediums: 'Sinhala · Tamil · English',
          sourceUrl: 'https://www.pastpaperslanka.com/', marking: true,
          sourceLabel: 'Independent past-paper archive'
        }
      ];
    }
    function vPapers() {
      const records = (typeof window !== 'undefined' && Array.isArray(window.SB_PapersIndex)) ? window.SB_PapersIndex : null;
      const PS = window.SBPaperSearch;
      const opt = (v, cur, label) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(label)}</option>`;
      const providers = paperItems();
      if (!records || !PS) {
        return `<section class="panel"><h2>📄 ${esc(t('navPapers'))}</h2>
          <p class="empty">${esc(t('papersLoadError'))}</p>
          <div style="text-align:center"><button type="button" class="btn btn-primary btn-sm" onclick="location.reload()">${esc(t('retry'))}</button></div></section>`;
      }
      const lang = state.settings.lang;
      /* Central grade context (Phase E): the paper index has no numeric grade —
         honestly, exam papers sit at level granularity (O/L exam = end of Grade
         11; A/L = Grades 12-13). The central grade therefore pre-syncs the
         LEVEL filter until the user overrides it; nothing per-grade is invented. */
      if (!paperLevelTouched) {
        const eg = C.effectiveGrade(state);
        paperFilter.level = eg.grade ? (eg.level === 'AL' ? 'AL' : 'OL') : '';
      }
      const subjName = r => (lang === 'si' && r.subjectSi) ? r.subjectSi : (lang === 'ta' && r.subjectTa) ? r.subjectTa : r.subject;
      const facet = f => PS.facetOptions(records, paperFilter, f);
      const sel = (facetName, cur, allLabel) => `<option value="">${esc(allLabel)}</option>` + facet(facetName).map(o => opt(o.value, cur, o.value + ' (' + o.count + ')')).join('');
      const results = PS.searchPapers(records, paperFilter);
      const chips = PS.activeChips(paperFilter).filter(c => c.key !== 'q');
      const cardHtml = r => `<article class="panel hub-card" style="margin-bottom:0">
        <div style="display:flex;gap:7px;flex-wrap:wrap">
          <span class="chip low">${esc(r.level === 'AL' ? 'A/L' : 'O/L')}</span>
          <span class="chip">${esc(r.year)} · ${esc(r.medium)}</span>
          <span class="chip">${esc(r.type)}${PS.componentOf(r) !== 'Other' ? ' · ' + esc(PS.componentOf(r)) : ''}</span>
        </div>
        <h2 style="margin-top:12px">${esc(r.level === 'AL' ? 'A/L' : 'O/L')} · ${esc(subjName(r))}</h2>
        <p class="sub">${esc(r.year)} · ${esc(r.medium)} medium${r.stream ? ' · ' + esc(r.stream) : ''}${r.syllabusVariant ? ' · ' + esc(r.syllabusVariant) + ' syllabus' : ''}</p>
        <p class="micro" style="margin-top:0">🔎 ${esc(r.sourceLabel || r.source)} · External website${(() => { const tp = paperTopicOf(r); return tp ? `<br>🏷️ Topic: ${esc(tp)}` : ''; })()}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${r.isDirectFile
            ? `<a class="btn btn-primary btn-sm" href="${esc(r.paperUrl)}" target="_blank" rel="noopener noreferrer">📄 ${esc(t('openPaper'))} ↗</a>`
            : `<a class="btn btn-primary btn-sm" href="${esc(r.pageUrl)}" target="_blank" rel="noopener noreferrer">🌐 ${esc(t('browseArchive'))} ↗</a>`}
          ${r.markingUrl ? `<a class="btn btn-ghost btn-sm" href="${esc(r.markingUrl)}" target="_blank" rel="noopener noreferrer">📝 ${esc(t('openMarking'))} ↗</a>` : `<span class="chip">${esc(t('markingUnavailable'))}</span>`}
          ${saveBtnHtml('document:' + r.id, 'document', r.id, r.title, r.subject, r.paperUrl, r.pageUrl)}
          ${r.isDirectFile ? `<button type="button" class="btn btn-ghost btn-sm" data-action="pin-book" data-url="${esc(r.paperUrl)}" data-title="${esc(r.title)}">⬇ Save offline</button>` : ''}
        </div>
      </article>`;
      const providerCards = providers.map(d => `<article class="panel hub-card" style="margin-bottom:0">
        <div style="display:flex;gap:7px;flex-wrap:wrap">
          <span class="chip ${d.kind === 'Official source' ? 'low' : ''}">${esc(d.kind)}</span>
          <span class="chip">${esc(d.coverage)}</span>
          ${d.marking ? `<span class="chip low">✓ ${esc(t('markingSchemes'))}</span>` : ''}
        </div>
        <h2 style="margin-top:12px">${esc(d.title)}</h2>
        <p class="sub">${esc(d.description)}</p>
        <p class="micro" style="margin-top:0">🌐 ${esc(d.mediums || 'Official examination website')} · External website</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-primary btn-sm" href="${esc(d.sourceUrl)}" target="_blank" rel="noopener noreferrer">Browse papers ↗</a>
          ${d.marking ? `<a class="btn btn-ghost btn-sm" href="${esc(d.sourceUrl)}" target="_blank" rel="noopener noreferrer">📝 ${esc(t('markingSchemes'))} ↗</a>` : ''}
        </div>
        ${d.marking ? `<p class="micro" style="margin-top:8px;margin-bottom:0">${esc(t('markingNote'))}</p>` : ''}
      </article>`).join('');
      return `<section class="panel">
        <h2>📄 ${esc(t('navPapers'))}</h2>
        <p class="sub">${esc(t('papersSub'))}${paperFilter.level && C.effectiveGrade(state).grade ? ` · <span class="chip warn">Grade ${esc(C.effectiveGrade(state).grade)} → ${paperFilter.level === 'AL' ? 'A/L (Grades 12–13)' : 'O/L (exam after Grade 11)'}</span> <button type="button" class="chip" data-action="paper-level-reset" style="cursor:pointer;border:1px solid var(--border)">show all levels</button>` : ''}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
          <button type="button" class="btn btn-ghost btn-sm" data-nav="syllabusLibrary">🏛️ ${esc(t('syllabusLibrary'))}</button>
        </div>
      </section>
      <section class="panel">
        <form id="paperSearchForm" class="inline-form" style="margin-bottom:0">
          <label>${esc(t('searchLibrary'))}<input type="search" id="paperQ" value="${esc(paperFilter.q)}" placeholder="2024 A/L Physics English · Chemistry Paper II · marking scheme…" /></label>
          <button class="btn btn-primary" type="submit">🔎 ${esc(t('searchLibrary'))}</button>
          <button type="button" class="btn btn-ghost" data-action="paper-web">🌐 ${esc(t('searchWeb'))}</button>
        </form>
        <p class="micro" style="margin-top:8px;margin-bottom:0">${esc(t('searchWebNote'))}</p>
        <div class="inline-form" style="margin-top:14px;margin-bottom:0">
          <label>${esc(t('level'))}<select data-paper-filter="level"><option value="">All</option>${opt('AL', paperFilter.level, 'A/L')}${opt('OL', paperFilter.level, 'O/L')}</select></label>
          <label>${esc(t('stream'))}<select data-paper-filter="stream">${sel('stream', paperFilter.stream, 'All streams')}</select></label>
          <label>${esc(t('subject'))}<select data-paper-filter="subject">${sel('subject', paperFilter.subject, 'All subjects')}</select></label>
          <label>${esc(t('year'))}<select data-paper-filter="year">${sel('year', paperFilter.year, 'All years')}</select></label>
          <label>${esc(t('medium'))}<select data-paper-filter="medium"><option value="">All</option>${opt('Sinhala', paperFilter.medium, 'Sinhala')}${opt('English', paperFilter.medium, 'English')}${opt('Tamil', paperFilter.medium, 'Tamil')}</select></label>
          <label>${esc(t('paperType'))}<select data-paper-filter="type">${sel('type', paperFilter.type, 'All types')}</select></label>
          <label>${esc(t('component'))}<select data-paper-filter="component"><option value="">All</option>${opt('Paper I', paperFilter.component, 'Paper I')}${opt('Paper II', paperFilter.component, 'Paper II')}${opt('Other', paperFilter.component, 'Other')}</select></label>
          <label>${esc(t('sortBy'))}<select data-paper-filter="sort">${opt('newest', paperFilter.sort, t('sortNewest'))}${opt('oldest', paperFilter.sort, t('sortOldest'))}${opt('subject', paperFilter.sort, t('sortSubject'))}${opt('recent', paperFilter.sort, t('sortRecent'))}</select></label>
        </div>
        ${chips.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${chips.map(c => `<button type="button" class="chip" data-action="paper-chip" data-filter="${esc(c.key)}" title="${esc(t('removeFilter'))}">${esc(c.label)}: ${esc(c.value)} ✕</button>`).join('')}<button type="button" class="btn btn-ghost btn-sm" data-action="paper-clear">${esc(t('clearFilters'))}</button></div>` : ''}
        <p class="micro">${results.length} ${esc(t('papersCount'))}. ${esc(t('papersRightsNote'))}</p>
      </section>
      ${results.length
        ? `<div class="hub-grid">${results.slice(0, 60).map(cardHtml).join('')}</div>${results.length > 60 ? `<p class="micro" style="text-align:center">Showing 60 of ${results.length} — refine your search or filters.</p>` : ''}`
        : `<section class="panel"><p class="empty">🔍 ${esc(t('papersEmpty'))}</p></section>`}
      <section class="panel">
        <h2>📚 ${esc(t('paperArchives'))}</h2>
        <p class="sub">${esc(t('paperArchivesSub'))}</p>
        <div class="hub-grid">${providerCards}</div>
        <p class="micro" style="margin-bottom:0">Paper files are opened on their respective provider websites. ArrowStudy does not claim ownership of third-party papers.</p>
      </section>`;
    }

    /* ---------- Community (Phase E): group-based, moderated, privacy-first.
       Local-first mirror: data lives on this device until the community tables
       in supabase/migrations/20261216_community_papers_academic.sql are applied
       (server-side RLS then enforces the same membership rules). No DMs, no
       public emails/directories, no anonymous posting. ---------- */
    const COMM_KEY = 'sb_community_v1_';
    let commSelectedGroupId = null;
    function commLoad() {
      const key = COMM_KEY + (state && state.user ? state.user.email : 'guest');
      let c = null;
      try { c = JSON.parse(localStorage.getItem(key)); } catch (e) {}
      if (!c || !Array.isArray(c.groups)) {
        c = { groups: [
          { id: 'g-ol', name: 'O/L Study Circle', cat: 'O/L', visibility: 'public', owner: 'ArrowStudy Team', members: [] },
          { id: 'g-al-physics', name: 'A/L Physics — Grade 13', cat: 'A/L subject', visibility: 'public', owner: 'ArrowStudy Team', members: [] },
          { id: 'g-class-11a', name: 'Grade 11-A Class Group', cat: 'Class', visibility: 'private', owner: 'Class Teacher (demo)', members: [], requests: [] }
        ], posts: [
          { id: 'p1', groupId: 'g-ol', author: 'Nimal', body: 'Welcome! Share your revision plan for this week here — past-paper practice from the Paper Hub counts too.', likes: [], comments: [{ author: 'Sanduni', body: 'Starting with Maths Paper I today.' }], createdAt: Date.now() - 864e5 },
          { id: 'p2', groupId: 'g-al-physics', author: 'Kavindu', body: 'Stuck on rotational motion — which NIE resource book chapter helped you?', likes: [], comments: [], createdAt: Date.now() - 432e5 }
        ], reports: [], blocks: [] };
        try { localStorage.setItem(key, JSON.stringify(c)); } catch (e) {}
      }
      return c;
    }
    function commSave(c) { try { localStorage.setItem(COMM_KEY + state.user.email, JSON.stringify(c)); } catch (e) {} }
    const commMember = (g, name) => (g.members || []).includes(name);
    function vCommunity() {
      const c = commLoad(); const me = state.user.name;
      const sel = c.groups.find(g => g.id === commSelectedGroupId) || null;
      const myGroups = c.groups.filter(g => commMember(g, me) || g.owner === me);
      const visiblePosts = sel ? c.posts.filter(p => p.groupId === sel.id && !c.blocks.includes(p.author)) : [];
      const isMine = g => commMember(g, me) || g.owner === me;
      const groupBtn = g => `<div class="item"><div class="grow"><b>${esc(g.name)}</b><small>${esc(g.cat)} · ${g.visibility === 'private' ? '🔒 Private' : '🌐 Public'} · ${esc(g.owner)} · ${(g.members || []).length + 1} members</small></div>
        <button type="button" class="icon-btn" data-action="comm-open" data-id="${g.id}">${esc(t('viewAll'))} →</button></div>`;
      let detail = `<p class="sub">${esc(t('communityPick'))}</p>`;
      if (sel) {
        const mine = isMine(sel);
        const isMod = sel.owner === me;
        detail = `<div class="panel"><h2>${esc(sel.name)}</h2><p class="sub">${esc(sel.cat)} · ${sel.visibility} · owner ${esc(sel.owner)}</p>
          ${mine ? `<button type="button" class="btn btn-ghost btn-sm" data-action="comm-leave" data-id="${sel.id}">Leave group</button>`
            : sel.visibility === 'private'
              ? (((sel.requests || []).includes(me)) ? `<span class="chip warn">Request pending</span>` : `<button type="button" class="btn btn-primary btn-sm" data-action="comm-request" data-id="${sel.id}">Request to join</button>`)
              : `<button type="button" class="btn btn-primary btn-sm" data-action="comm-join" data-id="${sel.id}">Join group</button>`}
          ${isMod && (sel.requests || []).length ? `<h2 style="margin-top:16px">Membership requests</h2>${sel.requests.map(r => `<div class="item"><span class="grow"><b>${esc(r)}</b></span><button type="button" class="btn btn-primary btn-sm" data-action="comm-approve" data-group="${sel.id}" data-user="${esc(r)}">Approve</button></div>`).join('')}` : ''}
          ${c.reports.filter(r => r.groupId === sel.id && r.status === 'open').length && isMod ? `<h2 style="margin-top:16px">Reports (${c.reports.filter(r => r.groupId === sel.id && r.status === 'open').length})</h2>${c.reports.filter(r => r.groupId === sel.id && r.status === 'open').map(r => `<div class="item"><div class="grow"><small>${esc(r.reason)} — reported by ${esc(r.reporter)}</small></div><button type="button" class="icon-btn" data-action="comm-report-remove" data-id="${r.id}">Remove content</button><button type="button" class="icon-btn" data-action="comm-report-dismiss" data-id="${r.id}">Dismiss</button></div>`).join('')}` : ''}
          </div>`;
        if (!mine) detail += `<section class="panel"><p class="empty">🔒 ${esc(t('communityPrivate'))}</p></section>`;
        else {
          detail += `<section class="panel"><h2>${esc(t('communityNewPost'))}</h2>
            <form id="commPostForm"><input type="hidden" name="groupId" value="${sel.id}" />
            <label>${esc(t('communityWrite'))}<textarea name="body" rows="3" required maxlength="1000" placeholder="Ask a question, share a revision tip…"></textarea></label>
            <button class="btn btn-primary btn-sm" type="submit" style="margin-top:10px">${esc(t('communityPost'))}</button></form></section>`;
          detail += visiblePosts.length ? visiblePosts.slice().reverse().map(p => `<div class="panel">
            <b>${esc(p.author)}</b> <small style="color:var(--muted)">· ${new Date(p.createdAt).toLocaleString()}</small>
            <p style="margin:8px 0;white-space:pre-wrap">${esc(p.body)}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="icon-btn" data-action="comm-like" data-id="${p.id}">👍 ${p.likes.length}</button>
              ${p.author === me || isMod ? `<button type="button" class="icon-btn" data-action="comm-del-post" data-id="${p.id}">🗑</button>` : ''}
              ${p.author !== me ? `<button type="button" class="icon-btn" data-action="comm-report" data-id="${p.id}">⚑ Report</button><button type="button" class="icon-btn" data-action="comm-block" data-user="${esc(p.author)}">Mute</button>` : ''}
            </div>
            ${(p.comments || []).map(cm => `<div class="dl-row"><div class="grow"><b>${esc(cm.author)}</b><small>${esc(cm.body)}</small></div></div>`).join('')}
            <form class="commCommentForm" data-post-id="${p.id}" style="display:flex;gap:8px;margin-top:8px"><input name="body" required maxlength="500" placeholder="${esc(t('communityCommentPh'))}" aria-label="Comment" /><button class="btn btn-ghost btn-sm" type="submit">${esc(t('communityComment'))}</button></form>
          </div>`).join('') : `<section class="panel"><p class="empty">${esc(t('communityNoPosts'))}</p></section>`;
        }
      }
      return `<section class="panel"><h2>👥 ${esc(t('navCommunity'))}</h2><p class="sub">${esc(t('communitySub'))}</p>
        <p class="micro" style="margin-top:0">ℹ️ ${esc(t('communityLocalNote'))}</p></section>
        <div class="dash-main">
          <div class="panel" style="grid-column:span 5"><h2>${esc(t('communityDiscover'))}</h2>${c.groups.map(groupBtn).join('')}
            <h2 style="margin-top:16px">${esc(t('communityMine'))}</h2>${myGroups.length ? myGroups.map(groupBtn).join('') : `<p class="empty">${esc(t('communityNoneJoined'))}</p>`}</div>
          <div style="grid-column:span 7">${detail}</div>
        </div>
        <section class="panel"><h2>${esc(t('communityCreate'))}</h2>
          <form id="commGroupForm" class="inline-form" style="margin-bottom:0">
            <label>${esc(t('communityGroupName'))}<input name="name" required maxlength="80" /></label>
            <label>${esc(t('communityCategory'))}<select name="cat">${['School', 'Class', 'O/L', 'A/L', 'A/L subject', 'Study', 'General'].map(x => `<option>${x}</option>`).join('')}</select></label>
            <label>${esc(t('communityVisibility'))}<select name="visibility"><option value="public">Public</option><option value="private">Private</option></select></label>
            <button class="btn btn-primary" type="submit">+ ${esc(t('communityCreate'))}</button>
          </form></section>`;
    }

    /* ---------- Library: three simple doors to existing functionality ---------- */
    const saveBtnHtml = (key, kind, rid, title, subject, file, sourceUrl) => {
      const saved = C.isSavedResource(state, key);
      return `<button type="button" class="btn ${saved ? 'btn-primary' : 'btn-ghost'} btn-sm" data-action="save-resource" data-key="${esc(key)}" data-kind="${esc(kind)}" data-rid="${esc(rid)}" data-title="${esc(title)}" data-subject="${esc(subject || '')}" data-file="${esc(file || '')}" data-source="${esc(sourceUrl || '')}">${saved ? '🔖 ' + esc(t('saved')) : '🔖 ' + esc(t('saveResource'))}</button>`;
    };
    function vLibrary() {
      const savedCount = (state.savedResources || []).length;
      const card = (view, focus, icon, fb, titleKey, subKey, badge) => `<button type="button" class="hub-link library-card" data-nav="${view}" data-focus="${focus || ''}">
        <span class="q-ico"><i data-lucide="${icon}">${fb}</i></span>
        <span class="grow"><b>${esc(t(titleKey))}</b><small>${esc(t(subKey))}</small></span>
        ${badge != null ? `<span class="count" style="position:static">${badge}</span>` : ''}<span class="ov-chev">›</span></button>`;
      return `<section class="panel library-head"><h2>📚 ${esc(t('navLibrary'))}</h2><p class="sub" style="margin-bottom:0">${esc(t('librarySub'))}</p></section>
      <div class="library-cards">
        ${card('textbooks', '', 'book-open', '📖', 'textbookLibrary', 'libraryTextbooksSub')}
        ${card('notes', 'list', 'notebook-text', '📝', 'libraryMaterials', 'libraryMaterialsSub')}
        ${card('saved', '', 'bookmark', '🔖', 'librarySaved', 'librarySavedSub', savedCount || null)}
      </div>
      <section class="panel"><h2>⬇ Saved offline</h2><p class="sub">Papers you saved on this device — open them anytime, even offline.</p>
      ${(state.settings.pinnedBooks || []).length ? state.settings.pinnedBooks.map(p => `<div class="item"><div class="grow"><b>${esc(p.title)}</b><small>Offline copy</small></div><button type="button" class="btn btn-primary btn-sm" data-action="pin-open" data-url="${esc(p.url)}">Open</button><button type="button" class="icon-btn" data-action="pin-remove" data-url="${esc(p.url)}" aria-label="Remove offline copy">🗑</button></div>`).join('') : '<p class="empty">Nothing saved offline yet — tap “Save offline” on any paper.</p>'}
      </section>`;
    }
    function vSaved() {
      const items = state.savedResources || [];
      if (!items.length) return `<section class="panel"><h2>🔖 ${esc(t('librarySaved'))}</h2>
        <p class="empty">${esc(t('savedEmpty'))}</p>
        <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
          <button type="button" class="btn btn-primary btn-sm" data-nav="textbooks">📖 ${esc(t('textbookLibrary'))}</button>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="papers">📄 ${esc(t('navPapers'))}</button>
        </div></section>`;
      return `<section class="panel"><h2>🔖 ${esc(t('librarySaved'))}</h2><p class="sub">${items.length} ${esc(t('savedCountLabel'))}</p></section>
      ${items.slice().reverse().map(it => `<div class="item">
        <span class="q-ico" style="font-size:1.3rem">${it.kind === 'textbook' ? '📖' : '📄'}</span>
        <div class="grow"><span class="title">${esc(it.title)}</span><small>${esc(it.subject || '')}${it.subject ? ' · ' : ''}${esc(it.kind === 'textbook' ? t('textbookLibrary') : t('navPapers'))}</small></div>
        ${it.file ? `<a class="btn btn-primary btn-sm" href="${esc(it.file)}" target="_blank" rel="noopener">Open</a>` : ''}
        ${it.sourceUrl ? `<a class="btn btn-ghost btn-sm" href="${esc(it.sourceUrl)}" target="_blank" rel="noopener">Source ↗</a>` : ''}
        <button type="button" class="icon-btn" data-action="save-resource" data-key="${esc(it.key)}" data-kind="${esc(it.kind)}" data-rid="${esc(it.id)}" data-title="${esc(it.title)}" data-subject="${esc(it.subject || '')}" data-file="${esc(it.file || '')}" data-source="${esc(it.sourceUrl || '')}">${esc(t('removeSaved'))}</button>
      </div>`).join('')}`;
    }

    /* Floating subject panel: respects level/stream; removal archives (never deletes). */
    function refreshSubjectPanel() {
      const panel = $('#subjectPanel'); if (!panel || !state) return;
      const prof = state.profile || {};
      const level = C.normalizeLevel(prof.level);
      const active = state.subjects.filter(s => !s.deselected);
      const archived = state.subjects.filter(s => s.deselected);
      let pool = [];
      if (window.SB_Curriculum) {
        pool = SB_Curriculum.subjectsFor(level === 'A/L' ? 'AL' : 'OL', level === 'A/L' ? (prof.stream || '') : '')
          .filter(c => c.cat !== 'general' && !state.subjects.some(s => s.slug === c.id && !s.deselected));
      }
      panel.innerHTML = `<h2>📚 ${esc(t('fabSubjects'))}</h2>
        <p class="sub" style="margin-bottom:10px">${esc(level ? level + (prof.stream ? ' · ' + prof.stream : '') : t('fabNoLevel'))}</p>
        <b>${esc(t('mySubjects'))}</b>
        ${active.length ? active.map(s => `<div class="item"><span class="pill-dot" style="background:${esc(s.color || '#7c6cff')}"></span><div class="grow"><b>${esc(s.name)}</b></div><button type="button" class="icon-btn" data-action="fab-remove" data-id="${s.id}">${esc(t('fabRemove'))}</button></div>`).join('') : `<p class="empty">${esc(t('fabNone'))}</p>`}
        ${archived.length ? `<b style="display:block;margin-top:10px">${esc(t('archivedSubjects'))}</b>${archived.map(s => `<div class="item"><div class="grow"><b>${esc(s.name)}</b></div><button type="button" class="icon-btn" data-action="fab-restore" data-id="${s.id}">${esc(t('fabRestore'))}</button></div>`).join('')}` : ''}
        <b style="display:block;margin-top:10px">${esc(t('fabAdd'))}</b>
        ${pool.length ? pool.slice(0, 30).map(c => `<div class="item"><span class="pill-dot" style="background:${esc(c.color || '#7c6cff')}"></span><div class="grow"><b>${esc(SB_Curriculum.displayName(c, state.settings.lang))}</b></div><button type="button" class="btn btn-primary btn-sm" data-action="fab-add" data-slug="${esc(c.id)}">＋ ${esc(t('fabAdd'))}</button></div>`).join('') : `<p class="empty">${esc(t('noSubjectsAvailable'))}</p>`}`;
      if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) {} }
    }

    /* Focus timer (Home): Pomodoro-style countdown with subject/topic pickers.
       State survives re-renders (module-level FT); both home layouts render a
       panel and ftSyncDom keeps every instance in sync. Finishing a focus
       session records study time and optionally completes the chosen topic. */
    const FT = { mode: 'focus', running: false, endAt: 0, remainingSec: 25 * 60, totalSec: 25 * 60, focusMin: 25, breakMin: 5, subjectSlug: '', topicKey: '', topicTitle: '', unitTitle: '', doneFocus: 0, markComplete: true, amb: 'off' };
    let ftTimerId = null;
    function ftLeaves(slug) {
      const struct = officialStructFor(slug);
      if (!struct || !C.officialLeafItems) return [];
      return C.officialLeafItems(struct).map(lf => ({
        key: lf.key,
        label: lf.unit.title + ' — ' + (lf.sub ? lf.topic.title + ' › ' + lf.sub.title : lf.topic.title),
        topicTitle: lf.sub ? lf.topic.title + ' › ' + lf.sub.title : lf.topic.title,
        unitTitle: lf.unit.title
      }));
    }
    function ftDefaultSubject() {
      if (FT.subjectSlug && window.SB_Curriculum && SB_Curriculum.byId[FT.subjectSlug]) return FT.subjectSlug;
      const mine = (state.subjects || []).find(s => !s.deselected && s.slug && window.SB_Curriculum && SB_Curriculum.byId[s.slug]);
      if (mine) return mine.slug;
      const lvl = C.effectiveGrade ? C.effectiveGrade(state) : null;
      const pool = window.SB_Curriculum ? SB_Curriculum.ALL.filter(s => !lvl || !lvl.grade || (s.grades || []).includes(lvl.grade)) : [];
      return (pool[0] && pool[0].id) || (window.SB_Curriculum && SB_Curriculum.ALL[0] && SB_Curriculum.ALL[0].id) || '';
    }
    function focusTimerHtml(hero) {
      const slug = ftDefaultSubject();
      FT.subjectSlug = slug;
      const subjects = window.SB_Curriculum ? SB_Curriculum.ALL : [];
      const subjOpts = subjects.map(c => `<option value="${esc(c.id)}" ${c.id === slug ? 'selected' : ''}>${esc(SB_Curriculum.displayName(c, state.settings.lang))} (${c.level === 'OL' ? 'O/L' : 'A/L'})</option>`).join('');
      const leaves = ftLeaves(slug);
      const topicOpts = `<option value="">— No specific topic —</option>` + leaves.map(l => `<option value="${esc(l.key)}" data-title="${esc(l.topicTitle)}" data-unit="${esc(l.unitTitle)}" ${l.key === FT.topicKey ? 'selected' : ''}>${esc(l.label)}</option>`).join('');
      const circ = Math.round(2 * Math.PI * 52);
      const pct = FT.totalSec > 0 ? FT.remainingSec / FT.totalSec : 0;
      return `<section class="panel ft-card" data-widget="focus" aria-label="Focus timer">
        <h3>⏱️ Focus Timer</h3>
        <div class="ft-ring-wrap">
          <svg class="ft-ring" viewBox="0 0 120 120" aria-hidden="true"><circle class="ft-ring-bg" cx="60" cy="60" r="52"/><circle class="ft-ring-fg" cx="60" cy="60" r="52" stroke-dasharray="${circ}" stroke-dashoffset="${Math.round(circ * (1 - pct))}"/></svg>
          <div class="ft-center"><div class="ft-time">${esc(C.formatCountdown(FT.remainingSec))}</div><div class="ft-mode">${FT.mode === 'focus' ? 'Focus' : 'Break'}</div><div class="ft-dots">${'●'.repeat(Math.min(FT.doneFocus, 8))}</div></div>
        </div>
        <p class="micro ft-next" style="margin:4px 0 0">${FT.mode === 'focus' ? `Next: Short break · ${FT.breakMin} min` : `Next: Focus · ${FT.focusMin} min`}</p>
        <div class="ft-row">
          <label style="flex:1;min-width:150px">Subject<select class="ft-subject">${subjOpts}</select></label>
          <label style="flex:2;min-width:180px">Topic<select class="ft-topic">${topicOpts}</select></label>
        </div>
        <div class="ft-row" role="group" aria-label="Duration">
          ${[15, 25, 45, 60].map(m => `<button type="button" class="btn btn-ghost btn-sm ft-preset${FT.focusMin === m ? ' ft-on' : ''}" data-action="ft-preset" data-min="${m}">${m}m</button>`).join('')}
          <input type="number" class="ft-custom" min="1" max="240" placeholder="Custom min" aria-label="Custom minutes" style="width:110px" />
          <button type="button" class="btn btn-ghost btn-sm" data-action="ft-set-custom">Set time</button>
        </div>
        <div class="ft-row">
          <button type="button" class="btn btn-primary ft-toggle" data-action="ft-toggle">${FT.running ? '⏸ Pause' : '▶ Start'}</button>
          <button type="button" class="btn btn-ghost ft-reset" data-action="ft-reset">↺ Reset</button>
          <button type="button" class="btn btn-ghost ft-skip" data-action="ft-skip">⏭ Skip</button>
        </div>
        <div class="ft-row" role="group" aria-label="Focus sounds">
          <button type="button" class="btn btn-ghost btn-sm ft-amb${FT.amb === 'rain' ? ' ft-on' : ''}" data-action="ft-amb" data-sound="rain">🌧️ Rain</button>
          <button type="button" class="btn btn-ghost btn-sm ft-amb${FT.amb === 'cafe' ? ' ft-on' : ''}" data-action="ft-amb" data-sound="cafe">☕ Café</button>
          <button type="button" class="btn btn-ghost btn-sm ft-amb${!FT.amb || FT.amb === 'off' ? ' ft-on' : ''}" data-action="ft-amb" data-sound="off">🔇 Off</button>
        </div>
        <label class="ft-mark-row"><input type="checkbox" class="ft-mark" ${FT.markComplete === false ? '' : 'checked'} /> Mark topic complete when the timer finishes</label>
        ${(() => {
          if (!C.focusStats) return '';
          const fs = C.focusStats(state);
          const maxMin = Math.max(30, ...fs.days.map(d => d.minutes));
          const dayCells = fs.days.map((d, i) => `<div class="ft-day${d.active ? ' on' : ''}" style="animation-delay:${i * 60}ms" title="${esc(d.date)}: ${d.minutes} min"><span class="ft-dot"></span><small>${esc(d.weekday)}</small><b>${d.minutes ? d.minutes + 'm' : '·'}</b></div>`).join('');
          const bars = fs.days.map((d, i) => `<div class="ft-bar-wrap"><div class="ft-bar${d.active ? ' on' : ''}" style="height:${Math.max(6, Math.round(d.minutes / maxMin * 100))}%;animation-delay:${i * 70}ms" title="${esc(d.date)}: ${d.minutes} min"></div></div>`).join('');
          return `<div class="ft-track">
            <h4>📊 Your progress — last 7 days</h4>
            <div class="ft-days">${dayCells}</div>
            <div class="ft-bars">${bars}</div>
            <div class="ft-stats">
              <span class="chip ${fs.streak ? 'warn' : ''}">🔥 ${fs.streak ? fs.streak + ' day streak' : 'No streak yet — study today!'}</span>
              <span class="chip">Longest run: ${fs.longest} day${fs.longest === 1 ? '' : 's'}</span>
              <span class="chip low">Today: ${fs.todayMinutes} min</span>
              <span class="chip">This week: ${fs.weekMinutes} min</span>
            </div>
          </div>`;
        })()}
      </section>`;
    }
    /* ---- Picture-in-Picture mini timer: floats/drags over other tabs/apps.
       DOM clone of the mini pill (real text + ring, no canvas) so it can
       never render blank; degraded gracefully if any step throws. ---- */
    let pipWin = null, pipRoot = null;
    function pipSupported() {
      try { return !!(window.documentPictureInPicture && documentPictureInPicture.requestWindow); } catch (e) { return false; }
    }
    function pipBuild(docEl) {
      const NS = 'http://www.w3.org/2000/svg';
      const el = (tag, css, parent, text) => { const n = docEl.createElement(tag); if (css) n.style.cssText = css; if (text != null) n.textContent = text; if (parent) parent.appendChild(n); return n; };
      const root = el('div', 'display:flex;align-items:center;gap:12px;background:#000000;color:#EAF4FF;border:1.5px solid #2B2B33;border-radius:999px;padding:8px 16px 8px 12px;box-shadow:0 10px 28px rgba(0,0,0,.5);font-family:Inter,system-ui,sans-serif;user-select:none;width:max-content;box-sizing:border-box');
      root.setAttribute('aria-label', 'Floating focus timer — drag by the time to move');
      const svg = docEl.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 44 44');
      svg.style.cssText = 'width:44px;height:44px;flex:none;transform:rotate(-90deg)';
      const mk = (cls, dash) => { const c = docEl.createElementNS(NS, 'circle'); c.setAttribute('cx', '22'); c.setAttribute('cy', '22'); c.setAttribute('r', '19'); c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', '4'); if (cls === 'bg') { c.setAttribute('stroke', 'rgba(255,255,255,.14)'); } else { c.setAttribute('class', 'pip-ring-fg'); c.setAttribute('stroke', '#35c6e8'); c.setAttribute('stroke-linecap', 'round'); c.setAttribute('stroke-dasharray', dash); c.setAttribute('stroke-dashoffset', '0'); } svg.appendChild(c); return c; };
      const CIRC = Math.round(2 * Math.PI * 19);
      mk('bg'); mk('fg', CIRC);
      const logoImg = docEl.createElement('img');
      logoImg.src = new URL('assets/branding/logo/png/arrowstudy-symbol.png', document.baseURI).href;
      logoImg.alt = '';
      logoImg.style.cssText = 'position:absolute;inset:0;margin:auto;width:26px;height:auto;pointer-events:none';
      const ringWrap = el('span', 'position:relative;width:44px;height:44px;flex:none;display:inline-block', root);
      ringWrap.appendChild(svg); ringWrap.appendChild(logoImg);
      const main = el('button', 'display:flex;flex-direction:column;align-items:flex-start;line-height:1.15;background:none;border:0;color:inherit;cursor:pointer;padding:2px;min-width:64px', root);
      el('span', 'font-size:1.15rem;font-weight:800;font-variant-numeric:tabular-nums', main, '25:00').className = 'pip-time';
      el('span', 'font-size:.68rem;font-weight:800;letter-spacing:.07em;color:#35c6e8', main, 'FOCUS').className = 'pip-mode';
      const btn = (label, bg, fg, w, fs) => el('button', 'width:' + w + 'px;height:' + w + 'px;flex:none;border-radius:50%;border:1.5px solid #2B2B33;background:' + bg + ';color:' + fg + ';font-weight:800;cursor:pointer;font-size:' + (fs || '.95rem') + ';line-height:1;display:flex;align-items:center;justify-content:center', root, label);
      const tgl = btn('▶', '#00B8D9', '#fff', 44); tgl.setAttribute('aria-label', 'Pause or resume');
      const ret = btn('↩', '#000000', '#35c6e8', 38); ret.setAttribute('aria-label', 'Return to ArrowStudy'); ret.title = 'Return to ArrowStudy';
      const cls = btn('✕', '#000000', '#EAF4FF', 38, '1rem'); cls.setAttribute('aria-label', 'Close floating timer'); cls.title = 'Close floating timer';
      tgl.addEventListener('click', ev => { ev.stopPropagation(); ftToggle(); if (FT.running) ftSetMiniVisible(true); pipSync(); });
      ret.addEventListener('click', ev => { ev.stopPropagation(); exitPip(); window.focus(); });
      cls.addEventListener('click', ev => { ev.stopPropagation(); exitPip(); });
      main.addEventListener('click', () => { exitPip(); window.focus(); });
      return root;
    }
    function pipSync() {
      if (!pipWin || pipWin.closed || !pipRoot) return;
      try {
        const pct = FT.totalSec > 0 ? Math.max(0, Math.min(1, FT.remainingSec / FT.totalSec)) : 0;
        const CIRC = Math.round(2 * Math.PI * 19);
        const fg = pipRoot.querySelector('.pip-ring-fg');
        if (fg) { fg.setAttribute('stroke-dashoffset', Math.round(CIRC * (1 - pct))); fg.setAttribute('stroke', FT.mode === 'focus' ? '#35c6e8' : '#10B981'); }
        const tm = pipRoot.querySelector('.pip-time'); if (tm) tm.textContent = C.formatCountdown(FT.remainingSec);
        const md = pipRoot.querySelector('.pip-mode');
        if (md) { md.textContent = (FT.mode === 'focus' ? 'FOCUS' : 'BREAK'); md.style.color = FT.mode === 'focus' ? '#35c6e8' : '#10B981'; }
        const tgl = pipRoot.querySelectorAll('button')[1];
        if (tgl) tgl.textContent = FT.running ? '⏸' : '▶';
        pipWin.document.title = `⏱ ${C.formatCountdown(FT.remainingSec)} ${FT.mode === 'focus' ? 'Focus' : 'Break'} — ArrowStudy`;
      } catch (e) { /* PiP doc gone mid-sync is fine */ }
    }
    async function pipOpen() {
      if (!pipSupported()) {
        toast('⛶ Floating window needs Chrome/Edge on desktop or Android Chrome — the browser-tab timer in the title bar still keeps counting everywhere.');
        return false;
      }
      try {
        if (pipWin && !pipWin.closed) { pipWin.focus(); return true; }
        pipWin = await documentPictureInPicture.requestWindow({ width: 330, height: 92 });
        const docEl = pipWin.document;
        docEl.title = '⏱ Focus — ArrowStudy';
        docEl.head.innerHTML = '';
        try {
          const favLink = docEl.createElement('link');
          favLink.rel = 'icon'; favLink.type = 'image/png';
          favLink.href = new URL('assets/branding/logo/favicon/favicon-32x32.png', document.baseURI).href;
          docEl.head.appendChild(favLink);
          const favLink2 = docEl.createElement('link');
          favLink2.rel = 'icon'; favLink2.type = 'image/png';
          favLink2.href = new URL('assets/branding/logo/png/arrowstudy-symbol.png', document.baseURI).href;
          docEl.head.appendChild(favLink2);
        } catch (e) { /* PiP favicon is best-effort */ }
        docEl.documentElement.style.cssText = 'background:transparent';
        docEl.body.style.cssText = "margin:0;background:transparent;display:flex;align-items:center;justify-content:center;height:100vh;overflow:hidden;font-family:Inter,system-ui,sans-serif;padding:2px;box-sizing:border-box";
        docEl.body.innerHTML = '';
        pipRoot = pipBuild(docEl);
        docEl.body.appendChild(pipRoot);
        pipWin.addEventListener('pagehide', () => { pipWin = null; pipRoot = null; ftSyncDom(); }, { once: true });
        pipSync();
        ftSyncDom();
        toast('⛶ Timer popped out — drag it anywhere; it floats over YouTube, other tabs and apps. ⤺ returns here.');
        return true;
      } catch (e) {
        const why = (e && (e.name || e.message)) || 'unknown error';
        console.warn('ArrowStudy PiP open failed:', why);
        pipWin = null; pipRoot = null;
        toast('⛶ Could not open the floating window here (' + why + ') — the tab-title timer still counts everywhere.');
        return false;
      }
    }
    function exitPip() { try { if (pipWin && !pipWin.closed) pipWin.close(); } catch (e) {} pipWin = null; pipRoot = null; ftSyncDom(); }
    /* Automatic PiP (owner request): no button needed — start the timer and
       switch away, the pill pops out by itself; back in ArrowStudy it closes.
       Requires Chrome/Edge (Document PiP is gesture-gated, so an unsupported
       or un-gestured open quietly falls back to the tab-title countdown). */
    let pipAutoTriedAt = 0;
    function pipMaybeAutoOpen() {
      if (!pipSupported() || (pipWin && !pipWin.closed)) return;
      if (!FT.running) return;
      // Chrome gates Document PiP behind transient user activation; without
      // it requestWindow throws NotAllowedError, so skip quietly and let the
      // tab-title countdown carry the timer while away on other tabs/apps.
      try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; } catch (e) {}
      const now = Date.now();
      if (now - pipAutoTriedAt < 8000) return;
      pipAutoTriedAt = now;
      pipOpen().catch(() => {});
    }
    function pipMaybeAutoClose() {
      if (pipWin && !pipWin.closed) exitPip();
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pipMaybeAutoOpen();
      else pipMaybeAutoClose();
    });
    window.addEventListener('blur', pipMaybeAutoOpen);
    window.addEventListener('focus', pipMaybeAutoClose);

    function ftSyncDom() {
      const circ = 2 * Math.PI * 52;
      const pct = FT.totalSec > 0 ? Math.max(0, Math.min(1, FT.remainingSec / FT.totalSec)) : 0;
      const off = Math.round(circ * (1 - pct));
      document.querySelectorAll('.ft-time').forEach(el => { el.textContent = C.formatCountdown(FT.remainingSec); });
      document.querySelectorAll('.ft-mode').forEach(el => { el.textContent = FT.mode === 'focus' ? 'Focus' : 'Break'; });
      document.querySelectorAll('.ft-next').forEach(el => { el.textContent = FT.mode === 'focus' ? `Next: Short break · ${FT.breakMin} min` : `Next: Focus · ${FT.focusMin} min`; });
      document.querySelectorAll('.ft-dots').forEach(el => { el.textContent = '●'.repeat(Math.min(FT.doneFocus, 8)); });
      document.querySelectorAll('.ft-ring-fg').forEach(el => { el.setAttribute('stroke-dashoffset', off); });
      document.querySelectorAll('.ft-toggle').forEach(el => { el.textContent = FT.running ? '⏸ Pause' : '▶ Start'; });
      document.querySelectorAll('.ft-preset').forEach(el => { el.classList.toggle('ft-on', +el.dataset.min === FT.focusMin); });
      document.querySelectorAll('.ft-card').forEach(el => { el.classList.toggle('running', FT.running); });
      /* Mini floating timer (always on top of every tab/view): same sync. */
      const mini = document.querySelector('#miniFocus');
      if (mini) {
        const mCirc = 2 * Math.PI * 19;
        const mf = mini.querySelector('.mini-ring-fg');
        if (mf) mf.setAttribute('stroke-dashoffset', Math.round(mCirc * (1 - pct)));
        const mt = mini.querySelector('.mini-time'); if (mt) mt.textContent = C.formatCountdown(FT.remainingSec);
        const mm = mini.querySelector('.mini-mode'); if (mm) mm.textContent = FT.mode === 'focus' ? 'Focus' : 'Break';
        const mb = mini.querySelector('[data-action="mini-focus-toggle"]'); if (mb) mb.textContent = FT.running ? '⏸' : '▶';
        mini.classList.toggle('running', FT.running);
        mini.classList.toggle('break', FT.mode !== 'focus');
      }
      /* Everywhere fallback: countdown in the browser tab title + live favicon
         (visible on the Chrome tab bar / taskbar even minimized or on iPhone). */
      try {
        const label = FT.mode === 'focus' ? 'Focus' : 'Break';
        document.title = FT.running || FT.remainingSec < FT.totalSec
          ? `(${C.formatCountdown(FT.remainingSec)}) ${label} — ArrowStudy`
          : 'ArrowStudy — Your direction. Your progress.';
        const fav = document.querySelector('link[rel~="icon"]');
        if (fav && fav.id !== 'ftFavicon') {
          fav.id = 'ftFavicon';
          fav.dataset.origHref = fav.getAttribute('href') || '';
        }
        if (fav) {
          if (!fav.dataset.dyn) {
            const c = document.createElement('canvas'); c.width = 64; c.height = 64;
            fav.dataset.dyn = '1'; fav._ftCanvas = c;
          }
          const fc = fav._ftCanvas, fx = fc.getContext('2d');
          fx.clearRect(0, 0, 64, 64);
          fx.fillStyle = '#05050c'; fx.fillRect(0, 0, 64, 64);
          fx.strokeStyle = 'rgba(255,255,255,.22)'; fx.lineWidth = 6;
          fx.beginPath(); fx.arc(32, 32, 23, 0, Math.PI * 2); fx.stroke();
          fx.strokeStyle = FT.mode === 'focus' ? '#35c6e8' : '#10B981'; fx.lineCap = 'round';
          fx.beginPath(); fx.arc(32, 32, 23, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); fx.stroke();
          /* Real ArrowStudy symbol inside the ring (once loaded); the
             play/pause glyph stays until the logo image arrives. */
          if (!fav._ftLogo) {
            const im = new Image();
            im.onload = () => { fav._ftLogo = im; };
            im.src = 'assets/branding/logo/png/arrowstudy-symbol.png';
          }
          if (fav._ftLogo) {
            try { fx.drawImage(fav._ftLogo, 14, 26, 36, 12); } catch (e) {}
          } else {
            fx.fillStyle = '#fff'; fx.font = '800 15px Inter, system-ui, sans-serif'; fx.textAlign = 'center'; fx.textBaseline = 'middle';
            fx.fillText(FT.running ? '⏸' : '▶', 32, 33);
          }
          fav.setAttribute('href', fc.toDataURL('image/png'));
        }
      } catch (e) { /* title/favicon are best-effort */ }
      if (pipWin && !pipWin.closed) pipSync();
    }
    function ftSetMiniVisible(show) {
      const mini = document.querySelector('#miniFocus');
      if (!mini) return;
      try { localStorage.setItem('sb_mini_focus', show ? '1' : '0'); } catch (e) {}
      mini.classList.toggle('hidden', !show);
      if (show) ftSyncDom();
    }
    function ftBeep() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC();
        [0, 0.22].forEach(t => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = 880;
          g.gain.setValueAtTime(0.12, ctx.currentTime + t);
          g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.18);
          o.connect(g).connect(ctx.destination);
          o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
        });
      } catch (e) { /* sound is optional */ }
    }
    function ftFinish(skipped) {
      const wasFocus = FT.mode === 'focus';
      const elapsedSec = Math.max(0, FT.totalSec - FT.remainingSec);
      FT.running = false; FT.endAt = 0;
      ftBeep();
      if (wasFocus) {
        const mins = skipped ? Math.max(1, Math.round(elapsedSec / 60)) : FT.focusMin;
        const personal = (state.subjects || []).find(s => s.slug === FT.subjectSlug);
        const rec = C.recordFocusSession(state, {
          subjectKey: FT.subjectSlug, personalSubjectId: personal ? personal.id : FT.subjectSlug,
          topicKey: FT.topicKey, topicTitle: FT.topicTitle, unitTitle: FT.unitTitle,
          minutes: mins, markTopicComplete: FT.markComplete && !!FT.topicKey
        });
        FT.doneFocus++;
        save();
        toast(`⏱️ Focus complete — ${mins} min logged${rec.topicMarked ? ' · topic marked complete ✓' : ''} (+${rec.xpAwarded ? 10 : 0} XP). Take a break!`);
        FT.mode = 'break'; FT.totalSec = FT.breakMin * 60; FT.remainingSec = FT.totalSec;
      } else {
        toast('☕ Break over — ready to focus?');
        FT.mode = 'focus'; FT.totalSec = FT.focusMin * 60; FT.remainingSec = FT.totalSec;
      }
      ftSyncDom();
      renderView();
      requestAnimationFrame(() => {
        document.querySelectorAll('.ft-card').forEach(c => { c.classList.add('ft-done'); setTimeout(() => c.classList.remove('ft-done'), 700); });
      });
    }
    function ftTick() {
      if (!FT.running || !FT.endAt) return;
      FT.remainingSec = Math.max(0, Math.round((FT.endAt - Date.now()) / 1000));
      if (FT.remainingSec <= 0) { FT.remainingSec = 0; ftFinish(false); return; }
      ftSyncDom();
    }
    function ftEnsureTimer() { if (!ftTimerId) ftTimerId = setInterval(ftTick, 250); }
    function ftToggle() {
      if (FT.running) {
        FT.remainingSec = Math.max(0, Math.round((FT.endAt - Date.now()) / 1000));
        FT.running = false; FT.endAt = 0;
      } else {
        if (FT.remainingSec <= 0) FT.remainingSec = FT.totalSec;
        FT.endAt = Date.now() + FT.remainingSec * 1000;
        FT.running = true;
        ftEnsureTimer();
      }
      ftSyncDom();
    }
    function ftReset() {
      FT.running = false; FT.endAt = 0; FT.remainingSec = FT.totalSec;
      ftSyncDom();
    }
    function ftSkip() {
      if (FT.remainingSec < FT.totalSec || FT.running) ftFinish(true);
      else { FT.mode = FT.mode === 'focus' ? 'break' : 'focus'; FT.totalSec = (FT.mode === 'focus' ? FT.focusMin : FT.breakMin) * 60; FT.remainingSec = FT.totalSec; ftSyncDom(); }
    }
    function ftSetDuration(min) {
      const m = Math.max(1, Math.min(240, Math.floor(+min || 0)));
      if (!m) return;
      FT.focusMin = m;
      if (FT.mode === 'focus' && !FT.running) { FT.totalSec = m * 60; FT.remainingSec = FT.totalSec; }
      ftSyncDom();
      toast(`⏱️ Focus time set to ${m} min`);
    }

    /* ---------- Pro Command Centre (Phase 1): customisable Home widgets.
       Pro users reorder/hide widgets; Free sees the default order. Layout is
       stored in state.dashboardLayout and applied to the widget sections
       below via data-widget + a column flex order on desktop/mobile. */
    const DASH_WIDGET_LABELS = { focus: '⏱️ Focus Timer', examGoal: '🎯 Exam & Goal', logWork: '📝 Log your work', today: '🗓️ Today', overview: '📊 Overview + Subjects' };
    function commandCentreHtml() {
      const pro = C.isPro(state);
      const order = C.dashboardWidgets(state);
      const hidden = (state.dashboardLayout && state.dashboardLayout.hidden) || {};
      const rows = (C.DASH_WIDGETS || []).map(id => {
        const isHidden = !!hidden[id];
        return `<div class="cc-row ${isHidden ? 'is-hidden' : ''}">
          <span class="cc-label">${esc(DASH_WIDGET_LABELS[id] || id)}</span>
          <span class="cc-btns">
            <button type="button" class="icon-btn" data-action="cc-move" data-id="${id}" data-dir="-1" title="Move up" ${pro ? '' : 'disabled'}>↑</button>
            <button type="button" class="icon-btn" data-action="cc-move" data-id="${id}" data-dir="1" title="Move down" ${pro ? '' : 'disabled'}>↓</button>
            <button type="button" class="icon-btn" data-action="cc-hide" data-id="${id}" title="${isHidden ? 'Show' : 'Hide'}" ${pro ? '' : 'disabled'}>${isHidden ? '👁' : '🙈'}</button>
          </span></div>`;
      }).join('');
      return `<section class="panel cc-card" aria-label="Pro Command Centre">
        <div class="lw-head"><h3>🧭 Command Centre ${pro ? '<span class="chip low">PRO</span>' : ''}</h3>
        <span class="micro">${pro ? 'Drag your day your way — ↑↓ reorder, 🙈 hide.' : 'Pro customises this layout.'}</span></div>
        ${pro ? `<div class="cc-rows">${rows}</div>` : `<button type="button" class="btn btn-primary btn-sm" data-action="go-pro">👑 Unlock Command Centre — from Rs 299</button>`}
      </section>`;
    }
    function dashWidgetOrderCss() {
      const order = C.dashboardWidgets(state);
      return order.map((id, i) => `[data-widget="${id}"]{order:${i}}`).join('\n');
    }

    /* Exam countdown + daily goal + streak freeze (Home cards). */
    /* Log your work: manual study entry (class / self study / homework /
       revision). Minimal cool card — type pills, quick minutes, day chips.
       Feeds the same progress (streak, tracker, goal, analytics, XP). */
    function logWorkHtml() {
      const kinds = [['self', '📚 Self study'], ['class', '🏫 Class'], ['homework', '✏️ Homework'], ['revision', '🔁 Revision']];
      return `<section class="panel logwork-card" data-widget="logWork" aria-label="Log your work">
        <div class="lw-head">
          <h3>📝 Log your work</h3>
          <span class="chip low lw-xp">+10 XP 🔥</span>
        </div>
        <p class="micro" style="margin-top:0">Finished a class or studied on your own? Add it — it counts toward your progress, streak &amp; daily goal.</p>
        <form id="logWorkForm" class="lw-form">
          <div class="lw-kinds" role="radiogroup" aria-label="Type of study">
            ${kinds.map(([v, l], i) => `<label class="lw-chip"><input type="radio" name="kind" value="${v}" ${i === 0 ? 'checked' : ''} /><span>${l}</span></label>`).join('')}
          </div>
          <div class="lw-grid">
            <label>Subject<select name="subjectId">${subjectOptions('')}</select></label>
            <label style="flex:2;min-width:180px">Topic / what you did<input type="text" name="topic" placeholder="e.g. Quadratic equations" /></label>
          </div>
          <div class="lw-grid">
            <label>Minutes<input type="number" name="minutes" min="1" max="600" value="45" required /></label>
            <label>Day<select name="date">
              <option value="${todayISO()}" selected>Today</option>
              <option value="${C.addLocalDays ? C.addLocalDays(todayISO(), -1) : todayISO()}">Yesterday</option>
              <option value="__custom">Pick a day…</option>
            </select></label>
            <label class="lw-customday hidden">Custom day<input type="date" name="customDate" /></label>
          </div>
          <button class="btn btn-primary lw-submit" type="submit">+ Log to my progress</button>
        </form>
      </section>`;
    }
    function examGoalHtml() {
      const cd = C.examCountdown(state);
      const goal = C.dailyGoalStatus(state);
      const fr = C.streakFreezeStatus(state);
      const plan = cd.set ? C.buildExamPlan(state, officialSubjectsMap()) : null;
      return `<section class="panel ft-goal" data-widget="examGoal">
        <h3>🎯 Exam &amp; today’s goal</h3>
        ${cd.set
          ? `<p class="sub">🎓 Exam in <b>${cd.daysLeft} days</b> (${esc(cd.examDate)})${plan && plan.ok ? ` · <b>${plan.totalPending}</b> topics left to revise` : ''}</p>
             <div class="ft-row"><button type="button" class="btn btn-primary btn-sm" data-action="exam-plan-apply">📅 Build my study plan</button></div>`
          : `<p class="sub">Set your exam date in <button type="button" class="btn btn-ghost btn-sm" data-nav="settings">Settings</button> to get a countdown and an auto study plan.</p>`}
        <div class="progress" style="margin:10px 0 6px"><span style="width:${goal.pct}%"></span></div>
        <p class="micro">Today: <b>${goal.todayMinutes}/${goal.goalMinutes} min</b>${goal.met ? ' ✓ goal met!' : ''} · 🔥 ${fr.streak} day streak</p>
        ${fr.atRisk && fr.available ? `<button type="button" class="btn btn-ghost btn-sm" data-action="ft-freeze">🧊 Use streak freeze (1/month)</button>` : ''}
        ${!fr.available ? `<p class="micro">🧊 Streak freeze already used this month</p>` : ''}
      </section>`;
    }
    /* Focus ambience (generated noise, no audio files). */
    let ambCtx = null, ambNodes = null;
    function ftAmbience(kind) {
      if (ambNodes) { try { ambNodes.src.stop(); } catch (e) {} try { ambNodes.src.disconnect(); ambNodes.f.disconnect(); ambNodes.g.disconnect(); } catch (e) {} ambNodes = null; }
      FT.amb = kind;
      document.querySelectorAll('.ft-amb').forEach(b => b.classList.toggle('ft-on', b.dataset.sound === kind));
      if (kind === 'off') return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { toast('Sound not available in this browser'); return; }
        ambCtx = ambCtx || new AC();
        if (ambCtx.state === 'suspended') ambCtx.resume();
        const len = 2 * ambCtx.sampleRate;
        const buf = ambCtx.createBuffer(1, len, ambCtx.sampleRate);
        const d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (kind === 'cafe') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } else d[i] = w;
        }
        const src = ambCtx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = ambCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = kind === 'rain' ? 900 : 420;
        const g = ambCtx.createGain(); g.gain.value = 0.055;
        src.connect(f); f.connect(g); g.connect(ambCtx.destination);
        src.start();
        ambNodes = { src, f, g };
        toast(kind === 'rain' ? '🌧️ Rain sounds on' : '☕ Café sounds on');
      } catch (e) { toast('Sound unavailable in this browser'); }
    }
    /* Mock exam (Daily Revision): timed MCQ set from the validated bank. */
    let MOCK = null, mockTimerId = null;
    function mockSubjects() {
      const bank = window.SB_QuestionBank || [];
      return [...new Set(bank.map(q => q.subject))];
    }
    function mockHtml() {
      if (!MOCK) {
        const subs = mockSubjects();
        if (!subs.length) return '';
        return `<section class="panel"><h2>📝 Mock exam</h2>
          <p class="sub">Timed practice: 10 questions · 90 seconds each · +2 XP per correct answer. Subjects without a question bank use Topic self-check in Revision instead.</p>
          <div class="ft-row" style="justify-content:flex-start">
            <label style="flex:1;min-width:180px">Subject<select class="mock-subject">${subs.map(s => `<option>${esc(s)}</option>`).join('')}</select></label>
            <button type="button" class="btn btn-primary" data-action="mock-start">Start mock exam</button>
          </div></section>`;
      }
      if (MOCK.done) {
        const rows = MOCK.qs.map((q, i) => {
          const ok = MOCK.answers[i] === q.answer;
          return `<div class="dl-row"><div class="grow"><b>${ok ? '✓' : '✗'} ${esc(q.text.slice(0, 70))}</b><small>Correct: ${esc(q.options[q.answer])}</small></div><span class="chip ${ok ? 'low' : 'warn'}">${ok ? '+2 XP' : '0 XP'}</span></div>`;
        }).join('');
        return `<section class="panel"><h2>📝 Mock exam result — ${esc(MOCK.subject)}</h2>
          <p class="sub">Score <b>${MOCK.score}/${MOCK.qs.length}</b> (${Math.round(MOCK.score / MOCK.qs.length * 100)}%)${MOCK.xpAwarded ? ` · +${MOCK.score * 2} XP` : ''}</p>
          ${rows}
          <button type="button" class="btn btn-primary btn-sm" data-action="mock-start" data-subject="${esc(MOCK.subject)}" style="margin-top:10px">↺ New mock</button></section>`;
      }
      const q = MOCK.qs[MOCK.idx];
      if (!q) return '';
      return `<section class="panel"><h2>📝 Mock exam — ${esc(MOCK.subject)} <span class="chip mock-time">${esc(C.formatCountdown(Math.max(0, Math.round((MOCK.endsAt - Date.now()) / 1000))))}</span></h2>
        <p class="micro">Question ${MOCK.idx + 1}/${MOCK.qs.length}</p>
        <p class="daily-qtext">${esc(q.text)}</p>
        <div class="daily-opts">${q.options.map((op, i) => `<button type="button" class="opt-btn" data-action="mock-answer" data-idx="${i}">${'ABCD'[i]}. ${esc(op)}</button>`).join('')}</div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="mock-finish" style="margin-top:10px">Finish exam</button></section>`;
    }
    function mockStart(subjectName) {
      const bank = (window.SB_QuestionBank || []).filter(q => q.subject === subjectName);
      if (!bank.length) { toast('No validated questions for this subject yet'); return; }
      const qs = [...bank].sort(() => Math.random() - 0.5).slice(0, 10);
      MOCK = { subject: subjectName, qs, idx: 0, answers: {}, done: false, score: 0, xpAwarded: false, endsAt: Date.now() + qs.length * 90000 };
      if (mockTimerId) clearInterval(mockTimerId);
      mockTimerId = setInterval(() => {
        if (!MOCK || MOCK.done) return;
        const left = Math.round((MOCK.endsAt - Date.now()) / 1000);
        const el = document.querySelector('.mock-time');
        if (el) el.textContent = C.formatCountdown(Math.max(0, left));
        if (left <= 0) mockFinish();
      }, 500);
      renderView();
    }
    function mockFinish() {
      if (!MOCK || MOCK.done) return;
      if (mockTimerId) { clearInterval(mockTimerId); mockTimerId = null; }
      MOCK.done = true;
      MOCK.score = MOCK.qs.filter((q, i) => MOCK.answers[i] === q.answer).length;
      const xp = C.awardXp(state, MOCK.score * 2, 'mock-exam', 'mock:' + Date.now(), MOCK.subject);
      MOCK.xpAwarded = xp.awarded;
      save(); renderView();
      toast(`📝 Mock complete: ${MOCK.score}/${MOCK.qs.length} correct${xp.awarded ? ` (+${MOCK.score * 2} XP)` : ''}`);
    }
    /* Topic self-check (Revision): for subjects without a question bank —
       honest self-rating that schedules flashcards. No invented questions. */
    let SC = { slug: '' };
    function selfCheckHtml() {
      const slug = (SC.slug && window.SB_Curriculum && SB_Curriculum.byId[SC.slug]) ? SC.slug : ftDefaultSubject();
      SC.slug = slug;
      const struct = officialStructFor(slug);
      const leaves = struct && C.officialLeafItems ? C.officialLeafItems(struct).filter(lf => C.officialItemStatus(state, slug, lf.key) !== 'completed').slice(0, 12) : [];
      const rows = leaves.map(lf => {
        const title = lf.sub ? lf.topic.title + ' › ' + lf.sub.title : lf.topic.title;
        return `<div class="dl-row"><div class="grow"><b>${esc(title)}</b><small>${esc(lf.unit.title)}</small></div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="sc-notyet" data-slug="${esc(slug)}" data-key="${esc(lf.key)}" data-title="${esc(title)}" data-unit="${esc(lf.unit.title)}">Not yet</button>
          <button type="button" class="btn btn-primary btn-sm" data-action="sc-known" data-slug="${esc(slug)}" data-key="${esc(lf.key)}" data-title="${esc(title)}" data-unit="${esc(lf.unit.title)}">Known ✓</button></div>`;
      }).join('');
      return `<section class="panel"><h2>🎯 Topic self-check</h2>
        <p class="sub">For subjects without a question bank: rate your unfinished topics honestly. “Not yet” creates a flashcard for revision; “Known” marks the topic completed.</p>
        <div class="ft-row" style="justify-content:flex-start"><label style="flex:1;min-width:180px">Subject<select class="sc-subject">${(window.SB_Curriculum ? SB_Curriculum.ALL : []).map(c => `<option value="${esc(c.id)}" ${c.id === slug ? 'selected' : ''}>${esc(SB_Curriculum.displayName(c, state.settings.lang))}</option>`).join('')}</select></label></div>
        ${rows || '<p class="empty">All topics in this subject are completed — great work! 🎉</p>'}
      </section>`;
    }
    /* Shareable weekly progress card (canvas PNG). */
    function shareWeekCard() {
      const fs = C.focusStats(state);
      const lvl = C.levelForXp(state.xp.total);
      const topicsDone = C.countCompletedTopics(state);
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1080;
      const g = cv.getContext('2d');
      g.fillStyle = '#000000'; g.fillRect(0, 0, 1080, 1080);
      g.strokeStyle = '#2b2b33'; g.lineWidth = 6; g.strokeRect(48, 48, 984, 984);
      g.fillStyle = '#ffffff'; g.textAlign = 'center';
      g.font = '700 84px Inter, sans-serif'; g.fillText('ArrowStudy', 540, 210);
      g.font = '700 64px Inter, sans-serif'; g.fillText('My study week', 540, 320);
      g.font = '400 54px Inter, sans-serif'; g.fillStyle = '#cccccc';
      g.fillText(`🔥 ${fs.streak} day streak`, 540, 500);
      g.fillText(`⏱️ ${fs.weekMinutes} minutes this week`, 540, 610);
      g.fillText(`📚 ${topicsDone} topics completed`, 540, 720);
      g.fillText(`⭐ ${state.xp.total} XP · Level ${lvl}`, 540, 830);
      g.font = '400 40px Inter, sans-serif'; g.fillStyle = '#888888';
      g.fillText(new Date().toLocaleDateString(), 540, 950);
      const done = (blob) => {
        if (!blob) { toast('Could not create share image'); return; }
        const file = new File([blob], 'arrowstudy-week.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'My ArrowStudy week' }).catch(() => {});
        } else {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'arrowstudy-week.png'; a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 3000);
          toast('⬇ Progress card downloaded');
        }
      };
      if (cv.toBlob) cv.toBlob(done, 'image/png'); else done(null);
    }
    /* Offline saving (Cache Storage) for papers/books. */
    const PIN_CACHE = 'arrowstudy-offline-books';
    async function pinBook(url, title) {
      try {
        const cache = await caches.open(PIN_CACHE);
        const res = await fetch(url);
        if (!res.ok) throw new Error('http ' + res.status);
        await cache.put(url, res.clone());
        state.settings.pinnedBooks = [...((state.settings.pinnedBooks || []).filter(p => p.url !== url)), { url, title }];
        save(); renderView();
        toast('⬇ Saved offline: ' + title);
      } catch (e) { toast('Could not save offline (host may block downloads)'); }
    }
    async function openPinned(url) {
      try {
        const cache = await caches.open(PIN_CACHE);
        const hit = await cache.match(url);
        if (!hit) { toast('Not saved offline yet'); return; }
        const blob = await hit.blob();
        window.open(URL.createObjectURL(blob), '_blank');
      } catch (e) { toast('Could not open saved copy'); }
    }
    async function unpinBook(url) {
      try { const cache = await caches.open(PIN_CACHE); await cache.delete(url); } catch (e) {}
      state.settings.pinnedBooks = (state.settings.pinnedBooks || []).filter(p => p.url !== url);
      save(); renderView();
      toast('Removed offline copy');
    }
    /* Printable revision sheet (subject topics checklist). */
    function printRevisionSheet(slug) {
      const struct = officialStructFor(slug);
      const cat = window.SB_Curriculum && SB_Curriculum.byId[slug];
      if (!struct || !cat) { toast('No topics to print for this subject yet'); return; }
      let ps = document.getElementById('printSheet');
      if (!ps) { ps = document.createElement('div'); ps.id = 'printSheet'; document.body.appendChild(ps); }
      const srcLine = struct.source || 'ArrowStudy syllabus topics';
      ps.innerHTML = `<h1>${esc(cat.name)} — Revision Sheet</h1><p>${esc(srcLine)} · tick each topic as you revise it.</p>` +
        (struct.units || []).map(u => `<h2>${esc(u.title)}</h2><ul>${(u.topics || []).map(tp => `<li>☐ ${esc(tp.title)}${(tp.subtopics || []).map(s2 => `<br><span style="margin-left:18px">☐ ${esc(s2.title)}</span>`).join('')}</li>`).join('')}</ul>`).join('');
      window.print();
    }
    function paperTopicOf(r) {
      const slug = r.subjectSlug;
      const struct = slug && window.SB_OfficialSyllabus && SB_OfficialSyllabus.subjects ? SB_OfficialSyllabus.subjects[slug] : null;
      if (!struct || !C.officialLeafItems) return null;
      const hay = ((r.title || '') + ' ' + (r.subject || '')).toLowerCase();
      let best = null, bestHits = 1;
      C.officialLeafItems(struct).forEach(lf => {
        const words = (lf.topic.title || '').toLowerCase().match(/[a-z]{4,}/g) || [];
        const hits = words.filter(w => hay.includes(w)).length;
        if (hits > bestHits) { bestHits = hits; best = lf.topic.title; }
      });
      return best;
    }

    function vDashboard() {
    const a = C.computeAnalytics(state), today = todayISO();
    const stats = C.computeTopicStats(state);
    const hour = new Date().getHours();
    const greetKey = hour < 12 ? 'goodMorning' : hour < 17 ? 'goodAfternoon' : 'goodEvening';
    const todays = state.tasks.filter(x => !x.done && x.due && x.due <= today).sort((x, y) => x.due.localeCompare(y.due));
    const upcomingDeadlines = state.tasks.filter(x => !x.done && x.due).sort((x, y) => String(x.due + (x.dueTime || '')).localeCompare(String(y.due + (y.dueTime || '')))).slice(0, 4);
    const exams = [...state.exams].filter(e => e.date >= today).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 3);
    const syl = C.syllabusProgress(state);
    // weekly change figures from real records (sessions have dates; topics track lastStudied)
    const weekAgo = C.isoDay(new Date(Date.now() - 7 * 864e5));
    const minsThisWeek = state.sessions.filter(s => s.date >= weekAgo).reduce((sum, s) => sum + (+s.minutes || 0), 0);
    let topicsThisWeek = 0;
    state.syllabus.forEach(u => (u.topics || []).forEach(t => { if (C.topicStatus(t) === 'completed' && t.lastStudied && t.lastStudied >= weekAgo) topicsThisWeek++; }));
    const pctThisWeek = stats.total ? Math.round(topicsThisWeek / stats.total * 100) : 0;
    // Study overview series (this week / last week)
    const seriesEnd = ovPeriod === 'last' ? new Date(Date.now() - 7 * 864e5) : new Date();
    const series = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(seriesEnd); d.setDate(d.getDate() - i);
      const iso = C.isoDay(d);
      series.push({ label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()], date: iso, minutes: state.sessions.filter(s => s.date === iso).reduce((sum, s) => sum + (+s.minutes || 0), 0) });
    }
    const seriesMax = Math.max(...series.map(s => s.minutes), 1);
    const pts = series.map((s, i) => [30 + i * (500 / 6), 168 - (s.minutes / seriesMax) * 132]);
    const linePts = pts.map(p => p[0] + ',' + Math.round(p[1])).join(' ');
    const areaPts = `30,168 ${linePts} 530,168`;
    const lastPt = pts[pts.length - 1];
    // Today's focus: first in-progress topic, else first not-started topic, else first topic
    let focusPick = null;
    for (const u of state.syllabus) {
      const tp = (u.topics || []).find(t => C.topicStatus(t) === 'learning') || (u.topics || []).find(t => C.topicStatus(t) === 'not-started') || (u.topics || [])[0];
      if (tp) { focusPick = { unit: u, topic: tp, subject: state.subjects.find(s => s.id === u.subjectId) }; break; }
    }
    const focusPct = focusPick ? C.syllabusProgress(state, focusPick.unit.subjectId).pct : 0;
    const focusSlug = focusPick && focusPick.subject ? (focusPick.subject.slug || (window.SB_Curriculum ? ((SB_Curriculum.ALL.find(s => s.name === focusPick.subject.name) || {}).id || '') : '')) : '';
    const ringSvg = (pct, size, strokeW, color) => {
      const r = (size - strokeW) / 2 - 2, circ = 2 * Math.PI * r;
      return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--card2)" stroke-width="${strokeW}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" stroke-dasharray="${Math.round(circ)}" stroke-dashoffset="${Math.round(circ * (1 - pct / 100))}"/></svg>`;
    };
    const deadlineRow = tk => {
      const st = C.taskDeadlineStatus(tk, today);
      const dl = C.normalizeDeadline(tk.due, tk.dueTime);
      const dotColor = st === 'overdue' ? 'var(--bad)' : st === 'due-today' ? 'var(--warn)' : 'var(--brand2)';
      const when = dl.date === today ? t('todayTasks') : dl.date;
      return `<div class="dl-row"><span class="tl-dot" style="background:${dotColor}"></span><div class="grow"><b>${esc(tk.title)}</b><small>${esc(subj(tk.subjectId))} · ${esc(when)}${dl.time ? ' · ' + esc(dl.time) : ''}</small></div>${st === 'overdue' ? `<span class="chip high">${esc(t('overdue'))}</span>` : st === 'due-today' ? `<span class="chip warn">${esc(t('todayTasks'))}</span>` : ''}</div>`;
    };
    const dailyQuote = loadQuoteState();
    C.ensureLearningState(state);
    const dailyPeek = C.peekDailyChallenge(state);
    const answeredCount = dailyPeek ? dailyPeek.slots.filter(s => s.answer).length : 0;
    const xpLvl = C.levelForXp(state.xp.total);
    const xpCur = state.xp.total - C.xpForLevel(xpLvl);
    const xpSpan = Math.max(1, C.xpForLevel(xpLvl + 1) - C.xpForLevel(xpLvl));
    const petStageNow = C.petStageForLevel(xpLvl);
    const petStageLabel = petStageNow === 'adult' ? 'Fully Grown' : petStageNow === 'growing' ? 'Growing' : 'Baby';
    const nextSkillDef = C.SKILL_DEFS.find(s => s.unlockLevel > xpLvl);
    const earnedAch = C.ACHIEVEMENT_DEFS.filter(a => state.achievements[a.id]);
    const dailySubjectsToday = dailyPeek ? dailyPeek.slots.map(s => s.subject) : C.dailyEligibleSubjects(state, window.SB_QuestionBank || []).slice(0, 3);
    const dailyRowsHtml = dailySubjectsToday.map(subjName => {
      const slot = dailyPeek ? dailyPeek.slots.find(s => s.subject === subjName) : null;
      let status = 'Not started', cls = '';
      if (slot && slot.status === 'locked') { status = '🔒 Complete a topic to unlock'; cls = 'warn'; }
      else if (slot && slot.status === 'exhausted') { status = 'All questions used ✓'; cls = 'warn'; }
      else if (slot && slot.status === 'no-questions') { status = 'No validated questions yet'; cls = 'warn'; }
      else if (slot && slot.status === 'no-grade-questions') { status = 'No validated Grade ' + (slot.grade || '') + ' questions yet'; cls = 'warn'; }
      else if (slot && slot.answer) { status = slot.answer.correct ? '✓ Done (+' + slot.answer.xp + ' XP)' : '✗ Answered — review scheduled'; cls = slot.answer.correct ? 'low' : 'high'; }
      else if (slot) status = 'Ready';
      return `<div class="dl-row"><span class="tl-dot" style="background:${slot && slot.answer ? (slot.answer.correct ? 'var(--good)' : 'var(--bad)') : 'var(--brand2)'}"></span><div class="grow"><b>${esc(subjName)}</b><small>${esc(slot ? slot.topicTitle || '' : '')}</small></div><span class="chip ${cls}">${esc(status)}</span></div>`;
    }).join('');
    /* Overall figures come from the SYNCED aggregate (Hub headline per linked
       subject, personal topics for unlinked) so official ticks count here too
       even when personal topics also exist. */
    const syncedOverall = syncedOverallProgress();
    let learnComp = syncedOverall.completed;
    let learnInp = syncedOverall.inProgress;
    let learnRem = syncedOverall.remaining;
    let learnPct = syncedOverall.pct;
    let learnTotal = syncedOverall.total;
    let learnSource = 'topics';
    const catForPersonal = s => catalogueForPersonal(s);
    const structForCat = catId => officialStructFor(catId);
    const learnSubjRows = state.subjects.filter(s => !s.deselected).slice(0, 6).map(s => {
      const cat = catForPersonal(s);
      const prog = C.subjectProgressSummary(state, cat ? cat.id : '', cat ? structForCat(cat.id) : null, s.id);
      const h = prog.headline;
      const detail = prog.hasOfficial
        ? `${prog.official.completed}/${prog.official.total} official items completed${prog.showPersonalFraction ? ` · ${prog.personal.completed}/${prog.personal.total} personal` : ''}`
        : prog.showPersonalFraction ? `${prog.personal.completed}/${prog.personal.total} topics` : 'No topics yet';
      return `<div class="dl-row"><span class="pill-dot" style="background:${esc(s.color)}"></span><div class="grow"><b>${esc(s.name)}</b><small>${esc(detail)}</small></div><span class="chip low">${h.pct}%</span></div>`;
    }).join('');
    /* (The old personal-only figures with an official fallback only when no
       personal topics existed are replaced by syncedOverallProgress above.) */
    const learningHtml = `<section class="panel panel-learning">
      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
        <h2 style="margin:0">📈 My Learning Progress</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="chip">${esc((state.profile && state.profile.level) || 'Level not set')}</span><span class="chip low">✓ ${learnComp} completed</span><span class="chip warn">◐ ${learnInp} in progress</span><span class="chip">${learnRem} remaining</span></div>
      </div>
      <div class="progress" style="margin:12px 0 6px"><span style="width:${learnPct}%"></span></div>
      <p class="micro" style="margin-top:0">Overall syllabus completion: <b>${learnPct}%</b> (${learnComp}/${learnTotal} ${learnSource})</p>
      ${learnSubjRows}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="btn btn-primary btn-sm" data-nav="syllabus">Continue My Syllabus →</button>
        <button type="button" class="btn btn-ghost btn-sm" data-nav="syllabusLibrary">🏛️ Syllabus Library</button>
        <button type="button" class="btn btn-ghost btn-sm" data-nav="textbooks">📖 Textbook Library</button>
        <button type="button" class="btn btn-ghost btn-sm" data-nav="daily">⚡ Daily Revision</button>
      </div>
    </section>`;
    /* Next up (simplification): ONE primary action, from existing state only.
       Priority: due/overdue task > flashcards due > current topic > daily challenge > syllabus. */
    let nextUp;
    if (todays[0]) nextUp = { eyebrow: todays[0].due < today ? t('overdue') : t('todayTasks'), title: todays[0].title, sub: subj(todays[0].subjectId) + (todays[0].due ? ' · ' + todays[0].due : ''), btn: `<button type="button" class="btn btn-primary" data-nav="tasks" data-focus="tasks">${esc(t('todayTasks'))} →</button>` };
    else if (a.dueCards > 0) nextUp = { eyebrow: t('nextUp'), title: a.dueCards + ' ' + t('cardsDue'), sub: t('revisionDue'), btn: `<button type="button" class="btn btn-primary" data-nav="revision">${esc(t('flashcards'))} →</button>` };
    else if (focusPick) nextUp = { eyebrow: t('nextUp'), title: focusPick.topic.title, sub: subj(focusPick.unit.subjectId) + ' · ' + focusPick.unit.title, btn: `<button type="button" class="btn btn-primary" data-action="dash-continue" data-subject-id="${focusPick.unit.subjectId}" data-slug="${focusSlug}">${esc(t('continueLearning'))} →</button>` };
    else if (dailyPeek && answeredCount < 3) nextUp = { eyebrow: t('nextUp'), title: t('dailyRevision'), sub: answeredCount + '/3', btn: `<button type="button" class="btn btn-primary" data-nav="daily">⚡ ${esc(t('dailyRevision'))} →</button>` };
    else nextUp = { eyebrow: t('nextUp'), title: t('mySyllabus'), sub: t('keepGoing'), btn: `<button type="button" class="btn btn-primary" data-nav="syllabus">${esc(t('continueLearning'))} →</button>` };

    /* Mobile home (<=820px CSS shows this; desktop dashboard below is unchanged).
       All figures come from existing state/analytics — nothing fabricated. */
    const contSubjects = [];
    {
      const seenC = new Set();
      const addC = s => { if (s && !s.deselected && !seenC.has(s.id) && contSubjects.length < 3) { seenC.add(s.id); contSubjects.push(s); } };
      if (focusPick && focusPick.subject) addC(focusPick.subject);
      const recentBySubj = {};
      state.syllabus.forEach(u => (u.topics || []).forEach(tp => { if (tp.lastStudied && (!recentBySubj[u.subjectId] || tp.lastStudied > recentBySubj[u.subjectId])) recentBySubj[u.subjectId] = tp.lastStudied; }));
      [...state.subjects].filter(s => !s.deselected).sort((x, y) => String(recentBySubj[y.id] || '').localeCompare(String(recentBySubj[x.id] || ''))).forEach(addC);
      state.subjects.filter(s => !s.deselected).forEach(addC);
    }
    const mhContHtml = contSubjects.map(s => {
      const cat = catForPersonal(s);
      const slug = (s.slug || (cat ? cat.id : '') || '');
      const pct = cat ? C.subjectProgressSummary(state, cat.id, structForCat(cat.id), s.id).headline.pct : C.syllabusProgress(state, s.id).pct;
      return `<button type="button" class="mh-cont-row" data-action="dash-continue" data-subject-id="${esc(s.id)}" data-slug="${esc(slug)}">
        <span class="pill-dot" style="background:${esc(s.color)}"></span>
        <span class="grow"><b>${esc(s.name)}</b><small>${pct}% · ${esc(t('overallProgress'))}</small></span>
        <span class="mh-chev" aria-hidden="true">›</span></button>`;
    }).join('');
    const mhEmoji = PET_FB;
    const mhPetHtml = state.pet
      ? `<div class="mh-pet-row"><span class="mh-pet-emoji" aria-hidden="true">${mhEmoji[state.pet.type] || '🐾'}</span>
         <span class="grow"><b>${esc(state.pet.name)}</b><small>${esc(PET_NAMES[state.pet.type] || state.pet.type)} · ${esc(petStageLabel)} · Lv ${xpLvl}</small>
         <span class="progress mh-bar"><span style="width:${Math.round(xpCur / xpSpan * 100)}%"></span></span></span></div>
         <button type="button" class="btn btn-primary btn-sm" data-nav="pet">🐾 ${esc(t('petCompanion'))} →</button>`
      : `<p class="sub" style="margin:0">${esc(t('mobileNoPet'))}</p><button type="button" class="btn btn-primary btn-sm" data-nav="pet">🐾 ${esc(t('mobileChoosePet'))}</button>`;
    const mhDailyBtn = answeredCount >= 3
      ? `<span class="chip low">✓ ${esc(t('mobileDailyDone'))}</span><button type="button" class="btn btn-ghost btn-sm" data-nav="daily">⚡ ${esc(t('dailyRevision'))}</button>`
      : `<button type="button" class="btn btn-primary btn-sm" data-nav="daily">⚡ ${esc(answeredCount ? t('mobileContinueDaily') : t('mobileStartDaily'))}</button>`;
    const mobileHomeHtml = `<section class="mobile-home" aria-label="${esc(t('home'))}">
      <div class="mh-hero">
        <p class="mh-eyebrow">${esc(t(greetKey))}, ${esc(state.user.name.split(' ')[0])} 👋</p>
        <h2>${esc(t('mobileReady'))}</h2>
        <div class="mh-hero-stats">
          <span><b>${a.streak}</b> ${esc(t('streakLabel'))}</span>
          <span><b>${state.xp.total} XP</b> · Lv ${xpLvl}</span>
          <span><b>${learnComp}</b> ${esc(t('topicsCompleted'))}</span>
        </div>
      </div>
      ${focusTimerHtml()}
      ${examGoalHtml()}
      ${logWorkHtml()}
      <section class="panel mh-card">
        <h3>📈 ${esc(t('overallProgress'))} · ${learnPct}%</h3>
        <div class="progress" style="margin:10px 0 8px"><span style="width:${learnPct}%"></span></div>
        <p class="micro" style="margin:0">✓ ${learnComp} · ◐ ${learnInp} · ${learnRem} — ${esc(t('hoursStudied'))}: <b>${Math.round(a.totalHours * 10) / 10}h</b></p>
      </section>
      <section class="panel mh-card">
        <h3>▶️ ${esc(t('continueLearning'))}</h3>
        ${contSubjects.length ? mhContHtml : `<p class="empty">${esc(t('yourSubjects'))} — ${esc(t('noSubjectsAvailable'))}</p><button type="button" class="btn btn-ghost btn-sm" data-nav="study">📚 ${esc(t('areaStudy'))} →</button>`}
      </section>
      <section class="panel mh-card">
        <h3>🔎 ${esc(t('quickActions'))}</h3>
        <div class="mh-quick">
          <button type="button" class="mh-quick-btn" data-nav="study"><i data-lucide="book-open">📚</i><span>${esc(t('areaStudy'))}</span></button>
          <button type="button" class="mh-quick-btn" data-nav="papers"><i data-lucide="file-text">📄</i><span>${esc(t('navPapers'))}</span></button>
          <button type="button" class="mh-quick-btn" data-nav="syllabusLibrary"><i data-lucide="landmark">🏛️</i><span>${esc(t('syllabusLibrary'))}</span></button>
          <button type="button" class="mh-quick-btn" data-nav="textbooks"><i data-lucide="book-open">📖</i><span>${esc(t('textbookLibrary'))}</span></button>
          <button type="button" class="mh-quick-btn" data-nav="daily"><i data-lucide="zap">⚡</i><span>${esc(t('dailyRevision'))}</span></button>
          <button type="button" class="mh-quick-btn" data-nav="planner"><i data-lucide="calendar">🗓️</i><span>${esc(t('areaPlanner'))}</span></button>
        </div>
      </section>
      <section class="panel mh-card">
        <h3>⚡ ${esc(t('dailyRevision'))} · ${answeredCount}/3</h3>
        <p class="sub" style="margin:0 0 10px">${esc(dailySubjectsToday.join(' · ') || t('dailyRevision'))}</p>
        ${mhDailyBtn}
      </section>
      <section class="panel mh-card">
        <h3>🐾 ${esc(t('petCompanion'))}</h3>
        ${mhPetHtml}
      </section>
      <section class="panel mh-card">
        <h3>🗓️ ${esc(t('upcomingDeadlines'))}</h3>
        ${upcomingDeadlines.length ? upcomingDeadlines.slice(0, 3).map(deadlineRow).join('') : `<p class="empty" style="margin:0">${esc(t('mobileNoTasks'))}</p>`}
        ${exams.length ? `<p class="sub" style="margin-top:10px">🎓 ${exams.map(e => esc(e.title) + ' · ' + esc(e.date)).join(' · ')}</p>` : ''}
      </section>
    </section>`;
    return `
    ${mobileHomeHtml}
    <section class="panel next-up">
      <p class="next-eyebrow">${esc(t(greetKey))}, ${esc(state.user.name.split(' ')[0])} 👋 · ${esc(nextUp.eyebrow)}</p>
      <h2>${esc(nextUp.title)}</h2>
      <p class="sub">${esc(nextUp.sub)}</p>
      <div class="hero-actions">${nextUp.btn}<button type="button" class="btn btn-ghost" data-nav="planner">${esc(t('areaPlanner'))} →</button></div>
      <p class="next-stats"><span><b>${learnPct}%</b> ${esc(t('overallProgress'))}</span><span><b>${a.streak}</b> ${esc(t('streakLabel'))}</span><span><b>${Math.round(a.totalHours * 10) / 10}h</b> ${esc(t('hoursStudied'))}</span><span><b>${state.xp.total} XP</b> · Lv ${xpLvl}</span></p>
    </section>
    ${commandCentreHtml()}
    <style>${dashWidgetOrderCss()}</style>
    <div class="cc-stack">
    ${focusTimerHtml()}
    ${examGoalHtml()}
    ${logWorkHtml()}
    <section class="panel today-panel" data-widget="today">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
        <h2 style="margin:0">🗓️ ${esc(t('todayHeading'))}</h2>
        <button type="button" class="icon-btn" data-nav="tasks" data-focus="tasks">${esc(t('myTasks'))} →</button>
      </div>
      ${todays.length ? todays.slice(0, 4).map(taskItem).join('') : `<p class="empty">${esc(t('nothingDue'))}</p><div style="text-align:center"><button type="button" class="btn btn-ghost btn-sm" data-nav="tasks" data-focus="tasks">${esc(t('addTask'))} →</button></div>`}
      ${exams.length ? '<p class="sub" style="margin-top:10px">🎓 ' + exams.map(e => esc(e.title) + ' · ' + esc(e.date)).join(' · ') + '</p>' : ''}
    </section>
    </div>
    <nav class="area-row" aria-label="Areas">
      <button type="button" data-nav="study"><i data-lucide="book-open">📚</i>${esc(t('areaStudy'))}</button>
      <button type="button" data-nav="planner"><i data-lucide="calendar">🗓️</i>${esc(t('areaPlanner'))}</button>
      <button type="button" data-nav="revisionHub"><i data-lucide="refresh-ccw">🔁</i>${esc(t('areaRevision'))}</button>
      <button type="button" data-nav="library"><i data-lucide="library">📚</i>${esc(t('navLibrary'))}</button>
      <button type="button" data-nav="papers"><i data-lucide="file-text">📄</i>${esc(t('navPapers'))}</button>
      ${COMMUNITY_ENABLED ? `<button type="button" data-nav="community"><i data-lucide="users">👥</i>${esc(t('navCommunity'))}</button>` : ''}
      <button type="button" data-nav="tutor"><i data-lucide="bot">🤖</i>${esc(t('askAi'))}</button>
      <button type="button" data-nav="progress"><i data-lucide="trending-up">📊</i>${esc(t('areaProgress'))}</button>
    </nav>
    <details class="dash-more"><summary>${esc(t('moreDetails'))}</summary>
    ${learningHtml}
    <div class="dash-main">
      <div class="panel panel-overview">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <h2>📊 ${esc(t('studyOverview'))}</h2>
          <select id="ovPeriod" aria-label="Period" style="width:auto">
            <option value="this" ${ovPeriod === 'this' ? 'selected' : ''}>${esc(t('thisWeek'))}</option>
            <option value="last" ${ovPeriod === 'last' ? 'selected' : ''}>Last week</option>
          </select>
        </div>
        ${seriesMax > 1 || series.some(s => s.minutes > 0) ? `
        <svg class="ov-chart" viewBox="0 0 560 200" role="img" aria-label="Weekly study activity chart">
          <defs><linearGradient id="ovFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00B8D9" stop-opacity=".35"/><stop offset="1" stop-color="#00B8D9" stop-opacity="0"/></linearGradient></defs>
          ${[0, 25, 50, 75, 100].map(p => `<line x1="34" x2="530" y1="${168 - p * 1.32}" y2="${168 - p * 1.32}" stroke="var(--border)" stroke-dasharray="3 5"/><text x="2" y="${172 - p * 1.32}" font-size="10" fill="var(--muted)">${p}%</text>`).join('')}
          <polygon points="${areaPts}" fill="url(#ovFill)"/>
          <polyline points="${linePts}" fill="none" stroke="#00B8D9" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
          ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${Math.round(p[1])}" r="4.5" fill="var(--bg)" stroke="#00B8D9" stroke-width="2.5"><title>${esc(series[i].label)}: ${series[i].minutes}m</title></circle>`).join('')}
          <rect x="${Math.min(lastPt[0] + 8, 478)}" y="${Math.max(2, Math.round(lastPt[1]) - 26)}" width="52" height="20" rx="6" fill="#1769D2"/><text x="${Math.min(lastPt[0] + 8, 478) + 26}" y="${Math.max(2, Math.round(lastPt[1]) - 26) + 14}" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">${series[6].minutes}m</text>
          ${series.map((s, i) => `<text x="${30 + i * (500 / 6)}" y="192" font-size="11" fill="var(--muted)" text-anchor="middle">${s.label}</text>`).join('')}
        </svg>` : `<p class="empty">No study time logged ${ovPeriod === 'last' ? 'last week' : 'this week'} yet — start a focus session to see your activity here.</p>`}
        <form id="sessionForm" class="inline-form" style="margin-top:14px;margin-bottom:0">
          <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
          <label>${esc(t('minutes'))}<input type="number" name="minutes" min="1" max="600" value="25" required /></label>
          <label>${esc(t('topic'))}<input type="text" name="topic" placeholder="Algebra…" /></label>
          <button class="btn btn-primary" type="submit">+ ${esc(t('logSession'))}</button>
        </form>
      </div>
      <div class="panel panel-focus">
        <h2>🎯 ${esc(t('todaysFocus'))}</h2>
        ${focusPick ? `
          <div class="focus-pick">
            <span class="ov-ico" style="background:${esc(subjColor(focusPick.unit.subjectId))}22;color:${esc(subjColor(focusPick.unit.subjectId))}"><i data-lucide="atom">⚛️</i></span>
            <div><b>${esc(subj(focusPick.unit.subjectId))}</b><small>${esc(focusPick.unit.title)} · ${esc(focusPick.topic.title)}</small></div>
            <span class="chip" style="margin-left:auto">${focusPct}%</span>
          </div>
          <div class="progress" style="margin:12px 0"><span style="width:${focusPct}%"></span></div>
          <button type="button" class="btn btn-primary btn-block" data-action="dash-continue" data-subject-id="${focusPick.unit.subjectId}" data-slug="${focusSlug}">${esc(t('continueLearning'))} →</button>
          <p class="micro">📅 ${todays.length} ${esc(t('moreTasksToday'))}</p>`
        : `<p class="empty">No syllabus topics yet — add a subject in the Curriculum Hub.</p>
           <button type="button" class="btn btn-primary btn-block" data-nav="curriculum">${esc(t('curriculumHub'))} →</button>`}
      </div>
      <div class="panel panel-deadlines">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <h2 style="margin:0">🗓️ ${esc(t('upcomingDeadlines'))}</h2>
          <button type="button" class="icon-btn" data-nav="tasks" data-focus="calendar">${esc(t('viewAll'))} →</button>
        </div>
        ${upcomingDeadlines.length ? upcomingDeadlines.map(deadlineRow).join('') : `<p class="empty">🎉 ${esc(t('noTasks'))}</p>`}
      </div>
      <div class="panel panel-subjects">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
          <h2 style="margin:0">📚 ${esc(t('yourSubjects'))}</h2>
          <button type="button" class="icon-btn" data-nav="curriculum">${esc(t('viewAll'))} →</button>
        </div>
        ${state.subjects.filter(s => !s.deselected).length ? `<div class="subj-rings">${state.subjects.filter(s => !s.deselected).map(s => {
          const p = C.syllabusProgress(state, s.id);
          const tot = state.syllabus.filter(u => u.subjectId === s.id).reduce((n, u) => n + (u.topics || []).length, 0);
          const doneN = state.syllabus.filter(u => u.subjectId === s.id).reduce((n, u) => n + (u.topics || []).filter(x => C.topicStatus(x) === 'completed').length, 0);
          const cat = window.SB_Curriculum ? (SB_Curriculum.byId[s.slug] || SB_Curriculum.ALL.find(x => x.name === s.name) || null) : null;
          return `<button type="button" class="subj-ring-card" data-action="dash-subject" data-subject-id="${s.id}" data-slug="${s.slug || ''}">
            <span class="subj-ring">${ringSvg(p.pct, 84, 8, esc(s.color || '#38BDF8'))}<span class="subj-ring-ico" style="color:${esc(s.color || '#38BDF8')}"><i data-lucide="${cat ? esc(cat.icon) : 'book-open'}">${cat ? esc(cat.fb || '📚') : '📚'}</i></span></span>
            <b>${p.pct}%</b><span>${esc(s.name)}</span><small>${doneN} / ${tot} topics</small></button>`;
        }).join('')}</div>` : '<p class="empty">No subjects yet — add some in the Curriculum Hub.</p>'}
      </div>
      <div class="panel panel-tools">
        <h2>⚡ ${esc(t('quickActions'))}</h2>
        <div class="quick-tools">
          <button type="button" class="qt-btn qt-desktop" data-nav="curriculum"><i data-lucide="map">🧭</i>${esc(t('curriculumHub'))}</button>
          <button type="button" class="qt-btn" data-nav="tasks" data-focus="tasks"><i data-lucide="list-checks">✅</i>${esc(t('addTask'))}</button>
          <button type="button" class="qt-btn qt-desktop" data-nav="focus"><i data-lucide="timer">⏱</i>${esc(t('startFocus'))}</button>
          <button type="button" class="qt-btn" data-nav="tutor"><i data-lucide="bot">🤖</i>${esc(t('askAi'))}</button>
          <button type="button" class="qt-btn qt-mobile" data-nav="tasks" data-focus="calendar"><i data-lucide="calendar">📅</i>${esc(t('calendar'))}</button>
          <button type="button" class="qt-btn qt-mobile" data-nav="analytics"><i data-lucide="trending-up">📊</i>${esc(t('analytics'))}</button>
        </div>
      </div>
      <div class="panel panel-pet">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <h2 style="margin:0">🐾 Pet Companion</h2>
          ${state.pet ? `<span class="chip low">${esc(petStageLabel)}</span>` : ''}
        </div>
        ${state.pet ? `<div class="pet-widget"><span class="pet-widget-emoji">${PET_FB[state.pet.type] || '🐾'}</span>
          <div class="grow"><b>${esc(state.pet.name)}</b><small>Level ${xpLvl} · ${esc(petStageLabel)}</small>
          <div class="progress" style="margin-top:6px"><span style="width:${Math.round(xpCur / xpSpan * 100)}%"></span></div>
          <small>${state.xp.total} XP${nextSkillDef ? ' · Next unlock: ' + esc(nextSkillDef.name) + ' at Lv ' + nextSkillDef.unlockLevel : ''}</small></div></div>
          <button type="button" class="btn btn-ghost btn-sm" data-nav="pet">Open Pet →</button>`
        : `<p class="sub">Choose a study buddy pet and grow together as you learn.</p><button type="button" class="btn btn-primary btn-sm" data-nav="pet">Choose your pet →</button>`}
      </div>
      <div class="panel panel-dailyrev">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
          <h2 style="margin:0">⚡ Daily Revision</h2><span class="chip">${answeredCount}/${Math.max(dailySubjectsToday.length, 1)} answered</span>
        </div>
        <div class="progress" style="margin-bottom:8px"><span style="width:${Math.round(answeredCount / Math.max(dailySubjectsToday.length, 1) * 100)}%"></span></div>
        ${dailyRowsHtml}
        <button type="button" class="btn btn-primary btn-sm" style="margin-top:10px" data-nav="daily">${answeredCount ? 'Continue challenge →' : "Open today's challenge →"}</button>
      </div>
      <div class="panel panel-ach">
        <h2 style="margin-top:0">🏆 Achievements</h2>
        ${earnedAch.length ? earnedAch.slice(-3).reverse().map(a => `<div class="dl-row"><span>🏅</span><div class="grow"><b>${esc(a.name)}</b><small>${esc(state.achievements[a.id].date || '')}</small></div></div>`).join('') : '<p class="sub">Answer daily questions to earn your first achievement.</p>'}
        <button type="button" class="btn btn-ghost btn-sm" data-nav="pet">View all →</button>
      </div>
      <div class="panel motivation quote-panel" aria-label="Daily motivational quote">${quoteCardHTML(dailyQuote)}</div>
    </div></details>`;
  }
  /* ---------- Syllabus Library (official NIE PDFs, js/syllabus-data.js) ---------- */
  const syllabusDocs = () => {
    const base = (window.SB_SyllabusLibrary && Array.isArray(SB_SyllabusLibrary.documents)) ? SB_SyllabusLibrary.documents : [];
    const extra = (window.SB_SyllabusDocsExtra && Array.isArray(SB_SyllabusDocsExtra.documents)) ? SB_SyllabusDocsExtra.documents : [];
    const merged = [...base];
    extra.forEach(d => { if (!merged.some(x => x.id === d.id)) merged.push(d); });
    return merged;
  };
  function verifySyllabusFiles() {
    const root = $('#viewRoot');
    if (!root || root.dataset.sylChecked) return;
    root.dataset.sylChecked = '1';
    syllabusDocs().filter(d => d.status === 'available' && d.file).forEach(async d => {
      try {
        const r = await fetch(d.file, { method: 'HEAD' });
        if (!r.ok) markDocUnavailable(d.id);
      } catch (e) { /* network hiccup: trust the verified metadata, don't flicker */ }
    });
  }
  function markDocUnavailable(id) {
    const chip = document.querySelector(`[data-doc-status="${id}"]`);
    if (chip) { chip.textContent = 'Unavailable'; chip.classList.add('high'); }
    const openBtn = document.querySelector(`[data-action="lib-open"][data-id="${id}"]`);
    if (openBtn) openBtn.disabled = true;
    const dl = document.querySelector(`[data-doc-download="${id}"]`);
    if (dl) { dl.removeAttribute('href'); dl.classList.add('btn-disabled'); dl.setAttribute('aria-disabled', 'true'); }
  }
  function syllabusDocViewer(doc) {
    const avail = doc.status === 'available';
    const hosted = avail && !!doc.file;
    if (hosted) setTimeout(() => initPdfViewer(doc), 0);
    return `
    <div class="panel doc-viewer">
      <div class="doc-toolbar">
        <div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="lib-back">← ${esc(t('syllabusLibrary'))}</button>
          <h2 style="margin-top:12px">📄 ${esc(doc.subject)}</h2>
          <p class="sub" style="margin:4px 0 0">${esc(doc.level)} · ${esc(doc.version)} · ${esc(doc.language)}${doc.pages ? ' · ' + doc.pages + ' pages' : ''}</p>
        </div>
        <div class="syl-actions">
          ${hosted ? `<a class="btn btn-primary btn-sm" href="${esc(doc.file)}" download>⬇ Download PDF</a>
          <a class="btn btn-ghost btn-sm" href="${esc(doc.file)}" target="_blank" rel="noopener">Open in new tab ↗</a>`
          : avail ? `<a class="btn btn-primary btn-sm" href="${esc(doc.sourceUrl)}" target="_blank" rel="noopener">Open official PDF ↗</a>`
          : '<span class="chip high">Unavailable</span>'}
          <a class="btn btn-ghost btn-sm" href="${esc(doc.sourceUrl)}" target="_blank" rel="noopener">Official source ↗</a>
        </div>
      </div>
      ${avail && !doc.file ? `<div class="daily-explain"><b>Official PDF hosted by NIE (${esc(doc.language)} medium)</b>
        <p style="margin:6px 0 0">This syllabus is published by the National Institute of Education in ${esc(doc.language)}. Open the official PDF below — it is identical to the hosted English editions' source.</p></div>`
      : avail ? `<div class="doc-controls" style="margin-bottom:12px">
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-prev" aria-label="Previous page">‹ Prev</button>
        <label style="margin:0">Page <input class="doc-page-input" id="docPageInput" type="number" min="1" value="1" aria-label="Page number" /></label>
        <button type="button" class="btn btn-primary btn-sm" data-action="doc-page-go">Go</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-next" aria-label="Next page">Next ›</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-zoom-out" aria-label="Zoom out">−</button>
        <span id="docZoomLabel" class="micro" style="margin:0;min-width:44px;text-align:center">100%</span>
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-zoom-in" aria-label="Zoom in">+</button>
        <span id="docPageInfo" class="micro" style="margin:0"></span>
      </div>
      <div class="doc-pages" id="docPages" tabindex="0" aria-label="${esc(doc.subject)} syllabus PDF pages"><p class="micro">Loading document…</p></div>
      <p class="micro">Scroll through all pages, zoom with − / +, or jump to a page number. Download or “Open in new tab” above if you prefer the original file.</p>`
      : '<p class="empty">This document is marked unavailable because it could not be verified yet. We never substitute unofficial notes for the official syllabus.</p>'}
    </div>`;
  }
  /* PDF.js canvas viewer (lazy-loaded only when a document is opened) */
  let pdfDoc = null, pdfScale = 1, pdfMeta = [], pdfToken = 0, pdfObserver = null, pdfCurrentPage = 1, pdfLastPrune = 0;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'assets/pdfjs/pdf.min.js';
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('PDF library failed to load'));
      document.head.appendChild(s);
    });
  }
  async function initPdfViewer(doc) {
    const box = $('#docPages');
    if (!box) return;
    const token = ++pdfToken;
    pdfDoc = null; pdfMeta = []; pdfScale = 1; pdfCurrentPage = 1; pdfLastPrune = 0;
    try {
      await loadPdfJs();
      if (window.pdfjsLib && pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/pdfjs/pdf.worker.min.js';
      const buf = await (await fetch(doc.file)).arrayBuffer();
      if (token !== pdfToken || !box.isConnected) return;
      pdfDoc = await window.pdfjsLib.getDocument({ data: buf }).promise;
      box.innerHTML = '';
      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const vp1 = page.getViewport({ scale: 1 });
        pdfMeta[i] = { w: vp1.width, h: vp1.height, rendered: false, rendering: false };
        const wrap = document.createElement('div');
        wrap.className = 'doc-page'; wrap.dataset.page = i;
        const canvas = document.createElement('canvas');
        canvas.dataset.page = i; canvas.setAttribute('aria-label', 'Page ' + i);
        wrap.appendChild(canvas);
        box.appendChild(wrap);
        sizePdfCanvas(i);
      }
      if (pdfObserver) pdfObserver.disconnect();
      pdfObserver = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) renderPdfPage(+en.target.dataset.page, token); });
      }, { root: box, rootMargin: '600px 0px' });
      box.querySelectorAll('.doc-page').forEach(el => pdfObserver.observe(el));
      const inp = $('#docPageInput');
      if (inp) {
        inp.max = pdfDoc.numPages;
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); gotoPdfPage(+inp.value); } });
      }
      box.addEventListener('scroll', () => { updatePdfPageInfo(); prunePdfPages(token); }, { passive: true });
      updatePdfPageInfo();
    } catch (e) {
      if (token === pdfToken && box.isConnected) box.innerHTML = '<p class="empty">Could not display this PDF here — please use Download PDF or “Open in new tab” above.</p>';
    }
  }
  function pdfFitScale(meta) {
    const box = $('#docPages');
    const avail = box ? Math.max(280, box.clientWidth - 32) : 800;
    return Math.min(avail, 880) / meta.w * pdfScale;
  }
  function sizePdfCanvas(i) {
    const meta = pdfMeta[i];
    const canvas = document.querySelector(`#docPages canvas[data-page="${i}"]`);
    if (!meta || !canvas) return 1;
    const scale = pdfFitScale(meta);
    canvas.style.width = Math.round(meta.w * scale) + 'px';
    canvas.style.height = Math.round(meta.h * scale) + 'px';
    return scale;
  }
  async function renderPdfPage(i, token) {
    const meta = pdfMeta[i];
    if (!pdfDoc || !meta || meta.rendered || meta.rendering) return;
    meta.rendering = true;
    try {
      const page = await pdfDoc.getPage(i);
      const scale = sizePdfCanvas(i);
      const vp = page.getViewport({ scale });
      const canvas = document.querySelector(`#docPages canvas[data-page="${i}"]`);
      if (!canvas || token !== pdfToken) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(vp.width * dpr);
      canvas.height = Math.floor(vp.height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, vp.width, vp.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      meta.rendered = true;
    } catch (e) { /* page will retry when scrolled back into view */ } finally { meta.rendering = false; }
  }
  function prunePdfPages(token) {
    if (token !== pdfToken) return;
    const box = $('#docPages');
    if (!box || !pdfDoc || Math.abs(box.scrollTop - pdfLastPrune) < 600) return;
    pdfLastPrune = box.scrollTop;
    pdfMeta.forEach((m, i) => {
      if (!i || !m || !m.rendered) return;
      const wrap = box.querySelector(`.doc-page[data-page="${i}"]`);
      if (wrap && Math.abs(wrap.offsetTop - box.scrollTop) > 2600) {
        const c = wrap.querySelector('canvas');
        if (c) { c.width = 0; c.height = 0; }
        m.rendered = false;
      }
    });
  }
  function setPdfZoom(factor) {
    pdfScale = Math.min(3, Math.max(0.5, +(pdfScale * factor).toFixed(2)));
    const z = $('#docZoomLabel');
    if (z) z.textContent = Math.round(pdfScale * 100) + '%';
    const box = $('#docPages');
    if (!box) return;
    pdfMeta.forEach((m, i) => {
      if (!i || !m) return;
      sizePdfCanvas(i);
      if (m.rendered) {
        const c = box.querySelector(`canvas[data-page="${i}"]`);
        if (c) { c.width = 0; c.height = 0; }
        m.rendered = false;
      }
    });
    box.querySelectorAll('.doc-page').forEach(w => {
      const top = w.offsetTop - box.scrollTop;
      if (top > -300 && top < box.clientHeight + 500) renderPdfPage(+w.dataset.page, pdfToken);
    });
  }
  function gotoPdfPage(n) {
    const box = $('#docPages');
    if (!box || !pdfDoc) return;
    n = Math.min(pdfDoc.numPages, Math.max(1, n || 1));
    const wrap = box.querySelector(`.doc-page[data-page="${n}"]`);
    if (wrap) box.scrollTo({ top: Math.max(0, wrap.offsetTop - 12), behavior: 'smooth' });
  }
  function updatePdfPageInfo() {
    const box = $('#docPages');
    if (!box || !pdfDoc) return;
    const probe = box.scrollTop + box.clientHeight * 0.4;
    let cur = 1;
    box.querySelectorAll('.doc-page').forEach(w => { if (w.offsetTop <= probe) cur = +w.dataset.page; });
    pdfCurrentPage = cur;
    const info = $('#docPageInfo');
    if (info) info.textContent = 'Page ' + cur + ' of ' + pdfDoc.numPages;
    const inp = $('#docPageInput');
    if (inp && document.activeElement !== inp) inp.value = cur;
  }

  function vSyllabusLibrary() {
    const docs = syllabusDocs();
    if (openDocId) {
      const doc = docs.find(d => d.id === openDocId);
      if (doc) return syllabusDocViewer(doc);
      openDocId = null;
    }
    setTimeout(verifySyllabusFiles, 0);
    const verifiedOn = docs.length ? docs.map(d => d.lastVerified).sort().slice(-1)[0] : '';
    const filteredDocs = docs.filter(d =>
      (libLevelF === 'ALL' || d.levelKey === libLevelF) &&
      (libStreamF === 'ALL' || String(d.stream || '').toLowerCase().includes(libStreamF.toLowerCase())) &&
      (libSubjectF === 'ALL' || d.subject === libSubjectF) &&
      (libVersionF === 'ALL' || d.version === libVersionF));
    const libSubjects = [...new Set(docs.map(d => d.subject))];
    const libVersions = [...new Set(docs.map(d => d.version).filter(Boolean))];
    const libSel = (id, val, opts, label) => `<label style="flex:1 1 160px;margin:0">${label}<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${val === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    return `
    <section class="panel photo-band photo-lib">
      <span class="eyebrow" style="color:var(--brand2);text-transform:uppercase;letter-spacing:.14em;font-size:.7rem;font-weight:800">Official documents</span>
      <h2 style="margin:8px 0 6px">🏛️ ${esc(t('syllabusLibrary'))}</h2>
      <p class="sub" style="max-width:620px;margin-bottom:12px">Access official examination syllabuses and learning documents. Original PDFs from the National Institute of Education (NIE), preserved unmodified — no notes, summaries or past papers.</p>
      <div style="display:flex;gap:9px;flex-wrap:wrap">
        <span class="chip">✓ ${docs.filter(d => d.status === 'available').length} official PDFs</span>
        <span class="chip low">English medium</span>
        ${verifiedOn ? `<span class="chip warn">Last verified ${esc(verifiedOn)}</span>` : ''}
      </div>
    </section>
    <div class="panel"><div style="display:flex;gap:12px;flex-wrap:wrap">
      ${libSel('libLevelSel', libLevelF, [['ALL', 'All levels'], ['OL', 'O/L'], ['AL', 'A/L']], 'Level')}
      ${libSel('libStreamSel', libStreamF, [['ALL', 'All streams'], ['Physical', 'Physical Science'], ['Biological', 'Biological Science'], ['Commerce', 'Commerce'], ['Arts', 'Arts'], ['Technology', 'Technology'], ['Common', 'Common']], 'Stream')}
      ${libSel('libSubjectSel', libSubjectF, [['ALL', 'All subjects'], ...libSubjects.map(s => [s, s])], 'Subject')}
      ${libSel('libVersionSel', libVersionF, [['ALL', 'All versions'], ...libVersions.map(v => [v, v])], 'Version')}
    </div></div>
    <div class="syl-grid">
      ${filteredDocs.map(doc => {
        const avail = doc.status === 'available';
        return `<article class="panel syl-card">
          <div class="syl-card-img" style="background:var(--photo-scrim),url('${esc(doc.image || 'assets/images/library-hall.jpg')}') center/cover no-repeat,var(--card2)">
            <span class="syl-ico" style="color:${esc(doc.color || '#1769D2')}"><i data-lucide="${esc(doc.icon || 'book-open')}">${esc(doc.fb || '📚')}</i></span>
            <span class="chip ${avail ? 'low' : 'high'}" data-doc-status="${esc(doc.id)}">${avail ? 'Available' : 'Unavailable'}</span>
          </div>
          <div class="syl-card-body">
            <h2 style="margin-bottom:4px">${esc(doc.subject)}</h2>
            <p class="sub" style="margin-bottom:0">${esc(doc.level)}${doc.standard ? ' · ' + esc(doc.standard) : ''}</p>
            <dl class="syl-meta">
              <div><dt>Version</dt><dd>${esc(doc.version)}</dd></div>
              <div><dt>Language · File</dt><dd>${esc(doc.language)} · PDF</dd></div>
              <div><dt>Pages</dt><dd>${doc.pages || '—'}</dd></div>
              <div><dt>Last verified</dt><dd>${esc(doc.lastVerified || '—')}</dd></div>
              <div style="grid-column:1/-1"><dt>Source</dt><dd><a href="${esc(doc.sourceUrl)}" target="_blank" rel="noopener" style="color:var(--brand2);text-decoration:underline">${esc(doc.sourceName)} ↗</a></dd></div>
            </dl>
            <div class="syl-actions">
              <button type="button" class="btn btn-primary btn-sm" data-action="lib-open" data-id="${esc(doc.id)}" ${avail ? '' : 'disabled'}>Open document</button>
              ${avail ? `<a class="btn btn-ghost btn-sm" href="${esc(doc.file)}" download data-doc-download="${esc(doc.id)}">⬇ Download PDF</a>` : '<span class="micro" style="margin:0">Not yet verified — no fake document shown.</span>'}
            </div>
          </div>
        </article>`;
      }).join('') || '<div class="panel"><p class="empty">No documents match these filters.</p><p class="sub">Verified official syllabuses are added only after their NIE/Department of Examinations source is recorded.</p></div>'}
    </div>
    <p class="micro" style="margin-top:14px">More subjects will be added to this library only after their official NIE/Department of Examinations documents are verified and downloaded.</p>`;
  }

  /* ---------- Daily Revision ---------- */
  const DAILY_SUBJECT_ICONS = { 'Combined Mathematics': '🧮', 'Physics': '⚛️', 'ICT': '💻' };
  function vDaily() {
    C.ensureLearningState(state);
    const bank = window.SB_QuestionBank || [];
    const todayKey = C.localDateKey(new Date());
    let ch;
    if (cloud && cloudUser && serverDailyCh && serverDailyCh.date === todayKey) {
      ch = mirrorServerChallenge(serverDailyCh);
    } else {
      ch = C.getOrCreateDailyChallenge(state, bank, todayKey);
      save();
      if (cloud && cloudUser) loadServerDaily().then(() => syncPendingDaily());
    }
    const answered = ch.slots.filter(s => s.answer);
    const correctN = answered.filter(s => s.answer.correct).length;
    const xpToday = answered.reduce((sum, s) => sum + (s.answer.xp || 0), 0) + (ch.bonusAwarded ? 15 : 0);
    const dateLabel = new Date().toLocaleDateString(state.settings.lang === 'si' ? 'si-LK' : state.settings.lang === 'ta' ? 'ta-LK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const slotHtml = slot => {
      const icon = DAILY_SUBJECT_ICONS[slot.subject] || '📚';
      if (slot.status === 'locked') return `<div class="panel daily-card"><h2>${icon} ${esc(slot.subject)} <span class="chip warn">🔒 Locked</span></h2>
        <p class="sub">Complete a topic in this subject to unlock daily revision.</p>
        <button type="button" class="btn btn-ghost btn-sm" data-nav="curriculum">Open Curriculum Hub →</button></div>`;
      if (slot.status === 'exhausted') return `<div class="panel daily-card"><h2>${icon} ${esc(slot.subject)} <span class="chip warn">✓ ${esc(t('dailyExhaustedChip'))}</span></h2>
        <p class="sub">${esc(t('dailyExhausted'))}</p></div>`;
      if (slot.status === 'no-grade-questions') return `<div class="panel daily-card"><h2>${icon} ${esc(slot.subject)} <span class="chip warn">Grade ${esc(slot.grade || '')}</span></h2>
        <p class="sub">No validated Grade ${esc(slot.grade || '')} questions for this subject yet — we never serve questions from another grade. New ones are added over time.</p></div>`;
      if (slot.status === 'no-questions' || !slot.questionId) return `<div class="panel daily-card"><h2>${icon} ${esc(slot.subject)}</h2>
        <p class="sub">You have completed topics here, but our validated question bank has no matching question yet. We only show verified questions — new ones are added over time.</p></div>`;
      const q = bank.find(x => x.id === slot.questionId);
      if (!q) return `<div class="panel daily-card"><h2>${icon} ${esc(slot.subject)}</h2><p class="empty">Question unavailable.</p></div>`;
      const prog = state.revisionProgress[slot.topicKey];
      const opts = q.options.map((op, i) => {
        if (slot.answer) {
          const cls = i === q.answer ? ' right' : (i === slot.answer.choice ? ' wrong' : '');
          return `<button type="button" class="opt-btn${cls}" disabled>${'ABCD'[i]}. ${esc(op)}</button>`;
        }
        return `<button type="button" class="opt-btn" data-action="daily-answer" data-subject="${esc(slot.subject)}" data-idx="${i}">${'ABCD'[i]}. ${esc(op)}</button>`;
      }).join('');
      const foot = slot.answer
        ? `<div class="daily-explain ${slot.answer.correct ? 'ok' : 'miss'}"><b>${slot.answer.correct ? '✓ Correct' : 'Not quite'}${slot.answer.xp ? ' · +' + slot.answer.xp + ' XP' : ''}</b>
            <p style="margin:6px 0 0">${esc(q.explanation)}</p>
            <small>Next review for “${esc(slot.topicTitle)}”: ${esc(prog && prog.dueDate ? prog.dueDate : '—')}</small></div>`
        : (slot.hintShown
          ? `<p class="micro" style="text-align:left">💡 Hint: ${esc(q.hint)} <span style="color:var(--muted)">(correct after a hint earns +7 XP)</span></p>`
          : `<button type="button" class="btn btn-ghost btn-sm" data-action="daily-hint" data-subject="${esc(slot.subject)}">💡 Show hint (+7 XP if correct)</button>`);
      return `<div class="panel daily-card">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><h2 style="margin:0">${icon} ${esc(slot.subject)}</h2>
        <span class="chip low">${esc(slot.topicTitle || q.topic)}</span><span class="chip">Difficulty ${q.difficulty}/3</span>${q.type === 'numerical' ? '<span class="chip warn">Numerical</span>' : ''}</div>
        <p class="daily-qtext">${esc(q.text)}</p>
        <div class="daily-opts">${opts}</div>
        ${foot}
      </div>`;
    };
    const allDone = ch.slots.filter(s => s.questionId).every(s => s.answer) && ch.slots.some(s => s.questionId);
    const weekStartKey = C.mondayOfWeekKey(todayKey);
    const weekEndKey = C.addLocalDays(weekStartKey, 6);
    const weekCompletedDays = new Set(Object.values(state.dailyChallenges || {}).filter(c => c.date >= weekStartKey && c.date <= weekEndKey && c.bonusAwarded).map(c => c.date)).size;
    const weeklyClaimed = state.xp.transactions.some(t => t.id === 'weekly:' + weekStartKey);
    const completedTopicCount = C.countCompletedTopics(state);
    const nextMilestoneId = Object.keys(C.MILESTONES).find(id => !state.xp.transactions.some(t => t.id === 'milestone:' + id));
    return `
    <div class="panel photo-band photo-night">
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
        <div><h2 style="margin:0 0 4px">⚡ Daily Revision</h2><p class="sub" style="margin:0">${esc(dateLabel)} · ${esc(t('dailyPersonalSub'))}</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="chip">${answered.length}/${Math.max(ch.slots.length, 1)} answered</span><span class="chip low">✓ ${correctN} correct</span><span class="chip warn">+${xpToday} XP today</span></div>
      </div>
      <div class="progress" style="margin-top:12px"><span style="width:${Math.round(answered.length / Math.max(ch.slots.length, 1) * 100)}%"></span></div>
      ${dailyReaction ? `<p class="micro" style="margin-top:10px">${esc(dailyReaction)}</p>` : ''}
    </div>
    ${ch.slots.map(slotHtml).join('')}
    <div class="panel"><h2>🎁 Bonus rewards</h2>
      <div class="dl-row"><div class="grow"><b>Weekly goal (+25 XP)</b><small>Finish the daily challenge on 5 different days this week (Mon–Sun): ${weekCompletedDays}/5 days</small></div>
      <button type="button" class="btn ${weeklyClaimed || weekCompletedDays < 5 ? 'btn-ghost' : 'btn-primary'} btn-sm" data-action="claim-weekly" ${weeklyClaimed ? 'disabled' : ''}>${weeklyClaimed ? 'Claimed ✓' : 'Claim +25 XP'}</button></div>
      <div class="dl-row"><div class="grow"><b>Syllabus milestone (+30 XP)</b><small>${nextMilestoneId ? 'Complete ' + C.MILESTONES[nextMilestoneId] + ' topics in total — you have ' + completedTopicCount + ' so far.' : 'All milestones claimed. Amazing work!'}</small></div>
      ${nextMilestoneId ? `<button type="button" class="btn ${completedTopicCount >= C.MILESTONES[nextMilestoneId] ? 'btn-primary' : 'btn-ghost'} btn-sm" data-action="claim-milestone" data-id="${esc(nextMilestoneId)}">Claim +30 XP</button>` : ''}</div>
    </div>
    ${allDone ? `<div class="panel"><h2>🎉 Challenge complete!</h2><p class="sub">You answered ${answered.length} question(s) and earned ${xpToday} XP today${ch.bonusAwarded ? ' (including the +15 completion bonus)' : ''}. Missed days never erase progress — tomorrow brings a fresh challenge.</p></div>` : ''}
    ${mockHtml()}`;
  }

  /* ---------- Pet Companion (lazy 3D with emoji fallback) ---------- */
  const PET_PERSONALITY = { dragon: 'Brave and curious', fox: 'Clever and playful', owl: 'Wise and calm', cat: 'Independent and cosy', panda: 'Gentle and patient', rabbit: 'Quick and cheerful' };
  let petThree = { mode: 'idle', until: 0, raf: 0 };
  function loadThree() {
    if (window.THREE) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js';
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('3D library failed to load'));
      document.head.appendChild(s);
    });
  }
  function buildPetModel(type, stage, outfit, accessories) {
    const M = (c, r) => new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? 0.75 : r, metalness: 0.05, flatShading: true });
    const sph = (r, c, sx, sy, sz) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), M(c)); m.scale.set(sx || 1, sy || 1, sz || 1); return m; };
    const cone = (r, h, c) => new THREE.Mesh(new THREE.ConeGeometry(r, h, 16), M(c));
    const box = (w, h, d, c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
    const cyl = (r1, r2, h, c) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 18), M(c));
    const g = new THREE.Group();
    const parts = {};
    const PAL = {
      dragon: { main: 0x38bdf8, light: 0xe0f2fe, dark: 0x1769d2 },
      fox: { main: 0xf59e0b, light: 0xfff7ed, dark: 0xb45309 },
      owl: { main: 0x92600f, light: 0xfde68a, dark: 0x78350f },
      cat: { main: 0xfbbf24, light: 0xfffbeb, dark: 0xd97706 },
      panda: { main: 0xf8fafc, light: 0xffffff, dark: 0x1e293b },
      rabbit: { main: 0xe2e8f0, light: 0xffffff, dark: 0x94a3b8 }
    }[type] || { main: 0x38bdf8, light: 0xe0f2fe, dark: 0x1769d2 };
    const headScale = stage === 'baby' ? 1.28 : stage === 'adult' ? 1.02 : 1.14;
    const body = sph(0.62, PAL.main, type === 'owl' ? 1.12 : 1, 1.05, 1); body.position.y = 0; g.add(body);
    const belly = sph(0.46, PAL.light, 1, 1.05, 0.72); belly.position.set(0, -0.08, 0.22); g.add(belly);
    const head = new THREE.Group(); head.position.y = 0.82; head.scale.setScalar(headScale); g.add(head); parts.head = head;
    const skull = sph(0.5, PAL.main); head.add(skull);
    const muzzle = sph(0.24, PAL.light, 1.15, 0.72, 0.8); muzzle.position.set(0, -0.1, 0.38); head.add(muzzle);
    const eyeW = sph(0.085, 0xffffff); eyeW.position.set(-0.18, 0.1, 0.44); head.add(eyeW);
    const eyeW2 = eyeW.clone(); eyeW2.position.x = 0.18; head.add(eyeW2);
    [-0.18, 0.18].forEach(x => { const e = sph(0.045, 0x0f172a); e.position.set(x, 0.1, 0.51); head.add(e); });
    [-0.3, 0.3].forEach(x => { const ch2 = sph(0.075, 0xf9a8d4, 1, 0.6, 0.4); ch2.position.set(x, -0.08, 0.4); head.add(ch2); });
    const nose = sph(0.055, 0x0f172a, 1.2, 0.8, 0.7); nose.position.set(0, -0.02, 0.58); head.add(nose);
    [-0.26, 0.26].forEach(x => { const f = sph(0.13, PAL.dark, 1.2, 0.7, 1.3); f.position.set(x, -0.58, 0.28); g.add(f); });
    if (type === 'dragon') {
      [-0.22, 0.22].forEach(x => { const h = cone(0.09, 0.3, 0xfde68a); h.position.set(x, 0.52, -0.05); h.rotation.z = x > 0 ? -0.35 : 0.35; head.add(h); });
      [-0.45, 0.45].forEach(x => { const fin = cone(0.12, 0.34, PAL.dark); fin.position.set(x, 0.12, -0.05); fin.rotation.z = x > 0 ? -1.1 : 1.1; head.add(fin); });
      const tail = cone(0.16, 0.85, PAL.main); tail.position.set(0, -0.28, -0.72); tail.rotation.x = 2.25; g.add(tail);
      [-1, 1].forEach(side => {
        const pivot = new THREE.Group(); pivot.position.set(0.5 * side, 0.32, -0.18);
        const wing = cone(0.3, 0.95, PAL.dark); wing.scale.set(1, 1, 0.28); wing.position.y = 0.42; wing.rotation.z = side > 0 ? -0.5 : 0.5;
        pivot.add(wing); pivot.rotation.z = side > 0 ? -0.35 : 0.35; g.add(pivot);
        parts[side < 0 ? 'wingL' : 'wingR'] = pivot;
      });
      [0.42, 0.18, -0.05].forEach(y => { const sp = cone(0.07, 0.18, 0xfde68a); sp.position.set(0, y + 0.35, -0.42); sp.rotation.x = -0.5; g.add(sp); });
    } else if (type === 'fox') {
      [-0.26, 0.26].forEach(x => {
        const ear = cone(0.17, 0.42, PAL.main); ear.position.set(x, 0.5, 0); ear.rotation.z = x > 0 ? -0.22 : 0.22; head.add(ear);
        const inner = cone(0.09, 0.24, PAL.light); inner.position.set(x * 0.92, 0.46, 0.09); inner.rotation.z = ear.rotation.z; head.add(inner);
      });
      const snout = cone(0.16, 0.42, PAL.light); snout.position.set(0, -0.14, 0.5); snout.rotation.x = Math.PI / 2; head.add(snout);
      const tail = sph(0.34, PAL.main, 0.9, 1.5, 0.9); tail.position.set(0.15, -0.3, -0.62); tail.rotation.x = 0.5; g.add(tail);
      const tip = sph(0.2, PAL.light); tip.position.set(0.2, -0.62, -0.82); g.add(tip);
    } else if (type === 'owl') {
      const face = sph(0.42, PAL.light, 1, 0.9, 0.5); face.position.set(0, 0.04, 0.22); head.add(face);
      [-0.28, 0.28].forEach(x => { const tuft = cone(0.1, 0.3, PAL.dark); tuft.position.set(x, 0.48, 0); tuft.rotation.z = x > 0 ? -0.4 : 0.4; head.add(tuft); });
      const beak = cone(0.08, 0.2, 0xf59e0b); beak.position.set(0, -0.08, 0.5); beak.rotation.x = Math.PI / 2; head.add(beak);
      [-1, 1].forEach(side => { const w = sph(0.3, PAL.dark, 0.35, 1.2, 0.8); w.position.set(0.58 * side, 0.05, 0); w.rotation.z = side * 0.25; g.add(w); });
      [-0.22, 0.22].forEach(x => { const f = cyl(0.07, 0.09, 0.16, 0xf59e0b); f.position.set(x, -0.62, 0.2); g.add(f); });
    } else if (type === 'cat') {
      [-0.26, 0.26].forEach(x => {
        const ear = cone(0.16, 0.36, PAL.main); ear.position.set(x, 0.48, 0); ear.rotation.z = x > 0 ? -0.2 : 0.2; head.add(ear);
        const inner = cone(0.08, 0.2, 0xf9a8d4); inner.position.set(x * 0.92, 0.44, 0.08); inner.rotation.z = ear.rotation.z; head.add(inner);
      });
      [-1, 1].forEach(side => [0, 1].forEach(k => {
        const wh = cyl(0.012, 0.012, 0.42, 0xffffff); wh.position.set(side * 0.42, -0.08 - k * 0.07, 0.42);
        wh.rotation.z = Math.PI / 2 + side * (0.15 + k * 0.18); wh.rotation.y = side * 0.3; head.add(wh);
      }));
      const tail = cyl(0.07, 0.09, 0.8, PAL.main); tail.position.set(0.45, -0.15, -0.5); tail.rotation.z = 0.7; tail.rotation.x = 0.5; g.add(tail);
      const tip = sph(0.1, PAL.light); tip.position.set(0.62, 0.18, -0.68); g.add(tip);
    } else if (type === 'panda') {
      [-0.34, 0.34].forEach(x => { const ear = sph(0.17, PAL.dark); ear.position.set(x, 0.4, 0); head.add(ear); });
      [-0.18, 0.18].forEach(x => { const patch = sph(0.13, PAL.dark, 1, 1.3, 0.5); patch.position.set(x, 0.12, 0.42); patch.rotation.z = x > 0 ? -0.3 : 0.3; head.add(patch); });
      [-1, 1].forEach(side => { const arm = sph(0.17, PAL.dark, 0.8, 1.3, 0.8); arm.position.set(0.55 * side, 0.05, 0.15); arm.rotation.z = side * 0.4; g.add(arm); });
    } else if (type === 'rabbit') {
      [-0.17, 0.17].forEach(x => {
        const ear = cyl(0.09, 0.11, 0.62, PAL.main); ear.position.set(x, 0.72, 0); ear.rotation.z = x > 0 ? -0.14 : 0.14; head.add(ear);
        const tip = sph(0.1, PAL.main); tip.position.set(x * 1.15, 1.02, 0); head.add(tip);
        const inner = cyl(0.045, 0.06, 0.44, 0xf9a8d4); inner.position.set(x, 0.7, 0.07); inner.rotation.z = ear.rotation.z; head.add(inner);
      });
      const tooth = box(0.11, 0.13, 0.03, 0xffffff); tooth.position.set(0, -0.24, 0.55); head.add(tooth);
      const tail = sph(0.18, 0xffffff); tail.position.set(0, -0.25, -0.58); g.add(tail);
    }
    // Outfits + accessories
    const addGlasses = () => {
      [-0.18, 0.18].forEach(x => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 20), M(0x0f172a)); t.position.set(x, 0.1, 0.52); head.add(t); });
      const br = box(0.16, 0.03, 0.03, 0x0f172a); br.position.set(0, 0.13, 0.54); head.add(br);
    };
    const addScarf = color => {
      const sc = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 10, 22), M(color || 0x0ea5b7));
      sc.position.y = 0.48; sc.rotation.x = Math.PI / 2 - 0.25; g.add(sc);
    };
    if (outfit === 'school') {
      const pack = box(0.52, 0.62, 0.28, 0xef4444); pack.position.set(0, 0.12, -0.58); g.add(pack);
      const cap = cyl(0.26, 0.3, 0.16, 0x1e3a8a); cap.position.y = 0.52; head.add(cap);
      const brim = box(0.4, 0.04, 0.24, 0x1e3a8a); brim.position.set(0, 0.46, 0.42); head.add(brim);
    } else if (outfit === 'scientist') {
      const coat = cyl(0.6, 0.72, 0.85, 0xf8fafc); coat.position.y = -0.08; coat.scale.z = 0.92; g.add(coat);
      addGlasses();
    } else if (outfit === 'wizard') {
      const hat = cone(0.34, 0.78, 0x6d28d9); hat.position.set(0.05, 0.78, 0); hat.rotation.z = 0.14; head.add(hat);
      const brim = cyl(0.5, 0.5, 0.05, 0x6d28d9); brim.position.y = 0.42; head.add(brim);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), M(0xfacc15)); star.position.set(0.12, 0.82, 0.3); head.add(star);
    } else if (outfit === 'astronaut') {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 18), new THREE.MeshPhongMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.28, shininess: 90 }));
      helmet.position.y = 0.82; helmet.scale.setScalar(headScale); g.add(helmet);
      const pack = box(0.5, 0.66, 0.26, 0xcbd5e1); pack.position.set(0, 0.15, -0.58); g.add(pack);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.04), new THREE.MeshBasicMaterial({ color: 0xfde047 })); lamp.position.set(0, -0.02, 0.68); g.add(lamp);
    } else if (outfit === 'seasonal') {
      addScarf(0xdc2626);
      [-1, 1].forEach(side => { const em = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.055, 8, 18), M(0xdc2626)); em.position.set(0.5 * side, 0.12, 0); em.rotation.y = Math.PI / 2; head.add(em); });
    } else if (outfit === 'graduation') {
      const board = box(0.64, 0.07, 0.64, 0x111827); board.position.y = 0.54; board.rotation.y = 0.4; head.add(board);
      const tass = cyl(0.02, 0.02, 0.3, 0xfacc15); tass.position.set(0.3, 0.36, 0.18); head.add(tass);
    }
    if (accessories && accessories.glasses && outfit !== 'scientist') addGlasses();
    if (accessories && accessories.scarf && outfit !== 'seasonal') addScarf(0x0ea5b7);
    const aura = new THREE.Mesh(new THREE.SphereGeometry(1.05, 24, 18), new THREE.MeshBasicMaterial({ color: 0x00b8d9, transparent: true, opacity: 0.16 }));
    aura.visible = false; g.add(aura); parts.aura = aura;
    const ptsGeo = new THREE.BufferGeometry();
    const posArr = [];
    for (let i = 0; i < 90; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), rr = 1.15 + Math.random() * 0.5;
      posArr.push(rr * Math.sin(ph) * Math.cos(th), 0.45 + rr * Math.cos(ph) * 0.8, rr * Math.sin(ph) * Math.sin(th));
    }
    ptsGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    const sparkles = new THREE.Points(ptsGeo, new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.055, transparent: true, opacity: 0.95 }));
    sparkles.visible = false; g.add(sparkles); parts.sparkles = sparkles;
    const book = new THREE.Group();
    const cover = box(0.72, 0.07, 0.52, 0xb91c1c); book.add(cover);
    [-1, 1].forEach(side => { const pg = box(0.33, 0.05, 0.46, 0xffffff); pg.position.set(0.17 * side, 0.06, 0); pg.rotation.z = side * -0.14; book.add(pg); });
    book.position.set(0, -0.32, 0.78); book.rotation.x = -0.35; book.visible = false; g.add(book); parts.book = book;
    g.scale.setScalar(stage === 'baby' ? 0.78 : stage === 'adult' ? 1.12 : 0.95);
    return { group: g, parts };
  }
  async function initPetViewer(evolved) {
    const el = $('#pet3d');
    if (!el || !state.pet) return;
    const emoji = PET_FB[state.pet.type] || '🐾';
    try {
      if (!window.WebGLRenderingContext) throw new Error('no-webgl');
      if (state.pet.type === 'dragon' && window.SBDragonPet) {
        petThree = { mode: evolved ? 'evolve' : 'idle', until: Date.now() + (evolved ? 3000 : 0), raf: 0, renderer: {} };
        try {
          const handle = await window.SBDragonPet.mount(el, {
            stage: C.petStageForLevel(C.levelForXp(state.xp.total)),
            evolved: !!evolved,
            getState: () => ({ mode: petThree.mode, until: petThree.until, pet: state.pet })
          });
          if (handle && el.isConnected) { petThree.renderer = handle.renderer; petThree.dragon = true; return; }
        } catch (drErr) { console.warn('Dragon GLB viewer failed, using procedural pet:', drErr); }
        if (!el.isConnected) return;
      }
      await loadThree();
      if (!el.isConnected) return;
      const THREEglobal = window.THREE;
      if (!THREEglobal) throw new Error('three-missing');
      const renderer = new THREEglobal.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(el.clientWidth || 300, el.clientHeight || 300);
      el.innerHTML = '';
      el.appendChild(renderer.domElement);
      const scene = new THREEglobal.Scene();
      const camera = new THREEglobal.PerspectiveCamera(42, (el.clientWidth || 300) / (el.clientHeight || 300), 0.1, 100);
      camera.position.set(0, 1.15, 5.4); camera.lookAt(0, 0.55, 0);
      scene.add(new THREEglobal.AmbientLight(0xffffff, 0.85));
      const dir = new THREEglobal.DirectionalLight(0xffffff, 1.1); dir.position.set(3, 5, 4); scene.add(dir);
      const dir2 = new THREEglobal.DirectionalLight(0x67e8f9, 0.35); dir2.position.set(-4, 2, -2); scene.add(dir2);
      const ground = new THREEglobal.Mesh(new THREEglobal.CircleGeometry(1.15, 32), new THREEglobal.MeshBasicMaterial({ color: 0x00b8d9, transparent: true, opacity: 0.14 }));
      ground.rotation.x = -Math.PI / 2; ground.position.y = -0.72; scene.add(ground);
      const built = buildPetModel(state.pet.type, C.petStageForLevel(C.levelForXp(state.xp.total)), state.pet.outfit, state.pet.accessories);
      scene.add(built.group);
      petThree = { mode: evolved ? 'evolve' : 'idle', until: Date.now() + (evolved ? 3000 : 0), raf: 0, renderer, parts: built.parts, group: built.group };
      const clock = new THREEglobal.Clock();
      const tick = () => {
        if (!el.isConnected || !state || !state.xp) { cancelAnimationFrame(petThree.raf); try { renderer.dispose(); } catch (e) {} return; }
        petThree.raf = requestAnimationFrame(tick);
        const t = clock.getElapsedTime();
        const g = built.group, P = built.parts;
        let mode = petThree.mode;
        if (mode !== 'idle' && Date.now() > petThree.until) { mode = 'idle'; petThree.mode = 'idle'; }
        P.book.visible = mode === 'study';
        P.sparkles.visible = (mode === 'sparkles' || mode === 'evolve' || mode === 'legendary');
        P.aura.visible = (mode === 'aura' || mode === 'legendary');
        if (P.aura.visible) P.aura.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
        if (P.sparkles.visible) P.sparkles.rotation.y = t * 0.9;
        g.rotation.set(Math.sin(t * 0.9) * 0.03, Math.sin(t * 0.6) * 0.16, Math.sin(t * 1.3) * 0.03);
        g.position.y = Math.sin(t * 2) * 0.05;
        g.position.x = 0;
        if (P.head) P.head.rotation.set(0, 0, 0);
        if (P.wingL) P.wingL.rotation.z = 0.35 + Math.sin(t * 2) * 0.06;
        if (P.wingR) P.wingR.rotation.z = -0.35 - Math.sin(t * 2) * 0.06;
        /* Richer per-skill choreography (mirrors the Blender dragon clips):
           side-shuffles/spins, flip arcs, rear-up victory, hover, reading scan. */
        let squash = 1;
        if (mode === 'dance' || mode === 'legendary') {
          g.rotation.y = t * 3.2; g.position.x = Math.sin(t * 2.6) * 0.16;
          g.position.y = Math.abs(Math.sin(t * 5)) * 0.16;
          squash = 1 + Math.sin(t * 10.4) * 0.05;
          if (P.head) { P.head.rotation.z = Math.sin(t * 5.2) * 0.18; P.head.rotation.x = Math.sin(t * 5.2 + 0.7) * 0.12; }
          if (mode === 'legendary') { g.rotation.x = Math.sin(t * 2.2) * 0.30; g.position.y += Math.abs(Math.sin(t * 2.2)) * 0.30; }
        } else if (mode === 'jump') {
          const ph = Math.sin(t * 4.2);
          g.position.y = Math.abs(ph) * 0.36; g.rotation.x = ph * 0.45;
          squash = 1 - Math.max(0, -ph) * 0.08;
        } else if (mode === 'victory') {
          g.position.y = Math.abs(Math.sin(t * 4.2)) * 0.22;
          g.rotation.x = -0.38 + Math.sin(t * 4.2) * 0.10; g.rotation.y = Math.sin(t * 2.1) * 0.5;
          if (P.head) P.head.rotation.x = -0.35;
        } else if (mode === 'sparkles') {
          g.rotation.y = t * 4.4; g.position.y = Math.abs(Math.sin(t * 3.1)) * 0.28;
          squash = 1 + Math.sin(t * 6.2) * 0.04;
        } else if (mode === 'fly') {
          g.position.y = 0.72 + Math.sin(t * 3) * 0.12;
          g.rotation.x = -0.12 + Math.sin(t * 3) * 0.07;
          if (P.wingL) P.wingL.rotation.z = 0.35 + Math.sin(t * 11) * 0.75;
          if (P.wingR) P.wingR.rotation.z = -0.35 - Math.sin(t * 11) * 0.75;
        } else if (mode === 'aura') {
          g.rotation.y = Math.sin(t * 0.8) * 0.7; g.position.y = Math.sin(t * 1.6) * 0.06;
          squash = 1 + Math.sin(t * 1.6) * 0.03;
        } else if (mode === 'study') {
          g.position.y = 0;
          if (P.head) { P.head.rotation.x = 0.22 + Math.sin(t * 1.8) * 0.08; P.head.rotation.y = Math.sin(t * 1.6) * 0.35; }
        }
        if (mode === 'evolve') { const s = (petStageNowScale()) * (1 + Math.sin(t * 9) * 0.1); g.scale.setScalar(s); g.rotation.y = t * 4; }
        else g.scale.setScalar(petStageNowScale() * squash);
        const w = el.clientWidth || 300, h = el.clientHeight || 300;
        if (renderer.domElement.width !== Math.floor(w * Math.min(window.devicePixelRatio || 1, 2))) renderer.setSize(w, h);
        camera.aspect = w / h; camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      function petStageNowScale() { const stg = C.petStageForLevel(C.levelForXp(state.xp.total)); return stg === 'baby' ? 0.78 : stg === 'adult' ? 1.12 : 0.95; }
      tick();
    } catch (e) {
      if (el.isConnected) el.innerHTML = `<div class="pet-fallback">${emoji}</div><p class="micro">3D could not start on this device — your pet is still right here with you!</p>`;
    }
  }
  function vPet() {
    C.ensureLearningState(state);
    const lvl = C.levelForXp(state.xp.total);
    if (!state.pet) {
      return `<div class="panel"><h2>🐾 Choose your pet</h2>
        <p class="sub">Pick a study buddy. It grows as you earn XP from daily revision — it never gets sick, hungry or upset with you, and missing a day never hurts it.</p>
        <label style="max-width:320px">Name your pet<input type="text" id="petNameInput" maxlength="24" placeholder="e.g. Mochi" /></label>
        <div class="pet-grid" style="margin-top:14px">${C.PET_TYPES.map(tp => `<div class="panel pet-pick" style="margin:0;text-align:center">
          <div class="pet-pick-emoji">${PET_FB[tp]}</div><b>${PET_NAMES[tp]}</b><p class="sub" style="margin:4px 0 10px">${PET_PERSONALITY[tp]}</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="pet-select" data-type="${tp}">Choose ${PET_NAMES[tp]}</button></div>`).join('')}</div></div>`;
    }
    const pet = state.pet;
    const stageNow = C.petStageForLevel(lvl);
    const stageLabel = stageNow === 'adult' ? 'Fully Grown' : stageNow === 'growing' ? 'Growing' : 'Baby';
    let evolved = false;
    if (pet.stageSeen !== stageNow) { pet.stageSeen = stageNow; evolved = true; save(); }
    setTimeout(() => initPetViewer(evolved), 0);
    const xpCur = state.xp.total - C.xpForLevel(lvl);
    const xpSpan = Math.max(1, C.xpForLevel(lvl + 1) - C.xpForLevel(lvl));
    const nextSkillDef = C.SKILL_DEFS.find(s => s.unlockLevel > lvl);
    return `
    ${evolved ? `<div class="panel"><h2>✨ ${esc(pet.name)} has evolved!</h2><p class="sub" style="margin:0">Your pet is now ${esc(stageLabel)} (Level ${lvl}). No XP was lost — evolution is pure celebration.</p></div>` : ''}
    <div class="panel">
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
        <div><h2 style="margin:0 0 4px">${esc(pet.name)} <span class="chip low">${esc(PET_NAMES[pet.type] || pet.type)}</span> <span class="chip">${esc(stageLabel)}</span></h2>
        <p class="sub" style="margin:0">Level ${lvl} · ${state.xp.total} XP ${nextSkillDef ? '· Next unlock: ' + esc(nextSkillDef.name) + ' at Lv ' + nextSkillDef.unlockLevel : '· All skills unlocked!'}</p></div>
        <div class="syl-actions"><input type="text" id="petRenameInput" maxlength="24" value="${esc(pet.name)}" aria-label="Pet name" style="width:160px" />
        <button type="button" class="btn btn-ghost btn-sm" data-action="pet-rename">Rename</button></div>
      </div>
      <div class="pet3d" id="pet3d" aria-label="3D preview of ${esc(pet.name)}"><div class="pet-fallback">${PET_FB[pet.type] || '🐾'}</div></div>
      <div class="progress" style="margin:10px 0 4px"><span style="width:${Math.round(xpCur / xpSpan * 100)}%"></span></div>
      <small style="color:var(--muted)">${xpCur} / ${xpSpan} XP to Level ${lvl + 1}</small>
      <h2 style="margin:18px 0 8px">Skills & animations</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${C.SKILL_DEFS.map(s => {
        const un = lvl >= s.unlockLevel;
        return `<button type="button" class="btn ${un ? 'btn-primary' : 'btn-ghost'} btn-sm" data-action="pet-anim" data-anim="${s.id}" ${un ? '' : 'disabled'} title="${un ? esc(s.name) : 'Unlocks at Level ' + s.unlockLevel}">${un ? '▶' : '🔒'} ${esc(s.name)}${un ? '' : ' · Lv ' + s.unlockLevel}</button>`;
      }).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button type="button" class="btn btn-ghost btn-sm" data-action="pet-accessory" data-acc="glasses" ${lvl >= 2 ? '' : 'disabled'}>👓 Glasses ${pet.accessories && pet.accessories.glasses ? '(on)' : '(off)'}${lvl >= 2 ? '' : ' · Lv 2'}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="pet-accessory" data-acc="scarf" ${lvl >= 4 ? '' : 'disabled'}>🧣 Scarf ${pet.accessories && pet.accessories.scarf ? '(on)' : '(off)'}${lvl >= 4 ? '' : ' · Lv 4'}</button>
      </div>
    </div>
    <div class="panel"><h2>👒 Outfits</h2>
      <div class="pet-grid">${C.OUTFIT_DEFS.map(o => {
        const un = C.outfitUnlocked(state, o.id);
        const cur = pet.outfit === o.id;
        return `<div class="panel pet-outfit" style="margin:0"><b>${esc(o.name)}</b>
          <p class="sub" style="margin:4px 0 10px">${un ? (cur ? 'Equipped' : 'Unlocked') : 'Unlocks at Level ' + o.unlockLevel}</p>
          <button type="button" class="btn ${cur ? 'btn-ghost' : 'btn-primary'} btn-sm" data-action="pet-outfit" data-id="${o.id}" ${un && !cur ? '' : 'disabled'}>${cur ? 'Equipped ✓' : un ? 'Equip' : '🔒 Lv ' + o.unlockLevel}</button></div>`;
      }).join('')}</div>
    </div>
    ${achievementsPanelHtml()}`;
  }

  /* ---------- Textbook Library (authorized NIE publications) ---------- */
  function textbookViewer(book) {
    if (book.status === 'available') setTimeout(() => initPdfViewer(book), 0);
    return `
    <div class="panel doc-viewer">
      <div class="doc-toolbar">
        <div>
          <button type="button" class="btn btn-ghost btn-sm" data-action="tb-back">← ${esc(t('textbookLibrary'))}</button>
          <h2 style="margin-top:12px">📖 ${esc(book.title)}</h2>
          <p class="sub" style="margin:4px 0 0">${esc(book.subject)} · ${esc(book.levelLabel)} · ${esc(book.grade)} · ${esc(book.language)}${book.pages ? ' · ' + book.pages + ' pages' : ''}</p>
        </div>
        <div class="syl-actions">
          ${book.status === 'available' ? `<a class="btn btn-primary btn-sm" href="${esc(book.file)}" download>⬇ Download</a>
          <a class="btn btn-ghost btn-sm" href="${esc(book.file)}" target="_blank" rel="noopener">Open in new tab ↗</a>` : ''}
          <a class="btn btn-ghost btn-sm" href="${esc(book.sourceUrl)}" target="_blank" rel="noopener">Official source ↗</a>
        </div>
      </div>
      ${book.status === 'available' ? `<div class="doc-controls" style="margin-bottom:12px">
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-prev" aria-label="Previous page">‹ Prev</button>
        <label style="margin:0">Page <input class="doc-page-input" id="docPageInput" type="number" min="1" value="1" aria-label="Page number" /></label>
        <button type="button" class="btn btn-primary btn-sm" data-action="doc-page-go">Go</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-next" aria-label="Next page">Next ›</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-zoom-out" aria-label="Zoom out">−</button>
        <span id="docZoomLabel" class="micro" style="margin:0;min-width:44px;text-align:center">100%</span>
        <button type="button" class="btn btn-ghost btn-sm" data-action="doc-zoom-in" aria-label="Zoom in">+</button>
        <span id="docPageInfo" class="micro" style="margin:0"></span>
      </div>
      <div class="doc-pages" id="docPages" tabindex="0" aria-label="${esc(book.title)} pages"><p class="micro">Loading document…</p></div>
      <p class="micro">Scroll through all pages, zoom with − / +, or jump to a page number.</p>`
      : '<p class="empty">Textbook not yet available.</p>'}
    </div>`;
  }
  function vTextbooks() {
    const books = (window.SB_Textbooks && Array.isArray(SB_Textbooks.books)) ? SB_Textbooks.books : [];
    if (openBookId) {
      const book = books.find(b => b.id === openBookId);
      if (book) return textbookViewer(book);
      openBookId = null;
    }
    /* Central grade context (Phase E): the library grade filter pre-syncs with
       state.profile.grade until the user manually overrides it this session.
       Matching goes through C.gradeIncludes — the only grade-matching rule —
       so shared "12-13" books count for both 12 and 13. */
    if (!tbGradeFTouched) {
      const egGrade = C.effectiveGrade(state).grade;
      /* The select's option values are the books' display strings ("Grade 13",
         "Grades 12–13") — resolve the central grade to a matching option so
         gradeIncludes (which tolerates display encodings) still matches. */
      const gset = [...new Set(books.map(b => b.grade))];
      tbGradeF = egGrade ? (gset.find(g => C.gradeIncludes(g, egGrade)) || 'ALL') : 'ALL';
    }
    const filtered = books.filter(b =>
      (tbLevelF === 'ALL' || b.level === tbLevelF) &&
      (tbSubjectF === 'ALL' || b.subject === tbSubjectF) &&
      (tbLangF === 'ALL' || b.language === tbLangF) &&
      (tbGradeF === 'ALL' || C.gradeIncludes(b.grade, tbGradeF)));
    const subjects = [...new Set(books.map(b => b.subject))];
    const grades = [...new Set(books.map(b => b.grade))];
    const sel = (id, val, opts, label) => `<label style="flex:1 1 160px;margin:0">${label}<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${val === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    return `
    <section class="panel photo-band photo-reading">
      <span class="eyebrow" style="color:var(--brand2);text-transform:uppercase;letter-spacing:.14em;font-size:.7rem;font-weight:800">Learning materials</span>
      <h2 style="margin:8px 0 6px">📖 ${esc(t('textbookLibrary'))}</h2>
      <p class="sub" style="max-width:620px;margin-bottom:0">Find educational books and learning materials for your subjects.${(() => {
        const eg = C.effectiveGrade(state).grade;
        if (eg && !tbGradeFTouched && !books.some(b => C.gradeIncludes(b.grade, eg))) return ` <span class="chip warn">No verified Grade ${esc(eg)} books in this library yet — showing all grades honestly.</span>`;
        return '';
      })()}</p>
    </section>
    <div class="panel">
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        ${sel('tbfLevel', tbLevelF, [['ALL', 'All levels'], ['OL', 'O/L'], ['AL', 'A/L']], 'Level')}
        ${sel('tbfSubject', tbSubjectF, [['ALL', 'All subjects'], ...subjects.map(s => [s, s])], 'Subject')}
        ${sel('tbfGrade', tbGradeF, [['ALL', 'All grades'], ...grades.map(g => [g, g])], 'Grade')}
        ${sel('tbfLang', tbLangF, [['ALL', 'All languages'], ['English', 'English'], ['සිංහල', 'සිංහල'], ['தமிழ்', 'தமிழ்']], 'Language')}
      </div>
    </div>
    ${filtered.length ? `<div class="syl-grid">${filtered.map(book => `
      <article class="panel syl-card">
        <div class="tb-cover" style="background:linear-gradient(150deg, ${esc(book.color || '#1769D2')}, var(--bg2))">
          <span class="tb-cover-fb">${esc(book.fb || '📖')}</span><span class="chip ${book.status === 'available' ? 'low' : 'high'}">${book.status === 'available' ? 'Available' : 'Not yet available'}</span>
        </div>
        <div class="syl-card-body">
          <h2 style="margin-bottom:4px">${esc(book.title)}</h2>
          <p class="sub" style="margin-bottom:0">${esc(book.kind)} · ${esc(book.pages || '')}${book.pages ? ' pages' : ''}</p>
          <dl class="syl-meta">
            <div><dt>Subject</dt><dd>${esc(book.subject)}</dd></div>
            <div><dt>Level · Grade</dt><dd>${esc(book.levelLabel)} · ${esc(book.grade)}</dd></div>
            <div><dt>Publisher</dt><dd>${esc(book.publisher)}</dd></div>
            <div><dt>Language · Year</dt><dd>${esc(book.language)} · ${book.year || '—'}</dd></div>
          </dl>
          <div class="syl-actions">
            ${book.status === 'available'
              ? `<button type="button" class="btn btn-primary btn-sm" data-action="tb-open" data-id="${esc(book.id)}">Read Online</button>
                 <a class="btn btn-ghost btn-sm" href="${esc(book.file)}" download>⬇ Download</a>
                 ${saveBtnHtml('textbook:' + book.id, 'textbook', book.id, book.title, book.subject, book.file, book.sourceUrl)}`
              : '<span class="micro" style="margin:0">Textbook not yet available.</span>'}
            <a class="btn btn-ghost btn-sm" href="${esc(book.sourceUrl)}" target="_blank" rel="noopener">Details / source ↗</a>
          </div>
        </div>
      </article>`).join('')}</div>`
      : '<div class="panel"><p class="empty">Textbook not yet available.</p><p class="sub">No authorized textbook matches these filters yet. New NIE publications are added here only after verification.</p></div>'}
    ${(() => {
      const normName = s => String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
      const covLevel = (tbLevelF === 'OL' || tbLevelF === 'AL') ? tbLevelF : null;
      const covCats = window.SB_Curriculum ? SB_Curriculum.ALL.filter(s => !covLevel || s.level === covLevel) : [];
      const bookGrades = b => (String(b.grade || '').match(/1[0-9]/g) || []).map(Number);
      const countFor = (cat, g) => books.filter(b => {
        if (b.level !== cat.level) return false;
        const nameHit = normName(b.subject) === normName(cat.name)
          || (cat.id === 'ict-al' && normName(b.subject) === 'information and communication technology')
          || (cat.id === 'ict' && normName(b.subject) === 'information and communication technology');
        return nameHit && bookGrades(b).includes(g);
      }).length;
      if (!covCats.length) return '';
      return `<div class="panel">
        <h3 style="margin:0 0 4px">📚 ${esc(t('textbookCoverage'))}</h3>
        <p class="micro" style="margin:0 0 10px">Every registered subject stays visible; grades without a verified NIE book are honestly marked “${esc(t('notYetAvailable'))}”.</p>
        <div class="tb-cov-grid">${covCats.map(cat => {
          const cells = (cat.grades || (cat.level === 'OL' ? [9, 10, 11] : [12, 13])).map(g => { const n = countFor(cat, g); return n ? `<span class="chip low">G${g}: ${n}</span>` : `<span class="chip">G${g}: ${esc(t('notYetAvailable'))}</span>`; }).join(' ');
          return `<div class="tb-cov-row"><b>${esc(SB_Curriculum.displayName(cat, state.settings.lang))}</b><span>${cells}</span></div>`;
        }).join('')}</div>
      </div>`;
    })()}
    <p class="micro" style="margin-top:10px">All books here are official National Institute of Education publications, preserved unmodified. Textbooks are learning material — syllabuses (in the Syllabus Library) describe what to learn.</p>`;
  }
  function achievementsPanelHtml() {
    return `<div class="panel"><h2>🏆 ${esc(t('achievements'))}</h2>
      <div class="pet-grid">${C.ACHIEVEMENT_DEFS.map(a => {
        const got = state.achievements[a.id];
        return `<div class="panel pet-outfit" style="margin:0"><b>${got ? '🏅' : '🔒'} ${esc(a.name)}</b>
          <p class="sub" style="margin:4px 0 0">${esc(a.desc)}${got ? '<br>Earned ' + esc(got.date || '') : ''}</p></div>`;
      }).join('')}</div>
    </div>`;
  }
  function vAchievements() {
    C.ensureLearningState(state);
    const lvl = C.levelForXp(state.xp.total);
    return `<div class="panel photo-band photo-night"><h2 style="margin-top:0">🏆 ${esc(t('achievements'))}</h2>
      <p class="sub" style="margin-bottom:8px">Badges you earn from real study activity — daily revision, streaks and growing with your pet. Missing a day never takes anything away.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="chip low">Level ${lvl}</span><span class="chip warn">${state.xp.total} XP</span><span class="chip">${Object.keys(state.achievements).length}/${C.ACHIEVEMENT_DEFS.length} earned</span></div></div>
    ${achievementsPanelHtml()}
    <div class="panel"><button type="button" class="btn btn-primary btn-sm" data-nav="daily">⚡ Continue daily revision →</button>
    <button type="button" class="btn btn-ghost btn-sm" data-nav="pet" style="margin-left:8px">🐾 Visit your pet</button></div>`;
  }

  function vTasks() {
    const editing = state.tasks.find(x => x.id === editingTaskId);
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + calOffset);
    const y = base.getFullYear(), m = base.getMonth();
    const monthName = base.toLocaleDateString(state.settings.lang === 'si' ? 'si-LK' : state.settings.lang === 'ta' ? 'ta-LK' : 'en-GB', { month: 'long', year: 'numeric' });
    const firstDow = new Date(y, m, 1).getDay(), daysInMonth = new Date(y, m + 1, 0).getDate(), daysInPrev = new Date(y, m, 0).getDate();
    const byDay = {}; state.tasks.forEach(x => { if (x.due) (byDay[x.due] = byDay[x.due] || []).push(x); });
    let cells = '';
    for (let i = firstDow - 1; i >= 0; i--) { const d = new Date(y, m - 1, daysInPrev - i); cells += `<div class="cal-day outside">${d.getDate()}</div>`; }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dots = (byDay[iso] || []).slice(0, 3).map(() => '<i></i>').join('');
      cells += `<button type="button" class="cal-day ${iso === todayISO() ? 'today' : ''} ${iso === selectedDay ? 'selected' : ''}" data-action="cal-day" data-day="${iso}">${d}<span class="dots">${dots}</span></button>`;
    }
    for (let d = 1; d <= 42 - (firstDow + daysInMonth); d++) cells += `<div class="cal-day outside">${d}</div>`;
    let list = [...state.tasks].filter(x => !taskSubjectFilter || x.subjectId === taskSubjectFilter);
    if (selectedDay) list = list.filter(x => x.due === selectedDay);
    list.sort((a, b) => (a.done - b.done) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
    return `
    ${logWorkHtml()}
    <div class="panel" id="taskFormPanel"><h2>📅 ${esc(t('tasks'))}</h2><p class="sub">${editing ? '✏️ ' + esc(t('edit')) : esc(t('addTask'))} · ${esc(t('subject'))}:</p>
      <form id="taskForm" class="inline-form">
        <input type="hidden" name="editId" value="${editing ? editing.id : ''}" />
        <label>${esc(t('taskTitle'))}<input type="text" name="title" required placeholder="Finish worksheet…" value="${editing ? esc(editing.title) : ''}" /></label>
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions(editing ? editing.subjectId : '')}</select></label>
        <label>${esc(t('dueDate'))}<input type="date" name="due" value="${editing ? esc(editing.due || '') : ''}" /></label>
        <label>${esc(t('dueTime'))}<input type="time" name="dueTime" value="${editing ? esc(editing.dueTime || '') : ''}" /></label>
        <label>${esc(t('priority'))}<select name="priority"><option value="high" ${editing && editing.priority === 'high' ? 'selected' : ''}>${esc(t('high'))}</option><option value="medium" ${!editing || editing.priority === 'medium' ? 'selected' : ''}>${esc(t('medium'))}</option><option value="low" ${editing && editing.priority === 'low' ? 'selected' : ''}>${esc(t('low'))}</option></select></label>
        <label style="flex-direction:row;align-items:center;gap:8px;flex:0 1 auto"><input type="checkbox" class="check" name="noDeadline" ${!editing || !editing.due ? 'checked' : ''} /> ${esc(t('deadlineNone'))}</label>
        <label>🔁 Repeat<select name="recur">${[['never', 'Once only'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month']].map(([v, l]) => `<option value="${v}" ${((editing && editing.recur) || 'never') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Est. minutes<input type="number" name="estMinutes" min="1" max="600" placeholder="45" value="${editing && editing.estMinutes ? esc(editing.estMinutes) : ''}" /></label>
        <button class="btn btn-primary" type="submit">${editing ? esc(t('save')) : '+ ' + esc(t('addTask'))}</button>
        ${editing ? '<button type="button" class="btn btn-ghost" data-action="task-edit-cancel">✕</button>' : ''}
      </form>
      <label style="max-width:260px">${esc(t('all'))}<select id="taskSubjectFilter"><option value="">${esc(t('all'))}</option>${state.subjects.map(s => `<option value="${s.id}" ${s.id === taskSubjectFilter ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    </div>
    <div class="grid-2">
      <div class="panel" id="calPanel"><div class="cal-head"><button type="button" class="icon-btn" data-action="cal-prev">‹</button><b>${esc(monthName)}</b><button type="button" class="icon-btn" data-action="cal-next">›</button></div>
        <div class="cal-grid">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="cal-dow">${d}</div>`).join('')}${cells}</div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="cal-today" style="margin-top:12px">${esc(t('todayTasks'))}</button>
        ${selectedDay ? `<button type="button" class="btn btn-ghost btn-sm" data-action="cal-clear">✕ ${esc(selectedDay)}</button>` : ''}</div>
      <div class="panel" id="taskListPanel"><h2>${selectedDay ? esc(selectedDay) : '📌 ' + esc(t('all'))}</h2><p class="sub">${list.filter(x => !x.done).length} open</p>
        ${list.length ? list.map(taskItem).join('') : `<p class="empty">${esc(t('noTasks'))}</p>`}</div>
    </div>`;
  }

  function mySubjectsHtml() {
    const q = mySearchQ.trim().toLowerCase();
    const topicVisible = tp => {
      const st = C.topicStatus(tp);
      if (myFilter === 'completed' && st !== 'completed') return false;
      if (myFilter === 'inprogress' && st !== 'learning') return false;
      if (myFilter === 'remaining' && !(st === 'not-started' || st === 'needs-revision')) return false;
      if (q && !String(tp.title || '').toLowerCase().includes(q)) return false;
      return true;
    };
    const active = state.subjects.filter(s => !s.deselected);
    const html = active.map(s => {
      const p = C.syllabusProgress(state, s.id);
      const units = state.syllabus.filter(u => u.subjectId === s.id);
      const allTopics = units.flatMap(u => u.topics || []);
      const comp = allTopics.filter(x => C.topicStatus(x) === 'completed').length;
      const inp = allTopics.filter(x => C.topicStatus(x) === 'learning').length;
      const rem = Math.max(0, allTopics.length - comp - inp);
      // Hub sync: when this personal subject links to a catalogue subject,
      // the headline is the SAME combined progress the Hub shows (official
      // syllabus first), and the official topics render below — one tick
      // state (officialProgress) shared by both views.
      const cat = catalogueForPersonal(s);
      const prog = cat ? C.subjectProgressSummary(state, cat.id, officialStructFor(cat.id), s.id) : null;
      const head = prog ? prog.headline : null;
      const dispPct = head ? head.pct : p.pct;
      const dispComp = head ? head.completed : comp;
      const dispInp = head ? head.inProgress : inp;
      const dispRem = head ? head.remaining : rem;
      return `<div class="panel"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px"><h2><span class="pill-dot" style="background:${esc(s.color)}"></span>${esc(s.name)}${cat ? ' <span class="chip low" title="Synced with the Curriculum Hub">🔗 Hub synced</span>' : ''}</h2>
        <span><span class="chip">${dispPct}% ${esc(t('progress'))}</span> <span class="chip low">✓ ${dispComp}</span> <span class="chip warn">◐ ${dispInp}</span> <span class="chip">${dispRem} left</span> <button type="button" class="icon-btn" data-action="subject-deselect" data-id="${s.id}" title="Remove from My Syllabus (progress is kept)">− Remove</button> <button type="button" class="icon-btn" data-action="subject-del" data-id="${s.id}">🗑 ${esc(t('delete'))}</button></span></div>
        <div class="progress" style="margin:12px 0 8px"><span style="width:${dispPct}%"></span></div>
        ${cat && prog && prog.hasOfficial ? `<p class="micro" style="margin:0 0 10px">🔗 Synced with Curriculum Hub — ticks here update the Hub and vice-versa${prog.showPersonalFraction ? ` · your personal topics: ${prog.personal.completed}/${prog.personal.total} done` : ''}</p>` : ''}
        ${units.length ? units.map(u => {
          const vis = (u.topics || []).filter(topicVisible);
          if ((myFilter !== 'all' || q) && !vis.length) return '';
          return `<b>${esc(u.title)}</b> <button type="button" class="icon-btn" data-action="unit-del" data-id="${u.id}">🗑</button>
          ${(vis.length ? vis : (u.topics || [])).map(tp => `<div class="item ${tp.done ? 'done' : ''}" style="margin-top:8px"><input type="checkbox" class="check" data-change-topic="${tp.id}" data-unit="${u.id}" ${tp.done ? 'checked' : ''} /><span class="grow title">${esc(tp.title)}</span><span class="chip">${C.topicStatus(tp) === 'completed' ? '☑ Completed' : C.topicStatus(tp) === 'learning' ? '◐ In Progress' : '☐ Not Started'}</span><button type="button" class="icon-btn" data-action="topic-del" data-unit="${u.id}" data-id="${tp.id}">🗑</button></div>`).join('') || '<p class="sub">No topics match.</p>'}`;
        }).join('') : '<p class="sub">Add a unit above to start tracking this subject.</p>'}
        ${cat ? officialHtmlFor(cat.id) : ''}
      </div>`;
    }).join('') || '<div class="panel"><p class="empty">No subjects in My Syllabus yet — add one above, or pick subjects in the Curriculum Hub.</p></div>';
    const deselected = state.subjects.filter(s => s.deselected);
    const deHtml = deselected.length ? `<div class="panel"><h2>Removed from My Syllabus</h2><p class="sub">Your progress on these is preserved — add a subject back anytime.</p>${deselected.map(s => `<div class="item"><span class="pill-dot" style="background:${esc(s.color)}"></span><span class="grow">${esc(s.name)}</span><button type="button" class="btn btn-ghost btn-sm" data-action="subject-reactivate" data-id="${s.id}">Add back</button></div>`).join('')}</div>` : '';
    return html + deHtml;
  }
  function vSyllabus() {
    const unitOpts = state.syllabus.map(u => `<option value="${u.id}">${esc(subj(u.subjectId))} — ${esc(u.title)}</option>`).join('');
    let lastStudiedTopic = null;
    state.syllabus.forEach(u => (u.topics || []).forEach(tp => { if (tp.lastStudied && (!lastStudiedTopic || tp.lastStudied > lastStudiedTopic.tp.lastStudied)) lastStudiedTopic = { tp, u }; }));
    return `
    <div class="panel" id="subjectsPanel"><h2>📚 ${esc(t('mySyllabus'))}</h2><p class="sub">Only your selected subjects live here — synced with the Curriculum Hub: official topics and ticks are shared between both views. Removing a subject keeps all its progress safe.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">
        <label style="flex:1 1 220px;margin:0">🔍 <input type="search" id="mySearch" value="${esc(mySearchQ)}" placeholder="Search topics…" aria-label="Search topics" /></label>
        ${[['all', 'All'], ['completed', '☑ Completed'], ['inprogress', '◐ In Progress'], ['remaining', '☐ Remaining']].map(([v, l]) => `<button type="button" class="chip ${myFilter === v ? 'warn' : ''}" data-action="my-filter" data-val="${v}" style="cursor:pointer;border:1px solid var(--border)">${l}</button>`).join('')}
      </div>
      ${lastStudiedTopic ? `<p class="micro" style="margin-top:0">▶ Continue from: <b>${esc(lastStudiedTopic.u.title)} — ${esc(lastStudiedTopic.tp.title)}</b> <span>(${esc(lastStudiedTopic.tp.lastStudied)})</span></p>` : ''}
      <h2 style="font-size:1rem;margin-top:0">🎨 ${esc(t('addSubject'))}</h2>
      <form id="subjectForm" class="inline-form">
        <label>${esc(t('subjectName'))}<input type="text" name="name" required placeholder="History" /></label>
        <label style="max-width:110px">Color<input type="color" name="color" value="#22d3ee" /></label>
        <button class="btn btn-primary" type="submit">+ ${esc(t('addSubject'))}</button>
      </form>
      <form id="unitForm" class="inline-form">
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
        <label>${esc(t('unitTitle'))}<input type="text" name="title" required placeholder="Chapter 1 — Cells" /></label>
        <button class="btn btn-ghost" type="submit">+ ${esc(t('addUnit'))}</button>
      </form>
      ${state.syllabus.length ? `<form id="topicForm" class="inline-form"><label>${esc(t('addUnit'))}<select name="unitId">${unitOpts}</select></label><label>${esc(t('topicTitle'))}<input type="text" name="title" required placeholder="Mitochondria" /></label><button class="btn btn-ghost" type="submit">+ ${esc(t('addTopic'))}</button></form>` : ''}
    </div>
    <div id="mySubjectsList">${mySubjectsHtml()}</div>`;
  }

  const notesListHtml = () => {
    const q = noteQuery.toLowerCase();
    const list = [...state.notes]
      .filter(n => !q || (n.title + ' ' + n.body + ' ' + (n.tags || '')).toLowerCase().includes(q))
      .sort((a, b) => (b.pinned - a.pinned) || String(b.updatedAt).localeCompare(String(a.updatedAt)));
    if (!list.length) return `<p class="empty">${q ? 'No notes match “' + esc(noteQuery) + '”.' : 'No notes yet — write your first one above!'}</p>`;
    return `<div class="grid-2">${list.map(n => `
      <article class="panel note-card" style="margin:0">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h2>${n.pinned ? '📌 ' : ''}${esc(n.title)}</h2>
        <span><span class="tag"><span class="pill-dot" style="background:${subjColor(n.subjectId)}"></span>${esc(subj(n.subjectId))}</span></span></div>
        <p>${esc(n.body.length > 320 ? n.body.slice(0, 320) + '…' : n.body)}</p>
        <div>${(n.tags || '').split(',').map(x => x.trim()).filter(Boolean).map(x => `<span class="tag">#${esc(x)}</span>`).join('')}</div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button type="button" class="icon-btn" data-action="note-pin" data-id="${n.id}">${n.pinned ? '📌 Unpin' : '📌 Pin'}</button>
          <button type="button" class="icon-btn" data-action="note-edit" data-id="${n.id}">✏️ ${esc(t('edit'))}</button>
          <button type="button" class="icon-btn" data-action="note-del" data-id="${n.id}">🗑 ${esc(t('delete'))}</button>
        </div></article>`).join('')}</div>`;
  };

  function vNotes() {
    const editing = state.notes.find(n => n.id === editingNoteId);
    return `
    <div class="panel" id="labPanel"><h2>🧪 AI Study Lab — ${esc(t('makeCards'))} / ${esc(t('summarise'))}</h2>
      <p class="sub">Paste any textbook text. “${esc(t('summarise'))}” picks the key sentences; “${esc(t('makeCards'))}” turns “X is Y” sentences into flashcards automatically.</p>
      <form id="labForm">
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
        <label style="margin-top:10px">Text<textarea name="text" rows="5" required placeholder="Photosynthesis is the process by which plants make food. Chlorophyll is the green pigment in leaves…"></textarea></label>
        <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
          <button class="btn btn-ghost" type="submit" name="labAction" value="summarise">✨ ${esc(t('summarise'))}</button>
          <button class="btn btn-primary" type="submit" name="labAction" value="cards">🔁 ${esc(t('makeCards'))}</button>
        </div></form>
      ${labResult ? `<div class="item" style="margin-top:16px"><div class="grow">${labResult}</div></div>` : ''}
    </div>
    <div class="panel"><h2>${editing ? '✏️ ' + esc(t('edit')) : '📝 ' + esc(t('newNote'))}</h2>
      <form id="noteForm" class="inline-form">
        <input type="hidden" name="editId" value="${editing ? editing.id : ''}" />
        <label>${esc(t('noteTitle'))}<input type="text" name="title" required value="${editing ? esc(editing.title) : ''}" placeholder="Photosynthesis" /></label>
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions(editing ? editing.subjectId : '')}</select></label>
        <label>${esc(t('tags'))}<input type="text" name="tags" value="${editing ? esc(editing.tags || '') : ''}" placeholder="biology, exam" /></label>
        <label style="flex-basis:100%">${esc(t('noteBody'))}<textarea name="body" rows="4" required>${editing ? esc(editing.body) : ''}</textarea></label>
        <button class="btn btn-primary" type="submit">${esc(t('save'))}</button>
        ${editing ? '<button type="button" class="btn btn-ghost" data-action="note-cancel">Cancel</button>' : ''}
      </form>
      <label style="max-width:340px;margin-top:6px">🔍 <input type="search" id="noteSearch" placeholder="${esc(t('search'))}" value="${esc(noteQuery)}" /></label>
    </div>
    <div id="notesList">${notesListHtml()}</div>`;
  }

  function vTutor() {
    return `
    <div class="panel"><h2>🤖 ${esc(t('tutor'))}</h2><p class="sub">${esc(t('tutorHint'))}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        ${['Explain photosynthesis', 'Summarise my quadratic note', 'How do I remember things better?', 'Explain Newton’s laws', 'Help me calm my exam nerves'].map(q => `<button type="button" class="btn btn-ghost btn-sm" data-action="tutor-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}
      </div>
      <div class="chat" id="chatBox">${chat.map(m => `<div class="msg ${m.role}">${esc(m.text)}</div>`).join('')}</div>
      ${lastFailedQ ? `<button type="button" class="btn btn-ghost btn-sm" style="margin-bottom:12px" data-action="tutor-retry">↻ Retry last question</button>` : ''}
      <form id="tutorForm" class="inline-form" style="margin:0">
        <label style="flex:1"><input type="text" name="q" required placeholder="Ask your tutor…" autocomplete="off" /></label>
        <button class="btn btn-primary" type="submit">${esc(t('ask'))} →</button>
      </form>
      <p class="micro">Built-in tutor covers Maths · Biology · Physics · Chemistry · ICT (offline), answers from your notes & flashcards, and solves simple % / speed questions. For any other question, add an optional free Cloud AI key in Settings → AI Tutor.</p>
    </div>`;
  }

  function vExams() {
    const today = todayISO();
    const exams = [...state.exams].sort((a, b) => a.date.localeCompare(b.date));
    let quizHtml = '';
    if (quiz && quiz.questions.length) {
      const q = quiz.questions[quiz.idx];
      quizHtml = `<div class="panel"><h2>📝 ${esc(t('question'))} ${quiz.idx + 1}/${quiz.questions.length}</h2>
        <p style="font-size:1.08rem;margin:12px 0 16px">${esc(q.question)}</p>
        ${q.options.map((op, i) => `<button type="button" class="quiz-opt ${quiz.picked !== null ? (i === q.answer ? 'right' : i === quiz.picked ? 'wrong' : '') : ''}" data-action="quiz-answer" data-idx="${i}" ${quiz.picked !== null ? 'disabled' : ''}>${String.fromCharCode(65 + i)}. ${esc(op)}</button>`).join('')}
        ${quiz.picked !== null ? `<p>${quiz.picked === q.answer ? '✅ ' + esc(t('correct')) : '❌ ' + esc(t('wrong')) + ' — ' + esc(q.correct)}</p>
          <button type="button" class="btn btn-primary" data-action="quiz-next" style="margin-top:12px">${quiz.idx + 1 >= quiz.questions.length ? '🏁 ' + esc(t('finish')) : 'Next →'}</button>` : ''}
        <button type="button" class="btn btn-ghost btn-sm" data-action="quiz-quit" style="margin-left:8px">${esc(t('cancel'))}</button></div>`;
    }
    return `${quizHtml}
    <div class="panel"><h2>🏁 ${esc(t('startQuiz'))}</h2><p class="sub">Quizzes are auto-built from your flashcards. Wrong answers are saved to the Mistake Bank.</p>
      <form id="quizStartForm" class="inline-form">
        <label>${esc(t('subject'))}<select name="subjectId"><option value="">${esc(t('all'))}</option>${subjectOptions('')}</select></label>
        <label>${esc(t('quizCount'))}<input type="number" name="count" min="1" max="20" value="5" /></label>
        <button class="btn btn-primary" type="submit">▶ ${esc(t('startQuiz'))}</button>
      </form></div>
    <div class="panel"><h2>📝 ${esc(t('exams'))}</h2><p class="sub">${esc(t('addExam'))}</p>
      <form id="examForm" class="inline-form">
        <label>${esc(t('examTitle'))}<input type="text" name="title" required placeholder="Maths Term Test" /></label>
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
        <label>${esc(t('examDate'))}<input type="date" name="date" required value="${todayISO()}" /></label>
        <label>${esc(t('notes'))}<input type="text" name="notes" placeholder="Chapters 1–3" /></label>
        <button class="btn btn-primary" type="submit">+ ${esc(t('addExam'))}</button>
      </form>
      ${exams.length ? exams.map(e => { const d = Math.ceil((new Date(e.date) - new Date(today)) / 864e5); return `<div class="item"><div class="grow"><b>${esc(e.title)}</b><small>${esc(e.date)} · ${esc(subj(e.subjectId))}${e.notes ? ' · ' + esc(e.notes) : ''}</small></div><span class="chip ${d < 0 ? 'high' : d <= 7 ? '' : 'low'}">${d < 0 ? Math.abs(d) + 'd ago' : d + ' ' + esc(t('daysLeft'))}</span><button type="button" class="icon-btn" data-action="exam-del" data-id="${e.id}">🗑</button></div>`; }).join('') : '<p class="empty">No exams yet. Add your next exam above!</p>'}
    </div>`;
  }

  function vMistakes() {
    const open = state.mistakes.filter(m => m.status === 'open').length;
    return `
    <div class="cards-row" style="grid-template-columns:1fr 1fr">
      <div class="stat-card"><small>🎯 ${esc(t('openMistakes'))}</small><span class="big">${open}</span></div>
      <div class="stat-card"><small>✅ Reviewed</small><span class="big">${state.mistakes.length - open}</span></div>
    </div>
    <div class="panel"><h2>🎯 ${esc(t('addMistake'))}</h2><p class="sub">Every mistake you log here becomes a revision priority.</p>
      <form id="mistakeForm" class="inline-form">
        <label>${esc(t('mistakeQ'))}<input type="text" name="question" required /></label>
        <label>${esc(t('correctA'))}<input type="text" name="correct" required /></label>
        <label>${esc(t('myA'))}<input type="text" name="myAnswer" /></label>
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
        <label>${esc(t('reason'))}<input type="text" name="reason" placeholder="Careless sign error" /></label>
        <button class="btn btn-primary" type="submit">+ ${esc(t('addMistake'))}</button>
      </form></div>
    ${state.mistakes.length ? [...state.mistakes].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map(m => `
      <div class="item" style="align-items:flex-start"><div class="grow">
        <b>${esc(m.question)}</b>
        <small>✅ ${esc(m.correct)} &nbsp; ❌ ${esc(m.myAnswer || '—')} &nbsp;·&nbsp; <span class="pill-dot" style="background:${subjColor(m.subjectId)}"></span>${esc(subj(m.subjectId))}</small>
        ${m.reason ? `<small>💡 ${esc(m.reason)}</small>` : ''}</div>
        <span class="chip ${m.status === 'open' ? 'high' : 'low'}">${m.status}</span>
        <button type="button" class="icon-btn" data-action="mistake-toggle" data-id="${m.id}">${m.status === 'open' ? '✅ ' + esc(t('markReviewed')) : '↩ ' + esc(t('reopen'))}</button>
        <button type="button" class="icon-btn" data-action="mistake-del" data-id="${m.id}">🗑</button>
      </div>`).join('') : '<div class="panel"><p class="empty">No mistakes logged. 🎉 When quiz answers go wrong they’ll land here automatically.</p></div>'}`;
  }

  function vRevision() {
    const due = state.cards.filter(c => C.isDue(c)).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    const revCards = state.cards.filter(c => c.source === 'revision');
    const weakTopics = topicWeakList();
    const card = due[0];
    return `
    <div class="panel photo-band photo-night"><h2>🔁 ${esc(t('revision'))}</h2><p class="sub" style="margin-bottom:0">${due.length} ${esc(t('cardsDue'))} · ${esc(t('weakTopics'))}: ${weakTopics.length}</p></div>
    ${weakTopics.length ? `<div class="panel"><h2>⚠️ ${esc(t('weakTopics'))} (${weakTopics.length})</h2><p class="sub">${esc(t('statusNeedsRevision'))} · ${esc(t('difficult'))}</p>
      ${weakTopics.slice(0, 6).map(w => `<div class="item"><div class="grow"><b>${esc(w.title)}</b><small>${esc(w.subject)} · ${esc(w.status)}</small></div><button type="button" class="btn btn-primary btn-sm" data-action="topic-revised" data-unit="${w.unitId}" data-topic="${w.topicId}">Mark revised</button></div>`).join('')}
    </div>` : ''}
    <div class="panel"><h2>🔁 ${esc(t('revisionDue'))} (${due.length})</h2>
      ${card ? `<p class="sub"><span class="pill-dot" style="background:${subjColor(card.subjectId)}"></span>${esc(subj(card.subjectId))} · ${flipped ? 'answer shown' : esc(t('flip'))}</p>
        <div class="flashstage"><div class="flashcard ${flipped ? 'back' : ''}" data-action="card-flip" role="button" tabindex="0">${esc(flipped ? card.back : card.front)}</div></div>
        ${flipped ? `<div class="grade-row">
          <button type="button" class="btn btn-danger btn-again" data-action="card-grade" data-grade="again" data-id="${card.id}">🔴 ${esc(t('again'))}</button>
          <button type="button" class="btn btn-primary" data-action="card-grade" data-grade="good" data-id="${card.id}">🟢 ${esc(t('good'))}</button>
          <button type="button" class="btn btn-ghost btn-easy" data-action="card-grade" data-grade="easy" data-id="${card.id}">🔵 ${esc(t('easy'))}</button>
        </div><p class="micro center">Again = see in 10 min · Good = spaced by memory strength · Easy = longer gap</p>`
        : `<p class="micro center">👆 Tap the card to ${esc(t('flip'))}</p>`}`
      : `<p class="empty">${esc(t('noCards'))}</p>`}
    </div>
    <div class="panel"><h2>🃏 ${esc(t('revisionFlashcards'))} (${revCards.length})</h2>
      <p class="sub">${esc(t('revisionFlashcardsSub'))}</p>
      <button type="button" class="icon-btn" data-action="rev-filter-toggle" style="margin-bottom:12px">${revOnly ? '🃏 ' + esc(t('showAllCards')) : '🃏 ' + esc(t('revOnlyFilter'))}</button>
      ${(revOnly ? revCards : revCards.slice(0, 10)).length ? (revOnly ? revCards : revCards.slice(0, 10)).map(c => `<div class="item">
        <div class="grow"><b>${esc(c.front)}</b><small>${esc(c.back)}</small>${c.note ? `<small>📝 ${esc(c.note)}</small>` : ''}<small><span class="pill-dot" style="background:${subjColor(c.subjectId)}"></span>${esc(subj(c.subjectId))}${c.topic ? ' · ' + esc(c.topic) : ''} · ${esc(t('prevResult'))}: ${c.lastResult === 'correct' ? '✓ ' + esc(t('correct')) : '✗ ' + esc(t('wrong'))} · ${esc(t('nextReview'))}: ${C.isDue(c) ? esc(t('dueNow')) : esc(String(c.dueAt || '').slice(0, 10))}</small></div>
        <button type="button" class="btn btn-primary btn-sm" data-action="rev-review-now" data-id="${c.id}">${esc(t('reviewNow'))}</button>
        <button type="button" class="icon-btn" data-action="card-edit" data-id="${c.id}" aria-label="Edit">✏️</button>
        <button type="button" class="icon-btn" data-action="card-del" data-id="${c.id}" aria-label="Delete">🗑</button>
      </div>`).join('') : `<p class="empty">${esc(t('noRevCards'))}</p>`}
    </div>
    <div class="panel"><h2>🃏 ${esc(t('addCard'))}</h2>
      <form id="cardForm" class="inline-form">
        <label>${esc(t('cardFront'))}<input type="text" name="front" required /></label>
        <label>${esc(t('cardBack'))}<input type="text" name="back" required /></label>
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
        <button class="btn btn-primary" type="submit">+ ${esc(t('addCard'))}</button>
      </form>
      ${state.cards.length ? state.cards.map(c => `<div class="item"><div class="grow"><b>${esc(c.front)}</b><small>${esc(c.back)} · ${esc(subj(c.subjectId))}${c.source === 'revision' ? ' · 🃏 ' + esc(t('revisionFlashcards')) : ''}</small>${c.note ? `<small>📝 ${esc(c.note)}</small>` : ''}</div><span class="chip">${C.isDue(c) ? '🔴 due' : '📅 ' + esc(String(c.dueAt).slice(0, 10))}</span><span class="chip">×${c.reps || 0}</span><button type="button" class="icon-btn" data-action="card-edit" data-id="${c.id}" aria-label="Edit">✏️</button><button type="button" class="icon-btn" data-action="card-del" data-id="${c.id}">🗑</button></div>`).join('') : '<p class="empty">No flashcards yet.</p>'}
    </div>`;
  }

  function vAnalytics() {
    const a = C.computeAnalytics(state);
    const max7 = Math.max(...a.last7.map(d => d.minutes), 1); a.last7._max = max7;
    const maxSubj = Math.max(...Object.values(a.bySubject).map(s => s.minutes), 1);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    a.last7.forEach(d => d.label = dayNames[new Date(d.date + 'T00:00:00').getDay()]);
    return `
    <div class="cards-row">
      <div class="stat-card"><small>⏱️ ${esc(t('totalStudy'))}</small><span class="big">${a.totalHours} ${esc(t('hours'))}</span></div>
      <div class="stat-card"><small>🔥 ${esc(t('studyStreak'))}</small><span class="big">${a.streak} days</span></div>
      <div class="stat-card"><small>✅ Tasks done</small><span class="big">${a.doneTasks}/${a.totalTasks}</span></div>
      <div class="stat-card"><small>🃏 ${esc(t('cardsDue'))}</small><span class="big">${a.dueCards}</span></div>
    </div>
    <div class="grid-2">
      <div class="panel"><h2>📊 ${esc(t('weekly'))}</h2>${barsHtml(a.last7)}</div>
      <div class="panel"><h2>🎨 ${esc(t('bySubject'))}</h2>
        ${state.subjects.length ? `<div class="hbars">${state.subjects.map(s => { const v = a.bySubject[s.id] || { minutes: 0 }; return `<div class="hbar-row"><span><span class="pill-dot" style="background:${esc(s.color)}"></span>${esc(s.name)}</span><div class="progress"><span style="width:${Math.round(v.minutes / maxSubj * 100)}%"></span></div><span>${v.minutes}m</span></div>`; }).join('')}</div>` : '<p class="empty">Add subjects and log sessions to see analytics.</p>'}
        <h2 style="margin-top:22px">📚 ${esc(t('progress'))}</h2>
        ${state.subjects.map(s => { const p = C.syllabusProgress(state, s.id); return `<div class="hbar-row"><span>${esc(s.name)}</span><div class="progress"><span style="width:${p.pct}%"></span></div><span>${p.pct}%</span></div>`; }).join('') || '<p class="sub">No syllabus yet.</p>'}
      </div>
    </div>
    <div class="panel"><h2>⚠️ ${esc(t('weakTopics'))}</h2><p class="sub">${esc(t('statusNeedsRevision'))}: ${C.computeTopicStats(state).needsRevision} · difficult: ${C.computeTopicStats(state).difficult} · ${esc(t('statusLearning'))}: ${C.computeTopicStats(state).learning}</p>
      ${topicWeakList().length ? topicWeakList().slice(0, 6).map(w => `<div class="item"><div class="grow"><b>${esc(w.title)}</b><small>${esc(w.subject)} · ${esc(w.status)}</small></div></div>`).join('') : '<p class="empty">No weak topics yet 🎉</p>'}
    </div>
    <div class="panel"><h2>📝 Quiz history</h2>
      ${state.quizResults.length ? [...state.quizResults].reverse().slice(0, 8).map(r => `<div class="item"><div class="grow"><b>${r.score}/${r.total}</b> correct<small>${esc(String(r.date).slice(0, 10))} · ${esc(subj(r.subjectId))}</small></div><span class="chip">${r.total ? Math.round(r.score / r.total * 100) : 0}%</span></div>`).join('') : '<p class="empty">No quizzes yet — start one in Exam Centre.</p>'}
    </div>
    <div class="panel"><h2>📣 Share my week</h2><p class="sub">A progress card with your streak, study minutes this week, topics completed and XP — share it anywhere.</p>
      <button type="button" class="btn btn-primary btn-sm" data-action="share-week">🖼️ Create my progress card</button>
    </div>`;
  }

  /* Focus Centre is now the SAME feature as the Home Focus Timer (one FT
     engine): big centred timer (subject/topic pickers, presets, custom time,
     break cycle, sounds, 7-day tracker) + exam countdown/goal + log-your-work
     + recent sessions, all driving the one timer state. */
  function vFocus() {
    const a = C.computeAnalytics(state);
    const todayMins = state.sessions.filter(x => x.date === todayISO()).reduce((sum, x) => sum + (+x.minutes || 0), 0);
    const recent = [...state.sessions].sort((x, y) => String(y.date).localeCompare(String(x.date))).slice(0, 5);
    return `
    <div class="focus-hero-wrap">${focusTimerHtml()}</div>
    ${examGoalHtml()}
    ${logWorkHtml()}
    <div class="cards-row" style="grid-template-columns:repeat(3,1fr)">
      <div class="stat-card"><small>⏱️ ${esc(t('todayTasks'))}</small><span class="big">${todayMins}m</span><span class="sub-note">${esc(t('totalStudy'))} ${esc(t('todayTasks')).toLowerCase()}</span></div>
      <div class="stat-card"><small>🔥 ${esc(t('studyStreak'))}</small><span class="big">${a.streak}</span><span class="sub-note">days</span></div>
      <div class="stat-card"><small>📊 ${esc(t('totalStudy'))}</small><span class="big">${a.totalHours} ${esc(t('hours'))}</span><span class="sub-note">${state.sessions.length} sessions</span></div>
    </div>
    <div class="panel"><h2>🕘 ${esc(t('recentMaterials'))}</h2><p class="sub">${esc(t('logSession'))}</p>
      ${recent.length ? recent.map(s => `<div class="item"><span class="pill-dot" style="background:${subjColor(s.subjectId)}"></span><div class="grow"><b>${esc(s.topic || 'Study session')}</b><small>${esc(s.date)} · ${esc(subj(s.subjectId))}</small></div><span class="chip">${s.minutes}m</span></div>`).join('') : '<p class="empty">No sessions yet — finish a focus timer above.</p>'}
    </div>`;
  }

  function proCardHtml() {
    const st = C.proStatus(state);
    const perks = (C.PRO_PERKS || []).map(p => `<li>✓ ${esc(p)}</li>`).join('');
    const plans = Object.values(C.PRO_PLANS || {});
    const expiredNote = st === 'expired' ? `<p class="sub" style="margin-top:6px;color:var(--warn)">⏰ Your Pro plan expired on ${esc(String(C.proExpiresAt(state) || '').slice(0, 10))} — renew below to keep your perks. Your data is safe either way.</p>` : '';
    const planRadios = plans.map((pl, i) => `
        <label class="lw-chip pro-plan-chip"><input type="radio" name="plan" value="${pl.id}" ${i === 0 ? 'checked' : ''} /><span>${pl.label} · <b>Rs ${pl.priceLkr.toLocaleString('en-LK')}</b></span></label>`).join('');
    if (st === 'active' && C.proExpiresAt(state)) {
      const dl = C.proDaysLeft(state);
      return `<div class="panel pro-card pro-active"><h2>👑 ArrowStudy Pro <span class="chip low">ACTIVE</span></h2>
        <p class="sub">${esc(C.proPlanDef(state.pro.plan).label)} plan · ends ${esc(String(C.proExpiresAt(state)).slice(0, 10))} (${dl === Infinity ? 'lifetime' : dl + ' days left'}). Renew anytime below — it extends from your current end date, no time wasted.</p>
        <ul class="pro-perks">${perks}</ul>${expiredNote}${proRenewFormHtml(plans, planRadios)}</div>`;
    }
    if (st === 'active') {
      return `<div class="panel pro-card pro-active"><h2>👑 ArrowStudy Pro <span class="chip low">LIFETIME</span></h2>
        <p class="sub">Lifetime Pro (legacy plan) — activated ${esc(String((state.pro && state.pro.activatedAt) || '').slice(0, 10))}. Every perk is unlocked, forever.</p>
        <ul class="pro-perks">${perks}</ul></div>`;
    }
    if (st === 'pending') {
      return `<div class="panel pro-card"><h2>👑 ArrowStudy Pro <span class="chip warn">PENDING APPROVAL</span></h2>
        <p class="sub">Your payment is being verified — Pro unlocks here as soon as it’s approved (usually within a day). You’ll see 👑 ACTIVE on this card.</p>
        <ul class="pro-perks">${perks}</ul></div>`;
    }
    return `<div class="panel pro-card"><h2>👑 ArrowStudy Pro</h2>
      <p class="sub">Unlock the convenience pack — core learning stays free forever for everyone.</p>
      <ul class="pro-perks">${perks}</ul>${expiredNote}
      <form id="proPayForm" class="pro-payform">
        <p class="sub" style="margin:4px 0 6px"><b>1) Pick a plan:</b></p>
        <div class="lw-kinds" role="radiogroup" aria-label="Pro plan">${planRadios}</div>
        <p class="sub" style="margin:12px 0 0">2) Bank-transfer the plan amount to the account below (put your ArrowStudy email as the reference).<br />
        <b>Bank:</b> Commercial Bank · <b>Account name:</b> ArrowStudy · <b>Account no.:</b> <span class="pro-acc">0000 0000 0000</span> <button type="button" class="btn btn-ghost btn-sm" data-action="pro-copy-acc">Copy</button><br />
        3) Then tell us here — upload your receipt screenshot (optional but faster).</p>
        <div class="inline-form" style="margin-bottom:0">
          <label>Payment reference<input type="text" name="reference" placeholder="e.g. FT20261230-1234 or your name" /></label>
          <label>Receipt screenshot<input type="file" name="proof" accept="image/*,.pdf" /></label>
          <label>Note (optional)<input type="text" name="note" placeholder="Paid from Dialog eZ Cash…" /></label>
        </div>
        <button class="btn btn-primary" type="submit" style="margin-top:10px">💳 I’ve paid — request Pro</button>
        <p class="micro" style="margin-top:8px">Pro activates after the owner verifies your payment. ${st === 'rejected' ? '<b style="color:var(--bad)">Your last request was rejected — check the reference/receipt and try again.</b>' : ''}</p>
      </form></div>`;
  }
  function proRenewFormHtml(plans, planRadios) {
    return `<form id="proPayForm" class="pro-payform" style="margin-top:10px">
        <p class="sub" style="margin:4px 0 6px"><b>Renew / extend:</b> pick a plan, transfer, then submit.</p>
        <div class="lw-kinds" role="radiogroup" aria-label="Renewal plan">${planRadios}</div>
        <div class="inline-form" style="margin:10px 0 0">
          <label>Payment reference<input type="text" name="reference" placeholder="e.g. FT20261230-1234" /></label>
          <label>Receipt screenshot<input type="file" name="proof" accept="image/*,.pdf" /></label>
          <label>Note (optional)<input type="text" name="note" placeholder="Renewal…" /></label>
        </div>
        <button class="btn btn-primary" type="submit" style="margin-top:10px">💳 I’ve paid — renew Pro</button>
      </form>`;
  }
  function vSettings() {
    const s = state.settings;
    const prof = state.profile || { level: '', subjects: [], complete: false };
    const rem = s.reminders || { enabled: false, lead: '1day', time: '08:00' };
    return `
    ${proCardHtml()}
    <div class="panel"><h2>👤 ${esc(t('profile'))}</h2>
      <form id="settingsForm">
        <div class="inline-form" style="margin-bottom:10px">
          <label>${esc(t('name'))}<input type="text" name="name" value="${esc(state.user.name)}" required /></label>
          <label>${esc(t('email'))}<input type="email" value="${esc(state.user.email)}" disabled /></label>
          <label>${esc(t('language'))}<select name="lang"><option value="en" ${s.lang === 'en' ? 'selected' : ''}>English</option><option value="si" ${s.lang === 'si' ? 'selected' : ''}>සිංහල (Sinhala)</option><option value="ta" ${s.lang === 'ta' ? 'selected' : ''}>தமிழ் (Tamil)</option></select></label>
          <label>${esc(t('theme'))}<select name="theme"><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>🌙 ${esc(t('dark'))}</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>☀️ ${esc(t('light'))}</option><option value="system" ${s.theme === 'system' ? 'selected' : ''}>💻 System</option><option value="cosmic" ${s.theme === 'cosmic' ? 'selected' : ''}>✨ ${esc(t('cosmic') || 'Cosmic')}</option></select></label>
          <label>${esc(t('level'))}<select name="tLevel"><option value="">—</option><option value="O/L" ${prof.level === 'O/L' ? 'selected' : ''}>O/L</option><option value="A/L" ${prof.level === 'A/L' ? 'selected' : ''}>A/L</option></select></label>
          <label>Grade<select name="tGrade"><option value="">—</option>${C.gradesForLevel(prof.level).map(g => `<option value="${g}" ${String(prof.grade || '') === String(g) ? 'selected' : ''}>Grade ${g}</option>`).join('')}</select></label>
          <label>Exam year<select name="tYear"><option value="">—</option>${[2026, 2027, 2028, 2029, 2030, 2031].map(y => `<option value="${y}" ${String(prof.examYear || '') === String(y) ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
          <label>Medium<select name="tMedium"><option value="si" ${prof.medium === 'si' ? 'selected' : ''}>සිංහල</option><option value="ta" ${prof.medium === 'ta' ? 'selected' : ''}>தமிழ்</option><option value="en" ${prof.medium === 'en' ? 'selected' : ''}>English</option></select></label>
          <label>Stream<select name="tStream"><option value="">—</option>${[['physical', 'Physical Science'], ['biological', 'Biological Science'], ['commerce', 'Commerce'], ['arts', 'Arts'], ['technology', 'Technology'], ['common', 'Common (undecided)']].map(([x, l]) => `<option value="${x}" ${prof.stream === x ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        </div>
        <div class="inline-form" style="margin-bottom:10px">
          <label>First name<input type="text" name="firstName" value="${esc(prof.firstName || '')}" autocomplete="given-name" /></label>
          <label>Last name<input type="text" name="lastName" value="${esc(prof.lastName || '')}" autocomplete="family-name" /></label>
          <label>Display name<input type="text" name="displayName" value="${esc(prof.displayName || state.user.name)}" /></label>
          <label>School (private by default)<input type="text" name="school" value="${esc(prof.school || '')}" /></label>
          <label>School visible to groups?<select name="schoolVisibility"><option value="private" ${prof.schoolVisibility !== 'public' ? 'selected' : ''}>Private</option><option value="public" ${prof.schoolVisibility === 'public' ? 'selected' : ''}>Visible in my groups</option></select></label>
        </div>
        ${prof.subjectsPending ? `<p class="micro" style="margin-top:0">⏳ ${esc(t('subjectsNotDecided'))} — set your three A/L subjects in Profile settings when ready.</p>` : ''}
        <h2 style="margin-top:8px">🤖 AI Tutor — optional cloud AI</h2>
        <p class="sub" style="margin-top:6px">The built-in tutor already answers Maths, Biology, Physics, Chemistry &amp; ICT topics offline. Logged-in students automatically get ChatGPT-style cloud AI when the site owner has connected the server key — no setup needed. The fields below are an optional personal key (e.g. your own free Groq key from console.groq.com): stored <b>only on this device</b>, never synced or published.</p>
        <div class="inline-form">
          <label>Provider<select name="aiProvider">${Object.entries(AI_PRESETS).map(([k, p]) => `<option value="${k}" ${s.aiProvider === k ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select></label>
          <label>Model<input type="text" name="aiModel" value="${esc(s.aiModel || '')}" placeholder="${esc((AI_PRESETS[s.aiProvider] || AI_PRESETS.groq).model)}" /></label>
          <label>API key<input type="password" name="aiApiKey" value="${esc(s.aiApiKey || '')}" placeholder="gsk_… / sk-…" autocomplete="off" /></label>
          <label>Base URL (custom only)<input type="url" name="aiBaseUrl" value="${esc(s.aiBaseUrl || '')}" placeholder="https://api.groq.com/openai/v1" /></label>
        </div>
        <h2 style="margin-top:8px">🔔 ${esc(t('reminders'))}</h2>
        <p class="sub" style="margin-top:6px">${esc(t('reminders'))} · ${esc(t('deadlineNone'))} ✓ · 🕘 ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || '')}</p>
        <div class="inline-form">
          <label style="flex-direction:row;align-items:center;gap:8px;flex:0 1 auto"><input type="checkbox" class="check" name="remindEnabled" ${rem.enabled ? 'checked' : ''} /> ${esc(t('enableReminders'))}</label>
          <label>${esc(t('remindLead'))}<select name="remindLead"><option value="1day" ${rem.lead === '1day' ? 'selected' : ''}>${esc(t('dayBefore'))}</option><option value="onday" ${rem.lead === 'onday' ? 'selected' : ''}>${esc(t('onDay'))}</option><option value="custom" ${rem.lead === 'custom' ? 'selected' : ''}>${esc(t('customTime'))}</option></select></label>
          <label>${esc(t('remindTime'))}<input type="time" name="remindTime" value="${esc(rem.time || '08:00')}" /></label>
        </div>
        <h2 style="margin-top:8px">🎓 Exam &amp; daily goal</h2>
        <div class="inline-form" style="margin-bottom:10px">
          <label>Exam date<input type="date" name="examDate" value="${esc(s.examDate || C.defaultExamDate(prof.level, prof.examYear) || '')}" /></label>
          <label>Daily study goal (minutes)<input type="number" name="dailyGoalMin" min="5" max="600" step="5" value="${esc(s.dailyGoalMin || 60)}" /></label>
          <label>Accent colour<select name="accent"><option value="" ${!s.accent ? 'selected' : ''}>Theme default</option>${[['#1769D2', 'Blue'], ['#6545B8', 'Violet'], ['#0F766E', 'Teal'], ['#EA580C', 'Orange'], ['#DB2777', 'Pink']].map(([v, l]) => `<option value="${v}" ${s.accent === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label>Text size<select name="fontScale">${[90, 100, 110, 125].map(v => `<option value="${v}" ${(s.fontScale || 100) === v ? 'selected' : ''}>${v}%</option>`).join('')}</select></label>
        </div>
        <h2 style="margin-top:8px">📱 Home-screen widgets (Android app)</h2>
        <p class="sub" style="margin-top:6px">In the Android app you can add ArrowStudy Tasks, Daily Revision and Cosmic Progress widgets to your home screen. They show the same data as here — no separate account. Question previews stay hidden on widgets unless you turn this off.</p>
        <div class="inline-form">
          <label style="flex-direction:row;align-items:center;gap:8px;flex:0 1 auto"><input type="checkbox" class="check" name="widgetHideQuestions" ${s.widgetHideQuestions === false ? '' : 'checked'} /> 🔒 Hide Daily Revision previews on home-screen widgets</label>
          <button type="button" class="btn btn-ghost" data-action="sb-notify">🔔 Allow gentle reminders</button>
        </div>
        <h2 style="margin-top:8px">☁️ ${esc(t('backup'))}</h2>
        <p class="sub" style="margin-top:6px">${esc(t('supabaseNote'))}</p>
        <div class="inline-form">
          <label>Supabase URL<input type="url" name="supabaseUrl" value="${esc(s.supabaseUrl)}" placeholder="https://xyz.supabase.co" /></label>
          <label>Supabase anon key<input type="text" name="supabaseKey" value="${esc(s.supabaseKey)}" placeholder="eyJ…" autocomplete="off" /></label>
        </div>
        <button class="btn btn-primary" type="submit">${esc(t('saveSettings'))}</button>
      </form>
      <p class="sub" style="margin-top:18px">${state.lastSyncedAt ? 'Last synced: ' + esc(new Date(state.lastSyncedAt).toLocaleString()) : 'Not synced to cloud yet — data is safely on this device (offline-first).'}</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button type="button" class="btn btn-ghost" data-action="export">⬇ ${esc(t('exportData'))}</button>
        <label class="btn btn-ghost" style="cursor:pointer">⬆ ${esc(t('importData'))}<input type="file" id="importFile" accept=".json,application/json" class="hidden" /></label>
        <button type="button" class="btn btn-ghost" data-action="load-demo">🚀 Load demo data</button>
        <a class="btn btn-ghost" href="admin.html">🛡️ Admin dashboard</a>
      </div>
    </div>
    <div class="panel"><h2>🐞 Report a bug (beta)</h2>
      <p class="sub">Tell us what went wrong and what you expected. Your current page and any recent error log are attached automatically — no study data is included. Signed-in reports go straight to the team; demo/offline reports are saved on this device.</p>
      <form id="bugForm">
        <label>What happened?<textarea name="message" rows="4" required minlength="4" placeholder="e.g. When I mark a topic Completed, the percentage does not change…"></textarea></label>
        <button class="btn btn-primary" type="submit">Send bug report</button>
        <a class="btn btn-ghost" href="BETA_GUIDE.md" target="_blank" rel="noopener" style="margin-left:8px">📖 Beta guide</a>
      </form>
    </div>
    <div class="panel" style="border-color:rgba(251,113,133,.45)"><h2>⚠️ ${esc(t('dangerZone'))}</h2>
      <p class="sub">🔓 Unlock every ability on this account instantly — Level 16 XP, all pet outfits, animations &amp; accessories, and every achievement badge. Your study data is untouched.</p>
      <button type="button" class="btn btn-primary" data-action="unlock-all">🔓 Unlock all abilities</button>
      <p class="sub" style="margin-top:14px">${esc(t('resetAll'))} — this cannot be undone. Export a backup first!</p>
      <button type="button" class="btn btn-danger" data-action="reset-all">🗑 ${esc(t('resetAll'))}</button>
    </div>`;
  }

  /* ---------- global events ---------- */
  document.addEventListener('click', async e => {
    if (!e.target.closest('.notif-wrap,.profile-wrap,.pop-panel,.notif-btn,.profile-btn')) closePops();
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) { showView(navBtn.dataset.nav, navBtn.dataset.focus || ''); return; }
    const el = e.target.closest('[data-action]');
    if (!el || !state) return;
    const act = el.dataset.action, id = el.dataset.id;

    if (act === 'more-toggle') { const ms = $('#moreSheet'); if (ms) ms.classList.toggle('hidden'); return; }
    else if (act === 'save-resource') {
      const item = { key: el.dataset.key, kind: el.dataset.kind, id: el.dataset.rid, title: el.dataset.title, subject: el.dataset.subject, file: el.dataset.file, sourceUrl: el.dataset.source, savedAt: new Date().toISOString() };
      const nowSaved = C.toggleSavedResource(state, item);
      save(); renderNav(); renderView();
      toast(nowSaved ? '🔖 Saved to My Library' : 'Removed from saved resources');
      return;
    }
    else if (act === 'paper-level-mine') { paperFilter.level = C.normalizeLevel((state.profile || {}).level) === 'A/L' ? 'AL' : 'OL'; paperLevelTouched = true; renderView(); return; }
    else if (act === 'paper-level-reset') { paperLevelTouched = true; paperFilter.level = ''; renderView(); return; }
    else if (act === 'ft-toggle') { ftToggle(); if (FT.running) ftSetMiniVisible(true); return; }
    else if (act === 'mini-focus-toggle') { ftToggle(); if (FT.running) ftSetMiniVisible(true); return; }
    else if (act === 'mini-focus-open') { showView('focus', ''); setTimeout(() => { const c = document.querySelector('.ft-card'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80); return; }
    else if (act === 'mini-focus-hide') { ftSetMiniVisible(false); return; }
    else if (act === 'mini-focus-pip') { /* manual pop-out removed — PiP is automatic */ return; }
    else if (act === 'ft-reset') { ftReset(); return; }
    else if (act === 'ft-skip') { ftSkip(); return; }
    else if (act === 'ft-preset') { ftSetDuration(+el.dataset.min); return; }
    else if (act === 'ft-set-custom') {
      const card = el.closest('.ft-card');
      const inp = card && card.querySelector('.ft-custom');
      const v = inp ? parseInt(inp.value, 10) : NaN;
      if (v >= 1) ftSetDuration(v); else toast('Enter minutes first (1–240)');
      return;
    }
    else if (act === 'ft-freeze') { const r = C.useStreakFreeze(state); save(); toast(r.used ? '🧊 Streak saved with a freeze!' : (r.reason === 'monthly-limit' ? 'Freeze already used this month' : 'No streak to save right now')); renderView(); return; }
    else if (act === 'exam-plan-apply') { const r = C.applyExamPlan(state, officialSubjectsMap()); save(); renderView(); toast(r.ok ? (r.created ? `📅 Study plan added: ${r.created} revision tasks scheduled` : '✓ Your study plan is already up to date') : 'Set your exam date in Settings first, then build your plan'); return; }
    else if (act === 'ft-amb') { ftAmbience(el.dataset.sound || 'off'); return; }
    else if (act === 'mock-start') { const sel = document.querySelector('.mock-subject'); mockStart(el.dataset.subject || (sel ? sel.value : '')); return; }
    else if (act === 'mock-answer') { if (MOCK && !MOCK.done) { MOCK.answers[MOCK.idx] = +el.dataset.idx; if (MOCK.idx < MOCK.qs.length - 1) { MOCK.idx++; renderView(); } else mockFinish(); } return; }
    else if (act === 'mock-finish') { mockFinish(); return; }
    else if (act === 'sc-known') { C.setOfficialProgress(state, el.dataset.slug, el.dataset.key, 'completed', { topicTitle: el.dataset.title, unitTitle: el.dataset.unit }); save(); toast('✓ Topic marked completed'); renderView(); return; }
    else if (act === 'sc-notyet') { const personal = (state.subjects || []).find(s => s.slug === el.dataset.slug); C.setOfficialProgress(state, el.dataset.slug, el.dataset.key, 'learning', { topicTitle: el.dataset.title, unitTitle: el.dataset.unit }); state.cards.unshift({ id: C.uid(), front: 'Explain: ' + el.dataset.title, back: el.dataset.title, subjectId: personal ? personal.id : el.dataset.slug, dueAt: new Date().toISOString(), reps: 0, lapses: 0, interval: 0, ease: 250 }); save(); toast('🃏 Added to flashcards for revision'); renderView(); return; }
    else if (act === 'share-week') { shareWeekCard(); return; }
    else if (act === 'pin-book') { pinBook(el.dataset.url, el.dataset.title); return; }
    else if (act === 'pin-open') { openPinned(el.dataset.url); return; }
    else if (act === 'pin-remove') { unpinBook(el.dataset.url); return; }
    else if (act === 'print-sheet') { printRevisionSheet(el.dataset.slug); return; }
    else if (act === 'subject-panel-toggle') {
      const p = $('#subjectPanel');
      if (p) { p.classList.toggle('hidden'); if (!p.classList.contains('hidden')) refreshSubjectPanel(); }
      return;
    }
    else if (act === 'fab-add') {
      const cat = window.SB_Curriculum && SB_Curriculum.byId[el.dataset.slug];
      if (cat) {
        const existing = state.subjects.find(s => s.slug === cat.id);
        if (existing) C.restoreSubject(state, existing.id);
        else state.subjects.push({ id: C.uid(), name: cat.name, color: cat.color || '#7c6cff', slug: cat.id });
        if (!state.profile) state.profile = { level: '', subjects: [], complete: false };
        state.profile.subjectIds = [...new Set([...(state.profile.subjectIds || []), cat.id])];
        if (!(state.profile.subjects || []).includes(cat.name)) state.profile.subjects = [...(state.profile.subjects || []), cat.name];
        state.profile.updatedAt = new Date().toISOString();
        save(); renderNav(); renderView(); refreshSubjectPanel();
        toast('✅ ' + cat.name + ' added');
      }
      return;
    }
    else if (act === 'fab-remove') {
      const s = state.subjects.find(x => x.id === id);
      if (s && confirm('Remove ' + s.name + '? It will be archived — all progress, notes and flashcards stay safe and can be restored.')) {
        C.archiveSubject(state, id); state.profile.updatedAt = new Date().toISOString();
        save(); renderNav(); renderView(); refreshSubjectPanel();
      }
      return;
    }
    else if (act === 'fab-restore') {
      if (C.restoreSubject(state, id)) { save(); renderNav(); renderView(); refreshSubjectPanel(); }
      return;
    }
    else if (act === 'paper-clear') { paperFilter = { q: '', level: '', stream: '', subject: '', year: '', medium: '', type: '', component: '', sort: 'newest' }; renderView(); return; }
    else if (act === 'paper-chip') { const k = el.dataset.filter; if (k in paperFilter) paperFilter[k] = k === 'sort' ? 'newest' : ''; renderView(); return; }
    else if (act === 'paper-web') {
      const input = document.querySelector('#paperQ');
      const q = input ? input.value.trim() : '';
      if (!q) { toast(t('searchWebEmpty')); return; }
      window.open('https://www.google.com/search?q=' + encodeURIComponent(q), '_blank', 'noopener');
      return;
    }
    else if (act === 'rev-filter-toggle') { revOnly = !revOnly; renderView(); return; }
    else if (act === 'rev-review-now') { const c = state.cards.find(x => x.id === id); if (c) { c.dueAt = new Date().toISOString(); save(); renderView(); window.scrollTo({ top: 0 }); } return; }
    else if (act === 'card-edit') {
      const c = state.cards.find(x => x.id === id);
      if (c) {
        const f = prompt('Front (question):', c.front); if (f === null) return;
        const b = prompt('Back (answer):', c.back); if (b === null) return;
        const n = prompt('Short note (optional):', c.note || ''); if (n === null) return;
        if (f.trim() && b.trim()) { c.front = f.trim(); c.back = b.trim(); c.note = n.trim(); save(); renderView(); toast('✅ Flashcard updated'); }
      }
      return;
    }
    else if (act.startsWith('comm-')) {
      const c = commLoad(); const me = state.user.name;
      const grp = c.groups.find(g => g.id === (el.dataset.group || id));
      if (act === 'comm-open') { commSelectedGroupId = id; }
      else if (act === 'comm-join' && grp && !commMember(grp, me)) { grp.members = [...new Set([...(grp.members || []), me])]; toast('✅ Joined ' + grp.name); }
      else if (act === 'comm-request' && grp) { grp.requests = [...new Set([...(grp.requests || []), me])]; toast('Request sent — a moderator will review it.'); }
      else if (act === 'comm-approve' && grp) { grp.requests = (grp.requests || []).filter(x => x !== el.dataset.user); grp.members = [...new Set([...(grp.members || []), el.dataset.user])]; }
      else if (act === 'comm-leave' && grp) { grp.members = (grp.members || []).filter(x => x !== me); }
      else if (act === 'comm-like') { const p = c.posts.find(x => x.id === id); if (p) { p.likes = p.likes.includes(me) ? p.likes.filter(x => x !== me) : [...p.likes, me]; } }
      else if (act === 'comm-del-post') { c.posts = c.posts.filter(x => x.id !== id); }
      else if (act === 'comm-report') { const p = c.posts.find(x => x.id === id); if (p) { c.reports.push({ id: C.uid(), groupId: p.groupId, postId: p.id, reporter: me, reason: 'Reported by member', status: 'open', createdAt: Date.now() }); toast('⚑ Reported — moderators will review it.'); } }
      else if (act === 'comm-block') { if (!c.blocks.includes(el.dataset.user)) c.blocks.push(el.dataset.user); toast('Muted — their posts are hidden for you.'); }
      else if (act === 'comm-report-remove') { const r = c.reports.find(x => x.id === id); if (r) { r.status = 'actioned'; c.posts = c.posts.filter(x => x.id !== r.postId); } }
      else if (act === 'comm-report-dismiss') { const r = c.reports.find(x => x.id === id); if (r) r.status = 'dismissed'; }
      commSave(c); renderView(); return;
    }
    if (act === 'task-del') { C.recordTombstone(state, 'tasks', id); state.tasks = state.tasks.filter(x => x.id !== id); }
    else if (act === 'cal-prev') { calOffset--; renderView(); return; }
    else if (act === 'cal-next') { calOffset++; renderView(); return; }
    else if (act === 'cal-today') { calOffset = 0; selectedDay = todayISO(); renderView(); return; }
    else if (act === 'cal-clear') { selectedDay = null; renderView(); return; }
    else if (act === 'cal-day') { selectedDay = el.dataset.day; renderView(); return; }
    else if (act === 'my-filter') { myFilter = el.dataset.val || 'all'; renderView(); return; }
    else if (act === 'subject-deselect') { const s = state.subjects.find(x => x.id === id); if (s) { s.deselected = true; save(); renderView(); toast('Removed from My Syllabus — progress kept safe.'); } return; }
    else if (act === 'hub-clear-selection') { state.subjects.forEach(s => { s.deselected = true; }); save(); renderView(); toast('Selection cleared — all progress preserved. Add subjects anytime in the Curriculum Hub.'); return; }
    else if (act === 'subject-reactivate') { if (C.restoreSubject(state, id)) { save(); renderView(); } return; }
    else if (act === 'subject-del') {
      /* Archive, never delete (Phase D): syllabus units, tasks, notes and all
         progress are preserved; the subject moves to Archived and can be restored. */
      if (!confirm('Archive this subject? All progress, notes and tasks are kept safe under Archived subjects — nothing is deleted.')) return;
      C.archiveSubject(state, id);
      toast('Subject archived — progress kept safe. Restore anytime from My Syllabus.');
    }
    else if (act === 'unit-del') { C.recordTombstone(state, 'syllabus', id); state.syllabus = state.syllabus.filter(u => u.id !== id); }
    else if (act === 'topic-del') { C.recordTombstone(state, 'topics', id); const u = state.syllabus.find(x => x.id === el.dataset.unit); if (u) u.topics = u.topics.filter(x => x.id !== id); }
    else if (act === 'note-del') { C.recordTombstone(state, 'notes', id); state.notes = state.notes.filter(n => n.id !== id); if (editingNoteId === id) editingNoteId = null; }
    else if (act === 'note-pin') { const n = state.notes.find(x => x.id === id); if (n) n.pinned = !n.pinned; }
    else if (act === 'recent-note') { editingNoteId = id; showView('notes', 'lab'); return; }
    else if (act === 'onboarding-skip') { state.profile = Object.assign({}, state.profile || {}, { complete: true }); hideOnboarding(); save(); return; }
    else if (act === 'hub-level') { hubLevel = el.dataset.level; hubCategory = ''; hubStream = ''; renderView(); return; }
    else if (act === 'hub-grade') {
      /* Central grade context: one click re-points textbooks, papers, revision
         and analytics everywhere. Validated against the hub level; 'All
         grades' (empty) is the explicit every-grade view, never a default. */
      const g = el.dataset.val || '';
      if (g && !C.isValidGradeForLevel(hubLevel, g)) { toast(hubLevel === 'AL' ? '⚠️ A/L grades are 12 and 13.' : '⚠️ O/L grades are 9, 10 and 11.'); return; }
      state.profile.grade = g;
      state.profile.updatedAt = new Date().toISOString();
      /* Central grade changed -> surface-level overrides re-sync to it. Today's
         daily challenge also re-rolls under the new grade — but only while
         nothing has been answered, so recorded XP/answers are never discarded. */
      tbGradeFTouched = false; paperLevelTouched = false;
      const dk = C.localDateKey(new Date());
      const dc = (state.dailyChallenges || {})[dk];
      if (dc && !((dc.slots || []).some(s => s.answer))) delete state.dailyChallenges[dk];
      save(); renderView();
      toast(g ? 'Grade ' + g + ' selected — all surfaces now follow Grade ' + g + '.' : 'Showing every grade.');
      return;
    }
    else if (act === 'hub-streamval') { hubStream = el.dataset.val || ''; renderView(); return; }
    else if (act === 'hub-cat') { hubCategory = el.dataset.cat || ''; renderView(); return; }
    else if (act === 'hub-add') {
      const cat = window.SB_Curriculum && SB_Curriculum.byId[el.dataset.slug];
      if (cat) {
        // Re-activate instead of duplicating when a matching subject already
        // exists but was removed (deselected/archived) — previously Add on a
        // removed subject toasted "added" yet silently did nothing.
        const bySlug = state.subjects.find(s => s.slug === cat.id);
        const legacy = !bySlug ? personalSubjectFor(cat) : null; // slugless name match
        if (bySlug) C.restoreSubject(state, bySlug.id);
        else if (legacy) { legacy.slug = cat.id; C.restoreSubject(state, legacy.id); }
        else state.subjects.push({ id: C.uid(), name: cat.name, color: cat.color || '#7c6cff', slug: cat.id });
      }
      if (cat) {
        if (!state.profile) state.profile = { level: '', subjects: [], subjectIds: [], complete: false };
        state.profile.subjectIds = [...new Set([...(state.profile.subjectIds || []), cat.id])];
        if (!(state.profile.subjects || []).includes(cat.name)) state.profile.subjects = [...(state.profile.subjects || []), cat.name];
      }
      selectedHubSlug = el.dataset.slug; save(); renderView(); if (cat) toast('✅ ' + cat.name + ' added');
      return;
    }
    else if (act === 'hub-open') { selectedHubSlug = el.dataset.slug; renderView(); setTimeout(() => { const d = $('#hubDetail'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); return; }
    else if (act === 'hub-edit-profile') { if (!state.profile) state.profile = { level: '', subjects: [], subjectIds: [], complete: false }; state.profile.complete = false; maybeShowOnboarding(); return; }
    else if (act === 'topic-conf' || act === 'topic-difficult' || act === 'topic-revised') {
      const u = state.syllabus.find(x => x.id === el.dataset.unit);
      const tp = u && (u.topics || []).find(x => x.id === el.dataset.topic);
      if (tp) {
        if (act === 'topic-conf') tp.confidence = +el.dataset.val;
        else if (act === 'topic-difficult') tp.difficult = !tp.difficult;
        else C.setTopicStatus(tp, 'learning');
        save(); renderView();
      }
      return;
    }
    else if (act === 'topic-task') {
      const u = state.syllabus.find(x => x.id === el.dataset.unit);
      const tp = u && (u.topics || []).find(x => x.id === el.dataset.topic);
      const personal = u ? state.subjects.find(s => s.id === u.subjectId) : null;
      showView('tasks', 'tasks');
      setTimeout(() => {
        const f = $('#taskForm');
        if (f && tp) {
          f.elements.namedItem('title').value = 'Study: ' + (personal ? personal.name + ' — ' : '') + tp.title;
          const si = f.elements.namedItem('subjectId'); if (si && u) si.value = u.subjectId;
          const cb = f.elements.namedItem('noDeadline'); if (cb) cb.checked = false;
          const ti = f.elements.namedItem('title'); if (ti) ti.focus();
        }
        const p = $('#taskFormPanel'); if (p) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
      return;
    }
    else if (act === 'topic-note') { pendingNoteSubject = el.dataset.subject || ''; showView('notes', 'lab'); setTimeout(() => { const ti = document.querySelector('#noteForm input[name="title"]'); if (ti) ti.focus(); }, 120); return; }
    else if (act === 'theme-set') { state.settings.theme = el.dataset.val; applySettings(); save(); return; }
    else if (act === 'sb-notify') {
      const b = sbBridge();
      if (b) {
        b.requestNotifications().then(r => toast(r && r.granted ? '🔔 Reminders allowed — at most one gentle nudge a day.' : '🔔 Permission not granted yet — you can allow it in Android Settings › Apps › ArrowStudy.')).catch(() => {});
        return;
      }
      if ('Notification' in window) {
        Notification.requestPermission().then(p => toast(p === 'granted' ? '🔔 Browser notifications allowed — reminders will appear even in a background tab.' : p === 'denied' ? '🔔 Notifications blocked — allow them in your browser site settings.' : '🔔 Permission dismissed — tap Allow when your browser asks.')).catch(() => {});
        return;
      }
      toast('🔔 This browser does not support notifications — the Android app supports gentle reminders.');
      return;
    }
    else if (act === 'notif-toggle') {
      const p = $('#notifPanel'), prof = $('#profilePanel');
      if (prof) prof.classList.add('hidden');
      if (p) { const opening = p.classList.contains('hidden'); renderNotifications(); p.classList.toggle('hidden', !opening); }
      return;
    }
    else if (act === 'profile-toggle') {
      const p = $('#profilePanel'), nf = $('#notifPanel');
      if (nf) nf.classList.add('hidden');
      if (p) p.classList.toggle('hidden');
      return;
    }
    else if (act === 'profile-logout') { closePops(); logout(); return; }
    else if (act === 'lib-open') { openDocId = id; renderView(); window.scrollTo({ top: 0 }); return; }
    else if (act === 'lib-back') { openDocId = null; pdfToken++; renderView(); return; }
    else if (act === 'tb-open') { openBookId = id; renderView(); window.scrollTo({ top: 0 }); return; }
    else if (act === 'tb-back') { openBookId = null; pdfToken++; renderView(); return; }
    else if (act === 'official-cycle') {
      const subjectKey = el.dataset.subject;
      const itemKey = el.dataset.item || '';
      const struct = officialStructFor(subjectKey);
      const parts = itemKey.split('/');
      const unit = struct && (struct.units || []).find(u => u.id === parts[0]);
      const topic = unit && (unit.topics || []).find(t => t.id === parts[1]);
      if (!unit || !topic) return;
      const order = ['not-started', 'learning', 'completed'];
      const cur = officialDisplayStatus(subjectKey, itemKey, struct);
      const curIdx = order.indexOf(cur === 'needs-revision' ? 'learning' : cur);
      const next = order[(curIdx + 1) % order.length];
      const meta = { topicTitle: topic.title, unitTitle: unit.title };
      C.setOfficialProgress(state, subjectKey, itemKey, next, meta);
      if (parts.length === 2 && topic.subtopics && topic.subtopics.length) {
        topic.subtopics.forEach(s2 => C.setOfficialProgress(state, subjectKey, itemKey + '/' + s2.id, next, meta));
      } else if (parts.length === 3) {
        const sts = topic.subtopics.map(s2 => C.officialItemStatus(state, subjectKey, parts[0] + '/' + parts[1] + '/' + s2.id));
        const derived = sts.every(s => s === 'completed') ? 'completed' : sts.every(s => s === 'not-started') ? 'not-started' : 'learning';
        C.setOfficialProgress(state, subjectKey, parts[0] + '/' + parts[1], derived, meta);
      }
      save(); renderView();
      return;
    }
    else if (act === 'textbook-cycle') {
      const subjectKey = el.dataset.subject;
      const itemKey = el.dataset.item || '';
      const found = findTextbookLeaf(subjectKey, itemKey);
      if (!found) return;
      const leaves = C.textbookLeafItems(found.book);
      const order = ['not-started', 'learning', 'completed'];
      const cur = textbookDisplayStatus(subjectKey, itemKey, leaves);
      const curIdx = order.indexOf(cur === 'needs-revision' ? 'learning' : cur);
      const next = order[(curIdx + 1) % order.length];
      const lf0 = leaves.find(lf => lf.key === itemKey || lf.topicKey === itemKey);
      const meta = {
        topicTitle: (lf0 && lf0.topic && lf0.topic.title) || (lf0 && lf0.sub && lf0.sub.title) || (lf0 && lf0.chapter.title) || '',
        chapterTitle: lf0 ? lf0.chapter.title : '',
        bookTitle: found.book.title || ''
      };
      C.setTextbookProgress(state, subjectKey, itemKey, next, meta);
      const subs = leaves.filter(lf => lf.topicKey === itemKey && lf.sub);
      if (subs.length) {
        subs.forEach(lf => C.setTextbookProgress(state, subjectKey, lf.key, next, meta));
      } else if (lf0 && lf0.sub && lf0.topicKey) {
        const sibs = leaves.filter(lf => lf.topicKey === lf0.topicKey && lf.sub);
        const sts = sibs.map(lf => C.textbookItemStatus(state, subjectKey, lf.key));
        const derived = sts.every(s => s === 'completed') ? 'completed' : sts.every(s => s === 'not-started') ? 'not-started' : 'learning';
        C.setTextbookProgress(state, subjectKey, lf0.topicKey, derived, meta);
      }
      save(); renderView();
      return;
    }
    else if (act === 'daily-hint') {
      const chH = C.peekDailyChallenge(state);
      const slotH = chH && chH.slots.find(s => s.subject === el.dataset.subject);
      if (slotH && !slotH.answer) { slotH.hintShown = true; save(); renderView(); }
      return;
    }
    else if (act === 'daily-answer') {
      const subjName = el.dataset.subject;
      const choiceIdx = +el.dataset.idx;
      const dateKey = C.localDateKey(new Date());
      const bankNow = window.SB_QuestionBank || [];
      const prevLevel0 = C.levelForXp(state.xp.total);
      const petName = state.pet ? state.pet.name : '';
      const petFace = state.pet ? (PET_FB[state.pet.type] || '🐾') : '';
      let res = null;
      let serverData = null;
      const peekNow = () => {
        const p = C.peekDailyChallenge(state, dateKey);
        return p ? p.slots.find(s => s.subject === subjName) : null;
      };
      if (cloud && cloudUser) {
        const srv0 = await loadServerDaily();
        if (srv0) mirrorServerChallenge(srv0);
        // 1) Record locally first (SRS progress/history), without minting XP.
        res = C.answerDailyQuestion(state, bankNow, dateKey, subjName, choiceIdx, !!(peekNow() && peekNow().hintShown), { skipXp: true });
        if (!res.error && !res.already) {
          const slotNow = peekNow();
          if (slotNow) slotNow.pendingSync = true;
        }
        // 2) Server confirms + awards (authoritative XP).
        try {
          const { data, error } = await cloud.rpc('sb_submit_daily_answer', { p_date: dateKey, p_subject: subjName, p_choice: choiceIdx, p_hint: !!(peekNow() && peekNow().hintShown) });
          if (error) throw error;
          serverData = data;
          const srv = await loadServerDaily();
          if (srv) mirrorServerChallenge(srv);
          const slotAfter = peekNow();
          if (slotAfter) slotAfter.pendingSync = false;
          if (data && typeof data.total === 'number' && state.xp) state.xp.total = data.total;
          if (data && data.xp > 0 && !data.already && state.xp && !state.xp.transactions.some(t => t.id === 'daily:' + dateKey + ':' + subjName)) {
            state.xp.transactions.push({ id: 'daily:' + dateKey + ':' + subjName, amount: data.xp, type: 'daily-answer', ref: (slotAfter && slotAfter.questionId) || '', createdAt: new Date().toISOString() });
          }
          if (data && data.bonus > 0 && state.xp && !state.xp.transactions.some(t => t.id === 'daily:' + dateKey + ':complete')) {
            state.xp.transactions.push({ id: 'daily:' + dateKey + ':complete', amount: 15, type: 'daily-complete', ref: dateKey, createdAt: new Date().toISOString() });
          }
        } catch (e) { serverData = null; /* offline: answer stays pendingSync, XP credited on sync */ }
      } else {
        res = C.answerDailyQuestion(state, bankNow, dateKey, subjName, choiceIdx, !!(peekNow() && peekNow().hintShown));
      }
      if (res && res.error) { toast('Could not save that answer — please try again.'); return; }
      const isCorrect = serverData ? serverData.correct : (res && res.correct);
      const xpGot = serverData ? (serverData.xp || 0) : (res ? res.xp || 0 : 0);
      const bonusGot = serverData ? (serverData.bonus || 0) : (res ? res.bonus || 0 : 0);
      const alreadyDone = serverData ? serverData.already : (res && res.already);
      if (alreadyDone) { dailyReaction = ''; }
      else if (isCorrect) dailyReaction = petName ? `${petFace} ${petName} cheers: +${xpGot} XP! 🎉` : `Correct! +${xpGot} XP 🎉`;
      else dailyReaction = petName ? `${petFace} ${petName} says: good try — review it once, you have got this. 💪` : 'Not quite — check the explanation and keep going. 💪';
      /* Automatic revision flashcard: create/update from the just-answered question. */
      let revFlashMsg = '';
      if (!alreadyDone && res && !res.error) {
        const slotF = peekNow();
        const q = slotF && bankNow.find(x => x.id === slotF.questionId);
        if (q) {
          const made = C.ensureRevisionFlashcard(state, { questionId: q.id, front: q.text, back: q.options[q.answer], explanation: q.explanation, subjectName: subjName, topicTitle: (slotF && slotF.topicTitle) || q.topic, correct: !!isCorrect, dateKey });
          if (made) revFlashMsg = made.created ? ' 🃏 ' + t('addedFlashcard') : ' 🃏 ' + t('flashcardUpdated');
          cloudAssignDailyQuestion(slotF, dateKey);
          cloudImportAssignments();
        }
      }
      save();
      renderView();
      if (!alreadyDone) {
        let msg = (isCorrect ? `✓ Correct! +${xpGot} XP` : 'Not quite — no XP lost, review scheduled.') + revFlashMsg;
        if (bonusGot) msg += ' Daily bonus +15 XP 🎉';
        if (cloud && cloudUser && !serverData) msg += ' (saved offline — XP syncs when you reconnect)';
        if (C.levelForXp(state.xp.total) > prevLevel0) msg += ` Level ${C.levelForXp(state.xp.total)} reached!`;
        const newlyAch = (res && res.newlyAchievements) || [];
        if (newlyAch.length) msg += ' 🏆 Achievement: ' + newlyAch.map(id => (C.ACHIEVEMENT_DEFS.find(a => a.id === id) || {}).name || id).join(', ');
        toast(msg);
      }
      return;
    }
    else if (act === 'claim-weekly') { await claimBonus('weekly'); return; }
    else if (act === 'claim-milestone') { await claimBonus('milestone', el.dataset.id); return; }
    else if (act === 'pet-select') {
      const nameEl = $('#petNameInput');
      C.createPet(state, el.dataset.type, nameEl ? nameEl.value : '');
      save(); renderView();
      toast(`🐾 Welcome, ${state.pet.name}! Your pet grows as you earn XP.`);
      return;
    }
    else if (act === 'pet-rename') {
      const nameEl = $('#petRenameInput');
      if (state.pet && nameEl && nameEl.value.trim()) { state.pet.name = nameEl.value.trim().slice(0, 24); state.pet.updatedAt = new Date().toISOString(); save(); renderView(); toast('🐾 Renamed to ' + state.pet.name); }
      return;
    }
    else if (act === 'pet-outfit') {
      if (state.pet && C.outfitUnlocked(state, el.dataset.id)) { state.pet.outfit = el.dataset.id; state.pet.updatedAt = new Date().toISOString(); save(); renderView(); }
      return;
    }
    else if (act === 'pet-accessory') {
      if (!state.pet) return;
      const acc = el.dataset.acc;
      const lvlNow = C.levelForXp(state.xp.total);
      if (acc === 'glasses' && lvlNow < 2) { toast('👓 Glasses unlock at Level 2'); return; }
      if (acc === 'scarf' && lvlNow < 4) { toast('🧣 Scarf unlocks at Level 4'); return; }
      state.pet.accessories = state.pet.accessories || {};
      state.pet.accessories[acc] = !state.pet.accessories[acc];
      state.pet.updatedAt = new Date().toISOString();
      save(); renderView();
      return;
    }
    else if (act === 'pet-anim') {
      const skill = C.SKILL_DEFS.find(s => s.id === el.dataset.anim);
      if (!skill || C.levelForXp(state.xp.total) < skill.unlockLevel) return;
      if (petThree && petThree.renderer) { petThree.mode = skill.id; petThree.until = Date.now() + (skill.id === 'legendary' ? 5000 : 3500); }
      else {
        const fb = $('.pet-fallback');
        if (fb) { fb.classList.add('pet-bounce'); setTimeout(() => fb.classList.remove('pet-bounce'), 1200); }
      }
      return;
    }
    else if (act === 'doc-prev') { gotoPdfPage(pdfCurrentPage - 1); return; }
    else if (act === 'doc-next') { gotoPdfPage(pdfCurrentPage + 1); return; }
    else if (act === 'doc-page-go') { const inp = $('#docPageInput'); gotoPdfPage(inp ? +inp.value : 1); return; }
    else if (act === 'doc-zoom-in') { setPdfZoom(1.25); return; }
    else if (act === 'doc-zoom-out') { setPdfZoom(0.8); return; }
    else if (act === 'quote-refresh') { refreshQuote(); return; }
    else if (act === 'dash-continue') {
      selectedHubSlug = el.dataset.slug || '';
      if (selectedHubSlug) showView('curriculum', '');
      else showView('syllabus', 'subjects');
      return;
    }
    else if (act === 'dash-subject') {
      selectedHubSlug = el.dataset.slug || '';
      if (selectedHubSlug) showView('curriculum', '');
      else showView('syllabus', 'subjects');
      return;
    }
    else if (act === 'tutor-retry') { if (lastFailedQ) askTutor(lastFailedQ); return; }
    else if (act === 'task-edit') { editingTaskId = id; showView('tasks', 'tasks'); setTimeout(() => { const el = $('#taskFormPanel'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); return; }
    else if (act === 'task-edit-cancel') { editingTaskId = null; renderView(); return; }
    else if (act === 'focus-preset') { ftSetDuration(+el.dataset.mins || 25); return; }
    else if (act === 'focus-toggle') { ftToggle(); if (FT.running) ftSetMiniVisible(true); return; }
    else if (act === 'focus-reset') { ftReset(); return; }
    else if (act === 'note-edit') { editingNoteId = id; renderView(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    else if (act === 'note-cancel') { editingNoteId = null; renderView(); return; }
    else if (act === 'tutor-chip') { askTutor(el.dataset.q); return; }
    else if (act === 'exam-del') { C.recordTombstone(state, 'exams', id); state.exams = state.exams.filter(x => x.id !== id); }
    else if (act === 'quiz-quit') { quiz = null; }
    else if (act === 'quiz-answer') {
      if (!quiz || quiz.picked !== null) return;
      quiz.picked = +el.dataset.idx;
      if (quiz.picked === quiz.questions[quiz.idx].answer) quiz.score++;
      renderView(); return;
    }
    else if (act === 'quiz-next') {
      if (quiz.idx + 1 >= quiz.questions.length) finishQuiz();
      else { quiz.idx++; quiz.picked = null; }
    }
    else if (act === 'mistake-toggle') { const m = state.mistakes.find(x => x.id === id); if (m) m.status = m.status === 'open' ? 'reviewed' : 'open'; }
    else if (act === 'mistake-del') { C.recordTombstone(state, 'mistakes', id); state.mistakes = state.mistakes.filter(x => x.id !== id); }
    else if (act === 'card-flip') { if (state.cards.some(c => C.isDue(c))) { flipped = !flipped; renderView(); } return; }
    else if (act === 'card-grade') {
      const i = state.cards.findIndex(c => c.id === id);
      if (i >= 0) state.cards[i] = C.srsGrade(state.cards[i], el.dataset.grade, new Date());
      flipped = false;
      toast(el.dataset.grade === 'again' ? '↩ Will see it again in 10 minutes' : el.dataset.grade === 'easy' ? '🔵 Nice — longer gap scheduled' : '🟢 Scheduled at the right spacing');
    }
    else if (act === 'card-del') { C.recordTombstone(state, 'cards', id); state.cards = state.cards.filter(c => c.id !== id); }
    else if (act === 'export') { downloadBackup(); return; }
    else if (act === 'load-demo') {
      if (!confirm('Replace ALL current data with demo data? Export a backup first if needed.')) return;
      const seed = C.seedDemo(); seed.user = state.user; seed.settings = state.settings; state = seed; labResult = '';
    }
    else if (act === 'unlock-all') {
      const r = C.unlockAllAbilities(state);
      toast('🔓 All abilities unlocked! Level ' + r.level + (r.xpGranted ? ' (+' + r.xpGranted + ' XP)' : '') + (r.newlyAchievements.length ? ' · 🏆 ' + r.newlyAchievements.length + ' badges earned' : ''));
    }
    else if (act === 'cc-move') {
      if (!C.isPro(state)) { toast('👑 Command Centre layout is a Pro perk — Go Pro to rearrange your Home.'); return; }
      C.moveDashboardWidget(state, el.dataset.id, +el.dataset.dir || 1);
      save(); renderView(); return;
    }
    else if (act === 'cc-hide') {
      if (!C.isPro(state)) { toast('👑 Command Centre layout is a Pro perk — Go Pro to rearrange your Home.'); return; }
      const cur = !!((state.dashboardLayout || {}).hidden || {})[el.dataset.id];
      C.setDashboardWidgetHidden(state, el.dataset.id, !cur);
      save(); renderView(); return;
    }
    else if (act === 'go-pro') {
      showView('settings', '');
      setTimeout(() => { const c = document.querySelector('.pro-card'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
      return;
    }
    else if (act === 'pro-copy-acc') {
      const acc = '0000 0000 0000';
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(acc); } catch (e) {}
      toast('📋 Account number copied: ' + acc);
      return;
    }
    else if (act === 'reset-all') {
      if (!confirm('Delete ALL your ArrowStudy data on this device? This cannot be undone.')) return;
      const keep = state.settings, user = state.user;
      state = C.blankState(user); state.settings = keep; editingNoteId = null; quiz = null; labResult = '';
      toast('All data reset. Fresh start! 🌱');
    }
    else return;
    save(); renderNav(); renderView();
  });

  document.addEventListener('change', e => {
    if (!state) return;
    const taskId = e.target.dataset.changeTask;
    if (taskId) {
      const x = state.tasks.find(v => v.id === taskId);
      let spawned = null;
      if (x) {
        x.done = e.target.checked;
        if (x.done && C.isRecurringTask(x)) {
          const nd = C.nextDueDate(x.due, x.recur);
          if (nd) {
            spawned = Object.assign({}, x, { id: C.uid(), done: false, due: nd, createdAt: new Date().toISOString(), dueTime: x.dueTime || '' });
            delete spawned.completedAt;
            state.tasks.push(spawned);
          }
        }
        if (x.done) trackActivity('task_completed', 'tasks');
      }
      save(); renderNav(); renderView();
      if (spawned) toast('🔁 Next repeat added for ' + spawned.due);
      return;
    }
    const topicId = e.target.dataset.changeTopic;
    if (topicId) { const u = state.syllabus.find(v => v.id === e.target.dataset.unit); const tp = u && u.topics.find(v => v.id === topicId); if (tp) tp.done = e.target.checked; save(); renderView(); return; }
    if (e.target.classList && e.target.classList.contains('sc-subject')) { SC.slug = e.target.value; renderView(); return; }
    if (e.target.classList && e.target.classList.contains('ft-subject')) { FT.subjectSlug = e.target.value; FT.topicKey = ''; FT.topicTitle = ''; FT.unitTitle = ''; renderView(); return; }
    if (e.target.classList && e.target.classList.contains('ft-topic')) { const o = e.target.selectedOptions && e.target.selectedOptions[0]; FT.topicKey = e.target.value; FT.topicTitle = o ? (o.dataset.title || '') : ''; FT.unitTitle = o ? (o.dataset.unit || '') : ''; return; }
    if (e.target.classList && e.target.classList.contains('ft-mark')) { FT.markComplete = e.target.checked; return; }
    if (e.target.id === 'ovPeriod') { ovPeriod = e.target.value === 'last' ? 'last' : 'this'; renderView(); return; }
    if (e.target.id === 'hubStream') { hubStream = e.target.value; renderView(); return; }
    if (e.target.id === 'libLevelSel') { libLevelF = e.target.value; renderView(); return; }
    if (e.target.id === 'libStreamSel') { libStreamF = e.target.value; renderView(); return; }
    if (e.target.id === 'libSubjectSel') { libSubjectF = e.target.value; renderView(); return; }
    if (e.target.id === 'libVersionSel') { libVersionF = e.target.value; renderView(); return; }
    if (e.target.id === 'tbfLevel') { tbLevelF = e.target.value; renderView(); return; }
    if (e.target.id === 'tbfSubject') { tbSubjectF = e.target.value; renderView(); return; }
    if (e.target.id === 'tbfGrade') { tbGradeF = e.target.value; tbGradeFTouched = true; renderView(); return; }
    if (e.target.id === 'tbfLang') { tbLangF = e.target.value; renderView(); return; }
    const paperF = e.target.dataset && e.target.dataset.paperFilter;
    if (paperF && paperF in paperFilter) { if (paperF === 'level') paperLevelTouched = true; paperFilter[paperF] = e.target.value; renderView(); return; }
    const offEl = e.target.closest ? e.target.closest('[data-change-official]') : null;
    if (offEl) {
      const [subjectKey, itemKey] = offEl.dataset.changeOfficial.split('|');
      const struct = officialStructFor(subjectKey);
      const parts = (itemKey || '').split('/');
      const unit = struct && (struct.units || []).find(u => u.id === parts[0]);
      const topic = unit && (unit.topics || []).find(x => x.id === parts[1]);
      if (unit && topic) {
        const meta = { topicTitle: topic.title, unitTitle: unit.title };
        const status = offEl.checked ? 'completed' : 'not-started';
        C.setOfficialProgress(state, subjectKey, itemKey, status, meta);
        if (parts.length === 2 && topic.subtopics && topic.subtopics.length) {
          topic.subtopics.forEach(s2 => C.setOfficialProgress(state, subjectKey, itemKey + '/' + s2.id, status, meta));
        }
        save(); renderView();
      }
      return;
    }
    const tbEl = e.target.closest ? e.target.closest('[data-change-textbook]') : null;
    if (tbEl) {
      const [subjectKey, itemKey] = tbEl.dataset.changeTextbook.split('|');
      const found = findTextbookLeaf(subjectKey, itemKey);
      if (found) {
        const leaves = C.textbookLeafItems(found.book);
        const lf0 = leaves.find(lf => lf.key === itemKey || lf.topicKey === itemKey);
        const meta = {
          topicTitle: (lf0 && lf0.topic && lf0.topic.title) || (lf0 && lf0.sub && lf0.sub.title) || (lf0 && lf0.chapter.title) || '',
          chapterTitle: lf0 ? lf0.chapter.title : '',
          bookTitle: found.book.title || ''
        };
        const status = tbEl.checked ? 'completed' : 'not-started';
        C.setTextbookProgress(state, subjectKey, itemKey, status, meta);
        leaves.filter(lf => lf.topicKey === itemKey && lf.sub)
          .forEach(lf => C.setTextbookProgress(state, subjectKey, lf.key, status, meta));
        save(); renderView();
      }
      return;
    }
    const hubStatusEl = e.target.closest ? e.target.closest('[data-change-topic-status]') : null;
    if (hubStatusEl) {
      const u = state.syllabus.find(x => x.id === hubStatusEl.dataset.unit);
      const tp = u && (u.topics || []).find(x => x.id === hubStatusEl.dataset.topic);
      if (tp) { C.setTopicStatus(tp, hubStatusEl.value); save(); renderView(); }
      return;
    }
    const hubNoteEl = e.target.closest ? e.target.closest('[data-change-topic-note]') : null;
    if (hubNoteEl) {
      const u = state.syllabus.find(x => x.id === hubNoteEl.dataset.unit);
      const tp = u && (u.topics || []).find(x => x.id === hubNoteEl.dataset.topic);
      if (tp) { tp.note = hubNoteEl.value; save(); }
      return;
    }
    /* (legacy #focusSubject from the old Focus Centre timer is gone — the
       unified timer uses .ft-subject, handled with the FT pickers.) */
    if (e.target.id === 'taskSubjectFilter') { taskSubjectFilter = e.target.value; renderView(); return; }
    if (e.target.id === 'importFile' && e.target.files[0]) {
      const file = e.target.files[0];
      file.text().then(txt => {
        try {
          const imported = C.importJSON(txt);
          imported.user = state.user; imported.settings = state.settings;
          state = imported; editingNoteId = null; quiz = null;
          save(); renderNav(); renderView(); toast('✅ Backup imported successfully');
        } catch (err) { toast('❌ Could not import: ' + err.message); }
      }).catch(() => toast('❌ Could not read that file'));
    }
  });
  document.addEventListener('change', e => {
    if (e.target.name === 'date' && e.target.closest && e.target.closest('#logWorkForm')) {
      const lbl = e.target.closest('#logWorkForm').querySelector('.lw-customday');
      if (lbl) lbl.classList.toggle('hidden', e.target.value !== '__custom');
    }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'hubSearch') {
      hubSearchQ = e.target.value;
      const grid = $('#hubGrid'); if (grid) grid.innerHTML = hubCardsHtml();
      if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (err) {} }
      return;
    }
    if (e.target.id === 'mySearch') {
      mySearchQ = e.target.value;
      const list = $('#mySubjectsList'); if (list) list.innerHTML = mySubjectsHtml();
      if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (err) {} }
      return;
    }
    if (e.target.id === 'noteSearch') {
      noteQuery = e.target.value;
      const list = $('#notesList'); if (list) list.innerHTML = notesListHtml();
    }
  });

  function finishQuiz() {
    const total = quiz.questions.length, score = quiz.score;
    // quiz.picks[i] was recorded (capture-phase listener) when question i was answered.
    quiz.picks.forEach((pick, i) => {
      const q = quiz.questions[i];
      if (pick !== undefined && pick !== q.answer)
        state.mistakes.unshift({ id: C.uid(), question: q.question, correct: q.correct, myAnswer: q.options[pick] || '', subjectId: q.subjectId, reason: 'From quiz review', status: 'open', createdAt: new Date().toISOString() });
    });
    state.quizResults.push({ id: C.uid(), score, total, date: new Date().toISOString(), subjectId: quiz.subjectId || '' });
    toast(`🏁 Quiz finished: ${score}/${total} — wrong answers saved to Mistake Bank`);
    quiz = null;
    save(); renderNav(); showView('exams');
  }

  /* Optional cloud AI (OpenAI-compatible). Key lives ONLY in this device's
     settings (never synced — see sanitizeForCloud) and never in the repo. */
  const AI_PRESETS = {
    groq: { base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', label: 'Groq (free tier)' },
    openai: { base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', label: 'OpenAI' },
    openrouter: { base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', label: 'OpenRouter' },
    custom: { base: '', model: '', label: 'Custom (enter base URL + model)' }
  };
  function relevantNoteContext(q) {
    if (!state.notes || !state.notes.length) return '';
    const words = q.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3);
    let best = null, bestScore = 0;
    state.notes.forEach(n => {
      const hay = (n.title + ' ' + (n.tags || '') + ' ' + n.body).toLowerCase();
      const score = words.reduce((a, w) => a + (hay.includes(w) ? 1 : 0), 0);
      if (score > bestScore) { bestScore = score; best = n; }
    });
    return best && bestScore > 0 ? `From the student's note "${best.title}": ${C.summarizeText(best.body, 2)}` : '';
  }
  function buildTutorMessages(q) {
    const context = relevantNoteContext(q);
    const prof = state.profile && state.profile.complete
      ? ` Student profile: level ${state.profile.level || ''}, grade ${state.profile.grade || ''}, exam year ${state.profile.examYear || ''}, medium ${state.profile.medium || ''}, stream ${state.profile.stream || ''}, subjects ${(state.profile.subjects || []).join(', ')}.`
      : '';
    const system = 'You are ArrowStudy Tutor, a friendly school tutor in Sri Lanka for Mathematics, Biology, Physics, Chemistry and ICT (O/L and A/L level). Explain clearly in simple English with one short example, and end with a quick practice question. If the student writes in Sinhala or Tamil, reply in that language.' + prof + ' ' + context;
    const history = chat.slice(-6).map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.text }));
    return [{ role: 'system', content: system }, ...history, { role: 'user', content: q }];
  }
  /* Preferred path: Supabase Edge Function proxy holding the Groq key server-side.
     Works for every logged-in user with zero manual setup. */
  async function askProxyTutor(q) {
    const s = state.settings || {};
    const model = String(s.aiModel || '').trim() || undefined;
    const { data, error } = await cloud.functions.invoke('tutor-ai', { body: { messages: buildTutorMessages(q), model, feature: 'tutor' } });
    if (error) {
      let msg = error.message || 'proxy unavailable';
      try { const body = await error.context.json(); if (body && body.error && body.error.message) msg = body.error.message; } catch (e) { /* keep generic */ }
      throw new Error(msg);
    }
    const text = data && data.choices && data.choices[0] && data.choices[0].message && String(data.choices[0].message.content || '').trim();
    if (!text) throw new Error('empty reply from AI server');
    return text;
  }
  async function askCloudTutor(q) {
    const s = state.settings || {};
    const preset = AI_PRESETS[s.aiProvider] || AI_PRESETS.groq;
    const base = String(s.aiBaseUrl || preset.base).replace(/\/+$/, '');
    const model = String(s.aiModel || preset.model || '').trim();
    if (!base || !model) throw new Error('provider base URL / model not set in Settings');
    const messages = buildTutorMessages(q);
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 25000) : null;
    try {
      const res = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + String(s.aiApiKey).trim() },
        body: JSON.stringify({ model, messages }),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (!res.ok) {
        let msg = 'HTTP ' + res.status;
        try { const j = await res.json(); if (j.error && j.error.message) msg = j.error.message; } catch (e) { /* keep status */ }
        throw new Error(msg);
      }
      const data = await res.json();
      const text = data.choices && data.choices[0] && data.choices[0].message && String(data.choices[0].message.content || '').trim();
      if (!text) throw new Error('empty reply from provider');
      return text;
    } finally { if (timer) clearTimeout(timer); }
  }
  async function askTutor(q) {
    q = (q || '').trim(); if (!q) return;
    if (tutorBusy) { toast('⏳ AI is thinking — please wait for its reply.'); return; }
    tutorBusy = true;
    const prevUserQ = (chat.filter(m => m.role === 'user').pop() || {}).text || '';
    chat.push({ role: 'user', text: q });
    renderView();
    let box = $('#chatBox'); if (box) box.scrollTop = box.scrollHeight;
    let answer = null, cloudErr = '';
    // 1) Server proxy (Groq key held in Supabase secrets) — zero setup for logged-in users
    if (cloud && cloudUser) {
      try { answer = await askProxyTutor(q); } catch (e) { cloudErr = e && e.message ? e.message : 'connection failed'; }
    }
    // 2) Personal API key from Settings (optional fallback)
    if (!answer && state.settings && String(state.settings.aiApiKey || '').trim()) {
      try { answer = await askCloudTutor(q); cloudErr = ''; } catch (e) { cloudErr = e && e.message ? e.message : 'connection failed'; }
    }
    if (!answer) {
      answer = C.tutorAnswer(q, state, prevUserQ || undefined);
      lastFailedQ = cloudErr ? q : '';
      if (cloudErr) answer += `\n\n(Cloud AI couldn't connect: ${cloudErr}. I answered from my built-in lessons instead.)`;
    } else lastFailedQ = '';
    tutorBusy = false;
    chat.push({ role: 'bot', text: answer });
    renderView();
    box = $('#chatBox'); if (box) box.scrollTop = box.scrollHeight;
    const input = $('input[name="q"]'); if (input) input.focus();
  }

  /* Browser notification via the service worker (works in background tabs
     and on mobile) with a plain Notification fallback. Returns true when
     delivered. Clicking focuses/opens the app (sw notificationclick). */
  async function browserNotify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        if (reg && reg.showNotification) {
          await reg.showNotification(title, { body, icon: 'assets/branding/logo/png/arrowstudy-symbol.png', badge: 'icon.svg', tag: 'arrowstudy-' + Date.now() });
          return true;
        }
      }
    } catch (e) { /* fall through to plain Notification */ }
    try { new Notification(title, { body }); return true; } catch (e) { return false; }
  }

  async function checkReminders() {
    if (!state || !state.settings || !state.settings.reminders || !state.settings.reminders.enabled) return;
    const r = state.settings.reminders;
    let sent = {};
    try { sent = JSON.parse(localStorage.getItem('sb_reminder_sent') || '{}'); } catch (e) {}
    const today = todayISO(), now = new Date();
    let hits = [];
    state.tasks.filter(x => !x.done && x.due).forEach(tk => {
      const dl = C.normalizeDeadline(tk.due, tk.dueTime);
      if (!dl.date) return;
      let fire = false;
      if (r.lead === '1day') { const d = new Date(today + 'T00:00:00'); d.setDate(d.getDate() + 1); fire = dl.date === C.isoDay(d); }
      else if (r.lead === 'custom') {
        const timeStr = dl.time || r.time || '08:00';
        const parts = timeStr.split(':').map(Number);
        fire = dl.date === today && now.getHours() === parts[0] && now.getMinutes() === parts[1];
      } else fire = dl.date === today;
      const key = tk.id + '|' + dl.date + '|' + r.lead + '|' + (r.lead === 'custom' ? (dl.time || r.time) : '');
      if (fire && !sent[key]) { sent[key] = Date.now(); hits.push(tk); }
    });
    /* Streak-at-risk evening nudge + morning flashcards-due nudge (once/day each, deduped). */
    try {
      const frS = C.streakFreezeStatus(state, today);
      const sKey = 'streak|' + today;
      if (frS.atRisk && now.getHours() >= 17 && !sent[sKey]) {
        sent[sKey] = Date.now();
        browserNotify('ArrowStudy — streak', frS.available ? '🔥 Your streak ends tonight — study a few minutes or use a streak freeze on Home' : '🔥 Your streak ends tonight — study a few minutes to keep it!');
      }
      const dueN = (state.cards || []).filter(c => C.isDue(c)).length;
      const cKey = 'cards|' + today;
      if (dueN > 0 && now.getHours() >= 8 && !sent[cKey]) {
        sent[cKey] = Date.now();
        browserNotify('ArrowStudy — revision', `🔁 ${dueN} flashcard${dueN === 1 ? '' : 's'} due today — a few minutes keeps them fresh.`);
      }
    } catch (e) {}
    try { localStorage.setItem('sb_reminder_sent', JSON.stringify(sent)); } catch (e) {}
    if (hits.length) {
      const msg = '⏰ ' + t('reminders') + ': ' + hits.slice(0, 2).map(x => x.title).join(', ') + (hits.length > 2 ? ' (+' + (hits.length - 2) + ')' : '');
      let notified = false;
      if ('Notification' in window && Notification.permission === 'granted') { notified = await browserNotify('ArrowStudy — ' + t('upcomingDeadlines'), msg); }
      if (!notified) toast(msg);
    }
  }

  function notifItems() {
    if (!state) return [];
    const today = todayISO(), items = [];
    state.tasks.filter(x => !x.done && x.due).forEach(x => {
      const st = C.taskDeadlineStatus(x, today);
      if (st === 'overdue') items.push({ icon: '⚠️', title: x.title, sub: t('overdue') + ' · ' + x.due, nav: 'tasks', focus: 'calendar' });
      else if (st === 'due-today') items.push({ icon: '📅', title: x.title, sub: t('todayTasks') + (x.dueTime ? ' · ' + x.dueTime : ''), nav: 'tasks', focus: 'calendar' });
    });
    state.exams.filter(e => e.date >= today).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 2).forEach(e => {
      const days = Math.ceil((new Date(e.date) - new Date(today)) / 864e5);
      if (days <= 7) items.push({ icon: '🎓', title: e.title, sub: e.date + ' · ' + days + 'd', nav: 'exams', focus: '' });
    });
    const dueCards = state.cards.filter(c => C.isDue(c)).length;
    if (dueCards) items.push({ icon: '🔁', title: dueCards + ' flashcards due', sub: t('revisionDue'), nav: 'revision', focus: '' });
    const wk = topicWeakList();
    if (wk.length) items.push({ icon: '⚠️', title: wk.length + ' ' + t('weakTopics'), sub: wk[0].subject + ': ' + wk[0].title, nav: 'curriculum', focus: '' });
    try {
      const frS = C.streakFreezeStatus(state);
      if (frS.atRisk && new Date().getHours() >= 17) items.unshift({ icon: '🔥', title: 'Your streak ends tonight!', sub: frS.available ? 'Study a few minutes or use a streak freeze on Home' : 'Study a few minutes to keep your streak', nav: 'dashboard', focus: '' });
    } catch (e) {}
    return items.slice(0, 8);
  }
  function updateNotifBadge() {
    const n = state ? notifItems().length : 0;
    const badge = $('#notifBadge');
    if (badge) { badge.textContent = n > 9 ? '9+' : String(n); badge.classList.toggle('hidden', !n); }
    $$('.mobile-notif-badge').forEach(b => { b.textContent = n > 9 ? '9+' : String(n); b.classList.toggle('hidden', !n); });
  }
  function renderNotifications() {
    const panel = $('#notifPanel'); if (!panel) return;
    const items = notifItems();
    panel.innerHTML = `<div class="pop-head">${esc(t('notifications'))}</div>` + (items.length
      ? items.map(it => `<button type="button" class="notif-row" data-nav="${it.nav}" data-focus="${it.focus || ''}"><span>${it.icon}</span><span class="grow"><b>${esc(it.title)}</b><small>${esc(it.sub)}</small></span></button>`).join('')
      : `<p class="empty" style="padding:18px">${esc(t('notifEmpty'))} 🎉</p>`);
  }

  function downloadBackup() {
    const blob = new Blob([C.exportJSON(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'arrowstudy-backup-' + todayISO() + '.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('⬇ Backup downloaded — keep it safe!');
  }

  /* Esc closes transient panels (completion pass). */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closePops();
    const ms = $('#moreSheet'); if (ms) ms.classList.add('hidden');
  });

  document.addEventListener('submit', e => {
    const f = e.target; if (!state) return;
    /* Double-submit guard: a rapid second submit of the same form is ignored briefly. */
    if (f.dataset && f.dataset.sbBusy) { e.preventDefault(); return; }
    if (f.dataset) { f.dataset.sbBusy = '1'; setTimeout(() => { delete f.dataset.sbBusy; }, 1200); }
    if (f.classList && f.classList.contains('commCommentForm')) {
      e.preventDefault();
      const c = commLoad(); const p = c.posts.find(x => x.id === f.dataset.postId);
      const body = val(f, 'body').trim();
      if (p && body) { p.comments = [...(p.comments || []), { author: state.user.name, body, createdAt: Date.now() }]; commSave(c); }
      renderView(); return;
    }
    if (!f.id) return;
    if (f.id === 'paperSearchForm') {
      e.preventDefault();
      paperFilter.q = (f.querySelector('#paperQ') || {}).value || '';
      renderView(); return;
    } else if (f.id === 'commPostForm') {
      e.preventDefault();
      const c = commLoad(); const gid = val(f, 'groupId'); const body = val(f, 'body').trim();
      const g = c.groups.find(x => x.id === gid);
      if (g && body && (commMember(g, state.user.name) || g.owner === state.user.name)) {
        c.posts.push({ id: C.uid(), groupId: gid, author: state.user.name, body, likes: [], comments: [], createdAt: Date.now() });
        commSave(c); toast('✅ Posted');
      }
      renderView(); return;
    } else if (f.id === 'commGroupForm') {
      e.preventDefault();
      const c = commLoad();
      const name = val(f, 'name').trim();
      if (name) {
        const g = { id: C.uid(), name, cat: val(f, 'cat'), visibility: val(f, 'visibility'), owner: state.user.name, members: [state.user.name], requests: [] };
        c.groups.push(g); commSelectedGroupId = g.id; commSave(c); toast('✅ Group created');
      }
      renderView(); return;
    }
    if (f.id === 'proPayForm') {
      e.preventDefault();
      const fileEl = f.querySelector('[name="proof"]');
      const file = fileEl && fileEl.files && fileEl.files[0] ? fileEl.files[0] : null;
      const chosenPlan = (f.querySelector('input[name="plan"]:checked') || {}).value || 'monthly';
      const planDef = C.proPlanDef(chosenPlan);
      const finish = proofUrl => {
        const entry = C.submitProRequest(state, { plan: chosenPlan, reference: val(f, 'reference'), note: val(f, 'note'), proofName: file ? file.name : '' });
        if (proofUrl) entry.proofUrl = proofUrl;
        /* Also drop a slip row the owner sees in Admin -> Payments. Best-effort:
           if the table/RPC is not deployed yet, the synced-state request above
           still shows in Admin -> Users, so nothing is ever lost. */
        try {
          if (cloud && cloudUser) {
            cloud.from('pro_payments').insert({
              user_id: cloudUser.id,
              user_email: state.user.email || cloudUser.email || '',
              user_name: state.user.name || '',
              amount_lkr: entry.amount,
              plan: entry.plan,
              months: entry.months,
              method: 'manual-bank-transfer',
              reference: entry.reference || '',
              note: entry.note || '',
              proof_url: proofUrl || '',
              proof_name: entry.proofName || ''
            }).then(() => {}).catch(() => {});
          }
        } catch (e) { /* best-effort slip */ }
        save(); renderView();
        toast('💳 Payment noted! Pro activates once verified (usually within a day).');
      };
      if (file) { uploadProProof(file).then(finish).catch(() => finish('')); }
      else finish('');
      return;
    } else if (f.id === 'logWorkForm') {
      e.preventDefault();
      const mins = Math.max(1, Math.min(600, Math.floor(+val(f, 'minutes') || 0)));
      const daySel = val(f, 'date');
      const logDate = daySel === '__custom' ? (val(f, 'customDate') || todayISO()) : (daySel || todayISO());
      const rec = C.logStudySession(state, {
        subjectId: val(f, 'subjectId'), minutes: mins, topic: val(f, 'topic'),
        kind: val(f, 'kind') || 'self', date: logDate
      });
      trackActivity('session_completed', 'dashboard');
      toast(`📝 Logged ${mins} min — added to your progress! 🔥` + (rec.xpAwarded ? ' +10 XP' : ''));
    } else if (f.id === 'sessionForm') {
      e.preventDefault();
      const mins = Math.max(1, +val(f, 'minutes') || 0);
      /* Grade stamp (Phase E): recorded from the central grade at write time —
         existing records are never backfilled. Unstamped items surface as
         'ungraded' in analytics, never mislabelled. */
      state.sessions.push({ id: C.uid(), subjectId: val(f, 'subjectId'), minutes: mins, date: todayISO(), topic: val(f, 'topic'), grade: C.effectiveGrade(state).grade || '' });
      trackActivity('session_completed', 'dashboard');
      toast(`⏱️ Logged ${mins} min — keep the streak alive! 🔥`);
    } else if (f.id === 'taskForm') {
      e.preventDefault();
      const noDlEl = f.elements.namedItem('noDeadline');
      const dl = C.normalizeDeadline(noDlEl && noDlEl.checked ? '' : val(f, 'due'), noDlEl && noDlEl.checked ? '' : val(f, 'dueTime'));
      const data = { title: val(f, 'title'), subjectId: val(f, 'subjectId'), due: dl.date, dueTime: dl.time, priority: val(f, 'priority') || 'medium', recur: (val(f, 'recur') || 'never'), estMinutes: Math.max(1, Math.min(600, Math.floor(+val(f, 'estMinutes') || 0))) || '' };
      const editId = val(f, 'editId');
      if (editId) {
        const tk = state.tasks.find(x => x.id === editId);
        if (tk) Object.assign(tk, data);
        toast('✏️ Task updated');
      } else {
        /* Grade stamp at write time (Phase E) — never backfilled onto existing tasks. */
        data.grade = C.effectiveGrade(state).grade || '';
        state.tasks.push(Object.assign({ id: C.uid(), done: false, createdAt: new Date().toISOString() }, data));
        toast('✅ Task added');
      }
      editingTaskId = null;
    } else if (f.id === 'subjectForm') {
      e.preventDefault();
      const subjName = val(f, 'name').trim();
      // Link to the Curriculum Hub catalogue when the name matches in any
      // language, so Hub and My Syllabus stay in sync for this subject.
      const cat = C.matchCatalogueSubject(subjName, (window.SB_Curriculum ? SB_Curriculum.ALL : []));
      const existing = cat ? personalSubjectFor(cat) : null;
      if (existing && !existing.deselected) { toast('🔗 “' + existing.name + '” is already in My Syllabus (synced with the Curriculum Hub)'); }
      else if (existing && existing.deselected) { existing.deselected = false; toast('🔗 “' + existing.name + '” added back to My Syllabus'); }
      else {
        const rec = { id: C.uid(), name: subjName, color: val(f, 'color') || '#7c6cff' };
        if (cat) rec.slug = cat.id;
        state.subjects.push(rec);
        toast(cat ? '🎨 Subject added — synced with the Curriculum Hub 🔗' : '🎨 Subject added');
      }
    } else if (f.id === 'unitForm') {
      e.preventDefault();
      state.syllabus.push({ id: C.uid(), subjectId: val(f, 'subjectId'), title: val(f, 'title'), topics: [] });
      toast('📚 Unit added');
    } else if (f.id === 'topicForm') {
      e.preventDefault();
      const u = state.syllabus.find(x => x.id === val(f, 'unitId'));
      if (u) u.topics.push({ id: C.uid(), title: val(f, 'title'), done: false });
      toast('✓ Topic added');
    } else if (f.id === 'noteForm') {
      e.preventDefault();
      const data = { title: val(f, 'title'), subjectId: val(f, 'subjectId'), tags: val(f, 'tags'), body: val(f, 'body'), updatedAt: new Date().toISOString() };
      const id = val(f, 'editId');
      if (id) { const n = state.notes.find(x => x.id === id); if (n) Object.assign(n, data); toast('✏️ Note updated'); }
      else { state.notes.unshift(Object.assign({ id: C.uid(), pinned: false }, data)); toast('📝 Note saved to Study Lab'); }
      editingNoteId = null;
    } else if (f.id === 'labForm') {
      e.preventDefault();
      const text = val(f, 'text'), sid = val(f, 'subjectId');
      const mode = (e.submitter && e.submitter.value) || 'summarise';
      if (mode === 'cards') {
        const made = C.makeFlashcardsFromText(text, sid);
        made.forEach(c => state.cards.unshift(c));
        labResult = made.length
          ? `🔁 Created <b>${made.length} flashcards</b> — find them in the Revision Centre! ${made.map(c => `<div style="margin-top:6px">• ${esc(c.front)}</div>`).join('')}`
          : 'No “X is …” sentences found. Try sentences like “Photosynthesis is the process…”';
        toast(made.length ? `🔁 ${made.length} flashcards created!` : 'No flashcards could be detected in that text.');
      } else {
        const sum = C.summarizeText(text, 3);
        labResult = sum ? `✨ <b>Summary:</b> ${esc(sum)}` : 'Please paste some text first.';
      }
      save(); renderView(); return;
    } else if (f.id === 'tutorForm') {
      e.preventDefault(); askTutor(val(f, 'q')); return;
    } else if (f.id === 'examForm') {
      e.preventDefault();
      state.exams.push({ id: C.uid(), title: val(f, 'title'), subjectId: val(f, 'subjectId'), date: val(f, 'date'), notes: val(f, 'notes'), grade: C.effectiveGrade(state).grade || '' });
      toast('📝 Exam added — countdown started!');
    } else if (f.id === 'mistakeForm') {
      e.preventDefault();
      state.mistakes.unshift({ id: C.uid(), question: val(f, 'question'), correct: val(f, 'correct'), myAnswer: val(f, 'myAnswer'), subjectId: val(f, 'subjectId'), reason: val(f, 'reason'), status: 'open', createdAt: new Date().toISOString() });
      toast('🎯 Saved to Mistake Bank');
    } else if (f.id === 'cardForm') {
      e.preventDefault();
      state.cards.unshift({ id: C.uid(), front: val(f, 'front'), back: val(f, 'back'), subjectId: val(f, 'subjectId'), reps: 0, lapses: 0, interval: 0, ease: 250, dueAt: new Date().toISOString() });
      toast('🃏 Flashcard added — due today!');
    } else if (f.id === 'quizStartForm') {
      e.preventDefault();
      const sid = val(f, 'subjectId'), count = Math.max(1, +val(f, 'count') || 5);
      const pool = sid ? state.cards.filter(c => c.subjectId === sid) : state.cards;
      if (pool.length < 2) { toast('⚠️ You need at least 2 flashcards for a quiz. Add some in Revision Centre or Study Lab.'); return; }
      quiz = { questions: C.generateQuiz(pool, count), idx: 0, score: 0, picked: null, picks: [], subjectId: sid };
      renderView(); window.scrollTo({ top: 0 }); return;
    } else if (f.id === 'onboardingForm') {
      e.preventDefault();
      const nm = val(f, 'name'), errEl = $('#obError');
      if (nm.length < 2) { if (errEl) errEl.textContent = 'Please enter your name.'; return; }
      const lvl = val(f, 'level') || '';
      const gr = val(f, 'tGrade') || '';
      if (lvl && gr && !C.isValidGradeForLevel(lvl, gr)) { if (errEl) errEl.textContent = lvl === 'A/L' ? 'A/L grades are 12 and 13.' : 'O/L grades are 9, 10 and 11.'; return; }
      let slugs = $$('input[name="subject"]:checked', f).map(el => el.value);
      let subjectsPending = false;
      const pendingEl = f.elements.namedItem('subjectsPending');
      if (lvl === 'A/L') {
        if (pendingEl && pendingEl.checked) { subjectsPending = true; slugs = []; }
        else {
          slugs = ['main1', 'main2', 'main3'].map(n => val(f, n));
          const v = C.validateMainSubjectSelection(slugs, lvl);
          if (!v.ok) { if (errEl) errEl.textContent = v.errors.includes('distinct') ? 'Your three subjects must be different.' : v.errors.includes('general-not-main') ? 'General English / Common General Test are separate — they cannot be main subjects.' : 'Choose exactly three main subjects (or tick “Not decided yet”).'; return; }
        }
      }
      if (lvl === 'O/L' && !slugs.length) { if (errEl) errEl.textContent = t('chooseAtLeastOne'); return; }
      const names = slugs.map(id => (window.SB_Curriculum && SB_Curriculum.byId[id] ? SB_Curriculum.byId[id].name : id));
      slugs.forEach((slug, i) => {
        if (!state.subjects.some(s => s.slug === slug || s.name === names[i])) {
          const cat = window.SB_Curriculum && SB_Curriculum.byId[slug];
          state.subjects.push({ id: C.uid(), name: names[i], color: (cat && cat.color) || '#7c6cff', slug });
        }
      });
      /* Legacy auto-assigned subjects (no catalogue slug, no syllabus units,
         not part of this explicit selection) are deselected — hidden from the
         active curriculum everywhere, but ALL records are preserved. */
      {
        const withUnits = new Set((state.syllabus || []).map(u => u.subjectId));
        state.subjects.forEach(s => {
          if (!s.slug && !withUnits.has(s.id) && !names.includes(s.name)) s.deselected = true;
        });
      }
      state.user.name = nm;
      state.settings.lang = val(f, 'lang') || state.settings.lang || 'en';
      state.profile = Object.assign({}, state.profile || {}, {
        level: lvl, grade: val(f, 'tGrade') || '', examYear: val(f, 'tYear') ? +val(f, 'tYear') : '',
        medium: val(f, 'tMedium') || '', stream: val(f, 'tStream') || '',
        subjects: names, subjectIds: slugs,
        mainSubjects: slugs.map((id, i) => ({ id, name: names[i], position: i + 1 })),
        subjectsPending,
        generalEnglish: !!(f.elements.namedItem('generalEnglish') || {}).checked,
        commonGeneralTest: !!(f.elements.namedItem('commonGeneralTest') || {}).checked,
        registrationStatus: subjectsPending ? 'subjects_pending' : 'completed',
        subjectsConfirmed: !subjectsPending, needsSubjectConfirmation: false,
        createdAt: (state.profile && state.profile.createdAt) || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        complete: true
      });
      const accs = accounts(); if (accs[state.user.email]) { accs[state.user.email].name = nm; saveAccounts(accs); }
      hideOnboarding(); applySettings(); save(); renderNav(); renderView();
      toast('🎉 ' + t('welcomeBack') + ', ' + nm.split(' ')[0] + '!');
      return;
    } else if (f.id === 'settingsForm') {
      e.preventDefault();
      const nm = val(f, 'name');
      if (nm.length >= 2) { state.user.name = nm; const a = accounts(); if (a[state.user.email]) { a[state.user.email].name = nm; saveAccounts(a); } }
      state.settings.lang = val(f, 'lang') || 'en';
      state.settings.theme = val(f, 'theme') || 'dark';
      if (!state.profile) state.profile = { level: '', subjects: [], complete: false };
      const newLevel = val(f, 'tLevel') || '', newGrade = val(f, 'tGrade') || '';
      if (newLevel && newGrade && !C.isValidGradeForLevel(newLevel, newGrade)) { toast(newLevel === 'A/L' ? '⚠️ A/L grades are 12 and 13.' : '⚠️ O/L grades are 9, 10 and 11.'); return; }
      const oldLevel = C.normalizeLevel(state.profile.level);
      state.profile.level = newLevel;
      state.profile.grade = newGrade;
      if (oldLevel && C.normalizeLevel(newLevel) && oldLevel !== C.normalizeLevel(newLevel)) {
        /* Level change: archive the other level's subjects — never delete progress. */
        const other = oldLevel === 'O/L' ? 'AL' : 'OL';
        state.subjects.forEach(s => { const cat = window.SB_Curriculum && s.slug && SB_Curriculum.byId[s.slug]; if (cat && cat.level === other) C.archiveSubject(state, s.id); });
        toast('Level changed — previous subjects archived safely (nothing deleted).');
      }
      state.profile.examYear = val(f, 'tYear') ? +val(f, 'tYear') : '';
      state.profile.medium = val(f, 'tMedium') || '';
      state.profile.stream = val(f, 'tStream') || '';
      state.profile.firstName = val(f, 'firstName') || ''; state.profile.lastName = val(f, 'lastName') || '';
      state.profile.displayName = val(f, 'displayName') || nm; state.profile.school = val(f, 'school') || '';
      state.profile.schoolVisibility = val(f, 'schoolVisibility') || 'private';
      state.profile.updatedAt = new Date().toISOString();
      state.settings.supabaseUrl = val(f, 'supabaseUrl');
      state.settings.supabaseKey = val(f, 'supabaseKey');
      state.settings.aiProvider = val(f, 'aiProvider') || 'groq';
      state.settings.aiModel = val(f, 'aiModel');
      state.settings.aiBaseUrl = val(f, 'aiBaseUrl');
      state.settings.aiApiKey = val(f, 'aiApiKey');
      const remEl = f.elements.namedItem('remindEnabled');
      state.settings.reminders = { enabled: !!(remEl && remEl.checked), lead: val(f, 'remindLead') || '1day', time: val(f, 'remindTime') || '08:00' };
      const wEl = f.elements.namedItem('widgetHideQuestions');
      state.settings.widgetHideQuestions = wEl ? !!wEl.checked : true;
      state.settings.examDate = val(f, 'examDate') || '';
      state.settings.dailyGoalMin = Math.max(5, Math.min(600, +val(f, 'dailyGoalMin') || 60));
      state.settings.accent = val(f, 'accent') || '';
      state.settings.fontScale = Math.max(80, Math.min(150, +val(f, 'fontScale') || 100));
      // Default countdown date from level + exam year (A/L Aug 1, O/L Dec 1)
      // when the field is empty or still holds a previous auto-generated date.
      const autoExam = C.defaultExamDate(state.profile.level, state.profile.examYear);
      if (autoExam && (!state.settings.examDate || /^\d{4}-(08|12)-01$/.test(state.settings.examDate))) state.settings.examDate = autoExam;
      if (state.settings.reminders.enabled && 'Notification' in window) { try { Notification.requestPermission(); } catch (e) {} }
      applySettings(); save(); renderNav(); renderView();
      toast('✅ Settings saved'); return;
    } else if (f.id === 'bugForm') {
      e.preventDefault();
      const msg = val(f, 'message');
      if (msg.length < 4) { toast('Please describe the problem in a sentence or two.'); return; }
      const payload = { page: location.pathname + '#' + view, ua: navigator.userAgent, errors: recentErrorLog() };
      if (cloud && cloudUser) {
        cloud.rpc('sb_submit_bug', { p_page: payload.page, p_message: msg, p_extra: payload }).then(({ error }) => {
          if (error) {
            try { const q = JSON.parse(localStorage.getItem('sb_bug_queue') || '[]'); q.push({ msg, payload, at: new Date().toISOString() }); localStorage.setItem('sb_bug_queue', JSON.stringify(q)); } catch (err) {}
            toast('⚠ Could not send right now — report saved on this device.');
          } else {
            toast('🐞 Bug report sent — thank you!');
          }
        }).catch(() => toast('⚠ Could not send right now — please try again when online.'));
      } else {
        try { const q = JSON.parse(localStorage.getItem('sb_bug_queue') || '[]'); q.push({ msg, payload, at: new Date().toISOString() }); localStorage.setItem('sb_bug_queue', JSON.stringify(q)); } catch (err) {}
        toast('🐞 Report saved on this device. Sign in with a cloud account to send it to the team.');
      }
      f.reset();
      return;
    } else return;
    save(); renderNav(); renderView();
  });

  const globalSearch = $('#globalSearch');
  if (globalSearch) globalSearch.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const q = e.target.value.trim().toLowerCase();
      const inTasks = state && state.tasks.some(x => x.title.toLowerCase().includes(q));
      const inNotes = state && state.notes.some(x => (x.title + ' ' + x.body + ' ' + (x.tags || '')).toLowerCase().includes(q));
      if (inTasks && !inNotes) showView('tasks', 'tasks');
      else { noteQuery = e.target.value.trim(); showView('notes', 'list'); }
    }
  });

  if (window.matchMedia) {
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (state && state.settings.theme === 'system') applySettings(); }); } catch (e) {}
  }
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      const s = $('#globalSearch'); if (s) s.focus();
    }
  });
  $('#langSelect').addEventListener('change', e => {
    if (!state) return;
    state.settings.lang = e.target.value; applySettings(); save(); renderNav(); renderView();
  });
  // Mobile theme switcher (sidebar switcher is desktop-only): applies immediately + persists like every other theme control.
  const mobileThemeSel = $('#mobileThemeSelect');
  if (mobileThemeSel) mobileThemeSel.addEventListener('change', e => {
    if (!state) return;
    state.settings.theme = e.target.value; applySettings(); save();
  });
  $('#logoutBtn').addEventListener('click', logout);

  /* record quiz picks: intercept answer clicks before the generic handler renders */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action="quiz-answer"]');
    if (el && quiz && quiz.picked === null) quiz.picks[quiz.idx] = +el.dataset.idx;
  }, true);

  initAuth();
})();
