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

  /* National registry enrichment (2026-12-16): Department of Examinations
     subject numbers — O/L verified against the DoE O/L timetables 2025(2026)
     and 2026 (doenets.lk); A/L against the DoE subject-number list (codes
     spot-corroborated in DoE statistics/timetable documents). Grades are by
     level (O/L 9-11, A/L 12-13). Curriculum version 'current' = the syllabus
     in force for the 2025/2026 examinations; no reform years are encoded
     because no verified effective dates were published in sources checked.
     History of Sri Lanka has no standalone code (25A/25B/25C are the
     Sri-Lanka-combined history subjects) and stays code:null. */
  const OL_CODES = {"buddhism":"11","saivanery":"12","catholicism":"14","christianity":"15","islam-ol":"16","sinhala-lang-lit":"21","tamil-lang-lit":"22","english-lang":"31","mathematics":"32","history":"33","science":"34","music-oriental":"40","music-western":"41","music-carnatic":"42","art":"43","dancing-oriental":"44","dancing-bharata":"45","apprec-english-lit":"46","apprec-sinhala-lit":"47","apprec-tamil-lit":"48","apprec-arabic-lit":"49","drama-sinhala":"50","drama-tamil":"51","drama-english":"52","business-accounting":"60","geography":"61","civic-education":"62","entrepreneurship":"63","second-lang-sinhala":"64","second-lang-tamil":"65","pali":"66","sanskrit":"67","french":"68","german":"69","hindi":"70","japanese":"71","arabic":"72","korean":"73","chinese":"74","russian":"75","ict":"80","agriculture-food-tech":"81","aquatic-bioresources":"82","art-crafts":"84","home-economics":"85","health-pe":"86","communication-media":"87","design-construction":"88","design-mechanical":"89","design-electrical":"90","shorthand-sinhala":"92","shorthand-tamil":"93","shorthand-english":"94"};
  const AL_CODES = {"physics":"01","chemistry":"02","mathematics-al":"07","agricultural-science":"08","biology":"09","combined-mathematics":"10","higher-mathematics":"11","common-general-test":"12","general-english":"13","civil-technology":"14","mechanical-technology":"15","electrical-electronic-it":"16","food-technology":"17","agro-technology":"18","bio-resource-technology":"19","ict-al":"20","economics":"21","geography-al":"22","political-science":"23","logic-scientific-method":"24","history-india":"25A","history-europe":"25B","history-modern-world":"25C","home-economics-al":"28","communication-media-al":"29","business-statistics":"31","business-studies":"32","accounting":"33","buddhism-al":"41","hinduism-al":"42","christianity-al":"43","islam-al":"44","buddhist-civilization":"45","hindu-civilization":"46","islamic-civilization":"47","greek-roman-civ":"48","christian-civilization":"49","art-al":"51","dancing-indigenous":"52","dancing-bharatha-al":"53","music-oriental-al":"54","music-carnatic-al":"55","music-western-al":"56","drama-sinhala-al":"57","drama-tamil-al":"58","drama-english-al":"59","engineering-technology":"65","bio-systems-technology":"66","science-for-technology":"67","sinhala-al":"71","tamil-al":"72","english-al":"73","pali-al":"74","sanskrit-al":"75","arabic-al":"78","malay-al":"79","french-al":"81","german-al":"82","russian-al":"83","hindi-al":"84","chinese-al":"86","japanese-al":"87","korean-al":"88"};
  const AL_NAMES_EXTRA = {"11":["උසස් ගණිතය", "உயிரி் கணிதம்"],"33":["ගිණුම්කරණය", "கணக்கீடு"],"32":["ව්‍යාපාර අධ්‍යයනය", "வணிகக்கல்வி"],"21":["ආර්ථික විද්‍යාව", "பொருளியல்"],"31":["ව්‍යාපාර සංඛ්‍යානය", "வணிகப் புள்ளிவிபரவியல்"],"71":["සිංහල", "சிங்களம்"],"72":["දෙමළ", "தமிழ்"],"73":["ඉංග්‍රීසි", "ஆங்கிலம்"],"41":["බුද්ධ ධර්මය", "பௌத்தம்"],"42":["හින්දු ධර්මය", "இந்து சமயம்"],"43":["ක්‍රිස්තියානි ධර්මය", "கிறிஸ்தவம்"],"44":["ඉස්ලාම්", "இஸ்லாம்"],"45":["බෞද්ධ ශිෂ්ටාචාරය", "பௌத்த நாகரிகம்"],"46":["හින්දු ශිෂ්ටාචාරය", "இந்து நாகரிகம்"],"47":["ඉස්ලාම් ශිෂ්ටාචාරය", "இஸ்லாமிய நாகரிகம்"],"49":["ක්‍රිස්තියානි ශිෂ්ටාචාරය", "கிறிஸ்தவ நாகரிகம்"],"48":["ග්‍රීක හා රෝම ශිෂ්ටාචාරය", "கிரேக்க உரோம நாகரிகம்"],"22":["භූගෝල විද්‍යාව", "புவியியல்"],"23":["දේශපාලන විද්‍යාව", "அரசியல் விஞ்ஞானம்"],"25A":["ශ්‍රී ලංකා හා ඉන්දිය ඉතිහාසය", "இலங்கை, இந்திய வரலாறு"],"25B":["ශ්‍රී ලංකා හා යුරෝපා ඉතිහාසය", "இலங்கை, ஐரோப்பிய வரலாறு"],"25C":["ශ්‍රී ලංකා හා නූතන ලෝක ඉතිහාසය", "இலங்கைக நவீன உலக வரலாறு"],"24":["තර්ක ශාස්ත්‍රය හා විද්‍යාත්මක ක්‍රමය", "அளவையியலும் விஞ்ஞான முறையும்"],"29":["සන්නිවේදනය සහ මාධ්‍ය අධ්‍යයනය", "தொடர்பாடலும் ஊடகக்கற்கையும்"],"28":["ගෘහ ආර්ථික විද්‍යාව", "மனைப் பொருளியல்"],"74":["පාලි", "பாளி"],"75":["සංස්කෘත", "சமஸ்கிருதம்"],"78":["අරාබි", "அரபு"],"79":["මැලේ", "மலாய்"],"81":["ප්‍රංශ", "பிரெஞ்சு"],"82":["ජර්මන්", "ஜேர்மன்"],"83":["රුසියාන්", "ருஷியன்"],"84":["හින්දි", "ஹிந்தி"],"86":["චීන", "சீன மொழி"],"87":["ජපන්", "ஜப்பான்"],"88":["කොරියන්", "கொரியன்"],"51":["චිත්‍ර කලාව", "சித்திரக்கலை"],"54":["පෙරදිග සංගීතය", "கீழைத்தேய சங்கீதம்"],"56":["බටහිර සංගීතය", "மேலைத்தேய சங்கீதம்"],"55":["කර්ණාටක සංගීතය", "கர்நாடக சங்கீதம்"],"52":["නර්තනය (දේශීය)", "நாட்டியம் (தேசிய)"],"53":["නර්තනය (භරත)", "நாட்டியம் (பரதம்)"],"57":["නාට්‍ය හා රංග කලාව (සිංහල)", "நாடகமும் அரங்கியலும் (சிங்களம்)"],"58":["නාට්‍ය සහ රංග කලාව (දෙමළ)", "நாடகமும் அரங்கியலும் (தமிழ்)"],"59":["නාට්‍ය සහ රංග කලාව (ඉංග්‍රීසි)", "நாடகமும் அரங்கியலும் (ஆங்கிலம்)"],"14":["සිවිල් තාක්ෂණවේදය", "குடிசார் தொழில்நுட்பவியல்"],"15":["යාන්ත්‍රික තාක්ෂණවේදය", "பொறிமுறை தொழில்நுட்பவியல்"],"16":["විදුලිය , ඉලෙක්ට්‍රොනික හා තොරතුරු තාක්ෂණවේදය", "மின்,இலத்திரன், தகவல் தொழில்நுட்பவியல்"],"17":["ආහාර තාක්ෂණවේදය", "உணவுத் தொழில்நுட்பவியல்"],"18":["කෘෂි තාක්ෂණවේදය", "விவசாாயத் தொழில்நுட்பவியல்"],"19":["ජෛව සම්පත් තාක්ෂණවේදය", "உயிர் வளத் தொழில்நுட்பவியல்"],"65":["ඉංජිනේරු තාක්ෂණවේදය", "பொறியியற் தொழில்நுட்பவியல்"],"66":["ජෛව පද්ධති තාක්ෂණවේදය", "உயிர் முறைமைகள் தொழில்நுட்பவியல்"],"67":["තාක්ෂණවේදය සඳහා විද්‍යාව", "தொழில்நுட்பவியலுக்கான விஞ்ஞானம்"],"20":["තොරතුරු හා සන්නිවේදන තාක්ෂණවේදය", "தகவல் தொடர்பாடல் தொழில்நுட்பவியல்"],"13":["සාමාන්‍ය ඉංග්‍රීසි", "பொது ஆங்கிலம்"],"12":["සාමාන්‍ය පොදු පරීක්ෂණය", "பொதுச் சாதாரண பரீட்சை"]};
  ALL.forEach(s => {
    const codes = s.level === 'OL' ? OL_CODES : AL_CODES;
    s.code = codes[s.id] || null;
    s.grades = s.level === 'OL' ? [9, 10, 11] : [12, 13];
    s.curriculumVersion = 'current';
    const extra = AL_NAMES_EXTRA[s.code];
    if (extra) { if (!s.si) s.si = extra[0]; if (!s.ta) s.ta = extra[1]; }
  });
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
    verification: { status: 'verified-names-codes-2026', sourceNote: 'Subject names and DoE examination codes cross-checked 2026-12-16 against Department of Examinations sources (doenets.lk): O/L timetable 2025(2026) and 2026 (53/53 codes), A/L subject-number list (63/64 catalogue entries coded; History of Sri Lanka has no standalone code). Topic structures exist only where verified NIE/DoE syllabus documents are recorded.' }
  };
});
