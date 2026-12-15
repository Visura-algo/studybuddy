/* ArrowStudy standalone auth pages (login.html / register.html) — Phase C1.
   Uses the same Supabase project (js/config.js, anon key only), the same
   local-storage account keys as app.html (sb_accounts_v1 / sb_session_v1 /
   sb_state_v1_<email>), and the same core helpers (js/store.js).
   Passwords are NEVER written to localStorage/sessionStorage drafts. */
(function () {
  'use strict';
  const C = window.StudyCore || {};
  const CFG = window.SB_CONFIG || {};
  let cloud = null;
  try { if (CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase) cloud = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey); } catch (e) { cloud = null; }
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const val = (f, n) => { const el = f.elements.namedItem(n); return el ? String(el.value || '').trim() : ''; };
  const parseAccounts = () => { try { return JSON.parse(localStorage.getItem('sb_accounts_v1')) || {}; } catch (e) { return {}; } };

  function applyLang(lang) {
    try { localStorage.setItem('sb_lang_pref', lang); } catch (e) {}
    if (!window.sbT) return;
    $$('[data-i18n]').forEach(el => { el.textContent = window.sbT(el.dataset.i18n, lang); });
  }

  /* ---------- LOGIN ---------- */
  const loginForm = $('#loginForm');
  if (loginForm) {
    $$('.pwd-toggle').forEach(b => b.addEventListener('click', () => {
      const inp = document.getElementById('loginPassword');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.textContent = show ? 'Hide' : 'Show';
    }));
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = $('#loginError'); const btn = $('#loginBtn');
      const email = val(loginForm, 'email').toLowerCase();
      const pass = val(loginForm, 'password');
      errEl.textContent = '';
      if (!C.validEmail || !C.validEmail(email)) { errEl.textContent = 'Please enter a valid email address.'; return; }
      btn.disabled = true; btn.textContent = 'Signing in…';
      try {
        if (cloud) {
          const { error } = await cloud.auth.signInWithPassword({ email, password: pass });
          if (error) { errEl.textContent = /invalid|credentials/i.test(error.message) ? 'Email or password is incorrect. New here? Create an account.' : error.message; return; }
          localStorage.setItem('sb_session_v1', email);
          location.href = 'app.html'; return;
        }
        const acc = parseAccounts()[email];
        if (!acc || acc.passHash !== C.hashPassword(pass)) { errEl.textContent = 'Email or password is incorrect. New here? Create an account or try the demo.'; return; }
        localStorage.setItem('sb_session_v1', email);
        location.href = 'app.html';
      } finally { btn.disabled = false; btn.textContent = 'Log in'; }
    });
    const forgotBtn = $('#forgotBtn');
    if (forgotBtn) forgotBtn.addEventListener('click', async () => {
      const errEl = $('#loginError'), msgEl = $('#loginMsg');
      const email = val(loginForm, 'email').toLowerCase();
      msgEl.textContent = '';
      if (!C.validEmail || !C.validEmail(email)) { errEl.textContent = 'Enter your email above, then tap Forgot password.'; return; }
      if (!cloud) { errEl.textContent = 'Password reset works for cloud accounts. Create one, or log in on this device.'; return; }
      const redirectTo = location.origin + location.pathname.replace(/login\.html$/, 'app.html');
      const { error } = await cloud.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) { errEl.textContent = error.message; return; }
      msgEl.textContent = '✓ If an account exists for ' + email + ', a reset link is on its way. Check your spam folder too.';
    });
    const langSel = $('#authLang');
    if (langSel) { langSel.addEventListener('change', () => applyLang(langSel.value)); const saved = localStorage.getItem('sb_lang_pref'); if (saved) { langSel.value = saved; applyLang(saved); } }
    return;
  }

  /* ---------- REGISTER (5 steps) ---------- */
  const regForm = $('#registerForm');
  if (!regForm) return;
  const DRAFT_KEY = 'sb_register_draft_v1';
  let step = 1;
  const errEl = $('#regError');
  function draftData() {
    const d = {};
    ['email','firstName','lastName','displayName','level','grade','school','examYear','medium','uiLang','stream'].forEach(n => { d[n] = val(regForm, n); });
    d.subjectIds = $$('input[name="olSubject"]:checked', regForm).map(el => el.value);
    d.mainSubjects = ['main1','main2','main3'].map(n => val(regForm, n));
    d.subjectsPending = !!(regForm.elements.namedItem('subjectsPending') || {}).checked;
    d.generalEnglish = !!(regForm.elements.namedItem('generalEnglish') || {}).checked;
    d.commonGeneralTest = !!(regForm.elements.namedItem('commonGeneralTest') || {}).checked;
    return d; // passwords deliberately excluded
  }
  function saveDraft() { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData())); } catch (e) {} }
  function loadDraft() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(DRAFT_KEY)); } catch (e) {}
    if (!d) return;
    Object.keys(d).forEach(k => {
      if (k === 'subjectIds' || k === 'mainSubjects') return;
      const el = regForm.elements.namedItem(k); if (el && typeof el.value === 'string') el.value = d[k] || '';
    });
    (d.subjectIds || []).forEach(id => { const el = regForm.querySelector(`input[name="olSubject"][value="${id}"]`); if (el) el.checked = true; });
    ['main1','main2','main3'].forEach((n, i) => { const el = regForm.elements.namedItem(n); if (el && d.mainSubjects && d.mainSubjects[i]) el.value = d.mainSubjects[i]; });
    ['subjectsPending','generalEnglish','commonGeneralTest'].forEach(n => { const el = regForm.elements.namedItem(n); if (el) el.checked = !!d[n]; });
  }
  function gradeOptions(level) {
    const sel = regForm.elements.namedItem('grade');
    const cur = sel.value;
    const grades = C.gradesForLevel ? C.gradesForLevel(level) : [9, 10, 11, 12, 13];
    sel.innerHTML = '<option value="">—</option>' + grades.map(g => `<option value="${g}">Grade ${g}</option>`).join('');
    if (grades.includes(+cur)) sel.value = cur;
  }
  function rebuildSubjects() {
    const wrap = $('#step4Subjects'); if (!wrap || !window.SB_Curriculum) return;
    const level = val(regForm, 'level');
    const streamWrap = $('#alStreamWrap');
    if (level === 'A/L') {
      if (streamWrap) streamWrap.style.display = '';
      const stream = val(regForm, 'stream');
      const pool = SB_Curriculum.subjectsFor('AL', stream || '').filter(s => s.cat !== 'general');
      const cur = ['main1','main2','main3'].map(n => val(regForm, n));
      wrap.innerHTML = [1, 2, 3].map(n => `<label>Subject ${n}<select name="main${n}"><option value="">—</option>${pool.map(s => `<option value="${s.id}" ${cur[n-1] === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}</select></label>`).join('')
        + `<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" class="check" name="subjectsPending" /> Not decided yet — I will choose later</label>
           <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" class="check" name="generalEnglish" /> General English (optional — not a main subject)</label>
           <label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" class="check" name="commonGeneralTest" /> Common General Test (optional — not a main subject)</label>`;
    } else {
      if (streamWrap) streamWrap.style.display = 'none';
      const pool = SB_Curriculum.subjectsFor('OL', '');
      const checked = new Set($$('input[name="olSubject"]:checked').map(el => el.value));
      wrap.innerHTML = '<div class="subject-chips">' + pool.map(s => `<label class="chip-choice"><input type="checkbox" name="olSubject" value="${s.id}" ${checked.has(s.id) ? 'checked' : ''} /><span>${s.name}</span></label>`).join('') + '</div><p class="micro">Choose the O/L subjects you study. You can change these anytime.</p>';
    }
    const pend = regForm.elements.namedItem('subjectsPending');
    const d = draftData();
    if (pend && d.subjectsPending) pend.checked = true;
  }
  function showStep(n) {
    step = Math.max(1, Math.min(5, n));
    $$('.reg-step').forEach(s => s.classList.toggle('hidden', +s.dataset.step !== step));
    $$('.stepper .step').forEach(s => {
      s.classList.toggle('active', +s.dataset.step === step);
      s.classList.toggle('done', +s.dataset.step < step);
    });
    errEl.textContent = '';
    if (step === 4) rebuildSubjects();
    if (step === 5) renderReview();
    saveDraft();
  }
  function fail(msg) { errEl.textContent = msg; return false; }
  function validateStep() {
    if (step === 1) {
      const email = val(regForm, 'email').toLowerCase();
      const pw = regForm.elements.namedItem('password').value;
      const pw2 = regForm.elements.namedItem('passwordConfirm').value;
      if (!C.validEmail || !C.validEmail(email)) return fail('Please enter a valid email address.');
      if (pw.length < 8) return fail('Password must be at least 8 characters.');
      if (pw !== pw2) return fail('Passwords do not match.');
      if (!regForm.elements.namedItem('terms').checked) return fail('Please accept the privacy acknowledgement to continue.');
    }
    if (step === 2) {
      if (val(regForm, 'firstName').length < 2) return fail('Please enter your first name.');
      if (val(regForm, 'lastName').length < 2) return fail('Please enter your last name.');
    }
    if (step === 3) {
      const level = val(regForm, 'level');
      const grade = val(regForm, 'grade');
      if (!level) return fail('Choose O/L or A/L.');
      if (!grade) return fail('Choose your grade.');
      if (C.isValidGradeForLevel && !C.isValidGradeForLevel(level, grade)) return fail(level === 'A/L' ? 'A/L grades are 12 and 13.' : 'O/L grades are 9, 10 and 11.');
    }
    if (step === 4) {
      const d = draftData();
      if (d.level === 'A/L') {
        if (!d.subjectsPending) {
          const v = C.validateMainSubjectSelection ? C.validateMainSubjectSelection(d.mainSubjects, 'A/L') : { ok: false, errors: ['exactly-three'] };
          if (!v.ok) return fail(v.errors.includes('distinct') ? 'Your three subjects must be different.' : 'Choose exactly three main subjects, or tick “Not decided yet”.');
        }
      } else if (!d.level) return fail('Go back and choose O/L or A/L first.');
      else if (!d.subjectIds.length) return fail('Choose at least one subject.');
    }
    return true;
  }
  function renderReview() {
    const d = draftData();
    const catName = id => (window.SB_Curriculum && SB_Curriculum.byId[id]) ? SB_Curriculum.byId[id].name : id;
    const subjects = d.level === 'A/L'
      ? (d.subjectsPending ? 'Not decided yet (provisional)' : d.mainSubjects.map(catName).join(' · '))
      : (d.subjectIds.map(catName).join(', ') || '—');
    const rows = [
      ['Email', d.email], ['Name', `${d.firstName} ${d.lastName}`.trim()], ['Display name', d.displayName || `${d.firstName} ${d.lastName}`.trim()],
      ['School', d.school || '—'], ['Level', d.level], ['Grade', d.grade ? 'Grade ' + d.grade : '—'],
      ['Exam year', d.examYear || '—'], ['Medium', d.medium || '—'], ['Interface language', d.uiLang || 'en'],
      ['Subjects', subjects],
      ['General English', d.generalEnglish ? 'Optional extra' : '—'], ['Common General Test', d.commonGeneralTest ? 'Optional extra' : '—']
    ];
    $('#reviewList').innerHTML = rows.map(([k, v]) => `<div class="dl-row"><div class="grow"><b>${k}</b><small>${String(v).replace(/</g, '&lt;')}</small></div></div>`).join('');
  }
  $$('.pwd-toggle').forEach(b => b.addEventListener('click', () => {
    const inp = document.getElementById(b.dataset.target);
    if (!inp) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.textContent = show ? 'Hide' : 'Show';
  }));
  regForm.addEventListener('change', e => {
    if (e.target.name === 'level') { gradeOptions(e.target.value); }
    if (e.target.name === 'stream') { rebuildSubjects(); }
    if (e.target.name === 'uiLang') { applyLang(e.target.value); }
    saveDraft();
  });
  regForm.addEventListener('click', e => {
    const next = e.target.closest('[data-step-next]');
    const back = e.target.closest('[data-step-back]');
    if (next) { if (validateStep()) showStep(step + 1); }
    if (back) showStep(step - 1);
  });
  regForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validateStep()) return;
    const btn = $('#createAccountBtn');
    const d = draftData();
    const email = d.email.toLowerCase();
    const pw = regForm.elements.namedItem('password').value;
    const display = d.displayName || `${d.firstName} ${d.lastName}`.trim();
    btn.disabled = true; btn.textContent = 'Creating your account…';
    errEl.textContent = '';
    try {
      let entered = false;
      if (cloud) {
        const { data, error } = await cloud.auth.signUp({ email, password: pw, options: { data: { full_name: display } } });
        if (error) { errEl.textContent = /already|registered|exists/i.test(error.message) ? 'An account with this email already exists. Please log in.' : error.message; return; }
        // Build local state BEFORE entering the app so cloud restore merges it (C0-safe: no push until read resolves).
        const st = buildState(display, email, d);
        try { localStorage.setItem('sb_state_v1_' + email, JSON.stringify(st)); localStorage.setItem('sb_session_v1', email); } catch (err) {}
        try { localStorage.removeItem(DRAFT_KEY); } catch (err) {}
        if (!data.session) {
          errEl.textContent = '';
          $('#regSuccess').classList.remove('hidden');
          return;
        }
        entered = true;
      } else {
        const accs = parseAccounts();
        if (accs[email]) { errEl.textContent = 'An account with this email already exists. Please log in.'; return; }
        accs[email] = { name: display, passHash: C.hashPassword(pw) };
        try {
          localStorage.setItem('sb_accounts_v1', JSON.stringify(accs));
          localStorage.setItem('sb_state_v1_' + email, JSON.stringify(buildState(display, email, d)));
          localStorage.setItem('sb_session_v1', email);
          localStorage.removeItem(DRAFT_KEY);
        } catch (err) {}
        entered = true;
      }
      if (entered) location.href = 'app.html';
    } finally { btn.disabled = false; btn.textContent = 'Create account'; }
  });
  function buildState(display, email, d) {
    const st = C.blankState({ name: display, email });
    const catOf = id => window.SB_Curriculum && SB_Curriculum.byId[id];
    const solid = (d.level === 'A/L' && !d.subjectsPending) ? d.mainSubjects : d.subjectIds;
    st.subjects = solid.filter(Boolean).map(id => { const c = catOf(id); return { id: C.uid(), name: c ? c.name : id, color: (c && c.color) || '#7c6cff', slug: id }; });
    if (d.generalEnglish) st.subjects.push({ id: C.uid(), name: 'General English', color: '#60a5fa', slug: 'general-english' });
    if (d.commonGeneralTest) st.subjects.push({ id: C.uid(), name: 'Common General Test', color: '#94a3b8', slug: 'common-general-test' });
    /* R2: provisional/undecided students get NO seeded subjects — never the
       default science five. enterApp skips ensureDefaultSubjects for
       subjects_pending/completed registrations (see app.js). */
    st.settings.lang = d.uiLang || 'en';
    st.profile = Object.assign({}, st.profile, {
      firstName: d.firstName, lastName: d.lastName, displayName: display,
      level: d.level, grade: d.grade, examYear: d.examYear ? +d.examYear : '',
      medium: d.medium, stream: d.stream || '', school: d.school, schoolVisibility: 'private',
      subjects: solid.map(id => { const c = catOf(id); return c ? c.name : id; }),
      subjectIds: solid,
      mainSubjects: d.level === 'A/L' ? solid.map((id, i) => ({ id, name: (catOf(id) || {}).name || id, position: i + 1 })) : [],
      subjectsPending: !!d.subjectsPending,
      generalEnglish: !!d.generalEnglish, commonGeneralTest: !!d.commonGeneralTest,
      registrationStatus: d.subjectsPending ? 'subjects_pending' : 'completed',
      complete: true
    });
    return st;
  }
  loadDraft();
  gradeOptions(val(regForm, 'level'));
  const langSel = regForm.elements.namedItem('uiLang');
  const savedLang = localStorage.getItem('sb_lang_pref');
  if (savedLang && langSel) { langSel.value = savedLang; applyLang(savedLang); }
  showStep(1);
})();
