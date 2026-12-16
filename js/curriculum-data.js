/* ArrowStudy curriculum catalogue — subject names/categories/streams.
   Source: owner-supplied initial catalogue (2026-12-10). AUDIT 2026-12-10:
   subject NAMES cross-checked against the official DoE timetables —
   O/L Examination 2025(2026) and A/L Examination 2026 (doenets.lk). All 53
   O/L names matched; 8 missing A/L subjects were added (Mathematics 07,
   Korean 88, Technology subjects 14–19). Topic-level syllabus structures are
   still NOT verified here (they live in each student's own syllabus units),
   and no subject below should be treated as having an official topic list
   until an admin records a verified source document (see syllabus_documents
   and CURRICULUM_AUDIT.md). No official syllabus topics are
   stored here; official chapter/topic structures must come from NIE/DoE
   documents recorded by admins (see EXISTING_PROJECT_AUDIT.md). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SB_Curriculum = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  // id, name, category/grouping, icon (Lucide), fb (emoji fallback), color, optional si/ta names
  const OL = [
    // Foundation group — subjects are NEVER auto-selected; the student
    // chooses exactly what to study (religion = one student-chosen slot).
    { id: 'buddhism', name: 'Buddhism', cat: 'foundation', group: 'religion', icon: 'sun', fb: '☸️', color: '#f59e0b' },
    { id: 'saivanery', name: 'Saivanery', cat: 'foundation', group: 'religion', icon: 'sun', fb: '🛕', color: '#fb923c' },
    { id: 'catholicism', name: 'Catholicism', cat: 'foundation', group: 'religion', icon: 'cross', fb: '✝️', color: '#a78bfa' },
    { id: 'christianity', name: 'Christianity', cat: 'foundation', group: 'religion', icon: 'cross', fb: '✝️', color: '#38bdf8' },
    { id: 'islam-ol', name: 'Islam', cat: 'foundation', group: 'religion', icon: 'moon-star', fb: '☪️', color: '#34d399' },
    { id: 'sinhala-lang-lit', name: 'Sinhala Language and Literature', cat: 'foundation', icon: 'book-open', fb: '📖', color: '#f472b6', si: 'සිංහල භාෂාව සහ සාහිත්‍යය' },
    { id: 'tamil-lang-lit', name: 'Tamil Language and Literature', cat: 'foundation', icon: 'book-open', fb: '📖', color: '#fb7185', ta: 'தமிழ் மொழியும் இலக்கியமும்' },
    { id: 'english-lang', name: 'English Language', cat: 'foundation', icon: 'languages', fb: '🌐', color: '#60a5fa' },
    { id: 'mathematics', name: 'Mathematics', cat: 'foundation', icon: 'calculator', fb: '🧮', color: '#7c6cff', si: 'ගණිතය', ta: 'கணிதம்' },
    { id: 'history', name: 'History', cat: 'foundation', icon: 'landmark', fb: '🏛️', color: '#f59e0b' },
    { id: 'science', name: 'Science', cat: 'foundation', icon: 'flask-conical', fb: '🔬', color: '#22d3ee', si: 'විද්‍යාව', ta: 'அறிவியல்' },
    // Category I
    { id: 'business-accounting', name: 'Business and Accounting Studies', cat: 'cat1', icon: 'briefcase', fb: '💼', color: '#34d399' },
    { id: 'geography', name: 'Geography', cat: 'cat1', icon: 'globe', fb: '🌍', color: '#38bdf8' },
    { id: 'civic-education', name: 'Civic Education', cat: 'cat1', icon: 'landmark', fb: '🏛️', color: '#a78bfa' },
    { id: 'entrepreneurship', name: 'Entrepreneurship Studies', cat: 'cat1', icon: 'rocket', fb: '🚀', color: '#f472b6' },
    { id: 'second-lang-sinhala', name: 'Second Language Sinhala', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#fb923c' },
    { id: 'second-lang-tamil', name: 'Second Language Tamil', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#fb7185' },
    { id: 'pali', name: 'Pali', cat: 'cat1', icon: 'scroll-text', fb: '📜', color: '#f59e0b' },
    { id: 'sanskrit', name: 'Sanskrit', cat: 'cat1', icon: 'scroll-text', fb: '📜', color: '#fb923c' },
    { id: 'french', name: 'French', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#60a5fa' },
    { id: 'german', name: 'German', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#94a3b8' },
    { id: 'hindi', name: 'Hindi', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#f472b6' },
    { id: 'japanese', name: 'Japanese', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#fb7185' },
    { id: 'arabic', name: 'Arabic', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#34d399' },
    { id: 'korean', name: 'Korean', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#38bdf8' },
    { id: 'chinese', name: 'Chinese', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#f87171' },
    { id: 'russian', name: 'Russian', cat: 'cat1', icon: 'languages', fb: '🌐', color: '#a78bfa' },
    // Category II
    { id: 'music-oriental', name: 'Music (Oriental)', cat: 'cat2', icon: 'music', fb: '🎵', color: '#f472b6' },
    { id: 'music-western', name: 'Music (Western)', cat: 'cat2', icon: 'music', fb: '🎵', color: '#a78bfa' },
    { id: 'music-carnatic', name: 'Music (Carnatic)', cat: 'cat2', icon: 'music', fb: '🎵', color: '#fb923c' },
    { id: 'art', name: 'Art', cat: 'cat2', icon: 'palette', fb: '🎨', color: '#f472b6' },
    { id: 'dancing-oriental', name: 'Dancing (Oriental)', cat: 'cat2', icon: 'sparkles', fb: '💃', color: '#38bdf8' },
    { id: 'dancing-bharata', name: 'Dancing (Bharata)', cat: 'cat2', icon: 'sparkles', fb: '💃', color: '#fb7185' },
    { id: 'apprec-english-lit', name: 'Appreciation of English Literary Texts', cat: 'cat2', icon: 'book-open', fb: '📖', color: '#60a5fa' },
    { id: 'apprec-sinhala-lit', name: 'Appreciation of Sinhala Literary Texts', cat: 'cat2', icon: 'book-open', fb: '📖', color: '#f472b6' },
    { id: 'apprec-tamil-lit', name: 'Appreciation of Tamil Literary Texts', cat: 'cat2', icon: 'book-open', fb: '📖', color: '#fb7185' },
    { id: 'apprec-arabic-lit', name: 'Appreciation of Arabic Literary Texts', cat: 'cat2', icon: 'book-open', fb: '📖', color: '#34d399' },
    { id: 'drama-sinhala', name: 'Drama and Theatre (Sinhala)', cat: 'cat2', icon: 'drama', fb: '🎭', color: '#a78bfa' },
    { id: 'drama-tamil', name: 'Drama and Theatre (Tamil)', cat: 'cat2', icon: 'drama', fb: '🎭', color: '#fb923c' },
    { id: 'drama-english', name: 'Drama and Theatre (English)', cat: 'cat2', icon: 'drama', fb: '🎭', color: '#38bdf8' },
    // Category III
    { id: 'ict', name: 'Information and Communication Technology', cat: 'cat3', icon: 'monitor', fb: '💻', color: '#22d3ee', si: 'තොරතුරු හා සන්නිවේදන තාක්ෂණය', ta: 'தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பம்' },
    { id: 'agriculture-food-tech', name: 'Agriculture and Food Technology', cat: 'cat3', icon: 'sprout', fb: '🌱', color: '#34d399' },
    { id: 'aquatic-bioresources', name: 'Aquatic Bioresources Technology', cat: 'cat3', icon: 'waves', fb: '🌊', color: '#38bdf8' },
    { id: 'art-crafts', name: 'Art and Crafts', cat: 'cat3', icon: 'palette', fb: '🎨', color: '#f472b6' },
    { id: 'home-economics', name: 'Home Economics', cat: 'cat3', icon: 'home', fb: '🏠', color: '#fb923c' },
    { id: 'health-pe', name: 'Health and Physical Education', cat: 'cat3', icon: 'heart-pulse', fb: '❤️', color: '#f87171' },
    { id: 'communication-media', name: 'Communication and Media Studies', cat: 'cat3', icon: 'radio', fb: '📻', color: '#60a5fa' },
    { id: 'design-construction', name: 'Design and Construction Technology', cat: 'cat3', icon: 'hammer', fb: '🔨', color: '#f59e0b' },
    { id: 'design-mechanical', name: 'Design and Mechanical Technology', cat: 'cat3', icon: 'cog', fb: '⚙️', color: '#94a3b8' },
    { id: 'design-electrical', name: 'Design, Electrical and Electronic Technology', cat: 'cat3', icon: 'zap', fb: '⚡', color: '#facc15' },
    { id: 'shorthand-sinhala', name: 'Electronic Writing and Shorthand (Sinhala)', cat: 'cat3', icon: 'pen-line', fb: '✍️', color: '#a78bfa' },
    { id: 'shorthand-tamil', name: 'Electronic Writing and Shorthand (Tamil)', cat: 'cat3', icon: 'pen-line', fb: '✍️', color: '#fb7185' },
    { id: 'shorthand-english', name: 'Electronic Writing and Shorthand (English)', cat: 'cat3', icon: 'pen-line', fb: '✍️', color: '#60a5fa' },
  ].map(s => ({ ...s, level: 'OL' }));

  const AL = [
    // Science stream (general components listed separately below)
    { id: 'combined-mathematics', name: 'Combined Mathematics', streams: ['physical'], icon: 'calculator', fb: '🧮', color: '#6366f1', si: 'සංයුක්ත ගණිතය', ta: 'ஒருங்கிணைந்த கணிதம்' },
    { id: 'physics', name: 'Physics', streams: ['physical', 'biological'], icon: 'atom', fb: '⚛️', color: '#0891b2', si: 'භෞතික විද්‍යාව', ta: 'இயற்பியல்' },
    { id: 'chemistry', name: 'Chemistry', streams: ['physical', 'biological'], icon: 'flask-conical', fb: '🧪', color: '#fb923c', si: 'රසායන විද්‍යාව', ta: 'வேதியியல்' },
    { id: 'biology', name: 'Biology', streams: ['biological'], icon: 'leaf', fb: '🧬', color: '#34d399', si: 'ජීව විද්‍යාව', ta: 'உயிரியல்' },
    { id: 'agricultural-science', name: 'Agricultural Science', streams: ['biological'], icon: 'sprout', fb: '🌱', color: '#4ade80' },
    { id: 'higher-mathematics', name: 'Higher Mathematics', streams: ['physical'], icon: 'sigma', fb: '∑', color: '#818cf8' },
    { id: 'mathematics-al', name: 'Mathematics', streams: ['commerce', 'arts'], icon: 'calculator', fb: '🧮', color: '#6366f1' },
    // Commerce stream
    { id: 'accounting', name: 'Accounting', streams: ['commerce'], icon: 'book-open', fb: '📒', color: '#34d399' },
    { id: 'business-studies', name: 'Business Studies', streams: ['commerce'], icon: 'briefcase', fb: '💼', color: '#60a5fa' },
    { id: 'economics', name: 'Economics', streams: ['commerce'], icon: 'trending-up', fb: '📈', color: '#f59e0b' },
    { id: 'business-statistics', name: 'Business Statistics', streams: ['commerce'], icon: 'bar-chart-3', fb: '📊', color: '#38bdf8' },
    // Arts stream
    { id: 'sinhala-al', name: 'Sinhala', streams: ['arts'], icon: 'book-open', fb: '📖', color: '#f472b6' },
    { id: 'tamil-al', name: 'Tamil', streams: ['arts'], icon: 'book-open', fb: '📖', color: '#fb7185' },
    { id: 'english-al', name: 'English', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#60a5fa' },
    { id: 'buddhism-al', name: 'Buddhism', streams: ['arts'], icon: 'sun', fb: '☸️', color: '#f59e0b' },
    { id: 'hinduism-al', name: 'Hinduism', streams: ['arts'], icon: 'sun', fb: '🛕', color: '#fb923c' },
    { id: 'christianity-al', name: 'Christianity', streams: ['arts'], icon: 'cross', fb: '✝️', color: '#38bdf8' },
    { id: 'islam-al', name: 'Islam', streams: ['arts'], icon: 'moon-star', fb: '☪️', color: '#34d399' },
    { id: 'buddhist-civilization', name: 'Buddhist Civilization', streams: ['arts'], icon: 'landmark', fb: '🏛️', color: '#f59e0b' },
    { id: 'hindu-civilization', name: 'Hindu Civilization', streams: ['arts'], icon: 'landmark', fb: '🏛️', color: '#fb923c' },
    { id: 'islamic-civilization', name: 'Islamic Civilization', streams: ['arts'], icon: 'landmark', fb: '🏛️', color: '#34d399' },
    { id: 'christian-civilization', name: 'Christian Civilization', streams: ['arts'], icon: 'landmark', fb: '🏛️', color: '#60a5fa' },
    { id: 'greek-roman-civ', name: 'Greek and Roman Civilization', streams: ['arts'], icon: 'landmark', fb: '🏛️', color: '#94a3b8' },
    { id: 'geography-al', name: 'Geography', streams: ['arts'], icon: 'globe', fb: '🌍', color: '#38bdf8' },
    { id: 'political-science', name: 'Political Science', streams: ['arts'], icon: 'landmark', fb: '🏛️', color: '#a78bfa' },
    { id: 'history-sri-lanka', name: 'History of Sri Lanka', streams: ['arts'], icon: 'scroll-text', fb: '📜', color: '#f59e0b' },
    { id: 'history-india', name: 'History of India', streams: ['arts'], icon: 'scroll-text', fb: '📜', color: '#fb923c' },
    { id: 'history-europe', name: 'History of Europe', streams: ['arts'], icon: 'scroll-text', fb: '📜', color: '#60a5fa' },
    { id: 'history-modern-world', name: 'History of the Modern World', streams: ['arts'], icon: 'scroll-text', fb: '📜', color: '#34d399' },
    { id: 'logic-scientific-method', name: 'Logic and Scientific Method', streams: ['arts'], icon: 'brain', fb: '🧠', color: '#818cf8' },
    { id: 'communication-media-al', name: 'Communication and Media Studies', streams: ['arts'], icon: 'radio', fb: '📻', color: '#60a5fa' },
    { id: 'home-economics-al', name: 'Home Economics', streams: ['arts'], icon: 'home', fb: '🏠', color: '#fb923c' },
    { id: 'pali-al', name: 'Pali', streams: ['arts'], icon: 'scroll-text', fb: '📜', color: '#f59e0b' },
    { id: 'sanskrit-al', name: 'Sanskrit', streams: ['arts'], icon: 'scroll-text', fb: '📜', color: '#fb923c' },
    { id: 'arabic-al', name: 'Arabic', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#34d399' },
    { id: 'malay-al', name: 'Malay', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#38bdf8' },
    { id: 'french-al', name: 'French', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#60a5fa' },
    { id: 'german-al', name: 'German', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#94a3b8' },
    { id: 'russian-al', name: 'Russian', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#a78bfa' },
    { id: 'hindi-al', name: 'Hindi', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#f472b6' },
    { id: 'chinese-al', name: 'Chinese', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#f87171' },
    { id: 'japanese-al', name: 'Japanese', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#fb7185' },
    { id: 'korean-al', name: 'Korean', streams: ['arts'], icon: 'languages', fb: '🌐', color: '#f472b6' },
    { id: 'art-al', name: 'Art', streams: ['arts'], icon: 'palette', fb: '🎨', color: '#f472b6' },
    { id: 'music-oriental-al', name: 'Music (Oriental)', streams: ['arts'], icon: 'music', fb: '🎵', color: '#f472b6' },
    { id: 'music-western-al', name: 'Music (Western)', streams: ['arts'], icon: 'music', fb: '🎵', color: '#a78bfa' },
    { id: 'music-carnatic-al', name: 'Music (Carnatic)', streams: ['arts'], icon: 'music', fb: '🎵', color: '#fb923c' },
    { id: 'dancing-indigenous', name: 'Dancing (Indigenous)', streams: ['arts'], icon: 'sparkles', fb: '💃', color: '#38bdf8' },
    { id: 'dancing-bharatha-al', name: 'Dancing (Bharatha)', streams: ['arts'], icon: 'sparkles', fb: '💃', color: '#fb7185' },
    { id: 'drama-sinhala-al', name: 'Drama and Theatre (Sinhala)', streams: ['arts'], icon: 'drama', fb: '🎭', color: '#a78bfa' },
    { id: 'drama-tamil-al', name: 'Drama and Theatre (Tamil)', streams: ['arts'], icon: 'drama', fb: '🎭', color: '#fb923c' },
    { id: 'drama-english-al', name: 'Drama and Theatre (English)', streams: ['arts'], icon: 'drama', fb: '🎭', color: '#38bdf8' },
    // Technology stream
    { id: 'civil-technology', name: 'Civil Technology', streams: ['technology'], icon: 'hard-hat', fb: '👷', color: '#94a3b8' },
    { id: 'mechanical-technology', name: 'Mechanical Technology', streams: ['technology'], icon: 'cog', fb: '⚙️', color: '#64748b' },
    { id: 'electrical-electronic-it', name: 'Electrical, Electronic and Information Technology', streams: ['technology'], icon: 'cpu', fb: '🔌', color: '#38bdf8' },
    { id: 'food-technology', name: 'Food Technology', streams: ['technology'], icon: 'apple', fb: '🍎', color: '#fb923c' },
    { id: 'agro-technology', name: 'Agro Technology', streams: ['technology'], icon: 'sprout', fb: '🌱', color: '#4ade80' },
    { id: 'bio-resource-technology', name: 'Bio Resource Technology', streams: ['technology'], icon: 'leaf', fb: '🧬', color: '#34d399' },
    { id: 'engineering-technology', name: 'Engineering Technology', streams: ['technology'], icon: 'cog', fb: '⚙️', color: '#94a3b8' },
    { id: 'bio-systems-technology', name: 'Bio Systems Technology', streams: ['technology'], icon: 'leaf', fb: '🧬', color: '#34d399' },
    { id: 'science-for-technology', name: 'Science for Technology', streams: ['technology'], icon: 'atom', fb: '⚛️', color: '#38bdf8' },
    { id: 'ict-al', name: 'Information and Communication Technology', streams: ['technology', 'physical'], icon: 'monitor', fb: '💻', color: '#22d3ee' },
    // General examination components (not main-stream subjects)
    { id: 'general-english', name: 'General English', cat: 'general', streams: ['physical', 'biological', 'commerce', 'arts', 'technology', 'common'], icon: 'languages', fb: '🌐', color: '#60a5fa' },
    { id: 'common-general-test', name: 'Common General Test', cat: 'general', streams: ['physical', 'biological', 'commerce', 'arts', 'technology', 'common'], icon: 'clipboard-list', fb: '📋', color: '#94a3b8' },
  ].map(s => ({ ...s, level: 'AL' }));

  const ALL = [...OL, ...AL];
  const byId = {};
  ALL.forEach(s => { byId[s.id] = s; });

  function subjectsFor(level, stream) {
    if (level === 'AL' && stream) {
      // Back-compat: profiles saved before the Physical/Biological split used 'science'.
      if (stream === 'science') return ALL.filter(s => s.level === 'AL' && ((s.streams || []).includes('physical') || (s.streams || []).includes('biological')));
      return ALL.filter(s => s.level === 'AL' && (s.streams || []).includes(stream));
    }
    return ALL.filter(s => s.level === (level === 'AL' ? 'AL' : 'OL'));
  }
  function displayName(subject, lang) {
    if (!subject) return '';
    if (lang === 'si' && subject.si) return subject.si;
    if (lang === 'ta' && subject.ta) return subject.ta;
    return subject.name;
  }

  return {
    OL, AL, ALL, byId, subjectsFor, displayName,
    verification: { status: 'pending-verification', sourceNote: 'Initial owner-supplied catalogue — verify against current Department of Examinations year list (doenets.lk) before presenting as official.' }
  };
});
