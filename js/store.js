/* ArrowStudy core logic — pure, testable, dependency-free.
   UMD: works in the browser (window.StudyCore) and in Node (module.exports) for tests.
   NOTE: hashPassword is a simple local demo hash, NOT real security.
   Real auth must use Supabase Auth (see backend/schema.sql + BLOCKERS.md). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.StudyCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  /* Local calendar day (user timezone). Previously: zero the clock then
     toISOString() (UTC) — in +UTC timezones (e.g. Sri Lanka +5:30) that
     rolled "today" back to yesterday before 05:30 local. */
  const isoDay = d => { const x = d instanceof Date ? d : new Date(d); if (isNaN(x.getTime())) return ''; const p = n => String(n).padStart(2, '0'); return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()); };
  const addDaysISO = (d, days) => { const x = new Date(d); x.setDate(x.getDate() + days); return x.toISOString(); };

  function hashPassword(s) { // djb2 — demo only, see header note
    let h = 5381; s = String(s || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return 'h' + h.toString(36);
  }
  const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim());

  /* No subject is ever assigned automatically (platform rule): new accounts
     start with ZERO subjects; the student picks their own in onboarding /
     Curriculum Hub. Kept as an export for compatibility — always empty. */
  function defaultSubjects() { return []; }

  /* Legacy migration: accounts from older versions may carry auto-added
     default subjects. NEVER add or remove subjects here — instead flag
     accounts whose subjects were never explicitly confirmed so the UI asks
     the student to confirm their real selection (all progress untouched). */
  function ensureDefaultSubjects(state) {
    if (!state) return 0;
    if (!Array.isArray(state.subjects)) state.subjects = [];
    if (!state.profile || typeof state.profile !== 'object') state.profile = { level: '', subjects: [], complete: false };
    const prof = state.profile;
    const explicit = (Array.isArray(prof.subjects) && prof.subjects.length) || (Array.isArray(prof.subjectIds) && prof.subjectIds.length) || (Array.isArray(prof.mainSubjects) && prof.mainSubjects.length);
    if (explicit) { prof.subjectsConfirmed = true; prof.needsSubjectConfirmation = false; }
    else if (state.subjects.length && !prof.subjectsConfirmed) { prof.needsSubjectConfirmation = true; }
    return 0; // adds nothing, by design
  }

  function blankState(user) {
    return {
      version: 1,
      user: user || null,
      settings: { theme: 'cosmic', lang: 'en', supabaseUrl: '', supabaseKey: '', aiProvider: 'groq', aiModel: '', aiBaseUrl: '', aiApiKey: '', dailyGoalMin: 60, examDate: '', accent: '', fontScale: 100, reminders: { enabled: false, lead: '1day', time: '08:00' }, widgetHideQuestions: true },
      profile: { level: '', grade: '', examYear: '', medium: '', stream: '', firstName: '', lastName: '', displayName: '', school: '', schoolVisibility: 'private', subjects: [], subjectIds: [], mainSubjects: [], generalEnglish: false, commonGeneralTest: false, subjectsPending: false, registrationStatus: 'not_started', subjectsConfirmed: false, needsSubjectConfirmation: false, complete: false },
      subjects: [], syllabus: [], tasks: [], notes: [], cards: [],
      exams: [], mistakes: [], sessions: [], quizResults: [],
      dailyChallenges: {}, revisionProgress: {}, revisionHistory: [],
      xp: { total: 0, transactions: [] }, achievements: {}, pet: null, savedResources: [], tombstones: {}, questionAssignments: [],
      lastSyncedAt: null
    };
  }

  /* ---------------- Demo seed (relative to `now` so tests are deterministic) ---------------- */
  function seedDemo(now) {
    now = now || new Date();
    const day = isoDay(now), inDays = n => isoDay(new Date(now.getTime() + n * 864e5));
    const ago = n => isoDay(new Date(now.getTime() - n * 864e5));
    const math = uid(), bio = uid(), phys = uid(), chem = uid(), ict = uid();
    const st = blankState({ name: 'Demo Student', email: 'demo@studybuddy.local' });
    st.subjects = [
      { id: math, name: 'Mathematics', color: '#7c6cff' },
      { id: bio, name: 'Biology', color: '#34d399' },
      { id: phys, name: 'Physics', color: '#f472b6' },
      { id: chem, name: 'Chemistry', color: '#fb923c' },
      { id: ict, name: 'ICT', color: '#22d3ee' }
    ];
    st.profile = { level: 'O/L', subjects: ['Mathematics', 'Biology', 'Physics', 'Chemistry', 'ICT'], subjectsConfirmed: true, needsSubjectConfirmation: false, complete: true };
    st.syllabus = [
      { id: uid(), subjectId: math, title: 'Algebra', topics: [
        { id: uid(), title: 'Quadratic equations', done: true },
        { id: uid(), title: 'Functions & graphs', done: true },
        { id: uid(), title: 'Trigonometry basics', done: false } ] },
      { id: uid(), subjectId: bio, title: 'Biology', topics: [
        { id: uid(), title: 'Photosynthesis', done: true },
        { id: uid(), title: 'Cell structure', done: false },
        { id: uid(), title: 'Human digestive system', done: false } ] },
      { id: uid(), subjectId: phys, title: 'Forces & Motion', topics: [
        { id: uid(), title: "Newton's laws", done: true },
        { id: uid(), title: 'Speed, distance & time', done: false } ] },
      { id: uid(), subjectId: chem, title: 'Acids, Bases & Salts', topics: [
        { id: uid(), title: 'Indicators & pH', done: false },
        { id: uid(), title: 'Neutralisation', done: false } ] },
      { id: uid(), subjectId: ict, title: 'Computer Basics', topics: [
        { id: uid(), title: 'Parts of a computer', done: true },
        { id: uid(), title: 'Hardware vs software', done: false } ] }
    ];
    st.tasks = [
      { id: uid(), title: 'Finish trigonometry worksheet', subjectId: math, due: day, priority: 'high', done: false, createdAt: now.toISOString() },
      { id: uid(), title: 'Revise cell diagram', subjectId: bio, due: day, priority: 'medium', done: false, createdAt: now.toISOString() },
      { id: uid(), title: 'Read chapter 4 — Biology', subjectId: bio, due: inDays(1), priority: 'low', done: false, createdAt: now.toISOString() },
      { id: uid(), title: 'Complete ICT worksheet on hardware', subjectId: ict, due: ago(1), priority: 'medium', done: true, createdAt: now.toISOString() }
    ];
    st.notes = [
      { id: uid(), title: 'Photosynthesis', subjectId: bio, pinned: true, updatedAt: now.toISOString(), tags: 'biology, plants',
        body: 'Photosynthesis is the process by which green plants make food using sunlight, water and carbon dioxide. It takes place in chloroplasts using the pigment chlorophyll. The products are glucose and oxygen. Glucose is stored as starch or used for energy for growth.' },
      { id: uid(), title: 'Quadratic formula', subjectId: math, pinned: false, updatedAt: now.toISOString(), tags: 'algebra, maths',
        body: 'For ax² + bx + c = 0, the solutions are x = (-b ± √(b² − 4ac)) / 2a. The discriminant b² − 4ac tells us how many real solutions exist: positive means two, zero means one, negative means none.' }
    ];
    const mk = (front, back, sid, dueDays) => ({ id: uid(), front, back, subjectId: sid, reps: 0, lapses: 0, interval: 0, ease: 250, dueAt: addDaysISO(now, dueDays) });
    st.cards = [
      mk('What is photosynthesis?', 'The process by which green plants make food from sunlight, water and carbon dioxide, producing glucose and oxygen.', bio, 0),
      mk('What is the quadratic formula?', 'x = (-b ± √(b² − 4ac)) / 2a, for ax² + bx + c = 0.', math, 0),
      mk('What does a positive discriminant mean?', 'The equation has two distinct real solutions.', math, 2),
      mk('Which pigment absorbs sunlight in leaves?', 'Chlorophyll', bio, 1),
      mk('What does CPU stand for?', 'Central Processing Unit', ict, 0),
      mk('What are the products of photosynthesis?', 'Glucose and oxygen', bio, 3)
    ];
    st.exams = [{ id: uid(), title: 'Biology Unit Test', subjectId: bio, date: inDays(12), notes: 'Chapters 1–4: cells, plants, digestion.' }];
    st.mistakes = [
      { id: uid(), question: 'Simplify: 3(x + 4)', correct: '3x + 12', myAnswer: '3x + 4', subjectId: math, reason: 'Forgot to multiply every term in brackets', status: 'open', createdAt: now.toISOString() },
      { id: uid(), question: 'What is the SI unit of force?', correct: 'Newton (N)', myAnswer: 'Joule (J)', subjectId: phys, reason: 'Force is measured in newtons; joule is energy', status: 'reviewed', createdAt: now.toISOString() }
    ];
    const sess = [[0, math, 25], [0, bio, 15], [1, math, 40], [2, phys, 20], [3, bio, 30], [4, math, 35], [6, ict, 15]];
    st.sessions = sess.map(([d, sid, m]) => ({ id: uid(), subjectId: sid, minutes: m, date: ago(d), topic: 'Study session' }));
    return st;
  }

  /* ---------------- Spaced repetition (SM-2 style) ---------------- */
  function srsGrade(card, grade, now) {
    now = now || new Date();
    const c = Object.assign({}, card);
    c.ease = c.ease || 250; c.reps = c.reps || 0; c.lapses = c.lapses || 0; c.interval = c.interval || 0;
    if (grade === 'again') {
      c.reps = 0; c.lapses++; c.interval = 0;
      c.ease = Math.max(130, c.ease - 20);
      c.dueAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
    } else if (grade === 'easy') {
      c.reps++; c.ease = Math.min(280, c.ease + 15);
      c.interval = c.reps === 1 ? 4 : Math.max(1, Math.round(c.interval * 1.3 * c.ease / 100 * 1.6));
      c.dueAt = addDaysISO(now, c.interval);
    } else { // good
      c.reps++;
      c.interval = c.reps === 1 ? 1 : c.reps === 2 ? 3 : Math.max(1, Math.round(c.interval * c.ease / 100));
      c.dueAt = addDaysISO(now, c.interval);
    }
    return c;
  }
  const isDue = (card, now) => new Date(card.dueAt) <= (now || new Date());

  /* ---------------- Analytics ---------------- */
  function syllabusProgress(state, subjectId) {
    let done = 0, total = 0;
    state.syllabus.filter(u => !subjectId || u.subjectId === subjectId).forEach(u =>
      (u.topics || []).forEach(t => { total++; if (t.done) done++; }));
    return { done, total, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function computeAnalytics(state, now) {
    now = now || new Date();
    const totalMinutes = state.sessions.reduce((s, x) => s + (+x.minutes || 0), 0);
    const bySubject = {};
    state.subjects.forEach(s => bySubject[s.id] = { name: s.name, color: s.color, minutes: 0 });
    state.sessions.forEach(x => { if (bySubject[x.subjectId]) bySubject[x.subjectId].minutes += +x.minutes || 0; });
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = isoDay(new Date(now.getTime() - i * 864e5));
      last7.push({ date: d, minutes: state.sessions.filter(x => x.date === d).reduce((s, x) => s + (+x.minutes || 0), 0) });
    }
    const daysSet = new Set(state.sessions.map(x => x.date));
    let streak = 0, cursor = new Date(now);
    if (!daysSet.has(isoDay(cursor))) cursor = new Date(cursor.getTime() - 864e5);
    while (daysSet.has(isoDay(cursor))) { streak++; cursor = new Date(cursor.getTime() - 864e5); }
    const dueCards = state.cards.filter(c => isDue(c, now)).length;
    const overdueTasks = state.tasks.filter(t => !t.done && t.due && t.due < isoDay(now)).length;
    return { totalMinutes, totalHours: Math.round(totalMinutes / 60 * 10) / 10, bySubject, last7, streak, dueCards, overdueTasks,
             openMistakes: state.mistakes.filter(m => m.status === 'open').length,
             doneTasks: state.tasks.filter(t => t.done).length, totalTasks: state.tasks.length };
  }

  /* ---------------- Quiz generation from flashcards ---------------- */
  function generateQuiz(cards, count, rng) {
    rng = rng || Math.random;
    const pool = [...cards];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const picked = pool.slice(0, Math.max(1, count || 5));
    const allBacks = cards.map(c => c.back);
    return picked.map(c => {
      const distractors = allBacks.filter(b => b !== c.back)
        .sort(() => rng() - 0.5).slice(0, 3);
      while (distractors.length < 3) distractors.push('None of the above');
      const options = [...distractors, c.back].sort(() => rng() - 0.5);
      return { id: uid(), cardId: c.id, subjectId: c.subjectId, question: c.front, correct: c.back, answer: options.indexOf(c.back), options };
    });
  }

  /* ---------------- Text tools (Study Lab) ---------------- */
  function sentences(text) {
    return String(text || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["']?|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [];
  }
  function summarizeText(text, maxSentences) {
    const sents = sentences(text); if (!sents.length) return '';
    const freq = {};
    (String(text).toLowerCase().match(/[a-z]{4,}/g) || []).forEach(w => freq[w] = (freq[w] || 0) + 1);
    const scored = sents.map((s, i) => ({
      s, i, score: (s.toLowerCase().match(/[a-z]{4,}/g) || []).reduce((a, w) => a + (freq[w] || 0), 0) - i * 0.5
    })).sort((a, b) => b.score - a.score).slice(0, maxSentences || 3).sort((a, b) => a.i - b.i);
    return scored.map(x => x.s).join(' ');
  }
  function makeFlashcardsFromText(text, subjectId) {
    const out = [];
    sentences(text).forEach(s => {
      const m = s.match(/^(.{3,60}?)\s+(is|are|was|were|means|refers to)\s+(.+)$/i);
      if (m) out.push({ id: uid(), front: `What ${m[2]} ${m[1].trim()}?`, back: s, subjectId, reps: 0, lapses: 0, interval: 0, ease: 250, dueAt: new Date().toISOString() });
    });
    return out;
  }

  /* ---------------- Local AI Tutor (rule-based; pluggable to a cloud API later) ---------------- */
  const KNOWLEDGE = [
    { keys: ['photosynthesis'], a: 'Photosynthesis is how green plants make food: sunlight + water + carbon dioxide → glucose + oxygen. It happens in chloroplasts, using chlorophyll. Example: a leaf is like a tiny solar-powered kitchen. Try: why do most leaves look green?' },
    { keys: ['quadratic', 'discriminant'], a: 'For ax² + bx + c = 0, use x = (−b ± √(b²−4ac)) / 2a. The discriminant (b²−4ac) decides the answers: >0 → two real solutions, =0 → one repeated solution, <0 → no real solutions. Example: x² − 5x + 6 = 0 → discriminant 25−24=1 → x = (5±1)/2 = 3 or 2.' },
    { keys: ['newton', ' law of motion', 'force'], a: 'Newton’s laws: 1) Objects stay still/moving unless a force acts. 2) Force = mass × acceleration. 3) Every action has an equal, opposite reaction. Example: pushing a heavy box (large mass) needs more force to get the same acceleration.' },
    { keys: ['cell', 'chloroplast', 'mitochondria'], a: 'Key cell parts: nucleus = control centre (DNA), mitochondria = powerhouse (makes energy), chloroplast = makes food in plants (photosynthesis), cell membrane = gatekeeper controlling entry/exit. Tip: draw and label the diagram — examiners love labelled diagrams.' },
    { keys: ['water cycle', 'evaporation', 'condensation'], a: 'Water cycle: evaporation (liquid → vapour) → condensation (vapour → clouds) → precipitation (rain/snow) → collection in rivers, lakes and seas → repeat. The Sun drives the whole cycle.' },
    { keys: ['fractions', 'a fraction'], a: 'Fractions: to add/subtract, first make denominators equal. Multiply: multiply tops and bottoms. Divide: flip the second fraction and multiply. Example: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.' },
    { keys: ['tenses', 'grammar', 'past tense', 'reported speech'], a: 'Tenses show WHEN: past (did), present (do), future (will do). Irregular verbs must be memorised: teach→taught, go→went, buy→bought. Reported speech: “I am happy,” she said → She said that she was happy (verb shifts back one step).' },
    { keys: ['forget', 'remember', 'memorise', 'memorize', 'revise', 'revision'], a: 'To remember longer: 1) space your revision (today, tomorrow, in 3 days, in a week — that is exactly what the Revision Centre does), 2) test yourself instead of re-reading, 3) turn facts into flashcards, 4) teach the topic out loud as if explaining to a friend.' },
    { keys: ['exam nerves', 'exam stress', 'before my exam', 'during the exam', 'exam tomorrow', 'my exam', 'the exam', 'exam panic', 'nervous about'], a: 'Exam calm-down plan: revise with timed mini-tests this week, sleep well the night before, arrive early, read all questions first, answer the easy ones first, and if you get stuck, move on and return later. You have prepared — trust your revision.' },
    { keys: ['democracy'], a: 'Democracy is government by the people, usually through elected representatives. Key features: free and fair elections, rule of law, freedom of speech, and protection of minority rights.' },
    // --- Mathematics ---
    { keys: ['percent'], a: 'Percentage: % means “out of 100”. To find p% of n: multiply n × p ÷ 100. Example: 25% of 200 = 200 × 25 ÷ 100 = 50. Percentage change = (change ÷ original) × 100. Tip: 10% is easy (move the decimal one place), then build up (e.g. 30% = 10% + 10% + 10%).' },
    { keys: ['linear equation', 'solve for x'], a: 'Solving linear equations: keep x on one side using inverse operations. Example: 3x + 5 = 20 → subtract 5 from both sides (3x = 15) → divide by 3 (x = 5). Always check by putting your answer back into the original equation.' },
    { keys: ['trigonometr', 'sine', 'cosine', 'tan ', 'sin ', 'cos '], a: 'Trigonometry (right-angled triangles): sin = Opposite/Hypotenuse, cos = Adjacent/Hypotenuse, tan = Opposite/Adjacent (SOH-CAH-TOA). Example: if the opposite side is 3 and hypotenuse is 5, sin(θ) = 3/5 = 0.6, so θ ≈ 37°.' },
    { keys: ['area of', 'perimeter', 'volume of', 'volume', 'surface area', 'circumference'], a: 'Area & perimeter: rectangle area = length × width, perimeter = 2(l+w). Triangle area = ½ × base × height. Circle: circumference = 2πr, area = πr². Volume: cuboid = l×w×h, cylinder = πr²h. Surface area of a cuboid = 2(lw + lh + wh). Remember: perimeter is a length (cm), area is cm², volume is cm³.' },
    { keys: ['probabilit'], a: 'Probability = favourable outcomes ÷ total possible outcomes. It is always between 0 and 1 (or 0%–100%). Example: rolling a fair die, P(6) = 1/6. For combined events multiply probabilities (e.g. two heads in two coin flips = ½ × ½ = ¼).' },
    // --- Biology ---
    { keys: ['respiration', 'aerobic', 'anaerobic'], a: 'Respiration releases energy from glucose. Aerobic (with oxygen): glucose + oxygen → carbon dioxide + water + energy. Anaerobic (without oxygen, e.g. in muscles/yeast): glucose → lactic acid (or ethanol + CO₂) + less energy. Breathing simply moves air in and out — respiration happens in every cell.' },
    { keys: ['digestion', 'digestive'], a: 'Digestion breaks food into small soluble molecules the body can absorb. Journey: mouth (teeth + saliva enzymes) → oesophagus → stomach (acid + protease) → small intestine (enzymes finish digestion, nutrients absorbed into blood through villi) → large intestine (water absorbed) → rectum/anus (waste out).' },
    { keys: ['ecosystem', 'food chain', 'food web', 'habitat'], a: 'An ecosystem is all the living organisms in an area plus their environment. A food chain shows who eats whom: producer (plant) → primary consumer (herbivore) → secondary consumer → decomposers break down dead material and recycle nutrients. Energy decreases at each step (~10% passes on).' },
    { keys: ['heart', 'circulat', 'blood vessel', 'artery', 'vein'], a: 'The heart pumps blood around the body: right side collects used blood from the body and sends it to the lungs; left side receives oxygenated blood from the lungs and pumps it to the body. Arteries carry blood away from the heart, veins return it, capillaries exchange substances. Valves stop backflow.' },
    // --- Physics ---
    { keys: ['speed', 'velocity'], a: 'Speed = distance ÷ time (speed = distance/time). Example: 100 km in 2 hours → 100 ÷ 2 = 50 km/h. Watch units: km/h vs m/s — to convert km/h to m/s, divide by 3.6. Distance–time graphs: steep line = fast, flat line = stationary, curve = accelerating.' },
    { keys: ['electric', 'voltage', 'current', 'circuit', 'ohm'], a: 'Electricity basics: current (I, in amperes) is the flow of charge; voltage (V, in volts) is the “pushing” energy per charge; resistance (R, in ohms) opposes flow. Ohm’s law: V = I × R. A complete circuit needs a power source, wires and a load in a closed loop. Fuses/safety: higher voltage with low resistance = dangerous current. Electricity and magnetism are linked: currents create magnetic fields (electromagnets), and changing fields induce currents — this is how electric motors, generators (electromagnetic induction) and transformers (primary/secondary coils changing AC voltage; batteries give DC direct current, mains is AC) work. Light itself is part of the electromagnetic spectrum, measured by wavelength. Series circuits share one path (same current everywhere, voltages add up); parallel circuits branch into multiple paths (same voltage across each branch, current splits).' },
    { keys: ['light ray', 'reflection', 'refraction', 'lens', 'mirror'], a: 'Light: reflection bounces off surfaces (angle in = angle out); mirrors form images. Refraction bends light when it changes speed between materials (e.g. air → water), which is why a straw looks broken in a glass. Convex lenses converge light (magnifiers, cameras); concave lenses diverge it.' },
    // --- Chemistry ---
    { keys: ['acid', 'alkali', 'indicator', 'neutralis', 'neutraliz'], a: 'Acids and bases: pH scale runs 0–14. Acids are below 7 (e.g. lemon juice ~2–3), neutral is 7 (pure water), alkalis are above 7 (e.g. soap ~9–10). Indicators change colour: litmus is red in acid, blue in alkali; universal indicator gives a rainbow by pH. Acid + alkali → neutralisation (salt + water). Acids also react with metals releasing hydrogen gas (bubbles/effervescence) and with carbonates releasing carbon dioxide.' },
    { keys: ['atom', 'element', 'compound', 'periodic', 'molecule'], a: 'Atoms are the building blocks: protons (+), neutrons (neutral) and electrons (−) around a nucleus. An element (e.g. oxygen, iron) has atoms of one type; a compound (e.g. water H₂O, CO₂) joins different elements chemically. The periodic table arranges elements by atomic number; metals on the left, non-metals on the right. Isotopes are atoms of the same element with different numbers of neutrons; some isotopes are radioactive and decay over time (half-life).' },
    { keys: ['metal', 'rusting', 'corrosion'], a: 'Metals: usually shiny, good conductors of heat/electricity, malleable and ductile. They react with oxygen forming oxides; iron + oxygen + water → rust (hydrated iron oxide) — prevent it by painting, oiling or galvanising (zinc coating). The reactivity series orders metals from most reactive (potassium) to least (gold).' },
    // --- ICT ---
    { keys: ['cpu', 'processor'], a: 'CPU = Central Processing Unit — the “brain” of the computer in your ICT lessons. It fetches instructions from memory (RAM), decodes them and executes them, doing billions of calculations per second. Speed is measured in GHz; more cores = more tasks at once. Storage (SSD/HDD) keeps data when the power is off.' },
    { keys: ['hardware vs', 'what is hardware', 'what is software', 'explain hardware', 'explain software', 'difference between hardware', 'application software', 'system software'], a: 'Hardware = the physical parts you can touch (monitor, keyboard, CPU, cables). Software = the programs/instructions you cannot touch (operating system like Windows/Linux, apps like a browser). System software (operating system, utilities, drivers) runs and manages the computer itself; application software (browser, word processor, games, spreadsheet) performs user tasks. Input devices put data in (keyboard, mouse, microphone); output devices show results (monitor, printer, speakers).' },
    { keys: ['input device', 'output device'], a: 'Input devices send data INTO the computer: keyboard (text), mouse (pointer), microphone (sound), scanner/camera (images). Output devices present results OUT: monitor (screen), printer (paper), speakers (sound). Many devices do both, e.g. a touchscreen or a headset with microphone.' },
    { keys: ['internet safety', 'online safety', 'strong password', 'cyber'], a: 'Internet safety: use long unique passwords (a passphrase like 4 random words is strong and memorable), turn on two-factor authentication where offered, never share personal details or photos with strangers, think before you click (phishing links often look “almost right”), and tell a trusted adult if something feels wrong online.' },
    { keys: ['spreadsheet', 'excel'], a: 'Spreadsheets (Excel/Sheets): cells are where columns (A, B, C…) meet rows (1, 2, 3…). Formulas start with = e.g. =SUM(A1:A5) adds a range, =AVERAGE(B1:B10) finds the mean. Change a value and every formula using it updates automatically — that is why spreadsheets replaced paper ledgers.' },
    // --- Mathematics (expanded) ---
    { keys: ['integer', 'negative number', 'decimal', 'highest common factor', 'least common multiple', 'indices', 'hcf', 'lcm'], a: 'Numbers basics: integers are whole numbers including negatives (−3,−2,…,0,1,2) — further right on the number line means larger, so −5 < −1, and adding a negative means subtract. Decimals are parts of wholes: tenths, hundredths (0.5 = 1/2). HCF = highest common factor, the biggest number dividing both numbers (HCF of 12 and 18 is 6). LCM = least common multiple, the smallest common multiple (LCM of 4 and 6 is 12). Indices/powers: 2³ = 2×2×2 = 8; a^m × a^n = a^(m+n).' },
    { keys: ['ratio and', 'ratio of', 'proportion', 'profit and loss', 'selling price', 'simple interest', 'scale drawing'], a: 'Ratio & proportion: ratio compares parts (3:2 means 3 parts to 2 parts); proportion keeps ratios equal (if 2 pens cost 100, 5 pens cost 250). Profit = selling price − cost price; loss = cost price − selling price. Simple interest: I = PRT/100 (principal × rate × time). Scale drawings/maps: every length multiplied by the scale factor; e.g. scale 1:1000 means 1 cm on the map = 1000 cm in real life. A map scale bar helps estimate real distances.' },
    { keys: ['algebraic', 'algebra', 'simultaneous', 'inequalit', 'number sequence', 'factorisation', 'polynomial'], a: 'More algebra: an algebraic expression uses variables (x) — e.g. 3x + 2y is two terms. Simultaneous equations: two equations, two unknowns — solve by substitution or elimination (e.g. x+y=5 and x−y=1 give x=3, y=2). Inequalities use > < ≥ ≤ (x > 4 means values greater than 4). Number sequences follow a pattern: nth term formula (e.g. 3,5,7,… is 2n+1). Factorisation rewrites with brackets: 6x+9 = 3(2x+3); a polynomial is an expression like 2x²+3x−5.' },
    { keys: ['coordinates', 'coordinate', 'graphs', 'function'], a: 'Graphs & coordinates: points are (x, y) on axes — across first, up second (e.g. (3,2) is 3 across, 2 up). Straight-line graphs: y = mx + c where m is the gradient (steepness) and c is where it crosses the y-axis. A distance–time graph has time horizontally and distance vertically; steeper means faster. A function maps each input x to exactly one output (f(x) = 2x+1 turns 3 into 7).' },
    { keys: ['median', 'mode', 'average', 'pie chart', 'bar chart', 'data handling'], a: 'Statistics & data: the mean is the average (add all values, divide by how many); the median is the middle value when ordered; the mode is the most common value. Example data 2,3,3,8: mean = 4, median = 3, mode = 3. Bar charts compare amounts with bars; pie charts show parts of a whole (angles add to 360°). Always label axes and give your graph a title.' },
    { keys: ['triangle', 'polygon', 'circle theorem', 'congruent', 'compass', 'bisect', 'pythagoras'], a: 'Geometry essentials: angles in a triangle add to 180°; exterior angles of any polygon add to 360°. Circle theorems: the angle at the centre is twice the angle at the circumference; angles in the same segment are equal; a tangent meets a radius at 90°. Pythagoras: hypotenuse² = other side² + other side². Congruent shapes are identical (same size/shape); similar shapes have equal angles and proportional sides. Compass constructions: bisect angles/lines with equal arcs, build perpendiculars and triangles from side lengths.' },
    { keys: ['symmetry', 'transformation', 'reflect', 'rotat', 'translat', 'vector', 'matrices', 'matrix', 'sets', 'union', 'intersection'], a: 'Transformations, vectors, matrices, sets: reflection flips in a mirror line; rotation turns about a centre; translation slides a shape. Line symmetry folds in half; rotational symmetry looks the same after a turn. A vector has magnitude (size) and direction (a scalar has magnitude only). A matrix is a rectangular grid of numbers — rows across, columns down. A set is a collection of elements; ∪ union joins sets, ∩ intersection finds shared elements.' },
    { keys: ['rounding', 'estimat', 'standard form', 'surd', 'square root', 'logarithm'], a: 'Rounding, standard form, roots & logs: round to the nearest 10/100 or decimal place by checking the next digit (5 or more rounds up); estimation gives a sensible approximate answer. Standard form writes big/small numbers as a × 10^n (e.g. 4500 = 4.5×10³). A square root (√) undoes squaring (√49 = 7); surds like √2 cannot simplify to a neat decimal. Logarithms are powers in reverse: log₁₀(1000) = 3 because 10³ = 1000.' },
    // --- Biology (expanded) ---
    { keys: ['auxin', 'phototropism', 'plant hormone'], a: 'Plant hormones: auxin is a growth hormone that makes shoots grow towards light (phototropism) and roots grow away — gardeners use auxin powder to help cuttings root. Another group triggers fruit ripening and leaf fall. Hormones in humans (like insulin) travel in the blood from glands to target organs.' },
    { keys: ['neuron', 'nervous', 'nerve', 'brain'], a: 'The nervous system: neurons (nerve cells) carry electrical signals called impulses. Sensory neurons bring messages from sense organs to the brain/spinal cord; motor neurons carry instructions out to muscles. At synapses, chemicals pass the signal to the next neuron. Reflexes are fast automatic responses through the spinal cord.' },
    { keys: ['breath', 'lung'], a: 'Breathing: air enters through the nose/mouth → trachea → bronchi → bronchioles → millions of tiny air sacs called alveoli in the lungs. Alveoli have thin walls and a good blood supply so oxygen diffuses into the blood and carbon dioxide diffuses out. The diaphragm and rib muscles move air in and out — breathing itself is not respiration (which happens in the cells).' },
    { keys: ['sperm', 'uterus', 'menstrua', 'human reproduction', 'reproduction in humans'], a: 'Human reproduction: sperm (male sex cells, made in testes) carry XY chromosomes; eggs (ova, released monthly from ovaries) carry X. Fertilisation usually happens in the Fallopian tube, forming a zygote that implants in the uterus wall. The menstrual cycle prepares the uterus lining each month (~28 days): ovulation releases an egg, and if no fertilisation occurs the lining breaks down (period).' },
    { keys: ['flower', 'pollen', 'pollination', 'fertilisation', 'fertilization', 'sexual reproduction'], a: 'Plant reproduction: flowers make pollen (male, in anthers) and ovules (female, in carpels). Pollination is pollen reaching a stigma — by wind (light, feathery, lots of it) or insects (bright, sticky, scented). Fertilisation joins pollen nucleus with egg nucleus, forming a zygote that becomes a seed inside fruit. Seeds then disperse by wind, animals or water.' },
    { keys: ['dna', 'gene', 'genetic', 'inherit', 'chromosome'], a: 'DNA, genes & inheritance: DNA is the instruction molecule for making proteins, wound into chromosomes in the nucleus. A gene is one section of DNA coding for one protein/trait. You inherit chromosomes from both parents (23 pairs), which is why offspring resemble parents but are not identical. Mutations change DNA and create variation; inheritance patterns (e.g. dominant/recessive) predict trait probabilities.' },
    { keys: ['evolution', 'natural selection'], a: 'Evolution & natural selection: organisms vary (mutations + sexual reproduction). Those with advantages for their environment survive and reproduce more, passing on helpful alleles; over generations populations change — evolution. Fossil and DNA evidence support common ancestry. Giraffe necks, antibiotic-resistant bacteria: selection in action.' },
    { keys: ['biodivers', 'extinct', 'conserv', 'pollution', 'ecolog'], a: 'Biodiversity, ecology & conservation: biodiversity means variety of species in an area — high biodiversity is resilient and stable. Threats include habitat destruction, pollution (air/water chemicals harming organisms), introduced species and climate change, driving extinctions. Conservation protects habitats/species (national parks, breeding programmes, pollution law). Ecology studies how organisms interact with each other and their environment.' },
    { keys: ['fermentation'], a: 'Fermentation by microbes: yeast (a fungus) in anaerobic respiration makes ethanol + carbon dioxide — used for bread rising and biofuels. Bacteria fermenting milk make yoghurt and cheese (lactic acid). Microbes need warmth, moisture and nutrients; too hot/cold or acidic conditions slow them down.' },
    { keys: ['bacteri', 'microorganism', 'fungi'], a: 'Microorganisms: bacteria are single cells without a nucleus (e.g. in yoghurt making, nitrogen fixation, and also diseases like TB); viruses are not cells — they infect host cells to copy themselves (flu, common cold); fungi (yeast, mushrooms, moulds) often grow as hyphae and recycle dead matter. Useful microbes make bread, yoghurt, medicines and help decompose waste.' },
    { keys: ['immun', 'vaccin', 'antibod'], a: 'Immunity & vaccines: your immune system uses white blood cells — phagocytes engulf pathogens, lymphocytes make antibodies that tag invaders. After infection you keep memory cells, so the next attack is faster (immunity). Vaccines contain weakened/dead parts of a pathogen: safely training your immune system to make antibodies before the real disease arrives.' },
    { keys: ['disease'], a: 'Human diseases & prevention: infectious diseases spread by pathogens (bacteria, viruses, fungi) via droplets, food/water, contact or vectors like mosquitoes. Prevention: hygiene (handwashing, clean water), vaccinations, safe food storage, mosquito control. Risk factors (smoking, poor diet, inactivity) raise chances of non-infectious diseases like diabetes and heart disease.' },
    { keys: ['antibiotic', 'penicillin'], a: 'Antibiotics are medicines that kill bacteria or stop them growing (penicillin was the first, from a mould). They do NOT work on viruses (colds/flu). Overuse causes antibiotic resistance: surviving bacteria pass on resistant genes, so doctors prefer narrow-spectrum antibiotics and finishing prescribed courses.' },
    { keys: ['carbon cycle'], a: 'The carbon cycle: carbon dioxide in air is taken in by plants for photosynthesis, passes to animals through food chains, and returns to the air by respiration, decomposition and combustion of fossil fuels. Carbon gets locked in rocks/fossil fuels for millions of years. Deforestation and burning fossil fuels add CO₂, strengthening the greenhouse effect.' },
    { keys: ['nitrogen cycle', 'nitrify', 'nitrogen fixation'], a: 'The nitrogen cycle: nitrogen gas (78% of air) is unusable by most organisms. Lightning and nitrogen-fixing bacteria (in soil and legume roots) convert N₂ into nitrates plants absorb to make proteins. Decomposers return nitrogen compounds to soil; denitrifying bacteria release N₂ back to air. Fertilisers replace nitrates lost from fields.' },
    { keys: ['classif', 'kingdom', 'species'], a: 'Classification: scientists group living organisms by shared features into kingdoms (animals, plants, fungi, bacteria…), then smaller groups down to species — a species is a group that can interbreed to produce fertile offspring. Salmon/archerfish style naming uses binomial names (Genus species, e.g. Homo sapiens for humans). Modern classification also uses DNA evidence.' },
    { keys: ['adaptation', 'camouflage'], a: 'Adaptations help organisms survive: camouflage (polar bears white in snow, stick insects like twigs) hides from predators/prey; structural adaptations include cactus spines (less water loss) and deep roots; behavioural adaptations include migration and nocturnal (night-active) habits. Adaptations arise through natural selection over generations.' },
    { keys: ['food test', 'biuret', 'iodine test', 'starch test'], a: 'Food tests: starch test — add iodine solution, blue-black means starch present. Protein test (Brady/biuret) — add sodium hydroxide then copper sulfate; purple means protein. Reducing sugar (Benedict’s test) — blue solution turns orange/red when heated with glucose. These tests identify nutrients in foods.' },
    { keys: ['osmosis', 'diffusion', 'active transport', 'membrane'], a: 'Movement across membranes: diffusion is particles spreading from high to low concentration (same in gases and liquids — particles spread out). Osmosis is water moving across a partially permeable membrane towards higher solute concentration (plant cells swell/shrink this way). Active transport uses energy to move substances against the concentration gradient (root hair cells absorb minerals this way).' },
    { keys: ['xylem', 'phloem'], a: 'Plant transport: xylem vessels carry water and mineral salts UP from roots to leaves (they are dead, hollow tubes; transpiration pull drives the flow). Phloem tissue carries dissolved food (sugars from photosynthesis) from leaves to roots/fruit — in both directions as needed. Ringing a tree trunk (removing phloem) starves the roots.' },
    { keys: ['transpiration', 'stomata'], a: 'Transpiration is water loss from leaves through tiny pores called stomata (mostly on the underside). It pulls water up xylem vessels. Plants control it: stomata close in hot/dry/windy conditions or at night. Where does the water go? Roots absorb it, most is lost as vapour, a little is used in photosynthesis.' },
    { keys: ['skeleton', 'bone', 'muscle'], a: 'Skeleton & muscles: the skeleton supports the body, protects organs (skull, ribs) and makes blood cells in marrow. Bones join at joints (ball-and-socket shoulder/hip move in many directions; hinge knee/elbow one way). Muscles pull bones via tendons and work in antagonistic pairs (biceps contracts, triceps relaxes to straighten the arm).' },
    { keys: ['eye', 'vision', 'retina'], a: 'The eye: light enters through the pupil (iris controls its size), focuses by the lens onto the retina at the back. Rods and cones in the retina convert light to nerve impulses for the brain — cones detect colour, rods work in dim light. Short-sight (near objects clear) is corrected with concave lenses; long-sight with convex.' },
    { keys: ['diet', 'nutrient', 'balanced'], a: 'Balanced diet & nutrients: carbohydrates give energy (bread, rice), proteins build/repair body tissues (meat, lentils, eggs), fats insulate and store energy, vitamins/minerals keep you healthy in small amounts (vitamin C prevents scurvy, iron prevents anaemia), fibre aids digestion, water is essential. A balanced diet has all of these in proportion.' },
    { keys: ['hormone', 'gland', 'insulin'], a: 'Hormones & glands: glands release hormones directly into the blood to control body processes. The pancreas makes insulin, which lowers blood glucose (taken up by cells); too little causes diabetes. Adrenaline (adrenal glands) prepares “fight or flight”: faster heart rate, more glucose released. Target organs have receptors that recognise each hormone.' },
    { keys: ['population', 'competition', 'predator'], a: 'Populations & competition: a population is all members of one species in an area. They compete for food, space, mates and light — the best adapted survive. Predator–prey cycles (e.g. lynx and hares) rise and fall together. Population size is limited by resources (carrying capacity) and by predators, disease and climate.' },
    { keys: ['tissue', 'organ'], a: 'Organisation levels: cells group into tissues (e.g. muscle tissue, xylem tissue), tissues form organs (heart, leaf), organs form organ systems (digestive system), systems form the whole organism. Each level depends on the one below — cells are the smallest unit of life.' },
    // --- ICT (expanded) ---
    { keys: ['memory', 'volatile', 'ram and', 'is ram', 'random access'], a: 'Memory: RAM (random access memory) is fast temporary working storage — volatile, meaning its contents vanish when power goes off; more RAM lets you run more programs at once. ROM (read-only memory) keeps start-up instructions permanently. Storage (below) is where files live long-term. Cache memory is extra-fast memory inside/near the CPU.' },
    { keys: ['ssd', 'hdd', 'storage device', 'solid state'], a: 'Storage devices: an HDD (hard disk drive) stores data on spinning magnetic platters — cheap and large but slower/fragile. An SSD (solid state drive) has no moving parts: faster, quieter, tougher, but costs more per GB. Cloud storage keeps files on internet servers (accessible anywhere, needs connectivity). Optical discs (CD/DVD) are now legacy.' },
    { keys: ['operating system', 'windows', 'linux'], a: 'Operating systems: the OS is system software managing the whole computer — it runs programs, handles files, controls hardware and provides the user interface. Examples: Microsoft Windows, macOS, Linux, Android. Without an OS, applications cannot talk to the hardware. The kernel is the OS core in direct control of the CPU/memory.' },
    { keys: ['file extension', 'folder', 'file format'], a: 'Files & folders: files hold data (documents, photos, programs); folders (directories) organise them like a filing cabinet. A file extension (.docx, .pdf, .jpg, .mp3) tells the computer the file format and which app opens it. Good naming + subfolders makes finding and backing up files fast; deleting moves files to Recycle Bin/Trash first.' },
    { keys: ['world wide web', 'www', 'the internet and', 'the internet is'], a: 'Internet & WWW: the internet is the global network of connected computers. The World Wide Web is a service on it — websites made of pages linked by hyperlinks, addressed by URLs (like https://…), fetched by browsers over HTTP/HTTPS. Email, messaging and streaming are other internet services. Servers host pages; your device downloads copies.' },
    { keys: ['search engine', 'web browser', 'browser'], a: 'Browsers & search engines: a web browser (Chrome, Firefox, Edge, Safari) displays web pages and follows links; it stores history/bookmarks and caches pages. A search engine (Google, Bing, DuckDuckGo) indexes the web so you can find pages by keywords instead of exact URLs. The address bar (URL) shows where you are — check it before entering passwords.' },
    { keys: ['email', 'e-mail', 'inbox'], a: 'Email: electronic mail sent over the internet to an address like name@example.com. Parts: recipient, subject, body, attachments (files). Inbox holds received mail; folders/labels organise it. Beware phishing emails: fake senders asking for passwords or urgent payments — check the sender address and links before clicking.' },
    { keys: ['network', 'router', 'lan and', 'wan'], a: 'Networks: computers linked to share files/printers/internet. A LAN (local area network) covers one building; a WAN (wide area network) spans regions (the internet is the biggest WAN). A router directs data between networks and provides Wi-Fi. Network hardware: NICs (network cards), switches, cables/fibre. Topologies: star (all connect to a hub — popular, one failure affects one node), bus (one cable backbone), ring (loop).' },
    { keys: ['database', 'record', 'sql'], a: 'Databases: a database organises data in tables (rows = records, columns = fields). Example student table fields: Name, Class, Mark — each student is one record. A DBMS (like Access/MySQL) lets you search, sort and filter (queries), e.g. “show students with mark > 75”. SQL is the standard language for asking databases questions. Flat-file databases have one table; relational databases link several.' },
    { keys: ['word processing', 'word processor', 'formatting document'], a: 'Word processing: creating/editing documents (Word, Google Docs, LibreOffice). Formatting controls appearance: fonts, sizes, bold/italic, headings, alignment, margins, bullet lists, tables and images. Styles (Heading 1, Normal) keep documents consistent and let software build a contents page automatically. Save early and often — and keep backups!' },
    { keys: ['presentations', 'slides', 'powerpoint'], a: 'Presentations: slides present ideas visually (PowerPoint, Google Slides, Canva). Good slides: one main point per slide, large readable text, supporting images/charts, little text (speak the detail, don’t read the screen). Transitions animate between slides; presenter notes can hold your script privately.' },
    { keys: ['algorithm', 'flowchart', 'pseudocode'], a: 'Algorithms & flowcharts: an algorithm is a step-by-step recipe for solving a problem. A flowchart draws it: ovals start/end, rectangles processes, diamonds decisions (yes/no), arrows show flow. Pseudocode writes the steps in plain structured English/code-like lines. Clear algorithms → fewer bugs when coding.' },
    { keys: ['variable', 'data type', 'python'], a: 'Variables & data types (programming): a variable is a named storage box whose value can change while a program runs (e.g. score = 0, then score = score + 10). Data types include integer (whole numbers), real/float (decimals), string (text), boolean (True/False). Python example: name = "Nimal"; age = 14; print(name, age). Choosing the right type avoids errors like adding text to numbers.' },
    { keys: ['loop', 'repetition', 'iteration'], a: 'Loops (repetition): repeat instructions many times without rewriting them. A for loop repeats a set number of times: for i in range(5): print(i) prints 0–4. A while loop repeats while a condition stays true. Infinite loops (condition never false) freeze programs — always ensure the loop variable changes towards ending.' },
    { keys: ['conditional', 'if statement'], a: 'Conditionals (decisions): an if statement runs code only when a condition is true: if mark >= 50: print("Pass") else: print("Try again"). Conditions compare values (>, <, ==, !=) and combine with and/or/not. Flowchart diamonds represent the same decisions — exactly one path is taken.' },
    { keys: ['logic gate'], a: 'Logic gates: electronic switches deciding True/False (1/0). AND outputs 1 only if both inputs are 1; OR outputs 1 if any input is 1; NOT flips its single input. Combinations of gates form circuits inside chips that do arithmetic and control decisions — the basis of all digital computing.' },
    { keys: ['binary'], a: 'Binary: computers store everything as binary — patterns of 0s and 1s (bits) because transistors are either on (1) or off (0). Each bit doubles the value: 1011 in binary = 8+0+2+1 = 11 in denary (decimal). 8 bits = 1 byte; larger units: KB, MB, GB, TB. Text uses character codes (ASCII/Unicode) mapping letters to numbers.' },
    { keys: ['data representation', 'pixel'], a: 'Data representation: computers convert everything to binary. Text: each character gets a code (ASCII/Unicode). Images: a grid of pixels, each with colour values (more pixels = larger, clearer files). Sound: samples of air pressure taken many times per second (higher sample rate = better quality). File format/size trade quality against storage.' },
    { keys: ['multimedia', 'compression', 'compress'], a: 'Multimedia & compression: multimedia combines text, images, audio and video. Media files are huge raw, so compression shrinks them: lossy (JPEG/MP3 — discards detail humans barely notice, much smaller) vs lossless (PNG/ZIP — perfect quality, moderately smaller). Compression saves storage and speeds downloads/streaming.' },
    { keys: ['cloud computing', 'cloud storage'], a: 'Cloud computing: using internet servers (the “cloud”) for storage and software instead of your own device — e.g. Google Drive/OneDrive for files, Docs/Sheets in a browser. Advantages: access anywhere, automatic backup, sharing/collaboration. Disadvantages: needs internet, subscriptions for large storage, privacy questions about where data lives.' },
    { keys: ['e-commerce', 'ecommerce', 'online shopping'], a: 'E-commerce: buying/selling online through websites/apps — product pages, carts, secure checkout (cards/bank transfer), delivery tracking. Businesses gain global reach 24/7; shoppers gain convenience but must check seller trust, return policies and secure payment pages (https, padlock) to avoid fraud.' },
    { keys: ['digital citizenship', 'ethics'], a: 'Digital citizenship & ethics: being a responsible, respectful digital user: follow laws/copyright, give credit, protect privacy (yours and others’), think before posting (screenshots are forever), report cyberbullying, and consider digital footprints. Schools/employers check online presence — your digital citizenship is part of your reputation.' },
    { keys: ['ergonomics', 'posture', 'eye strain'], a: 'Ergonomics & health: set up your workstation so you don’t strain: screen at eye level an arm’s length away, chair supporting your back, feet flat, wrists straight. Follow the 20-20-20 rule (every 20 minutes look at something 20 feet away for 20 seconds), take movement breaks, and keep glare low — prevents RSI, backache and eye strain.' },
    { keys: ['sensor'], a: 'Sensors: devices that detect physical conditions and convert them to electrical signals for a computer/microcontroller: temperature sensors, light sensors (LDRs), motion (PIR) sensors, pressure and moisture sensors. Example: a greenhouse reads temperature/humidity sensors and automatically opens vents or waters plants. Sensors need calibration and analogue-to-digital conversion.' },
    { keys: ['artificial intelligence', 'robotics', 'robot'], a: 'AI & robotics: artificial intelligence lets computers learn patterns from data (machine learning) instead of only following fixed instructions — chatbots, recommendations, image recognition. Robots combine sensors (input), processors (decision/AI) and actuators/motors (output movement). Everyday AI: voice assistants, face unlock, spam filters. Ethics matters: biased data and job impacts.' },
    { keys: ['internet of things', 'iot', 'smart home'], a: 'Internet of Things (IoT): everyday objects with sensors + internet connection — smart watches, home assistants, fitness trackers, smart lights/heating. They collect data, often to the cloud, enabling automation and remote control. Risks: privacy (always-listening microphones), security of default passwords, and e-waste. Strong Wi-Fi passwords protect your IoT network.' },
    { keys: ['virus', 'malware', 'antivirus', 'trojan'], a: 'Malware & antivirus: malware is malicious software — viruses attach to files and spread, worms self-copy across networks, trojans disguise as useful apps, ransomware locks files for payment. Protect: reputable antivirus (kept updated), operating system updates, don’t open unknown attachments/links, download only from trusted sources. Suspect infection? Disconnect, scan, change passwords from a clean device.' },
    { keys: ['troubleshoot', 'error message'], a: 'Troubleshooting: work methodically — 1) note the exact error message/symptoms, 2) restart device/app (clears temporary glitches), 3) check cables/connections and power, 4) try the software on another file/device to isolate hardware vs software, 5) update drivers/software, 6) search the error code officially. Change one thing at a time so you know what fixed it, and back up before reinstalling anything.' },
    { keys: ['backing up', 'backup'], a: 'Backing up data: copying files to a second location so loss/theft/failure isn’t disaster. The 3-2-1 rule: 3 copies, on 2 different media, 1 stored off-site (cloud). Test restores — an untested backup may be useless. Automate backups where possible; keep photos/documents/assignments backed up, passwords in a manager (never plain text files).' },
    { keys: ['ports', 'usb', 'hdmi', 'connector'], a: 'Ports & connectors: USB (Universal Serial Bus) connects keyboards, storage, phones and charging (USB-C is the modern reversible standard). HDMI carries high-definition video+audio to monitors/TVs. Ethernet gives wired networking via RJ45. Audio jacks, SD card slots and headphone ports are convenience connections. Match the plug shape — forcing connectors can break pins.' },
    { keys: ['gui', ' cli', 'graphical user interface', 'command line', 'user interface'], a: 'Interfaces — GUI vs CLI: a GUI (graphical user interface: windows, icons, menus, pointer) is friendly and visual — great for most users. A CLI (command-line interface) uses typed text commands — faster for experts/automation but must be learned exactly. Touch interfaces are a GUI variant for fingers. Good interface design: clear feedback, undo options, consistent layout.' },
    // --- Chemistry (expanded) ---
    { keys: ['isotope', 'electron arrangement', 'electron config'], a: 'Isotopes & electron arrangements: isotopes are atoms of the same element (same protons) with different neutrons — e.g. carbon-12 and carbon-14. Electrons arrange in shells around the nucleus (2 in the first shell, up to 8 in the next for O/L level): sodium is 2,8,1 — that spare outer electron explains its reactivity. Radioactive isotopes decay (half-life) and are used in medicine/dating.' },
    { keys: ['empirical', 'molecular formula'], a: 'Empirical vs molecular formula: the empirical formula is the simplest whole-number ratio of atoms (CH₂O for glucose), the molecular formula is the actual count (C₆H₁₂O₆) — a whole multiple of the empirical. Find empirical: convert masses to moles, divide by the smallest mole value, round to whole numbers.' },
    { keys: ['valency', 'chemical formula', 'chemical formulae'], a: 'Chemical formulas & valency: a formula shows atoms and counts (H₂SO₄). Valency is combining power — how many bonds an ion/atom forms (sodium +1, chloride −1, calcium +2, oxide −2). Balance charges to write formulas: Ca²⁺ + O²⁻ → CaO; Mg²⁺ + 2Cl⁻ → MgCl₂. Subscripts sit low-right; never change them when balancing equations (change coefficients instead).' },
    { keys: ['ionic', 'covalent'], a: 'Bonding: ionic bonding TRANSFERS electrons (metal → non-metal) making oppositely charged ions that attract in a giant lattice — high melting points, conduct when molten/dissolved. Covalent bonding SHARES electron pairs (non-metal + non-metal) making molecules — usually low melting points, poor conductors. Metallic bonding has delocalised electrons (“sea of electrons”) explaining conductivity/malleability.' },
    { keys: ['chemical equation', 'balancing'], a: 'Balancing equations: atoms are never created/destroyed, so counts of each element must match both sides. Method: write word equation → formula equation → balance atoms one element at a time (start with metals, then non-metals, leave H/O last), using coefficients in front — never change subscripts. E.g. CH₄ + 2O₂ → CO₂ + 2H₂O.' },
    { keys: ['oxidation', 'reduction', 'redox'], a: 'Oxidation & reduction (redox): oxidation is gain of oxygen or loss of electrons; reduction is loss of oxygen or gain of electrons — OIL RIG (Oxidation Is Loss, Reduction Is Gain of electrons). Burning magnesium gains oxygen (oxidised). Displacement reactions show reactivity: zinc displaces copper from copper sulfate, reducing Cu²⁺ to copper metal.' },
    { keys: ['combustion', 'hydrocarbon', 'fossil fuel'], a: 'Combustion & fuels: burning needs fuel + oxygen + ignition (the fire triangle). Hydrocarbons (compounds of C and H only: methane, petrol fractions) burn in oxygen → carbon dioxide + water (+ energy). Incomplete combustion (limited oxygen) makes toxic carbon monoxide and soot. Fossil fuels (coal, oil, gas) are finite and add CO₂ — cleaner energy alternatives matter.' },
    { keys: ['alloy'], a: 'Alloys: mixtures of a metal with another element to improve properties. Steel = iron + carbon (harder/stronger than pure iron). Brass = copper + zinc (corrosion resistant). Pure metals are soft because layers slide easily; alloy atoms distort the lattice, blocking sliding — harder/stronger. Choosing alloys: planes need lightweight strong aluminium alloys; jewellery uses gold alloys for colour/hardness.' },
    { keys: ['electrolysis', 'electrode'], a: 'Electrolysis: using electricity to break down an electrolyte (molten/aqueous ionic compound). Positive ions (cations) move to the negative cathode and gain electrons (reduction); negative ions (anions) move to the positive anode and lose electrons (oxidation). Molten lead bromide gives lead at cathode, bromine at anode. Electroplating coats objects with metal this way.' },
    { keys: ['mole', 'avogadro', 'concentration'], a: 'Moles & concentration: one mole contains Avogadro’s number of particles (6.02×10²³) — a chemist’s “dozen” for atoms/molecules. Moles = mass ÷ molar mass. Concentration (mol/dm³) = moles ÷ volume (dm³): e.g. 0.5 mol in 2 dm³ is 0.25 mol/dm³. Percentage composition of a compound = (mass of element ÷ total molar mass) × 100.' },
    { keys: ['rate of reaction', 'rates of reaction', 'reaction rate', 'collision'], a: 'Rates of reaction: reactions happen when particles collide with enough energy (activation energy) and correct orientation. Faster when: concentration or pressure ↑ (more collisions), temperature ↑ (faster particles, more energetic collisions), surface area ↑ (smaller pieces), catalyst added (lower activation energy, not used up). Measure by gas produced, mass loss, or colour change over time.' },
    { keys: ['exothermic', 'endothermic'], a: 'Exothermic vs endothermic: exothermic reactions RELEASE energy to surroundings (temperature rises — combustion, neutralisation, respiration). Endothermic reactions ABSORB energy (temperature falls — melting, dissolving ammonium nitrate, photosynthesis). Energy is transferred, never created/destroyed; bond breaking needs energy, bond making releases it.' },
    { keys: ['composition of air'], a: 'Air composition: dry air is about 78% nitrogen, 21% oxygen, ~1% other gases (argon, CO₂ ~0.04%). Oxygen supports combustion/respiration; nitrogen is fairly unreactive (used to make fertilisers). Pollutants include carbon monoxide (toxic), sulfur dioxide (acid rain), nitrogen oxides (smog) and particulates (asthma).' },
    { keys: ['hard water', 'water hardness', 'purification of water'], a: 'Hard vs soft water: hard water contains dissolved calcium/magnesium salts — it forms scum with soap and scales kettles/pipes. Temporary hardness (bicarbonates) is removed by boiling; permanent hardness needs ion-exchange softeners. Purifying drinking water: screen/filter → sedimentation → chlorination (kills microbes) → sometimes ozonation/UV.' },
    { keys: ['polymer', 'plastic'], a: 'Polymers & plastics: polymers are giant molecules made of repeating units (monomers) joined in long chains. Polythene (from ethene) makes bags; PVC from chloroethene makes pipes. Properties vary: thermoplastics soften on heating (recyclable); thermosets harden permanently. Plastic waste persists for centuries — reduce, reuse, recycle responsibly.' },
    { keys: ['blast furnace', 'extraction of iron', 'making steel'], a: 'Iron extraction: haematite ore (iron oxide) is heated with coke and limestone in a blast furnace. Coke burns: C + O₂ → CO₂, and CO reduces iron oxide: Fe₂O₃ + 3CO → 2Fe + 3CO₂. Limestone (CaCO₃) removes impurities as slag (molten CaO + SiO₂). Pig iron is cast, then refined into steel (iron + small carbon %).' },
    { keys: ['gas law', 'kelvin'], a: 'Gas laws: for a fixed mass of gas — Boyle’s law: pressure × volume constant at fixed temperature (squeeze → pressure rises). Charles’s law: volume ∝ temperature (in kelvin) at fixed pressure. Pressure law: pressure ∝ temperature (kelvin). Absolute zero is 0 K = −273°C; always convert to kelvin for gas calculations.' },
    { keys: ['halogen', 'chlorine', 'bromine'], a: 'Halogens (Group 7): fluorine, chlorine, bromine, iodine — reactive non-metals becoming less reactive down the group. Chlorine is a greenish gas used to sterilise water; bromine is a red-brown liquid; iodine is a dark solid that sublimes to purple vapour. They form salts with metals (e.g. sodium chloride) and displace less reactive halogens from solutions.' },
    { keys: ['allotrope', 'diamond', 'graphite'], a: 'Carbon allotropes: same element (carbon), different structures/properties. Diamond: each carbon bonds to 4 others in a rigid giant 3D lattice — hardest natural material, insulator, used in cutting/drills. Graphite: layers of hexagonal rings slide over each other (weak forces between layers) — soft, conducts electricity (delocalised electrons), used in pencils/lubricants/electrodes.' },
    { keys: ['separation', 'chromatography', 'distillation'], a: 'Separation techniques: filtration separates insoluble solid from liquid (sand from water). Crystallisation recovers soluble solids by evaporating to saturation and cooling (salt, copper sulfate crystals). Distillation boils then condenses the vapour — separates liquids by boiling point (purifying water, ethanol). Chromatography separates components by how far they travel up paper (Rf values identify spots). Fractional distillation splits crude oil fractions.' },
    // --- Physics (expanded) ---
    { keys: ['solar system', 'planet'], a: 'Solar system: the Sun at the centre with Mercury→Neptune orbiting (gravity holds orbits). Terrestrial planets (Mercury–Mars) are rocky; gas giants (Jupiter, Saturn) are mostly hydrogen/helium; ice giants (Uranus, Neptune) are further out. Dwarf planets include Pluto. Light from the Sun takes ~8 minutes to reach Earth. Orbits are elliptical (Kepler) — nearly circular for planets.' },
    { keys: ['eclipse', 'phases of the moon', 'phase of the moon'], a: 'Moon phases & eclipses: phases cycle monthly as we see different sunlit halves of the Moon (new → crescent → half → gibbous → full). A solar eclipse: Moon passes between Sun and Earth, casting a shadow (day briefly darkens). A lunar eclipse: Earth is between Sun and Moon, Moon turns reddish in Earth’s shadow. Eclipses need perfect Sun–Earth–Moon alignment.' },
    { keys: ['season', 'earth rotation', 'axis tilt'], a: 'Seasons & rotation: Earth’s axis tilts ~23.5°, so as Earth orbits, each hemisphere points towards/away from the Sun through the year — summer when tilted towards (longer days, more direct sunlight), winter away. Earth spins once per 24h (day/night) and orbits the Sun in 365¼ days (leap years catch up). Seasons are NOT caused by distance from the Sun.' },
    { keys: ['friction', 'gravity'], a: 'Friction & gravity: friction opposes motion between surfaces (rough = more friction; lubricants/smoothness reduce it) — useful for grip/brakes, wasteful as heat. Gravity is Earth’s pull: weight = mass × gravitational field strength (W = mg, g≈10 N/kg on Earth). Mass is the amount of matter (kg, same everywhere); weight is a force (newtons, varies by planet).' },
    { keys: ['pressure'], a: 'Pressure: pressure = force ÷ area (P = F/A, in pascals) — same force over smaller area means larger pressure (sharp knives, snowshoes spread load). Fluids/gases pressure increases with depth (underwater; atmospheric pressure — air pressure — is ~100 kPa at sea level). Hydraulic systems use incompressible liquids to transmit pressure (brakes, lifts).' },
    { keys: ['density', 'buoyancy', 'upthrust'], a: 'Density & buoyancy: density = mass ÷ volume (kg/m³) — float/sink depends on density vs fluid. An object floats if its average density is less than the fluid’s. Upthrust (buoyant force) equals the weight of fluid displaced (Archimedes): submerged volume larger → upthrust larger. Ships float by displacing enough water; submarines adjust ballast tanks.' },
    { keys: ['energy store', 'kinetic energy', 'potential energy', 'conservation of energy', 'energy types'], a: 'Energy stores & conservation: energy transfers between stores — kinetic (moving), gravitational potential (height: GPE = mgh), elastic, thermal, chemical, nuclear. Energy is conserved (never created/destroyed), but useful energy dissipates to thermal surroundings. Work done = force × distance moved; power = work ÷ time (how fast energy transfers, in watts).' },
    { keys: ['work and power', 'work done'], a: 'Work & power: work done (J) = force (N) × distance moved in the force direction (d) — pushing a car 10 m with 500 N does 5000 J. Power (W) = work ÷ time: how fast work is done (a 100 W bulb transfers 100 J every second). Machines don’t reduce work needed, they redirect it (levers/pulleys trade force for distance).' },
    { keys: ['lever', 'fulcrum', 'machine'], a: 'Levers & machines: a lever turns about a fulcrum/pivot; effort × distance from fulcrum balances load × its distance (moments). Longer effort arm = less force needed. Pulleys/gears/ramped planes redirect or trade force↔distance. No machine creates energy — friction losses mean efficiency (useful out ÷ total in) is always < 100%.' },
    { keys: ['momentum'], a: 'Momentum: momentum (p) = mass × velocity (p = mv, kg·m/s) — “how hard to stop” something is. In collisions/explosions total momentum is conserved if no external forces act (equal and opposite changes). Safety features in cars (crumple zones, airbags) extend collision time, reducing stopping force for the same momentum change.' },
    { keys: ['sound', 'echo', 'loudness', 'pitch'], a: 'Sound waves: vibrations travelling as longitudinal waves through solids/liquids/gases (never vacuum). Frequency (Hz) sets pitch (high frequency = high pitch); amplitude sets loudness (decibels, dB). Echoes are reflections — SONAR and bat navigation use them; speed of sound in air ≈ 340 m/s. The Moon has no air, so no sound travels there.' },
    { keys: ['conduction', 'convection', 'radiation heat', 'thermometer'], a: 'Heat transfer: conduction through solids particle-to-particle (metals conduct best — free electrons help); convection in fluids (warm fluid rises, cool sinks — sea breezes, central heating); radiation is infrared electromagnetic waves needing no medium (Sun warming Earth). Good insulators (wool, foam) trap air. Thermometers measure temperature (usually °C); infrared thermometers sense radiation.' },
    { keys: ['melting', 'boiling', 'changes of state'], a: 'Changes of state: solids melt to liquids (melting point), liquids boil/evaporate to gases (boiling point is fixed; evaporation happens at surface at any temperature). Condensation is gas → liquid. Particles gain kinetic energy and overcome attractions — temperature stays constant during change (latent heat) while bonds break/form. Sublimation skips the liquid (dry ice → CO₂ gas).' },
    { keys: ['si unit', 'measurement'], a: 'SI units: the standard measurement system — length metre (m), mass kilogram (kg), time second (s), temperature kelvin (K), current ampere (A), amount mole (mol), luminous intensity candela. Prefixes scale them: kilo (1000×), milli (1/1000), micro (1/1,000,000). Always quote units with measurements; converting cm↔m (÷100) and g↔kg (÷1000) is a classic exam trap.' },
    { keys: ['static', 'electrostatic'], a: 'Electrostatics (static electricity): rubbing insulators transfers electrons — objects become charged (positive = lost electrons, negative = gained). Like charges repel, opposite attract. Sparks/lightning are rapid discharges. Uses: photocopiers, spray painting, electrostatic precipitators (smoke cleaning). Dangers: fuel vapour ignition — earth straps drain charge safely.' },
    { keys: ['pendulum', 'oscillat'], a: 'Oscillations & pendulums: oscillation is repeating back-and-forth motion; period (T) is time for one complete swing (seconds), frequency f = 1/T (Hz). A pendulum’s period depends on its length (longer = slower swing), barely on mass/height. Clocks, guitar strings and tides are oscillators; damping (friction) shrinks amplitude over time.' },
    { keys: ['motion equation', 'kinematic', 'suvat'], a: 'Motion equations (SUVAT): for constant acceleration, link distance (s), initial velocity (u), final velocity (v), acceleration (a) and time (t): v = u + at; s = ut + ½at²; v² = u² + 2as. Pick the equation with the quantities you know/need. Free-fall near Earth: a ≈ 10 m/s² downwards (in vacuum, feather and hammer fall together).' },
    { keys: ['states of matter', 'particle theory'], a: 'States of matter & particles (particle theory): solids have particles tightly packed in fixed positions (strong forces between them, definite shape and volume). Liquids have particles close together but able to move past each other (definite volume, take the container’s shape). Gases have particles far apart moving fast (fill the container, compressible). Heating gives particles energy to overcome attractions: melting (solid→liquid), boiling/evaporation (liquid→gas), condensation and freezing are the reverse changes.' },
    { keys: ['salts', 'salt naming', 'preparing salts'], a: 'Salts — naming & preparing: salts are ionic compounds made when acids are neutralised (hydrochloric acid gives chlorides, sulfuric acid sulfates, nitric acid nitrates). Soluble salts: titration — add acid to alkali with indicator until just neutral, evaporate to crystallisation point, cool, filter and dry crystals; or excess insoluble solid + acid, then filter. Insoluble salts: precipitation — mix two solutions, filter the solid precipitate. Always wash crystals with a little cold water.' },
    { keys: ['parts of a computer', 'computer system', 'system unit'], a: 'Parts of a computer system: the system unit (case) houses the motherboard, CPU/processor, RAM/memory and storage drives. Input devices (keyboard, mouse, microphone, scanner, camera) feed data IN; output devices (monitor/screen, printer, speakers) present results OUT; storage (SSD/HDD) keeps files permanently. A working system = hardware parts + software (operating system and applications) together.' },
    { keys: ['magnetism', 'electromagnets'], a: 'Magnetism & electromagnets: every magnet has a north and south pole — like poles repel, opposite poles attract — surrounded by a magnetic field (strongest at the poles, shown by field lines). Dropping/heating can weaken magnets. A current-carrying coil (solenoid) behaves as an electromagnet, strength set by current and turns, switching off when current stops. Uses: electric bells, relays, scrapyard cranes, MRI scanners, electric motors and generators.' },
    { keys: ['transformer'], a: 'Transformers: devices that change AC voltage using primary and secondary coils around a soft iron core. Step-up transformers increase voltage (power stations transmit at high voltage to cut current energy losses); step-down transformers reduce it (household supply, phone chargers). Ideal turns ratio: Vp/Vs = Np/Ns. They only work on alternating current, because a changing field induces the secondary voltage.' },
    { keys: ['electromagnetic spectrum', 'spectrum'], a: 'Electromagnetic spectrum: waves ordered by wavelength from long to short — radio, microwave, infrared, visible light, ultraviolet, X-rays, gamma rays. All travel at 3×10⁸ m/s in vacuum. As frequency rises, wavelength falls and energy rises. Uses: radio (communications), microwave (cooking/communications), infrared (remotes/night vision), visible (sight), ultraviolet (sterilising — but sunburn risk), X-rays (medical imaging), gamma rays (cancer treatment).' }
  ];
  function tutorAnswer(question, state, context) {
    const q = ' ' + String(question || '').toLowerCase() + ' ';
    if (!q.trim()) return 'Ask me anything — for example: “Explain photosynthesis” or “How do I remember things better?”';
    if (/\b(hi|hello|hey|namaste|vanakkam|ayubowan)\b/.test(q)) {
      const rest = q.replace(/\b(hi|hello|hey|namaste|vanakkam|ayubowan)\b/g, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
      if (rest.length <= 2) {
        const name = state && state.user && state.user.name ? ` ${state.user.name}` : '';
        return `Hello${name}! 👋 I’m your ArrowStudy tutor. Ask me to explain a topic, summarise one of your notes (try: “summarise my photosynthesis note”), or ask for study tips.`;
      }
      // greeting + a real question: fall through and answer the question
    }
    // Conversational follow-ups ("give an example of that", "explain it more simply"):
    // resolve against the previous question in this conversation.
    const isFollowUp = /(example|simpler|more simply|in simple|simple words|real-life|real life)/.test(q)
      || (/\b(that|it)\b/.test(q) && q.trim().split(/\s+/).length <= 8);
    if (isFollowUp && context && String(context).trim() && String(context).trim() !== String(question || '').trim()) {
      const resolved = tutorAnswer(context, state);
      if (resolved && !resolved.startsWith('Here are topics')) {
        const sents = sentences(resolved);
        // Pick the lesson sentence most relevant to the previous question (group lessons cover many sub-topics)
        const stopF = new Set(['what', 'does', 'did', 'tell', 'about', 'please', 'explain', 'give', 'example', 'related', 'simple', 'that', 'this', 'with', 'from', 'your', 'work', 'works', 'and', 'the', 'for', 'how', 'are', 'topic']);
        const ctxWords = String(context).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length >= 3 && !stopF.has(w));
        let best = sents[0] || resolved, bestScore = -1;
        sents.forEach(s => {
          const sl = s.toLowerCase();
          // length-weighted + 4-letter stem match (rusting~rust, prevention~prevent, theorem~theorems)
          const sc = ctxWords.reduce((a, w) => a + (sl.includes(w) || (w.length >= 5 && sl.includes(w.slice(0, 4))) ? w.length : 0), 0);
          if (sc > bestScore) { bestScore = sc; best = s; }
        });
        if (/(simpler|more simply|in simple|simple words)/.test(q))
          return `In simple words: ${best}\n\nMore detail: ${resolved}`;
        if (/example/.test(q)) {
          const ex = sents.find(s => /example/i.test(s)) || sents.find(s => /e\.g\./i.test(s));
          const exampleText = ex || best;
          return `Sure — here’s an example:\n\n${exampleText}${best !== exampleText ? '\n\nFull idea: ' + best : ''}`;
        }
        return resolved;
      }
    }
    // Search the student's own notes first when they ask about their material
    if (state && /(summar|note|my .* on|explain my)/.test(q) && state.notes && state.notes.length) {
      const words = q.replace(/[^a-z ]/g, '').split(/\s+/).filter(w => w.length > 3);
      const hit = state.notes.find(n => words.some(w => (n.title + ' ' + (n.tags || '')).toLowerCase().includes(w)))
        || state.notes.find(n => words.some(w => n.body.toLowerCase().includes(w)));
      if (hit) return `From your note “${hit.title}”:\n\n${summarizeText(hit.body, 3)}\n\nWant flashcards from this? Open Study Lab → paste the text → “Make flashcards”.`;
    }
    // Numeric solvers: give a worked answer, not just a formula
    const fmt = x => String(Math.round(x * 100) / 100);
    const pctM = q.match(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/);
    if (pctM) {
      const p = parseFloat(pctM[1]), n = parseFloat(pctM[2]);
      return `${fmt(p)}% of ${fmt(n)} = ${fmt(n)} × ${fmt(p)} ÷ 100 = ${fmt(n * p / 100)}.\n\nMethod: “% of” means multiply the number by the percentage, then divide by 100. Try: what is ${fmt(p)}% of ${fmt(n * 2)}?`;
    }
    const nums = (q.match(/\d+(?:\.\d+)?/g) || []).map(Number);
    if (/(speed|velocity)/.test(q) && nums.length >= 2 && !/acceleration/.test(q)) {
      return `Speed = distance ÷ time.\n\n${fmt(nums[0])} ÷ ${fmt(nums[1])} = ${fmt(nums[0] / nums[1])} (in whatever distance÷time units you gave, e.g. km/h).\n\nCheck units: if distance was in km and time in hours, the answer is km/h.`;
    }
    for (const k of KNOWLEDGE) if (k.keys.some(key => q.includes(key))) return k.a;
    // Flashcard search: answer from the student's own cards when they match
    if (state && state.cards && state.cards.length) {
      if (/(quiz|test me|flashcard)/.test(q) && !q.includes('what') && !q.includes('explain'))
        return `You have ${state.cards.length} flashcards. Go to Revision Centre to review them, or Exam Centre to quiz yourself — wrong answers go straight to your Mistake Bank.`;
      const stop = new Set(['what','does','did','mean','means','explain','tell','about','please','find','from','your','card','flashcard','flashcards','this','that','with','have','question','answer']);
      const words = [...new Set(q.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length >= 3 && !stop.has(w)))];
      let best = null, bestScore = 0;
      state.cards.forEach(c => {
        const front = (c.front || '').toLowerCase(), back = (c.back || '').toLowerCase();
        let score = 0;
        words.forEach(w => { if (front.includes(w)) score += 2; else if (back.includes(w)) score += 1; });
        if (score > bestScore) { bestScore = score; best = c; }
      });
      if (best && bestScore >= 2)
        return `From your flashcard “${best.front}”:\n\n${best.back}\n\nWant more practice? Open Revision Centre and flip through your deck.`;
    }
    // Keyword search inside notes as fallback knowledge source
    if (state && state.notes) {
      const words = q.replace(/[^a-z ]/g, '').split(/\s+/).filter(w => w.length > 3);
      const hit = state.notes.find(n => words.some(w => n.body.toLowerCase().includes(w)));
      if (hit) return `In your note “${hit.title}” I found:\n\n${summarizeText(hit.body, 3)}`;
    }
    return 'Here are topics I can teach right now — ask me about any of these:\n\n🧮 Maths: percentages (try “what is 25% of 200?”), fractions, algebra & quadratics, trigonometry, area & volume, probability\n🧬 Biology: photosynthesis, cells, respiration, digestion, ecosystems, the heart\n⚛️ Physics: Newton’s laws & forces, speed (try giving me distance + time), electricity, light\n🧪 Chemistry: acids & bases, pH and indicators, atoms & elements, metals & rust\n💻 ICT: CPU & computer parts, hardware vs software, input/output devices, internet safety, spreadsheets\n\nI can also summarise your notes (“summarise my … note”) and answer from your flashcards. For questions beyond these, add an optional Cloud AI key in Settings → AI Tutor.';
  }

  /* ---------------- Task deadlines (Part C) ----------------
     Tasks may have NO deadline (due === ''). Date-only deadlines compare as
     YYYY-MM-DD strings in the student's local timezone (via isoDay). */
  function normalizeDeadline(dateStr, timeStr) {
    const d = String(dateStr || '').trim(), t = String(timeStr || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { date: '', time: '' };
    const parts = d.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    if (isNaN(dt) || dt.getFullYear() !== parts[0] || dt.getMonth() !== parts[1] - 1 || dt.getDate() !== parts[2])
      return { date: '', time: '' }; // invalid calendar date -> no deadline (never block creation)
    return { date: d, time: /^\d{2}:\d{2}$/.test(t) ? t : '' };
  }
  /* Topic progress (Curriculum Hub): status stored per topic, `done` kept in
     sync for backward compatibility with syllabusProgress/analytics. */
  const TOPIC_STATUSES = ['not-started', 'learning', 'completed', 'needs-revision'];
  function topicStatus(topic) {
    if (!topic) return 'not-started';
    if (TOPIC_STATUSES.includes(topic.status)) return topic.status;
    return topic.done ? 'completed' : 'not-started';
  }
  function setTopicStatus(topic, status) {
    if (!topic || !TOPIC_STATUSES.includes(status)) return topic;
    topic.status = status;
    topic.done = status === 'completed';
    topic.lastStudied = isoDay(new Date());
    if (status === 'completed' && !topic.completedAt) topic.completedAt = topic.lastStudied;
    return topic;
  }
  function computeTopicStats(state) {
    let total = 0, completed = 0, learning = 0, notStarted = 0, needsRevision = 0, difficult = 0;
    (state.syllabus || []).forEach(u => (u.topics || []).forEach(t => {
      total++;
      const s = topicStatus(t);
      if (s === 'completed') completed++;
      else if (s === 'learning') learning++;
      else if (s === 'needs-revision') needsRevision++;
      else notStarted++;
      if (t.difficult) difficult++;
    }));
    return { total, completed, learning, notStarted, needsRevision, difficult, pct: total ? Math.round(completed / total * 100) : 0 };
  }

  function taskDeadlineStatus(task, today) {
    if (!task) return 'none';
    if (task.done) return 'completed';
    const dl = normalizeDeadline(task.due, task.dueTime);
    if (!dl.date) return 'none';
    const td = today || isoDay(new Date());
    return dl.date < td ? 'overdue' : dl.date === td ? 'due-today' : 'upcoming';
  }

  /* ---------------- Daily motivational quotes ----------------
     Pure logic only (no DOM/localStorage here): the app shell persists the
     resolved state. Authors are shown only where attribution is well
     documented; everything else is intentionally authorless. */
  const FALLBACK_QUOTES = [
    { id: 'small-things', text: 'Great things are done by a series of small things brought together.', author: 'Vincent van Gogh' },
    { id: 'getting-ahead', text: 'The secret of getting ahead is getting started.', author: '' },
    { id: 'future-today', text: 'Your future is created by what you do today.', author: '' },
    { id: 'discipline', text: 'Discipline is choosing what you want most over what you want now.', author: '' },
    { id: 'small-progress', text: 'Small progress is still progress.', author: '' },
    { id: 'process', text: 'Focus on the process, not just the result.', author: '' },
    { id: 'dream-big', text: 'Dream big. Start small. Act now.', author: '' },
    { id: 'shoulders', text: 'If I have seen further it is by standing on the shoulders of Giants.', author: 'Isaac Newton' },
    { id: 'fear-understand', text: 'Nothing in life is to be feared; it is only to be understood.', author: 'Marie Curie' },
    { id: 'cant-take-away', text: 'The beautiful thing about learning is that nobody can take it away from you.', author: 'B.B. King' },
    { id: 'education-weapon', text: 'Education is the most powerful weapon which you can use to change the world.', author: 'Nelson Mandela' },
    { id: 'accept-failure', text: "I can accept failure — everyone fails at something. But I can't accept not trying.", author: 'Michael Jordan' },
    { id: 'imagination', text: 'We suffer more often in imagination than in reality.', author: 'Seneca' },
    { id: 'never-exhausts', text: 'Learning never exhausts the mind.', author: '' }
  ];
  /* Production list comes from js/quotes-data.js (loaded before store.js in
     the browser) so quotes can be added without touching this logic. The
     built-in fallback above keeps Node tests/services self-contained. */
  const QUOTES = (typeof globalThis !== 'undefined' && Array.isArray(globalThis.SB_QUOTES) && globalThis.SB_QUOTES.length)
    ? globalThis.SB_QUOTES.slice()
    : FALLBACK_QUOTES;
  function localDateKey(d) { // local calendar day (user timezone), not UTC
    const x = d instanceof Date ? d : new Date(d);
    if (isNaN(x.getTime())) return '';
    const p = n => String(n).padStart(2, '0');
    return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate());
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function quoteForDateKey(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m || !QUOTES.length) return QUOTES[0];
    const dayNumber = Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5);
    let step = 5; // coprime with the list length: every quote appears, never twice in a row
    while (gcd(step, QUOTES.length) !== 1) step++;
    const n = QUOTES.length;
    return QUOTES[(((dayNumber * step + 7) % n) + n) % n];
  }
  function quoteStateFor(quote, rotationDate, manual) {
    return { quoteId: quote.id, text: quote.text, author: quote.author || '', category: quote.category || '', source: quote.source || '', rotationDate, manual: !!manual, updatedAt: new Date().toISOString() };
  }
  function resolveQuoteState(stored, todayKey) {
    const today = todayKey || localDateKey(new Date());
    const valid = stored && typeof stored === 'object'
      && QUOTES.some(q => q.id === stored.quoteId)
      && stored.rotationDate === today;
    if (valid) {
      const q = QUOTES.find(x => x.id === stored.quoteId);
      return quoteStateFor(q, today, !!stored.manual); // canonical text/author (self-healing)
    }
    return quoteStateFor(quoteForDateKey(today), today, false); // new day or invalid data -> scheduled quote
  }
  function nextQuote(currentId, rand) {
    const pool = QUOTES.filter(q => q.id !== currentId);
    if (!pool.length) return QUOTES[0];
    const r = typeof rand === 'function' ? rand() : Math.random();
    const i = Math.min(pool.length - 1, Math.max(0, Math.floor((isNaN(r) ? 0 : r) * pool.length)));
    return pool[i];
  }
  function manualQuoteState(current, todayKey, rand) {
    const today = todayKey || localDateKey(new Date());
    const rotationDate = current && current.rotationDate === today ? current.rotationDate : today;
    return quoteStateFor(nextQuote(current && current.quoteId, rand), rotationDate, true);
  }

  /* Cloud copy of state: strip anything that must never leave the device
     (manual Supabase URL/key fields from Settings) before syncing. */
  function sanitizeForCloud(state) {
    const c = JSON.parse(JSON.stringify(state));
    if (c.settings) { c.settings.supabaseUrl = ''; c.settings.supabaseKey = ''; c.settings.aiApiKey = ''; }
    return c;
  }

  /* ---------------- Daily Revision engine, XP, pet, achievements ----------------
     Pure logic over the synced student state (same architecture as the rest
     of the app). The question bank is injected (js/question-bank.js in the
     browser) so this logic stays testable and data stays expandable. */
  const REQUIRED_DAILY_SUBJECTS = ['Combined Mathematics', 'Physics', 'ICT'];
  const SRS_INTERVALS = [1, 3, 7, 14, 30];
  const XP_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1250, 1500, 1700, 2000, 2350, 2750, 3150, 3550, 4000];
  function ensureLearningState(state) {
    if (!state || typeof state !== 'object') return state;
    if (!state.dailyChallenges || typeof state.dailyChallenges !== 'object') state.dailyChallenges = {};
    if (!state.revisionProgress || typeof state.revisionProgress !== 'object') state.revisionProgress = {};
    if (!Array.isArray(state.revisionHistory)) state.revisionHistory = [];
    if (!state.xp || typeof state.xp !== 'object') state.xp = { total: 0, transactions: [] };
    if (!Array.isArray(state.xp.transactions)) state.xp.transactions = [];
    if (typeof state.xp.total !== 'number' || isNaN(state.xp.total)) state.xp.total = state.xp.transactions.reduce((s, t) => s + (+t.amount || 0), 0);
    if (!state.achievements || typeof state.achievements !== 'object') state.achievements = {};
    if (!('pet' in state)) state.pet = null;
    if (!state.officialProgress || typeof state.officialProgress !== 'object') state.officialProgress = {};
    if (!state.textbookProgress || typeof state.textbookProgress !== 'object') state.textbookProgress = {};
    if (!Array.isArray(state.savedResources)) state.savedResources = [];
    if (!state.tombstones || typeof state.tombstones !== 'object') state.tombstones = {};
    if (!Array.isArray(state.questionAssignments)) state.questionAssignments = [];
    if (!Array.isArray(state.streakFreezes)) state.streakFreezes = [];
    if (!Array.isArray(state.studyRooms)) state.studyRooms = [];
    if (!state.pro || typeof state.pro !== 'object') state.pro = { plan: 'free', status: 'none', activatedAt: '', method: 'manual' };
    if (!Array.isArray(state.proRequests)) state.proRequests = [];
    if (!state.dashboardLayout || typeof state.dashboardLayout !== 'object') state.dashboardLayout = {};
    if (!Array.isArray(state.dashboardLayout.order)) state.dashboardLayout.order = [];
    if (!state.dashboardLayout.hidden || typeof state.dashboardLayout.hidden !== 'object') state.dashboardLayout.hidden = {};
    if (!state.settings || typeof state.settings !== 'object') state.settings = {};
    if (!('dailyGoalMin' in state.settings)) state.settings.dailyGoalMin = 60;
    if (!('examDate' in state.settings)) state.settings.examDate = '';
    if (!('accent' in state.settings)) state.settings.accent = '';
    if (!('fontScale' in state.settings)) state.settings.fontScale = 100;
    if (!Array.isArray(state.settings.pinnedBooks)) state.settings.pinnedBooks = [];
    /* Academic profile defaults (additive; existing profiles keep their values). */
    if (!state.profile || typeof state.profile !== 'object') state.profile = { level: '', subjects: [], complete: false };
    const profDefaults = { grade: '', examYear: '', medium: '', stream: '', firstName: '', lastName: '', displayName: '', school: '', schoolVisibility: 'private', subjectIds: [], mainSubjects: [], generalEnglish: false, commonGeneralTest: false, subjectsPending: false, registrationStatus: 'not_started', subjectsConfirmed: false, needsSubjectConfirmation: false };
    Object.keys(profDefaults).forEach(k => { if (!(k in state.profile)) state.profile[k] = profDefaults[k]; });
    if (!Array.isArray(state.profile.subjects)) state.profile.subjects = [];
    return state;
  }

  /* ---------------- Academic rules (Phase C/D) ----------------
     Verified: O/L grades 9-11; A/L grades 12-13; A/L = exactly three distinct
     ordered main subjects, General English / Common General Test separate.
     Official per-stream combination matrix (Circular 2016/13 Annex 01) is NOT
     encoded here — unverified rules must never be presented as official. */
  function normalizeLevel(level) {
    const v = String(level || '').trim().toUpperCase().replace(/\s/g, '');
    if (v === 'OL' || v === 'O/L' || v === 'ORDINARYLEVEL') return 'O/L';
    if (v === 'AL' || v === 'A/L' || v === 'ADVANCEDLEVEL') return 'A/L';
    return '';
  }
  function gradesForLevel(level) {
    const l = normalizeLevel(level);
    if (l === 'O/L') return [9, 10, 11];
    if (l === 'A/L') return [12, 13];
    return [9, 10, 11, 12, 13]; // level undecided: offer all, validated on selection
  }
  function isValidGradeForLevel(level, grade) {
    const l = normalizeLevel(level);
    const g = parseInt(grade, 10);
    if (!l || isNaN(g)) return false;
    return gradesForLevel(l).includes(g);
  }

  /* ---------------- Central grade context (Phase D) ----------------
     Single source of truth: state.profile.grade ('9'..'13', '' when unset).
     gradeIncludes() is the ONLY grade-matching function in the codebase —
     no surface may hand-roll its own grade filter. Shared encodings such as
     "12-13" (A/L books verified for both grades) match both 12 and 13.
     A resource with no verified grade matches NOTHING (it belongs in the
     demoted "no verified grade" group, never silently in the selected grade). */
  function effectiveGrade(state) {
    const g = state && state.profile ? String(state.profile.grade || '').trim() : '';
    const n = parseInt(g, 10);
    if (!g || isNaN(n) || n < 9 || n > 13) return { grade: null, level: '' };
    return { grade: String(n), level: n <= 11 ? 'OL' : 'AL' };
  }
  function gradeIncludes(gradeValue, grade) {
    /* Both sides tolerate display encodings ("Grade 10", "Grades 12—13", "12-13").
       The value must carry at least one verified grade number; the query may be a
       single grade or a range — a range matches when the value includes either. */
    const toNums = v => {
      if (v === null || v === undefined || v === '') return [];
      if (typeof v === 'number') return [v];
      const s = String(v).toLowerCase().replace(/grades?/g, ' ');
      // Check for range pattern: "9-11", "12-13", etc.
      const rangeMatch = s.match(/^(\d+)\s*-\s*(\d+)$/);
      if (rangeMatch) {
        const start = Number(rangeMatch[1]);
        const end = Number(rangeMatch[2]);
        // Handle ascending ranges (9-11 => [9, 10, 11])
        if (start <= end) {
          return [...Array(end - start + 1).keys()].map(i => start + i);
        }
        // Handle descending ranges
        return [...Array(start - end + 1).keys()].map(i => start - i);
      }
      // Fallback: extract all explicit digits
      const m = s.match(/\d+/g);
      return m ? m.map(Number) : [];
    };
    const q = toNums(grade);
    if (!q.length) return false;
    const v = toNums(gradeValue);
    if (!v.length) return false; // no verified grade: match nothing
    return q.some(n => v.includes(n));
  }function gradeLabel(grade) {
    // Try direct parse first (for "10", "12", "13")
    let n = parseInt(grade, 10);
    if (!isNaN(n)) return 'Grade ' + n;
    // Extract number from display encodings like "Grades 12–13", "Grade 12", "12-13"
    const m = String(grade).match(/(\d+)/);
    if (m) return 'Grade ' + m[1];
    return '';
  }
  /* sel: array of catalogue ids in order. Provisional (undecided) is handled by
     the caller via profile.subjectsPending, not as a valid final selection. */
  function validateMainSubjectSelection(sel, level) {
    const errors = [];
    const ids = Array.isArray(sel) ? sel.map(x => String(x || '').trim()) : [];
    if (normalizeLevel(level) !== 'A/L') return { ok: true, errors };
    if (ids.length !== 3 || ids.some(x => !x)) errors.push('exactly-three');
    if (new Set(ids).size !== ids.length) errors.push('distinct');
    if (ids.includes('general-english') || ids.includes('common-general-test')) errors.push('general-not-main');
    return { ok: errors.length === 0, errors };
  }
  /* Archive a personal subject: progress/syllabus/records are preserved, the
     subject is deselected + flagged archived (never deleted). */
  function archiveSubject(state, subjectId) {
    if (!state || !Array.isArray(state.subjects)) return false;
    const s = state.subjects.find(x => x.id === subjectId);
    if (!s) return false;
    s.deselected = true; s.archived = true;
    return true;
  }
  function restoreSubject(state, subjectId) {
    if (!state || !Array.isArray(state.subjects)) return false;
    const s = state.subjects.find(x => x.id === subjectId);
    if (!s) return false;
    delete s.deselected; delete s.archived;
    return true;
  }
  /* Comprehensive archive migration for catalogue restructuring.
     Archives subjects not in the final verified catalogue, preserving ALL data:
     - original registry entry (for restoration)
     - officialProgress (official syllabus topic completion)
     - textbookProgress (textbook chapter/topic completion)
     - userNotes
     - subjectXP
     - revisionHistory
     - quizResults, sessions, exams, tasks, cards tied to the subject
     Stores under state.archivedSubjects[subjectId] for reversibility. */
  function archiveSubjectFull(state, subjectId, originalRegistryEntry) {
    if (!state || !subjectId) return false;
    // Initialize archive namespace
    if (!state.archivedSubjects) state.archivedSubjects = {};
    if (state.archivedSubjects[subjectId]) return false; // already archived

    // Collect all subject-scoped data
    const archiveRecord = {
      subjectId,
      originalRegistry: originalRegistryEntry || null,
      progress: {
        officialProgress: state.officialProgress ? (state.officialProgress[subjectId] || {}) : {},
        textbookProgress: state.textbookProgress ? (state.textbookProgress[subjectId] || {}) : {}
      },
      notes: state.notes ? state.notes.filter(n => n.subjectId === subjectId) : [],
      xp: state.xp && state.xp.bySubject ? (state.xp.bySubject[subjectId] || 0) : 0,
      revisionHistory: state.revisionHistory ? state.revisionHistory.filter(r => r.subjectId === subjectId) : [],
      quizResults: state.quizResults ? state.quizResults.filter(q => q.subjectId === subjectId) : [],
      sessions: state.sessions ? state.sessions.filter(s => s.subjectId === subjectId) : [],
      exams: state.exams ? state.exams.filter(e => e.subjectId === subjectId) : [],
      tasks: state.tasks ? state.tasks.filter(t => t.subjectId === subjectId) : [],
      cards: state.cards ? state.cards.filter(c => c.subjectId === subjectId) : [],
      syllabus: state.syllabus ? state.syllabus.filter(s => s.subjectId === subjectId) : [],
      archivedAt: new Date().toISOString(),
      archivedBy: 'feat/final-verified-catalogue'
    };

    state.archivedSubjects[subjectId] = archiveRecord;

    // Remove from active subject selection (deselect + flag)
    if (Array.isArray(state.subjects)) {
      const s = state.subjects.find(x => x.id === subjectId);
      if (s) { s.deselected = true; s.archived = true; }
    }
    // Remove from profile selections
    if (state.profile) {
      ['subjects', 'subjectIds', 'mainSubjects'].forEach(key => {
        if (Array.isArray(state.profile[key])) {
          state.profile[key] = state.profile[key].filter(id => id !== subjectId);
        }
      });
    }
    return true;
  }

  /* Restore a fully archived subject (reverses archiveSubjectFull). */
  function restoreSubjectFull(state, subjectId) {
    if (!state || !state.archivedSubjects || !state.archivedSubjects[subjectId]) return false;
    const record = state.archivedSubjects[subjectId];

    // Restore progress
    if (state.officialProgress && record.progress.officialProgress) {
      state.officialProgress[subjectId] = record.progress.officialProgress;
    }
    if (state.textbookProgress && record.progress.textbookProgress) {
      state.textbookProgress[subjectId] = record.progress.textbookProgress;
    }

    // Restore notes (replace to make roundtrip truly reversible)
    if (Array.isArray(state.notes) && record.notes.length) {
      state.notes = [...record.notes];
    }

    // Restore XP
    if (state.xp && state.xp.bySubject && record.xp) {
      state.xp.bySubject[subjectId] = record.xp;
      // Also restore total XP from transactions if needed
      if (state.xp.transactions && record.xpTransactions) {
        state.xp.transactions.push(...record.xpTransactions);
        state.xp.total = (state.xp.total || 0) + record.xpTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
      }
    }

    // Restore revision history (replace to make roundtrip truly reversible)
    if (Array.isArray(state.revisionHistory) && record.revisionHistory.length) {
      state.revisionHistory = [...record.revisionHistory];
    }

    // Restore quiz results (replace to make roundtrip truly reversible)
    if (Array.isArray(state.quizResults) && record.quizResults.length) {
      state.quizResults = [...record.quizResults];
    }

    // Restore sessions (replace to make roundtrip truly reversible)
    if (Array.isArray(state.sessions) && record.sessions.length) {
      state.sessions = [...record.sessions];
    }

    // Restore exams (replace to make roundtrip truly reversible)
    if (Array.isArray(state.exams) && record.exams.length) {
      state.exams = [...record.exams];
    }

    // Restore tasks (replace to make roundtrip truly reversible)
    if (Array.isArray(state.tasks) && record.tasks.length) {
      state.tasks = [...record.tasks];
    }

    // Restore cards (replace to make roundtrip truly reversible)
    if (Array.isArray(state.cards) && record.cards.length) {
      state.cards = [...record.cards];
    }

    // Restore syllabus (replace to make roundtrip truly reversible)
    if (Array.isArray(state.syllabus) && record.syllabus.length) {
      state.syllabus = [...record.syllabus];
    }

    // Remove from archive
    delete state.archivedSubjects[subjectId];

    // Restore active selection flag
    if (Array.isArray(state.subjects)) {
      const s = state.subjects.find(x => x.id === subjectId);
      if (s) { delete s.deselected; delete s.archived; }
    }
    return true;
  }

  /* Bulk archive subjects not in the provided allowlist (catalogue IDs).
     Returns { archived: [...], skipped: [...], errors: [...] } for reporting. */
  function archiveSubjectsNotInCatalogue(state, allowedSubjectIds, registry) {
    if (!state || !Array.isArray(allowedSubjectIds)) return { archived: [], skipped: [], errors: ['invalid-input'] };
    const allowed = new Set(allowedSubjectIds);
    const results = { archived: [], skipped: [], errors: [] };
    if (!Array.isArray(state.subjects)) return results;

    state.subjects.forEach(subj => {
      if (!subj || !subj.id) return;
      if (allowed.has(subj.id)) {
        results.skipped.push(subj.id); // already in catalogue
        return;
      }
      const regEntry = registry && registry.byId ? registry.byId[subj.id] : null;
      const ok = archiveSubjectFull(state, subj.id, regEntry);
      if (ok) results.archived.push(subj.id);
      else results.errors.push({ id: subj.id, reason: 'archive-failed' });
    });
    return results;
  }
