/* ArrowStudy Admin — role verified server-side via admin_roles + RPCs.
   Students and non-admins only ever see the login / access-denied screens;
   every data query below is additionally gated by Supabase RLS + RPC checks. */
(function () {
  'use strict';
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => [...(c || document).querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const cfg = window.SB_CONFIG || {};
  const cloud = (cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase)
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;

  let sessionUser = null, myRole = null, profilesCache = [], rolesMap = {}, aiLogsCache = [], auditCache = [], statsCache = null, paymentsCache = [], paymentsAvailable = true;
  let health = { supabaseMs: null, groq: null }, bound = false, currDocsCache = [];

  function toast(msg) {
    const el = $('#toast'); if (!el) return alert(msg);
    el.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 4200);
  }
  function setError(msg) { const el = $('#adminError'); if (el) el.textContent = msg || ''; }
  function fmtDate(iso) { return iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; }
  function fmtTime(iso) { return iso ? new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'; }
  function shortId(id) { return id ? String(id).slice(0, 8) + '…' : '—'; }
  function icons() { if (window.lucide && lucide.createIcons) { try { lucide.createIcons(); } catch (e) {} } }
  function downloadCsv(filename, rows) {
    const csv = rows.map(r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function show(id) {
    ['adminLogin', 'adminDenied', 'adminShell'].forEach(x => $('#' + x).classList.toggle('hidden', x !== id));
  }
  function barsHtml(data, key, labelFn) {
    const max = Math.max(...data.map(d => d[key] || 0), 1);
    return '<div class="bars">' + data.map(d => `<div class="col"><small>${d[key] || ''}</small><div class="bar" style="height:${Math.max(3, (d[key] || 0) / max * 100)}%"></div><small>${esc(labelFn(d))}</small></div>`).join('') + '</div>';
  }

  async function loadRoleAndShell() {
    const { data: roleRow } = await cloud.from('admin_roles').select('role').eq('user_id', sessionUser.id).maybeSingle();
    if (!roleRow) {
      $('#deniedText').textContent = 'Signed in as ' + sessionUser.email + ' — this account has no administrator role.';
      show('adminDenied');
      return;
    }
    myRole = roleRow.role;
    $('#adminEmail').textContent = sessionUser.email;
    $('#adminAvatar').textContent = (sessionUser.email[0] || 'A').toUpperCase();
    $('#adminRoleChip').textContent = myRole;
    show('adminShell');
    icons();
    if (!bound) { bindShell(); bound = true; }
    await loadAll();
  }

  async function loadAll() {
    const loading = $('#adminLoading'); loading.classList.remove('hidden'); setError('');
    const t0 = Date.now();
    try {
      const [statsRes, usersRes, rolesRes, aiRes, auditRes, docsRes, currLogRes] = await Promise.all([
        cloud.rpc('admin_stats'),
        cloud.from('profiles').select('id,email,display_name,email_verified,status,level,language,created_at,last_login_at').order('created_at', { ascending: false }).limit(200),
        cloud.from('admin_roles').select('user_id,role'),
        cloud.from('ai_logs').select('*').order('created_at', { ascending: false }).limit(50),
        cloud.from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(20),
        cloud.from('syllabus_documents').select('*').order('created_at', { ascending: false }).limit(100),
        cloud.from('curriculum_change_logs').select('*').order('created_at', { ascending: false }).limit(20)
      ]);
      health.supabaseMs = Date.now() - t0;
      if (statsRes.error) throw statsRes.error;
      statsCache = statsRes.data || {};
      profilesCache = usersRes.data || [];
      rolesMap = {};
      (rolesRes.data || []).forEach(r => { rolesMap[r.user_id] = r.role; });
      aiLogsCache = aiRes.data || [];
      auditCache = auditRes.data || [];
      currDocsCache = docsRes.data || [];
      proStatesCache = await loadProStates();
      paymentsCache = await loadPayments();
      renderOverview(); renderUsers(); renderAi(); renderAudit(); renderHealth(); renderCurriculum(currDocsCache, currLogRes.data || []); renderPayments();
    } catch (e) {
      setError('Could not load admin data: ' + (e.message || e) + ' — if you just lost access, your role may have been revoked.');
      if (/forbidden/i.test(e.message || '')) { show('adminDenied'); }
    } finally { loading.classList.add('hidden'); }
  }

  function statCard(icon, label, value, note) {
    return `<div class="stat-card"><small><span class="stat-ico" style="background:rgba(124,58,237,.16)">${icon}</span>${esc(label)}</small><span class="big">${value}</span><span class="sub-note">${esc(note || '')}</span></div>`;
  }
  function renderOverview() {
    const s = statsCache || {};
    const cards = [
      ['👥', 'Total users', s.total_users ?? '—', 'profiles (sign-ups)'],
      ['✓', 'Verified accounts', s.verified_users ?? '—', 'email confirmed'],
      ['🆕', 'New today', s.new_today ?? '—', 'registrations today'],
      ['📅', 'New this week', s.new_week ?? '—', 'last 7 days'],
      ['⚡', 'Daily active', s.dau ?? '—', 'distinct users today'],
      ['📆', 'Weekly active', s.wau ?? '—', 'distinct users / 7d'],
      ['🗓️', 'Monthly active', s.mau ?? '—', 'distinct users / 30d'],
      ['↩️', 'Returning users', s.returning_users ?? '—', 'active on 2+ days'],
      ['⏱️', 'Study sessions', s.total_sessions ?? '—', 'across all accounts'],
      ['📚', 'Study time', Math.round(((s.total_study_minutes || 0) / 60) * 10) / 10 + 'h', (s.total_study_minutes || 0) + ' minutes recorded'],
      ['🤖', 'AI requests today', s.ai_requests_today ?? '—', (s.ai_requests_total ?? 0) + ' total'],
      ['⚠️', 'AI failures today', s.ai_failures_today ?? '—', (s.ai_failures_total ?? 0) + ' total failures']
    ];
    $('#statGrid').innerHTML = cards.map(c => statCard(...c)).join('');
    $('#regChart').innerHTML = barsHtml(s.registrations_daily || [], 'count', d => String(d.day).slice(5));
    $('#aiChart').innerHTML = barsHtml(s.ai_daily || [], 'total', d => String(d.day).slice(5));
  }

  /* ---- Pro subscriptions (299 / 799 / 3299, manual) ---- */
  function proPendingOf(p) {
    const st = (p && p.state) || {};
    const reqs = Array.isArray(st.proRequests) ? st.proRequests : [];
    return reqs.find(r => r && r.status === 'pending') || null;
  }
  function proIsActive(p) {
    const pr = (p && p.state && p.state.pro) || {};
    if (pr.status !== 'active') return false;
    if (pr.plan === 'lifetime') return true;
    if (!pr.expiresAt) return pr.plan === 'pro';
    const tx = new Date(pr.expiresAt).getTime();
    return !isNaN(tx) && tx > Date.now();
  }
  async function loadProStates() {
    try {
      const { data, error } = await cloud.from('study_state').select('user_id,state').limit(300);
      if (error) throw error;
      const map = {};
      (data || []).forEach(r => { map[r.user_id] = r.state || {}; });
      return map;
    } catch (e) { console.warn('ArrowStudy admin: study_state load failed', e && e.message); return {}; }
  }
  /* ---- Payments inbox (pro_payments slips) ---- */
  async function loadPayments() {
    try {
      const { data, error } = await cloud.from('pro_payments').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) throw error;
      paymentsAvailable = true;
      return data || [];
    } catch (e) {
      paymentsAvailable = false;
      console.warn('ArrowStudy admin: pro_payments unavailable', e && e.message);
      return [];
    }
  }
  function renderPayments() {
    const pend = paymentsCache.filter(p => p.status === 'pending');
    const appr = paymentsCache.filter(p => p.status === 'approved');
    const rej = paymentsCache.filter(p => p.status === 'rejected');
    const badge = $('#payBadge');
    if (badge) { badge.textContent = String(pend.length); badge.classList.toggle('hidden', pend.length === 0); }
    const rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-LK');
    const amtOf = p => (+p.amount_lkr || { monthly: 299, quarter: 799, yearly: 3299 }[p.plan] || 299);
    const collected = appr.reduce((s, p) => s + amtOf(p), 0);
    const pendingAmt = pend.reduce((s, p) => s + amtOf(p), 0);
    const gross = paymentsCache.reduce((s, p) => s + amtOf(p), 0);
    const grid = $('#payStatGrid');
    if (grid) {
      grid.innerHTML = [
        statCard('💰', 'Total revenue', rs(collected), appr.length + ' approved Pro sales'),
        statCard('⏳', 'Pending slips', pend.length, rs(pendingAmt) + ' awaiting review'),
        statCard('👑', 'Pro approved', appr.length, rs(collected) + ' collected'),
        statCard('🚫', 'Rejected', rej.length, 'check reference, then ask to resubmit'),
        statCard('🧾', 'Total slips', paymentsCache.length, rs(gross) + ' gross submitted')
      ].join('');
    }
    const revEl = $('#payRevenue');
    if (revEl) revEl.textContent = `💰 Total revenue (approved): ${rs(collected)} · pending: ${rs(pendingAmt)} · gross submitted: ${rs(gross)}`;
    const note = $('#paymentsNote');
    if (note) note.textContent = paymentsAvailable
      ? ''
      : '⚠️ pro_payments table not found yet — run backend/pro-mode.sql + backend/pro-payments.sql in Supabase SQL Editor. Until then, pending requests still appear under Users → Pro.';
    const f = ($('#payStatusFilter') && $('#payStatusFilter').value) || 'pending';
    const rows = paymentsCache.filter(p => !f || p.status === f);
    const empty = $('#paymentsEmpty'); if (empty) empty.classList.toggle('hidden', rows.length > 0);
    const tbody = $('#paymentsTable tbody'); if (!tbody) return;
    const isAnalyst = myRole === 'analyst';
    tbody.innerHTML = rows.map(p => {
      const receipt = p.proof_url
        ? `<a href="${esc(p.proof_url)}" target="_blank" rel="noopener">🧾 View slip</a>`
        : (p.proof_name ? `<span class="micro">${esc(p.proof_name)}</span>` : '<span class="micro">no file</span>');
      const details = [p.reference ? 'Ref: ' + p.reference : '', p.note || ''].filter(Boolean).join('<br />') || '—';
      const statusChip = p.status === 'approved' ? '<span class="chip low">👑 Approved</span>'
        : p.status === 'rejected' ? '<span class="chip high">Rejected</span>'
        : '<span class="chip warn">⏳ Pending</span>';
      const actions = p.status !== 'pending'
        ? '<span style="color:var(--muted)">decided</span>'
        : (isAnalyst
          ? '<span style="color:var(--muted)">read-only</span>'
          : `<div class="row-actions"><button type="button" class="icon-btn" data-action="pay-approve" data-id="${p.id}" data-user="${p.user_id}">👑 Accept</button><button type="button" class="icon-btn" data-action="pay-reject" data-id="${p.id}" data-user="${p.user_id}">Reject</button></div>`);
      return `<tr>
        <td><span class="u-name">${esc(p.user_name || '—')}</span><span class="u-sub">${esc(p.user_email || p.user_id || '')}</span></td>
        <td>Rs ${esc(String(p.amount_lkr || ''))}<small class="u-sub">${esc(({ monthly: 'Monthly', quarter: '3 Months', yearly: 'Yearly' }[p.plan]) || '')}</small></td>
        <td>${esc(p.reference || '—')}</td>
        <td>${receipt}</td>
        <td><small>${details}</small></td>
        <td>${statusChip}</td>
        <td>${fmtDate(p.created_at)}</td>
        <td>${actions}</td></tr>`;
    }).join('');
  }
  const PRO_PLANS_ADMIN = { monthly: { months: 1, priceLkr: 299 }, quarter: { months: 3, priceLkr: 799 }, yearly: { months: 12, priceLkr: 3299 } };
  function addMonthsAdmin(iso, months) { const d = new Date(iso); d.setMonth(d.getMonth() + (+months || 1)); return d.toISOString(); }
  async function decideProPayment(slipId, userId, approve) {
    try {
      const slip = paymentsCache.find(p => p.id === slipId) || {};
      const nowIso = new Date().toISOString();
      const { error: e1 } = await cloud.from('pro_payments').update({ status: approve ? 'approved' : 'rejected', decided_at: nowIso, decided_by: sessionUser.id }).eq('id', slipId);
      if (e1) throw e1;
      await decidePro(userId, approve, slip);
      toast(approve ? '👑 Payment accepted — student is Pro now' : 'Payment slip rejected');
    } catch (err) { toast('⚠️ ' + (err.message || err)); }
  }
  async function decidePro(userId, approve, slip) {
    try {
      const { data: row, error: e1 } = await cloud.from('study_state').select('state').eq('user_id', userId).maybeSingle();
      if (e1) throw e1;
      const st = (row && row.state) || {};
      const nowIso = new Date().toISOString();
      if (approve) {
        const planId = (slip && slip.plan) || (st.pro && st.pro.pendingPlan) || ((st.proRequests || []).find(r => r.status === 'pending') || {}).plan || 'monthly';
        const plan = PRO_PLANS_ADMIN[planId] || PRO_PLANS_ADMIN.monthly;
        const prevExpiry = (st.pro && st.pro.expiresAt) || '';
        const base = (prevExpiry && new Date(prevExpiry).getTime() > Date.now()) ? prevExpiry : nowIso;
        st.pro = { plan: planId, status: 'active', activatedAt: nowIso, expiresAt: addMonthsAdmin(base, plan.months), method: 'manual', priceLkr: plan.priceLkr };
        if (Array.isArray(st.proRequests)) st.proRequests.forEach(r => { if (r.status === 'pending') r.status = 'approved'; });
      } else {
        st.pro = Object.assign({}, st.pro || {}, { status: 'rejected' });
        delete st.pro.pendingPlan; delete st.pro.pendingAmount;
        if (Array.isArray(st.proRequests)) st.proRequests.forEach(r => { if (r.status === 'pending') r.status = 'rejected'; });
      }
      const { error: e2 } = await cloud.from('study_state').upsert({ user_id: userId, state: st, updated_at: nowIso }, { onConflict: 'user_id' });
      if (e2) throw e2;
      toast(approve ? '👑 Pro approved — the student is Pro now' : 'Pro request rejected');
      loadAll();
    } catch (err) { toast('⚠️ ' + (err.message || err)); }
  }
  let proStatesCache = {};
  function renderUsers() {
    const q = ($('#userSearch').value || '').toLowerCase();
    const stF = $('#userStatusFilter').value, lvF = $('#userLevelFilter').value;
    const rows = profilesCache.filter(p =>
      (!q || (p.display_name || '').toLowerCase().includes(q) || (p.email || '').toLowerCase().includes(q)) &&
      (!stF || p.status === stF) && (!lvF || p.level === lvF));
    $('#usersCount').textContent = rows.length + ' of ' + profilesCache.length + ' users (latest 200 loaded)';
    $('#usersEmpty').classList.toggle('hidden', rows.length > 0);
    const isAnalyst = myRole === 'analyst', isOwner = myRole === 'owner';
    $('#usersTable tbody').innerHTML = rows.map(p => {
      const role = rolesMap[p.id] || '';
      const pst = proStatesCache[p.id] || {};
      const proPending = proPendingOf({ state: pst });
      const proActive = proIsActive({ state: pst });
      const proCell = proActive
        ? `<span class="chip low">👑 PRO</span><small class="u-sub">${esc(String((pst.pro && pst.pro.expiresAt) || '').slice(0, 10) || 'lifetime')}</small>`
        : (proPending
          ? `<span class="chip warn">⏳ Rs ${esc(String(proPending.amount || 299))} pending</span><small class="u-sub">${esc(proPending.reference || '')} ${proPending.proofUrl ? '· <a href="' + esc(proPending.proofUrl) + '" target="_blank" rel="noopener">receipt</a>' : (proPending.proofName ? '· ' + esc(proPending.proofName) : '')}</small>
            ${isAnalyst ? '' : `<div class="row-actions"><button type="button" class="icon-btn" data-action="pro-approve" data-id="${p.id}">👑 Approve</button><button type="button" class="icon-btn" data-action="pro-reject" data-id="${p.id}">Reject</button></div>`}`
          : '<span style="color:var(--muted)">—</span>');
      const actions = isAnalyst ? '<span style="color:var(--muted)">read-only</span>' : `
        <button type="button" class="icon-btn" data-action="user-status" data-id="${p.id}" data-suspend="${p.status === 'suspended' ? '0' : '1'}">${p.status === 'suspended' ? 'Restore' : 'Suspend'}</button>
        ${isOwner ? `<select data-role-for="${p.id}" aria-label="Role"><option value="">No role</option>${['owner', 'admin', 'analyst'].map(r => `<option value="${r}" ${role === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
        <button type="button" class="icon-btn" data-action="user-role" data-id="${p.id}">Set role</button>
        <button type="button" class="icon-btn" data-action="user-delete" data-id="${p.id}" title="Delete account permanently">🗑</button>` : ''}`;
      return `<tr>
        <td><span class="u-name">${esc(p.display_name || '—')}</span><span class="u-sub">${esc(p.email || p.id)}</span></td>
        <td>${fmtDate(p.created_at)}</td><td>${p.email_verified ? '✓' : '—'}</td><td>${fmtDate(p.last_login_at)}</td>
        <td>${esc(p.level || '—')}</td><td>${esc(p.language || '—')}</td><td>${proCell}</td>
        <td><span class="chip ${p.status === 'suspended' ? 'high' : 'low'}">${esc(p.status || 'active')}</span></td>
        <td>${role ? '<span class="chip warn">' + esc(role) + '</span>' : '—'}</td>
        <td><div class="row-actions">${actions}</div></td></tr>`;
    }).join('');
  }

  function aggRows(list, nameKey) {
    if (!list || !list.length) return '<p class="empty">No AI requests logged yet.</p>';
    return list.map(r => `<div class="item"><span class="grow"><b>${esc(r[nameKey])}</b></span><span class="chip">${r.total}</span><small>${r.ok ?? ''} ok</small></div>`).join('');
  }
  function renderAi() {
    const s = statsCache || {};
    const failRate = s.ai_requests_total ? Math.round((s.ai_failures_total || 0) / s.ai_requests_total * 100) : 0;
    $('#aiStatGrid').innerHTML = [
      statCard('🤖', 'AI requests today', s.ai_requests_today ?? '—', (s.ai_requests_total ?? 0) + ' total'),
      statCard('⚠️', 'AI failures today', s.ai_failures_today ?? '—', failRate + '% failure rate'),
      statCard('📊', 'Total AI requests', s.ai_requests_total ?? '—', 'all time (logged)'),
      statCard('⏱️', 'Avg response', s.ai_avg_ms ? s.ai_avg_ms + 'ms' : '—', 'successful requests')
    ].join('');
    $('#aiByFeature').innerHTML = aggRows(s.ai_by_feature, 'feature');
    $('#aiByModel').innerHTML = aggRows(s.ai_by_model, 'model');
    $('#aiByError').innerHTML = aggRows(s.ai_by_error, 'category');
    $('#aiLogsTable tbody').innerHTML = aiLogsCache.map(l => `<tr>
      <td>${fmtTime(l.created_at)}</td><td title="${esc(l.user_id || '')}">${shortId(l.user_id)}</td>
      <td>${esc(l.feature || 'tutor')}</td><td>${esc(l.model || '—')}</td><td>${l.duration_ms ?? '—'}</td>
      <td>${l.total_tokens ?? '—'}</td>
      <td>${l.success ? '<span class="chip low">ok</span>' : '<span class="chip high">' + esc(l.error_category || 'failed') + '</span>'}</td></tr>`).join('')
      || '<tr><td colspan="7" class="empty">No AI requests logged yet.</td></tr>';
  }

  function renderAudit() {
    $('#auditTable tbody').innerHTML = auditCache.map(a => `<tr>
      <td>${fmtTime(a.created_at)}</td><td title="${esc(a.actor_id || '')}">${shortId(a.actor_id)}</td>
      <td>${esc(a.action)}</td><td title="${esc(a.target_user_id || '')}">${shortId(a.target_user_id)}</td>
      <td>${esc(JSON.stringify(a.details || {}).slice(0, 80))}</td></tr>`).join('')
      || '<tr><td colspan="5" class="empty">No admin actions logged yet.</td></tr>';
  }

  function renderHealth() {
    const supaOk = !!statsCache && health.supabaseMs !== null;
    const groq = health.groq;
    const row = (ok, title, detail) => `<div class="health-row"><span class="health-dot ${ok === true ? 'ok' : ok === false ? 'bad' : 'warn'}"></span><div class="grow" style="flex:1"><b>${title}</b><div style="color:var(--muted);font-size:.88rem">${detail}</div></div></div>`;
    $('#healthList').innerHTML =
      row(supaOk, 'Supabase database', supaOk ? 'Connected — stats loaded in ' + health.supabaseMs + 'ms' : 'Not responding') +
      row(true, 'Authentication', 'Signed in as ' + esc(sessionUser.email) + ' · role: ' + esc(myRole)) +
      row(groq ? groq.ok : null, 'Groq AI (via tutor-ai)', groq ? (groq.ok ? 'Available — ' + groq.ms + 'ms · model ' + (groq.model || 'gpt-oss') : 'Failing — ' + groq.msg) : 'Not tested this session — use “Test Groq now” in AI Monitor') +
      row(true, 'AI request logging', 'ai_logs active · this session loaded ' + aiLogsCache.length + ' recent rows');
  }

  async function testGroq() {
    const btn = $('#testGroqBtn'), out = $('#groqTestResult');
    btn.disabled = true; out.textContent = 'Testing Groq via tutor-ai…';
    const t0 = Date.now();
    try {
      const { data, error } = await cloud.functions.invoke('tutor-ai', { body: { feature: 'health', messages: [{ role: 'user', content: 'Reply with exactly: OK' }] } });
      const ms = Date.now() - t0;
      const text = data && data.choices && data.choices[0] && data.choices[0].message ? String(data.choices[0].message.content).trim() : '';
      if (error || !text) throw new Error(error ? error.message : 'empty reply');
      health.groq = { ok: true, ms, model: data.model };
      out.textContent = '✓ Groq OK — ' + ms + 'ms · model ' + (data.model || 'gpt-oss') + ' · "' + text.slice(0, 60) + '"';
      toast('✓ Groq healthy (' + ms + 'ms)');
    } catch (e) {
      health.groq = { ok: false, ms: Date.now() - t0, msg: e.message || String(e) };
      out.textContent = '✗ Groq failing — ' + health.groq.msg;
      toast('✗ Groq check failed: ' + health.groq.msg);
    }
    btn.disabled = false;
    renderHealth();
    loadAll();
  }

  function usersCsvRows() {
    return [['id', 'display_name', 'email', 'registered', 'email_verified', 'last_login', 'level', 'language', 'status', 'role'],
      ...profilesCache.map(p => [p.id, p.display_name || '', p.email || '', p.created_at || '', p.email_verified ? 'yes' : 'no', p.last_login_at || '', p.level || '', p.language || '', p.status || 'active', rolesMap[p.id] || ''])];
  }

  async function loadCurrDocs() {
    try {
      const [d, l] = await Promise.all([
        cloud.from('syllabus_documents').select('*').order('created_at', { ascending: false }).limit(100),
        cloud.from('curriculum_change_logs').select('*').order('created_at', { ascending: false }).limit(20)
      ]);
      currDocsCache = d.data || [];
      renderCurriculum(currDocsCache, l.data || []);
    } catch (e) { /* keep current render */ }
  }
  async function logCurrChange(slug, action, details) {
    try { await cloud.from('curriculum_change_logs').insert({ actor_id: sessionUser.id, subject_slug: slug, action, details }); } catch (e) {}
  }
  function renderCurriculum(docs, logs) {
    const CAT = window.SB_Curriculum;
    const counts = CAT ? [
      ['📚', 'Catalogue subjects', CAT.ALL.length, 'O/L + A/L'],
      ['🎓', 'O/L subjects', CAT.OL.length, 'catalogue'],
      ['🎓', 'A/L subjects', CAT.AL.length, 'catalogue'],
      ['📄', 'Verified documents', docs.filter(d => d.status === 'verified').length, docs.filter(d => d.status === 'pending').length + ' pending review']
    ] : [];
    const cc = $('#currCounts'); if (cc) cc.innerHTML = counts.map(c => statCard(...c)).join('');
    const isOwner = myRole === 'owner';
    const empty = $('#currDocsEmpty'); if (empty) empty.classList.toggle('hidden', docs.length > 0);
    const tbody = $('#currDocsTable tbody'); if (!tbody) return;
    tbody.innerHTML = docs.map(d => {
      const cat = CAT && CAT.byId[d.subject_slug];
      const actions = isOwner ? `${d.status !== 'verified' ? `<button type="button" class="icon-btn" data-action="doc-publish" data-id="${d.id}">Publish</button>` : ''}${d.status !== 'archived' ? `<button type="button" class="icon-btn" data-action="doc-archive" data-id="${d.id}">Archive</button>` : ''}<button type="button" class="icon-btn" data-action="doc-delete" data-id="${d.id}">🗑</button>` : '<span style="color:var(--muted)">owner only</span>';
      return `<tr><td><span class="u-name">${esc(cat ? CAT.displayName(cat, 'en') : d.subject_slug)}</span><span class="u-sub">${esc(d.subject_slug)}</span></td><td>${esc(d.title)}</td><td>${esc(d.level)}</td><td>${d.version_year || '—'}</td><td>${esc(d.language)}</td><td><span class="chip ${d.status === 'verified' ? 'low' : d.status === 'archived' ? '' : 'warn'}">${esc(d.status)}</span></td><td>${d.source_url ? `<a href="${esc(d.source_url)}" target="_blank" rel="noopener" style="color:var(--brand2);text-decoration:underline">Source ↗</a>` : '—'}</td><td><div class="row-actions">${actions}</div></td></tr>`;
    }).join('');
    $('#currLogTable tbody').innerHTML = (logs || []).map(l => `<tr><td>${fmtTime(l.created_at)}</td><td title="${esc(l.actor_id || '')}">${shortId(l.actor_id)}</td><td>${esc(l.subject_slug || '—')}</td><td>${esc(l.action)}</td><td>${esc(JSON.stringify(l.details || {}).slice(0, 90))}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No curriculum changes logged yet.</td></tr>';
  }

  function bindShell() {
    const slugSel = $('#currSlug');
    if (slugSel && window.SB_Curriculum) {
      slugSel.innerHTML = [['OL', 'O/L subjects'], ['AL', 'A/L subjects']].map(([lv, label]) => `<optgroup label="${label}">` + SB_Curriculum.ALL.filter(s => s.level === lv).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('') + '</optgroup>').join('');
    }
    const verOpt = $('#currStatusVerified');
    if (verOpt && myRole !== 'owner') verOpt.disabled = true;
    const currForm = $('#currDocForm');
    if (currForm) currForm.addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, slug = f.elements.namedItem('slug').value;
      const cat = window.SB_Curriculum && SB_Curriculum.byId[slug];
      const row = {
        subject_slug: slug, level: cat ? cat.level : 'OL',
        title: f.elements.namedItem('title').value.trim(),
        source_url: f.elements.namedItem('source_url').value.trim() || null,
        version_year: f.elements.namedItem('version_year').value ? +f.elements.namedItem('version_year').value : null,
        language: f.elements.namedItem('language').value,
        status: f.elements.namedItem('status').value,
        uploaded_by: sessionUser.id
      };
      const { error } = await cloud.from('syllabus_documents').insert(row);
      if (error) { toast('⚠️ ' + error.message); return; }
      await logCurrChange(slug, 'document_added', { title: row.title, status: row.status });
      toast('📄 Document added (' + row.status + ')');
      f.reset();
      loadCurrDocs();
    });
    const docsTbody = $('#currDocsTable tbody');
    if (docsTbody) docsTbody.addEventListener('click', async e => {
      const btn = e.target.closest('[data-action]'); if (!btn) return;
      const doc = currDocsCache.find(d => d.id === btn.dataset.id); if (!doc) return;
      try {
        if (btn.dataset.action === 'doc-delete') {
          if (!confirm('Delete this syllabus document record permanently?')) return;
          const { error } = await cloud.from('syllabus_documents').delete().eq('id', doc.id);
          if (error) throw error;
          await logCurrChange(doc.subject_slug, 'document_deleted', { title: doc.title });
          toast('🗑 Document deleted');
        } else {
          const status = btn.dataset.action === 'doc-publish' ? 'verified' : 'archived';
          const { error } = await cloud.from('syllabus_documents').update({ status }).eq('id', doc.id);
          if (error) throw error;
          await logCurrChange(doc.subject_slug, 'document_' + status, { title: doc.title });
          toast('✅ Document ' + status);
        }
        loadCurrDocs();
      } catch (err) { toast('⚠️ ' + (err.message || err)); }
    });
    $$('#adminNav .nav-link').forEach(b => b.addEventListener('click', () => {
      $$('#adminNav .nav-link').forEach(x => x.classList.toggle('active', x === b));
      const tab = b.dataset.adminTab;
      $$('.admin-tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== 'tab-' + tab));
      $('#adminTitle').textContent = { overview: 'Overview', users: 'Users', payments: 'Payments', ai: 'AI Monitor', health: 'Health & Reports', curriculum: 'Curriculum' }[tab];
    }));
    const doLogout = async () => { try { await cloud.auth.signOut(); } catch (e) {} location.href = 'app.html'; };
    $('#adminLogout').addEventListener('click', doLogout);
    $('#deniedLogout').addEventListener('click', doLogout);
    $('#refreshBtn').addEventListener('click', loadAll);
    ['userSearch', 'userStatusFilter', 'userLevelFilter'].forEach(id => $('#' + id).addEventListener('input', renderUsers));
    $('#exportUsersBtn').addEventListener('click', () => downloadCsv('arrowstudy-users.csv', usersCsvRows()));
    $('#exportUsersBtn2').addEventListener('click', () => downloadCsv('arrowstudy-users.csv', usersCsvRows()));
    $('#exportAiBtn').addEventListener('click', async () => {
      const { data } = await cloud.from('ai_logs').select('*').order('created_at', { ascending: false }).limit(500);
      downloadCsv('arrowstudy-ai-logs.csv', [['created_at', 'user_id', 'feature', 'model', 'duration_ms', 'success', 'error_category', 'prompt_tokens', 'completion_tokens', 'total_tokens'],
        ...(data || []).map(l => [l.created_at, l.user_id || '', l.feature, l.model || '', l.duration_ms ?? '', l.success, l.error_category || '', l.prompt_tokens ?? '', l.completion_tokens ?? '', l.total_tokens ?? ''])]);
    });
    $('#exportActivityBtn').addEventListener('click', async () => {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const { data } = await cloud.from('user_activity').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(1000);
      downloadCsv('arrowstudy-activity-30d.csv', [['created_at', 'user_id', 'event_type', 'feature'],
        ...(data || []).map(a => [a.created_at, a.user_id, a.event_type, a.feature || ''])]);
    });
    $('#exportAuditBtn').addEventListener('click', async () => {
      const { data } = await cloud.from('admin_audit_log').select('*').order('created_at', { ascending: false }).limit(500);
      downloadCsv('arrowstudy-audit-log.csv', [['created_at', 'actor_id', 'action', 'target_user_id', 'details'],
        ...(data || []).map(a => [a.created_at, a.actor_id || '', a.action, a.target_user_id || '', JSON.stringify(a.details || {})])]);
    });
    $('#testGroqBtn').addEventListener('click', testGroq);
    const payFilter = $('#payStatusFilter');
    if (payFilter) payFilter.addEventListener('change', renderPayments);
    const exportPayBtn = $('#exportPaymentsBtn');
    if (exportPayBtn) exportPayBtn.addEventListener('click', () => downloadCsv('arrowstudy-payments.csv', [['created_at', 'user_name', 'user_email', 'amount_lkr', 'plan', 'reference', 'status', 'proof_name'], ...(paymentsCache || []).map(p => [p.created_at, p.user_name || '', p.user_email || '', p.amount_lkr ?? '', p.plan || '', p.reference || '', p.status || '', p.proof_name || ''])]));
    const payTbody = $('#paymentsTable tbody');
    if (payTbody) payTbody.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]'); if (!btn) return;
      if (btn.dataset.action === 'pay-approve') decideProPayment(btn.dataset.id, btn.dataset.user, true);
      else if (btn.dataset.action === 'pay-reject') decideProPayment(btn.dataset.id, btn.dataset.user, false);
    });

    $('#usersTable tbody').addEventListener('click', async e => {
      const btn = e.target.closest('[data-action]'); if (!btn) return;
      const act = btn.dataset.action, target = btn.dataset.id;
      try {
        if (act === 'user-status') {
          await cloud.rpc('admin_set_status', { target, suspended: btn.dataset.suspend === '1' });
          toast(btn.dataset.suspend === '1' ? '🚫 User suspended' : '✅ User restored');
        } else if (act === 'user-role') {
          const sel = btn.closest('tr').querySelector('select[data-role-for]');
          const role = sel && sel.value ? sel.value : null;
          await cloud.rpc('admin_set_role', { target, new_role: role });
          toast(role ? '👑 Role granted: ' + role : 'Role revoked');
        } else if (act === 'pro-approve' || act === 'pro-reject') {
          await decidePro(target, act === 'pro-approve');
          return;
        } else if (act === 'user-delete') {
          if (!confirm('Permanently DELETE this user account and all their ArrowStudy data? This cannot be undone.')) return;
          await cloud.rpc('admin_delete_user', { target });
          toast('🗑 User deleted');
        } else return;
        loadAll();
      } catch (err) { toast('⚠️ ' + (err.message || err)); }
    });
  }

  async function init() {
    icons();
    if (!cloud) {
      $('#adminLoginError').textContent = 'Cloud library unavailable (offline?). Reconnect and reload.';
      return;
    }
    $('#adminLoginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const email = e.target.elements.namedItem('email').value.trim().toLowerCase();
      const password = e.target.elements.namedItem('password').value;
      const { data, error } = await cloud.auth.signInWithPassword({ email, password });
      if (error) { $('#adminLoginError').textContent = /invalid/i.test(error.message) ? 'Email or password is incorrect.' : error.message; return; }
      sessionUser = data.user;
      await loadRoleAndShell();
    });
    const { data } = await cloud.auth.getSession();
    if (data && data.session && data.session.user) {
      sessionUser = data.session.user;
      await loadRoleAndShell();
    } else {
      show('adminLogin');
    }
  }
  init();
})();
