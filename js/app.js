/* StudyX UI — vanilla JS, local-first (localStorage). All data stays on device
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
  let flipped = false, editingNoteId = null, noteQuery = '';
  let quiz = null, labResult = '';
  let chat = [];

  /* ---------- cloud (Supabase) — optional; local-only mode if not configured ---------- */
  const SB_CFG = window.SB_CONFIG || {};
  let cloud = null, cloudUser = null, cloudTimer = null, suppressCloud = false;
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
  async function pushCloudState() {
    if (!cloud || !cloudUser || !state) return;
    try {
      const nowIso = new Date().toISOString();
      const { error } = await cloud.from('study_state').upsert(
        { user_id: cloudUser.id, state: C.sanitizeForCloud(state), updated_at: nowIso },
        { onConflict: 'user_id' });
      if (error) throw error;
      suppressCloud = true; state.lastSyncedAt = nowIso; save(); suppressCloud = false;
    } catch (e) { /* offline: local save already happened, retried on next change */ }
  }
  async function fetchCloudState(user) {
    try {
      const { data, error } = await cloud.from('study_state').select('state').eq('user_id', user.id).maybeSingle();
      if (!error && data && data.state) return data.state;
    } catch (e) { /* fall back to local cache */ }
    return null;
  }
  async function enterCloudApp(user, fallbackName) {
    cloudUser = user;
    const email = user.email;
    const name = (user.user_metadata && user.user_metadata.full_name) || fallbackName || email.split('@')[0];
    const remote = await fetchCloudState(user);
    const initial = remote || loadState(email) || C.blankState({ name, email });
    initial.user = { name: (initial.user && initial.user.name && initial.user.name !== 'Student') ? initial.user.name : name, email };
    enterApp(email, initial);
  }

  const NAV = [
    ['dashboard', '🏠'], ['tasks', '📅'], ['syllabus', '📚'], ['notes', '🧪'],
    ['tutor', '🤖'], ['exams', '📝'], ['mistakes', '🎯'], ['revision', '🔁'],
    ['analytics', '📊'], ['settings', '⚙️']
  ];
  const t = k => window.sbT(k, state ? state.settings.lang : 'en');
  const subj = id => (state.subjects.find(s => s.id === id) || {}).name || '—';
  const subjColor = id => (state.subjects.find(s => s.id === id) || {}).color || '#7c6cff';
  const subjectOptions = (sel, allLabel) =>
    (allLabel ? `<option value="">${esc(allLabel)}</option>` : '') +
    state.subjects.map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');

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
  }
  function loadState(email) {
    try { const raw = localStorage.getItem(stateKey(email)); if (raw) return JSON.parse(raw); } catch (e) { /* fall through */ }
    return null;
  }
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 3800);
  }

  /* ---------- auth ---------- */
  function enterApp(email, freshState) {
    state = freshState || loadState(email) || C.blankState(accounts()[email] ? { name: accounts()[email].name, email } : { name: 'Student', email });
    C.ensureDefaultSubjects(state); // older accounts get any missing default subjects (Maths/Bio/Physics/Chemistry/ICT)
    if (!chat.length) chat = [{ role: 'bot', text: C.tutorAnswer('hello', state) }];
    localStorage.setItem(SES_KEY, email);
    $('#authScreen').classList.add('hidden');
    $('#app').classList.remove('hidden');
    applySettings(); renderNav(); showView('dashboard'); save();
  }
  function logout() {
    if (cloud && cloudUser) { cloud.auth.signOut().catch(() => {}); cloudUser = null; }
    localStorage.removeItem(SES_KEY);
    state = null; chat = []; quiz = null;
    $('#app').classList.add('hidden'); $('#authScreen').classList.remove('hidden');
  }
  function initAuth() {
    $$('.auth-tab').forEach(b => b.addEventListener('click', () => {
      $$('.auth-tab').forEach(x => x.classList.toggle('active', x === b));
      const login = b.dataset.authTab === 'login';
      $('#loginForm').classList.toggle('hidden', !login);
      $('#signupForm').classList.toggle('hidden', login);
    }));
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const email = val(e.target, 'email').toLowerCase(), pass = val(e.target, 'password');
      const loginErr = $('#loginError');
      if (cloud) {
        loginErr.textContent = 'Signing in…';
        const { data, error } = await cloud.auth.signInWithPassword({ email, password: pass });
        if (error) { loginErr.textContent = /invalid/i.test(error.message) ? 'Email or password is incorrect. New here? Create an account above.' : error.message; return; }
        loginErr.textContent = '';
        await enterCloudApp(data.user);
        toast('☁️ Welcome back — your data is synced across devices!');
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
        toast(`Welcome to StudyX, ${name}! 🎓 Your account now works on every device.`);
        return;
      }
      const accs = accounts();
      if (accs[email]) return err.textContent = 'An account with this email already exists. Please log in.';
      accs[email] = { name, passHash: C.hashPassword(pass) }; saveAccounts(accs);
      enterApp(email, C.blankState({ name, email }));
      toast(`Welcome to StudyX, ${name}! 🎓 Add a subject in Syllabus Tracker to begin.`);
    });
    $('#demoBtn').addEventListener('click', () => {
      cloudUser = null; // demo mode is local-only, never pushed to cloud
      const email = 'demo@studyx.local';
      const accs = accounts(); accs[email] = { name: 'Demo Student', passHash: C.hashPassword('demo1234') }; saveAccounts(accs);
      const seeded = C.seedDemo(); seeded.user = { name: 'Demo Student', email };
      localStorage.setItem(stateKey(email), JSON.stringify(seeded));
      enterApp(email, seeded);
      toast('Demo loaded — explore Tasks, Revision, the AI Tutor and more! 🚀');
    });
    const restoreLocal = () => {
      const session = localStorage.getItem(SES_KEY);
      if (session && accounts()[session]) enterApp(session);
    };
    if (cloud) {
      const note = document.querySelector('[data-i18n-auth]');
      if (note) note.textContent = 'Your account syncs securely — log in on any device with the same email and password.';
      cloud.auth.getSession().then(async ({ data }) => {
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
    return { tasks: a.dueCards ? 0 : 0, revision: a.dueCards, mistakes: a.openMistakes, exams: state.exams.filter(e => e.date >= todayISO()).length };
  }
  function renderNav() {
    const b = badges();
    const html = NAV.map(([id, icon]) => {
      const count = id === 'revision' ? b.revision : id === 'mistakes' ? b.mistakes : 0;
      return `<button type="button" class="nav-link ${view === id ? 'active' : ''}" data-nav="${id}"><span>${icon}</span><span>${esc(t(id === 'notes' ? 'studyLab' : id))}</span>${count ? `<span class="count">${count}</span>` : ''}</button>`;
    }).join('');
    $('#sideNav').innerHTML = html; $('#mobileNav').innerHTML = html;
    $('#userNameSide').textContent = state.user.name;
    $('#userAvatar').textContent = (state.user.name[0] || 'S').toUpperCase();
    $('#logoutBtn').textContent = '🚪 ' + t('logout');
    const titles = { dashboard: t('welcomeBack') + ', ' + state.user.name.split(' ')[0] + ' 👋', tasks: t('tasks'), syllabus: t('syllabus'), notes: t('studyLab'), tutor: t('tutor'), exams: t('exams'), mistakes: t('mistakes'), revision: t('revision'), analytics: t('analytics'), settings: t('settings') };
    $('#viewTitle').textContent = titles[view];
    $('#viewSub').textContent = { dashboard: new Date().toLocaleDateString(state.settings.lang === 'si' ? 'si-LK' : state.settings.lang === 'ta' ? 'ta-LK' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), tutor: t('tutorHint'), notes: 'Notes + AI tools: summarise text and auto-make flashcards.', revision: t('revisionDue') }[view] || '';
  }
  function applySettings() {
    document.documentElement.dataset.theme = state.settings.theme;
    document.documentElement.lang = state.settings.lang === 'si' ? 'si' : state.settings.lang === 'ta' ? 'ta' : 'en';
    $('#langSelect').value = state.settings.lang;
    $('#themeBtn').textContent = state.settings.theme === 'dark' ? '☀️' : '🌙';
  }
  function showView(v) { view = v; flipped = false; renderNav(); renderView(); window.scrollTo({ top: 0 }); }
  function renderView() {
    const root = $('#viewRoot');
    const renders = { dashboard: vDashboard, tasks: vTasks, syllabus: vSyllabus, notes: vNotes, tutor: vTutor, exams: vExams, mistakes: vMistakes, revision: vRevision, analytics: vAnalytics, settings: vSettings };
    root.innerHTML = (renders[view] || vDashboard)();
  }
  const barsHtml = data => `<div class="bars">${data.map(d => `<div class="col"><small>${d.minutes ? d.minutes + 'm' : ''}</small><div class="bar" style="height:${Math.max(3, data._max ? d.minutes / data._max * 100 : 0)}%"></div><small>${esc(d.label || d.date.slice(5))}</small></div>`).join('')}</div>`;
  const taskItem = tk => `
    <div class="item ${tk.done ? 'done' : ''}">
      <input type="checkbox" class="check" data-change-task="${tk.id}" ${tk.done ? 'checked' : ''} aria-label="Mark done" />
      <div class="grow"><span class="title">${esc(tk.title)}</span>
      <small><span class="pill-dot" style="background:${subjColor(tk.subjectId)}"></span>${esc(subj(tk.subjectId))} · ${esc(tk.due || '')}</small></div>
      <span class="chip ${esc(tk.priority)}">${esc(t(tk.priority) !== tk.priority ? t(tk.priority) : tk.priority)}</span>
      <button type="button" class="icon-btn" data-action="task-del" data-id="${tk.id}">🗑</button>
    </div>`;

  /* ---------- views ---------- */
  function vDashboard() {
    const a = C.computeAnalytics(state), today = todayISO();
    const todays = state.tasks.filter(x => !x.done && x.due && x.due <= today).sort((x, y) => x.due.localeCompare(y.due));
    const exams = [...state.exams].filter(e => e.date >= today).sort((x, y) => x.date.localeCompare(y.date)).slice(0, 3);
    const max7 = Math.max(...a.last7.map(d => d.minutes), 1); a.last7._max = max7;
    const syl = C.syllabusProgress(state);
    return `
    <div class="cards-row">
      <div class="stat-card"><small>📅 ${esc(t('todayTasks'))}</small><span class="big">${todays.length}</span></div>
      <div class="stat-card"><small>🔁 ${esc(t('cardsDue'))}</small><span class="big">${a.dueCards}</span></div>
      <div class="stat-card"><small>🔥 ${esc(t('studyStreak'))}</small><span class="big">${a.streak}</span></div>
      <div class="stat-card"><small>🎯 ${esc(t('openMistakes'))}</small><span class="big">${a.openMistakes}</span></div>
    </div>
    <div class="grid-2">
      <div class="panel"><h3>📅 ${esc(t('todayTasks'))}</h3><p class="sub">${a.overdueTasks ? `⚠️ ${a.overdueTasks} ${esc(t('overdue'))}` : new Date().toLocaleDateString()}</p>
        ${todays.length ? todays.map(taskItem).join('') : `<p class="empty">🎉 ${esc(t('noTasks'))}</p>`}
        <button type="button" class="btn btn-ghost btn-sm" data-nav="tasks">📅 ${esc(t('tasks'))}</button></div>
      <div class="panel"><h3>⏱️ ${esc(t('logSession'))}</h3><p class="sub">${esc(t('totalStudy'))}: <b>${a.totalHours} ${esc(t('hours'))}</b></p>
        <form id="sessionForm" class="inline-form">
          <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
          <label>${esc(t('minutes'))}<input type="number" name="minutes" min="1" max="600" value="25" required /></label>
          <label>${esc(t('topic'))}<input type="text" name="topic" placeholder="Algebra…" /></label>
          <button class="btn btn-primary" type="submit">+ ${esc(t('save'))}</button>
        </form>
        <h3 style="margin-top:14px">📚 ${esc(t('syllabus'))} · ${syl.pct}%</h3>
        <div class="progress"><span style="width:${syl.pct}%"></span></div>
        <p class="sub" style="margin-top:8px">${syl.done}/${syl.total} ${esc(t('topicTitle'))}s</p>
        ${exams.map(e => `<div class="item"><div class="grow"><b>${esc(e.title)}</b><small>${esc(e.date)} · ${esc(subj(e.subjectId))}</small></div><span class="chip">${Math.max(0, Math.ceil((new Date(e.date) - new Date(today)) / 864e5))} ${esc(t('daysLeft'))}</span></div>`).join('')}
      </div>
    </div>
    <div class="panel"><h3>📊 ${esc(t('weekly'))}</h3>${barsHtml(a.last7)}</div>`;
  }

  function vTasks() {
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
    <div class="panel"><h3>📅 ${esc(t('tasks'))}</h3><p class="sub">${esc(t('addTask'))} · ${esc(t('subject'))}:</p>
      <form id="taskForm" class="inline-form">
        <label>${esc(t('taskTitle'))}<input type="text" name="title" required placeholder="Finish worksheet…" /></label>
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
        <label>${esc(t('dueDate'))}<input type="date" name="due" value="${todayISO()}" /></label>
        <label>${esc(t('priority'))}<select name="priority"><option value="high">${esc(t('high'))}</option><option value="medium" selected>${esc(t('medium'))}</option><option value="low">${esc(t('low'))}</option></select></label>
        <button class="btn btn-primary" type="submit">+ ${esc(t('addTask'))}</button>
      </form>
      <label style="max-width:260px">${esc(t('all'))}<select id="taskSubjectFilter"><option value="">${esc(t('all'))}</option>${state.subjects.map(s => `<option value="${s.id}" ${s.id === taskSubjectFilter ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    </div>
    <div class="grid-2">
      <div class="panel"><div class="cal-head"><button type="button" class="icon-btn" data-action="cal-prev">‹</button><b>${esc(monthName)}</b><button type="button" class="icon-btn" data-action="cal-next">›</button></div>
        <div class="cal-grid">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="cal-dow">${d}</div>`).join('')}${cells}</div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="cal-today" style="margin-top:12px">${esc(t('todayTasks'))}</button>
        ${selectedDay ? `<button type="button" class="btn btn-ghost btn-sm" data-action="cal-clear">✕ ${esc(selectedDay)}</button>` : ''}</div>
      <div class="panel"><h3>${selectedDay ? esc(selectedDay) : '📌 ' + esc(t('all'))}</h3><p class="sub">${list.filter(x => !x.done).length} open</p>
        ${list.length ? list.map(taskItem).join('') : `<p class="empty">${esc(t('noTasks'))}</p>`}</div>
    </div>`;
  }

  function vSyllabus() {
    const unitOpts = state.syllabus.map(u => `<option value="${u.id}">${esc(subj(u.subjectId))} — ${esc(u.title)}</option>`).join('');
    return `
    <div class="panel"><h3>🎨 ${esc(t('addSubject'))}</h3><p class="sub">${esc(t('subjectName'))}</p>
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
    ${state.subjects.map(s => {
      const p = C.syllabusProgress(state, s.id);
      const units = state.syllabus.filter(u => u.subjectId === s.id);
      return `<div class="panel"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px"><h3><span class="pill-dot" style="background:${esc(s.color)}"></span>${esc(s.name)}</h3>
        <span><span class="chip">${p.pct}% ${esc(t('progress'))}</span> <button type="button" class="icon-btn" data-action="subject-del" data-id="${s.id}">🗑 ${esc(t('delete'))}</button></span></div>
        <div class="progress" style="margin:12px 0 18px"><span style="width:${p.pct}%"></span></div>
        ${units.length ? units.map(u => `<b>${esc(u.title)}</b> <button type="button" class="icon-btn" data-action="unit-del" data-id="${u.id}">🗑</button>
          ${(u.topics || []).map(tp => `<div class="item ${tp.done ? 'done' : ''}" style="margin-top:8px"><input type="checkbox" class="check" data-change-topic="${tp.id}" data-unit="${u.id}" ${tp.done ? 'checked' : ''} /><span class="grow title">${esc(tp.title)}</span><button type="button" class="icon-btn" data-action="topic-del" data-unit="${u.id}" data-id="${tp.id}">🗑</button></div>`).join('') || '<p class="sub">No topics yet.</p>'}`).join('') : '<p class="sub">Add a unit above to start tracking this subject.</p>'}
      </div>`;
    }).join('') || '<div class="panel"><p class="empty">Add your first subject above ^</p></div>'}`;
  }

  const notesListHtml = () => {
    const q = noteQuery.toLowerCase();
    const list = [...state.notes]
      .filter(n => !q || (n.title + ' ' + n.body + ' ' + (n.tags || '')).toLowerCase().includes(q))
      .sort((a, b) => (b.pinned - a.pinned) || String(b.updatedAt).localeCompare(String(a.updatedAt)));
    if (!list.length) return `<p class="empty">${q ? 'No notes match “' + esc(noteQuery) + '”.' : 'No notes yet — write your first one above!'}</p>`;
    return `<div class="grid-2">${list.map(n => `
      <article class="panel note-card" style="margin:0">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3>${n.pinned ? '📌 ' : ''}${esc(n.title)}</h3>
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
    <div class="panel"><h3>🧪 AI Study Lab — ${esc(t('makeCards'))} / ${esc(t('summarise'))}</h3>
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
    <div class="panel"><h3>${editing ? '✏️ ' + esc(t('edit')) : '📝 ' + esc(t('newNote'))}</h3>
      <form id="noteForm" class="inline-form">
        <input type="hidden" name="id" value="${editing ? editing.id : ''}" />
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
    <div class="panel"><h3>🤖 ${esc(t('tutor'))}</h3><p class="sub">${esc(t('tutorHint'))}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        ${['Explain photosynthesis', 'Summarise my quadratic note', 'How do I remember things better?', 'Explain Newton’s laws', 'Help me calm my exam nerves'].map(q => `<button type="button" class="btn btn-ghost btn-sm" data-action="tutor-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}
      </div>
      <div class="chat" id="chatBox">${chat.map(m => `<div class="msg ${m.role}">${esc(m.text)}</div>`).join('')}</div>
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
      quizHtml = `<div class="panel"><h3>📝 ${esc(t('question'))} ${quiz.idx + 1}/${quiz.questions.length}</h3>
        <p style="font-size:1.08rem;margin:12px 0 16px">${esc(q.question)}</p>
        ${q.options.map((op, i) => `<button type="button" class="quiz-opt ${quiz.picked !== null ? (i === q.answer ? 'right' : i === quiz.picked ? 'wrong' : '') : ''}" data-action="quiz-answer" data-idx="${i}" ${quiz.picked !== null ? 'disabled' : ''}>${String.fromCharCode(65 + i)}. ${esc(op)}</button>`).join('')}
        ${quiz.picked !== null ? `<p>${quiz.picked === q.answer ? '✅ ' + esc(t('correct')) : '❌ ' + esc(t('wrong')) + ' — ' + esc(q.correct)}</p>
          <button type="button" class="btn btn-primary" data-action="quiz-next" style="margin-top:12px">${quiz.idx + 1 >= quiz.questions.length ? '🏁 ' + esc(t('finish')) : 'Next →'}</button>` : ''}
        <button type="button" class="btn btn-ghost btn-sm" data-action="quiz-quit" style="margin-left:8px">${esc(t('cancel'))}</button></div>`;
    }
    return `${quizHtml}
    <div class="panel"><h3>🏁 ${esc(t('startQuiz'))}</h3><p class="sub">Quizzes are auto-built from your flashcards. Wrong answers are saved to the Mistake Bank.</p>
      <form id="quizStartForm" class="inline-form">
        <label>${esc(t('subject'))}<select name="subjectId"><option value="">${esc(t('all'))}</option>${subjectOptions('')}</select></label>
        <label>${esc(t('quizCount'))}<input type="number" name="count" min="1" max="20" value="5" /></label>
        <button class="btn btn-primary" type="submit">▶ ${esc(t('startQuiz'))}</button>
      </form></div>
    <div class="panel"><h3>📝 ${esc(t('exams'))}</h3><p class="sub">${esc(t('addExam'))}</p>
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
    <div class="panel"><h3>🎯 ${esc(t('addMistake'))}</h3><p class="sub">Every mistake you log here becomes a revision priority.</p>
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
    const card = due[0];
    return `
    <div class="panel"><h3>🔁 ${esc(t('revisionDue'))} (${due.length})</h3>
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
    <div class="panel"><h3>🃏 ${esc(t('addCard'))}</h3>
      <form id="cardForm" class="inline-form">
        <label>${esc(t('cardFront'))}<input type="text" name="front" required /></label>
        <label>${esc(t('cardBack'))}<input type="text" name="back" required /></label>
        <label>${esc(t('subject'))}<select name="subjectId">${subjectOptions('')}</select></label>
        <button class="btn btn-primary" type="submit">+ ${esc(t('addCard'))}</button>
      </form>
      ${state.cards.length ? state.cards.map(c => `<div class="item"><div class="grow"><b>${esc(c.front)}</b><small>${esc(c.back)} · ${esc(subj(c.subjectId))}</small></div><span class="chip">${C.isDue(c) ? '🔴 due' : '📅 ' + esc(String(c.dueAt).slice(0, 10))}</span><span class="chip">×${c.reps || 0}</span><button type="button" class="icon-btn" data-action="card-del" data-id="${c.id}">🗑</button></div>`).join('') : '<p class="empty">No flashcards yet.</p>'}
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
      <div class="panel"><h3>📊 ${esc(t('weekly'))}</h3>${barsHtml(a.last7)}</div>
      <div class="panel"><h3>🎨 ${esc(t('bySubject'))}</h3>
        ${state.subjects.length ? `<div class="hbars">${state.subjects.map(s => { const v = a.bySubject[s.id] || { minutes: 0 }; return `<div class="hbar-row"><span><span class="pill-dot" style="background:${esc(s.color)}"></span>${esc(s.name)}</span><div class="progress"><span style="width:${Math.round(v.minutes / maxSubj * 100)}%"></span></div><span>${v.minutes}m</span></div>`; }).join('')}</div>` : '<p class="empty">Add subjects and log sessions to see analytics.</p>'}
        <h3 style="margin-top:22px">📚 ${esc(t('progress'))}</h3>
        ${state.subjects.map(s => { const p = C.syllabusProgress(state, s.id); return `<div class="hbar-row"><span>${esc(s.name)}</span><div class="progress"><span style="width:${p.pct}%"></span></div><span>${p.pct}%</span></div>`; }).join('') || '<p class="sub">No syllabus yet.</p>'}
      </div>
    </div>
    <div class="panel"><h3>📝 Quiz history</h3>
      ${state.quizResults.length ? [...state.quizResults].reverse().slice(0, 8).map(r => `<div class="item"><div class="grow"><b>${r.score}/${r.total}</b> correct<small>${esc(String(r.date).slice(0, 10))} · ${esc(subj(r.subjectId))}</small></div><span class="chip">${r.total ? Math.round(r.score / r.total * 100) : 0}%</span></div>`).join('') : '<p class="empty">No quizzes yet — start one in Exam Centre.</p>'}
    </div>`;
  }

  function vSettings() {
    const s = state.settings;
    return `
    <div class="panel"><h3>👤 ${esc(t('profile'))}</h3>
      <form id="settingsForm">
        <div class="inline-form" style="margin-bottom:10px">
          <label>${esc(t('name'))}<input type="text" name="name" value="${esc(state.user.name)}" required /></label>
          <label>${esc(t('email'))}<input type="email" value="${esc(state.user.email)}" disabled /></label>
          <label>${esc(t('language'))}<select name="lang"><option value="en" ${s.lang === 'en' ? 'selected' : ''}>English</option><option value="si" ${s.lang === 'si' ? 'selected' : ''}>සිංහල (Sinhala)</option><option value="ta" ${s.lang === 'ta' ? 'selected' : ''}>தமிழ் (Tamil)</option></select></label>
          <label>${esc(t('theme'))}<select name="theme"><option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>🌙 ${esc(t('dark'))}</option><option value="light" ${s.theme === 'light' ? 'selected' : ''}>☀️ ${esc(t('light'))}</option></select></label>
        </div>
        <h3 style="margin-top:8px">🤖 AI Tutor — optional cloud AI</h3>
        <p class="sub" style="margin-top:6px">The built-in tutor already answers Maths, Biology, Physics, Chemistry &amp; ICT topics offline. Logged-in students automatically get ChatGPT-style cloud AI when the site owner has connected the server key — no setup needed. The fields below are an optional personal key (e.g. your own free Groq key from console.groq.com): stored <b>only on this device</b>, never synced or published.</p>
        <div class="inline-form">
          <label>Provider<select name="aiProvider">${Object.entries(AI_PRESETS).map(([k, p]) => `<option value="${k}" ${s.aiProvider === k ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}</select></label>
          <label>Model<input type="text" name="aiModel" value="${esc(s.aiModel || '')}" placeholder="${esc((AI_PRESETS[s.aiProvider] || AI_PRESETS.groq).model)}" /></label>
          <label>API key<input type="password" name="aiApiKey" value="${esc(s.aiApiKey || '')}" placeholder="gsk_… / sk-…" autocomplete="off" /></label>
          <label>Base URL (custom only)<input type="url" name="aiBaseUrl" value="${esc(s.aiBaseUrl || '')}" placeholder="https://api.groq.com/openai/v1" /></label>
        </div>
        <h3 style="margin-top:8px">☁️ ${esc(t('backup'))}</h3>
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
      </div>
    </div>
    <div class="panel" style="border-color:rgba(251,113,133,.45)"><h3>⚠️ ${esc(t('dangerZone'))}</h3>
      <p class="sub">${esc(t('resetAll'))} — this cannot be undone. Export a backup first!</p>
      <button type="button" class="btn btn-danger" data-action="reset-all">🗑 ${esc(t('resetAll'))}</button>
    </div>`;
  }

  /* ---------- global events ---------- */
  document.addEventListener('click', e => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) { showView(navBtn.dataset.nav); return; }
    const el = e.target.closest('[data-action]');
    if (!el || !state) return;
    const act = el.dataset.action, id = el.dataset.id;

    if (act === 'task-del') { state.tasks = state.tasks.filter(x => x.id !== id); }
    else if (act === 'cal-prev') { calOffset--; renderView(); return; }
    else if (act === 'cal-next') { calOffset++; renderView(); return; }
    else if (act === 'cal-today') { calOffset = 0; selectedDay = todayISO(); renderView(); return; }
    else if (act === 'cal-clear') { selectedDay = null; renderView(); return; }
    else if (act === 'cal-day') { selectedDay = el.dataset.day; renderView(); return; }
    else if (act === 'subject-del') {
      if (!confirm('Delete this subject and its syllabus units? Tasks/notes keep their text but lose the subject link.')) return;
      state.subjects = state.subjects.filter(s => s.id !== id);
      state.syllabus = state.syllabus.filter(u => u.subjectId !== id);
      ['tasks', 'notes', 'cards', 'exams', 'mistakes', 'sessions'].forEach(k => state[k].forEach(x => { if (x.subjectId === id) x.subjectId = ''; }));
    }
    else if (act === 'unit-del') { state.syllabus = state.syllabus.filter(u => u.id !== id); }
    else if (act === 'topic-del') { const u = state.syllabus.find(x => x.id === el.dataset.unit); if (u) u.topics = u.topics.filter(x => x.id !== id); }
    else if (act === 'note-del') { state.notes = state.notes.filter(n => n.id !== id); if (editingNoteId === id) editingNoteId = null; }
    else if (act === 'note-pin') { const n = state.notes.find(x => x.id === id); if (n) n.pinned = !n.pinned; }
    else if (act === 'note-edit') { editingNoteId = id; renderView(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    else if (act === 'note-cancel') { editingNoteId = null; renderView(); return; }
    else if (act === 'tutor-chip') { askTutor(el.dataset.q); return; }
    else if (act === 'exam-del') { state.exams = state.exams.filter(x => x.id !== id); }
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
    else if (act === 'mistake-del') { state.mistakes = state.mistakes.filter(x => x.id !== id); }
    else if (act === 'card-flip') { if (state.cards.some(c => C.isDue(c))) { flipped = !flipped; renderView(); } return; }
    else if (act === 'card-grade') {
      const i = state.cards.findIndex(c => c.id === id);
      if (i >= 0) state.cards[i] = C.srsGrade(state.cards[i], el.dataset.grade, new Date());
      flipped = false;
      toast(el.dataset.grade === 'again' ? '↩ Will see it again in 10 minutes' : el.dataset.grade === 'easy' ? '🔵 Nice — longer gap scheduled' : '🟢 Scheduled at the right spacing');
    }
    else if (act === 'card-del') { state.cards = state.cards.filter(c => c.id !== id); }
    else if (act === 'export') { downloadBackup(); return; }
    else if (act === 'load-demo') {
      if (!confirm('Replace ALL current data with demo data? Export a backup first if needed.')) return;
      const seed = C.seedDemo(); seed.user = state.user; seed.settings = state.settings; state = seed; labResult = '';
    }
    else if (act === 'reset-all') {
      if (!confirm('Delete ALL your StudyX data on this device? This cannot be undone.')) return;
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
    if (taskId) { const x = state.tasks.find(v => v.id === taskId); if (x) x.done = e.target.checked; save(); renderNav(); renderView(); return; }
    const topicId = e.target.dataset.changeTopic;
    if (topicId) { const u = state.syllabus.find(v => v.id === e.target.dataset.unit); const tp = u && u.topics.find(v => v.id === topicId); if (tp) tp.done = e.target.checked; save(); renderView(); return; }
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
  document.addEventListener('input', e => {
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
    groq: { base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', label: 'Groq (free tier)' },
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
    const system = 'You are StudyX Tutor, a friendly school tutor in Sri Lanka for Mathematics, Biology, Physics, Chemistry and ICT (O/L level). Explain clearly in simple English with one short example, and end with a quick practice question. If the student writes in Sinhala or Tamil, reply in that language. ' + context;
    const history = chat.slice(-6).map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.text }));
    return [{ role: 'system', content: system }, ...history, { role: 'user', content: q }];
  }
  /* Preferred path: Supabase Edge Function proxy holding the Groq key server-side.
     Works for every logged-in user with zero manual setup. */
  async function askProxyTutor(q) {
    const s = state.settings || {};
    const model = String(s.aiModel || '').trim() || undefined;
    const { data, error } = await cloud.functions.invoke('tutor-ai', { body: { messages: buildTutorMessages(q), model } });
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
      if (cloudErr) answer += `\n\n(Cloud AI couldn't connect: ${cloudErr}. I answered from my built-in lessons instead.)`;
    }
    chat.push({ role: 'bot', text: answer });
    renderView();
    box = $('#chatBox'); if (box) box.scrollTop = box.scrollHeight;
    const input = $('input[name="q"]'); if (input) input.focus();
  }

  function downloadBackup() {
    const blob = new Blob([C.exportJSON(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'studyx-backup-' + todayISO() + '.json';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('⬇ Backup downloaded — keep it safe!');
  }

  document.addEventListener('submit', e => {
    const f = e.target; if (!state || !f.id) return;
    if (f.id === 'sessionForm') {
      e.preventDefault();
      const mins = Math.max(1, +val(f, 'minutes') || 0);
      state.sessions.push({ id: C.uid(), subjectId: val(f, 'subjectId'), minutes: mins, date: todayISO(), topic: val(f, 'topic') });
      toast(`⏱️ Logged ${mins} min — keep the streak alive! 🔥`);
    } else if (f.id === 'taskForm') {
      e.preventDefault();
      state.tasks.push({ id: C.uid(), title: val(f, 'title'), subjectId: val(f, 'subjectId'), due: val(f, 'due') || todayISO(), priority: val(f, 'priority') || 'medium', done: false, createdAt: new Date().toISOString() });
      toast('✅ Task added');
    } else if (f.id === 'subjectForm') {
      e.preventDefault();
      state.subjects.push({ id: C.uid(), name: val(f, 'name'), color: val(f, 'color') || '#7c6cff' });
      toast('🎨 Subject added');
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
      const id = val(f, 'id');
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
      state.exams.push({ id: C.uid(), title: val(f, 'title'), subjectId: val(f, 'subjectId'), date: val(f, 'date'), notes: val(f, 'notes') });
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
    } else if (f.id === 'settingsForm') {
      e.preventDefault();
      const nm = val(f, 'name');
      if (nm.length >= 2) { state.user.name = nm; const a = accounts(); if (a[state.user.email]) { a[state.user.email].name = nm; saveAccounts(a); } }
      state.settings.lang = val(f, 'lang') || 'en';
      state.settings.theme = val(f, 'theme') || 'dark';
      state.settings.supabaseUrl = val(f, 'supabaseUrl');
      state.settings.supabaseKey = val(f, 'supabaseKey');
      state.settings.aiProvider = val(f, 'aiProvider') || 'groq';
      state.settings.aiModel = val(f, 'aiModel');
      state.settings.aiBaseUrl = val(f, 'aiBaseUrl');
      state.settings.aiApiKey = val(f, 'aiApiKey');
      applySettings(); save(); renderNav(); renderView();
      toast('✅ Settings saved'); return;
    } else return;
    save(); renderNav(); renderView();
  });

  $('#themeBtn').addEventListener('click', () => {
    if (!state) return;
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    applySettings(); save(); toast(state.settings.theme === 'dark' ? '🌙 Dark theme' : '☀️ Light theme');
  });
  $('#langSelect').addEventListener('change', e => {
    if (!state) return;
    state.settings.lang = e.target.value; save(); renderNav(); renderView();
  });
  $('#logoutBtn').addEventListener('click', logout);

  /* record quiz picks: intercept answer clicks before the generic handler renders */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action="quiz-answer"]');
    if (el && quiz && quiz.picked === null) quiz.picks[quiz.idx] = +el.dataset.idx;
  }, true);

  initAuth();
})();
