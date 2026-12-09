# StudyBuddy — Competitor Research (principles, not copies)

_Note (2026-12-10): web search was unavailable during this audit session, so this file records
established product-category principles from internal synthesis. No statistics, prices, or claims
about specific competitors are asserted. Re-verify with live sources before any marketing use._

## Reference products & what we learn (principles)
- **MyStudyLife (academic organisation):** timetable/classes first, tasks with due dates/reminders,
  day/week views. → StudyBuddy: Calendar and My Tasks are separate first-class nav items;
  exam dates feed the planner; carryover must preserve original dates (spec Part 09.1).
- **Quizlet (active recall):** flashcards → Learn mode mixing questions, spaced repetition,
  practice tests from your own sets. → StudyBuddy: Revision Centre (SM-2) + Exam Centre quizzes
  generated from the student's own flashcards; wrong answers flow to the Mistake Bank.
- **Khan Academy (structured progression):** skill-ordered paths, mastery signals, unit progress.
  → StudyBuddy: Syllabus Tracker with units/topics and per-subject progress; mastery/revision
  status is a planned extension (needs verified curriculum data — never fabricated).
- **Notion (flexible organisation):** pages/blocks, search, templates. → StudyBuddy: Study Lab notes
  with tags/search/pin; Resource Library will add files/folders on Supabase Storage later.

## Design implications adopted
1. Organisation is the daily loop (dashboard = today's plan, not vanity stats).
2. Active recall beats re-reading (flashcards/quiz defaults, spaced scheduling).
3. Progress must be honest (real session/task data only; no decorative counters — spec Part 07).
4. Flexibility with structure (custom subjects + guided defaults for O/L/A/L).

## Decisions logged
- No competitor branding, layouts, or content copied; categories only.
- No testimonials/counts/ratings on the public homepage until real (spec Part 07).
- Differentiation: trilingual (EN/SI/TA) for Sri Lankan O/L-A/L students + built-in offline tutor
  + server-protected cloud AI in one free account.