function xpForLevel(level) {
    level = Math.max(1, Math.floor(level || 1));
    if (level <= XP_THRESHOLDS.length) return XP_THRESHOLDS[level - 1];
    let total = XP_THRESHOLDS[XP_THRESHOLDS.length - 1];
    for (let l = XP_THRESHOLDS.length + 1; l <= level; l++) total += 450 + (l - 16) * 50;
    return total;
  }
  function levelForXp(xp) {
    xp = Math.max(0, +xp || 0);
    let level = 1;
    while (xp >= xpForLevel(level + 1)) level++;
    return level;
  }
  function petStageForLevel(level) { return level >= 16 ? 'adult' : level >= 6 ? 'growing' : 'baby'; }
  function addLocalDays(key, days) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m) return localDateKey(new Date());
    return localDateKey(new Date(+m[1], +m[2] - 1, +m[3] + days));
  }
  function awardXp(state, amount, type, refId, ref) {
    ensureLearningState(state);
    amount = Math.floor(+amount || 0);
    if (!state || amount <= 0 || !refId) return { awarded: false, total: state ? state.xp.total : 0, level: levelForXp(state ? state.xp.total : 0) };
    if (state.xp.transactions.some(t => t.id === refId)) return { awarded: false, total: state.xp.total, level: levelForXp(state.xp.total) };
    state.xp.transactions.push({ id: refId, type, amount, ref: ref || '', date: localDateKey(new Date()), createdAt: new Date().toISOString() });
    state.xp.total += amount;
    return { awarded: true, total: state.xp.total, level: levelForXp(state.xp.total) };
  }
  function subjectMatchesRequired(subjectName, required) {
    const n = String(subjectName || '').toLowerCase();
    if (required === 'Combined Mathematics') return n.includes('combined mathematics') || n === 'mathematics' || n.includes('mathematics');
    if (required === 'Physics') return n.includes('physics');
    if (required === 'ICT') return n.includes('ict') || n.includes('information and communication');
    return n === String(required).toLowerCase();
  }
  function completedTopicsFor(state, required, structure) {
    const out = [];
    (state.subjects || []).filter(s => !s.deselected && subjectMatchesRequired(s.name, required)).forEach(s => {
      (state.syllabus || []).filter(u => u.subjectId === s.id).forEach(u => {
        (u.topics || []).forEach(t => {
          if (topicStatus(t) === 'completed') out.push({
            subjectId: s.id, subjectName: s.name, unitId: u.id, unitTitle: u.title,
            topicId: t.id, topicTitle: t.title,
            key: s.id + '|' + u.id + '|' + t.id
          });
        });
      });
    });
    // Verified official syllabus topics (Hub checklists) are revision-eligible too:
    // explicit Completed, or every subtopic Completed (derived). History is preserved
    // in revisionHistory even if a topic later leaves Completed.
    const struct = structure || (typeof globalThis !== 'undefined' ? globalThis.SB_OfficialSyllabus : null);
    if (struct && struct.subjects) {
      Object.keys(struct.subjects).forEach(subjectKey => {
        const ss = struct.subjects[subjectKey];
        if (!subjectMatchesRequired(ss.name, required)) return;
        (ss.units || []).forEach(u => {
          (u.topics || []).forEach(t => {
            const explicit = officialItemStatus(state, subjectKey, u.id + '/' + t.id) === 'completed';
            const derived = !!(t.subtopics && t.subtopics.length && t.subtopics.every(s2 => officialItemStatus(state, subjectKey, u.id + '/' + t.id + '/' + s2.id) === 'completed'));
            if (explicit || derived) out.push({
              subjectId: 'official:' + subjectKey, subjectName: ss.name, unitId: u.id, unitTitle: u.title,
              topicId: t.id, topicTitle: t.title,
              key: 'official|' + subjectKey + '|' + u.id + '|' + t.id
            });
          });
        });
      });
    }
    return out;
  }
  function questionMatchesTopic(question, topic) {
    const title = String(topic.topicTitle || '').toLowerCase();
    const unit = String(topic.unitTitle || '').toLowerCase();
    const hay = title + ' ' + unit;
    const kws = (question.keywords || []).map(k => String(k).toLowerCase());
    if (kws.some(k => k && hay.includes(k))) return true;
    const qt = String(question.topic || '').toLowerCase();
    return !!qt && (hay.includes(qt) || qt.includes(title));
  }
  function hash01(str) {
    let h = 5381;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return (h % 1000) / 1000;
  }
  function topicPriority(state, topic, dateKey, prevKeys) {
    const prog = state.revisionProgress[topic.key];
    let score;
    if (!prog) score = 10;
    else {
      score = 0;
      if (prog.dueDate && prog.dueDate < dateKey) score += 40;
      else if (prog.dueDate === dateKey) score += 25;
      const total = (prog.correct || 0) + (prog.wrong || 0);
      if (total >= 2) {
        const acc = prog.correct / total;
        if (acc < 0.5) score += 30; else if (acc < 0.75) score += 12;
      }
      if (prog.lastDate && prog.lastDate < addLocalDays(dateKey, -1) && prog.dueDate && prog.dueDate >= dateKey) score += 8;
      if (score === 0) score = 5;
    }
    if (prevKeys && prevKeys.has(topic.key)) score -= 6;
    return score;
  }
  /* Permanent assignment history (Phase: Smart Daily Revision). A question is
     used forever once assigned — sourced from the assignments ledger, every
     past daily slot, and revision history, so pre-upgrade assignments count too. */
  function questionFingerprint(q) {
    if (!q) return '';
    const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const ans = Array.isArray(q.options) ? String(q.options[q.answer] || '') : '';
    return norm(q.text) + '||' + norm(ans);
  }
  function usedQuestionIds(state) {
    const used = new Set();
    (state.questionAssignments || []).forEach(a => { if (a && a.questionId) used.add(a.questionId); });
    Object.values(state.dailyChallenges || {}).forEach(ch => (ch.slots || []).forEach(s => { if (s && s.questionId) used.add(s.questionId); }));
    (state.revisionHistory || []).forEach(h => { if (h && h.questionId) used.add(h.questionId); });
    return used;
  }
  function dailyEligibleSubjects(state, bank) {
    const bankSubjects = [...new Set((bank || []).map(q => q.subject).filter(Boolean))];
    const active = (state.subjects || []).filter(s => !s.deselected);
    const eligible = bankSubjects.filter(required => active.some(s => subjectMatchesRequired(s.name, required)));
    const counts = {};
    (state.questionAssignments || []).forEach(a => { if (a && a.subject) counts[a.subject] = (counts[a.subject] || 0) + 1; });
    Object.values(state.dailyChallenges || {}).forEach(ch => (ch.slots || []).forEach(s => { if (s && s.questionId && !counts[s.subject]) counts[s.subject] = (counts[s.subject] || 0) + 1; }));
    const reqOrder = s => { const i = REQUIRED_DAILY_SUBJECTS.indexOf(s); return i < 0 ? 99 : i; };
    return eligible.sort((a, b) => ((counts[a] || 0) - (counts[b] || 0)) || (reqOrder(a) - reqOrder(b)) || a.localeCompare(b));
  }
  function recordQuestionAssignments(state, challenge) {
    if (!Array.isArray(state.questionAssignments)) state.questionAssignments = [];
    (challenge.slots || []).forEach(slot => {
      if (!slot.questionId) return;
      if (!state.questionAssignments.some(a => a.questionId === slot.questionId)) {
        state.questionAssignments.push({ questionId: slot.questionId, subject: slot.subject, date: challenge.date, setId: challenge.date, status: slot.answer ? 'answered' : 'assigned', correct: slot.answer ? !!slot.answer.correct : null, answeredAt: slot.answer ? (slot.answer.answeredAt || null) : null });
      }
    });
  }
  function pickDailyQuestion(state, bank, required, dateKey, prevKeys, usedIds, usedPrints) {
    const topics = completedTopicsFor(state, required);
    if (!topics.length) return { status: 'locked', topics };
    const used = usedIds || usedQuestionIds(state);
    const prints = usedPrints || new Set([...used].map(id => { const q = (bank || []).find(x => x.id === id); return q ? questionFingerprint(q) : ''; }).filter(Boolean));
    let subjectQs = (bank || []).filter(q => q.subject === required);
    /* Central grade context (Phase E): when a grade is selected, only questions
       verified for that grade are eligible — never cross-grade items. If the
       subject has questions but none for this grade yet, say so honestly. */
    const eg = effectiveGrade(state).grade;
    if (eg) {
      const graded = subjectQs.filter(q => gradeIncludes(q.grade, eg));
      if (subjectQs.length && !graded.length) return { status: 'no-grade-questions', topics, grade: eg };
      subjectQs = graded;
    }
    const fresh = subjectQs.filter(q => !used.has(q.id) && !prints.has(questionFingerprint(q)));
    if (subjectQs.length && !fresh.length) return { status: 'exhausted', topics };
    let best = null;
    fresh.forEach(q => {
      const matched = topics.filter(t => questionMatchesTopic(q, t));
      if (!matched.length) return;
      matched.sort((a, b) => topicPriority(state, b, dateKey, prevKeys) - topicPriority(state, a, dateKey, prevKeys));
      const topic = matched[0];
      const score = topicPriority(state, topic, dateKey, prevKeys) + hash01(dateKey + ':' + q.id) * 9;
      if (!best || score > best.score) best = { score, question: q, topic };
    });
    if (!best) return { status: 'no-questions', topics };
    return { status: 'ready', question: best.question, topic: best.topic, topics };
  }
  function getOrCreateDailyChallenge(state, bank, dateKey) {
    ensureLearningState(state);
    const date = dateKey || localDateKey(new Date());
    const existing = state.dailyChallenges[date];
    /* Stable set: an existing set for this local day is returned as-is, forever.
       (Legacy sets created under the fixed-3 rule are respected too.)
       Grade exception (Phase E): a set created under a different central grade
       re-rolls under the new grade — but only while nothing has been answered,
       so recorded XP/answers are never discarded. Answered sets keep their
       creation-grade stamp. */
    const eg = effectiveGrade(state).grade || '';
    if (existing && Array.isArray(existing.slots) && existing.slots.length) {
      if ((existing.grade || '') !== eg && !existing.slots.some(s => s.answer)) delete state.dailyChallenges[date];
      else { recordQuestionAssignments(state, existing); return existing; }
    }
    const prev = state.dailyChallenges[addLocalDays(date, -1)];
    const prevKeys = new Set(((prev && prev.slots) || []).map(s => s.topicKey).filter(Boolean));
    const used = usedQuestionIds(state);
    const prints = new Set([...used].map(id => { const q = (bank || []).find(x => x.id === id); return q ? questionFingerprint(q) : ''; }).filter(Boolean));
    /* Personalized + fair: eligible subjects (active selection ∩ bank), rotated by
       fewest assignments; still a maximum of 3 slots/day. Never reuses a question:
       already-assigned ids/fingerprints are excluded, and ids are reserved in
       `used` as slots are picked so two slots can never take the same question. */
    const subjects = dailyEligibleSubjects(state, bank).slice(0, 3);
    const slots = subjects.map(required => {
      const pick = pickDailyQuestion(state, bank, required, date, prevKeys, used, prints);
      if (pick.status !== 'ready') return { subject: required, questionId: null, topicKey: null, topicTitle: null, status: pick.status, grade: pick.grade || null, answer: null };
      used.add(pick.question.id); prints.add(questionFingerprint(pick.question));
      return { subject: required, questionId: pick.question.id, topicKey: pick.topic.key, topicTitle: pick.topic.topicTitle, status: 'ready', answer: null };
    });
    const challenge = { date, grade: eg, slots, bonusAwarded: false, createdAt: new Date().toISOString() };
    state.dailyChallenges[date] = challenge;
    recordQuestionAssignments(state, challenge);
    return challenge;
  }
  function peekDailyChallenge(state, dateKey) {
    if (!state || !state.dailyChallenges) return null;
    const date = dateKey || localDateKey(new Date());
    return state.dailyChallenges[date] || null;
  }
  function answerDailyQuestion(state, bank, dateKey, required, choice, hintUsed, opts) {
    ensureLearningState(state);
    const date = dateKey || localDateKey(new Date());
    const challenge = getOrCreateDailyChallenge(state, bank, date);
    const slot = challenge.slots.find(s => s.subject === required);
    if (!slot) return { error: 'unknown-subject' };
    if (slot.answer) return { already: true, answer: slot.answer, challenge };
    const question = (bank || []).find(q => q.id === slot.questionId);
    if (!question) return { error: 'question-missing' };
    if (!Number.isInteger(choice) || choice < 0 || choice >= question.options.length) return { error: 'invalid-choice' };
    const correct = choice === question.answer;
    const xp = correct ? (hintUsed ? 7 : 10) : 0;
    slot.answer = { choice, correct, hintUsed: !!hintUsed, xp, answeredAt: new Date().toISOString() };
    if (xp > 0 && !(opts && opts.skipXp)) awardXp(state, xp, 'daily-answer', 'daily:' + date + ':' + required, slot.questionId);
    // Spaced-repetition update for the revised topic.
    const p = state.revisionProgress[slot.topicKey] || { attempts: 0, correct: 0, wrong: 0, stage: 0 };
    p.attempts++;
    if (correct) p.correct++; else p.wrong++;
    p.stage = correct ? Math.min(SRS_INTERVALS.length - 1, (p.stage || 0) + 1) : 0;
    p.interval = SRS_INTERVALS[p.stage];
    p.dueDate = addLocalDays(date, p.interval);
    p.lastDate = date;
    p.lastCorrect = correct;
    state.revisionProgress[slot.topicKey] = p;
    const histId = 'rev:' + date + ':' + required + ':' + question.id;
    if (!state.revisionHistory.some(h => h.id === histId)) {
      state.revisionHistory.push({ id: histId, date, subject: required, topicKey: slot.topicKey, topicTitle: slot.topicTitle, questionId: question.id, correct, hintUsed: !!hintUsed, xp });
    }
    recordQuestionAssignments(state, challenge);
    (state.questionAssignments || []).forEach(a => {
      if (a.questionId === question.id) { a.status = 'answered'; a.correct = correct; a.answeredAt = slot.answer.answeredAt; }
    });
    // Completion bonus (idempotent): all answered slots done -> +15 once.
    let bonus = 0;
    const answerable = challenge.slots.filter(s => s.questionId);
    if (answerable.length && answerable.every(s => s.answer) && !challenge.bonusAwarded) {
      if (opts && opts.skipXp) { bonus = 15; }
      else {
        const r = awardXp(state, 15, 'daily-complete', 'daily:' + date + ':complete', date);
        if (r.awarded) bonus = 15;
      }
      challenge.bonusAwarded = true;
    }
    const newly = checkAchievements(state);
    return { correct, xp, bonus, explanation: question.explanation, correctIndex: question.answer, challenge, newlyAchievements: newly, level: levelForXp(state.xp.total), totalXp: state.xp.total };
  }
  const PET_TYPES = ['dragon']; // Dragon is the only pet (owner decision 2026-12-30); legacy types migrate in createPet/normalize
  /* Dragon skin presets: material-name -> THREE.Color hex applied on top of
     the Blender materials (scales tint, belly tint, spine/wing tint). */
  const PET_SKINS = [
    { id: 'midnight', name: 'Midnight', scales: '#9db4d6', dark: '#5a6d8f', belly: '#d7e3f5', accent: '#16283f' },
    { id: 'emerald', name: 'Emerald', scales: '#3fae7a', dark: '#227a52', belly: '#c9f2dd', accent: '#0d3b27' },
    { id: 'crimson', name: 'Crimson', scales: '#d9534f', dark: '#9c2b28', belly: '#ffd9d4', accent: '#3d0f0e' },
    { id: 'royal', name: 'Royal Purple', scales: '#8b6fd8', dark: '#5a3fa3', belly: '#e3d9ff', accent: '#241145' },
    { id: 'golden', name: 'Golden', scales: '#e8b94a', dark: '#b98a24', belly: '#ffedb8', accent: '#4d3705' },
    { id: 'frost', name: 'Frost', scales: '#bfe9ff', dark: '#7db8dd', belly: '#ffffff', accent: '#1c4a66' },
    { id: 'rose', name: 'Rose', scales: '#f28bb4', dark: '#c95f8f', belly: '#ffd9ea', accent: '#57122f' }
  ];
  function petSkinDef(id) { return PET_SKINS.find(s => s.id === id) || PET_SKINS[0]; }
  const OUTFIT_DEFS = [
    { id: 'none', name: 'No outfit', unlockLevel: 1 },
    { id: 'school', name: 'School', unlockLevel: 1 },
    { id: 'seasonal', name: 'Seasonal scarf & earmuffs', unlockLevel: 4 },
    { id: 'scientist', name: 'Scientist', unlockLevel: 3 },
    { id: 'wizard', name: 'Wizard', unlockLevel: 5 },
    { id: 'astronaut', name: 'Astronaut', unlockLevel: 8 },
    { id: 'graduation', name: 'Graduation', unlockLevel: 10 }
  ];
  const SKILL_DEFS = [
    { id: 'dance', name: 'Happy Dance', unlockLevel: 1 },
    { id: 'jump', name: 'Excited Jump', unlockLevel: 2 },
    { id: 'study', name: 'Study Mode', unlockLevel: 3 },
    { id: 'fly', name: 'Flying', unlockLevel: 6 },
    { id: 'sparkles', name: 'Magic Sparkles', unlockLevel: 8 },
    { id: 'victory', name: 'Victory Celebration', unlockLevel: 10 },
    { id: 'aura', name: 'Special Aura', unlockLevel: 12 },
    { id: 'legendary', name: 'Legendary Animation', unlockLevel: 16 }
  ];
  const ACHIEVEMENT_DEFS = [
    { id: 'first-question', name: 'First Question', desc: 'Answer your first daily revision question.' },
    { id: 'first-perfect-day', name: 'First Perfect Day', desc: 'Get all 3 daily questions right first time.' },
    { id: 'seven-day-learner', name: 'Seven-Day Learner', desc: 'Revise on 7 different days (or reach a 7-day study streak).' },
    { id: 'subject-explorer', name: 'Subject Explorer', desc: 'Revise questions in all three daily subjects.' },
    { id: 'revision-master', name: 'Revision Master', desc: 'Complete 50 daily revision questions.' },
    { id: 'growing-together', name: 'Growing Together', desc: 'Help your pet reach the Growing stage (Level 6).' }
  ];
  function createPet(state, type, name) {
    ensureLearningState(state);
    if (state.pet) { state.pet.type = 'dragon'; return state.pet; } // legacy non-dragon pets convert, keeping name/outfit/progress
    const t = 'dragon';
    state.pet = {
      type: t,
      name: String(name || 'Buddy').trim().slice(0, 24) || 'Buddy',
      outfit: 'none',
      accessories: { glasses: false, scarf: false },
      stageSeen: 'baby',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    return state.pet;
  }
  function outfitUnlocked(state, outfitId) {
    const def = OUTFIT_DEFS.find(o => o.id === outfitId);
    if (!def) return false;
    return levelForXp(state && state.xp ? state.xp.total : 0) >= (def.unlockLevel || 1);
  }
  function checkAchievements(state) {
    ensureLearningState(state);
    const newly = [];
    const award = (id, when) => {
      if (!state.achievements[id]) { state.achievements[id] = { earnedAt: new Date().toISOString(), date: when || localDateKey(new Date()) }; newly.push(id); }
    };
    const hist = state.revisionHistory;
    if (hist.length >= 1) award('first-question');
    const perfect = Object.values(state.dailyChallenges).some(ch =>
      ch.slots && ch.slots.length === 3 && ch.slots.every(s => s.answer && s.answer.correct && !s.answer.hintUsed));
    if (perfect) award('first-perfect-day');
    const activeDays = new Set(hist.map(h => h.date)).size;
    let streak = 0;
    try { streak = computeAnalytics(state).streak || 0; } catch (e) { streak = 0; }
    if (activeDays >= 7 || streak >= 7) award('seven-day-learner');
    if (new Set(hist.map(h => h.subject)).size >= 3) award('subject-explorer');
    if (hist.length >= 50) award('revision-master');
    if (state.pet && levelForXp(state.xp.total) >= 6) award('growing-together');
    return newly;
  }
  /* Owner-requested instant unlock (Settings button): raise XP to the level
     that unlocks every outfit/skill/accessory and grant all achievement
     badges. Study data (topics, notes, tasks) is untouched. Idempotent. */
  function unlockAllAbilities(state) {
    ensureLearningState(state);
    const maxLevel = Math.max(16,
      ...OUTFIT_DEFS.map(o => o.unlockLevel || 1),
      ...SKILL_DEFS.map(s => s.unlockLevel || 1));
    const target = xpForLevel(maxLevel);
    let granted = 0;
    if (state.xp.total < target) {
      granted = target - state.xp.total;
      state.xp.transactions.push({
        id: 'owner-unlock-' + Date.now(), type: 'owner-unlock', amount: granted,
        ref: 'Unlock all abilities', date: localDateKey(new Date()), createdAt: new Date().toISOString()
      });
      state.xp.total = target;
    }
    const newlyAchievements = [];
    ACHIEVEMENT_DEFS.forEach(a => {
      if (!state.achievements[a.id]) {
        state.achievements[a.id] = { earnedAt: new Date().toISOString(), date: localDateKey(new Date()) };
        newlyAchievements.push(a.id);
      }
    });
    if (state.pet) state.pet.updatedAt = new Date().toISOString();
    return { level: levelForXp(state.xp.total), xpGranted: granted, newlyAchievements, maxLevel };
  }

  /* Official syllabus progress (Hub checklists for verified NIE structures).
     Stored per subjectKey -> itemKey(unit/topic[/subtopic]) -> record, inside the
     same synced state (persists across logout/device via cloud sync). */
  function setOfficialProgress(state, subjectKey, itemKey, status, meta) {
    ensureLearningState(state);
    if (!state || !subjectKey || !itemKey || !TOPIC_STATUSES.includes(status)) return null;
    if (!state.officialProgress[subjectKey]) state.officialProgress[subjectKey] = {};
    const prev = state.officialProgress[subjectKey][itemKey] || {};
    const today = localDateKey(new Date());
    const rec = {
      status,
      topicTitle: (meta && meta.topicTitle) || prev.topicTitle || '',
      unitTitle: (meta && meta.unitTitle) || prev.unitTitle || '',
      updatedAt: new Date().toISOString()
    };
    if (status === 'completed') rec.completedAt = prev.completedAt || today;
    state.officialProgress[subjectKey][itemKey] = rec;
    return rec;
  }
  function formatCountdown(totalSeconds) {
    const s = Math.max(0, Math.floor(+totalSeconds || 0));
    const m = Math.floor(s / 60), r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }
  /* Records a finished focus-timer session: study session entry, optional
     topic completion, +10 XP (idempotent per session id). */
  function recordFocusSession(state, opts) {
    ensureLearningState(state);
    const o = opts || {};
    const mins = Math.max(1, Math.floor(+o.minutes || 0));
    const eg = effectiveGrade(state);
    const session = {
      id: uid(), subjectId: o.personalSubjectId || o.subjectKey || '', minutes: mins,
      date: localDateKey(new Date()), topic: o.topicTitle || '', grade: (eg && eg.grade) || '', focusTimer: true
    };
    state.sessions.push(session);
    let topicMarked = false;
    if (o.markTopicComplete && o.subjectKey && o.topicKey) {
      setOfficialProgress(state, o.subjectKey, o.topicKey, 'completed', { topicTitle: o.topicTitle || '', unitTitle: o.unitTitle || '' });
      topicMarked = true;
    }
    const xp = awardXp(state, 10, 'focus-session', 'focus:' + session.id, o.topicTitle || o.subjectKey || '');
    return { session, topicMarked, xpAwarded: xp.awarded, xpTotal: state.xp.total };
  }
  /* Manual "log your work" entry (class / self study / homework / revision):
     records a study session with type + date and awards the same +10 XP as a
     finished focus session (idempotent per session id). Minutes are capped
     at 600/day-equivalent per entry (one day's work). */
  function logStudySession(state, opts) {
    ensureLearningState(state);
    const o = opts || {};
    const mins = Math.max(1, Math.min(600, Math.floor(+o.minutes || 0)));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || '') ? o.date : localDateKey(new Date());
    const eg = effectiveGrade(state);
    const kinds = ['class', 'self', 'homework', 'revision', 'focus'];
    const session = {
      id: uid(), subjectId: o.subjectId || '', minutes: mins, date,
      topic: String(o.topic || '').slice(0, 120),
      kind: kinds.includes(o.kind) ? o.kind : 'self',
      manual: true, grade: (eg && eg.grade) || ''
    };
    if (o.startTime) session.startTime = String(o.startTime).slice(0, 5);
    if (o.endTime) session.endTime = String(o.endTime).slice(0, 5);
    state.sessions.push(session);
    const xp = awardXp(state, 10, 'manual-log', 'log:' + session.id, session.topic || session.kind);
    return { session, xpAwarded: xp.awarded, xpTotal: state.xp.total, level: levelForXp(state.xp.total) };
  }
  /* ---- Pro subscriptions (owner pricing, 2026-12-30) ----
     Monthly Rs 299 · 3 Months Rs 799 · Yearly Rs 3,299 (prepaid, manual
     bank-transfer activation). Free keeps core learning unlimited.
     Legacy Rs 499 'lifetime' activations (pre-plan era) stay honoured.
     Entitlement lives in synced state; admin approval writes the same shape. */
  const PRO_PLANS = {
    monthly: { id: 'monthly', label: 'Monthly', months: 1, priceLkr: 299 },
    quarter: { id: 'quarter', label: '3 Months', months: 3, priceLkr: 799 },
    yearly: { id: 'yearly', label: 'Yearly', months: 12, priceLkr: 3299 }
  };
  const PRO_PRICE_LKR = PRO_PLANS.monthly.priceLkr; // default shown price (legacy field name)
  function proPlanDef(planId) { return PRO_PLANS[planId] || PRO_PLANS.monthly; }
  function addMonthsISO(iso, months) {
    const d = new Date(iso || Date.now());
    if (isNaN(d.getTime())) return '';
    d.setMonth(d.getMonth() + (Math.max(1, Math.floor(+months || 1))));
    return d.toISOString();
  }
  function proExpiresAt(state) {
    const p = (state && state.pro) || {};
    return p.expiresAt || '';
  }
  function proDaysLeft(state, now) {
    const ex = proExpiresAt(state);
    if (!ex) return Infinity;
    const t = new Date(ex).getTime();
    if (isNaN(t)) return Infinity;
    return Math.ceil((t - (now ? new Date(now).getTime() : Date.now())) / 864e5);
  }
  const PRO_PERKS = [
    'Unlimited study logs, tasks, notes & flashcards (free fair-use caps lifted)',
    'Auto exam study-plan rebuilt daily (Home)',
    'Extra streak freeze every month',
    'HD share-week card + custom accent colours',
    'Floating PiP focus timer over other apps (auto pop-out)',
    'Pro badge + golden avatar frame',
    'Early access to new features'
  ];
  function isPro(state) {
    const p = state && state.pro;
    if (!p || p.status !== 'active') return false;
    if (p.plan === 'lifetime') return true; // legacy Rs 499 era, honoured forever
    const ex = p.expiresAt || '';
    if (!ex) return p.plan === 'pro'; // legacy activations without expiry date
    const t = new Date(ex).getTime();
    return !isNaN(t) && t > Date.now();
  }
  function proStatus(state) {
    const p = (state && state.pro) || {};
    if (isPro(state)) return 'active';
    if (p.status === 'active') return 'expired';
    if (p.status === 'pending') return 'pending';
    if (p.status === 'rejected') return 'rejected';
    return 'free';
  }
  function submitProRequest(state, req) {
    ensureLearningState(state);
    const r = req || {};
    const plan = proPlanDef(r.plan);
    const entry = {
      id: uid(),
      plan: plan.id,
      months: plan.months,
      amount: plan.priceLkr,
      method: 'manual-bank-transfer',
      reference: String(r.reference || '').slice(0, 80),
      note: String(r.note || '').slice(0, 200),
      proofName: String(r.proofName || '').slice(0, 120),
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    state.proRequests.unshift(entry);
    const keep = {};
    if (state.pro && state.pro.expiresAt) keep.expiresAt = state.pro.expiresAt;
    if (state.pro && state.pro.plan) keep.plan = state.pro.plan;
    if (state.pro && state.pro.activatedAt) keep.activatedAt = state.pro.activatedAt;
    state.pro = Object.assign({}, keep, { status: 'pending', requestedAt: entry.createdAt, method: 'manual', pendingPlan: plan.id, pendingAmount: plan.priceLkr });
    return entry;
  }
  function activatePro(state, method, planId) {
    ensureLearningState(state);
    const plan = proPlanDef(planId || (reqPlanOf(state)) || (state.pro && state.pro.pendingPlan) || 'monthly');
    const now = new Date().toISOString();
    // Renewal extends from current expiry when still active/graceful, else from now.
    const prevExpiry = (state.pro && state.pro.expiresAt) || '';
    const base = (prevExpiry && new Date(prevExpiry).getTime() > Date.now()) ? prevExpiry : now;
    state.pro = {
      plan: plan.id, status: 'active', activatedAt: now,
      expiresAt: addMonthsISO(base, plan.months),
      method: method || 'manual', priceLkr: plan.priceLkr
    };
    if (Array.isArray(state.proRequests)) state.proRequests.forEach(r => { if (r.status === 'pending') r.status = 'approved'; });
    return state.pro;
    function reqPlanOf(st) { const r = (st.proRequests || []).find(x => x.status === 'pending'); return r ? r.plan : ''; }
  }
  /* ---- Phase 1: Command Centre widgets + recurring tasks + server entitlement ---- */
  const DASH_WIDGETS = ['focus', 'examGoal', 'logWork', 'today', 'overview', 'progress'];
  function dashboardWidgets(state) {
    ensureLearningState(state);
    const order = (state.dashboardLayout.order || []).filter(id => DASH_WIDGETS.includes(id));
    const seen = new Set(order);
    DASH_WIDGETS.forEach(id => { if (!seen.has(id)) order.push(id); });
    return order.filter(id => !state.dashboardLayout.hidden[id]);
  }
  function setDashboardLayout(state, order, hidden) {
    ensureLearningState(state);
    if (Array.isArray(order)) state.dashboardLayout.order = order.filter(id => DASH_WIDGETS.includes(id));
    if (hidden && typeof hidden === 'object') state.dashboardLayout.hidden = Object.assign({}, hidden);
    return state.dashboardLayout;
  }
  function moveDashboardWidget(state, id, dir) {
    ensureLearningState(state);
    const order = dashboardWidgets(state);
    const i = order.indexOf(id);
    const j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= order.length) return order;
    const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
    state.dashboardLayout.order = order;
    return order;
  }
  function setDashboardWidgetHidden(state, id, hidden) {
    ensureLearningState(state);
    if (!DASH_WIDGETS.includes(id)) return state.dashboardLayout.hidden;
    if (hidden) state.dashboardLayout.hidden[id] = true; else delete state.dashboardLayout.hidden[id];
    return state.dashboardLayout.hidden;
  }
  const RECUR_RULES = ['never', 'daily', 'weekly', 'monthly'];
  function nextDueDate(dateStr, rule) {
    const dl = normalizeDeadline(dateStr, '');
    if (!dl.date || !RECUR_RULES.includes(rule) || rule === 'never') return '';
    const p = dl.date.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    if (rule === 'daily') d.setDate(d.getDate() + 1);
    else if (rule === 'weekly') d.setDate(d.getDate() + 7);
    else d.setMonth(d.getMonth() + 1);
    return localDateKey(d);
  }
  function isRecurringTask(t) { return !!(t && RECUR_RULES.includes(t.recur) && t.recur !== 'never'); }
  /* Server-verified entitlement: prefer the server slip (pro_payments approved
     with a future expiry), fall back to synced state for demo/offline. */
  function isProVerified(state, serverSlips) {
    if (Array.isArray(serverSlips) && serverSlips.length) {
      const now = Date.now();
      return serverSlips.some(s => s && s.status === 'approved' && (!s.expires_at || new Date(s.expires_at).getTime() > now));
    }
    return isPro(state);
  }
  function rejectPro(state) {
    ensureLearningState(state);
    const keep = {};
    if (state.pro && state.pro.expiresAt) keep.expiresAt = state.pro.expiresAt;
    if (state.pro && state.pro.plan && state.pro.plan !== 'free') keep.plan = state.pro.plan;
    if (state.pro && state.pro.activatedAt) keep.activatedAt = state.pro.activatedAt;
    state.pro = Object.assign({}, keep, { status: 'rejected' });
    if (Array.isArray(state.proRequests)) state.proRequests.forEach(r => { if (r.status === 'pending') r.status = 'rejected'; });
    return state.pro;
  }
  /* Streak + last-7-days study stats for the Home focus-tracker.
     Counts every recorded study session (focus-timer and manual logs). */
  function focusStats(state, todayKey) {
    const today = todayKey || localDateKey(new Date());
    const byDay = {};
    (state.sessions || []).forEach(s => {
      if (!s || !s.date || !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) return;
      const rec = byDay[s.date] || (byDay[s.date] = { minutes: 0, sessions: 0 });
      rec.minutes += Math.max(0, +s.minutes || 0);
      rec.sessions += 1;
    });
    (state.streakFreezes || []).forEach(d => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return;
      const rec = byDay[d] || (byDay[d] = { minutes: 0, sessions: 0 });
      rec.frozen = true;
    });
    const isActive = d => { const r = byDay[d]; return !!(r && (r.minutes > 0 || r.frozen)); };
    const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = addLocalDays(today, -i);
      const parts = date.split('-').map(Number);
      const rec = byDay[date] || { minutes: 0, sessions: 0 };
      days.push({ date, weekday: WD[new Date(parts[0], parts[1] - 1, parts[2]).getDay()], minutes: rec.minutes, sessions: rec.sessions, frozen: !!rec.frozen, active: rec.minutes > 0 || !!rec.frozen });
    }
    const activeDays = Object.keys(byDay).filter(isActive).sort();
    let longest = 0, run = 0, prev = null;
    activeDays.forEach(d => {
      run = (prev && addLocalDays(prev, 1) === d) ? run + 1 : 1;
      if (run > longest) longest = run;
      prev = d;
    });
    let streak = 0;
    let cursor = isActive(today) ? today : addLocalDays(today, -1);
    while (isActive(cursor)) { streak++; cursor = addLocalDays(cursor, -1); }
    const inWeek = days.reduce((a, d) => a + d.minutes, 0);
    const todayRec = days[days.length - 1];
    return { days, streak, longest, todayMinutes: todayRec ? todayRec.minutes : 0, weekMinutes: inWeek, totalSessions: (state.sessions || []).length };
  }
  /* Streak freeze: one per calendar month. Counts as an active day (see
     focusStats) so a single missed day does not break the streak. */
  function streakFreezeStatus(state, todayKey) {
    ensureLearningState(state);
    const today = todayKey || localDateKey(new Date());
    const month = today.slice(0, 7);
    const usedThisMonth = (state.streakFreezes || []).filter(d => String(d).startsWith(month)).length;
    const fs = focusStats(state, today);
    const todayActive = fs.days[6] && fs.days[6].active;
    const yesterdayActive = fs.days[5] && fs.days[5].active;
    return { available: usedThisMonth === 0, usedThisMonth, atRisk: !todayActive && yesterdayActive, streak: fs.streak, today };
  }
  function useStreakFreeze(state, todayKey) {
    ensureLearningState(state);
    const today = todayKey || localDateKey(new Date());
    const st = streakFreezeStatus(state, today);
    if (!st.available) return { used: false, reason: 'monthly-limit', streak: st.streak };
    if (!st.atRisk && !(st.streak > 0)) return { used: false, reason: 'not-at-risk', streak: st.streak };
    if (state.streakFreezes.includes(today)) return { used: false, reason: 'already-frozen', streak: streakFreezeStatus(state, today).streak };
    state.streakFreezes.push(today);
    return { used: true, reason: 'frozen', streak: streakFreezeStatus(state, today).streak };
  }
  function dailyGoalStatus(state, todayKey) {
    const fs = focusStats(state, todayKey);
    const goal = Math.max(1, Math.floor(+(state.settings && state.settings.dailyGoalMin) || 60));
    return { goalMinutes: goal, todayMinutes: fs.todayMinutes, pct: Math.min(100, Math.round(fs.todayMinutes / goal * 100)), met: fs.todayMinutes >= goal };
  }
  /* Default exam dates by level + exam year: A/L -> 1 Aug, O/L -> 1 Dec
     of the exam year (owner-specified defaults, 2026-12-23). */
  function defaultExamDate(level, examYear) {
    const y = parseInt(examYear, 10);
    if (!y || y < 2000 || y > 2100) return '';
    const lv = normalizeLevel(level);
    if (lv === 'A/L') return y + '-08-01';
    if (lv === 'O/L') return y + '-12-01';
    return '';
  }
  function effectiveExamDate(state) {
    const set = (state.settings && state.settings.examDate) || '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(set)) return set;
    const prof = state.profile || {};
    const eg = effectiveGrade(state);
    const lvl = prof.level || (eg && eg.grade >= 12 ? 'A/L' : 'O/L');
    return defaultExamDate(lvl, prof.examYear);
  }
  function examCountdown(state, todayKey) {
    const today = todayKey || localDateKey(new Date());
    const exam = effectiveExamDate(state);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(exam)) return { set: false, daysLeft: null, examDate: '' };
    const a = today.split('-').map(Number), b = exam.split('-').map(Number);
    const daysLeft = Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 864e5);
    return { set: true, examDate: exam, daysLeft };
  }
  /* Auto study plan: spread unfinished official topics of the student's
     subjects evenly over the days until the exam date. Pure suggestion —
     applyExamPlan materialises them as tasks (idempotent by examPlanKey). */
  function buildExamPlan(state, structsBySlug, todayKey) {
    const cd = examCountdown(state, todayKey);
    if (!cd.set) return { ok: false, reason: 'no-exam-date', daysLeft: null, totalPending: 0, weeks: [] };
    if (cd.daysLeft < 0) return { ok: false, reason: 'exam-passed', daysLeft: cd.daysLeft, totalPending: 0, weeks: [] };
    const today = todayKey || localDateKey(new Date());
    const slugs = [...new Set([...(((state.profile || {}).subjectIds) || []), ...(state.subjects || []).map(s => s.slug).filter(Boolean)])];
    const pending = [];
    slugs.forEach(slug => {
      const st = structsBySlug && structsBySlug[slug];
      if (!st) return;
      officialLeafItems(st).forEach(lf => {
        if (officialItemStatus(state, slug, lf.key) !== 'completed') {
          pending.push({ slug, key: lf.key, title: lf.sub ? lf.topic.title + ' › ' + lf.sub.title : lf.topic.title, unitTitle: lf.unit.title });
        }
      });
    });
    const daysLeft = cd.daysLeft;
    const perDay = Math.max(1, Math.ceil(pending.length / Math.max(1, daysLeft)));
    const weeks = [];
    for (let start = 0, wi = 0; start < pending.length && wi < 52; start += perDay * 7, wi++) {
      const slice = pending.slice(start, start + perDay * 7);
      weeks.push({
        weekStart: addLocalDays(today, wi * 7),
        tasks: slice.map((p, i) => ({ slug: p.slug, key: p.key, title: p.title, unitTitle: p.unitTitle, due: addLocalDays(today, Math.min(daysLeft, wi * 7 + (i % 7))) }))
      });
    }
    return { ok: true, daysLeft, totalPending: pending.length, weeks };
  }
  function applyExamPlan(state, structsBySlug, todayKey) {
    ensureLearningState(state);
    const plan = buildExamPlan(state, structsBySlug, todayKey);
    if (!plan.ok || !plan.totalPending) return { ...plan, created: 0 };
    let created = 0;
    plan.weeks.forEach(w => w.tasks.forEach(t => {
      const key = t.slug + '|' + t.key;
      if ((state.tasks || []).some(x => x.examPlanKey === key)) return;
      const personal = (state.subjects || []).find(s => s.slug === t.slug);
      const eg = effectiveGrade(state);
      state.tasks.push({ id: uid(), title: 'Revise: ' + t.title, subjectId: personal ? personal.id : t.slug, due: t.due, priority: 'medium', done: false, createdAt: new Date().toISOString(), examPlanKey: key, grade: (eg && eg.grade) || '' });
      created++;
    }));
    return { ...plan, created };
  }
  function officialItemStatus(state, subjectKey, itemKey) {
    const sp = state && state.officialProgress && state.officialProgress[subjectKey];
    return (sp && sp[itemKey] && sp[itemKey].status) || 'not-started';
  }
  function officialLeafItems(structSubject) {
    const leaves = [];
    ((structSubject && structSubject.units) || []).forEach(u => {
      (u.topics || []).forEach(t => {
        if (t.subtopics && t.subtopics.length) t.subtopics.forEach(s => leaves.push({ unit: u, topic: t, sub: s, key: u.id + '/' + t.id + '/' + s.id }));
        else leaves.push({ unit: u, topic: t, sub: null, key: u.id + '/' + t.id });
      });
    });
    return leaves;
  }
  function officialProgressSummary(state, subjectKey, structSubject) {
    const leaves = officialLeafItems(structSubject);
    let completed = 0, inProgress = 0;
    const byUnit = {}, byTopic = {};
    leaves.forEach(lf => {
      const st = officialItemStatus(state, subjectKey, lf.key);
      if (st === 'completed') completed++; else if (st === 'learning' || st === 'needs-revision') inProgress++;
      const uk = lf.unit.id, tk = lf.topic.id;
      if (!byUnit[uk]) byUnit[uk] = { completed: 0, total: 0 };
      if (!byTopic[tk]) byTopic[tk] = { completed: 0, total: 0 };
      byUnit[uk].total++; byTopic[tk].total++;
      if (st === 'completed') { byUnit[uk].completed++; byTopic[tk].completed++; }
    });
    const total = leaves.length;
    return { completed, inProgress, remaining: total - completed - inProgress, total, pct: total ? Math.round(completed / total * 100) : 0, byUnit, byTopic };
  }
  /* Textbook progress (Hub checklists for verified textbook contents
     structures, js/textbook-curriculum.js). Deliberately a SEPARATE namespace
     from officialProgress: textbook chapters are the student-facing tracking
     layer and must never overwrite official-syllabus records (or vice versa).
     Stored per subjectKey -> leafKey -> record in the same synced state.
     Leaf keys are stable: book key + volume index + printed chapter/topic
     numbers (index fallback only where the book prints no numbers). A
     chapter with no extracted topics is itself a leaf, so flat contents
     pages still yield real, trackable progress instead of "0/0". */
  function textbookLeafItems(book) {
    const leaves = [];
    // Multi-part books can repeat printed chapter numbers across volumes, and
    // a contents page may list a "x.0" line twice; de-duplicate keys with a
    // deterministic occurrence suffix so progress can never merge two items.
    const topicKeySeen = {}, leafKeySeen = {};
    const uniq = (seen, base) => {
      seen[base] = (seen[base] || 0) + 1;
      return seen[base] > 1 ? base + '~' + seen[base] : base;
    };
    ((book && book.volumes) || []).forEach((vol, vi) => {
      (vol.chapters || []).forEach((ch, ci) => {
        const chapKey = book.key + '#' + vi + ':' + (ch.no || ('c' + ci));
        const topics = ch.topics || [];
        if (!topics.length) {
          leaves.push({ vol, chapter: ch, topic: null, sub: null, key: uniq(leafKeySeen, chapKey), chapKey, topicKey: null, volIdx: vi, chapIdx: ci });
          return;
        }
        topics.forEach((t, ti) => {
          const topicKey = uniq(topicKeySeen, chapKey + '/' + (t.no || ('t' + ti)));
          if (t.subtopics && t.subtopics.length) {
            t.subtopics.forEach((s, si) => leaves.push({ vol, chapter: ch, topic: t, sub: s, key: uniq(leafKeySeen, topicKey + '/' + (s.no || ('s' + si))), chapKey, topicKey, volIdx: vi, chapIdx: ci }));
          } else {
            leaves.push({ vol, chapter: ch, topic: t, sub: null, key: uniq(leafKeySeen, topicKey), chapKey, topicKey, volIdx: vi, chapIdx: ci });
          }
        });
      });
    });
    return leaves;
  }
  function setTextbookProgress(state, subjectKey, leafKey, status, meta) {
    ensureLearningState(state);
    if (!state || !subjectKey || !leafKey || !TOPIC_STATUSES.includes(status)) return null;
    if (!state.textbookProgress[subjectKey]) state.textbookProgress[subjectKey] = {};
    const prev = state.textbookProgress[subjectKey][leafKey] || {};
    const today = localDateKey(new Date());
    const rec = {
      status,
      topicTitle: (meta && meta.topicTitle) || prev.topicTitle || '',
      chapterTitle: (meta && meta.chapterTitle) || prev.chapterTitle || '',
      bookTitle: (meta && meta.bookTitle) || prev.bookTitle || '',
      updatedAt: new Date().toISOString()
    };
    if (status === 'completed') rec.completedAt = prev.completedAt || today;
    state.textbookProgress[subjectKey][leafKey] = rec;
    return rec;
  }
  function textbookItemStatus(state, subjectKey, leafKey) {
    const sp = state && state.textbookProgress && state.textbookProgress[subjectKey];
    return (sp && sp[leafKey] && sp[leafKey].status) || 'not-started';
  }
  function textbookBookSummary(state, subjectKey, book) {
    const leaves = textbookLeafItems(book);
    let completed = 0, inProgress = 0;
    const byChapter = {};
    leaves.forEach(lf => {
      const st = textbookItemStatus(state, subjectKey, lf.key);
      if (st === 'completed') completed++; else if (st === 'learning' || st === 'needs-revision') inProgress++;
      const ck = lf.volIdx + ':' + lf.chapIdx;
      if (!byChapter[ck]) byChapter[ck] = { completed: 0, total: 0 };
      byChapter[ck].total++;
      if (st === 'completed') byChapter[ck].completed++;
    });
    const total = leaves.length;
    return { completed, inProgress, remaining: total - completed - inProgress, total, pct: total ? Math.round(completed / total * 100) : 0, byChapter };
  }
  function textbookProgressSummary(state, subjectKey, books) {
    let completed = 0, inProgress = 0, total = 0;
    (books || []).filter(b => b && b.status === 'extracted').forEach(b => {
      const s = textbookBookSummary(state, subjectKey, b);
      completed += s.completed; inProgress += s.inProgress; total += s.total;
    });
    return { completed, inProgress, remaining: total - completed - inProgress, total, pct: total ? Math.round(completed / total * 100) : 0 };
  }
  /* Personal-topic progress for ONE personal subject (Hub cards/detail).
     Distinct from official progress: never merged into it, never double-counted. */
  function personalProgressFor(state, personalSubjectId) {
    let completed = 0, inProgress = 0, total = 0;
    (state.syllabus || []).filter(u => !personalSubjectId || u.subjectId === personalSubjectId).forEach(u =>
      (u.topics || []).forEach(t => {
        total++;
        const s = topicStatus(t);
        if (s === 'completed') completed++;
        else if (s === 'learning' || s === 'needs-revision') inProgress++;
      }));
    return { completed, inProgress, remaining: total - completed - inProgress, total, pct: total ? Math.round(completed / total * 100) : 0 };
  }
  /* Combined per-subject progress for display (Curriculum Hub, dashboard,
     Android widgets). Headline rule: the OFFICIAL syllabus summary is the
     headline whenever a verified structure exists for the subject, because
     that is the syllabus the student is actually tracking there. Personal
     topics are reported separately alongside it. When there is no official
     structure, the personal topics are the headline. This never invents or
     alters progress — it only chooses which stored count to display first,
     and personal data stays untouched. `showPersonalFraction` is false when
     the student has added no personal topics, so UIs never render a
     misleading "0/0" next to real official progress. Pure + testable. */
  function subjectProgressSummary(state, subjectKey, structSubject, personalSubjectId) {
    const official = structSubject ? officialProgressSummary(state, subjectKey, structSubject) : null;
    const personal = personalProgressFor(state, personalSubjectId);
    const hasOfficial = !!(official && official.total > 0);
    const headline = hasOfficial
      ? { source: 'official', pct: official.pct, completed: official.completed, inProgress: official.inProgress, remaining: official.remaining, total: official.total }
      : { source: 'personal', pct: personal.pct, completed: personal.completed, inProgress: personal.inProgress, remaining: personal.remaining, total: personal.total };
    return { official, personal, headline, hasOfficial, showPersonalFraction: personal.total > 0 };
  }
  /* Catalogue-name matching for syllabus sync: a personal subject links to a
     Curriculum Hub catalogue entry by slug when present, otherwise by its
     name in English, Sinhala, or Tamil (case/whitespace-insensitive). Pure. */
  function normalizeSubjectName(s) {
    return String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ');
  }
  function matchCatalogueSubject(name, catalogue) {
    const n = normalizeSubjectName(name);
    if (!n || !Array.isArray(catalogue)) return null;
    return catalogue.find(c => normalizeSubjectName(c.name) === n)
      || catalogue.find(c => normalizeSubjectName(c.si) === n)
      || catalogue.find(c => normalizeSubjectName(c.ta) === n)
      || null;
  }
  /* Sanitized display snapshot for the Android home-screen widgets.
     Built from the SAME state/logic the web UI shows (today's tasks by the
     existing deadline rules, daily status by peek — never generating a
     challenge, progress by subjectProgressSummary). Contains NO tokens, NO
     question text/options/answers and NO XP-awarding power: the native side
     can only display it. Pure + testable; opts.catIdForSubject maps a
     personal subject to its catalogue id, opts.officialSubjects is the
     SB_OfficialSyllabus.subjects map, opts.xp overrides with server XP. */
  function buildWidgetSnapshot(state, opts) {
    opts = opts || {};
    const today = opts.today || localDateKey(new Date());
    const subjName = id => { const s = (state.subjects || []).find(x => x.id === id); return s ? s.name : 'General'; };
    const dueOf = tk => normalizeDeadline(tk.due, tk.dueTime).date;
    const todays = (state.tasks || []).filter(tk => tk && dueOf(tk) && dueOf(tk) <= today);
    todays.sort((a, b) => {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      return String(dueOf(a)).localeCompare(String(dueOf(b)));
    });
    const tasks = todays.slice(0, 12).map(tk => ({ id: tk.id, title: tk.title, subject: subjName(tk.subjectId), done: !!tk.done, due: dueOf(tk) }));
    const tasksDone = todays.filter(tk => tk.done).length;
    let daily = [], dailyAnswered = 0;
    try {
      const ch = peekDailyChallenge(state, today);
      if (ch && Array.isArray(ch.slots)) {
        daily = ch.slots.map(s => ({
          subject: s.subject,
          topic: s.topicTitle || '',
          status: s.answer ? 'answered' : (s.status === 'locked' || s.status === 'no-questions' ? s.status : 'ready')
        }));
        dailyAnswered = ch.slots.filter(s => s.answer).length;
      }
    } catch (e) { daily = []; dailyAnswered = 0; }
    const catIdFor = s => (typeof opts.catIdForSubject === 'function') ? opts.catIdForSubject(s) : null;
    const structFor = catId => (opts.officialSubjects && catId) ? opts.officialSubjects[catId] : null;
    const subjectRows = (state.subjects || []).filter(s => !s.deselected).slice(0, 6).map(s => {
      const catId = catIdFor(s);
      const prog = subjectProgressSummary(state, catId || '', structFor(catId), s.id);
      return { name: s.name, pct: prog.headline.pct, completed: prog.headline.completed, total: prog.headline.total };
    });
    let prog = personalProgressFor(state, null);
    if (!prog.total) {
      let oc = 0, ot = 0;
      (state.subjects || []).filter(s => !s.deselected).forEach(s => {
        const catId = catIdFor(s), struct = structFor(catId);
        if (!catId || !struct) return;
        const sum = officialProgressSummary(state, catId, struct);
        oc += sum.completed; ot += sum.total;
      });
      if (ot > 0) prog = { completed: oc, inProgress: 0, remaining: ot - oc, total: ot, pct: Math.round(oc / ot * 100) };
    }
    let streak = 0;
    try { streak = computeAnalytics(state).streak || 0; } catch (e) { streak = 0; }
    return {
      hasUser: !!(state.user && state.user.email),
      syncState: 'synced',
      lastSync: opts.lastSync || Date.now(),
      hideQuestions: opts.hideQuestions !== undefined ? !!opts.hideQuestions : !(state.settings && state.settings.widgetHideQuestions === false),
      tasks, tasksTotal: todays.length, tasksDone,
      daily, dailyAnswered, dailyTotal: daily.length,
      progress: {
        pct: prog.pct, completed: prog.completed, total: prog.total,
        xp: opts.xp !== undefined && opts.xp !== null ? opts.xp : ((state.xp || {}).total || 0),
        streak, subjects: subjectRows
      }
    };
  }
  function mondayOfWeekKey(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m) return localDateKey(new Date());
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    const offset = (d.getDay() + 6) % 7; // Monday = 0
    return addLocalDays(key, -offset);
  }
  function claimWeeklyBonus(state, dateKey) {
    ensureLearningState(state);
    const date = dateKey || localDateKey(new Date());
    const weekStart = mondayOfWeekKey(date);
    const weekEnd = addLocalDays(weekStart, 6);
    const days = new Set(Object.values(state.dailyChallenges)
      .filter(ch => ch.date >= weekStart && ch.date <= weekEnd && ch.bonusAwarded)
      .map(ch => ch.date));
    if (days.size < 5) return { awarded: false, reason: 'need-5-completed-days', count: days.size, weekStart };
    const r = awardXp(state, 25, 'weekly-complete', 'weekly:' + weekStart, weekStart);
    return Object.assign({}, r, { count: days.size, weekStart });
  }
  const MILESTONES = { 'topics-10': 10, 'topics-25': 25, 'topics-50': 50 };
  function countCompletedTopics(state) {
    let n = 0;
    (state.syllabus || []).forEach(u => (u.topics || []).forEach(t => { if (topicStatus(t) === 'completed') n++; }));
    return n;
  }
  function claimMilestoneBonus(state, milestoneId) {
    ensureLearningState(state);
    const threshold = MILESTONES[milestoneId];
    if (!threshold) return { awarded: false, reason: 'unknown-milestone' };
    const count = countCompletedTopics(state);
    if (count < threshold) return { awarded: false, reason: 'not-enough-topics', count, threshold };
    const r = awardXp(state, 30, 'syllabus-milestone', 'milestone:' + milestoneId, milestoneId);
    return Object.assign({}, r, { count, threshold });
  }

  /* Cloud-state merge: whole-document last-write-wins used to lose edits made
     in another session. Merging is per-collection and conservative:
     - officialProgress: per item, the record with the later updatedAt wins
       (same-day ties keep the local/current change);
     - personal syllabus: union of units/topics by id, later lastStudied wins;
     - subjects: union by id (local fields win on conflict);
     - daily challenges: union by date, answered slots win per subject;
     - revision history/progress: union by id/key, never erases attempts;
     - XP: transaction union by id, total = max (XP never decreases);
     - pet/achievements: pet from the side that has one (newer updatedAt wins
       when both), achievements union by id;
     - notes/tasks/cards/exams/mistakes/sessions: union by id, local wins;
     - settings/profile/user: local (current device) wins. */
  function mergeCloudStates(local, remote) {
    if (!local) return remote;
    if (!remote) return local;
    const out = Object.assign({}, local);
    const later = (a, b) => (b || '') > (a || '');
    // officialProgress
    const off = {};
    const offKeys = new Set([...Object.keys(local.officialProgress || {}), ...Object.keys(remote.officialProgress || {})]);
    offKeys.forEach(sk => {
      const L = local.officialProgress[sk] || {}, R = remote.officialProgress[sk] || {};
      const merged = Object.assign({}, R);
      Object.keys(L).forEach(k => {
        if (!merged[k] || (L[k].updatedAt || '') >= (merged[k].updatedAt || '')) merged[k] = L[k];
      });
      off[sk] = merged;
    });
    out.officialProgress = off;
    // textbookProgress (same per-item later-updatedAt-wins merge)
    const tbk = {};
    const tbkKeys = new Set([...Object.keys(local.textbookProgress || {}), ...Object.keys(remote.textbookProgress || {})]);
    tbkKeys.forEach(sk => {
      const L = local.textbookProgress[sk] || {}, R = remote.textbookProgress[sk] || {};
      const mergedTb = Object.assign({}, R);
      Object.keys(L).forEach(k => {
        if (!mergedTb[k] || (L[k].updatedAt || '') >= (mergedTb[k].updatedAt || '')) mergedTb[k] = L[k];
      });
      tbk[sk] = mergedTb;
    });
    out.textbookProgress = tbk;
    // subjects union by id
    const subjById = {};
    (remote.subjects || []).forEach(s => { subjById[s.id] = s; });
    (local.subjects || []).forEach(s => { subjById[s.id] = s; });
    out.subjects = Object.values(subjById);
    // syllabus union by unit/topic id, later lastStudied wins per topic
    const unitMap = new Map();
    (remote.syllabus || []).forEach(u => unitMap.set(u.id, JSON.parse(JSON.stringify(u))));
    (local.syllabus || []).forEach(u => {
      if (!unitMap.has(u.id)) { unitMap.set(u.id, JSON.parse(JSON.stringify(u))); return; }
      const cur = unitMap.get(u.id);
      const tmap = new Map((cur.topics || []).map(t => [t.id, t]));
      (u.topics || []).forEach(t => {
        const ex = tmap.get(t.id);
        if (!ex || later(ex.lastStudied || '', t.lastStudied || '')) tmap.set(t.id, JSON.parse(JSON.stringify(t)));
      });
      cur.topics = [...tmap.values()];
      if (u.title) cur.title = u.title;
      if (u.subjectId) cur.subjectId = u.subjectId;
    });
    out.syllabus = [...unitMap.values()];
    // daily challenges: union by date; answered slots win
    const chMap = {};
    [remote, local].forEach(src => {
      Object.entries(src.dailyChallenges || {}).forEach(([d, ch]) => {
        if (!chMap[d]) { chMap[d] = JSON.parse(JSON.stringify(ch)); return; }
        const cur = chMap[d];
        const slotMap = new Map((cur.slots || []).map(s => [s.subject, s]));
        (ch.slots || []).forEach(s => {
          const ex = slotMap.get(s.subject);
          if (!ex || (!ex.answer && s.answer)) slotMap.set(s.subject, s);
        });
        cur.slots = [...slotMap.values()];
        cur.bonusAwarded = !!(cur.bonusAwarded || ch.bonusAwarded);
      });
    });
    out.dailyChallenges = chMap;
    // revision progress: later lastDate wins per key
    const rp = Object.assign({}, remote.revisionProgress || {});
    Object.entries(local.revisionProgress || {}).forEach(([k, v]) => {
      if (!rp[k] || later(rp[k].lastDate || '', v.lastDate || '')) rp[k] = v;
    });
    out.revisionProgress = rp;
    // revision history + generic id arrays: union by id (local wins)
    const unionById = (rArr, lArr) => {
      const m = new Map();
      (rArr || []).forEach(x => { if (x && x.id) m.set(x.id, x); });
      (lArr || []).forEach(x => { if (x && x.id) m.set(x.id, x); });
      const rest = [...(rArr || []), ...(lArr || [])].filter(x => x && !x.id);
      return [...m.values(), ...rest];
    };
    out.revisionHistory = unionById(remote.revisionHistory, local.revisionHistory);
    ['tasks', 'notes', 'cards', 'exams', 'mistakes', 'sessions', 'quizResults'].forEach(k => { out[k] = unionById(remote[k], local[k]); });
    // XP: union transactions, total never decreases
    const txMap = new Map();
    ((remote.xp || {}).transactions || []).forEach(t => { if (t && t.id) txMap.set(t.id, t); });
    ((local.xp || {}).transactions || []).forEach(t => { if (t && t.id) txMap.set(t.id, t); });
    out.xp = {
      total: Math.max(+((local.xp || {}).total || 0), +((remote.xp || {}).total || 0)),
      transactions: [...txMap.values()]
    };
    // achievements union (earliest earnedAt kept per id)
    const ach = {};
    [remote.achievements || {}, local.achievements || {}].forEach(src => {
      Object.entries(src).forEach(([k, v]) => {
        if (!ach[k] || (v.earnedAt || '') < (ach[k].earnedAt || '')) ach[k] = v;
      });
    });
    out.achievements = ach;
    // pet: one-sided wins; both -> newer updatedAt (fallback local)
    if (!local.pet && remote.pet) out.pet = remote.pet;
    else if (local.pet && remote.pet) out.pet = later(local.pet.updatedAt || '', remote.pet.updatedAt || '') ? remote.pet : local.pet;
    else out.pet = local.pet || null;
    /* Tombstones (Phase R3): deletions recorded per collection survive merges,
       so a stale device cannot resurrect deleted records. Additive/back-compatible:
       states without tombstones behave exactly as before. Later deletion wins. */
    const tomb = {};
    [remote.tombstones, local.tombstones].forEach(src => {
      Object.entries(src || {}).forEach(([coll, ids]) => {
        tomb[coll] = tomb[coll] || {};
        Object.entries(ids || {}).forEach(([rid, at]) => {
          if (!tomb[coll][rid] || at > tomb[coll][rid]) tomb[coll][rid] = at;
        });
      });
    });
    out.tombstones = tomb;
    const notDeleted = (coll, arr) => (arr || []).filter(x => x && x.id && !(tomb[coll] || {})[x.id]);
    ['tasks', 'notes', 'cards', 'exams', 'mistakes', 'sessions', 'quizResults'].forEach(k => { out[k] = notDeleted(k, out[k]); });
    out.syllabus = (out.syllabus || [])
      .filter(u => !(tomb.syllabus || {})[u.id])
      .map(u => Object.assign({}, u, { topics: (u.topics || []).filter(tp => !(tomb.topics || {})[tp.id]) }));
    /* Saved resources: union by key, later savedAt wins; a removal tombstone
       newer than the save wins over a stale copy. */
    const savedMap = new Map();
    [remote.savedResources, local.savedResources].forEach(arr => (arr || []).forEach(x => {
      if (!x || !x.key) return;
      const ex = savedMap.get(x.key);
      if (!ex || (x.savedAt || '') >= (ex.savedAt || '')) savedMap.set(x.key, x);
    }));
    out.savedResources = [...savedMap.values()].filter(x => {
      const delAt = (tomb.savedResources || {})[x.key];
      return !delAt || delAt < (x.savedAt || '');
    });
    return out;
  }

  /* Record a deletion tombstone (Phase R3). `at` injectable for tests. */
  function recordTombstone(state, collection, id, at) {
    if (!state || !collection || !id) return false;
    if (!state.tombstones || typeof state.tombstones !== 'object') state.tombstones = {};
    if (!state.tombstones[collection] || typeof state.tombstones[collection] !== 'object') state.tombstones[collection] = {};
    state.tombstones[collection][id] = at || new Date().toISOString();
    return true;
  }

  /* ---------------- Cloud-read safety (Phase C0) ----------------
     Tri-state initial fetch: 'data' (record exists) | 'empty' (confirmed no
     record) | 'error' (inconclusive: network/timeout/auth/permission/server/
     malformed). An error must NEVER be treated as empty: cloud writes stay
     blocked (ready:false) until a conclusive read resolves the account. */
  function resolveInitialCloudState(opts) {
    const o = opts || {};
    if (o.fetchStatus === 'data' && o.remoteState) {
      return {
        initial: o.localState ? mergeCloudStates(o.localState, o.remoteState) : o.remoteState,
        baseSyncedAt: o.remoteUpdatedAt || null, ready: true, verifiedEmpty: false, degraded: false
      };
    }
    if (o.fetchStatus === 'empty') {
      return { initial: o.localState || o.blankState, baseSyncedAt: null, ready: true, verifiedEmpty: true, degraded: false };
    }
    return { initial: o.localState || o.blankState, baseSyncedAt: null, ready: false, verifiedEmpty: false, degraded: true };
  }
  const canPushCloud = sync => !!(sync && sync.ready);
  /* A captured response is stale if the account session changed since it was requested. */
  function isStaleCloudResponse(captured, current) {
    return !captured || !current || captured.seq !== current.seq || captured.userId !== current.userId;
  }
  /* Single-flight: concurrent calls share the in-flight promise; no parallel executions. */
  function singleFlight(fn) {
    let inFlight = null;
    return function () {
      if (inFlight) return inFlight;
      const args = arguments;
      inFlight = (async () => fn.apply(null, args))();
      const clear = () => { inFlight = null; };
      inFlight.then(clear, clear);
      return inFlight;
    };
  }

  /* Saved library resources (Phase: Library). Stored inside the existing
     state document, so they persist locally and sync via study_state like
     everything else. Item: {key:'textbook:<id>'|'document:<id>', kind, id,
     title, subject, file, sourceUrl, savedAt}. */
  function toggleSavedResource(state, item) {
    if (!state || !item || !item.key) return false;
    if (!Array.isArray(state.savedResources)) state.savedResources = [];
    const i = state.savedResources.findIndex(x => x.key === item.key);
    if (i >= 0) { state.savedResources.splice(i, 1); recordTombstone(state, 'savedResources', item.key); return false; }
    if (state.tombstones && state.tombstones.savedResources) delete state.tombstones.savedResources[item.key];
    state.savedResources.push(Object.assign({}, item));
    return true;
  }
  const isSavedResource = (state, key) => !!(state && Array.isArray(state.savedResources) && state.savedResources.some(x => x.key === key));

  /* ---------------- Automatic revision -> flashcard (Phase: Revision Flashcards) ---------------- */
  function shortNoteFromExplanation(expl) {
    if (!expl) return '';
    const s = String(expl).trim().replace(/\s+/g, ' ');
    const sentences = s.split(/(?<=[.!?])\s+/).filter(Boolean);
    const take = (sentences.length ? sentences.slice(0, 2).join(' ') : s);
    return take.length > 240 ? take.slice(0, 237).trimEnd() + '…' : take;
  }
  function resolveSubjectIdForRevision(state, subjectName) {
    if (!state || !subjectName) return '';
    const subs = state.subjects || [];
    const byName = subs.find(s => String(s.name || '').toLowerCase() === String(subjectName).toLowerCase());
    if (byName) return byName.id;
    const slugMap = { 'combined mathematics': 'combined-mathematics', 'physics': 'physics', 'ict': 'ict-al' };
    const slug = slugMap[String(subjectName).toLowerCase()];
    if (slug) { const bySlug = subs.find(s => s.slug === slug); if (bySlug) return bySlug.id; }
    const partial = subs.find(s => String(subjectName).toLowerCase().includes(String(s.name || '').toLowerCase()) && s.name);
    return partial ? partial.id : '';
  }
  /* Create-or-update the flashcard generated from a completed revision question.
     Dedupe key: revisionQuestionId, falling back to normalised front text.
     Existing SRS history (reps/ease/schedule) is preserved on update; an
     incorrect answer additionally drops the card to due-now with lapses+1. */
  function ensureRevisionFlashcard(state, info) {
    if (!state || !info) return null;
    if (!Array.isArray(state.cards)) state.cards = [];
    const front = String(info.front || '').trim();
    const back = String(info.back || '').trim();
    if (!front || !back) return null;
    const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const nowISO = info.nowISO || new Date().toISOString();
    const dateKey = info.dateKey || String(nowISO).slice(0, 10);
    const correct = !!info.correct;
    const note = shortNoteFromExplanation(info.explanation || info.note || '');
    let card = (info.questionId && state.cards.find(c => c.revisionQuestionId === info.questionId))
      || state.cards.find(c => c.source === 'revision' && norm(c.front) === norm(front));
    if (card) {
      card.back = back;
      if (note) card.note = note;
      if (info.topicTitle && !card.topic) card.topic = info.topicTitle;
      if (!card.revisionDate) card.revisionDate = dateKey;
      if (info.questionId && !card.revisionQuestionId) card.revisionQuestionId = info.questionId;
      card.lastResult = correct ? 'correct' : 'incorrect';
      card.lastRevised = dateKey;
      if (!correct) { card.dueAt = nowISO; card.lapses = (card.lapses || 0) + 1; card.interval = 0; }
      return { card, created: false };
    }
    card = {
      id: uid(), front, back, note,
      subjectId: info.subjectId || resolveSubjectIdForRevision(state, info.subjectName),
      topic: info.topicTitle || '', source: 'revision',
      revisionQuestionId: info.questionId || '', revisionSubject: info.subjectName || '',
      lastResult: correct ? 'correct' : 'incorrect', lastRevised: dateKey, revisionDate: dateKey,
      reps: 0, lapses: correct ? 0 : 1, interval: 0, ease: 250,
      dueAt: correct ? addDaysISO(new Date(nowISO), 1) : nowISO
    };
    state.cards.push(card);
    return { card, created: true };
  }

  /* ---------------- Export / import ---------------- */
  const exportJSON = state => JSON.stringify(state, null, 2);
  function importJSON(json) {
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.subjects)) throw new Error('Invalid ArrowStudy backup file.');
    return Object.assign(blankState(parsed.user), parsed, { version: 1 });
  }

  return { uid, isoDay, hashPassword, validEmail, blankState, defaultSubjects, ensureDefaultSubjects, seedDemo, srsGrade, isDue,
           syllabusProgress, computeAnalytics, generateQuiz, sentences, summarizeText,
           makeFlashcardsFromText, tutorAnswer, normalizeDeadline, taskDeadlineStatus, topicStatus, setTopicStatus, computeTopicStats, sanitizeForCloud, exportJSON, importJSON,
           QUOTES, localDateKey, quoteForDateKey, resolveQuoteState, nextQuote, manualQuoteState,
           REQUIRED_DAILY_SUBJECTS, SRS_INTERVALS, ensureLearningState, xpForLevel, levelForXp, petStageForLevel,
           awardXp, addLocalDays, completedTopicsFor, getOrCreateDailyChallenge, peekDailyChallenge, answerDailyQuestion,
           PET_TYPES, PET_SKINS, petSkinDef, OUTFIT_DEFS, SKILL_DEFS, ACHIEVEMENT_DEFS, createPet, outfitUnlocked, checkAchievements, unlockAllAbilities,
           mondayOfWeekKey, claimWeeklyBonus, claimMilestoneBonus, countCompletedTopics, MILESTONES,
           setOfficialProgress, formatCountdown, recordFocusSession, logStudySession, PRO_PRICE_LKR, PRO_PLANS, proPlanDef, addMonthsISO, proExpiresAt, proDaysLeft, PRO_PERKS, DASH_WIDGETS, dashboardWidgets, setDashboardLayout, moveDashboardWidget, setDashboardWidgetHidden, RECUR_RULES, nextDueDate, isRecurringTask, isProVerified, isPro, proStatus, submitProRequest, activatePro, rejectPro, focusStats, streakFreezeStatus, useStreakFreeze, dailyGoalStatus, defaultExamDate, effectiveExamDate, examCountdown, buildExamPlan, applyExamPlan, officialItemStatus, officialLeafItems, officialProgressSummary, personalProgressFor, subjectProgressSummary, normalizeSubjectName, matchCatalogueSubject, buildWidgetSnapshot, mergeCloudStates,
           setTextbookProgress, textbookItemStatus, textbookLeafItems, textbookBookSummary, textbookProgressSummary,
           resolveInitialCloudState, canPushCloud, isStaleCloudResponse, singleFlight,
           normalizeLevel, gradesForLevel, isValidGradeForLevel, effectiveGrade, gradeIncludes, gradeLabel, validateMainSubjectSelection, archiveSubject, restoreSubject, archiveSubjectFull, restoreSubjectFull, archiveSubjectsNotInCatalogue,
           toggleSavedResource, isSavedResource, recordTombstone,
           shortNoteFromExplanation, resolveSubjectIdForRevision, ensureRevisionFlashcard,
           questionFingerprint, usedQuestionIds, dailyEligibleSubjects, recordQuestionAssignments };
});
