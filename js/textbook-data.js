/* StudyBuddy Textbook Library — AUTHORIZED learning materials only.
   Every entry below is an official National Institute of Education (NIE)
   publication whose original PDF was downloaded from nie.lk, verified from
   its title/copyright pages, and preserved unmodified in assets/textbooks/.
   No pirated books, no fabricated covers/metadata/links. Subjects without a
   verified book simply have no available entry (the page shows
   "Textbook not yet available." for empty filter results). */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SB_Textbooks = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    books: [
      {
        id: 'physics-resource-g12',
        title: 'Physics Resource Book — Grade 12 (Unit 1: Measurement, Unit 2: Mechanics)',
        subject: 'Physics', level: 'AL', levelLabel: 'G.C.E. Advanced Level', grade: 'Grade 12',
        stream: 'Physical Science',
        publisher: 'Department of Science, National Institute of Education', author: 'National Institute of Education',
        language: 'English', year: 2020, pages: 125, kind: 'Resource book',
        file: 'assets/textbooks/physics-resource-book-grade12-units1-2-en.pdf',
        sourceUrl: 'https://nie.lk/pdffiles/Physics%20Resource%20Book/Grade%2012%20Physics%20Unit%201%202%20en.pdf',
        status: 'available', color: '#0891B2', icon: 'atom', fb: '⚛️'
      },
      {
        id: 'cm-practice-questions',
        title: 'Combined Mathematics Practice Questions with Answers',
        subject: 'Combined Mathematics', level: 'AL', levelLabel: 'G.C.E. Advanced Level', grade: 'Grades 12–13',
        stream: 'Physical Science',
        publisher: 'Department of Mathematics, National Institute of Education', author: 'National Institute of Education',
        language: 'English', year: null, pages: 154, kind: 'Practice book (2017 syllabus)',
        file: 'assets/textbooks/combined-mathematics-practice-questions-en.pdf',
        sourceUrl: 'https://nie.lk/pdffiles/other/eALOM%20Combine%20Maths%20Pactical%20Question.pdf',
        status: 'available', color: '#6366F1', icon: 'calculator', fb: '🧮'
      },
      {
        id: 'cm-statics-1',
        title: 'Combined Mathematics Statics — Book I (Additional Reading Book)',
        subject: 'Combined Mathematics', level: 'AL', levelLabel: 'G.C.E. Advanced Level', grade: 'Grades 12–13',
        stream: 'Physical Science',
        publisher: 'Department of Mathematics, National Institute of Education', author: 'National Institute of Education',
        language: 'English', year: null, pages: 117, kind: 'Additional reading book',
        file: 'assets/textbooks/combined-mathematics-statics-1-en.pdf',
        sourceUrl: 'https://nie.lk/pdffiles/other/eALOM%20Com%20Maths%20Statics%20-Book-I.pdf',
        status: 'available', color: '#6366F1', icon: 'scale', fb: '⚖️'
      },
      {
        id: 'chemistry-resource-g12',
        title: 'Chemistry Resource Book — Grade 12 (General & Inorganic Chemistry)',
        subject: 'Chemistry', level: 'AL', levelLabel: 'G.C.E. Advanced Level', grade: 'Grade 12',
        stream: 'Physical Science · Biological Science',
        publisher: 'Department of Science, National Institute of Education', author: 'National Institute of Education',
        language: 'English', year: null, pages: 185, kind: 'Resource book (Units 1, 2, 3 & 6)',
        file: 'assets/textbooks/chemistry-resource-book-grade12-general-inorganic-en.pdf',
        sourceUrl: 'https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2012-%20Chemistry%20Resource%20Book-%20General%20&%20Inorganic%20Chemistry%20(Unit%201,%202,%203%20&%206)-%20English.pdf',
        status: 'available', color: '#FB923C', icon: 'flask-conical', fb: '🧪'
      },
      {
        id: 'biology-resource-g12',
        title: 'Biology Resource Book — Grade 12',
        subject: 'Biology', level: 'AL', levelLabel: 'G.C.E. Advanced Level', grade: 'Grade 12',
        stream: 'Biological Science',
        publisher: 'Department of Science, National Institute of Education', author: 'National Institute of Education',
        language: 'English', year: null, pages: 245, kind: 'Resource book',
        file: 'assets/textbooks/biology-resource-book-grade12-en.pdf',
        sourceUrl: 'https://nie.lk/pdffiles/other/eGr12OM%20BioResoBook.pdf',
        status: 'available', color: '#34D399', icon: 'leaf', fb: '🧬'
      },
      {
        id: 'ict-resource-g13',
        title: 'ICT Resource Book — Grade 13',
        subject: 'Information & Communication Technology', level: 'AL', levelLabel: 'G.C.E. Advanced Level', grade: 'Grade 13',
        stream: 'Technology',
        publisher: 'Department of Information Technology, National Institute of Education', author: 'National Institute of Education',
        language: 'English', year: null, pages: 171, kind: 'Teacher resource book',
        file: 'assets/textbooks/ict-resource-book-en.pdf',
        sourceUrl: 'https://nie.lk/pdffiles/other/eOMAL%20ICT%20Resource%20book.pdf',
        status: 'available', color: '#10B981', icon: 'cpu', fb: '💻'
      }
    ]
  };
});
