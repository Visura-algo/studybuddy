-- StudyBuddy additive migration: authoritative server-side XP + daily challenges.
-- The browser can no longer mint XP: balances live in xp_balances, every award is a
-- unique xp_ledger row written only by SECURITY DEFINER RPCs that validate the
-- question, the answer, the hint flag and idempotency server-side. Existing client
-- balances/transactions are migrated as opening ledger rows (history preserved).
-- Direct table writes for students are revoked; reads are own-rows-only (RLS).

create table if not exists public.xp_balances (
  user_id uuid primary key references auth.users (id) on delete cascade,
  total bigint not null default 0 check (total >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.xp_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tx_id text not null,
  amount int not null check (amount > 0),
  kind text not null default '',
  ref text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, tx_id)
);
create index if not exists idx_sb_xpledger_user_created on public.xp_ledger (user_id, created_at desc);

create table if not exists public.daily_questions (
  id text primary key,
  subject text not null,
  topic text not null default '',
  keywords text[] not null default '{}',
  difficulty int not null default 1,
  qtype text not null default 'mcq',
  text text not null,
  options jsonb not null default '[]'::jsonb,
  correct_idx int not null default 0,
  explanation text not null default '',
  hint text not null default '',
  source text not null default '',
  validation text not null default 'validated',
  created_at timestamptz not null default now()
);

create table if not exists public.daily_challenges (
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_date date not null,
  bonus_awarded boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, challenge_date)
);
create table if not exists public.daily_slots (
  user_id uuid not null,
  challenge_date date not null,
  subject text not null,
  question_id text references public.daily_questions (id),
  topic_key text,
  topic_title text,
  status text not null default 'ready' check (status in ('ready', 'locked', 'no-questions')),
  choice int,
  correct boolean,
  hint_used boolean not null default false,
  xp int not null default 0,
  answered_at timestamptz,
  primary key (user_id, challenge_date, subject),
  foreign key (user_id, challenge_date) references public.daily_challenges (user_id, challenge_date) on delete cascade
);

alter table public.xp_balances enable row level security;
alter table public.xp_ledger enable row level security;
alter table public.daily_questions enable row level security;
alter table public.daily_challenges enable row level security;
alter table public.daily_slots enable row level security;

revoke all on public.xp_balances, public.xp_ledger, public.daily_questions, public.daily_challenges, public.daily_slots from public, anon, authenticated;
grant select on public.xp_balances, public.xp_ledger, public.daily_challenges, public.daily_slots to authenticated;

drop policy if exists "sb xp balances own read" on public.xp_balances;
create policy "sb xp balances own read" on public.xp_balances for select to authenticated using (user_id = auth.uid());
drop policy if exists "sb xp ledger own read" on public.xp_ledger;
create policy "sb xp ledger own read" on public.xp_ledger for select to authenticated using (user_id = auth.uid());
drop policy if exists "sb daily challenges own read" on public.daily_challenges;
create policy "sb daily challenges own read" on public.daily_challenges for select to authenticated using (user_id = auth.uid());
drop policy if exists "sb daily slots own read" on public.daily_slots;
create policy "sb daily slots own read" on public.daily_slots for select to authenticated using (user_id = auth.uid());
-- daily_questions intentionally has NO student policy: questions are served only
-- through the RPCs below, which withhold correct_idx until an answer is submitted.

-- ---------- Migrate existing client XP history (idempotent) ----------
insert into public.xp_balances (user_id, total)
select ss.user_id, coalesce((ss.state -> 'xp' ->> 'total')::bigint, 0)
from public.study_state ss
on conflict (user_id) do nothing;

insert into public.xp_ledger (user_id, tx_id, amount, kind, ref, created_at)
select ss.user_id, tx ->> 'id', (tx ->> 'amount')::int, coalesce(tx ->> 'type', 'migrated'), coalesce(tx ->> 'ref', ''),
       coalesce((tx ->> 'createdAt')::timestamptz, now())
from public.study_state ss,
     lateral jsonb_array_elements(case when jsonb_typeof(ss.state -> 'xp' -> 'transactions') = 'array' then ss.state -> 'xp' -> 'transactions' else '[]'::jsonb end) tx
where tx ->> 'id' is not null and coalesce((tx ->> 'amount')::int, 0) > 0
on conflict (user_id, tx_id) do nothing;

insert into public.xp_ledger (user_id, tx_id, amount, kind, ref)
select b.user_id, 'opening:' || b.user_id::text, b.total - coalesce((select sum(l.amount) from public.xp_ledger l where l.user_id = b.user_id), 0), 'opening', 'migration'
from public.xp_balances b
where b.total - coalesce((select sum(l.amount) from public.xp_ledger l where l.user_id = b.user_id), 0) > 0
on conflict (user_id, tx_id) do nothing;

update public.xp_balances b set total = coalesce((select sum(l.amount) from public.xp_ledger l where l.user_id = b.user_id), 0), updated_at = now();

