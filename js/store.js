/* StudyX core logic — pure, testable, dependency-free.
   UMD: works in the browser (window.StudyCore) and in Node (module.exports) for tests.
   NOTE: hashPassword is a simple local demo hash, NOT real security.
   Real auth must use Supabase Auth (see backend/schema.sql + BLOCKERS.md). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.StudyCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  const isoDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.toISOString().slice(0, 10); };
  const addDaysISO = (d, days) => { const x = new Date(d); x.setDate(x.getDate() + days); return x.toISOString(); };

  function hashPassword(s) { // djb2 — demo only, see header note
    let h = 5381; s = String(s || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return 'h' + h.toString(36);
  }
  const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || '').trim());

  /* Default subjects every new account starts with (owner request, Session 2). */
  function defaultSubjects() {
    return [
      { id: uid(), name: 'Mathematics', color: '#7c6cff' },
      { id: uid(), name: 'Biology', color: '#34d399' },
      { id: uid(), name: 'Physics', color: '#f472b6' },
      { id: uid(), name: 'Chemistry', color: '#fb923c' },
      { id: uid(), name: 'ICT', color: '#22d3ee' }
    ];
  }

  /* Migration for EXISTING accounts created before default subjects existed:
     add any missing defaults (matched by name) without touching existing ones. */
  function ensureDefaultSubjects(state) {
    if (!state) return 0;
    if (!Array.isArray(state.subjects)) state.subjects = [];
    const have = new Set(state.subjects.map(s => String(s.name || '').trim().toLowerCase()));
    let added = 0;
    defaultSubjects().forEach(d => {
      if (!have.has(d.name.toLowerCase())) { state.subjects.push(d); added++; }
    });
    return added;
  }

  function blankState(user) {
    return {
      version: 1,
      user: user || null,
      settings: { theme: 'dark', lang: 'en', supabaseUrl: '', supabaseKey: '', aiProvider: 'groq', aiModel: '', aiBaseUrl: '', aiApiKey: '' },
      subjects: defaultSubjects(), syllabus: [], tasks: [], notes: [], cards: [],
      exams: [], mistakes: [], sessions: [], quizResults: [],
      lastSyncedAt: null
    };
  }

  /* ---------------- Demo seed (relative to `now` so tests are deterministic) ---------------- */
  function seedDemo(now) {
    now = now || new Date();
    const day = isoDay(now), inDays = n => isoDay(new Date(now.getTime() + n * 864e5));
    const ago = n => isoDay(new Date(now.getTime() - n * 864e5));
    const math = uid(), bio = uid(), phys = uid(), chem = uid(), ict = uid();
    const st = blankState({ name: 'Demo Student', email: 'demo@studyx.local' });
    st.subjects = [
      { id: math, name: 'Mathematics', color: '#7c6cff' },
      { id: bio, name: 'Biology', color: '#34d399' },
      { id: phys, name: 'Physics', color: '#f472b6' },
      { id: chem, name: 'Chemistry', color: '#fb923c' },
      { id: ict, name: 'ICT', color: '#22d3ee' }
    ];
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
    { keys: ['fraction'], a: 'Fractions: to add/subtract, first make denominators equal. Multiply: multiply tops and bottoms. Divide: flip the second fraction and multiply. Example: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.' },
    { keys: ['tenses', 'grammar', 'past tense', 'reported speech'], a: 'Tenses show WHEN: past (did), present (do), future (will do). Irregular verbs must be memorised: teach→taught, go→went, buy→bought. Reported speech: “I am happy,” she said → She said that she was happy (verb shifts back one step).' },
    { keys: ['forget', 'remember', 'memor', 'revise', 'revision'], a: 'To remember longer: 1) space your revision (today, tomorrow, in 3 days, in a week — that is exactly what the Revision Centre does), 2) test yourself instead of re-reading, 3) turn facts into flashcards, 4) teach the topic out loud as if explaining to a friend.' },
    { keys: ['exam', 'nervous', 'panic', 'stress'], a: 'Exam calm-down plan: revise with timed mini-tests this week, sleep well the night before, arrive early, read all questions first, answer the easy ones first, and if you get stuck, move on and return later. You have prepared — trust your revision.' },
    { keys: ['democracy'], a: 'Democracy is government by the people, usually through elected representatives. Key features: free and fair elections, rule of law, freedom of speech, and protection of minority rights.' },
    // --- Mathematics ---
    { keys: ['percent'], a: 'Percentage: % means “out of 100”. To find p% of n: multiply n × p ÷ 100. Example: 25% of 200 = 200 × 25 ÷ 100 = 50. Percentage change = (change ÷ original) × 100. Tip: 10% is easy (move the decimal one place), then build up (e.g. 30% = 10% + 10% + 10%).' },
    { keys: ['linear equation', 'solve for x', 'algebra'], a: 'Solving linear equations: keep x on one side using inverse operations. Example: 3x + 5 = 20 → subtract 5 from both sides (3x = 15) → divide by 3 (x = 5). Always check by putting your answer back into the original equation.' },
    { keys: ['trigonometr', 'sine', 'cosine', 'tan ', 'sin ', 'cos '], a: 'Trigonometry (right-angled triangles): sin = Opposite/Hypotenuse, cos = Adjacent/Hypotenuse, tan = Opposite/Adjacent (SOH-CAH-TOA). Example: if the opposite side is 3 and hypotenuse is 5, sin(θ) = 3/5 = 0.6, so θ ≈ 37°.' },
    { keys: ['area of', 'perimeter', 'volume of', 'circumference'], a: 'Area & perimeter: rectangle area = length × width, perimeter = 2(l+w). Triangle area = ½ × base × height. Circle: circumference = 2πr, area = πr². Volume: cuboid = l×w×h, cylinder = πr²h. Remember: perimeter is a length (cm), area is cm², volume is cm³.' },
    { keys: ['probabilit'], a: 'Probability = favourable outcomes ÷ total possible outcomes. It is always between 0 and 1 (or 0%–100%). Example: rolling a fair die, P(6) = 1/6. For combined events multiply probabilities (e.g. two heads in two coin flips = ½ × ½ = ¼).' },
    // --- Biology ---
    { keys: ['respiration', 'aerobic', 'anaerobic'], a: 'Respiration releases energy from glucose. Aerobic (with oxygen): glucose + oxygen → carbon dioxide + water + energy. Anaerobic (without oxygen, e.g. in muscles/yeast): glucose → lactic acid (or ethanol + CO₂) + less energy. Breathing simply moves air in and out — respiration happens in every cell.' },
    { keys: ['digestion', 'digestive'], a: 'Digestion breaks food into small soluble molecules the body can absorb. Journey: mouth (teeth + saliva enzymes) → oesophagus → stomach (acid + protease) → small intestine (enzymes finish digestion, nutrients absorbed into blood through villi) → large intestine (water absorbed) → rectum/anus (waste out).' },
    { keys: ['ecosystem', 'food chain', 'food web', 'habitat'], a: 'An ecosystem is all the living organisms in an area plus their environment. A food chain shows who eats whom: producer (plant) → primary consumer (herbivore) → secondary consumer → decomposers break down dead material and recycle nutrients. Energy decreases at each step (~10% passes on).' },
    { keys: ['heart', 'circulat', 'blood vessel', 'artery', 'vein'], a: 'The heart pumps blood around the body: right side collects used blood from the body and sends it to the lungs; left side receives oxygenated blood from the lungs and pumps it to the body. Arteries carry blood away from the heart, veins return it, capillaries exchange substances. Valves stop backflow.' },
    // --- Physics ---
    { keys: ['speed', 'velocity'], a: 'Speed = distance ÷ time (speed = distance/time). Example: 100 km in 2 hours → 100 ÷ 2 = 50 km/h. Watch units: km/h vs m/s — to convert km/h to m/s, divide by 3.6. Distance–time graphs: steep line = fast, flat line = stationary, curve = accelerating.' },
    { keys: ['electric', 'voltage', 'current', 'circuit', 'ohm'], a: 'Electricity basics: current (I, in amperes) is the flow of charge; voltage (V, in volts) is the “pushing” energy per charge; resistance (R, in ohms) opposes flow. Ohm’s law: V = I × R. A complete circuit needs a power source, wires and a load in a closed loop. Fuses/safety: higher voltage with low resistance = dangerous current.' },
    { keys: ['light ray', 'reflection', 'refraction', 'lens', 'mirror'], a: 'Light: reflection bounces off surfaces (angle in = angle out); mirrors form images. Refraction bends light when it changes speed between materials (e.g. air → water), which is why a straw looks broken in a glass. Convex lenses converge light (magnifiers, cameras); concave lenses diverge it.' },
    // --- Chemistry ---
    { keys: ['acid', 'alkali', 'indicator', 'neutralis', 'neutraliz'], a: 'Acids and bases: pH scale runs 0–14. Acids are below 7 (e.g. lemon juice ~2–3), neutral is 7 (pure water), alkalis are above 7 (e.g. soap ~9–10). Indicators change colour: litmus is red in acid, blue in alkali; universal indicator gives a rainbow by pH. Acid + alkali → neutralisation (salt + water).' },
    { keys: ['atom', 'element', 'compound', 'periodic', 'molecule'], a: 'Atoms are the building blocks: protons (+), neutrons (neutral) and electrons (−) around a nucleus. An element (e.g. oxygen, iron) has atoms of one type; a compound (e.g. water H₂O, CO₂) joins different elements chemically. The periodic table arranges elements by atomic number; metals on the left, non-metals on the right.' },
    { keys: ['metal', 'rust'], a: 'Metals: usually shiny, good conductors of heat/electricity, malleable and ductile. They react with oxygen forming oxides; iron + oxygen + water → rust (hydrated iron oxide) — prevent it by painting, oiling or galvanising (zinc coating). The reactivity series orders metals from most reactive (potassium) to least (gold).' },
    // --- ICT ---
    { keys: ['cpu', 'processor'], a: 'CPU = Central Processing Unit — the “brain” of the computer in your ICT lessons. It fetches instructions from memory (RAM), decodes them and executes them, doing billions of calculations per second. Speed is measured in GHz; more cores = more tasks at once. Storage (SSD/HDD) keeps data when the power is off.' },
    { keys: ['hardware', 'software'], a: 'Hardware = the physical parts you can touch (monitor, keyboard, CPU, cables). Software = the programs/instructions you cannot touch (operating system like Windows/Linux, apps like a browser). Input devices put data in (keyboard, mouse, microphone); output devices show results (monitor, printer, speakers).' },
    { keys: ['input device', 'output device'], a: 'Input devices send data INTO the computer: keyboard (text), mouse (pointer), microphone (sound), scanner/camera (images). Output devices present results OUT: monitor (screen), printer (paper), speakers (sound). Many devices do both, e.g. a touchscreen or a headset with microphone.' },
    { keys: ['internet safety', 'online safety', 'strong password', 'cyber'], a: 'Internet safety: use long unique passwords (a passphrase like 4 random words is strong and memorable), turn on two-factor authentication where offered, never share personal details or photos with strangers, think before you click (phishing links often look “almost right”), and tell a trusted adult if something feels wrong online.' },
    { keys: ['spreadsheet', 'excel'], a: 'Spreadsheets (Excel/Sheets): cells are where columns (A, B, C…) meet rows (1, 2, 3…). Formulas start with = e.g. =SUM(A1:A5) adds a range, =AVERAGE(B1:B10) finds the mean. Change a value and every formula using it updates automatically — that is why spreadsheets replaced paper ledgers.' }
  ];
  function tutorAnswer(question, state) {
    const q = ' ' + String(question || '').toLowerCase() + ' ';
    if (!q.trim()) return 'Ask me anything — for example: “Explain photosynthesis” or “How do I remember things better?”';
    if (/\b(hi|hello|hey|namaste|vanakkam|ayubowan)\b/.test(q)) {
      const name = state && state.user && state.user.name ? ` ${state.user.name}` : '';
      return `Hello${name}! 👋 I’m your StudyX tutor. Ask me to explain a topic, summarise one of your notes (try: “summarise my photosynthesis note”), or ask for study tips.`;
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

  /* Cloud copy of state: strip anything that must never leave the device
     (manual Supabase URL/key fields from Settings) before syncing. */
  function sanitizeForCloud(state) {
    const c = JSON.parse(JSON.stringify(state));
    if (c.settings) { c.settings.supabaseUrl = ''; c.settings.supabaseKey = ''; c.settings.aiApiKey = ''; }
    return c;
  }

  /* ---------------- Export / import ---------------- */
  const exportJSON = state => JSON.stringify(state, null, 2);
  function importJSON(json) {
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.subjects)) throw new Error('Invalid StudyX backup file.');
    return Object.assign(blankState(parsed.user), parsed, { version: 1 });
  }

  return { uid, isoDay, hashPassword, validEmail, blankState, defaultSubjects, ensureDefaultSubjects, seedDemo, srsGrade, isDue,
           syllabusProgress, computeAnalytics, generateQuiz, sentences, summarizeText,
           makeFlashcardsFromText, tutorAnswer, sanitizeForCloud, exportJSON, importJSON };
});
