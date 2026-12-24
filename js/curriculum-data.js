/* ArrowStudy curriculum catalogue — USER-DIRECTED REPLACEMENT (2026-12-21).
   Subject universe and topics now follow the compilation
   "SRI LANKAN NATIONAL CURRICULUM — GRADES 9 TO 13" (41-page PDF compiled by
   the owner from NIE textbooks/syllabuses), replacing the previous
   46-subject NIE-verified catalogue at the owner's instruction.
   Topics live in js/official-syllabus-pdf.js (same PDF).
   Previous catalogue is preserved in git history (pre-2026-12-21 commits)
   and its NIE-extracted structures remain in
   js/official-syllabus-generated.js / js/official-syllabus-imported.js for
   subjects not defined by the PDF layer. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SB_Curriculum = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  var SRC = 'Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)';
  const OL = [
    { id: 'buddhism', name: 'Buddhism', si: 'බුද්ධ ධර්මය', cat: 'foundation', group: 'religion', icon: 'sun', fb: '☸️', color: '#f59e0b', grades: [9, 10, 11], source: SRC },
    { id: 'catholicism', name: 'Catholicism', si: 'කතෝලික ධර්මය', cat: 'foundation', group: 'religion', icon: 'church', fb: '⛪', color: '#a78bfa', grades: [9, 10, 11], source: SRC },
    { id: 'christianity', name: 'Christianity', si: 'ක්‍රිස්තියානි ධර්මය', cat: 'foundation', group: 'religion', icon: 'cross', fb: '✝️', color: '#818cf8', grades: [9, 10, 11], source: SRC },
    { id: 'islam-ol', name: 'Islam', si: 'ඉස්ලාම් ධර්මය', cat: 'foundation', group: 'religion', icon: 'moon-star', fb: '☪️', color: '#34d399', grades: [9, 10, 11], source: SRC },
    { id: 'saivanery', name: 'Saivanery', si: 'ශෛව ධර්මය', cat: 'foundation', group: 'religion', icon: 'flame', fb: '🪔', color: '#fb923c', grades: [9, 10, 11], source: SRC },
    { id: 'sinhala-lang-lit', name: 'Sinhala Language & Literature', cat: 'foundation', icon: 'book-open', fb: '📖', color: '#f472b6', grades: [9, 10, 11], si: 'සිංහල භාෂාව සහ සාහිත්‍යය', source: SRC },
    { id: 'tamil-lang-lit', name: 'Tamil Language & Literature', si: 'දෙමළ භාෂාව හා සාහිත්‍යය', cat: 'foundation', icon: 'book-open', fb: '📖', color: '#fb7185', grades: [9, 10, 11], ta: 'தமிழ் மொழியும் இலக்கியமும்', source: SRC },
    { id: 'english-lang', name: 'English Language', si: 'ඉංග්‍රීසි භාෂාව', cat: 'foundation', icon: 'languages', fb: '🌐', color: '#60a5fa', grades: [9, 10, 11], source: SRC },
    { id: 'mathematics', name: 'Mathematics', cat: 'foundation', icon: 'calculator', fb: '🧮', color: '#7c6cff', grades: [9, 10, 11], si: 'ගණිතය', ta: 'கணிதம்', source: SRC },
    { id: 'history', name: 'History', si: 'ඉතිහාසය', cat: 'foundation', icon: 'landmark', fb: '🏛️', color: '#f59e0b', grades: [9, 10, 11], source: SRC },
    { id: 'science', name: 'Science', cat: 'foundation', icon: 'flask-conical', fb: '🔬', color: '#22d3ee', grades: [9, 10, 11], si: 'විද්‍යාව', ta: 'அறிவியல்', source: SRC },
    { id: 'business-accounting', name: 'Business & Accounting Studies', si: 'ව්‍යාපාර හා ගිණුම්කරණ අධ්‍යයනය', cat: 'cat1', icon: 'briefcase', fb: '💼', color: '#34d399', grades: [10, 11], source: SRC },
    { id: 'geography', name: 'Geography', si: 'භූගෝල විද්‍යාව', cat: 'cat1', icon: 'globe', fb: '🌍', color: '#38bdf8', grades: [9, 10, 11], source: SRC },
    { id: 'civic-education', name: 'Civic Education', si: 'පුරවැසි අධ්‍යාපනය', cat: 'cat1', icon: 'landmark', fb: '🏛️', color: '#a78bfa', grades: [9, 10, 11], source: SRC },
    { id: 'entrepreneurship', name: 'Entrepreneurship Studies', si: 'ව්‍යවසායකත්ව අධ්‍යයනය', cat: 'cat1', icon: 'rocket', fb: '🚀', color: '#f472b6', grades: [10, 11], source: SRC },
    { id: 'second-language-sinhala', name: 'Second Language — Sinhala', cat: 'cat1', icon: 'languages', fb: '🗣️', color: '#f472b6', grades: [9, 10, 11], si: 'දෙවන භාෂාව — සිංහල', source: SRC },
    { id: 'second-language-tamil', name: 'Second Language — Tamil', si: 'දෙවන භාෂාව — දෙමළ', cat: 'cat1', icon: 'languages', fb: '🗣️', color: '#fb7185', grades: [9, 10, 11], ta: 'இரண்டாம் மொழி தமிழ்', source: SRC },
    { id: 'foreign-languages-ol', name: 'Foreign Languages', si: 'විදේශ භාෂා', cat: 'cat1', icon: 'languages', fb: '🌍', color: '#60a5fa', grades: [10, 11], source: SRC },
    { id: 'classical-languages-ol', name: 'Classical Languages', si: 'සම්භාව්‍ය භාෂා', cat: 'cat1', icon: 'scroll-text', fb: '📜', color: '#f59e0b', grades: [10, 11], source: SRC },
    { id: 'art-ol', name: 'Art', cat: 'cat2', icon: 'palette', fb: '🎨', color: '#f472b6', grades: [9, 10, 11], si: 'චිත්‍ර කලාව', source: SRC },
    { id: 'eastern-music', name: 'Eastern Music', cat: 'cat2', icon: 'music', fb: '🎵', color: '#a78bfa', grades: [9, 10, 11], si: 'පෙරදිග සංගීතය', source: SRC },
    { id: 'western-music', name: 'Western Music', si: 'බටහිර සංගීතය', cat: 'cat2', icon: 'music', fb: '🎼', color: '#818cf8', grades: [9, 10, 11], source: SRC },
    { id: 'carnatic-music', name: 'Carnatic Music', si: 'කර්ණාටක සංගීතය', cat: 'cat2', icon: 'music', fb: '🪘', color: '#fb923c', grades: [9, 10, 11], source: SRC },
    { id: 'eastern-dancing', name: 'Eastern Dancing', cat: 'cat2', icon: 'sparkles', fb: '💃', color: '#fb7185', grades: [9, 10, 11], si: 'පෙරදිග නැටුම්', source: SRC },
    { id: 'dancing-bharata', name: 'Bharatha Natyam', si: 'භරත නැටුම්', cat: 'cat2', icon: 'sparkles', fb: '🩰', color: '#f472b6', grades: [9, 10, 11], source: SRC },
    { id: 'drama-theatre', name: 'Drama & Theatre', cat: 'cat2', icon: 'sparkles', fb: '🎭', color: '#a78bfa', grades: [9, 10, 11], si: 'නාට්‍ය හා රංග කලාව', source: SRC },
    { id: 'apprec-literary-texts', name: 'Appreciation of Literary Texts', si: 'සාහිත්‍ය පෙළ අගය කිරීම', cat: 'cat2', icon: 'book-open', fb: '📚', color: '#38bdf8', grades: [10, 11], source: SRC },
    { id: 'ict', name: 'Information & Communication Technology — ICT', cat: 'cat3', icon: 'monitor', fb: '💻', color: '#22d3ee', grades: [9, 10, 11], si: 'තොරතුරු හා සන්නිවේදන තාක්ෂණය', ta: 'தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பம்', source: SRC },
    { id: 'pts', name: 'Practical & Technical Skills — PTS', si: 'ප්‍රායෝගික හා තාක්ෂණික කුසලතා — PTS', cat: 'cat3', icon: 'wrench', fb: '🛠️', color: '#fb923c', grades: [9], source: SRC },
    { id: 'health-pe', name: 'Health & Physical Education', si: 'සෞඛ්‍ය හා ශාරීරික අධ්‍යාපනය', cat: 'cat3', icon: 'heart-pulse', fb: '❤️', color: '#f87171', grades: [9, 10, 11], source: SRC },
    { id: 'agriculture-food-tech', name: 'Agriculture & Food Technology', si: 'කෘෂි හා ආහාර තාක්ෂණය', cat: 'cat3', icon: 'sprout', fb: '🌱', color: '#34d399', grades: [10, 11], source: SRC },
    { id: 'home-economics', name: 'Home Economics', si: 'ගෘහ ආර්ථික විද්‍යාව', cat: 'cat3', icon: 'home', fb: '🏠', color: '#fb923c', grades: [10, 11], source: SRC },
    { id: 'communication-media-ol', name: 'Communication & Media Studies', si: 'සන්නිවේදනය හා මාධ්‍ය අධ්‍යයනය', cat: 'cat3', icon: 'radio', fb: '📻', color: '#818cf8', grades: [10, 11], source: SRC },
    { id: 'design-technology', name: 'Design & Technology', si: 'සැලසුම් හා තාක්ෂණය', cat: 'cat3', icon: 'drafting-compass', fb: '📐', color: '#94a3b8', grades: [10, 11], source: SRC },
    { id: 'aquatic-bioresources-arts-crafts', name: 'Aquatic Bioresources Technology & Arts & Crafts', si: 'ජලජ ජෛව සම්පත් තාක්ෂණය හා කලා ශිල්ප', cat: 'cat3', icon: 'fish', fb: '🐟', color: '#38bdf8', grades: [10, 11], source: SRC }
  ].map(s => ({ ...s, level: 'OL' }));

  const AL = [
    { id: 'combined-mathematics', name: 'Combined Mathematics', streams: ['physical'], icon: 'calculator', fb: '🧮', color: '#6366f1', grades: [12, 13], si: 'සංයුක්ත ගණිතය', ta: 'ஒருங்கிணைந்த கணிதம்', source: SRC },
    { id: 'physics', name: 'Physics', streams: ['physical', 'biological'], icon: 'atom', fb: '⚛️', color: '#0891b2', grades: [12, 13], si: 'භෞතික විද්‍යාව', ta: 'இயற்பியல்', source: SRC },
    { id: 'chemistry', name: 'Chemistry', streams: ['physical', 'biological'], icon: 'flask-conical', fb: '🧪', color: '#fb923c', grades: [12, 13], si: 'රසායන විද්‍යාව', ta: 'வேதியியல்', source: SRC },
    { id: 'ict-al', name: 'Information & Communication Technology — ICT', si: 'තොරතුරු හා සන්නිවේදන තාක්ෂණය — ICT', streams: ['physical', 'technology'], icon: 'monitor', fb: '💻', color: '#22d3ee', grades: [12, 13], source: SRC },
    { id: 'biology', name: 'Biology', streams: ['biological'], icon: 'leaf', fb: '🧬', color: '#34d399', grades: [12, 13], si: 'ජීව විද්‍යාව', ta: 'உயிரியல்', source: SRC },
    { id: 'agricultural-science', name: 'Agricultural Science', si: 'කෘෂි විද්‍යාව', streams: ['biological'], icon: 'sprout', fb: '🌱', color: '#4ade80', grades: [12, 13], source: SRC },
    { id: 'accounting', name: 'Accounting', si: 'ගිණුම්කරණය', streams: ['commerce'], icon: 'book-open', fb: '📒', color: '#34d399', grades: [12, 13], source: SRC },
    { id: 'business-studies', name: 'Business Studies', si: 'ව්‍යාපාර අධ්‍යයනය', streams: ['commerce'], icon: 'briefcase', fb: '💼', color: '#60a5fa', grades: [12, 13], source: SRC },
    { id: 'economics', name: 'Economics', si: 'ආර්ථික විද්‍යාව', streams: ['commerce', 'arts'], icon: 'trending-up', fb: '📈', color: '#f59e0b', grades: [12, 13], source: SRC },
    { id: 'engineering-technology', name: 'Engineering Technology', si: 'ඉංජිනේරු තාක්ෂණවේදය', streams: ['technology'], icon: 'cog', fb: '⚙️', color: '#94a3b8', grades: [12, 13], source: SRC },
    { id: 'bio-systems-technology', name: 'Bio Systems Technology', si: 'ජෛව පද්ධති තාක්ෂණවේදය', streams: ['technology'], icon: 'leaf', fb: '🧬', color: '#34d399', grades: [12, 13], source: SRC },
    { id: 'science-for-technology', name: 'Science for Technology (SFT)', si: 'තාක්ෂණය සඳහා විද්‍යාව (SFT)', streams: ['technology'], icon: 'atom', fb: '⚛️', color: '#38bdf8', grades: [12, 13], source: SRC },
    { id: 'political-science', name: 'Political Science', si: 'දේශපාලන විද්‍යාව', streams: ['arts'], icon: 'landmark', fb: '🏛️', color: '#a78bfa', grades: [12, 13], source: SRC },
    { id: 'logic-scientific-method', name: 'Logic & Scientific Method', si: 'තර්ක ශාස්ත්‍රය හා විද්‍යාත්මක ක්‍රමය', streams: ['arts'], icon: 'brain', fb: '🧠', color: '#818cf8', grades: [12, 13], source: SRC },
    { id: 'geography-al', name: 'Geography', si: 'භූගෝල විද්‍යාව', streams: ['arts'], icon: 'globe', fb: '🌍', color: '#38bdf8', grades: [12, 13], source: SRC },
    { id: 'history-al', name: 'History', si: 'ඉතිහාසය', streams: ['arts'], icon: 'scroll-text', fb: '📜', color: '#f59e0b', grades: [12, 13], source: SRC },
    { id: 'literature-al', name: 'Sinhala / Tamil / English Literature', si: 'සිංහල / දෙමළ / ඉංග්‍රීසි සාහිත්‍යය', streams: ['arts'], icon: 'book-open', fb: '📚', color: '#f472b6', grades: [12, 13], source: SRC },
    { id: 'communication-media-al', name: 'Communication & Media Studies', si: 'සන්නිවේදනය හා මාධ්‍ය අධ්‍යයනය', streams: ['arts'], icon: 'radio', fb: '📻', color: '#818cf8', grades: [12, 13], source: SRC },
    { id: 'home-economics-al', name: 'Home Economics', si: 'ගෘහ ආර්ථික විද්‍යාව', streams: ['arts'], icon: 'home', fb: '🏠', color: '#fb923c', grades: [12, 13], source: SRC },
    { id: 'aesthetics-al', name: 'Art, Music, Dancing & Drama (Aesthetics)', si: 'සෞන්දර්ය විෂයයන් (චිත්‍ර, සංගීත, නැටුම්, නාට්‍ය)', streams: ['arts'], icon: 'palette', fb: '🎭', color: '#a78bfa', grades: [12, 13], source: SRC },
    { id: 'general-english', name: 'General English', si: 'සාමාන්‍ය ඉංග්‍රීසි', streams: ['physical', 'biological', 'commerce', 'technology', 'arts'], icon: 'languages', fb: '🌐', color: '#60a5fa', grades: [12, 13], source: SRC },
    { id: 'git', name: 'General Information Technology (GIT)', si: 'සාමාන්‍ය තොරතුරු තාක්ෂණය (GIT)', streams: ['physical', 'biological', 'commerce', 'technology', 'arts'], icon: 'monitor', fb: '🖥️', color: '#22d3ee', grades: [12, 13], source: SRC },
    { id: 'common-general-test', name: 'Common General Test', si: 'සාමාන්‍ය පොදු පරීක්ෂණය', streams: ['physical', 'biological', 'commerce', 'technology', 'arts'], icon: 'clipboard-list', fb: '📝', color: '#94a3b8', grades: [12, 13], source: SRC }
  ].map(s => ({ ...s, level: 'AL' }));

  const ALL = [...OL, ...AL];

  /* DoE subject numbers retained from the previous NIE-verified catalogue
     where the subject survives; PDF-only subjects have no verified code (null). */
  const OL_CODES = {
    "buddhism": "11", "sinhala-lang-lit": "21", "tamil-lang-lit": "22", "english-lang": "31",
    "mathematics": "32", "history": "33", "science": "34", "western-music": "41",
    "dancing-bharata": "45", "business-accounting": "60", "geography": "61",
    "civic-education": "62", "entrepreneurship": "63", "ict": "80",
    "agriculture-food-tech": "81", "home-economics": "85", "health-pe": "86"
  };
  const AL_CODES = {
    "combined-mathematics": "10", "physics": "01", "chemistry": "02", "biology": "09",
    "agricultural-science": "08", "accounting": "33", "business-studies": "32", "economics": "21",
    "engineering-technology": "65", "bio-systems-technology": "66", "science-for-technology": "67",
    "ict-al": "20", "geography-al": "22", "political-science": "23", "logic-scientific-method": "24",
    "communication-media-al": "29", "home-economics-al": "28"
  };
  ALL.forEach(s => {
    const codes = s.level === 'OL' ? OL_CODES : AL_CODES;
    s.code = codes[s.id] || null;
    s.curriculumVersion = 'current';
  });
  const byId = {};
  ALL.forEach(s => { byId[s.id] = s; });

  function subjectsFor(level, stream) {
    if (level === 'AL' && stream) {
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
    verification: {
      status: 'nie-textbooks-owner-compilation-2026-12-21',
      sourceNote: 'Catalogue and topics replaced at owner instruction (2026-12-21) with the owner-supplied compilation "SRI LANKAN NATIONAL CURRICULUM — GRADES 9 TO 13" (41-page PDF), compiled by the owner from NIE textbooks and syllabuses (nie.lk/edupub). The previous 46-subject NIE-verified catalogue is preserved in git history; its extracted structures remain in js/official-syllabus-generated.js / js/official-syllabus-imported.js for subjects not defined by js/official-syllabus-pdf.js.'
    }
  };
});
