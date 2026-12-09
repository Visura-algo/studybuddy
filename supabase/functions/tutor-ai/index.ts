// StudyX Tutor AI proxy — Supabase Edge Function (Deno). Groq ONLY provider.
// Holds GROQ_API_KEY as a server secret (never in frontend/git). Requires a
// signed-in StudyX user (JWT verified). Logs every request to ai_logs
// (no prompt content), enforces a per-user minute rate limit, retries
// temporary provider failures with backoff, falls back across Groq models
// only when a model name is retired (model_not_found).
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

function errorCategory(status: number, code?: string): string {
  if (code === 'model_not_found') return 'model_not_found';
  if (status === 429) return 'rate_limit';
  if (status === 401 || status === 403) return 'auth';
  if (status === 400) return 'invalid_request';
  if (status >= 500) return 'provider_error';
  return 'provider_error';
}

async function logAi(row: Record<string, unknown>) {
  try {
    const url = Deno.env.get('SUPABASE_URL') || '';
    const svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!url || !svc) return;
    await fetch(url + '/rest/v1/ai_logs', {
      method: 'POST',
      headers: { apikey: svc, Authorization: 'Bearer ' + svc, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
  } catch (e) { /* logging must never break the AI answer */ }
}

async function recentRequestCount(userId: string): Promise<number> {
  try {
    const url = Deno.env.get('SUPABASE_URL') || '';
    const svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!url || !svc || !userId) return 0;
    const since = new Date(Date.now() - 60000).toISOString();
    const r = await fetch(
      url + '/rest/v1/ai_logs?select=id&user_id=eq.' + userId + '&created_at=gte.' + encodeURIComponent(since),
      { headers: { apikey: svc, Authorization: 'Bearer ' + svc, Prefer: 'count=exact', Range: '0-0' } });
    const total = parseInt((r.headers.get('content-range') || '').split('/')[1] || '0', 10);
    return isNaN(total) ? 0 : total;
  } catch (e) { return 0; }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: { message: 'POST only' } }, 405);
  const started = Date.now();

  try {
    // 1) Require a signed-in StudyX user
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '').trim();
    const supaUrl = Deno.env.get('SUPABASE_URL') || '';
    const anon = Deno.env.get('SUPABASE_ANON_KEY') || '';
    if (!jwt || !supaUrl || !anon) return json({ error: { message: 'Sign-in required' } }, 401);
    const userRes = await fetch(supaUrl + '/auth/v1/user', { headers: { apikey: anon, Authorization: 'Bearer ' + jwt } });
    if (!userRes.ok) return json({ error: { message: 'Sign-in required' } }, 401);
    const userId = ((await userRes.json().catch(() => ({}))) as any).id || null;

    // 2) Server-side Groq key (always; no other provider is ever called)
    const groqKey = Deno.env.get('GROQ_API_KEY') || '';
    if (!groqKey) return json({ error: { message: 'Server AI key not configured yet' } }, 503);

    // 3) Validate + sanitize input
    const body = await req.json().catch(() => ({}));
    const allowedFeatures = ['tutor', 'study_lab', 'summary', 'flashcards', 'quiz', 'health'];
    const feature = allowedFeatures.includes(body.feature) ? body.feature : 'tutor';
    const rawMessages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
    const messages = rawMessages
      .filter((m: any) => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 8000) }));
    if (!messages.length) return json({ error: { message: 'messages required' } }, 400);

    // 4) Per-user rate limit (best effort, DB-backed): 12 requests/minute
    if (userId && (await recentRequestCount(userId)) >= 12) {
      await logAi({ user_id: userId, feature, model: null, duration_ms: Date.now() - started, success: false, error_category: 'local_rate_limit' });
      return json({ error: { message: 'AI rate limit reached — please wait a minute and try again.', code: 'local_rate_limit' } }, 429);
    }

    // 5) Call Groq with model fallback + retry/backoff on temporary failures
    const requested = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : 'openai/gpt-oss-120b';
    const models = [...new Set([requested, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])];
    let lastData: any = null, lastStatus = 502, lastCategory = 'provider_error', usedModel = requested, stopAll = false;

    for (const model of models) {
      usedModel = model;
      for (let attempt = 0; attempt < 3 && !stopAll; attempt++) {
        try {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 25000);
          let res: Response;
          try {
            res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + groqKey },
              body: JSON.stringify({ model, messages }),
              signal: ctrl.signal,
            });
          } finally { clearTimeout(timer); }

          const data: any = await res.json().catch(() => ({}));
          if (res.ok) {
            await logAi({
              user_id: userId, feature, model: data.model || model,
              duration_ms: Date.now() - started, success: true, error_category: null,
              prompt_tokens: data.usage?.prompt_tokens ?? null,
              completion_tokens: data.usage?.completion_tokens ?? null,
              total_tokens: data.usage?.total_tokens ?? null,
            });
            return json(data, 200);
          }
          lastData = data; lastStatus = res.status;
          const code = data?.error?.code;
          lastCategory = errorCategory(res.status, code);
          if (code === 'model_not_found') break; // next model, no same-model retry
          if (res.status === 429 || res.status >= 500) {
            if (attempt < 2) {
              const retryAfter = parseInt(res.headers.get('retry-after') || '', 10);
              const waitMs = isNaN(retryAfter) ? 500 * Math.pow(2, attempt) + Math.random() * 250 : Math.min(retryAfter * 1000, 3000);
              await sleep(waitMs);
              continue;
            }
            stopAll = true; break; // exhausted retries on temporary failure
          }
          stopAll = true; // auth/invalid/etc: never retry
        } catch (e) {
          lastCategory = 'network';
          lastData = { error: { message: String(e), code: 'network_error' } };
          lastStatus = 502;
          if (attempt < 2) { await sleep(500 * Math.pow(2, attempt) + Math.random() * 250); continue; }
          stopAll = true;
        }
      }
      if (stopAll) break;
    }

    await logAi({
      user_id: userId, feature, model: usedModel,
      duration_ms: Date.now() - started, success: false, error_category: lastCategory,
      prompt_tokens: lastData?.usage?.prompt_tokens ?? null,
      completion_tokens: lastData?.usage?.completion_tokens ?? null,
      total_tokens: lastData?.usage?.total_tokens ?? null,
    });
    return json(lastData || { error: { message: 'AI provider error' } }, lastStatus);
  } catch (e) {
    return json({ error: { message: String(e) } }, 500);
  }
});
