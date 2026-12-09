/* StudyBuddy motivational quote library — EXPANDABLE DATA SOURCE.
   To add quotes later, append an object below; no other code changes needed.
   Schema: { id (unique), text, author, category, source }
   attribution rules: author is set ONLY where the quotation is well
   documented; original StudyBuddy lines are credited to 'StudyBuddy';
   everything else stays authorless rather than risk a false attribution.
   Categories: Discipline · Consistency · Focus · Education · Success ·
   Productivity · Personal Growth · Determination. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SB_QUOTES = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return [
    /* ---- Discipline ---- */
    { id: 'discipline', text: 'Discipline is choosing what you want most over what you want now.', author: '', category: 'Discipline', source: '' },
    { id: 'motivation-habit', text: 'Motivation is what gets you started. Habit is what keeps you going.', author: 'Jim Ryun', category: 'Discipline', source: '' },
    { id: 'discipline-small-task', text: 'Discipline is doing the small task today so tomorrow becomes easier.', author: 'StudyBuddy', category: 'Discipline', source: 'Original' },
    { id: 'discipline-ordinary-minutes', text: 'A disciplined day is built from ordinary minutes used well.', author: 'StudyBuddy', category: 'Discipline', source: 'Original' },
    { id: 'discipline-promise', text: 'Discipline is keeping a promise to yourself when nobody is watching.', author: 'StudyBuddy', category: 'Discipline', source: 'Original' },
    { id: 'discipline-next-right', text: 'Do the next right study task, then repeat.', author: 'StudyBuddy', category: 'Discipline', source: 'Original' },
    { id: 'discipline-conquer-self', text: 'The first and best victory is to conquer self.', author: '', category: 'Discipline', source: '' },
    { id: 'discipline-show-up', text: 'Show up on the days you feel like it least; those days count the most.', author: 'StudyBuddy', category: 'Discipline', source: 'Original' },

    /* ---- Consistency ---- */
    { id: 'small-things', text: 'Great things are done by a series of small things brought together.', author: 'Vincent van Gogh', category: 'Consistency', source: 'Letters to Theo' },
    { id: 'small-progress', text: 'Small progress is still progress.', author: '', category: 'Consistency', source: '' },
    { id: 'consistency-repeated-effort', text: 'You do not need a perfect day. You need a repeated honest effort.', author: 'StudyBuddy', category: 'Consistency', source: 'Original' },
    { id: 'consistency-quiet-minutes', text: 'Consistency turns ten quiet minutes into visible progress.', author: 'StudyBuddy', category: 'Consistency', source: 'Original' },
    { id: 'consistency-rhythm', text: 'A weekly rhythm beats a yearly burst of motivation.', author: 'StudyBuddy', category: 'Consistency', source: 'Original' },
    { id: 'consistency-sum-small', text: 'Success is the sum of small efforts, repeated day in and day out.', author: '', category: 'Consistency', source: '' },
    { id: 'consistency-oneself', text: 'It is not what we do once in a while that shapes our lives, but what we do consistently.', author: '', category: 'Consistency', source: '' },
    { id: 'consistency-imperfect', text: 'Show up imperfectly rather than disappearing perfectly.', author: 'StudyBuddy', category: 'Consistency', source: 'Original' },

    /* ---- Focus ---- */
    { id: 'process', text: 'Focus on the process, not just the result.', author: '', category: 'Focus', source: '' },
    { id: 'imagination', text: 'We suffer more often in imagination than in reality.', author: 'Seneca', category: 'Focus', source: 'Letters to Lucilius' },
    { id: 'focus-one-page', text: 'Give one page your full attention before asking for the next page.', author: 'StudyBuddy', category: 'Focus', source: 'Original' },
    { id: 'focus-say-no', text: 'Focus is saying no to distractions long enough to finish one thing.', author: 'StudyBuddy', category: 'Focus', source: 'Original' },
    { id: 'focus-one-distraction', text: 'Turn off one distraction, open one book, begin.', author: 'StudyBuddy', category: 'Focus', source: 'Original' },
    { id: 'focus-attention-respect', text: 'Deep attention is a form of respect for your future.', author: 'StudyBuddy', category: 'Focus', source: 'Original' },
    { id: 'focus-work-handed', text: 'Concentrate all your thoughts upon the work in hand.', author: '', category: 'Focus', source: '' },
    { id: 'focus-present-task', text: 'Ambition is useful, but attention belongs to the task in front of you.', author: 'StudyBuddy', category: 'Focus', source: 'Original' },

    /* ---- Education ---- */
    { id: 'shoulders', text: 'If I have seen further it is by standing on the shoulders of Giants.', author: 'Isaac Newton', category: 'Education', source: 'Letter to Robert Hooke, 1675' },
    { id: 'cant-take-away', text: 'The beautiful thing about learning is that nobody can take it away from you.', author: 'B.B. King', category: 'Education', source: '' },
    { id: 'education-weapon', text: 'Education is the most powerful weapon which you can use to change the world.', author: 'Nelson Mandela', category: 'Education', source: 'Speech, 2003' },
    { id: 'never-exhausts', text: 'Learning never exhausts the mind.', author: '', category: 'Education', source: '' },
    { id: 'fear-understand', text: 'Nothing in life is to be feared; it is only to be understood.', author: 'Marie Curie', category: 'Education', source: '' },
    { id: 'kindling-flame', text: 'Education is the kindling of a flame, not the filling of a vessel.', author: '', category: 'Education', source: '' },
    { id: 'education-revisit', text: 'Every topic you revisit becomes a topic you own.', author: 'StudyBuddy', category: 'Education', source: 'Original' },
    { id: 'education-clearer', text: 'Learn a little more clearly than yesterday, and the future changes.', author: 'StudyBuddy', category: 'Education', source: 'Original' },

    /* ---- Success ---- */
    { id: 'success-preparation', text: 'Success grows where preparation, courage and patience meet.', author: 'StudyBuddy', category: 'Success', source: 'Original' },
    { id: 'success-no-shortcuts', text: 'There are no shortcuts, but there are steady roads.', author: 'StudyBuddy', category: 'Success', source: 'Original' },
    { id: 'success-skills', text: 'Measure success by the skills you built, not days spent waiting to feel ready.', author: 'StudyBuddy', category: 'Success', source: 'Original' },
    { id: 'success-habits', text: 'Your results are your habits, repeated long enough to be visible.', author: 'StudyBuddy', category: 'Success', source: 'Original' },
    { id: 'talent-teamwork', text: 'Talent wins games, but teamwork and intelligence win championships.', author: 'Michael Jordan', category: 'Success', source: '' },
    { id: 'success-busy-looking', text: 'Success usually comes to those who are too busy to be looking for it.', author: '', category: 'Success', source: '' },
    { id: 'success-continue', text: 'Success is often just the refusal to stop one attempt too early.', author: 'StudyBuddy', category: 'Success', source: 'Original' },
    { id: 'success-small-choices', text: 'Great outcomes are usually ordinary choices repeated with care.', author: 'StudyBuddy', category: 'Success', source: 'Original' },

    /* ---- Productivity ---- */
    { id: 'getting-ahead', text: 'The secret of getting ahead is getting started.', author: '', category: 'Productivity', source: '' },
    { id: 'productivity-clear-plan', text: 'A short, clear plan beats a long, vague intention.', author: 'StudyBuddy', category: 'Productivity', source: 'Original' },
    { id: 'productivity-small-first', text: 'Finish small tasks first; momentum makes big ones lighter.', author: 'StudyBuddy', category: 'Productivity', source: 'Original' },
    { id: 'productivity-two-minutes', text: 'Give any task two honest minutes — starting is the hard part.', author: 'StudyBuddy', category: 'Productivity', source: 'Original' },
    { id: 'amateurs-wait', text: 'Amateurs sit and wait for inspiration; the rest just get up and go to work.', author: 'Stephen King', category: 'Productivity', source: 'On Writing' },
    { id: 'productivity-next-step', text: 'A tidy desk is not the goal; a clear next step is.', author: 'StudyBuddy', category: 'Productivity', source: 'Original' },
    { id: 'productivity-finish-loose', text: 'Loose ends finished today steal energy from tomorrow.', author: 'StudyBuddy', category: 'Productivity', source: 'Original' },
    { id: 'productivity-one-list', text: 'One short list, done honestly, beats five lists rewritten beautifully.', author: 'StudyBuddy', category: 'Productivity', source: 'Original' },

    /* ---- Personal Growth ---- */
    { id: 'future-today', text: 'Your future is created by what you do today.', author: '', category: 'Personal Growth', source: '' },
    { id: 'growth-yesterday', text: 'Compare yourself with yesterday, not with everyone else.', author: 'StudyBuddy', category: 'Personal Growth', source: 'Original' },
    { id: 'growth-patient-pace', text: 'Be patient with your pace and honest about your effort.', author: 'StudyBuddy', category: 'Personal Growth', source: 'Original' },
    { id: 'growth-mistakes-lessons', text: 'Mistakes are lessons whose tuition you have already paid — collect them.', author: 'StudyBuddy', category: 'Personal Growth', source: 'Original' },
    { id: 'alone-little', text: 'Alone we can do so little; together we can do so much.', author: 'Helen Keller', category: 'Personal Growth', source: '' },
    { id: 'growth-destined-become', text: 'The person you become is the person you repeatedly choose to be.', author: 'StudyBuddy', category: 'Personal Growth', source: 'Original' },
    { id: 'growth-small-choices', text: 'Your future self is built by the smallest choices of today.', author: 'StudyBuddy', category: 'Personal Growth', source: 'Original' },
    { id: 'growth-imperfect-step', text: 'An imperfect step forward is still a step forward.', author: 'StudyBuddy', category: 'Personal Growth', source: 'Original' },

    /* ---- Determination ---- */
    { id: 'dream-big', text: 'Dream big. Start small. Act now.', author: '', category: 'Determination', source: '' },
    { id: 'accept-failure', text: "I can accept failure — everyone fails at something. But I can't accept not trying.", author: 'Michael Jordan', category: 'Determination', source: '' },
    { id: 'ali-training', text: "I hated every minute of training, but I said, 'Don't quit. Suffer now and live the rest of your life as a champion.'", author: 'Muhammad Ali', category: 'Determination', source: '' },
    { id: 'slowly-go', text: 'It does not matter how slowly you go as long as you do not stop.', author: '', category: 'Determination', source: '' },
    { id: 'fall-seven', text: 'Fall seven times and stand up eight.', author: '', category: 'Determination', source: 'Japanese proverb' },
    { id: 'determination-difficult', text: 'Difficult topics are not walls; they are doors that open slowly.', author: 'StudyBuddy', category: 'Determination', source: 'Original' },
    { id: 'determination-finish', text: 'Finish what motivation started, especially on ordinary days.', author: 'StudyBuddy', category: 'Determination', source: 'Original' },
    { id: 'determination-keep-going', text: 'Keep going. Your future self is already grateful.', author: 'StudyBuddy', category: 'Determination', source: 'Original' }
  ];
});
