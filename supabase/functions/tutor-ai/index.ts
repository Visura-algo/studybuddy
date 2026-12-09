// StudyX Tutor AI proxy — Supabase Edge Function (Deno).
// Holds the Groq API key as a server-side secret (GROQ_API_KEY) so the key
// NEVER ships in the website code. Only logged-in StudyX users may call it:
// the caller's Supabase JWT is verified before anything is forwarded to Groq.
// Deploy: paste into Dashboard → Edge Functions → tutor-ai → Deploy,
// after creating the secret GROQ_API_KEY (Project Settings → Edge Functions → Secrets).
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: { message: 'POST only' } }, 405);

  try {
    // 1) Require a signed-in StudyX user (proxy is not open to the public internet)
    const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '').trim();
    const supaUrl = Deno.env.get('SUPABASE_URL') || '';
    const anon = Deno.env.get('SUPABASE_ANON_KEY') || '';
    if (!jwt || !supaUrl || !anon) return json({ error: { message: 'Sign-in required' } }, 401);
    const userRes = await fetch(`${supaUrl}/auth/v1/user`, { headers: { apikey: anon, Authorization: 'Bearer ' + jwt } });
    if (!userRes.ok) return json({ error: { message: 'Sign-in required' } }, 401);

    // 2) Server-side Groq key (set as a Supabase secret — never in git)
    const groqKey = Deno.env.get('GROQ_API_KEY') || '';
    if (!groqKey) return json({ error: { message: 'Server AI key not configured yet' } }, 503);

    // 3) Forward sanitized chat request to Groq (OpenAI-compatible).
    // Model fallbacks: Groq retires model names over time (llama-3.3-70b-versatile
    // and llama-3.1-8b-instant both return model_not_found in Dec 2026);
    // openai/gpt-oss-120b verified working. Retry next model only on model_not_found.
    const body = await req.json().catch(() => ({}));
    const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
    if (!messages.length) return json({ error: { message: 'messages required' } }, 400);
    const requested = typeof body.model === 'string' && body.model.trim() ? body.model.trim() : 'openai/gpt-oss-120b';
    const models = [...new Set([requested, 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'])];

    let lastData: any = null, lastStatus = 404;
    for (const model of models) {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + groqKey },
        body: JSON.stringify({ model, messages }),
      });
      const data: any = await res.json().catch(() => ({}));
      if (res.ok) return json(data, 200);
      lastData = data; lastStatus = res.status;
      if (!(data && data.error && data.error.code === 'model_not_found')) break;
    }
    return json(lastData || { error: { message: 'AI provider error' } }, lastStatus);
  } catch (e) {
    return json({ error: { message: String(e) } }, 500);
  }
});
