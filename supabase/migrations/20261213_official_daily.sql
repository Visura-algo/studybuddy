-- StudyBuddy additive migration: official-syllabus completions also count for
-- server-side daily challenge generation (sb_get_daily_challenge v2).
-- Reads officialProgress topic entries (unit/topic keys, status completed)
-- from the stored synced state — never from client-submitted claims.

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
    union all
    select 'official' as subject_id, split_part(e.key, '/', 1) as unit_id, split_part(e.key, '/', 2) as topic_id,
           coalesce(e.val ->> 'topicTitle', e.key) as topic_title, coalesce(e.val ->> 'unitTitle', '') as unit_title
    from jsonb_each(case when jsonb_typeof(v_state -> 'officialProgress' -> (case v_subj when 'Combined Mathematics' then 'combined-mathematics' when 'Physics' then 'physics' else 'ict-al' end)) = 'object' then v_state -> 'officialProgress' -> (case v_subj when 'Combined Mathematics' then 'combined-mathematics' when 'Physics' then 'physics' else 'ict-al' end) else '{}'::jsonb end) e(k, val)
    where e.val ->> 'status' = 'completed' and array_length(string_to_array(e.key, '/'), 1) = 2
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
    union all
    select 'official' as subject_id, split_part(e.key, '/', 1) as unit_id, split_part(e.key, '/', 2) as topic_id,
           coalesce(e.val ->> 'topicTitle', e.key) as topic_title, coalesce(e.val ->> 'unitTitle', '') as unit_title
    from jsonb_each(case when jsonb_typeof(v_state -> 'officialProgress' -> (case v_subj when 'Combined Mathematics' then 'combined-mathematics' when 'Physics' then 'physics' else 'ict-al' end)) = 'object' then v_state -> 'officialProgress' -> (case v_subj when 'Combined Mathematics' then 'combined-mathematics' when 'Physics' then 'physics' else 'ict-al' end) else '{}'::jsonb end) e(k, val)
    where e.val ->> 'status' = 'completed' and array_length(string_to_array(e.key, '/'), 1) = 2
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
revoke execute on function public.sb_get_daily_challenge(date) from public;
grant execute on function public.sb_get_daily_challenge(date) to authenticated;
