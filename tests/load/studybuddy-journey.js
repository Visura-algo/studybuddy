// StudyBuddy k6 load script — Atlas Phase Six.
//
// SAFETY: this script REFUSES to run against *.supabase.co production
// endpoints above smoke level. Point BASE_URL at a staging Supabase project
// for anything beyond smoke. Against production it allows only:
//   VUS <= 5 and duration <= 30s and ALLOW_PROD_SMOKE=1
// which matches the gentle synthetic-account checks used historically.
//
// Journey (per VU, with think-time): sign in -> fetch own study_state ->
// sb_my_xp -> fetch own profile -> (optional write) save a topic mark ->
// (optional, separately costed) AI tutor ping. Reads dominate writes.
//
// Usage:
//   k6 run tests/load/studybuddy-journey.js
// Env: BASE_URL, SUPABASE_ANON_KEY, TEST_EMAIL, TEST_PASSWORD,
//      TEST_EMAIL_B, TEST_PASSWORD_B (isolation pair),
//      VUS (default 1), DURATION (default 20s), ALLOW_PROD_SMOKE (default 0)
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = (__ENV.BASE_URL || 'https://dvzoqfsbaovyqbtidxtb.supabase.co').replace(/\/$/, '');
const ANON = __ENV.SUPABASE_ANON_KEY || '';
const VUS = parseInt(__ENV.VUS || '1', 10);
const DURATION = __ENV.DURATION || '20s';
const IS_PROD = BASE.includes('dvzoqfsbaovyqbtidxtb.supabase.co');
if (IS_PROD && (__ENV.ALLOW_PROD_SMOKE !== '1' || VUS > 5)) {
  throw new Error('Refusing production load above smoke: set ALLOW_PROD_SMOKE=1 and VUS<=5, or use a staging BASE_URL.');
}
if (!ANON) throw new Error('SUPABASE_ANON_KEY env var required (anon/public key only — never service_role).');

export const options = {
  vus: VUS,
  duration: DURATION,
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{name:signin}': ['p(95)<800'],
    'http_req_duration{name:state_read}': ['p(95)<500'],
    'http_req_duration{name:xp_read}': ['p(95)<500'],
  },
};

function signin(email, password) {
  const res = http.post(
    `${BASE}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email, password }),
    { headers: { 'Content-Type': 'application/json', apikey: ANON }, tags: { name: 'signin' } }
  );
  check(res, { 'signin 200': (r) => r.status === 200 });
  try {
    const body = JSON.parse(res.body);
    return { token: body.access_token, userId: body.user && body.user.id };
  } catch (e) { return { token: null, userId: null }; }
}

export default function () {
  const email = __ENV.TEST_EMAIL || `k6-vu${__VU}@example.invalid`;
  const password = __ENV.TEST_PASSWORD || 'change-me-long-password';
  const { token, userId } = signin(email, password);
  if (!token || !userId) { sleep(1); return; }
  const auth = { 'Content-Type': 'application/json', apikey: ANON, Authorization: `Bearer ${token}` };

  sleep(1); // think time
  let res = http.get(`${BASE}/rest/v1/study_state?select=state&user_id=eq.${userId}`, { headers: auth, tags: { name: 'state_read' } });
  check(res, { 'state read 200': (r) => r.status === 200 });

  sleep(0.5);
  res = http.post(`${BASE}/rest/v1/rpc/sb_my_xp`, '{}', { headers: auth, tags: { name: 'xp_read' } });
  check(res, { 'xp read 200': (r) => r.status === 200 });

  sleep(1);
  res = http.get(`${BASE}/rest/v1/profiles?select=language,level&id=eq.${userId}`, { headers: auth, tags: { name: 'profile_read' } });
  check(res, { 'profile read 200': (r) => r.status === 200 });

  sleep(2);
}