-- SEED:START
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-quadratic-roots', 'Combined Mathematics', 'Quadratic functions and quadratic equations', ARRAY['quadratic','equation'], 1, 'mcq', 'What are the roots of x² − 5x + 6 = 0?', '["1 and 6", "2 and 3", "−2 and −3", "5 and 6"]'::jsonb, 1, 'Factorise: (x − 2)(x − 3) = 0, so x = 2 or x = 3.', 'Try factors of 6 that add to 5.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Quadratic functions and quadratic equations', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-quadratic-minimum', 'Combined Mathematics', 'Quadratic functions and quadratic equations', ARRAY['quadratic','vertex','minimum'], 2, 'numerical', 'What is the minimum value of y = x² − 4x + 5?', '["5", "4", "1", "2"]'::jsonb, 2, 'Complete the square: y = (x − 2)² + 1, so the minimum value is 1 at x = 2.', 'Write it as (x − 2)² + c.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Quadratic functions and quadratic equations', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-function-value', 'Combined Mathematics', 'Functions', ARRAY['function','functions'], 1, 'mcq', 'If f(x) = 2x + 3, what is f(4)?', '["8", "11", "14", "9"]'::jsonb, 1, 'f(4) = 2(4) + 3 = 11.', 'Substitute x = 4 into 2x + 3.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Functions', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-derivative-value', 'Combined Mathematics', 'Derivatives', ARRAY['differentiation','derivative','calculus'], 2, 'numerical', 'If y = x³ − 3x² + 2x, what is dy/dx when x = 2?', '["2", "0", "6", "12"]'::jsonb, 0, 'dy/dx = 3x² − 6x + 2. At x = 2: 12 − 12 + 2 = 2.', 'Differentiate term by term, then substitute.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Derivatives', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-integral', 'Combined Mathematics', 'Integration', ARRAY['integration','integral','calculus'], 1, 'mcq', '∫2x dx equals:', '["x² + C", "2 + C", "x + C", "4x + C"]'::jsonb, 0, 'The inverse of differentiating x² is 2x, so ∫2x dx = x² + C.', 'Integration reverses differentiation.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Integration', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-trig-cos', 'Combined Mathematics', 'Circular functions', ARRAY['trigonometry','circular','cos','sin'], 2, 'numerical', 'If sin θ = 3/5 and θ is acute, cos θ equals:', '["4/5", "3/4", "5/3", "1/5"]'::jsonb, 0, 'Use sin²θ + cos²θ = 1: cos²θ = 1 − 9/25 = 16/25, so cos θ = 4/5.', 'Use the identity sin²θ + cos²θ = 1.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Circular functions', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-sine-rule', 'Combined Mathematics', 'Sine rule and cosine rule', ARRAY['sine rule','trigonometry','triangle'], 2, 'numerical', 'In a triangle, a = 6 and angle A = 30°. Using a/sin A = 2R, what is R?', '["3", "6", "12", "√6"]'::jsonb, 1, 'sin 30° = 0.5, so 2R = 6/0.5 = 12 and R = 6.', 'Substitute into a/sin A = 2R.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Sine rule and cosine rule', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-vector-add', 'Combined Mathematics', 'Vectors', ARRAY['vector','vectors'], 1, 'mcq', 'If a = (1, 2) and b = (3, −1), what is a + b?', '["(4, 1)", "(2, 3)", "(4, 3)", "(−2, 3)"]'::jsonb, 0, 'Add components: (1 + 3, 2 + (−1)) = (4, 1).', 'Add matching components.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Vectors', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-gradient', 'Combined Mathematics', 'Rectangular Cartesian system, straight line', ARRAY['straight line','gradient','coordinate','cartesian'], 1, 'numerical', 'What is the gradient of the line through (1, 2) and (3, 8)?', '["2", "3", "6", "1/3"]'::jsonb, 1, 'Gradient = (8 − 2)/(3 − 1) = 6/2 = 3.', 'Gradient = change in y ÷ change in x.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Rectangular Cartesian system, straight line', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-binomial-coeff', 'Combined Mathematics', 'Binomial expansion', ARRAY['binomial','combination','coefficient'], 2, 'numerical', 'What is the coefficient of x³ in (1 + x)¹⁰?', '["120", "45", "10", "210"]'::jsonb, 0, 'The coefficient is C(10,3) = (10×9×8)/(3×2×1) = 120.', 'It is “10 choose 3”.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Binomial expansion', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-permutation', 'Combined Mathematics', 'Permutations and combinations', ARRAY['permutation','combination','counting'], 2, 'numerical', 'In how many ways can 2 books be chosen in order from 5 different books?', '["10", "20", "25", "120"]'::jsonb, 1, 'Order matters, so P(5,2) = 5 × 4 = 20.', 'Order matters here — use permutations.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Permutations and combinations', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-probability-die', 'Combined Mathematics', 'Probability', ARRAY['probability','random'], 1, 'mcq', 'A fair die is rolled once. What is the probability of getting an even number?', '["1/3", "1/2", "2/3", "1/6"]'::jsonb, 1, 'Even outcomes are 2, 4, 6 — three of six, so 3/6 = 1/2.', 'Count favourable outcomes over total outcomes.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Probability', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-arithmetic-series', 'Combined Mathematics', 'Series', ARRAY['series','sequence','arithmetic'], 1, 'numerical', 'An arithmetic sequence starts 3, 7, 11, … What is its 5th term?', '["15", "19", "23", "18"]'::jsonb, 1, 'Common difference d = 4, so the 5th term is 3 + 4×4 = 19.', 'Each term increases by 4.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Series', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-matrix-det', 'Combined Mathematics', 'Matrices', ARRAY['matrices','matrix','determinant'], 2, 'numerical', 'What is the determinant of the matrix [[2, 1], [3, 4]]?', '["5", "11", "8", "−5"]'::jsonb, 0, 'Determinant = (2×4) − (1×3) = 8 − 3 = 5.', 'ad − bc for a 2×2 matrix.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Matrices', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-complex-modulus', 'Combined Mathematics', 'Complex numbers', ARRAY['complex','modulus'], 2, 'numerical', 'What is the modulus of the complex number 3 + 4i?', '["7", "5", "25", "1"]'::jsonb, 1, '|3 + 4i| = √(3² + 4²) = √25 = 5.', 'Modulus = √(real² + imaginary²).', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Complex numbers', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-force-unit', 'Physics', 'Unit 2: Mechanics — Force and motion', ARRAY['newton','force','unit','si'], 1, 'mcq', 'What is the SI unit of force?', '["Joule", "Newton", "Pascal", "Watt"]'::jsonb, 1, 'Force is measured in newtons (N). The joule measures energy/work.', 'Newtons measure pushes and pulls.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Force and motion', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-fma', 'Physics', 'Unit 2: Mechanics — Newton’s laws of motion', ARRAY['newton','force','acceleration','motion','f = ma'], 1, 'numerical', 'A 5 kg object accelerates at 2 m/s². What net force acts on it?', '["2.5 N", "7 N", "10 N", "25 N"]'::jsonb, 2, 'F = ma = 5 × 2 = 10 N.', 'Use F = ma.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Newton’s laws of motion', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-speed', 'Physics', 'Unit 2: Mechanics — Kinematics', ARRAY['speed','distance','time','motion','velocity'], 1, 'numerical', 'An object travels 100 m in 20 s. What is its average speed?', '["5 m/s", "10 m/s", "2 m/s", "50 m/s"]'::jsonb, 0, 'Speed = distance ÷ time = 100 ÷ 20 = 5 m/s.', 'Speed = distance ÷ time.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Kinematics', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-kinetic-energy', 'Physics', 'Unit 2: Mechanics — Work, energy and power', ARRAY['kinetic energy','energy','work','power'], 2, 'numerical', 'What is the kinetic energy of a 2 kg object moving at 10 m/s?', '["10 J", "20 J", "100 J", "200 J"]'::jsonb, 2, 'KE = ½mv² = ½ × 2 × 10² = 100 J.', 'Use KE = ½mv².', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Work, energy and power', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-momentum', 'Physics', 'Unit 2: Mechanics — Momentum', ARRAY['momentum','collision','impulse'], 1, 'numerical', 'What is the momentum of a 3 kg object moving at 4 m/s?', '["7 kg·m/s", "12 kg·m/s", "0.75 kg·m/s", "1.33 kg·m/s"]'::jsonb, 1, 'p = mv = 3 × 4 = 12 kg·m/s.', 'Momentum = mass × velocity.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Momentum', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-ohms-law', 'Physics', 'Unit 8: Current electricity', ARRAY['ohm','voltage','current','resistance','electricity'], 1, 'numerical', 'A 6 Ω resistor carries a current of 2 A. What is the voltage across it?', '["3 V", "8 V", "12 V", "0.33 V"]'::jsonb, 2, 'V = IR = 2 × 6 = 12 V.', 'Use Ohm’s law: V = IR.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 8: Current electricity', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-electric-power', 'Physics', 'Unit 8: Current electricity', ARRAY['power','electric','voltage','current'], 2, 'numerical', 'An appliance works at 12 V drawing 2 A. What is its power?', '["6 W", "14 W", "24 W", "48 W"]'::jsonb, 2, 'P = VI = 12 × 2 = 24 W.', 'Electrical power = voltage × current.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 8: Current electricity', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-density', 'Physics', 'Unit 1: Measurement', ARRAY['density','measurement','mass','volume'], 1, 'numerical', 'An object has mass 50 g and volume 10 cm³. What is its density?', '["5 g/cm³", "0.2 g/cm³", "500 g/cm³", "60 g/cm³"]'::jsonb, 0, 'Density = mass ÷ volume = 50 ÷ 10 = 5 g/cm³.', 'Density = mass ÷ volume.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 1: Measurement', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-acceleration', 'Physics', 'Unit 2: Mechanics — Kinematics', ARRAY['acceleration','velocity','motion'], 1, 'numerical', 'An object speeds up from 5 m/s to 20 m/s in 3 s. What is its acceleration?', '["5 m/s²", "15 m/s²", "25 m/s²", "6.7 m/s²"]'::jsonb, 0, 'a = (v − u)/t = (20 − 5)/3 = 5 m/s².', 'Acceleration = change in velocity ÷ time.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Kinematics', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-projectile-top', 'Physics', 'Unit 2: Mechanics — Projectile motion', ARRAY['projectile','motion'], 2, 'mcq', 'For a projectile launched upwards (ignoring air resistance), what is its vertical velocity at the highest point?', '["Maximum", "Zero", "Equal to launch speed", "Half of launch speed"]'::jsonb, 1, 'At maximum height the vertical component of velocity momentarily becomes zero before gravity pulls it down.', 'Think about the up-and-down turning point.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Projectile motion', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-wave-speed', 'Physics', 'Unit 3: Waves and oscillations', ARRAY['wave','frequency','wavelength'], 1, 'numerical', 'A wave has frequency 10 Hz and wavelength 2 m. What is its speed?', '["5 m/s", "12 m/s", "20 m/s", "0.2 m/s"]'::jsonb, 2, 'v = fλ = 10 × 2 = 20 m/s.', 'Wave speed = frequency × wavelength.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 3: Waves and oscillations', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-friction-direction', 'Physics', 'Unit 2: Mechanics — Friction', ARRAY['friction','force'], 1, 'mcq', 'Which direction does friction act on a sliding object?', '["In the direction of motion", "Opposite to relative motion", "Vertically upwards", "Towards the centre"]'::jsonb, 1, 'Friction opposes relative motion between surfaces.', 'Friction always fights the sliding.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Friction', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-momentum-conservation', 'Physics', 'Unit 2: Mechanics — Momentum', ARRAY['momentum','collision','conservation'], 2, 'mcq', 'In a collision with no external force, what stays constant (total)?', '["Kinetic energy", "Speed of each object", "Momentum", "Weight"]'::jsonb, 2, 'Total momentum is conserved: momentum lost by one object is gained by the other.', 'Think p before = p after.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Momentum', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-air-pressure-altitude', 'Physics', 'Unit 10: Mechanical properties of matter', ARRAY['pressure','atmospheric','fluid'], 2, 'mcq', 'What happens to atmospheric pressure as altitude increases?', '["It increases", "It stays the same", "It decreases", "It becomes zero immediately"]'::jsonb, 2, 'Higher altitude means less air above pressing down, so pressure decreases.', 'Less air above = less pressure.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 10: Mechanical properties of matter', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-data-information', 'ICT', 'Unit 1: Concept of ICT', ARRAY['data','information','ict basics'], 1, 'mcq', 'What is the best definition of “information” in ICT?', '["Raw facts alone", "Data processed into a useful, meaningful form", "Anything typed on a keyboard", "A computer program"]'::jsonb, 1, 'Information is data that has been processed and organised so it is meaningful for a purpose.', 'Information = processed data.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 1: Concept of ICT', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-binary-1010', 'ICT', 'Unit 3: Data representation', ARRAY['binary','number system','data representation'], 1, 'numerical', 'What is the decimal value of the binary number 1010₂?', '["5", "10", "12", "8"]'::jsonb, 1, '1010₂ = 8 + 0 + 2 + 0 = 10.', 'Use place values 8, 4, 2, 1.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 3: Data representation', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-logic-and', 'ICT', 'Unit 4: Fundamentals of digital circuits', ARRAY['logic gate','digital','and gate','boolean'], 1, 'mcq', 'What is the output of an AND gate when both inputs are 1?', '["0", "1", "It depends on voltage", "Half"]'::jsonb, 1, 'AND gives 1 only when ALL inputs are 1.', 'AND needs every input to be 1.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 4: Fundamentals of digital circuits', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-cpu-meaning', 'ICT', 'Unit 2: Introduction to computer', ARRAY['cpu','computer','processor','parts'], 1, 'mcq', 'What does “CPU” stand for?', '["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Printing Unit"]'::jsonb, 0, 'CPU = Central Processing Unit, the brain of the computer that processes instructions.', 'C-P-U: think “processing”.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 2: Introduction to computer', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-input-device', 'ICT', 'Unit 2: Introduction to computer', ARRAY['input device','keyboard','parts of a computer','hardware'], 1, 'mcq', 'Which of these is an input device?', '["Monitor", "Printer", "Keyboard", "Speaker"]'::jsonb, 2, 'A keyboard sends data INTO the computer, so it is an input device. The others output results.', 'Input goes into the computer.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 2: Introduction to computer', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-hardware-software', 'ICT', 'Unit 2: Introduction to computer', ARRAY['hardware','software','computer basics'], 1, 'mcq', 'Which one is software?', '["Mouse", "Operating system", "Keyboard", "Monitor"]'::jsonb, 1, 'An operating system is a program (software). The rest are physical hardware.', 'Software you cannot touch.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 2: Introduction to computer', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-operating-system', 'ICT', 'Unit 5: Computer operating system', ARRAY['operating system','os','system software'], 1, 'mcq', 'What is the main job of an operating system?', '["To edit photos", "To manage hardware resources and run applications", "To connect to the internet physically", "To print documents"]'::jsonb, 1, 'The OS controls hardware, files and programs so everything works together.', 'It is the computer’s manager.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 5: Computer operating system', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-range-check', 'ICT', 'Unit 1: Concept of ICT — Data processing', ARRAY['validation','data entry','range check'], 2, 'mcq', 'A mark-entry system rejects values below 0 or above 100. Which data validation method is this?', '["Presence check", "Range check", "Type check", "Length check"]'::jsonb, 1, 'Checking that values lie within allowed limits is a range check.', 'Allowed minimum/maximum = range.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 1: Concept of ICT — Data processing', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-primary-key', 'ICT', 'Unit 8: Database management', ARRAY['database','primary key','sql','record'], 2, 'mcq', 'In a database table, what does a primary key do?', '["Sorts the table alphabetically", "Uniquely identifies each record", "Deletes duplicate rows", "Encrypts the data"]'::jsonb, 1, 'A primary key gives every record a unique identity.', 'Every row needs one unique ID.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 8: Database management', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-sql-select', 'ICT', 'Unit 8: Database management', ARRAY['database','sql','query'], 1, 'mcq', 'Which SQL statement is used to retrieve data from a table?', '["INSERT INTO", "SELECT", "DELETE FROM", "UPDATE"]'::jsonb, 1, 'SELECT retrieves (reads) matching rows from a table.', 'SELECT = choose data.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 8: Database management', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-ip-address', 'ICT', 'Unit 6: Data communication and networking', ARRAY['network','ip address','internet'], 1, 'mcq', 'What does an IP address do on a network?', '["Speeds up the processor", "Uniquely identifies a device on the network", "Stores files permanently", "Prints documents"]'::jsonb, 1, 'An IP address is the network address that identifies each device.', 'It is the device’s network address.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 6: Data communication and networking', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-iot-sensor', 'ICT', 'Unit 11: Internet of Things', ARRAY['iot','internet of things','sensor'], 2, 'mcq', 'Which example belongs to the Internet of Things (IoT)?', '["A printed book", "A temperature sensor that sends readings to the cloud", "A paper notebook", "An unplugged calculator"]'::jsonb, 1, 'IoT connects physical devices/sensors to the internet so they can send and receive data.', 'Things talking over the internet.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 11: Internet of Things', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-loop-purpose', 'ICT', 'Unit 9: Programming', ARRAY['programming','loop','algorithm'], 1, 'mcq', 'What does a loop do in a program?', '["Stops the program forever", "Repeats instructions while a condition is true", "Deletes variables", "Prints the program name"]'::jsonb, 1, 'A loop repeats a block of instructions until its condition becomes false.', 'Loops repeat steps.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 9: Programming', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-html-link', 'ICT', 'Unit 10: Web development', ARRAY['html','web','hyperlink','tag'], 1, 'mcq', 'Which HTML tag creates a hyperlink?', '["<p>", "<a>", "<img>", "<h1>"]'::jsonb, 1, 'The <a> (anchor) tag creates links with href.', 'A stands for anchor/link.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 10: Web development', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-bit-byte', 'ICT', 'Unit 3: Data representation', ARRAY['bit','byte','storage','data representation'], 1, 'mcq', 'What is the smallest unit of computer data?', '["Byte", "Kilobyte", "Bit", "Word"]'::jsonb, 2, 'A bit (0 or 1) is the smallest unit; 8 bits make a byte.', 'Think binary digit.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 3: Data representation', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-factor-theorem', 'Combined Mathematics', 'Polynomials', ARRAY['polynomial','factor theorem','algebra'], 2, 'mcq', 'Which value is a root of f(x) = x³ − 2x² − x + 2?', '["x = 1", "x = 2", "x = −2", "x = 3"]'::jsonb, 1, 'By the factor theorem, test x = 2: 8 − 8 − 2 + 2 = 0, so (x − 2) is a factor and 2 is a root.', 'Try small integer values in f(x).', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Polynomials', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-inequality', 'Combined Mathematics', 'Basic properties of inequalities and solutions of inequalities', ARRAY['inequalities','inequality'], 2, 'mcq', 'Which set solves x² > 4?', '["−2 < x < 2", "x < −2 or x > 2", "x > 2 only", "x < −2 only"]'::jsonb, 1, 'x² > 4 means |x| > 2, so x < −2 or x > 2. Between −2 and 2, x² is less than 4.', 'Think about where x² is large.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Basic properties of inequalities and solutions of inequalities', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-limit', 'Combined Mathematics', 'Limits', ARRAY['limits','limit'], 2, 'numerical', 'What is lim (x→3) of (x² − 9)/(x − 3)?', '["3", "6", "9", "0"]'::jsonb, 1, 'Factorise: (x − 3)(x + 3)/(x − 3) = x + 3, which tends to 6 as x → 3.', 'Cancel the common factor first.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Limits', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-definite-integral', 'Combined Mathematics', 'Integration', ARRAY['integration','integral','definite','area'], 2, 'numerical', 'What is ∫₀¹ 3x² dx?', '["1", "3", "0", "2"]'::jsonb, 0, '∫3x² dx = x³, so from 0 to 1 the value is 1³ − 0³ = 1.', 'Integrate, then substitute the limits.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Integration', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-stationary', 'Combined Mathematics', 'Applications of derivatives', ARRAY['derivatives','stationary','differentiation','application'], 3, 'mcq', 'For y = x³ − 3x, the point x = 1 is a:', '["Local minimum", "Local maximum", "Point of inflection only", "Root"]'::jsonb, 1, 'dy/dx = 3x² − 3 = 0 at x = ±1. At x = 1 the derivative changes + to −, giving a local maximum.', 'Check the sign change of dy/dx.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Applications of derivatives', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-circle-radius', 'Combined Mathematics', 'Circle', ARRAY['circle','centre'], 1, 'numerical', 'What is the radius of (x − 2)² + (y + 3)² = 25?', '["25", "5", "13", "7"]'::jsonb, 1, 'Compare with (x − h)² + (y − k)² = r²: r² = 25, so r = 5 (centre (2, −3)).', 'r² is the number on the right.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Circle', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-shm-period', 'Combined Mathematics', 'Simple harmonic motion', ARRAY['simple harmonic motion','shm','motion','oscillation'], 3, 'mcq', 'A particle in simple harmonic motion has angular frequency ω = 2 rad/s. What is its period?', '["π seconds", "2π seconds", "1 second", "4 seconds"]'::jsonb, 0, 'Period T = 2π/ω = 2π/2 = π seconds.', 'T = 2π/ω.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Simple harmonic motion', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('cm-impulse', 'Combined Mathematics', 'Impulse and collision', ARRAY['impulse','collision','momentum','force'], 2, 'numerical', 'A constant force of 10 N acts for 3 s on a body. What is the impulse?', '["30 N·s", "13 N·s", "3.33 N·s", "10 N·s"]'::jsonb, 0, 'Impulse = force × time = 10 × 3 = 30 N·s (equal to the change in momentum).', 'Impulse = F × t.', 'NIE G.C.E. (A/L) Combined Mathematics syllabus (Effective from 2017) — Impulse and collision', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-specific-heat', 'Physics', 'Unit 4: Thermal physics', ARRAY['specific heat','thermal','heat','temperature'], 2, 'numerical', 'How much heat is needed to raise 2 kg of a substance (specific heat capacity 500 J/(kg·K)) by 10 K?', '["1000 J", "10000 J", "100 J", "2500 J"]'::jsonb, 1, 'Q = mcΔT = 2 × 500 × 10 = 10,000 J.', 'Use Q = mcΔT.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 4: Thermal physics', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-moment', 'Physics', 'Unit 2: Mechanics — Moments', ARRAY['moment','torque','equilibrium','force'], 1, 'numerical', 'A 10 N force acts perpendicular to a spanner 0.5 m from the pivot. What is its moment about the pivot?', '["20 N·m", "5 N·m", "0.05 N·m", "10.5 N·m"]'::jsonb, 1, 'Moment = force × perpendicular distance = 10 × 0.5 = 5 N·m.', 'Moment = F × perpendicular distance.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 2: Mechanics — Moments', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-coulomb-distance', 'Physics', 'Unit 6: Electrostatic field', ARRAY['electrostatic','coulomb','charge','electric field'], 2, 'mcq', 'Two charges are moved so their separation doubles. What happens to the electrostatic force between them (Coulomb’s law)?', '["It doubles", "It stays the same", "It becomes one quarter", "It becomes half"]'::jsonb, 2, 'Force varies inversely with distance squared, so doubling the distance gives (1/2)² = 1/4 of the force.', 'Force ∝ 1/r².', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 6: Electrostatic field', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-young-modulus', 'Physics', 'Unit 10: Mechanical properties of matter', ARRAY['young modulus','elasticity','stress','strain'], 2, 'mcq', 'Young’s modulus is defined as:', '["Stress × strain", "Stress ÷ strain", "Strain ÷ stress", "Force × extension"]'::jsonb, 1, 'Young’s modulus E = stress/strain, a measure of a material’s stiffness.', 'E = stress over strain.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 10: Mechanical properties of matter', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-diode-direction', 'Physics', 'Unit 9: Electronics', ARRAY['diode','semiconductor','electronics','current'], 1, 'mcq', 'Ideally, a p–n junction diode allows current to flow:', '["Equally in both directions", "In one direction only (forward bias)", "Only as alternating current", "Only when heated"]'::jsonb, 1, 'A diode conducts in forward bias and (ideally) blocks reverse current — it acts like a one-way valve.', 'Diodes are one-way valves for current.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 9: Electronics', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-photoelectric', 'Physics', 'Unit 11: Matter and radiation', ARRAY['photoelectric','photon','radiation','electron'], 3, 'mcq', 'In the photoelectric effect, electrons are emitted from a metal surface only when the incident light has:', '["Enough intensity, any colour", "Frequency above a threshold value", "Very long wavelength", "No photons"]'::jsonb, 1, 'Below the threshold frequency no electrons are emitted, however bright the light — photon energy hf must exceed the work function.', 'Colour (frequency) matters, not just brightness.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 11: Matter and radiation', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-vernier-least-count', 'Physics', 'Unit 1: Measurement', ARRAY['measurement','vernier','least count','error'], 2, 'mcq', 'A vernier caliper has 50 divisions coinciding with 49 mm on the main scale. What is its least count?', '["0.02 mm", "0.1 mm", "0.5 mm", "1 mm"]'::jsonb, 0, 'Least count = 1 main-scale division − 1 vernier division = 1 mm − (49/50) mm = 0.02 mm.', '1 MSD − 1 VSD.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 1: Measurement', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ph-buoyancy', 'Physics', 'Unit 10: Mechanical properties of matter — Fluids', ARRAY['buoyancy','fluid','pressure','floating','archimedes'], 2, 'mcq', 'A floating object displaces fluid. By Archimedes’ principle, the buoyant force equals:', '["The object’s volume", "The weight of fluid displaced", "The fluid’s density only", "Half the object’s weight"]'::jsonb, 1, 'Buoyancy equals the weight of fluid displaced by the submerged part.', 'Upthrust = weight of what is pushed aside.', 'NIE G.C.E. (A/L) Physics syllabus (Implemented from 2017) — Unit 10: Mechanical properties of matter — Fluids', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-flowchart-decision', 'ICT', 'Unit 9: Programming — Algorithms and flowcharts', ARRAY['flowchart','algorithm','programming'], 1, 'mcq', 'In a flowchart, which symbol represents a decision (condition)?', '["Rectangle", "Diamond (rhombus)", "Oval", "Parallelogram"]'::jsonb, 1, 'Decision is drawn as a diamond with two branches (yes/no).', 'Diamonds ask questions.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 9: Programming — Algorithms and flowcharts', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-sdlc-first', 'ICT', 'Unit 7: System analysis and design', ARRAY['sdlc','system analysis','design','software development'], 2, 'mcq', 'Which activity normally comes FIRST in the System Development Life Cycle (SDLC)?', '["Coding the program", "System analysis / requirements gathering", "Testing", "Maintenance"]'::jsonb, 1, 'Understand the problem and gather requirements (feasibility + analysis) before designing or coding.', 'Understand before you build.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 7: System analysis and design', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-entity-er', 'ICT', 'Unit 7: System analysis and design — Data modelling', ARRAY['entity','er diagram','database','modelling'], 2, 'mcq', 'In an Entity-Relationship diagram, an “entity” such as STUDENT is best described as:', '["A single attribute value", "A real-world object type about which data is stored", "A SQL query", "A network cable"]'::jsonb, 1, 'Entities are object types (Student, Book) whose instances (rows) are stored in tables.', 'Entities are “things” we store data about.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 7: System analysis and design — Data modelling', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-normalization-1nf', 'ICT', 'Unit 8: Database management', ARRAY['normalization','database','1nf','relation'], 2, 'mcq', 'First Normal Form (1NF) mainly requires that a table:', '["Has a primary key sorted alphabetically", "Contains no repeating groups; each cell holds one atomic value", "Stores only numbers", "Has no relationships"]'::jsonb, 1, '1NF: every attribute value is atomic and rows/columns are properly structured — no repeating groups.', 'One value per cell.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 8: Database management', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-css-role', 'ICT', 'Unit 10: Web development', ARRAY['css','web','html','style'], 1, 'mcq', 'What is the main job of CSS on a web page?', '["Storing database records", "Describing presentation/styling (layout, colours, fonts)", "Encrypting passwords", "Compiling programs"]'::jsonb, 1, 'HTML structures content; CSS presents it — layout, colours, fonts and spacing.', 'CSS makes it look right.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 10: Web development', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-star-topology', 'ICT', 'Unit 6: Data communication and networking', ARRAY['network','topology','star','lan'], 2, 'mcq', 'In a star topology network, all devices communicate through:', '["A single cable loop", "A central switch/hub", "Satellite only", "Each other in a ring"]'::jsonb, 1, 'Every node connects to a central switch (or hub); frames pass through the centre.', 'Star = centre device.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 6: Data communication and networking', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-plagiarism', 'ICT', 'Unit 1: Concept of ICT — Ethics and legality', ARRAY['plagiarism','ethics','copyright','legal'], 1, 'mcq', 'Submitting someone else’s work as your own without credit is called:', '["Encryption", "Plagiarism", "Debugging", "Bandwidth"]'::jsonb, 1, 'Plagiarism is presenting another’s work/ideas as your own — an ethical (and often legal) violation.', 'Credit others’ work.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 1: Concept of ICT — Ethics and legality', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
insert into public.daily_questions (id, subject, topic, keywords, difficulty, qtype, text, options, correct_idx, explanation, hint, source, validation) values ('ict-twos-complement', 'ICT', 'Unit 3: Data representation', ARRAY['two complement','binary','data representation','negative'], 3, 'numerical', 'What is −5 represented as an 8-bit two’s complement binary number?', '["11111011₂ (251)", "10000101₂ (133)", "11110101₂ (245)", "00000101₂ (5)"]'::jsonb, 0, 'Two’s complement: 256 − 5 = 251, which is 11111011₂.', '256 minus 5, then convert to binary.', 'NIE G.C.E. (A/L) ICT syllabus (Effective from 2017) — Unit 3: Data representation', 'validated') on conflict (id) do update set subject=excluded.subject, topic=excluded.topic, keywords=excluded.keywords, difficulty=excluded.difficulty, qtype=excluded.qtype, text=excluded.text, options=excluded.options, correct_idx=excluded.correct_idx, explanation=excluded.explanation, hint=excluded.hint, source=excluded.source, validation=excluded.validation;
-- SEED:END

create or replace function public.sb_require_user()
returns uuid language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'authentication required'; end if;
  if exists (select 1 from public.profiles where id = v_user and status = 'suspended') then
    raise exception 'account suspended';
  end if;
  return v_user;
end $$;

create or replace function public.sb_my_xp()
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := public.sb_require_user(); v_total bigint := 0;
begin
  insert into public.xp_balances (user_id, total) values (v_user, 0) on conflict (user_id) do nothing;
  select total into v_total from public.xp_balances where user_id = v_user;
  return jsonb_build_object('total', coalesce(v_total, 0), 'transactions', coalesce((
    select jsonb_agg(jsonb_build_object('id', l.tx_id, 'amount', l.amount, 'type', l.kind, 'ref', l.ref, 'createdAt', l.created_at) order by l.created_at desc)
    from (select * from public.xp_ledger where user_id = v_user order by created_at desc limit 200) l
  ), '[]'::jsonb));
end $$;

create or replace function public.sb_get_daily_challenge(p_date date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public.sb_require_user();
  v_state jsonb;
  v_subj text;
  v_topics int;
  v_pick record;
begin
  if p_date is null or abs(p_date - current_date) > 2 then raise exception 'invalid challenge date'; end if;
  select state into v_state from public.study_state where user_id = v_user;
  insert into public.daily_challenges (user_id, challenge_date) values (v_user, p_date) on conflict do nothing;

  foreach v_subj in array array['Combined Mathematics', 'Physics', 'ICT'] loop
    if exists (select 1 from public.daily_slots where user_id = v_user and challenge_date = p_date and subject = v_subj) then
      continue;
    end if;
    with topics as (
      select (s ->> 'id') as subject_id, (u ->> 'id') as unit_id, (t ->> 'id') as topic_id,
             coalesce(t ->> 'title', '') as topic_title, coalesce(u ->> 'title', '') as unit_title
      from jsonb_array_elements(case when jsonb_typeof(v_state -> 'subjects') = 'array' then v_state -> 'subjects' else '[]'::jsonb end) s,
           jsonb_array_elements(case when jsonb_typeof(v_state -> 'syllabus') = 'array' then v_state -> 'syllabus' else '[]'::jsonb end) u,
           jsonb_array_elements(case when jsonb_typeof(u -> 'topics') = 'array' then u -> 'topics' else '[]'::jsonb end) t
      where (u ->> 'subjectId') = (s ->> 'id')
        and case v_subj
              when 'Combined Mathematics' then lower(s ->> 'name') like '%mathematics%'
              when 'Physics' then lower(s ->> 'name') like '%physics%'
              when 'ICT' then lower(s ->> 'name') like '%ict%' or lower(s ->> 'name') like '%information and communication%'
              else false end
        and (t ->> 'status' = 'completed' or coalesce((t ->> 'done')::boolean, false))
    )
    select count(*) into v_topics from topics;

    if v_topics = 0 then
      insert into public.daily_slots (user_id, challenge_date, subject, question_id, topic_key, topic_title, status)
      values (v_user, p_date, v_subj, null, null, null, 'locked')
      on conflict (user_id, challenge_date, subject) do nothing;
      continue;
    end if;

    with topics as (
      select (s ->> 'id') as subject_id, (u ->> 'id') as unit_id, (t ->> 'id') as topic_id,
             coalesce(t ->> 'title', '') as topic_title, coalesce(u ->> 'title', '') as unit_title
      from jsonb_array_elements(case when jsonb_typeof(v_state -> 'subjects') = 'array' then v_state -> 'subjects' else '[]'::jsonb end) s,
           jsonb_array_elements(case when jsonb_typeof(v_state -> 'syllabus') = 'array' then v_state -> 'syllabus' else '[]'::jsonb end) u,
           jsonb_array_elements(case when jsonb_typeof(u -> 'topics') = 'array' then u -> 'topics' else '[]'::jsonb end) t
      where (u ->> 'subjectId') = (s ->> 'id')
        and case v_subj
              when 'Combined Mathematics' then lower(s ->> 'name') like '%mathematics%'
              when 'Physics' then lower(s ->> 'name') like '%physics%'
              when 'ICT' then lower(s ->> 'name') like '%ict%' or lower(s ->> 'name') like '%information and communication%'
              else false end
        and (t ->> 'status' = 'completed' or coalesce((t ->> 'done')::boolean, false))
    )
    select q.id as qid, tp.subject_id, tp.unit_id, tp.topic_id, tp.topic_title
      into v_pick
    from public.daily_questions q
    join topics tp on (
      exists (select 1 from unnest(q.keywords) as kw(k) where lower(tp.topic_title || ' ' || tp.unit_title) like '%' || lower(kw.k) || '%')
      or lower(tp.topic_title || ' ' || tp.unit_title) like '%' || lower(q.topic) || '%'
      or lower(q.topic) like '%' || lower(tp.topic_title) || '%'
    )
    where q.subject = v_subj and q.validation = 'validated'
      and q.id not in (select question_id from public.daily_slots where user_id = v_user and challenge_date = p_date - 1 and question_id is not null)
    order by md5(p_date::text || ':' || q.id)
    limit 1;

    if not found then
      insert into public.daily_slots (user_id, challenge_date, subject, question_id, topic_key, topic_title, status)
      values (v_user, p_date, v_subj, null, null, null, 'no-questions')
      on conflict (user_id, challenge_date, subject) do nothing;
    else
      insert into public.daily_slots (user_id, challenge_date, subject, question_id, topic_key, topic_title, status)
      values (v_user, p_date, v_subj, v_pick.qid,
              v_pick.subject_id || '|' || v_pick.unit_id || '|' || v_pick.topic_id,
              v_pick.topic_title, 'ready')
      on conflict (user_id, challenge_date, subject) do nothing;
    end if;
  end loop;

  return (
    select jsonb_build_object(
      'date', ch.challenge_date,
      'bonusAwarded', ch.bonus_awarded,
      'slots', coalesce((
        select jsonb_agg(jsonb_build_object(
          'subject', sl.subject,
          'status', sl.status,
          'questionId', sl.question_id,
          'topicKey', sl.topic_key,
          'topicTitle', sl.topic_title,
          'question', case when q.id is null then null else jsonb_build_object(
            'id', q.id, 'subject', q.subject, 'topic', q.topic, 'difficulty', q.difficulty,
            'type', q.qtype, 'text', q.text, 'options', q.options, 'hint', q.hint) end,
          'answer', case when sl.answered_at is null then null else jsonb_build_object(
            'choice', sl.choice, 'correct', sl.correct, 'hintUsed', sl.hint_used, 'xp', sl.xp) end,
          'explanation', case when sl.answered_at is null then null else q.explanation end,
          'correctIndex', case when sl.answered_at is null then null else q.correct_idx end
        ) order by case sl.subject when 'Combined Mathematics' then 1 when 'Physics' then 2 else 3 end)
        from public.daily_slots sl
        left join public.daily_questions q on q.id = sl.question_id
        where sl.user_id = v_user and sl.challenge_date = p_date
      ), '[]'::jsonb)
    )
    from public.daily_challenges ch
    where ch.user_id = v_user and ch.challenge_date = p_date
  );
end $$;

create or replace function public.sb_submit_daily_answer(p_date date, p_subject text, p_choice int, p_hint boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public.sb_require_user();
  v_ch record;
  v_slot record;
  v_q record;
  v_total bigint := 0;
  v_correct boolean;
  v_xp int := 0;
  v_bonus int := 0;
  v_ins int;
  v_ready int;
  v_done int;
begin
  if p_subject not in ('Combined Mathematics', 'Physics', 'ICT') then raise exception 'unknown subject'; end if;
  perform public.sb_get_daily_challenge(p_date);
  select * into v_ch from public.daily_challenges where user_id = v_user and challenge_date = p_date for update;
  if not found then raise exception 'challenge not found'; end if;
  select * into v_slot from public.daily_slots where user_id = v_user and challenge_date = p_date and subject = p_subject for update;
  if not found or v_slot.question_id is null then raise exception 'question not available for subject'; end if;
  select * into v_q from public.daily_questions where id = v_slot.question_id;
  if not found then raise exception 'question missing'; end if;

  insert into public.xp_balances (user_id, total) values (v_user, 0) on conflict (user_id) do nothing;
  select total into v_total from public.xp_balances where user_id = v_user for update;

  if v_slot.answered_at is not null then
    return jsonb_build_object('already', true, 'correct', v_slot.correct, 'xp', v_slot.xp, 'bonus', 0,
      'correctIndex', v_q.correct_idx, 'explanation', v_q.explanation, 'total', v_total);
  end if;
  if p_choice is null or p_choice < 0 or p_choice >= jsonb_array_length(v_q.options) then
    raise exception 'invalid choice';
  end if;

  v_correct := (p_choice = v_q.correct_idx);
  v_xp := case when not v_correct then 0 when coalesce(p_hint, false) then 7 else 10 end;
  update public.daily_slots
     set choice = p_choice, correct = v_correct, hint_used = coalesce(p_hint, false), xp = v_xp, answered_at = now()
   where user_id = v_user and challenge_date = p_date and subject = p_subject;

  if v_xp > 0 then
    insert into public.xp_ledger (user_id, tx_id, amount, kind, ref)
    values (v_user, 'daily:' || p_date::text || ':' || p_subject, v_xp, 'daily-answer', v_q.id)
    on conflict (user_id, tx_id) do nothing;
    get diagnostics v_ins = row_count;
    if v_ins > 0 then
      update public.xp_balances set total = total + v_xp, updated_at = now() where user_id = v_user;
      v_total := v_total + v_xp;
    end if;
  end if;

  select count(*) filter (where question_id is not null), count(*) filter (where question_id is not null and answered_at is not null)
    into v_ready, v_done
    from public.daily_slots where user_id = v_user and challenge_date = p_date;
  if v_ready > 0 and v_done = v_ready and not v_ch.bonus_awarded then
    insert into public.xp_ledger (user_id, tx_id, amount, kind, ref)
    values (v_user, 'daily:' || p_date::text || ':complete', 15, 'daily-complete', p_date::text)
    on conflict (user_id, tx_id) do nothing;
    get diagnostics v_ins = row_count;
    if v_ins > 0 then
      update public.xp_balances set total = total + 15, updated_at = now() where user_id = v_user;
      v_total := v_total + 15;
      update public.daily_challenges set bonus_awarded = true where user_id = v_user and challenge_date = p_date;
    end if;
    v_bonus := 15;
  end if;

  return jsonb_build_object('correct', v_correct, 'xp', v_xp, 'bonus', v_bonus,
    'correctIndex', v_q.correct_idx, 'explanation', v_q.explanation, 'total', v_total);
end $$;

create or replace function public.sb_claim_weekly_bonus(p_date date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public.sb_require_user();
  v_week_start date;
  v_count int;
  v_total bigint := 0;
  v_ins int;
begin
  if p_date is null or abs(p_date - current_date) > 2 then raise exception 'invalid date'; end if;
  v_week_start := date_trunc('week', p_date)::date;
  select count(*) into v_count from public.daily_challenges
   where user_id = v_user and bonus_awarded and challenge_date >= v_week_start and challenge_date < v_week_start + 7;
  insert into public.xp_balances (user_id, total) values (v_user, 0) on conflict (user_id) do nothing;
  select total into v_total from public.xp_balances where user_id = v_user for update;
  if v_count < 5 then
    return jsonb_build_object('awarded', false, 'reason', 'need-5-completed-days', 'count', v_count, 'weekStart', v_week_start, 'total', v_total);
  end if;
  insert into public.xp_ledger (user_id, tx_id, amount, kind, ref)
  values (v_user, 'weekly:' || v_week_start::text, 25, 'weekly-complete', v_week_start::text)
  on conflict (user_id, tx_id) do nothing;
  get diagnostics v_ins = row_count;
  if v_ins > 0 then
    update public.xp_balances set total = total + 25, updated_at = now() where user_id = v_user;
    v_total := v_total + 25;
  end if;
  return jsonb_build_object('awarded', v_ins > 0, 'count', v_count, 'weekStart', v_week_start, 'total', v_total);
end $$;

create or replace function public.sb_claim_milestone_bonus(p_milestone text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public.sb_require_user();
  v_threshold int;
  v_count int;
  v_total bigint := 0;
  v_ins int;
  v_state jsonb;
begin
  v_threshold := case p_milestone when 'topics-10' then 10 when 'topics-25' then 25 when 'topics-50' then 50 else null end;
  if v_threshold is null then raise exception 'unknown milestone'; end if;
  select state into v_state from public.study_state where user_id = v_user;
  select count(*) into v_count
  from jsonb_array_elements(case when jsonb_typeof(v_state -> 'syllabus') = 'array' then v_state -> 'syllabus' else '[]'::jsonb end) u,
       jsonb_array_elements(case when jsonb_typeof(u -> 'topics') = 'array' then u -> 'topics' else '[]'::jsonb end) t
  where t ->> 'status' = 'completed' or coalesce((t ->> 'done')::boolean, false);
  insert into public.xp_balances (user_id, total) values (v_user, 0) on conflict (user_id) do nothing;
  select total into v_total from public.xp_balances where user_id = v_user for update;
  if v_count < v_threshold then
    return jsonb_build_object('awarded', false, 'reason', 'not-enough-topics', 'count', v_count, 'threshold', v_threshold, 'total', v_total);
  end if;
  insert into public.xp_ledger (user_id, tx_id, amount, kind, ref)
  values (v_user, 'milestone:' || p_milestone, 30, 'syllabus-milestone', p_milestone)
  on conflict (user_id, tx_id) do nothing;
  get diagnostics v_ins = row_count;
  if v_ins > 0 then
    update public.xp_balances set total = total + 30, updated_at = now() where user_id = v_user;
    v_total := v_total + 30;
  end if;
  return jsonb_build_object('awarded', v_ins > 0, 'count', v_count, 'threshold', v_threshold, 'total', v_total);
end $$;

revoke execute on function public.sb_require_user() from public;
revoke execute on function public.sb_my_xp() from public;
revoke execute on function public.sb_get_daily_challenge(date) from public;
revoke execute on function public.sb_submit_daily_answer(date, text, int, boolean) from public;
revoke execute on function public.sb_claim_weekly_bonus(date) from public;
revoke execute on function public.sb_claim_milestone_bonus(text) from public;
grant execute on function public.sb_my_xp() to authenticated;
grant execute on function public.sb_get_daily_challenge(date) to authenticated;
grant execute on function public.sb_submit_daily_answer(date, text, int, boolean) to authenticated;
grant execute on function public.sb_claim_weekly_bonus(date) to authenticated;
grant execute on function public.sb_claim_milestone_bonus(text) to authenticated;
