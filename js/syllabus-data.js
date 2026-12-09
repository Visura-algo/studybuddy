/* StudyBuddy Syllabus Library — official document metadata (separate from PDFs).
   To add a subject later: download the ORIGINAL official PDF into
   assets/syllabus/, verify subject/version/language/source, then append one
   entry here. Never add unofficial notes/summaries/past papers, and never
   guess a version — if a document cannot be verified, add it with
   status 'unavailable' instead of inventing one.
   Source priority: National Institute of Education (nie.lk), then the
   Department of Examinations (doenets.lk). PDFs are preserved unmodified. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SB_SyllabusLibrary = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    documents: [
      {
        id: 'al-combined-mathematics',
        subject: 'Combined Mathematics',
        level: 'G.C.E. Advanced Level · Grades 12–13',
        levelKey: 'AL', stream: 'Physical Science', standard: 'GCE AL Combined Mathematics Syllabus',
        language: 'English',
        version: 'Effective from 2017',
        pages: 84,
        file: 'assets/syllabus/al-combined-mathematics-en.pdf',
        image: 'assets/images/notes-desk.jpg',
        icon: 'sigma', fb: '🧮', color: '#1769D2',
        status: 'available',
        sourceName: 'National Institute of Education (NIE), Sri Lanka',
        sourceUrl: 'https://nie.lk/pdffiles/tg/eALSyl%20ComMaths.pdf',
        retrieved: '2026-12-10',
        lastVerified: '2026-12-10'
      },
      {
        id: 'al-physics',
        subject: 'Physics',
        level: 'G.C.E. Advanced Level · Grades 12–13',
        levelKey: 'AL', stream: 'Physical Science · Biological Science', standard: 'GCE AL Physics Syllabus',
        language: 'English',
        version: 'Implemented from 2017',
        pages: 72,
        file: 'assets/syllabus/al-physics-en.pdf',
        image: 'assets/images/reading-room.jpg',
        icon: 'atom', fb: '⚛️', color: '#00B8D9',
        status: 'available',
        sourceName: 'National Institute of Education (NIE), Sri Lanka',
        sourceUrl: 'https://nie.lk/pdffiles/tg/eALSyl%20Physics.pdf',
        retrieved: '2026-12-10',
        lastVerified: '2026-12-10'
      },
      {
        id: 'al-chemistry',
        subject: 'Chemistry',
        level: 'G.C.E. Advanced Level · Grades 12–13',
        levelKey: 'AL', stream: 'Physical Science · Biological Science', standard: 'GCE AL Chemistry Syllabus',
        language: 'English',
        version: 'Implemented from 2017',
        pages: 77,
        file: 'assets/syllabus/al-chemistry-en.pdf',
        image: 'assets/images/reading-room.jpg',
        icon: 'flask-conical', fb: '🧪', color: '#FB923C',
        status: 'available',
        sourceName: 'National Institute of Education (NIE), Sri Lanka',
        sourceUrl: 'https://nie.lk/pdffiles/tg/eALSyl%20Chemistry.pdf',
        retrieved: '2026-12-10',
        lastVerified: '2026-12-10'
      },
      {
        id: 'al-biology',
        subject: 'Biology',
        level: 'G.C.E. Advanced Level · Grades 12–13',
        levelKey: 'AL', stream: 'Biological Science', standard: 'GCE AL Biology Syllabus',
        language: 'English',
        version: 'Implemented from 2017',
        pages: 80,
        file: 'assets/syllabus/al-biology-en.pdf',
        image: 'assets/images/forest-light.jpg',
        icon: 'leaf', fb: '🧬', color: '#34D399',
        status: 'available',
        sourceName: 'National Institute of Education (NIE), Sri Lanka',
        sourceUrl: 'https://nie.lk/pdffiles/tg/AL_Syl%20Biology2017.pdf',
        retrieved: '2026-12-10',
        lastVerified: '2026-12-10'
      },
      {
        id: 'al-ict',
        subject: 'Information & Communication Technology (ICT)',
        level: 'G.C.E. Advanced Level · Grades 12–13',
        levelKey: 'AL', stream: 'Technology', standard: 'GCE AL ICT Syllabus',
        language: 'English',
        version: 'Effective from 2017',
        pages: 63,
        file: 'assets/syllabus/al-ict-en.pdf',
        image: 'assets/images/minimal-desk.jpg',
        icon: 'cpu', fb: '💻', color: '#0EA5B7',
        status: 'available',
        sourceName: 'National Institute of Education (NIE), Sri Lanka',
        sourceUrl: 'https://nie.lk/pdffiles/tg/eALSyl%20ICT.pdf',
        retrieved: '2026-12-10',
        lastVerified: '2026-12-10'
      }
    ]
  };
});
