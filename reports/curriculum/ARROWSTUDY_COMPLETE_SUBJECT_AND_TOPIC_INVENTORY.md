# ArrowStudy — Complete Subject and Topic Inventory

Generated mechanically from production data files by `scripts/generate-release-inventory.js`.
No hand-written topic lists. Re-run the generator after any data change.

- Catalogue registry: `js/curriculum-data.js` (SB_Curriculum.ALL)
- Official syllabus structures: `js/official-syllabus-data.js` + `js/official-syllabus-generated.js` + `js/official-syllabus-imported.js` (browser merge order)
- Textbook layer: `js/textbook-curriculum.js` (SB_TextbookCurriculum.books, NIE/edupub textbook tables of contents)
- Extraction register: `data/syllabus-extraction-status.json`

Topic counts below count BOTH layers separately. "Official leaves" = official topics/subtopics trackable in the app. "Textbook trackable" = textbook chapters/topics/subtopics trackable in the app. A subject in multiple streams is ONE unique subject.

## Summary counts (unique subjects)

| Level | Unique subjects | With official-syllabus structure | With ≥1 extracted textbook | With neither |
|---|---|---|---|---|
| O/L (Grades 9–11) | 35 | 35 | 10 | 0 |
| A/L (Grades 12–13) | 23 | 23 | 9 | 0 |

Totals: 58 unique subjects · official-syllabus leaves 795 · textbook chapters 416, topics 669, subtopics 63 (catalogue subjects only; textbook layer also holds non-catalogue slugs — see gap analysis).

## 1. O/L subjects (Grades 9–11)

### Buddhism (`buddhism`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 11
- Category: foundation
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 18 topics, 0 subtopics, 18 trackable leaves
- Textbook layer: 3 book(s), 0 extracted, 3 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Life and Teachings of the Buddha
  - The Four Noble Truths and the Noble Eightfold Path
  - Buddhist Ethics and Moral Conduct (Panchasila & Dasa Kusala)
  - History of Buddhism in Sri Lanka
  - Buddhist Culture, Festivals, and Sacred Places
  - Meditation (Samatha & Vipassana) and Mental Development
- Unit 2: Grade 10
  - Life of the Buddha and His Mission
  - The Three Characteristics (Tilakkhana) and Four Noble Truths
  - Buddhist Ethics, Social Philosophy, and Sigalovada Sutta
  - History of Buddhism and the Three Councils
  - Buddhist Literature, Culture, and Art in Sri Lanka
  - Mental Development and Meditation Practices
- Unit 3: Grade 11
  - Fundamental Doctrines: Dependent Origination (Paticcasamuppada) and Kamma
  - The Noble Eightfold Path and Mental Culture
  - Buddhist Social Ethics, Governance, and Economic Philosophy
  - History of Buddhism in Sri Lanka: Anuradhapura to Modern Era
  - Buddhist Literature, Stupas, Art, and Architecture
  - Buddhism and Contemporary Global Challenges

### Catholicism (`catholicism`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: foundation
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 18 topics, 0 subtopics, 18 trackable leaves
- Textbook layer: 9 book(s), 3 extracted, 6 pending · 75 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Sacred Scripture and the Old Testament
  - Life, Teachings, and Parables of Jesus Christ
  - The Sacraments and Liturgical Worship
  - The Church, History, and the Lives of Saints
  - Christian Ethics, Conscience, and Social Justice
  - Prayer, Fasting, and Living the Gospel Values
- Unit 2: Grade 10
  - Divine Revelation and the Old Testament Covenants
  - The Gospel Accounts and the Ministry of Jesus Christ
  - The Paschal Mystery and Resurrection
  - The Seven Sacraments and Liturgical Life
  - Christian Morality, Commandments, and Social Teaching
  - History of the Catholic Church in Sri Lanka
- Unit 3: Grade 11
  - The Mystery of the Holy Trinity and the Church
  - New Testament Epistles and Apostolic Tradition
  - Sacraments of Vocation and Christian Mission
  - Christian Moral Theology, Human Dignity, and Bioethics
  - Ecumenism and Inter-Religious Dialogue
  - Catholic Social Doctrine and Justice in Society

**Textbook topics (complete list, extracted books only):**

- *Catholicism* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/Catholicism%2010%20E/katholika%20G-10%20E.pdf)
  - Ch 1: Classification of Biblical Books of the old Testament
  - Ch 2: Classification of Biblical Books of the New Testament
  - Ch 3: Classification of Epistles
  - Ch 4: Apocalyptic Literature
  - Ch 5: Wisdom Literature
  - Ch 6: Paschal Mystery
  - Ch 7: The Early Christian Community
  - Ch 8: St. Paul
  - Ch 9: St. Peter
  - Ch 10: Characteristics of the Holy Church
  - Ch 11: Sri Lankan Catholic Church
  - Ch 12: The Holy Eucharist
  - Ch 13: Paschal Meal
  - Ch 14: Sacrifice of Calvary
  - Ch 15: Generous and Exemplary Lives
  - Ch 16: Love of God
  - Ch 17: A Society of Love
  - Ch 18: Let Us Protect Precious Human Life
  - Ch 19: Pure Heart and Chaste Life
  - Ch 20: Material Possessions are in view of Treasures in Heaven
  - Ch 21: Let Us Live Truthfully
  - Ch 22: Liturgical Year
  - Ch 23: Holy Mass
  - Ch 24: The High Priestly Prayer
  - Ch 25: Prayer at Gethsemane
- *Catholicism* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/Catholicism%2011%20E/katholika%20G-11%20E.pdf)
  - Ch 1: Pentatuech
  - Ch 2: The Deuterocanonical Books
  - Ch 3: The Prophets of Israel
  - Ch 4: Gospels
  - Ch 5: Creation
  - Ch 6: Fall of man into sin
  - Ch 7: Exodus
  - Ch 8: The Covenant of Sinai
  - Ch 9: St. John the Baptist
  - Ch 10: The Mission of Jesus Christ
  - Ch 11: Kingdom of God
  - Ch 12: Baptism and Confirmation
  - Ch 13: The Sacraments of  Healing
  - Ch 14: Holy Orders
  - Ch 15: Sacrament of Matrimony
  - Ch 16: Religious  Life
  - Ch 17: Missionary Activity of Laity
  - Ch 18: Protecting the Environment
  - Ch 19: Peace
  - Ch 20: Spiritual and Corporal Works of Mercy
  - Ch 21: Precepts of the Church
  - Ch 22: The Lord's Prayer
  - Ch 23: Marian Devotion
  - Ch 24: Liturgy of Hours (Divine Office)
  - Ch 25: Meditation
- *Catholicism* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/Catholicism%20G-9%20E/catholicism%20G-9.pdf)
  - Ch 1: Classification of the Old Testament Books
  - Ch 2: Classification of the New Testament Books
  - Ch 3: The Book of Psalms
  - Ch 4: Synoptic Gospels
  - Ch 5: The Gospel of St. John
  - Ch 6: Fall of Man to Sin
  - Ch 7: Cain and Abel
  - Ch 8: Flood and the Covenant with Noah
  - Ch 9: The Judges
  - Ch 10: The Kings
  - Ch 11: Righteous Life
  - Ch 12: Conversion
  - Ch 13: Sacrament of Reconciliation
  - Ch 14: Sacrament of the Anointing of the sick
  - Ch 15: The Rite of the Anointing of the Sick
  - Ch 16: Protect One’s life
  - Ch 17: Protecting the Lives of Others
  - Ch 18: Do Not Commit Adultery
  - Ch 19: You shall not Covet Your Neighbour’s Wife
  - Ch 20: Exemplary Lives
  - Ch 21: What is Asked in Prayer will be given
  - Ch 22: Ask Good Things in Prayer
  - Ch 23: The Canticles
  - Ch 24: Types of Prayer
  - Ch 25: AsIPA

### Christianity (`christianity`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: foundation
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 18 topics, 0 subtopics, 18 trackable leaves
- Textbook layer: 7 book(s), 0 extracted, 7 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Introduction to the Bible (Old and New Testaments)
  - The Ministry, Miracles, and Teachings of Jesus
  - The Early Church and Missionary Journeys
  - Christian Worship, Festivals, and Sacraments
  - Moral Living, Forgiveness, and Service to Others
  - Faith in Daily Life and Community Harmony
- Unit 2: Grade 10
  - Old Testament Prophets and Key Figures
  - Life, Teachings, and Parables of Jesus
  - The Acts of the Apostles and the Early Church
  - Epistles of St. Paul and Christian Doctrine
  - Christian Ethics, Worship, and Social Service
  - Church History and Ecumenism in Sri Lanka
- Unit 3: Grade 11
  - The Sermon on the Mount and Kingdom Values
  - The Passion, Death, and Resurrection of Christ
  - Growth of the Early Church and Key Epistles
  - Christian Responsibility, Stewardship, and Social Ethics
  - Reformation, Modern Church History, and Sri Lankan Context
  - Living Christian Faith in a Pluralistic Society

### Islam (`islam-ol`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: foundation
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 18 topics, 0 subtopics, 18 trackable leaves
- Textbook layer: 7 book(s), 0 extracted, 7 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Al-Quran and Hadith: Primary Sources of Guidance
  - Articles of Faith (Iman) and Pillars of Islam
  - Life and Character of Prophet Muhammad (PBUH)
  - Islamic Worship (Salah, Zakah, Sawm, Hajj)
  - Islamic Ethics, Family Values, and Social Responsibility
  - History of Islam and Contributions to Civilization
- Unit 2: Grade 10
  - Al-Quran and Sunnah: Foundations of Islamic Law
  - Aqeedah (Beliefs) and Articles of Faith
  - Fiqh: Salah, Zakah, Sawm, and Hajj
  - Seerah: Life of Prophet Muhammad (PBUH) and the Rightly Guided Caliphs
  - Akhlaq: Islamic Moral Conduct and Family Law
  - History of Muslims in Sri Lanka
- Unit 3: Grade 11
  - Tafsir (Quranic Exegesis) and Sciences of Hadith
  - Islamic Jurisprudence (Fiqh): Transactions and Social Laws
  - Islamic History: Umayyad, Abbasid, and Golden Age
  - Islamic Ethics, Human Rights, and Social Harmony
  - Economic Principles in Islam (Zakah, Charity, Prohibition of Riba)
  - Contemporary Issues and Muslim Contributions in Sri Lanka

### Saivanery (`saivanery`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: foundation
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 18 topics, 0 subtopics, 18 trackable leaves
- Textbook layer: 4 book(s), 0 extracted, 4 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Foundations of Saivism and Sacred Texts (Vedas, Agamas, Thirumurai)
  - The Concept of God, Soul, and Bondage (Pati, Pasu, Pasa)
  - Lives and Teachings of the Nayanmars (Saints)
  - Temple Worship, Rituals, and Sacred Symbols
  - Hindu Festivals, Traditions, and Cultural Practices
  - Ethics, Dharma, and Yoga for Daily Living
- Unit 2: Grade 10
  - Vedas, Agamas, and the Twelve Thirumurai
  - Saiva Siddhanta Philosophy (Pati, Pasu, Pasa)
  - The Four Paths (Charya, Kriya, Yoga, Jnana)
  - Lives and Works of the Nayanmars
  - Temple Architecture, Festivals, and Rituals
  - Saiva Ethics and Cultural Heritage in Sri Lanka
- Unit 3: Grade 11
  - Philosophical Texts: Sivagnana Bodham and Meykanda Sastras
  - Thirumurai, Thevaram, and Thiruvasagam Appreciation
  - Karma, Rebirth, and Liberation (Mukti)
  - Temple Worship, Agamic Rituals, and Festivals
  - Saiva Saints and Reformers in Sri Lanka (Arumuga Navalar)
  - Saiva Ethics, Vegetarianism, and Environmental Care

### Sinhala Language & Literature (`sinhala-lang-lit`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 21
- Category: foundation
- Languages (catalogue): Sinhala English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 59 topics, 0 subtopics, 59 trackable leaves
- Textbook layer: 3 book(s), 0 extracted, 3 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Appreciation of Poetry
  - Sinhala Alphabet and Spelling
  - Ancient Prose Literature
  - Word Division and Grammar Rules
  - Appreciation of Short Stories and Novels
  - Sandhi and Samasa / Compound Words
  - Letters and Practical Writing
  - Folk Literature and Folk Poetry
  - Sentence Rules and Voices
  - Essay and Report Writing
- Unit 2: Grade 10
  - A Story from the Past
  - The Sinhala Alphabet
  - Regional Idioms / Usage
  - The Creation of the Monastery
  - Dr. C. W. W. Kannangara
  - Road Builders
  - Literature that Creates Taste through Language
  - This is Our Noble Motherland
  - Active Voice and Passive Voice Sentences
  - Newspaper Feature Articles
  - Customs Associated with Ancient Livelihoods
  - Poetry Creation
  - Dr. T. B. Jayah
  - Torokkova
  - Lande Nisaru No Karan Apa Siyala
  - Ethepul Ama Hallen
  - Professor Senaka Bibile
  - Disaster Management
  - Sandhi / Word Joining
  - Ancient Houses of Sri Lanka
  - Mini Gana Sandes Vaenumin
  - Deepavali Festival
  - Criticism of Literary Works
- Unit 3: Grade 11
  - Dalada Perahera
  - Folk Poems Expressing Sorrow
  - Alphabet and Spelling
  - The Encyclopedia
  - The Glory of Language
  - Sentence Rules
  - Sentence / Essay Writing
  - Literary Appreciation and Criticism
  - Diyawara Sirisara
  - Sir Ivor Jennings
  - Inflections / Cases
  - Details on How the Language Was Born
  - Use of Multimedia
  - Regional Word Patterns
  - Samasa / Compound Words
  - A Man Who Made Grief a Taste
  - Prathyartha Nouns
  - Mihiliya Nalale Anjana Tilake
  - Balangodin Gaelu Paenasara Meth Gangula
  - Language in Contemporary Literary Works
  - The Water Flower / Fountain
  - Newspaper Reports, Notices, and Practical Writing
  - Subhashithaya
  - Recreating Experiences
  - The Jurassic Era of Sri Lanka
  - Thala Mala Pipila

### Tamil Language & Literature (`tamil-lang-lit`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 22
- Category: foundation
- Languages (catalogue): Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 25 topics, 0 subtopics, 25 trackable leaves
- Textbook layer: 5 book(s), 0 extracted, 5 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Appreciation of Poetry
  - Orthography and Phonology
  - Prose Literature
  - Morphology and Sandhi
  - Short Stories and Novels
  - Syntax and Sentence Types
  - Practical Writing & Letters
  - Folk Literature
  - Essay and Report Writing
- Unit 2: Grade 10
  - Classical and Modern Poetry Appreciation
  - Prose Essays and Literary Comprehension
  - Phonology, Orthography, and Sandhi Rules
  - Morphology, Noun/Verb Conjugation, and Cases
  - Syntax, Active/Passive Voice, and Sentence Transformation
  - Short Stories, Novels, and Folk Literature
  - Formal Letters, Reports, and Practical Writing
  - Creative Essay Writing and Literary Criticism
- Unit 3: Grade 11
  - Classical Poetry, Devotional Literature, and Modern Verse
  - Prose Essays, Biographies, and Critical Reading
  - Advanced Grammar: Sandhi, Word Formation, and Inflections
  - Syntax, Transformation of Sentences, and Punctuation
  - Literary Devices, Figures of Speech, and Appreciation
  - Short Stories, Novels, and Folk Literature Analysis
  - Formal Correspondence, Reports, Notices, and Precis Writing
  - Creative Essay Writing and Exam-Oriented Comprehension

### English Language (`english-lang`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 31
- Category: foundation
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 34 topics, 0 subtopics, 34 trackable leaves
- Textbook layer: 6 book(s), 4 extracted, 2 pending · 34 chapters, 282 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Let's Explore
  - May I Help You?
  - Meeting People
  - Be Happy, Be Healthy
  - Friends
  - Great Expectations
  - Leisure
  - Inventions
  - People Who Changed the World
  - Beyond the Horizon
- Unit 2: Grade 10
  - People
  - On Your Way
  - Travel
  - Let's Talk
  - Best Practices
  - Information
  - Learning Is Fun
  - Healthy Food
  - Nature
  - Personality
  - The Right Career
  - Success
  - Future
  - Sports
- Unit 3: Grade 11
  - Our Responsibilities
  - Fables
  - Great Lanka
  - For a Better Tomorrow
  - Best Use of Time
  - A Moment of Fun
  - A Simple Living
  - Reading is Fun
  - Enigma
  - Choices in Life

**Textbook topics (complete list, extracted books only):**

- *English Pupils Book - New syllsbus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/english%20PB%20G-11/book.pdf)
  - Ch 1: 
    - ,1.2,1.3,1 Activity   1
    - , 5.2, 5.6, 5.7, 6.2 Activity
    - , 5 Activity   5
    - , 1 Activity   1
    - , 5 Activity   4
    - , 5.6, 7.1, 7 Activity 11
    - , 1.3, 8 Activity   2
    - , 1 Activity 1
    - ,1.2, 8 Activity 10
    - Activity
    - , 4.3, 5.3, 7 Activity   9
    - , 1 Activity   1
  - Ch 2: 
    - , 2 Activity   2
    - Activities 12,
    - , 2.7, 4.7, 8 Activity   7
    - , 2 Activity 10
    - , 5 Activity   8
  - Ch 3: 
    - , 5.3, 7 Activity   9
    - , 7 Activity   7
    - Activity
    - Activities 9,10
    - , 3 Activity   4
    - Activity
    - Activity
    - Activity
    - , 3 Activity   4
    - Activity Dear Student, Please do not write anything in this book. Use your exercise book to do the activities that appear here.
  - Ch 4: 
    - Activity
    - , 5.2, 6.2, 6.6, 6.9 Activity
    - , 7.1, 7 Activity   9
    - , 5.6, 5.8, 8 Activity 10
    - , 6 Activity   2
    - , 6 Activity   3
    - , 5.3, 5 Activity   8
    - , 5.2, 5 Activity   11
    - , 6 Activity 12
    - , 1.1, 1.3, 5 Activity 9
    - Activity
    - , 4 Activities 5,6,7
    - , 5 Activity   8
    - , 4.7, 5 Activity   3
    - , 8 Activity   7
    - Activity
    - , 4.7, 5 Activity   9
  - Ch 5: 
    - Activity
    - , 8.9, 8.13, 8 Activity   1
    - Activity
    - , 7.5, 8 Activity   6
    - , 6.1, 6 Activity 10
    - Activity
    - Activity
    - , 5 Activity   5
    - , 5.6, 6 Activity   1
    - Activity
    - , 5 Activity   6
    - , 5 Activity   9
    - , 5.3, 5 Activity 11
    - Activity
    - Activity
    - Activity
    - Activity
    - , 7 Activity 8
    - Activity
    - Activity
    - , 6 Activity   1
    - Activity
    - , 6 Activities 3,4,5
    - , 5 Activity   2
    - , 7 Activity   8
    - , 6.8, 7 Activity 10
    - , 5 Activity   1
    - Activity
    - Activity
  - Ch 6: 
    - Activity
    - , 6.7, 8 Activity   8
    - Activity
    - 1 Activity 11
    - Activity
    - Activity
    - 1 Activity   6
    - Activities 3,4
    - Activity
    - , 8 Activity 12
    - , 8 Activity 14
    - , 7 Activity   3
    - 1 Activity 14
    - Activity
    - Activity
    - Activity
    - , 6 Activity   4
    - 0 Activity 10
  - Ch 7: 
    - Activity
    - Activity
    - Activity
    - , 7 Activity   8
    - Activity
    - Activity
    - , 7.8, 8 Activity 12
    - Activity
    - Activity
    - Activity
    - Activity
    - , 7 Activity 10
    - Activity
    - , 8 Activity   1
    - Activities 16,17
    - Activity
    - Activity
    - Activity
    - Activity
    - Activity
  - Ch 8: 
    - , 8.6, 8 Activity   3
    - 3 Activity 13
    - 4 Activity   4
    - Activity
    - , 8.12, 8.13, 8 Activity   5
    - 8 Activity 15
    - 3 Activity   1
    - Activity
    - Activity
    - Activity
    - 5 Activities 12,13
    - , 8 Activity   7
    - 6 Activity   5
    - Activity
    - 8 Activity 11
- *English work book - New syllabus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/en%20wb%20g-11/english%20WBg-11.pdf)
  - Ch 1: Our Responsibilities
  - Ch 4: For A Better Tomorrow
  - Ch 5: Best Use of  Time
  - Ch 6: A Moment of  Fun
  - Ch 7: A Simple Living
  - Ch 8: Reading is Fun
  - Ch 9: Enigma
  - Ch 10: Choices in Life
- *English Pupils Book - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/en%20pb%20g-9/english%20pb%20G-9.pdf)
  - Ch 1: 
    - Pronounces English words properly
    - Reads aloud different types of texts accurately and meaningfully
    - Pronounces English words and phrases properly 2. Uses mechanics of writing with understanding
    - , 1 Activity 1
    - , 2.6, 8 Activity 1
    - , 2 Activity 4
    - , 2 Activity 9
    - , 7.2, 8.8, 8 Activity 12
    - , 1.2, 5.2, 5 Activities 1, 2
    - , 5.2, 5 Activity 6
    - , 1 Activity 1
    - Activity
    - , 5 Activity 4
    - Activity
    - , 1.2, 3.5, 5.2, 5 Activity 1
    - Activity
    - , 1 Activity 6
    - , 6 Activity 1
    - , 5.5, 5 Activity 1
    - Activity
    - Activities 10,
    - , 5 Activity 16
  - Ch 2: 
    - Uses commas with understanding 3. Engages in active listening and responds appropriately
    - Activity
  - Ch 3: 
    - Listens to a simple text for specific information
    - Listens and transfers information to other forms
    - Identifies different information patterns and uses of word stress
    - Activity
    - Activity
    - , 3 Activity 4
    - Activity
    - , 3 Activity 5
    - Activity
    - Activity
    - Activity
  - Ch 4: Building up vocabulary using words appropriately and accurately to convey precise meaning
    - Finds synonyms and antonyms for given words
    - Uses affixes to change the word class and the meaning of words
    - Forms the plurals of nouns
    - Uses nouns, verbs, adjectives and adverbs appropriately
    - Uses collective nouns and compound nouns properly 5. Extracts necessary information from various types of texts
    - Activities 3,
    - Activity
    - Activity
    - Activities 6,
    - , 5 Activity 3
    - Activity
    - Activity
    - Activities 10, 11,
    - Activity
  - Ch 5: 
    - Uses visual clues to derive the meaning of texts
    - Extracts specific information from various types of simple texts
    - Transfers information into other forms
    - Reads and responds to simple poems
    - Reads and responds to simple folk tales
    - Extracts the general ideas of a text
    - Infers ellipted information
    - Infers implied information
    - Recognizes the organization of a text 6. Uses English grammar for the purpose of accurate and effective communication
    - Activity
    - Activity
    - Activities 2,
    - Activity
    - Activity
    - Activity
    - Activity
    - Activity
    - Activity
    - , 5.3, 7 Activity 7
    - , 5.6, 5 Activities 12, 13
    - Activity
    - Activity
    - , 5 Activity 11
    - , 8.8, 7 Activity 13
    - Activity
    - , 5 Activity 8
    - Activity
    - Activity
    - , 5 Activity 11
    - Activity
    - Activity
    - Activity
    - , 4 Activity 8
    - Activity
    - , 5 Activity 5
    - Activity
    - , 5 Activity 8
    - Activity
    - Activity
    - , 5 Activity 15
  - Ch 6: 
    - Construct simple sentences
    - Uses pronouns appropriately
    - Uses adjectives properly
    - Uses prepositions appropriately
    - Uses conjunctions appropriately
    - Uses adverbs appropriately
    - Uses the conditional clauses appropriately
    - Uses reported speech accurately
    - Activity
    - , 8 Activity 8
    - Activity
    - Activity
    - Activities 9,
    - Activity
    - Activity
    - Activity
    - Activity
    - Activity
    - Activities 3,
    - 0 Activities 4, 5, 6
    - 0 Activity 7
    - 1 Activity 3
  - Ch 7: Uses English creatively and innovatively in written communication
    - Writes descriptions of people, animals, places and things
    - Describes pictures
    - Writes for personal purposes
    - Writes instructions
    - Writes simple compositions on different types of texts
    - Writes poems and stories
    - Writes for official purposes 8. Communicates clearly, fluently and concisely
    - Activity
    - Activity
    - , 8 Activity 3
    - Activity
    - Activity
    - Activity
    - , 7 Activity 11
    - Activity
    - Activity
    - Activity
    - , 5 Activity 9
    - Activity
    - Activity
    - Activity
  - Ch 8: 
    - Describes people, animals and objects using simple sentence patterns
    - Speaks on familiar topics
    - Describes the position of things accurately
    - Describes pictures
    - Describes past events and actions properly
    - Uses question words to get information
    - Uses language in a variety of contexts
    - Describes future events
    - Engages in telephone conversations No. of Competency Levels Competency
    - 3 Activity 5
    - Activity
    - 1 Activity 3
    - Activity
    - 4 Activity 3
    - 2 Activity 8
    - 1 Activity 9
    - 4 Activity 4
    - 3 Activity 1
    - , 8.8, 8 Activity 3
    - , 7 Activity 9
    - 2 Activity 7
    - 5 Activity 3
    - Activity
    - , 8 Activity 17
- *English Workbook - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/en%20wb%20g-9/en%20wb%20g-9.pdf)
  - Ch 01: EVERYBODY'S GOOD AT SOMETHING
  - Ch 02: MAY I HELP YOU?
  - Ch 03: MEETING
  - Ch 04: EXTINCT FRIENDS
  - Ch 05: A SECOND CHANCE CALLED TOMORROW
  - Ch 06: ART
  - Ch 07: WHERE WE ARE
  - Ch 08: SUCCESS THROUGH CREATIVITY
  - Ch 09: THE GREATEST WEALTH
  - Ch 10: BE HAPPY, BE BRIGHT, BE YOU!

### Mathematics (`mathematics`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 32
- Category: foundation
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 84 topics, 0 subtopics, 84 trackable leaves
- Textbook layer: 26 book(s), 13 extracted, 13 pending · 83 chapters, 5 topics, 0 subtopics · ⚠ 4 legacy-font mojibake title(s)
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Number Patterns
  - Binary Numbers
  - Fractions
  - Percentages
  - Algebraic Expressions
  - Factors of Algebraic Expressions
  - Axioms
  - Angles Related to Straight Lines and Parallel Lines
  - Liquid Measurements
  - Direct Proportion
  - Calculator
  - Indices
  - Rounding Off and Scientific Notation
  - Loci and Constructions
  - Equations
  - Angles of a Triangle
  - Formulae
  - Circumference of a Circle
  - Pythagorean Relation
  - Graphs
  - Inequalities
  - Sets
  - Area
  - Probability
  - Angles of Polygons
  - Algebraic Fractions
  - Scale Diagrams
- Unit 2: Grade 10
  - Perimeter
  - Square Root
  - Fractions
  - Binomial Expressions
  - Congruence of Triangles
  - Area
  - Factors of Quadratic Expressions
  - Triangles I
  - Inverse Proportion
  - Data Representation
  - Least Common Multiple of Algebraic Expressions
  - Algebraic Fractions
  - Percentages
  - Equations
  - Parallelograms I
  - Parallelograms II
  - Sets
  - Logarithms I
  - Logarithms II
  - Graphs
  - Rate
  - Formulae
  - Arithmetic Progressions
  - Algebraic Inequalities
  - Frequency Distributions
  - Chords of a Circle
  - Constructions
  - Surface Area and Volume
  - Probability
  - Angles in a Circle
  - Scale Diagrams
  - Triangles II (Midpoint Theorem)
- Unit 3: Grade 11
  - Real Numbers
  - Indices and Logarithms I
  - Indices and Logarithms II
  - Surface Area of Solids
  - Volume of Solids
  - Binomial Expressions
  - Algebraic Fractions
  - Areas of Plane Figures between Parallel Lines
  - Percentages
  - Stock Market
  - Equations
  - Equiangular Triangles
  - Data Representation and Interpretation
  - Geometric Progressions
  - Pythagoras' Theorem
  - Trigonometry
  - Matrices
  - Inequalities
  - Cyclic Quadrilaterals
  - Tangents
  - Constructions
  - Sets
  - Probability
  - Graphs of Functions
  - Scale Diagrams and Bearings

**Textbook topics (complete list, extracted books only):**

- *Mathematics Part 1 - New Syllabus* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/maths%20g-10%20p-I%20s/maths%20g-10%20p-I%20E.pdf)
  - Ch 1: Perimeter
  - Ch 2: Square Root
  - Ch 3: Fractions
  - Ch 4: Binomial Expressions
  - Ch 5: Congruence of Triangles
  - Ch 6: Area
  - Ch 7: Factors of Quadratic Expressions
  - Ch 8: Triangles I
  - Ch 9: Triangles II
  - Ch 10: Inverse Proportions
  - Ch 11: Data Representation
  - Ch 12: Least Common Multiple of Algebraic Expressions
  - Ch 13: Algebraic Fractions
  - Ch 14: Percentages
  - Ch 15: Equations
  - Ch 16: Parallelograms I
  - Ch 17: Parallelograms II
  - Ch 18: Sets
- *Mathematics Part II - New Syllabus* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/maths%20G-10%20P-II%20E/maths%20P-II%20G-10%20E.pdf)
  - Ch 19: Logarithms I
  - Ch 20: Logarithms II
  - Ch 21: Graphs
  - Ch 22: Rate
  - Ch 23: Formulae
  - Ch 24: Arithmetic Progressions
  - Ch 25: Algebraic Inequalities
  - Ch 26: Frequency Distributions
  - Ch 27: Chords of a Circle
  - Ch 28: Constructions
  - Ch 29: Surface Area and Volume
  - Ch 30: Probability
  - Ch 31: Angles in a Circle
  - Ch 32: Scale Diagrams
- *ගණිතය - I කොටස - නව විෂය නිර්දේශය* — G10, Sinhala, edupub.gov.lk (http://edupub.gov.lk/Administrator/Sinhala/10/maths%20g-10%20p-I%20s/maths%20g-10%20p-I%20S.pdf)
  - Ch 4: 
    - ;a 5;a w;r fjki = 5 − 4.84 = 0
  - Ch 16: ys j¾.uQ,h 4 nj;a
- *கணிதம் I - புதிய பாடத் திட்டம்* — G10, Tamil, edupub.gov.lk (http://edupub.gov.lk/Administrator/Tamil/10/maths%20g-10%20p-I%20T/Maths%20Gr%2010%20P%20I%20(T).pdf)
  - Ch 1: Cß ÁºUP‰»®
  - Ch 4: Cß ÁºUP‰»®
    - E® 5.29 E® 5 CØSU Qmi¯ ö£Ö©õÚ[PÒ BS® ⚠legacy-font
  - Ch 7: 
    - 9 AmhÁøn°ß  4 BÁx {µ¼À EÒÍ ö£Ö©õÚ[PÎÀ Cµsk ö£Ö©õÚ[PÒ ⚠legacy-font
  - Ch 9: Cß ÁºUP‰»®
  - Ch 16: Cß ÁºUP‰»®
  - Ch 25: Cß ÁºUP‰»® ÁºUP‰»® Gß£x “      ’’  GßÓ SÔ±miÚõÀ SÔUP¨£k®. BP÷Á |õ® ⚠legacy-font
- *Mathematics Part I - New Syllabus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/maths%20g-11%20p-I%20E/maths%20g-11%20p-I%20E.pdf)
  - Ch 1: Real Numbers
  - Ch 2: Indices and Logarithms -I
  - Ch 3: Indices and Logarithms -II
  - Ch 4: Surface Area of Solids
  - Ch 5: Volume of Solids
  - Ch 6: Binomial Expressions
  - Ch 7: Algebraic Fractions
  - Ch 8: Areas of Plane Figures between  Parallel Lines
- *Mathematics Part II - New Syllabus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/maths%20g-11%20p-II%20E/maths%20g-11%20p-II%20E.pdf)
  - Ch 2: 500 2014.01.01 balance
  - Ch 3: 025 2016.01.01 balance
  - Ch 25: 000 _ 2013.12.31 interest _
  - Ch 27: 500 _ 2014.12.31 interest _
  - Ch 30: 250 _ 2015.12.31 interest _
- *ගණිතය I කොටස - නව විෂය නිර්දේශය* — G11, Sinhala, edupub.gov.lk (http://edupub.gov.lk/Administrator/Sinhala/11/maths%20g-11%20p-I%20S/maths%20g-11%20p-I%20S.pdf)
  - Ch 2: ys w.h oYuia:dk 60la olajd .Kkh l< úg fufia ,efí'
- *ගණිතය II කොටස - නව විෂය නිර්දේශය* — G11, Sinhala, edupub.gov.lk (http://edupub.gov.lk/Administrator/Sinhala/11/maths%20G-11%20P-II%20S/maths%20P-II%20G-11%20S.pdf)
  - Ch 2: 500 2014.01.01 fYaIh
  - Ch 3: 025 2016.01.01 fYaIh
  - Ch 25: 000 _ 2013.12.31 fmd,sh _
  - Ch 27: 500 _ 2014.12.31 fmd,sh _
  - Ch 30: 250 _ 2015.12.31 fmd,sh _
- *கணிதம் I - 2016 புதிய பாடத் திட்டம்* — G11, Tamil, edupub.gov.lk (http://edupub.gov.lk/Administrator/Tamil/11/maths%20g-11%20p-I%20T/maths%20G-11%20P-I%20T.pdf)
  - Ch 2: Cß u\© ÁøPUSÔ¨¤À Gs SÔ  C»UP® 0 BÚx Cµshõ® u\© uõÚzv¼¸¢x «ÐQßÓx. 4 Cß u\© ÁøPUSÔ¨¤À Gs SÔ C»UP® 0 öuõhUPzv¼¸¢x «ÐQßÓx. 211 ⚠legacy-font
  - Ch 13: BÚx öuõhUPzv¼¸¢x «ÐQßÓx
- *கணிதம் II - 2016 புதிய பாடத் திட்டம்I* — G11, Tamil, edupub.gov.lk (http://edupub.gov.lk/Administrator/Tamil/11/mat%20g-11%20p-II%20T/maths%20g-11%20p-II%20T.pdf)
  - Ch 25: 000 _ 2013.12.31 Ámi _
  - Ch 27: 500 _ 2014.12.31 Ámi _
  - Ch 30: 250 _ 2015.12.31 Ámi _
- *Mathematics Part I - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/maths%20G-9%20P-I%20E/maths%20G-9%20P-%20IE.pdf)
  - Ch 1: Number Patterns
  - Ch 2: Binary Numbers
  - Ch 3: Fractions
  - Ch 4: Percentages
  - Ch 5: Algebraic Expressions
  - Ch 6: Factors of Algebraic Expressions
  - Ch 7: Axioms
  - Ch 8: Angles related to straight lines and parallel lines
  - Ch 9: Liquid Measurements
- *Mathematics Part II - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/maths%20G-9%20P-II%20S/maths%20G9%20P-II%20E.pdf)
  - Ch 1: 
    - 3 India Indian Rupee
  - Ch 2: 
    - 6 Saudi Arabia Saudi Riyal
- *Mathematics Part III - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/maths%20G-9%20P-III%20E/maths%20G-9%20P-III%20E.pdf)
  - Ch 21: Inequalities
  - Ch 22: Sets
  - Ch 23: Area
  - Ch 24: Probability
  - Ch 25: Angles of polygon
  - Ch 26: Algebraic fractions
  - Ch 27: Scale diagrams
  - Ch 28: Data representation and interpretation

### History (`history`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 33
- Category: foundation
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 22 topics, 0 subtopics, 22 trackable leaves
- Textbook layer: 10 book(s), 3 extracted, 7 pending · 24 chapters, 33 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Decline of the Kandyan Kingdom and the Establishment of British Power in Sri Lanka
  - Social and Economic Changes in Sri Lanka under British Rule
  - National Revival in Sri Lanka
  - Struggle for Independence in Sri Lanka
  - Europe in the Modern Era
- Unit 2: Grade 10
  - Sources for Studying History
  - Ancient Settlements in Sri Lanka
  - Political Power in Sri Lanka
  - Ancient Society of Sri Lanka
  - Ancient Science and Technology of Sri Lanka
  - Historical Knowledge of Ancient Sri Lanka
  - Kandyan Kingdom
  - Renaissance in Europe
  - Arrival of Europeans to Asia and Sri Lanka
  - Sri Lanka under British Rule
- Unit 3: Grade 11
  - Industrial Revolution
  - Establishment of British Power in Sri Lanka
  - National Revival in Sri Lanka
  - Political Changes in Sri Lanka under British Rule
  - Social Changes in Sri Lanka under British Rule
  - Independence of Sri Lanka
  - Major Revolutions in the World

**Textbook topics (complete list, extracted books only):**

- *History* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/history%2010%20E/histoy%20G-10%20E.pdf)
  - Ch 1: Sources of Studying History
    - Classification of Sources
    - Importance of Learning History
    - Protecting Archaelogical Sources
  - Ch 2: Ancient Settlements
    - Settlements in the Pre-historic Era
    - Settlements in Proto-historic Era
    - Settlements in Early Historic Era
  - Ch 3: Evolution of Political Power in Sri Lanka
    - Pre-state Era
    - The Concept of State
    - Great Kings Who ruled This Country
  - Ch 4: The Ancient Society of Sri Lanka
    - The Nature of Ruling
    - Economy
    - Culture
  - Ch 5: The Ancient Science and Technology in Sri Lanka
    - Early Stages of Scientific Ideas
    - The Maturity of Scientific Usage
  - Ch 6: Historical Knowledge and Its Practical Application
    - Social Organization in the Historical Era
    - Law and Tradition
    - Finance and Exchange
    - Representation of Women
    - Local Food
    - Protecting the Environment
  - Ch 7: Decline of Ancient Cities in the Dry Zone and Origin of New Kingdoms in South West
    - Background of the Urban Life
    - The First Urbanization
    - Downfall of Polonnaruwa
    - The Second Urbanization
  - Ch 8: Kandyan Kingdom
    - Beginning and Expansion
    - The Administrative Structure of the Kandyan Kingdom
    - Economic System
    - Social Organization
  - Ch 9: Renaissance
    - Reasons for the Renaissance
    - Influence of the Renaissance on Sri Lanka
  - Ch 10: Sri Lanka and the Western World
    - Arrival of the Portuguese in Asia
    - The Political Condition in Sri Lanka when the Portuguese arrived in Sri Lanka
    - Sri Lanka and the Dutch
- *History* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/history%2011%20E/history%20G-11%20E.pdf)
  - Ch 1: Industrial Revolution
  - Ch 2: Establishment of British Power in Sri Lanka
  - Ch 3: National Renaissance in Sri Lanka
  - Ch 4: Political Changes in Sri Lanka under the British
  - Ch 5: Social Changes in Sri Lanka Under the British
  - Ch 6: Receiving of  Independence to Sri Lanka
  - Ch 7: Significant Revolutions in the World
  - Ch 8: World Wars and Conventions
- *History* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/history%20g9%20E/history%20G-9%20E.pdf)
  - Ch 01: Capture of Coastal Areas of Sri Lanka by the Dutch
  - Ch 02: British Power in Sri Lanka
  - Ch 03: Religious and National Revival of Sri Lanka
  - Ch 04: Independence Movement of India
  - Ch 05: Constitutional Reforms and the National Independence Movement of Sri Lanka
  - Ch 06: Sri Lanka after Independence

### Science (`science`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 34
- Category: foundation
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 55 topics, 0 subtopics, 55 trackable leaves
- Textbook layer: 25 book(s), 8 extracted, 17 pending · 66 chapters, 172 topics, 0 subtopics · ⚠ 1 legacy-font mojibake title(s)
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Microorganisms
  - Eye and Ear
  - Nature and Properties of Matter
  - Basic Concepts Associated with Force
  - Pressure in Solids
  - Human Circulatory System
  - Plant Growth Substances
  - Support and Movement of Organisms
  - Evolutionary Process
  - Electrolysis
  - Density
  - Biodiversity
  - Artificial Environment and Green Concept
  - Reflection and Refraction of Waves
  - Simple Machines
  - Nanotechnologies and Their Applications
  - Lightning Accidents
  - Natural Disasters
  - Sustainable Use of Natural Resources
  - Space Exploration
- Unit 2: Grade 10
  - Chemical Basis of Life
  - Motion in a Straight Line
  - Structure of Matter
  - Newton's Laws of Motion
  - Friction
  - Structure and Functions of the Plant and Animal Cell
  - Quantification of Elements and Compounds
  - Characteristics of Organisms
  - Resultant Force
  - Chemical Bonds
  - Turning Effect of a Force
  - Equilibrium of Forces
  - World of Life
  - Continuity of Life
  - Hydrostatic Pressure and Its Applications
  - Changes in Matter
  - Rate of Reaction
  - Work, Energy, and Power
  - Current Electricity
  - Inheritance
- Unit 3: Grade 11
  - Living Tissues
  - Photosynthesis
  - Mixtures
  - Waves and Their Applications
  - Geometrical Optics
  - Biological Processes in Human Body
  - Acids, Bases, and Salts
  - Heat Changes Associated with Chemical Reactions
  - Heat
  - Power and Energy of Electric Appliances
  - Electronics
  - Electrochemistry
  - Electromagnetism and Electromagnetic Induction
  - Hydrocarbons and Their Derivatives
  - Biosphere

**Textbook topics (complete list, extracted books only):**

- *Science Part I - New Syllabus* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/science%20G-10%20P-I%20E/science%20G-10%20P-I%20E.pdf)
  - Ch 1: Chemical basis of life
    - Cabohydrates
    - Proteins
    - Lipids
    - Nucleic acids
    - Water
    - Minerals
    - Vitamins
    - Brain, lungs, kidneys, liver, heart, thyroid gland, muscles, bones P
    - Urine, bones K
  - Ch 2: Motion in a straight line
    - Distance and displacement
    - Speed
    - Velocity
    - Acceleration
    - Displacement - Time graphs
    - Velocity - Time graphs
    - Gravitational acceleration
  - Ch 3: Structure of matter
    - The planetary model of the atom
    - Electronic configuration
    - Modern periodic table
    - Isotopes
    - Patterns seen in the periodic table
    - Metals, non metals and metalloids
    - Chemical formulae
  - Ch 4: Newton’s laws of motion
    - Nature of force and its effects
    - Momentum
    - Mass and weight
  - Ch 5: Friction
    - Nature of friction
    - Static, limiting and dynamic states of frictional forces
    - Factors affecting the limiting frictional force
    - Practical applications of friction
  - Ch 6: Structure and functions of the plant and animal cell
    - Basic unit of life
    - Concept of the cell
    - Structure of cells
    - Cell organelles and structures present in a cell
    - Cell growth and cell division
  - Ch 7: Quantification of elements and compounds
    - Relative atomic mass (Ar)
    - Relative molecular mass (Mr)
    - Avogadro constant
    - Mole
  - Ch 8: Characteristics of organisms
    - Cellular organization
    - Nutrition
    - Respiration
    - Irritability and Co-ordination
    - Excretion
    - Movement
    - Reproduction
    - Growth  and Development
  - Ch 9: Resultant force
    - The resultant of several forces
    - Resultant of two collinear forces
    - Resultant of two parallel forces
    - Resultant of two inclined forces
  - Ch 10: Chemical bonds
    - Ionic bonds
    - Covalent bonds
    - Polarity of bonds
    - Intermolecular bonds
    - Properties of ionic and covalent compounds
  - Ch 11: 
    - Moment
    - The couple of forces
  - Ch 12: 
    - Introduction to equilibrium of forces
    - Equilibrium of a body under two forces
    - Equilibrium of a body under three coplanar parallel forces
- *Science Part II - New Syllabus* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/science%20G-10%20P-II%20E/science%20G-10%20P-II%20E.pdf)
  - Ch 18: Work, energy and power
    - Work
    - Energy
    - Power
  - Ch 19: Current electricity
    - Static electricity and current electricity
    - Electricity flowing through conductors
    - Potential difference and the electromotive force
    - Relationship between the current following through a conductor and potential difference accross the conductor
    - Factors affecting the resistance of a conductor
    - Resistors
    - Combination of resistors
  - Ch 20: Inheritance
    - Diversity among organisms
    - Mendel's experiments about inheritance
    - Basic concepts of genetics
    - Heredity of human
    - Sex determination of human
    - Human inherited disorders
    - Genetic engineering
- *விஞ்ஞானம் பகுதி I - புதிய பாடத்திட்டம்* — G10, Tamil, edupub.gov.lk (http://edupub.gov.lk/Administrator/Tamil/10/Science%20G-10%20P-I%20T/Chapter%2001%20Biology.pdf)
  - Ch 2: N Y
  - Ch 4: N B
- *Science Part I - New Syllabus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/science%20G-11%20P-I%20E/science%20G-11%20P-I%20E.pdf)
  - Ch 1: Living tissues
    - Plant tissues
    - Animal tissues
  - Ch 2: Photosynthesis
    - Factors that affect photosynthesis
    - Products of photosynthesis
    - Importance of photosynthesis
  - Ch 3: Mixtures
    - Type of mixtures
    - Composition of mixtures
    - Separation of compounds in mixtures
  - Ch 4: Waves and their applications
    - Mechanical Waves
    - Electromagnetic Waves
    - Sound
  - Ch 5: Geometrical Optics
    - Reflection of light
    - Curved (Spherical) Mirrors
    - Refraction of Light
    - Lenses
  - Ch 6: Biological processes in human body
    - Process of food digestion
    - Process of respiration
    - Process of excretion
    - Process of blood circulation
    - Coordination and homeostasis in human
  - Ch 7: Acids, bases and salts
    - Acids
    - Bases
    - Salts
    - Neutralisation
  - Ch 8: Heat changes associated with chemical reactions
- *Science Part II - New Syllabus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/science%20G-11%20P-II%20E/science%20G-11%20%20P-II%20E.pdf)
  - Ch 9: Heat
    - Temperature
    - Heat
    - Change of state of matter
    - Thermal expansion
    - Heat transfer
  - Ch 10: Power and Energy of  Electric Appliances
    - Power output of an electric appliance
    - Electric energy consumed by electric appliances
    - Efficiency of electric appliances and conserving power
    - Home electric circuits
    - Measuring electric energy in kilowatt hours
  - Ch 11: Electronics
    - p – n Junction
    - p-n Junction diode
    - Rectification of Alternating Currents
    - Transistors
  - Ch 12: Electrochemistry
    - Electrochemical cells
    - Electrolysis
    - Corrosion of metals
  - Ch 13: Electromagnetism and Electromagnetic Induction
    - Magnetism
    - Magnetic effect of a current
    - Electromagnetic induction
  - Ch 14: Hydrocarbons and Their Derivatives
    - Hydrocarbons
    - Derivatives of ethene
    - Polymers
  - Ch 15: Biosphere
    - Organizational levels and interactions of biosphere
    - Mechanisms involve in maintaining the equilibrium of ecosystems
    - Different environmental pollutants and their effects
    - The factors that affect the life style of human and problems created
    - Sustainable development and environmental management
- *விஞ்ஞானம் பகுதி - I - 2016 புதிய பாடத்திட்டம்* — G11, Tamil, edupub.gov.lk (http://edupub.gov.lk/Administrator/Tamil/11/science%20G-11%20P-I%20T/science%20G-11%20P-I%20T.pdf)
  - Ch 01: î£õó Þ¬öòƒèÀ‹ Môƒ° Þ¬öòƒèÀ‹
  - Ch 1: 
    - jhtu ,ioak;
    - jhtu ,ioaq;fis tifg;gLj;jy;
    - tpyq;fpioak;
    - tpyq;fpioaq;fis tifg;gLj;jy;
  - Ch 02: åOˆªî£°Š¹
  - Ch 2: 
    - xspj;njhFg;gpd; kPJ nry;thf;Fr; nrYj;Jk; fhuzpfs;
    - xspj;njhFg;gpd; tpisTfs;
    - xspj;njhFg;gpw;Fj; Njitahd fhuzpfisg; guPl;rpj;jy;
  - Ch 03: èô¬õ
  - Ch 3: 
    - fyitfspd; tiffs;
    - fyitnahd;wpd; mikg;G
    - fyitnahd;wpd; $Wfisg; gpupj;jy;
  - Ch 04: Ü¬ôèÀ‹ ÜõŸP¡ ðò¡ð£´èÀ‹
  - Ch 4: 
    - nghwpKiw miyfs;
    - kpd;fhe;j miyfs;
    - xyp
  - Ch 05: «èˆFó èEî åOJò™
  - Ch 5: 
    - xspj;njwpg;G
    - tisthbfs; (Nfhsthbfs;)
    - xsp KwpT
    - tpy;iyfs;
  - Ch 06: ñQî àìŸ ªêò¡º¬øèœ
  - Ch 6: 
    - kdpjdpd; czTr; rkpghl;Lr; nrad;Kiw
    - kdpjdpd; Rthrr; nrad;Kiw
    - kdpjdpd; foptfw;Wk; njhFjp
    - kdpjdpd; FUjp Rw;Nwhl;lj; njhFjp
    - kdpjdpd; ,iaghf;fKk; Xu;rPu;j;jpl epiyAk;
  - Ch 07: ÜIô‹, Íô‹, àŠ¹
  - Ch 7: 
    - mkpyk;
    - %yk;
    - cg;G
    - eLepiyahf;fk;
  - Ch 08: Þóê£òù î£‚èƒèO¡ ªõŠð M¬÷¾ ⚠legacy-font
- *Science Part I - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/science%20G-9%20P-I%20E/science%20G-9%20P-I%20E.pdf)
  - Ch 1: Applications of Micro-organisms
    - Micro-organisms Environments and substrates of micro-organisms Effects of micro-organisms
  - Ch 2: Eye and Ear
    - Structure and function of the human eye Defects of vision Eye diseases Structure and function of the human ear Defects of ear
  - Ch 3: 
    - Elements Compounds Mixtures
  - Ch 4: Basic Concepts Associated with Force
    - Force Magnitude of force Direction of force and point of application Graphical representation of force
  - Ch 5: Pressure Exerted by Solid
    - Pressure Factors affecting the pressure Units of pressure Changing the factors affecting pressure as needed
  - Ch 6: The Human Circulatory System
    - Structure of the human heart Arteries, veins and capillaries Components of blood and their functions Blood transfusion
  - Ch 7: Plant Growth Substances
  - Ch 8: Support and Movements of Organisms
    - Support and movements of animals Bones, muscles and joints Support and movements of plants
  - Ch 9: 
    - Origin of the Earth Origin of life on the Earth Evolution Importance of evolution in bio-diversity
- *Science Part II - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/science%20G-9%20P-II%20E/Science%20Part%20II%20English%20G-9.pdf)
  - Ch 10: Electrolysis
    - Electrolysis Changes caused in a solution by an electric current Electroplating
  - Ch 11: Density
  - Ch 12: Bio-diversity
  - Ch 13: Artificial Environment and Green Concept
    - Artificial environment and green concept Agricultural process Industrial process
  - Ch 14: Reflection and Refraction of Waves
    - Reflection of light Sound Refraction of light
  - Ch 15: Simple Machines
    - Lever Inclined plane Wheel and axle Pulleys
  - Ch 16: Nanotechnology and its Applications
    - Nanometer Nanotechnology Applications of nanotechnology Future condition that may arise because of nanotechnology
  - Ch 17: Lightning Accidents
    - How lightning occurs Prevention of lightning accidents
  - Ch 18: Natural Disasters
    - Cyclones Earthquakes Tsunami Wild fires The relationship between increase in global warming and natural disasters
  - Ch 19: Sustainable Use of Natural Resources
    - Water Minerals and rocks Trees

### Business & Accounting Studies (`business-accounting`)

- Level: O/L · Grades: 10, 11 · DoE code: 60
- Category: cat1
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 16 topics, 0 subtopics, 16 trackable leaves
- Textbook layer: 6 book(s), 1 extracted, 5 pending · 13 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Background of Business and Human Needs
  - Business Environment
  - Business Organizations (Sole Proprietorships, Partnerships, Companies)
  - Accounting Equation and Double-Entry System
  - Books of Prime Entry (Journals and Cash Book)
  - Ledger Accounts and Trial Balance
  - Bank Reconciliation Statements
  - Control Accounts and Financial Statements
- Unit 2: Grade 11
  - Financial Statements of Sole Proprietorships (Adjustments)
  - Non-Profit Organizations (Receipts & Payments, Income & Expenditure)
  - Manufacturing Accounts and Cost Concepts
  - Rectification of Errors and Suspense Accounts
  - Incomplete Records (Single Entry System)
  - Partnership Accounts Basics
  - Marketing, Human Resource, and Operations Management
  - Banking, Insurance, and Business Communication

**Textbook topics (complete list, extracted books only):**

- *Business & Accounting Studies - New Syllabus* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/business%20St%20G-10%20E/Business%20and%20Accounting%20Studies_G10(E).pdf)
  - Ch 1: Frist Pages
  - Ch 2: Chapter 01 - E
  - Ch 3: Chapter 02 - E
  - Ch 4: Chapter 03 E
  - Ch 5: Chapter 04
  - Ch 6: Chapter 05
  - Ch 7: Chapter 06
  - Ch 8: Chapter 07
  - Ch 9: Chapter 08
  - Ch 10: Chapter 09
  - Ch 11: Chapter 10
  - Ch 12: Chapter 11
  - Ch 13: Chapter 12

### Geography (`geography`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 61
- Category: cat1
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 17 topics, 0 subtopics, 17 trackable leaves
- Textbook layer: 7 book(s), 2 extracted, 5 pending · 14 chapters, 2 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Asia Region
  - Development of Sri Lanka
  - Natural Hazards and Disasters
  - Maps (Reading Topographical Maps)
  - Weather and Climate
- Unit 2: Grade 10
  - The Earth and Its Movements
  - Structure of the Earth and Internal Processes
  - Weather, Climate, and Climatic Regions
  - Hydrosphere and Natural Resources
  - World Population and Settlement Patterns
  - Topographical Map Reading (1:50,000 Metric Maps)
- Unit 3: Grade 11
  - Economic Activities: Agriculture, Industry, and Services
  - Development Patterns and Regional Disparities in Sri Lanka
  - Environmental Issues, Climate Change, and Conservation
  - Natural Hazards and Disaster Management
  - World Trade, Transport, and Globalization
  - Topographical Map Analysis and Statistical Graphs

**Textbook topics (complete list, extracted books only):**

- *Geography - New Syllabus* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/geo%20G-10%20E/geo%20G-10%20E.pdf)
  - Ch 1: Name the four main sub-systems that the earth is composed of
  - Ch 2: Explain the inter-relationship that exists among the sub-systems with examples.
  - Ch 3: Illustrate the structure of the lithosphere using a diagram and name its parts.
  - Ch 20: 
    - 5 Argon (Ar)
    - % Nitrogen
- *Geography - New Syllabus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/geo%20G-11%20E/geography%20G-11%20E.pdf)
  - Ch 1: Natural resources of the Earth
  - Ch 2: Natural resources of Sri Lanka
  - Ch 3: The world population
  - Ch 4: The population of Sri Lanka
  - Ch 5: Development
  - Ch 6: Natural hazards in the world
  - Ch 7: Natural hazards in Sri Lanka
  - Ch 8: Climatic changes
  - Ch 9: 1: 50 000 Topographical maps of Sri Lanka
  - Ch 10: Using graphs to represent data

### Civic Education (`civic-education`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 62
- Category: cat1
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 15 topics, 0 subtopics, 15 trackable leaves
- Textbook layer: 11 book(s), 0 extracted, 11 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Democratic Society
  - Governance of Sri Lanka
  - Human Rights and Fundamental Rights
  - Contemporary Global Issues
  - Conflict Resolution and Peacebuilding
- Unit 2: Grade 10
  - Democratic Governance and Systems of Government
  - Decentralization and Devolution of Power
  - Multicultural Society and Social Harmony
  - Contemporary Economic Systems and Development
  - Conflict Resolution and Rule of Law
- Unit 3: Grade 11
  - Constitutional Law and the Constitution of Sri Lanka
  - International Organizations (UN, Commonwealth, SAARC)
  - Human Rights Protection Mechanisms
  - Sustainable Development and Environmental Policy
  - Electoral Systems and Democratic Participation

### Entrepreneurship Studies (`entrepreneurship`)

- Level: O/L · Grades: 10, 11 · DoE code: 63
- Category: cat1
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 12 topics, 0 subtopics, 12 trackable leaves
- Textbook layer: 6 book(s), 2 extracted, 4 pending · 4 chapters, 30 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Foundations of Entrepreneurship
  - Identifying Business Opportunities and Innovation
  - Preparing a Business Plan
  - Marketing and Customer Relations
  - Financial Management and Record Keeping
  - Legal and Ethical Aspects of Business
- Unit 2: Grade 11
  - Managing a Small Enterprise
  - Production Management and Quality Control
  - Financial Analysis, Budgeting, and Cash Flow
  - Market Research and Digital Marketing Strategies
  - Business Growth, Risk Management, and Sustainability
  - Social Entrepreneurship and Business Ethics

**Textbook topics (complete list, extracted books only):**

- *Entrepreneurship Education - New Syllabus* — G10, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/10/Entrepreneurial%20Studies%20G-10%20E/Chapter%2001%20-%20E.pdf)
  - Ch 2: 
    - Introduction of business and businessman
    - Needs and wants
    - Characteristics of businesses
    - Similarities of a businessman and an entrepreneur
    - Differences between a businessman and an entrepreneur
    - Types of entrepreneurs Business entrepreneurs Social entrepreneurs Internal entrepreneurs
  - Ch 4: 
    - Small scale businesses
    - Relationship between small scale businesses and entrepreneurship
    - Importance of small scale businesses for economic development
    - Strengths of small scale businesses
    - Limitations of small scale businesses
    - Reasons for the failure of small scale businesses
    - Actions to be taken for the success of small scale businesses
    - Roles of an entrepreneur
    - Skills to be developed by an entrepreneur Entrepreneurship and Small scale businesses
  - Ch 5: 
    - Importance of studying the business environment
    - Classifying the business environment
    - Internal environment and its influence
    - External environment and its influence
    - Nature of the Sri Lankan economy
    - Major business sectors of the Sri Lankan economy
    - Abundant resources in Sri Lanka
    - Environmental trends Business environment
- *Entrepreneurial Studies - New Syllabus* — G11, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/11/entrepreG-11%20E/entrep%20G-11%20E.pdf)
  - Ch 2: 
    - Introduction to a marketing plan
    - Market analysis
    - Marketing strategies of the proposed business
    - Sales forecast
    - Sales income and sales expenses
    - Marketing fixed assets
    - Preparing a marketing plan

### Second Language — Sinhala (`second-language-sinhala`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: cat1
- Languages (catalogue): Sinhala English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Everyday Conversations and Greetings
  - Family, School, and Environment
  - Reading and Comprehension
  - Basic Grammar and Sentence Patterns
  - Simple Letters and Short Notes
  - Sri Lankan Culture and Festivals
- Unit 2: Grade 10
  - Second Language — Sinhala (Conversation, Grammar, Reading, Practical Writing)
- Unit 3: Grade 11
  - Second Language — Sinhala (Advanced Comprehension, Grammar, Essays, Letters)

### Second Language — Tamil (`second-language-tamil`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: cat1
- Languages (catalogue): Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Everyday Conversations and Greetings
  - Family, School, and Environment
  - Reading and Comprehension
  - Basic Grammar and Sentence Structures
  - Simple Letters and Short Notes
  - Sri Lankan Culture and Festivals
- Unit 2: Grade 10
  - Second Language — Tamil (Conversation, Grammar, Reading, Practical Writing)
- Unit 3: Grade 11
  - Second Language — Tamil (Advanced Comprehension, Grammar, Essays, Letters)

### Foreign Languages (`foreign-languages-ol`)

- Level: O/L · Grades: 10, 11 · DoE code: — (none assigned)
- Category: cat1
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Foreign Languages — French, German, Hindi, Japanese, Arabic, Chinese
- Unit 2: Grade 11
  - Foreign Languages — French, German, Hindi, Japanese, Arabic, Chinese

### Classical Languages (`classical-languages-ol`)

- Level: O/L · Grades: 10, 11 · DoE code: — (none assigned)
- Category: cat1
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Classical Languages — Pali and Sanskrit (Grammar, Texts, Translation)
- Unit 2: Grade 11
  - Classical Languages — Pali and Sanskrit (Syntax, Literature, Translation)

### Art (`art-ol`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: cat2
- Languages (catalogue): Sinhala English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 14 topics, 0 subtopics, 14 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Elements and Principles of Design
  - Still Life Drawing and Shading Techniques
  - Perspective Drawing and Landscape Composition
  - Traditional Sri Lankan Art (Temple Paintings & Motifs)
  - Color Theory and Decorative Pattern Design
  - Appreciation of World and Local Artists
- Unit 2: Grade 10
  - History of Sri Lankan Art (Anuradhapura, Polonnaruwa, Sigiriya, Kandyan Era)
  - World Art Movements and Masters
  - Still Life, Figure Drawing, and Pictorial Composition
  - Decorative Design, Textile Patterns, and Color Theory
- Unit 3: Grade 11
  - Comparative History of Sri Lankan, Indian, and Western Art
  - Advanced Pictorial Composition and Perspective
  - Still Life and Human Figure Studies
  - Applied Design, Posters, and Commercial Art

### Eastern Music (`eastern-music`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: cat2
- Languages (catalogue): Sinhala English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Swara, Sapthaka, and Pitch Theory
  - Introduction to Ragas (Yaman, Bilawal, Khamaj, Kafi)
  - Tala and Rhythm Systems (Teental, Dadra, Kaharwa)
  - Traditional Sri Lankan Folk Songs (Jana Gee)
  - Musical Instruments Classification (Tat, Vitata, Sushira, Ghana)
  - Practical Singing and Notation Writing
- Unit 2: Grade 10
  - Eastern Music: Ragas, Talas, Folk Music, and Swara Notation
- Unit 3: Grade 11
  - Eastern Music: Advanced Ragas, Tala Variations, and Vocal/Instrumental Recitals

### Western Music (`western-music`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 41
- Category: cat2
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 10 topics, 0 subtopics, 10 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Staff Notation, Clefs, and Time Signatures
  - Major and Minor Scales and Key Signatures
  - Intervals, Triads, and Basic Harmony
  - Rhythm, Syncopation, and Musical Terms
  - Orchestral Instruments and Voice Types
  - Listening, Sight-Reading, and Music Appreciation
- Unit 2: Grade 10
  - Western Music: Scales, Harmony, Intervals, Forms, and Music History
  - Practical Performance and Instrument Classification
- Unit 3: Grade 11
  - Western Music: Four-Part Harmony, Modulation, Musical Forms, and Composers
  - Notation, Acoustics, and Practical Performance Preparation

### Carnatic Music (`carnatic-music`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: cat2
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Sruthi, Swara, and Sapta Swaras Fundamentals
  - Sarali, Janta, and Alankara Exercises
  - Introduction to Ragas and Melakarta System
  - Tala System (Sapta Talas and Rhythmic Cycles)
  - Geethams, Varnams, and Devotional Compositions
  - Classical Composers and Musical Instruments
- Unit 2: Grade 10
  - Carnatic Music: Melakarta Ragas, Sapta Talas, Varnams, and Krithis
- Unit 3: Grade 11
  - Carnatic Music: Manodharma Sangeetham, Krithis, and Musicology

### Eastern Dancing (`eastern-dancing`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: cat2
- Languages (catalogue): Sinhala English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 10 topics, 0 subtopics, 10 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Kandyan Dance Basics (Saramba and Footwork)
  - Low Country and Sabaragamuwa Dance Traditions
  - Vannam (Traditional Rhythmic Compositions)
  - Traditional Percussion Instruments (Geta Bera, Yak Bera, Dawula)
  - Dance Costumes, Ornaments, and Stage Presentation
  - Ritual Dances and Cultural Heritage of Sri Lanka
- Unit 2: Grade 10
  - Eastern Dancing: Kandyan, Low Country, and Sabaragamuwa Traditions
  - Vannam, Traditional Percussion, and Ritual Dances
- Unit 3: Grade 11
  - Eastern Dancing: Advanced Vannam, Geta Bera/Yak Bera Rhythms, and Choreography
  - Traditional Dance Dramas and Folk Dance Forms

### Bharatha Natyam (`dancing-bharata`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 45
- Category: cat2
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 9 topics, 0 subtopics, 9 trackable leaves
- Textbook layer: 3 book(s), 0 extracted, 3 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Adavus (Basic Rhythmic Footwork Sequences)
  - Asamyuta and Samyuta Hastas (Hand Gestures)
  - Abhinaya and Navarasa (Facial Expressions and Emotions)
  - Alarippu and Jatiswaram Fundamentals
  - Tala System and Rhythmic Recitation (Nattuvangam)
  - History, Costumes, and Traditional Repertoire
- Unit 2: Grade 10
  - Bharatha Natyam: Adavus, Hastas, Abhinaya, and Alarippu / Jatiswaram
- Unit 3: Grade 11
  - Bharatha Natyam: Shabdam, Varnam, Padam, and Tillana
  - Abhinaya Theory, Aesthetics (Rasa), and Stage Performance

### Drama & Theatre (`drama-theatre`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: — (none assigned)
- Category: cat2
- Languages (catalogue): Sinhala English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 14 topics, 0 subtopics, 14 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Elements of Drama and Theatre
  - Voice Modulation, Movement, and Body Language
  - Improvisation and Character Development
  - Sri Lankan Traditional Theatre (Kolam, Sokari, Nadagam)
  - Scriptwriting and Stage Direction Basics
  - Stagecraft, Lighting, Sound, and Costume Design
- Unit 2: Grade 10
  - Principles of Drama, Plot, and Character Analysis
  - Traditional Sri Lankan Theatre (Kolam, Sokari, Nadagam)
  - Acting, Voice, Movement, and Improvisation
  - Stagecraft, Direction, Lighting, Sound, and Set Design
- Unit 3: Grade 11
  - World Theatre History: Greek, Elizabethan, and Modern Drama
  - Contemporary Sri Lankan Theatre and Playwrights
  - Play Production, Directing, and Acting Techniques
  - Critical Analysis of Scripts and Live Performances

### Appreciation of Literary Texts (`apprec-literary-texts`)

- Level: O/L · Grades: 10, 11 · DoE code: — (none assigned)
- Category: cat2
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Poetry: Prescribed Anthology Poems and Poetic Devices
  - Prose: Short Stories, Characterization, and Narrative Techniques
  - Drama: Prescribed Play and Theatrical Analysis
  - Novel: Themes, Plot Structure, and Critical Appreciation
- Unit 2: Grade 11
  - Poetry: Thematic and Stylistic Analysis of Prescribed Poems
  - Prose: Short Stories, Context Questions, and Critical Essays
  - Drama: Dramatic Irony, Stagecraft, and Character Development
  - Novel: Narrative Voice, Symbolism, and Exam-Oriented Essays

### Information & Communication Technology — ICT (`ict`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 80
- Category: cat3
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 21 topics, 0 subtopics, 21 trackable leaves
- Textbook layer: 12 book(s), 1 extracted, 11 pending · 3 chapters, 6 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Computer Architecture and Operating Systems
  - Spreadsheets (Advanced Formulas, Functions & Charts)
  - Programming Using Scratch / Flowcharts & Pseudocode
  - Computer Networks and Communication
  - Internet, Email and Cyber Safety
  - Multimedia and Basic Web Design (HTML)
- Unit 2: Grade 10
  - Information and Communication Technology
  - Introduction to Computers
  - Data Representation Methods in Computer Systems
  - Fundamental Concepts of Digital Circuits (Logic Gates)
  - Operating Systems
  - Word Processing
  - Electronic Spreadsheets
  - Electronic Presentations
  - Database Management Systems (DBMS)
- Unit 3: Grade 11
  - Programming (Algorithms, Flowcharts, Pseudocode, and Pascal / Python)
  - System Development Life Cycle (SDLC)
  - Internet and Electronic Mail
  - Use of Multimedia
  - Web Designing Using HTML
  - Information and Communication Technology and Society

**Textbook topics (complete list, extracted books only):**

- *Information and Communication Technology - Work book - New Syllabus* — G9, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/9/ict%20G-9%20E%20WB/ICT%20G-9%20E%20WB.pdf)
  - Ch 1: 
    - GHz 8000.00
    - GHz 12000.00
  - Ch 2: 
    - GHz 4000.00
    - GHz 10000.00
    - GHz 14000.00 Hard disk HDD 500 GB 3000.00
  - Ch 3: 
    - GHz 6000.00

### Practical & Technical Skills — PTS (`pts`)

- Level: O/L · Grades: 9 · DoE code: — (none assigned)
- Category: cat3
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 1 unit(s), 6 topics, 0 subtopics, 6 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Home Gardening and Sustainable Agriculture
  - Food Preservation and Healthy Preparation
  - Basic Electrical Circuits and Domestic Wiring Safety
  - Woodwork, Metalwork and Basic Construction Tools
  - Entrepreneurship and Simple Business Planning
  - Design Process and Creative Product Development

### Health & Physical Education (`health-pe`)

- Level: O/L · Grades: 9, 10, 11 · DoE code: 86
- Category: cat3
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 3 unit(s), 33 topics, 0 subtopics, 33 trackable leaves
- Textbook layer: 10 book(s), 1 extracted, 9 pending · 10 chapters, 6 topics, 0 subtopics · ⚠ 13 legacy-font mojibake title(s)
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 9
  - Let's Build a Healthy Society
  - Let's Enjoy Our Adolescence
  - Let's Maintain Correct Posture
  - Let's Participate in Track and Field Events
  - Let's Engage in Organized Games
  - Let's Develop Health-Related Physical Fitness
  - Let's Live with Balanced Nutrition
  - Let's Prevent Non-Communicable Diseases
  - Let's Face Challenges Successfully
  - Let's Understand the Functioning of Our Body Systems
  - Let's Be Safe from Accidents and First Aid
- Unit 2: Grade 10
  - Let's Build a Healthy Society
  - Let's Achieve Targets in Life
  - Let's Respect Sports Ethics
  - Let's Enjoy Outdoor Activities
  - Let's Maintain Correct Posture
  - Let's Develop Physical Fitness
  - Let's Follow Athletic Rules and Events
  - Let's Engage in Organized Team Games
  - Let's Maintain Proper Nutrition
  - Let's Study Human Body Systems
  - Let's Manage Challenges and First Aid
- Unit 3: Grade 11
  - Let's Build a Healthy Society
  - Let's Face Challenges in Life
  - Let's Participate in Outdoor Activities
  - Let's Engage in Track and Field Events
  - Let's Follow Rules and Regulations in Games
  - Let's Develop Health-Related Physical Fitness
  - Let's Prevent Non-Communicable Diseases
  - Let's Ensure Food Safety and Nutrition
  - Let's Understand Human Body Systems
  - Let's Maintain Mental and Social Well-being
  - Let's Manage Sports Injuries and First Aid

**Textbook topics (complete list, extracted books only):**

- *சுகாதாரமும் உடற்கல்வியும் - புதிய பாடத்திட்டம்* — G10, Tamil, edupub.gov.lk (http://edupub.gov.lk/Administrator/Tamil/10/heaith%20G-10%20T/book.pdf)
  - Ch 1: B÷µõUQ¯©õÚ \‰Pö©õßøÓU Pmiö¯Ê¨¦÷Áõ® ⚠legacy-font
  - Ch 2: ¤ÒøÍ¨£¸Á A¤Â¸zvø¯ AÔ¢x öPõÒ÷Áõ® ⚠legacy-font
  - Ch 3: \›¯õÚ öPõsoø»PøÍ¨ ÷£oU öPõÒ÷Áõ® ⚠legacy-font
  - Ch 4: ÂøÍ¯õmkUPÎ¾® öÁÎPÍa ö\¯Ø£õkPÎ¾® Dk£k÷Áõ® ⚠legacy-font
    - öÁõ¼÷£õÀ ⚠legacy-font
    - Áø»¨£¢uõmh®
    - PõØ£¢uõmh®
    - öÁÎUPÍU PÀÂ
  - Ch 5: ö©´ÁÀ¾|º ÂøÍ¯õmkUPÒ ⚠legacy-font
  - Ch 6: ÂøÍ¯õmk Âv•øÓPÒ ©ØÖ® JÊUP® Gß£ÁØøÓ ©vzxa ö\¯Ø£k÷Áõ® ⚠legacy-font
  - Ch 7: B÷µõUQ¯ ÁõÌUøPUSz ÷uøÁ¯õÚ ÷£õ\ønø¯¨ ö£ØÖ öPõÒ÷Áõ® ⚠legacy-font
  - Ch 8: EhÀ B÷µõUQ¯zøu¨ ÷£oU öPõÒ÷Áõ® ⚠legacy-font
  - Ch 9: B÷µõUQ¯©õÚ ÁõÌUøPUPõP  EhØÓøPø©PøÍ¨ ÷£q÷Áõ® ⚠legacy-font
    - _Põuõµzxhß öuõhº¦øh¯ EhØÓøPø© ⚠legacy-font
    - EÍ, \‰P B÷µõUQ¯® ⚠legacy-font
  - Ch 10: AßÓõh ÁõÌÂÀ Gvº÷|õUS® \ÁõÀPÐUS öÁØÔPµ©õP •P[öPõkzx ©QÌa]¯õÚ ÁõÌUøPø¯ ÷©ØöPõÒ÷Áõ®         209 ⚠legacy-font

### Agriculture & Food Technology (`agriculture-food-tech`)

- Level: O/L · Grades: 10, 11 · DoE code: 81
- Category: cat3
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 12 topics, 0 subtopics, 12 trackable leaves
- Textbook layer: 4 book(s), 0 extracted, 4 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Importance of Agriculture and Agro-Climatic Zones of Sri Lanka
  - Soil Science, Plant Nutrition, and Fertilizer Use
  - Crop Cultivation and Plant Propagation
  - Pest, Disease, and Weed Management
  - Animal Husbandry Basics
  - Food Preservation and Post-Harvest Technology
- Unit 2: Grade 11
  - Protected Agriculture and Irrigation Systems
  - Farm Machinery and Agricultural Engineering
  - Livestock Management (Poultry, Dairy, Goat Farming)
  - Agro-Industries and Value Addition
  - Food Processing, Packaging, and Quality Standards
  - Sustainable Agriculture and Farm Economics

### Home Economics (`home-economics`)

- Level: O/L · Grades: 10, 11 · DoE code: 85
- Category: cat3
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 10 topics, 0 subtopics, 10 trackable leaves
- Textbook layer: 2 book(s), 0 extracted, 2 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Food, Nutrition, and Balanced Diet Planning
  - Food Preparation, Preservation, and Hygiene
  - Textiles, Clothing Construction, and Garment Care
  - Home Management, Interior Design, and Family Budgeting
  - Child Development and Family Welfare
- Unit 2: Grade 11
  - Advanced Nutrition, Therapeutic Diets, and Meal Planning
  - Food Preservation, Safety Standards, and Catering
  - Pattern Drafting, Tailoring, and Textile Science
  - Consumer Education, Family Finance, and Home Design
  - Maternal Care, Early Childhood Development, and Elder Care

### Communication & Media Studies (`communication-media-ol`)

- Level: O/L · Grades: 10, 11 · DoE code: — (none assigned)
- Category: cat3
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 10 topics, 0 subtopics, 10 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Foundations and Models of Communication
  - Print Media: Newspapers, Magazines, and Editing
  - Electronic Media: Radio and Television Production
  - New Media, Digital Journalism, and Media Ethics
  - Public Relations and Advertising
- Unit 2: Grade 11
  - Media Literacy and Critical Analysis of Messages
  - News Writing, Feature Articles, and Investigative Journalism
  - Broadcast Scriptwriting and Audio-Visual Production
  - Media Law, Censorship, Ethics, and Social Responsibility
  - Cinema Appreciation and Documentary Filmmaking

### Design & Technology (`design-technology`)

- Level: O/L · Grades: 10, 11 · DoE code: — (none assigned)
- Category: cat3
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Design Process, Technical Drawing, and Workshop Safety
  - Construction Technology (Materials, Masonry, Carpentry)
  - Mechanical Technology (Tools, Joining, Mechanisms, Engines)
  - Electrical & Electronic Technology (Circuits, Components, Wiring)
- Unit 2: Grade 11
  - Advanced Engineering Drawing and CAD Concepts
  - Construction Technology (Surveying, Concrete, Roofing, Plumbing)
  - Mechanical Technology (Power Transmission, Hydraulics, Welding, Engines)
  - Electrical & Electronic Technology (Digital Logic, Power Supply, Motors, House Wiring)

### Aquatic Bioresources Technology & Arts & Crafts (`aquatic-bioresources-arts-crafts`)

- Level: O/L · Grades: 10, 11 · DoE code: — (none assigned)
- Category: cat3
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 4 topics, 0 subtopics, 4 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 10
  - Aquatic Bioresources: Freshwater & Marine Ecosystems, Aquaculture, Fisheries
  - Arts & Crafts: Traditional Weaving, Pottery, Wood Carving, Batik, Handicrafts
- Unit 2: Grade 11
  - Aquatic Bioresources: Ornamental Fish, Shrimp/Crab Farming, Processing & Conservation
  - Arts & Crafts: Advanced Handicrafts, Export Designs, Finishing, and Entrepreneurship

## A/L Physical Science (stream assignment: 7 of 28 unique A/L subjects)

### Combined Mathematics (`combined-mathematics`)

- Level: A/L · Grades: 12, 13 · DoE code: 10
- Streams: Physical Science
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 16 topics, 0 subtopics, 16 trackable leaves
- Textbook layer: 3 book(s), 1 extracted, 2 pending · 5 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Real Numbers, Polynomials, and Rational Expressions
  - Inequalities, Absolute Value, and Quadratic Functions
  - Trigonometry (Identities, Equations, Inverse Functions)
  - Coordinate Geometry (Straight Line and Circle)
  - Limits and Continuity
  - Differentiation and Applications of Derivatives
  - Vectors and Coplanar Forces (Equilibrium & Statics)
  - Rectilinear Motion, Projectiles, and Relative Velocity
- Unit 2: Grade 13
  - Sequences, Series, Binomial Theorem, and Mathematical Induction
  - Complex Numbers
  - Matrices and Determinants
  - Integration and Applications (Areas, Volumes, Differential Equations)
  - Probability and Random Variables
  - Center of Gravity, Frameworks, and Friction
  - Circular Motion, Impulse, Momentum, and Simple Harmonic Motion
  - Statistical Distributions (Binomial, Poisson, Normal)

**Textbook topics (complete list, extracted books only):**

- *Combined Mathematics A/L - Statics Additional Reading Book I* — G12-13, English, nie.lk (https://nie.lk/pdffiles/other/eALOM%20Com%20Maths%20Statics%20-Book-I.pdf)
  - Ch : Part B
  - Ch : Combined Mathematics II Part A
  - Ch : Part B
  - Ch : Solutions  for  Practice  Questions
  - Ch 1.0: Vectors

### Physics (`physics`)

- Level: A/L · Grades: 12, 13 · DoE code: 01
- Streams: Physical Science, Biological Science
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 11 topics, 0 subtopics, 11 trackable leaves
- Textbook layer: 6 book(s), 3 extracted, 3 pending · 23 chapters, 22 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Measurement (Dimensions, Errors, Measuring Instruments)
  - Mechanics (Kinematics, Newton's Laws, Work/Energy, Rotational Motion, Hydrostatics)
  - Oscillations and Waves (SHM, Sound Waves, Geometrical Optics)
  - Thermal Physics (Thermometry, Expansion, Gas Laws, Heat Transfer)
  - Gravitational Field
  - Electrostatic Field (Introduction & Gauss's Law Foundations)
- Unit 2: Grade 13
  - Electrostatics (Capacitance, Electric Potential, Capacitors in Circuits)
  - Current Electricity (DC Circuits, Kirchhoff's Laws, Potentiometer, Wheatstone Bridge)
  - Electromagnetism (Magnetic Fields, Forces on Currents/Charges, Electromagnetic Induction, AC)
  - Electronics (Semiconductors, Diodes, Transistors, Logic Gates, Operational Amplifiers)
  - Properties of Matter (Elasticity, Surface Tension, Viscosity) & Modern Physics (Quantum, X-Rays, Radioactivity)

**Textbook topics (complete list, extracted books only):**

- *Physics Resource Book Grade 12 - Unit 1 Measurement, Unit 2 Mechanics* — G12, English, nie.lk (https://nie.lk/pdffiles/Physics%20Resource%20Book/Grade%2012%20Physics%20Unit%201%202%20en.pdf)
  - Ch Unit 1: Measurement
    - Introduction to physics
    - Physical quantities and units
    - Dimensions
    - Measuring instruments
    - Scalar quantities and vector quantities
  - Ch Unit 2: Mechanics
    - Kinematics
    - Resultant of a system of coplanar forces
    - Force and motion
    - Equilibrium of forces
    - Work, energy and power
    - Rotational motion and circular motion
    - Hydrostatistics
    - Fluid  dynamics
  - Ch : Oscillations
  - Ch : Wave motion
  - Ch : Properties of waves
  - Ch : Stationary waves in stretched strings
  - Ch : Transmission of sound through gases
  - Ch : Doppler effect
  - Ch : Nature of sound
  - Ch : Electromagnetic waves
  - Ch : Geometrical optics
  - Ch : The human eye
  - Ch : Optical instruments
  - Ch Unit 4: Thermal Physics
    - 4.1 Temperature
    - 4.2 Thermal expansion of solids and liquids
    - 4.3 Gas laws
    - 4.4 Kinetic theory of gases
    - 4.5 Exchange of Heat
    - 4.6 Changes of state
    - 4.7 Vapour and humidity
    - 4.8 Thermodynamsics
    - 4.9 Transfer of heat
- *Physics Resource Book Grade 12 - Units 1-4 (Tamil)* — G12, Tamil, nie.lk (https://nie.lk/pdffiles/Physics%20Resource%20Book/Grade%2012%20Physics%20Unit%201-4%20ta.pdf)
  - Ch : Tamil Physics Front Pages draft
  - Ch : Tamil Physics Chapter 1 draft 3
  - Ch : Tamil Physics Chapter 2 draft 3
  - Ch : Tamil Physics Chapter 3 draft 3
  - Ch : Tamil Physics Chapter 4 draft 3
- *Physics Resource Book Grade 13 - Unit 5-8* — G13, English, nie.lk (https://nie.lk/pdffiles/Physics%20Resource%20Book/Grade%2013%20Physics%20Unit%205-8%20en.pdf)
  - Ch : Chapter 01 - Semiconductors and Uses of  Diodes
  - Ch : Chapter 02 - Transistors
  - Ch : Chapter 03 - Integrated Circuits and Operational Amplifiers
  - Ch : Chapter 04 - Digital Electronics

### Chemistry (`chemistry`)

- Level: A/L · Grades: 12, 13 · DoE code: 02
- Streams: Physical Science, Biological Science
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 14 topics, 0 subtopics, 14 trackable leaves
- Textbook layer: 6 book(s), 4 extracted, 2 pending · 18 chapters, 59 topics, 63 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Atomic Structure (Quantum Numbers, Orbitals, Electron Configuration)
  - Structure and Bonding (VSEPR, Hybridization, Intermolecular Forces)
  - Chemical Calculations (Moles, Stoichiometry, Titrations, Redox)
  - Gaseous State of Matter (Ideal Gas Equation, Real Gases)
  - Energetics (Enthalpy Changes, Hess's Law, Born-Haber Cycle)
  - Chemistry of s, p, and d Block Elements (Selected Groups)
- Unit 2: Grade 13
  - Chemical Kinetics (Rate Laws, Order of Reaction, Activation Energy, Catalysis)
  - Chemical Equilibrium (Le Chatelier's Principle, Kc, Kp, Phase Equilibria)
  - Ionic Equilibrium (Acids/Bases, pH, Buffers, Solubility Product Ksp)
  - Electrochemistry (Electrode Potentials, Galvanic & Electrolytic Cells, Nernst Equation)
  - Transition Elements and Coordination Chemistry
  - Hydrocarbons and Halogenated Hydrocarbons
  - Oxygen and Nitrogen Containing Organic Compounds
  - Industrial Chemistry and Environmental Chemistry

**Textbook topics (complete list, extracted books only):**

- *Chemistry Resource Book Grade 12 - General & Inorganic Chemistry (Units 1, 2, 3 & 6)* — G12, English, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2012-%20Chemistry%20Resource%20Book-%20General%20&%20Inorganic%20Chemistry%20(Unit%201,%202,%203%20&%206)-%20English.pdf)
  - Ch 4.0: Atomic structure
    - The atomic theory of matter
      - Properties of cathode rays (Experimental observations)
      - The nucleus of the atom
      - Properties of positive rays (Experimental observations)
      - Rutherford’s gold foil experiment
      - Atomic number, isotopes and mass number
      - The atomic mass scale
      - Average atomic mass and relative atomic mass of an element
      - Ions
    - Electromagnetic radiation and wave-like properties of matter
      - Quantization of energy
    - Electronic energy levels of atoms
      - The hydrogen spectrum
      - Shapes of orbitals
      - Orbitals and quantum numbers
    - Electron configuration
      - The Aufbau principle
      - The Pauli exclusion principle
      - Hund's rule
      - Condensed electron configurations
    - Building of periodic table
    - Periodic trends shown by s and p block elements
      - Sizes of atoms and ions
      - Ionization energy
      - Electron gain energy
      - Electronegativity
  - Ch 2.0: Structure and bonding
    - Covalent bonds
      - Lewis dot diagrams and Lewis dot-dash structures
    - Dative covalent bonds
    - Valance Shell Electron Pair Repulsion theory (VSEPR theory)
      - Hybridization of atomic orbitals
      - Formation of double and triple bonds
      - Resonance structures
      - Effect of electronegativity and geometry on the polarity of molecules
      - Dipole moment
      - Factors affecting the magnitude of electronegativity
    - Ionic bonds/ ionic interactions
    - Metallic bonds
    - Secondary interactions
  - Ch 3.0: Chemical calculations
    - Oxidation number
      - Basic rules that applied in the determination of the oxidation states of an atom in a molecule/ polyatomic ion or in a compound
      - Use of oxidation numbers to understand electron transfer between atoms in redox reactions 3.2 Nomenclature of inorganic compounds
      - Names of ionic compounds derived from monoatomic ions
      - Names of ionic compounds derived from elements that form more than one type of cation
      - Names of simple covalent compounds
      - Polyatomic ions
      - Inorganic acids 3.3 Atomic mass, mole and Avogadro constant
      - The connection between atomic mass unit, moles and Avogadro constant
      - Calculation of average atomic mass of elements
      - Mole
      - Molar mass
    - Types of chemical formulae
      - Chemical calculations using chemical formulae
      - Determination of the empirical and molecular formula of a compound
      - Determination of molecular formula using the empirical formula mass and molecular mass
    - Composition of a substance in a mixture
      - Composition given in fractions
      - Percentage composition in a solution (homogeneous mixture)
      - Molality
      - Molarity 3.6 Balancing chemical reactions
      - Balancing a chemical reaction by inspection method
      - Balancing a chemical reaction by the redox method
      - Balancing simple nuclear reactions 3.7 Preparation of solutions 3.8 Calculations based on chemical reactions
  - Ch 4.0: Chemistry of s, p and d block elements
    - Group 17 elements
      - Group trends
      - Simple compounds of Group 17
      - Reactions of chlorine
    - Group 18 elements
      - Group trends
      - Simple compounds of group 18 elements
    - Periodic trends shown by s and p block elements
      - The valence electron configuration
      - Metallic character
      - Reactions of third period oxides with water, acids and bases
      - Acid, base and amphoteric nature of hydroxides and hydrides
      - Nature of the halides across the third period d Block Elements
    - Transition elements
      - Occurrence
      - Properties of fourth period d block elements
      - Oxides of d block elements
      - Chemistry of some selected d block oxides
      - Coordination compounds of transition metal ions
  - Ch Unit 7: Basic concepts of organic chemistry……………………………..….........…	 1-25
    - 1.1 Organic chemistry in day to day life……...……………...……...…………..
    - 1.1.1 Why carbon can form a large number of organic compounds with vast structural diversity? Uniqueness of carbon 1.2 Diversity of organic compounds in terms of functional groups…..……..…
    - 1.2.1 Classes of compounds with functional groups containing heteroatoms 1.2.1.1	 Alcohols 1.2.1.2	 Ethers 1.2.1.3  	 Aldehyde 1.2.1.4	 Ketones 1.2.1.5  	 Alkyl halides 1.2.1.6  	 Carboxylic acids 1.2.1.7  	 Acid halides, esters and amides (derivatives of carboxylic acids) 1.2.1.8  	 Amines 1.3 IUPAC nomenclature of organic compounds...……………………….…….
    - 1.3.1 IUPAC Nomenclature 1.3.2 Alkane hydrocarbons 1.3.3 Nomenclature of branched chain alkanes 1.3.4     	 Nomenclature of alkene and alkyne hydrocarbons 1.3.5 IUPAC nomenclature of compounds other than hydrocarbons 1.3.6 IUPAC nomenclature of compounds containing more than one functional group 1.4 Isomerism………………………………………………..………………........
    - 1.4.1 Constitutional (structural) isomerism 1.4.2 Stereoisomerism
  - Ch Unit 8: Hydrocarbons and halohydrocarbons…………………….……….…….
    - 2.1 Structure, physical properties and nature of bonds of aliphatic hydrocarbons…………………………………………………………………..
    - 2.1.1 Properties of alkanes 2.1.2 Structure of alkanes 2.1.3 Properties of alkenes and alkynes 2.1.4 Structure of alkenes 2.1.5 Structure of alkynes 2.2 Reactions of alkanes, alkenes and alkynes ………………………………….…...	33 2.2.1 Reactions of alkanes 2.2.1.1  	 Chlorination of alkanes 2.2.2 Reactions of alkenes 2.2.2.1  	 Addition of hydrogen halides (HCl, HBr or HI) 2.2.2.2  	 Addition of bromine to alkenes 2.2.2.3  	 Addition of sulphuric acid and the hydrolysis of the addition product 2.2.2.4	 Catalytic addition of hydrogen (Hydrogenation) 2.2.2.5  	 Reaction of alkenes with cold, alkaline, dilute potassium permanganate 2.2.3 Reactions of alkynes 2.2.3.1  	 Addition of bromine 2.2.3.2  	 Addition of hydrogen halides 2.2.3.3  	 Addition of water 2.2.3.4	 Catalytic addition of hydrogen (Hydrogenation) 2.2.4 Acidic nature of alkynes with terminal hydrogen 2.3 The nature of bonding in benzene……………….……………....….….……
    - 2.3.1 Structure of benzene 2.3.2 Stability of benzene 2.4 Characteristic reactions of benzene exemplifying its stability……….....….
    - 2.4.1 Electrophilic substitution reactions of benzene 2.4.1.1	 Nitration 2.4.1.2	 Friedel - Crafts alkylation 2.4.1.3	 Friedel - Crafts acylation 2.4.1.4	 Halogenation 2.4.2 Resistance of benzene ring towards oxidation 2.4.3 Resistance of benzene ring towards hydrogenation 2.5 Directing ability of substituent groups of mono substituted benzene….….
    - 2.5.1 Ortho para directing groups 2.5.2 Meta directing groups 2.6 Structure and reactions of alkyl halides……………..………….….……….
    - 2.7 Nucleophilic substitution reactions of alkyl halides in terms of the timing of bond making and bond breaking steps ……..……………............
  - Ch Unit 9: Oxygen containing organic compounds………….…………….….........…..	53-73
    - 3.1        	 Structure, properties and reactions of alcohols…….……………….………
    - 3.1.1 Classification of monohydric alcohols 3.1.2 Physical properties 3.1.3 Reactions of alcohols 3.1.3.1	 Reactions involving cleavage of O-H bond 3.1.3.2	 Nucleophilic substitution reactions involving cleavage of C-O bond ix x 3.1.3.3	 Elimination reaction 3.1.3.4	 Oxidation of alcohols 3.2        	 Structure, properties and reactions of phenols…………………………….
    - 3.2.1 Acidity of phenols 3.2.2 Reactions involving cleavage of the O-H bond 3.2.3 Non-occurrence of nucleophilic substitution reactions by breaking C-O bond 3.3 Reactivity of the benzene ring in phenols…………………………………..
    - 3.3.1 Reaction of phenol with Br2 3.3.2 Nitration of phenol 3.4 Structure, properties and reactions aldehydes and ketones……..….…….
    - 3.4.1 Physical properties 3.4.2 Reactions of aldehydes and ketones 3.4.3 Nucleophilic addition reactions 3.4.3.1	 Addition of HCN to aldehydes and ketones 3.4.3.2	 Reaction with Grignard reagents 3.4.3.3	 Reaction with 2,4-dinitrophenyl hydrazine (2,4-DNP or Brady reagent) 3.4.4 Self-condensation reactions of aldehydes and ketones 3.4.5 Reduction of aldehydes and ketones by lithium aluminium hydride (LiAlH4) or sodium borohydride (NaBH4) 3.4.6 Reduction of aldehydes and ketones by Zn(Hg)/conc. HCl (Clemmensonreduction) 3.4.7 Oxidation of aldehydes 3.4.7.1	 Oxidation by Tollens reagent 3.4.7.2	 Oxidation by Fehling solution 3.4.7.3  	 Oxidation by acidified potassium dichromate or acidified chromic oxide or acidified potassium permanganate 3.5        	 Structure properties and reactions of carboxylic acids………………...….
    - 3.5.1 Physical properties 3.5.2 Reactions of the -COOH group 3.5.2.1	 Reactions involving cleavage of the O–H (Comparison of the acidity of carboxylic acids with that of alcohols and phenols) 3.5.2.2	 Reactions involving cleavage of the C–O bond 3.5.2.3	 Reduction of carboxylic acids with LiAlH4 3.6 Reactions of carboxylic acid derivatives………………………….…….......
    - 3.6.1 Reactions of acid chloride 3.6.1.1	 Reaction with aqueous sodium hydroxide 3.6.1.2	 Reaction with water 3.6.1.3	 Reaction with alcohols and phenols 3.6.1.4	 Reaction with ammonia and primary amines 3.6.2 Reactions of esters 3.6.2.1	 Reaction with dilute mineral acids xi 3.6.2.2	 Reaction with aqueous sodium hydroxide 3.6.2.3	 Reaction with Grignard reagent 3.6.2.4	 Reduction by LiAlH4 3.6.3 Reactions of amides 3.6.3.1	 Reaction with aqueous sodium hydroxide 3.6.3.2	 Reduction with LiAlH4
  - Ch Unit 10: Nitrogen containing organic compounds…………..…………………....…	 74-80
    - 4.1 Structure, properties and reactions of primary amines and aniline…......
    - 4.1.1 Classification of amines 4.1.2 Reactivity of the benzene ring of aniline 4.1.3 Reactions of primary amines 4.1.3.1  	 Reaction of amines with alkyl halides 4.1.3.2  	 Reaction of amines with aldehydes and ketones 4.1.3.3  	 Reaction of amines with acid chloride 4.1.3.4  	 Reaction of amines with nitrous acid (NaNO2/HCl) 4.2 Basicity of amines……………………………………………...………….....
    - 4.2.1 Basicity of amines versus   alcohols 4.2.2 Basicity of primary aliphatic   amines and aniline 4.2.3 Basicity of amines compared to amide 4.3 Reactions of aromatic diazonium salts…………...………………...………
    - 4.3.1   	 Reactions in which the diazonium group is replaced by another atom or a group 4.3.3.1	 Reaction of diazonium salts with water 4.3.3.2	 Reaction of diazonium salts with hypophosphorous acid (H3PO2) 4.3.3.3	 Reaction of diazonium salts with CuCl and CuBr 4.3.3.4	 Reaction of diazonium salts with CuCN 4.3.3.5  	 Reaction of diazonium salts with KI 4.3.2 Reactions in which the diazonium ion acts as an electrophile Appendix
  - Ch Unit 4: Gaseous state of matter………………..…………...….……….....….........…..…01-29
    - 1.1       Organization of particles in three principal states and their typical characteristics……………………………….……………………...........………..…02 1.2       Gaseous state………………………...……………………...……...……..........…….05 1.2.1    Gas laws 1.2.2    Boyle law (pressure – volume relationship) 1.2.3    Charles law (temperature – volume relationship) 1.2.4    Avogadro law (amount – volume relationship) 1.2.5    Molar volume 1.2.6    Combined gas law 1.3       Dalton law of partial pressure……………………..........…………..………...…….16 1.3.1	 Partial pressure in terms of mole fraction 1.4       Molecular kinetic theory of gases…………………………..……………….............19 1.4.1    Assumptions of the molecular kinetic theory of an ideal gas 1.4.2    Equation of molecular kinetic theory 1.4.3    Root mean square speed and mean speed 1.4.4    Maxwell - Boltzmann distribution 1.5       Amendments to ideal gas equation to apply for real gases…………..........…....…24 1.5.1    van der Waals equation 1.5.2    Critical temperature and liquefaction of gases
  - Ch Unit 5: Energetics…………………………………............…...……….………….…….30-57
    - 2.1 Basic terms in thermochemistry and thermodynamics………........................…...31 2.1.1	 System, surrounding and boundary 2.1.2	 Types of systems 2.1.3	 Properties of a system 2.1.4	 State of a system 2.1.5    Enthalpy (H) 2.1.6    Heat 2.2   Enthalpy changes and standard enthalpy changes associated with different thermochemical processes/reactions……………………………...….......…...........36 2.2.1    Exothermic and endothermic processes 2.2.2    Thermochemical equations 2.2.3    Enthalpy diagrams 2.2.4    Enthalpy changes and standard enthalpy changes 2.2.5    Indirect determination of ∆H (∆Hθ)  Hess law 2.3 Lattice enthalpy :Born-Haber cycle……………….......................………...………51 2.4 Spontaneity of chemical reactions…………………….............…………………....53 vii
    - Gaseous State of Matter 1. Gaseous State of Matter 1.1 Organization of particles in three principal  states and their typical characteristics 1.2 Gaseous state 1.2.1  	Gas laws Ideal gas and ideal gas equation Calculations based on ideal gas equation 1.2.2	 Boyle law (pressure – volume relationship) 1.2.3	 Charles law (temperature – volume relationship) 1.2.4	 Avogadro law (amount – volume relationship) 1.2.5	 Molar volume (Vm) 1.2.6	 Combined gas law 1.3      Dalton law of partial pressure 1.3.1	 Partial pressure in terms of mole fraction 1.4 Molecular kinetic theory of gases 1.4.1   Assumptions of the molecular kinetic theory of  an ideal gas 1.4.2	 Equation of molecular kinetic theory 1.4.3	 Root mean square speed and mean speed 1.4.4	 Maxwell - Boltzmann distribution 1.5 Amendments to ideal gas equation to apply for real gases 1.5.1	 van der Waals equation 1.5.2	 Critical temperature and liquefaction of gases
- *රසායන විද්‍යාව සම්පත් පොත - 1,2,3,6 ඒකක (12 ශ්‍රේණිය)* — G12, Sinhala, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2012-%20Chemistry%20Resource%20Book-%20General%20&%20Inorganic%20Chemistry%20(Unit%201,%202,%203%20&%206)-%20Sinhala.pdf)
  - Ch : Unit 1 (1-42)  2021.01.23
  - Ch : Unit 2 (43-88) content flow edited copy 1.23
  - Ch : Unit 3 (89 - 124) 2021.1.25
  - Ch : Unit 4  (125-179) 2020.1.25
  - Ch : GCE-AL - Chemistry - Unit 04
  - Ch : GCE-AL - Chemistry - Unit 05 2021.09
- *Chemistry Resource Book Grade 13 - Physical Chemistry Part II (Units 11, 12 & 13)* — G13, English, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2013-%20Chemistry%20Resource%20Book-%20Physical%20Chemistry-%20Part%20II%20(Unit%2011,%2012%20&%2013)-%20English.pdf)
  - Ch Unit 14: Industrial chemistry and environmental pollution …………….……........ 01-96
    - 1.1      Industrial chemistry
    - 1.1.1  Chemical industries 1.1.2  Requirements to be considered in establishing chemical industries 1.1.3  Use of raw materials for chemical industry 1.2 Extraction of Mg – DOW process
    - 1.3 Production of caustic soda
    - 1.4    Production of soap
    - 1.5 Production of Na2CO3 (Solvay process/ ammonia soda process)
    - 1.6 Production of ammonia (Haber-Bosh process)
    - 1.7 Production of nitric acid (Ostwald method)
    - 1.8 Production of sulphuric acid (Contact process)
    - 1.9 Production of titanium dioxide from rutile
    - 1.10   Extraction of iron
    - 1.11  Polymers
    - 1.11.1  Rubber and plastic 1.11.2  Natural rubber 1.11.3  Vulcanization of natural rubber 1.11.4  Additives used for the polymer related products 1.12  Chemical products related to plant sources
    - 1.12.1   Production of vinegar 1.12.2   Production of ethanol 1.12.3   Essential oils 1.12.4   Biodiesel 1.13    Chemistry of air pollution caused by industrial emissions
    - 1.13.1   Acid rain 1.13.2   Global warming 1.13.3   Depletion of the ozone layer 1.13.4   Photochemical smog 1.14    Chemistry of the water pollution caused by industrial emissions                             80 1.14.1   Water cycle and water pollution 1.14.2   Water quality parameters 1.14.3   Waste water quality parameters
    - G. C. E. (A/L) CHEMISTRY - UNIT 14 Industrial Chemistry and Environmental Pollution 1.Industrial Chemistry and Environmental Pollution 1.1 Industrial chemisty 1.1.1 	Chemical industries 1.1.2 	Requirements to be considered in establishing chemical industries 1.1.3	 Use of raw materials for chemical industry 1.2 Extraction of magnesium – DOW process 1.3 Production of caustic soda 1.4   	 Production of soap 1.5 Production of sodium carbonate (Solvay process/ ammonia soda process) 1.6 Production of ammonia (Haber Bosch method) 1.7  	 Production of nitric acid (Ostwald method) 1.8 Production of sulphuric acid (Contact process) 1.9 Production of titanium dioxide from rutile 1.10   Extraction of iron 1.11 Polymers 1.11.1 Rubber and plastic 1.11.2 Natural rubber 1.11.3 Vulcanization of natural rubber 1.11.4 Additives used for the polymer related products 1.12 Chemical products related to plant sources 1.12.1 Production of vinegar 1.12.2 Production of ethanol 1.12.3 Essential oils 1.12.4 Biodiesel 1.13 Chemistry of air pollution caused by industrial emissions 1.13.1 Acid rain 1.13.2 Global warming 1.13.3 Depletion of the ozone layer 1.13.4 Photochemical smog 1.14 Chemistry of the water pollution caused by industrial emissions 1.14.1 Water cycle and water pollution 1.14.2 Water quality parameters 1.14.3 Waste water quality parameters
- *රසායන විද්‍යාව සම්පත් පොත - 11,12,13 ඒකක (13 ශ්‍රේණිය)* — G13, Sinhala, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2013-%20Chemistry%20Resource%20Book-%20Physical%20Chemistry-%20Part%20II%20(Unit%2011,%2012%20&%2013)-%20Sinhala.pdf)
  - Ch : Physical Chemistry- Part 2-  Correction Edit 2020.12.01

### Information & Communication Technology — ICT (`ict-al`)

- Level: A/L · Grades: 12, 13 · DoE code: 20
- Streams: Physical Science, Technology
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 11 topics, 0 subtopics, 11 trackable leaves
- Textbook layer: 3 book(s), 2 extracted, 1 pending · 10 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Concept of ICT and Evolution of Computers
  - Data Representation (Number Systems, Binary Arithmetic, Character Coding)
  - Fundamentals of Digital Circuits (Logic Gates, Boolean Algebra, K-Maps)
  - Operating Systems (Processes, Memory, File Management)
  - Data Communication and Computer Networking (OSI Model, TCP/IP, IP Addressing)
  - Database Management Systems (ER Diagrams, Normalization, SQL)
- Unit 2: Grade 13
  - System Development Life Cycle (SDLC, Analysis, Design, Testing, Maintenance)
  - Programming (Algorithms, Flowcharts, Pseudocode, Data Structures, Python / Pascal)
  - Web Development (HTML5, CSS3, Client-Side Scripting, Web Hosting)
  - Internet of Things (IoT) and Emerging ICT Trends
  - ICT in Business, E-Commerce, Security, and Legal/Ethical Issues

**Textbook topics (complete list, extracted books only):**

- *ICT Resource Book (G.C.E. A/L)* — G12-13, English, nie.lk (https://nie.lk/pdffiles/other/eOMAL%20ICT%20Resource%20book.pdf)
  - Ch : Python Programming
  - Ch : Website Development
  - Ch : E-Commerce
  - Ch : Trends and Future Directions of ICT
- *තොරතුරු හා සන්නිවේදන තාක්ෂණය (ICT) - සම්පත් පොත (අ.පො.ස. උසස් පෙළ)* — G12-13, Sinhala, nie.lk (https://nie.lk/pdffiles/other/sOMAL%20ICT%20Resource%20book.pdf)
  - Ch : විෂයමොලො කමිටුව 5. ි හි  පේධ්‍ති
  - Ch : පයි න්න ක්‍රමතල්ඛකරණය
  - Ch : තවබ් අඩවි  සංවර්ධ්‍නය
  - Ch : විදුත් වොණිජයය (E-Commerce)
  - Ch : විමර්ශන
  - Ch : පොරිභොික ශබ්දමොලොව

### General English (`general-english`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 1 book(s), 1 extracted, 0 pending · 9 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Reading Comprehension, Grammar, Vocabulary, Formal Writing, and Dialogue Skills
- Unit 2: Grade 13
  - Advanced Reading, Essay & Report Writing, Summary Skills, Grammar in Context, Oral/Listening

**Textbook topics (complete list, extracted books only):**

- *General English* — G12-13, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/17/general%20E%2012/general%20english.pdf)
  - Ch 01: SRI LANKAN ACHIEVERS
  - Ch 02: LIVING IN HARMONY
  - Ch 03: RELATIONSHIPS
  - Ch 04: ENGLISH AS A LOCAL AND GLOBAL LANGUAGE
  - Ch 05: CRIME AND SOCIAL RESPONSIBILITY
  - Ch 06: THE CYBER WORLD
  - Ch 07: CONTINUING EDUCATION
  - Ch 08: EMPLOYMENT
  - Ch 09: LISTENING ACTIVITIES

### General Information Technology (GIT) (`git`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - General Information Technology: Computer Basics, Office Suite, Internet, Web Basics
- Unit 2: Grade 13
  - General Information Technology: Practical Applications, Information Systems, Network & Web Basics

### Common General Test (`common-general-test`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Analytical Reasoning, Quantitative Aptitude, General Knowledge, Current Affairs
- Unit 2: Grade 13
  - Critical Thinking, Problem Solving, Data Interpretation, Science/Social/Economic Awareness

## A/L Biological Science (stream assignment: 7 of 28 unique A/L subjects)

### Physics (`physics`)

- Level: A/L · Grades: 12, 13 · DoE code: 01
- Streams: Physical Science, Biological Science
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 11 topics, 0 subtopics, 11 trackable leaves
- Textbook layer: 6 book(s), 3 extracted, 3 pending · 23 chapters, 22 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Measurement (Dimensions, Errors, Measuring Instruments)
  - Mechanics (Kinematics, Newton's Laws, Work/Energy, Rotational Motion, Hydrostatics)
  - Oscillations and Waves (SHM, Sound Waves, Geometrical Optics)
  - Thermal Physics (Thermometry, Expansion, Gas Laws, Heat Transfer)
  - Gravitational Field
  - Electrostatic Field (Introduction & Gauss's Law Foundations)
- Unit 2: Grade 13
  - Electrostatics (Capacitance, Electric Potential, Capacitors in Circuits)
  - Current Electricity (DC Circuits, Kirchhoff's Laws, Potentiometer, Wheatstone Bridge)
  - Electromagnetism (Magnetic Fields, Forces on Currents/Charges, Electromagnetic Induction, AC)
  - Electronics (Semiconductors, Diodes, Transistors, Logic Gates, Operational Amplifiers)
  - Properties of Matter (Elasticity, Surface Tension, Viscosity) & Modern Physics (Quantum, X-Rays, Radioactivity)

**Textbook topics (complete list, extracted books only):**

- *Physics Resource Book Grade 12 - Unit 1 Measurement, Unit 2 Mechanics* — G12, English, nie.lk (https://nie.lk/pdffiles/Physics%20Resource%20Book/Grade%2012%20Physics%20Unit%201%202%20en.pdf)
  - Ch Unit 1: Measurement
    - Introduction to physics
    - Physical quantities and units
    - Dimensions
    - Measuring instruments
    - Scalar quantities and vector quantities
  - Ch Unit 2: Mechanics
    - Kinematics
    - Resultant of a system of coplanar forces
    - Force and motion
    - Equilibrium of forces
    - Work, energy and power
    - Rotational motion and circular motion
    - Hydrostatistics
    - Fluid  dynamics
  - Ch : Oscillations
  - Ch : Wave motion
  - Ch : Properties of waves
  - Ch : Stationary waves in stretched strings
  - Ch : Transmission of sound through gases
  - Ch : Doppler effect
  - Ch : Nature of sound
  - Ch : Electromagnetic waves
  - Ch : Geometrical optics
  - Ch : The human eye
  - Ch : Optical instruments
  - Ch Unit 4: Thermal Physics
    - 4.1 Temperature
    - 4.2 Thermal expansion of solids and liquids
    - 4.3 Gas laws
    - 4.4 Kinetic theory of gases
    - 4.5 Exchange of Heat
    - 4.6 Changes of state
    - 4.7 Vapour and humidity
    - 4.8 Thermodynamsics
    - 4.9 Transfer of heat
- *Physics Resource Book Grade 12 - Units 1-4 (Tamil)* — G12, Tamil, nie.lk (https://nie.lk/pdffiles/Physics%20Resource%20Book/Grade%2012%20Physics%20Unit%201-4%20ta.pdf)
  - Ch : Tamil Physics Front Pages draft
  - Ch : Tamil Physics Chapter 1 draft 3
  - Ch : Tamil Physics Chapter 2 draft 3
  - Ch : Tamil Physics Chapter 3 draft 3
  - Ch : Tamil Physics Chapter 4 draft 3
- *Physics Resource Book Grade 13 - Unit 5-8* — G13, English, nie.lk (https://nie.lk/pdffiles/Physics%20Resource%20Book/Grade%2013%20Physics%20Unit%205-8%20en.pdf)
  - Ch : Chapter 01 - Semiconductors and Uses of  Diodes
  - Ch : Chapter 02 - Transistors
  - Ch : Chapter 03 - Integrated Circuits and Operational Amplifiers
  - Ch : Chapter 04 - Digital Electronics

### Chemistry (`chemistry`)

- Level: A/L · Grades: 12, 13 · DoE code: 02
- Streams: Physical Science, Biological Science
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 14 topics, 0 subtopics, 14 trackable leaves
- Textbook layer: 6 book(s), 4 extracted, 2 pending · 18 chapters, 59 topics, 63 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Atomic Structure (Quantum Numbers, Orbitals, Electron Configuration)
  - Structure and Bonding (VSEPR, Hybridization, Intermolecular Forces)
  - Chemical Calculations (Moles, Stoichiometry, Titrations, Redox)
  - Gaseous State of Matter (Ideal Gas Equation, Real Gases)
  - Energetics (Enthalpy Changes, Hess's Law, Born-Haber Cycle)
  - Chemistry of s, p, and d Block Elements (Selected Groups)
- Unit 2: Grade 13
  - Chemical Kinetics (Rate Laws, Order of Reaction, Activation Energy, Catalysis)
  - Chemical Equilibrium (Le Chatelier's Principle, Kc, Kp, Phase Equilibria)
  - Ionic Equilibrium (Acids/Bases, pH, Buffers, Solubility Product Ksp)
  - Electrochemistry (Electrode Potentials, Galvanic & Electrolytic Cells, Nernst Equation)
  - Transition Elements and Coordination Chemistry
  - Hydrocarbons and Halogenated Hydrocarbons
  - Oxygen and Nitrogen Containing Organic Compounds
  - Industrial Chemistry and Environmental Chemistry

**Textbook topics (complete list, extracted books only):**

- *Chemistry Resource Book Grade 12 - General & Inorganic Chemistry (Units 1, 2, 3 & 6)* — G12, English, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2012-%20Chemistry%20Resource%20Book-%20General%20&%20Inorganic%20Chemistry%20(Unit%201,%202,%203%20&%206)-%20English.pdf)
  - Ch 4.0: Atomic structure
    - The atomic theory of matter
      - Properties of cathode rays (Experimental observations)
      - The nucleus of the atom
      - Properties of positive rays (Experimental observations)
      - Rutherford’s gold foil experiment
      - Atomic number, isotopes and mass number
      - The atomic mass scale
      - Average atomic mass and relative atomic mass of an element
      - Ions
    - Electromagnetic radiation and wave-like properties of matter
      - Quantization of energy
    - Electronic energy levels of atoms
      - The hydrogen spectrum
      - Shapes of orbitals
      - Orbitals and quantum numbers
    - Electron configuration
      - The Aufbau principle
      - The Pauli exclusion principle
      - Hund's rule
      - Condensed electron configurations
    - Building of periodic table
    - Periodic trends shown by s and p block elements
      - Sizes of atoms and ions
      - Ionization energy
      - Electron gain energy
      - Electronegativity
  - Ch 2.0: Structure and bonding
    - Covalent bonds
      - Lewis dot diagrams and Lewis dot-dash structures
    - Dative covalent bonds
    - Valance Shell Electron Pair Repulsion theory (VSEPR theory)
      - Hybridization of atomic orbitals
      - Formation of double and triple bonds
      - Resonance structures
      - Effect of electronegativity and geometry on the polarity of molecules
      - Dipole moment
      - Factors affecting the magnitude of electronegativity
    - Ionic bonds/ ionic interactions
    - Metallic bonds
    - Secondary interactions
  - Ch 3.0: Chemical calculations
    - Oxidation number
      - Basic rules that applied in the determination of the oxidation states of an atom in a molecule/ polyatomic ion or in a compound
      - Use of oxidation numbers to understand electron transfer between atoms in redox reactions 3.2 Nomenclature of inorganic compounds
      - Names of ionic compounds derived from monoatomic ions
      - Names of ionic compounds derived from elements that form more than one type of cation
      - Names of simple covalent compounds
      - Polyatomic ions
      - Inorganic acids 3.3 Atomic mass, mole and Avogadro constant
      - The connection between atomic mass unit, moles and Avogadro constant
      - Calculation of average atomic mass of elements
      - Mole
      - Molar mass
    - Types of chemical formulae
      - Chemical calculations using chemical formulae
      - Determination of the empirical and molecular formula of a compound
      - Determination of molecular formula using the empirical formula mass and molecular mass
    - Composition of a substance in a mixture
      - Composition given in fractions
      - Percentage composition in a solution (homogeneous mixture)
      - Molality
      - Molarity 3.6 Balancing chemical reactions
      - Balancing a chemical reaction by inspection method
      - Balancing a chemical reaction by the redox method
      - Balancing simple nuclear reactions 3.7 Preparation of solutions 3.8 Calculations based on chemical reactions
  - Ch 4.0: Chemistry of s, p and d block elements
    - Group 17 elements
      - Group trends
      - Simple compounds of Group 17
      - Reactions of chlorine
    - Group 18 elements
      - Group trends
      - Simple compounds of group 18 elements
    - Periodic trends shown by s and p block elements
      - The valence electron configuration
      - Metallic character
      - Reactions of third period oxides with water, acids and bases
      - Acid, base and amphoteric nature of hydroxides and hydrides
      - Nature of the halides across the third period d Block Elements
    - Transition elements
      - Occurrence
      - Properties of fourth period d block elements
      - Oxides of d block elements
      - Chemistry of some selected d block oxides
      - Coordination compounds of transition metal ions
  - Ch Unit 7: Basic concepts of organic chemistry……………………………..….........…	 1-25
    - 1.1 Organic chemistry in day to day life……...……………...……...…………..
    - 1.1.1 Why carbon can form a large number of organic compounds with vast structural diversity? Uniqueness of carbon 1.2 Diversity of organic compounds in terms of functional groups…..……..…
    - 1.2.1 Classes of compounds with functional groups containing heteroatoms 1.2.1.1	 Alcohols 1.2.1.2	 Ethers 1.2.1.3  	 Aldehyde 1.2.1.4	 Ketones 1.2.1.5  	 Alkyl halides 1.2.1.6  	 Carboxylic acids 1.2.1.7  	 Acid halides, esters and amides (derivatives of carboxylic acids) 1.2.1.8  	 Amines 1.3 IUPAC nomenclature of organic compounds...……………………….…….
    - 1.3.1 IUPAC Nomenclature 1.3.2 Alkane hydrocarbons 1.3.3 Nomenclature of branched chain alkanes 1.3.4     	 Nomenclature of alkene and alkyne hydrocarbons 1.3.5 IUPAC nomenclature of compounds other than hydrocarbons 1.3.6 IUPAC nomenclature of compounds containing more than one functional group 1.4 Isomerism………………………………………………..………………........
    - 1.4.1 Constitutional (structural) isomerism 1.4.2 Stereoisomerism
  - Ch Unit 8: Hydrocarbons and halohydrocarbons…………………….……….…….
    - 2.1 Structure, physical properties and nature of bonds of aliphatic hydrocarbons…………………………………………………………………..
    - 2.1.1 Properties of alkanes 2.1.2 Structure of alkanes 2.1.3 Properties of alkenes and alkynes 2.1.4 Structure of alkenes 2.1.5 Structure of alkynes 2.2 Reactions of alkanes, alkenes and alkynes ………………………………….…...	33 2.2.1 Reactions of alkanes 2.2.1.1  	 Chlorination of alkanes 2.2.2 Reactions of alkenes 2.2.2.1  	 Addition of hydrogen halides (HCl, HBr or HI) 2.2.2.2  	 Addition of bromine to alkenes 2.2.2.3  	 Addition of sulphuric acid and the hydrolysis of the addition product 2.2.2.4	 Catalytic addition of hydrogen (Hydrogenation) 2.2.2.5  	 Reaction of alkenes with cold, alkaline, dilute potassium permanganate 2.2.3 Reactions of alkynes 2.2.3.1  	 Addition of bromine 2.2.3.2  	 Addition of hydrogen halides 2.2.3.3  	 Addition of water 2.2.3.4	 Catalytic addition of hydrogen (Hydrogenation) 2.2.4 Acidic nature of alkynes with terminal hydrogen 2.3 The nature of bonding in benzene……………….……………....….….……
    - 2.3.1 Structure of benzene 2.3.2 Stability of benzene 2.4 Characteristic reactions of benzene exemplifying its stability……….....….
    - 2.4.1 Electrophilic substitution reactions of benzene 2.4.1.1	 Nitration 2.4.1.2	 Friedel - Crafts alkylation 2.4.1.3	 Friedel - Crafts acylation 2.4.1.4	 Halogenation 2.4.2 Resistance of benzene ring towards oxidation 2.4.3 Resistance of benzene ring towards hydrogenation 2.5 Directing ability of substituent groups of mono substituted benzene….….
    - 2.5.1 Ortho para directing groups 2.5.2 Meta directing groups 2.6 Structure and reactions of alkyl halides……………..………….….……….
    - 2.7 Nucleophilic substitution reactions of alkyl halides in terms of the timing of bond making and bond breaking steps ……..……………............
  - Ch Unit 9: Oxygen containing organic compounds………….…………….….........…..	53-73
    - 3.1        	 Structure, properties and reactions of alcohols…….……………….………
    - 3.1.1 Classification of monohydric alcohols 3.1.2 Physical properties 3.1.3 Reactions of alcohols 3.1.3.1	 Reactions involving cleavage of O-H bond 3.1.3.2	 Nucleophilic substitution reactions involving cleavage of C-O bond ix x 3.1.3.3	 Elimination reaction 3.1.3.4	 Oxidation of alcohols 3.2        	 Structure, properties and reactions of phenols…………………………….
    - 3.2.1 Acidity of phenols 3.2.2 Reactions involving cleavage of the O-H bond 3.2.3 Non-occurrence of nucleophilic substitution reactions by breaking C-O bond 3.3 Reactivity of the benzene ring in phenols…………………………………..
    - 3.3.1 Reaction of phenol with Br2 3.3.2 Nitration of phenol 3.4 Structure, properties and reactions aldehydes and ketones……..….…….
    - 3.4.1 Physical properties 3.4.2 Reactions of aldehydes and ketones 3.4.3 Nucleophilic addition reactions 3.4.3.1	 Addition of HCN to aldehydes and ketones 3.4.3.2	 Reaction with Grignard reagents 3.4.3.3	 Reaction with 2,4-dinitrophenyl hydrazine (2,4-DNP or Brady reagent) 3.4.4 Self-condensation reactions of aldehydes and ketones 3.4.5 Reduction of aldehydes and ketones by lithium aluminium hydride (LiAlH4) or sodium borohydride (NaBH4) 3.4.6 Reduction of aldehydes and ketones by Zn(Hg)/conc. HCl (Clemmensonreduction) 3.4.7 Oxidation of aldehydes 3.4.7.1	 Oxidation by Tollens reagent 3.4.7.2	 Oxidation by Fehling solution 3.4.7.3  	 Oxidation by acidified potassium dichromate or acidified chromic oxide or acidified potassium permanganate 3.5        	 Structure properties and reactions of carboxylic acids………………...….
    - 3.5.1 Physical properties 3.5.2 Reactions of the -COOH group 3.5.2.1	 Reactions involving cleavage of the O–H (Comparison of the acidity of carboxylic acids with that of alcohols and phenols) 3.5.2.2	 Reactions involving cleavage of the C–O bond 3.5.2.3	 Reduction of carboxylic acids with LiAlH4 3.6 Reactions of carboxylic acid derivatives………………………….…….......
    - 3.6.1 Reactions of acid chloride 3.6.1.1	 Reaction with aqueous sodium hydroxide 3.6.1.2	 Reaction with water 3.6.1.3	 Reaction with alcohols and phenols 3.6.1.4	 Reaction with ammonia and primary amines 3.6.2 Reactions of esters 3.6.2.1	 Reaction with dilute mineral acids xi 3.6.2.2	 Reaction with aqueous sodium hydroxide 3.6.2.3	 Reaction with Grignard reagent 3.6.2.4	 Reduction by LiAlH4 3.6.3 Reactions of amides 3.6.3.1	 Reaction with aqueous sodium hydroxide 3.6.3.2	 Reduction with LiAlH4
  - Ch Unit 10: Nitrogen containing organic compounds…………..…………………....…	 74-80
    - 4.1 Structure, properties and reactions of primary amines and aniline…......
    - 4.1.1 Classification of amines 4.1.2 Reactivity of the benzene ring of aniline 4.1.3 Reactions of primary amines 4.1.3.1  	 Reaction of amines with alkyl halides 4.1.3.2  	 Reaction of amines with aldehydes and ketones 4.1.3.3  	 Reaction of amines with acid chloride 4.1.3.4  	 Reaction of amines with nitrous acid (NaNO2/HCl) 4.2 Basicity of amines……………………………………………...………….....
    - 4.2.1 Basicity of amines versus   alcohols 4.2.2 Basicity of primary aliphatic   amines and aniline 4.2.3 Basicity of amines compared to amide 4.3 Reactions of aromatic diazonium salts…………...………………...………
    - 4.3.1   	 Reactions in which the diazonium group is replaced by another atom or a group 4.3.3.1	 Reaction of diazonium salts with water 4.3.3.2	 Reaction of diazonium salts with hypophosphorous acid (H3PO2) 4.3.3.3	 Reaction of diazonium salts with CuCl and CuBr 4.3.3.4	 Reaction of diazonium salts with CuCN 4.3.3.5  	 Reaction of diazonium salts with KI 4.3.2 Reactions in which the diazonium ion acts as an electrophile Appendix
  - Ch Unit 4: Gaseous state of matter………………..…………...….……….....….........…..…01-29
    - 1.1       Organization of particles in three principal states and their typical characteristics……………………………….……………………...........………..…02 1.2       Gaseous state………………………...……………………...……...……..........…….05 1.2.1    Gas laws 1.2.2    Boyle law (pressure – volume relationship) 1.2.3    Charles law (temperature – volume relationship) 1.2.4    Avogadro law (amount – volume relationship) 1.2.5    Molar volume 1.2.6    Combined gas law 1.3       Dalton law of partial pressure……………………..........…………..………...…….16 1.3.1	 Partial pressure in terms of mole fraction 1.4       Molecular kinetic theory of gases…………………………..……………….............19 1.4.1    Assumptions of the molecular kinetic theory of an ideal gas 1.4.2    Equation of molecular kinetic theory 1.4.3    Root mean square speed and mean speed 1.4.4    Maxwell - Boltzmann distribution 1.5       Amendments to ideal gas equation to apply for real gases…………..........…....…24 1.5.1    van der Waals equation 1.5.2    Critical temperature and liquefaction of gases
  - Ch Unit 5: Energetics…………………………………............…...……….………….…….30-57
    - 2.1 Basic terms in thermochemistry and thermodynamics………........................…...31 2.1.1	 System, surrounding and boundary 2.1.2	 Types of systems 2.1.3	 Properties of a system 2.1.4	 State of a system 2.1.5    Enthalpy (H) 2.1.6    Heat 2.2   Enthalpy changes and standard enthalpy changes associated with different thermochemical processes/reactions……………………………...….......…...........36 2.2.1    Exothermic and endothermic processes 2.2.2    Thermochemical equations 2.2.3    Enthalpy diagrams 2.2.4    Enthalpy changes and standard enthalpy changes 2.2.5    Indirect determination of ∆H (∆Hθ)  Hess law 2.3 Lattice enthalpy :Born-Haber cycle……………….......................………...………51 2.4 Spontaneity of chemical reactions…………………….............…………………....53 vii
    - Gaseous State of Matter 1. Gaseous State of Matter 1.1 Organization of particles in three principal  states and their typical characteristics 1.2 Gaseous state 1.2.1  	Gas laws Ideal gas and ideal gas equation Calculations based on ideal gas equation 1.2.2	 Boyle law (pressure – volume relationship) 1.2.3	 Charles law (temperature – volume relationship) 1.2.4	 Avogadro law (amount – volume relationship) 1.2.5	 Molar volume (Vm) 1.2.6	 Combined gas law 1.3      Dalton law of partial pressure 1.3.1	 Partial pressure in terms of mole fraction 1.4 Molecular kinetic theory of gases 1.4.1   Assumptions of the molecular kinetic theory of  an ideal gas 1.4.2	 Equation of molecular kinetic theory 1.4.3	 Root mean square speed and mean speed 1.4.4	 Maxwell - Boltzmann distribution 1.5 Amendments to ideal gas equation to apply for real gases 1.5.1	 van der Waals equation 1.5.2	 Critical temperature and liquefaction of gases
- *රසායන විද්‍යාව සම්පත් පොත - 1,2,3,6 ඒකක (12 ශ්‍රේණිය)* — G12, Sinhala, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2012-%20Chemistry%20Resource%20Book-%20General%20&%20Inorganic%20Chemistry%20(Unit%201,%202,%203%20&%206)-%20Sinhala.pdf)
  - Ch : Unit 1 (1-42)  2021.01.23
  - Ch : Unit 2 (43-88) content flow edited copy 1.23
  - Ch : Unit 3 (89 - 124) 2021.1.25
  - Ch : Unit 4  (125-179) 2020.1.25
  - Ch : GCE-AL - Chemistry - Unit 04
  - Ch : GCE-AL - Chemistry - Unit 05 2021.09
- *Chemistry Resource Book Grade 13 - Physical Chemistry Part II (Units 11, 12 & 13)* — G13, English, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2013-%20Chemistry%20Resource%20Book-%20Physical%20Chemistry-%20Part%20II%20(Unit%2011,%2012%20&%2013)-%20English.pdf)
  - Ch Unit 14: Industrial chemistry and environmental pollution …………….……........ 01-96
    - 1.1      Industrial chemistry
    - 1.1.1  Chemical industries 1.1.2  Requirements to be considered in establishing chemical industries 1.1.3  Use of raw materials for chemical industry 1.2 Extraction of Mg – DOW process
    - 1.3 Production of caustic soda
    - 1.4    Production of soap
    - 1.5 Production of Na2CO3 (Solvay process/ ammonia soda process)
    - 1.6 Production of ammonia (Haber-Bosh process)
    - 1.7 Production of nitric acid (Ostwald method)
    - 1.8 Production of sulphuric acid (Contact process)
    - 1.9 Production of titanium dioxide from rutile
    - 1.10   Extraction of iron
    - 1.11  Polymers
    - 1.11.1  Rubber and plastic 1.11.2  Natural rubber 1.11.3  Vulcanization of natural rubber 1.11.4  Additives used for the polymer related products 1.12  Chemical products related to plant sources
    - 1.12.1   Production of vinegar 1.12.2   Production of ethanol 1.12.3   Essential oils 1.12.4   Biodiesel 1.13    Chemistry of air pollution caused by industrial emissions
    - 1.13.1   Acid rain 1.13.2   Global warming 1.13.3   Depletion of the ozone layer 1.13.4   Photochemical smog 1.14    Chemistry of the water pollution caused by industrial emissions                             80 1.14.1   Water cycle and water pollution 1.14.2   Water quality parameters 1.14.3   Waste water quality parameters
    - G. C. E. (A/L) CHEMISTRY - UNIT 14 Industrial Chemistry and Environmental Pollution 1.Industrial Chemistry and Environmental Pollution 1.1 Industrial chemisty 1.1.1 	Chemical industries 1.1.2 	Requirements to be considered in establishing chemical industries 1.1.3	 Use of raw materials for chemical industry 1.2 Extraction of magnesium – DOW process 1.3 Production of caustic soda 1.4   	 Production of soap 1.5 Production of sodium carbonate (Solvay process/ ammonia soda process) 1.6 Production of ammonia (Haber Bosch method) 1.7  	 Production of nitric acid (Ostwald method) 1.8 Production of sulphuric acid (Contact process) 1.9 Production of titanium dioxide from rutile 1.10   Extraction of iron 1.11 Polymers 1.11.1 Rubber and plastic 1.11.2 Natural rubber 1.11.3 Vulcanization of natural rubber 1.11.4 Additives used for the polymer related products 1.12 Chemical products related to plant sources 1.12.1 Production of vinegar 1.12.2 Production of ethanol 1.12.3 Essential oils 1.12.4 Biodiesel 1.13 Chemistry of air pollution caused by industrial emissions 1.13.1 Acid rain 1.13.2 Global warming 1.13.3 Depletion of the ozone layer 1.13.4 Photochemical smog 1.14 Chemistry of the water pollution caused by industrial emissions 1.14.1 Water cycle and water pollution 1.14.2 Water quality parameters 1.14.3 Waste water quality parameters
- *රසායන විද්‍යාව සම්පත් පොත - 11,12,13 ඒකක (13 ශ්‍රේණිය)* — G13, Sinhala, nie.lk (https://nie.lk/pdffiles/Chemistry%20Resource%20Books/Grade%2013-%20Chemistry%20Resource%20Book-%20Physical%20Chemistry-%20Part%20II%20(Unit%2011,%2012%20&%2013)-%20Sinhala.pdf)
  - Ch : Physical Chemistry- Part 2-  Correction Edit 2020.12.01

### Biology (`biology`)

- Level: A/L · Grades: 12, 13 · DoE code: 09
- Streams: Biological Science
- Languages (catalogue): Sinhala Tamil English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 10 topics, 0 subtopics, 10 trackable leaves
- Textbook layer: 4 book(s), 2 extracted, 2 pending · 14 chapters, 52 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Introduction to Biology
  - Chemical and Cellular Basis of Life (Biomolecules, Cell Organelles, Division)
  - Evolution and Diversity of Organisms (Classification, Kingdoms)
  - Plant Form and Function (Anatomy, Transport, Nutrition, Photosynthesis)
  - Animal Form and Function (Tissues, Digestion, Circulation, Respiration, Excretion)
- Unit 2: Grade 13
  - Genetics (Mendelian Inheritance, Linkage, Gene Expression, Mutations)
  - Molecular Biology and Recombinant DNA Technology
  - Environmental Biology (Ecology, Ecosystems, Biodiversity, Conservation)
  - Microbiology (Bacteria, Viruses, Fungi, Applied & Industrial Microbiology)
  - Applied Biology (Plant & Animal Tissue Culture, Biotechnology, Bioethics)

**Textbook topics (complete list, extracted books only):**

- *Biology Resource Book Grade 12* — G12, English, nie.lk (https://nie.lk/pdffiles/other/eGr12OM%20BioResoBook.pdf)
  - Ch Unit 1: Introduction to Biology
    - Nature scope and importance of biology with reference to
    - challenges faced by the mankind The nature and the organizational patterns of the living world
  - Ch Unit 2: Chemical and cellular basis of life
    - Elemental composition of organisms
    - Physical and chemical properties of water important for life
    - Chemical nature and functions of main organic compounds of organisms
    - Contribution of microscope to the expansion of knowledge on cells and cellular organization
    - Historical background of the cell and analyses the structure and functions of the sub cellular units
    - The cell cycle and the process of cell division
    - The energy relationships in metabolic processes
    - The role of Enzymes in regulating metabolic reactions
    - Photosynthesis as an energy ﬁ xing mechanism
    - Cellular respiration as a process of obtaining energy
  - Ch Unit 3: Evolution and diversity of organisms
    - The theories of origin of life and natural selection to analyze the process of evolution of life
    - Hierarchy of taxa on scientiﬁ c basis
    - The diversity of organisms within the Domain Bacteria
    - The diversity of organisms within the kingdom Protista
    - The diversity of organisms within the kingdom Plantae
    - The diversity of organisms within the kingdom Fungi
    - The diversity of organisms within the kingdom Animalia
    - The characteristic features to study organisms belonging to phylum Chordata
  - Ch Unit 4: Plant form and function
    - Structure, growth and development of plants
    - plant tissues systems
    - Growth and development process of a plant
    - The shoot architecture and light capture
    - The process of gaseous exchange in plants
- *Biology Resource Book Grade 13 (Animal form and function Part II, Genetics)* — G13, English, nie.lk (https://nie.lk/pdffiles/other/eGr13OM%20BioResoBook.pdf)
  - Ch : DNA replication
  - Ch : Genes and how they work
  - Ch : Mutations
  - Ch : Gene technology
  - Ch : DNA Analysis
  - Ch : Application of  Genetically Modiﬁ ed Organisms
  - Ch : Cartagena Protocol on Bio safety  and National  Bio safety
  - Ch : frame  work of Sri Lanka
  - Ch Unit 5: Animal Form and Function
    - Processes and systems involved in coordination
    - The gross structure and the functions of the human nervous system
    - Human sensory structures and functions
    - Basic Structures and Functions of the Human Skin
    - The role of human endocrine system
    - Maintenance of constant internal environment within limits in the human body  40 Modes of reproduction seen among animals
    - Structure and Function of the Human Male Reproductive System
    - Structure and Function of the Human Female Reproductive System
    - Hormonal control of the human female reproductive cycles
    - Birth Control Methods
    - Modern reproductive technology for resolving infertility problems
    - The structure and functions of the skeletal systems of animals
    - The human skeleton
    - Organization of the human axial skeletal system
    - The structure and functions of the human appendicular skeleton
    - Main types of joints in the human skeletal system
  - Ch Unit 6: Genetics
    - Vocabulary in genetics
    - Monohybrid Cross
    - Dihybrid Cross
    - Success of Mendel’s experiments
    - Probability laws and Mendelian inheritance
    - The testcross
    - Patterns of inheritance of Mendelian characteristics in humans
    - Non-Mendelian inheritance
    - Polyallelism (Multiple alleles)
    - Population genetics
    - Plant and animal breeding

### Agricultural Science (`agricultural-science`)

- Level: A/L · Grades: 12, 13 · DoE code: 08
- Streams: Biological Science
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 9 topics, 0 subtopics, 9 trackable leaves
- Textbook layer: 6 book(s), 3 extracted, 3 pending · 8 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Agriculture and Agro-Climatic Zones of Sri Lanka
  - Soil Science and Plant Nutrition
  - Plant Physiology, Propagation, and Crop Production
  - Pest, Disease, and Weed Management
  - Irrigation, Drainage, and Agricultural Meteorology
- Unit 2: Grade 13
  - Livestock Production (Anatomy, Physiology, Nutrition, Breeding, Health)
  - Agricultural Machinery, Farm Power, and Post-Harvest Technology
  - Agricultural Economics, Farm Management, and Marketing
  - Applied Biotechnology and Sustainable Farming Systems

**Textbook topics (complete list, extracted books only):**

- *කෘෂි විද්‍යාව පරිශීලන ග්‍රන්ථය - 12 ශ්‍රේණිය* — G12, Sinhala, nie.lk (https://nie.lk/pdffiles/Other/s12oth81.pdf)
  - Ch : Server Error
- *Agriculture Science Revision Exercises (Question Bank)* — G12-13, English, nie.lk (https://nie.lk/pdffiles/other/ALAgri_Question_bank_Eng.pdf)
  - Ch : ii. Multiple Answers
  - Ch : iii. Defifnitions
  - Ch : vi. Structured Essey Questions
  - Ch : v. Structured Essey Answers
  - Ch : vi. Essey Questions
  - Ch : vii.Essey Answers
- *කෘෂි විද්‍යාව පරිශීලන ග්‍රන්ථය - 13 ශ්‍රේණිය* — G13, Sinhala, nie.lk (https://nie.lk/pdffiles/Other/s13oth81.pdf)
  - Ch : Server Error

### General English (`general-english`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 1 book(s), 1 extracted, 0 pending · 9 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Reading Comprehension, Grammar, Vocabulary, Formal Writing, and Dialogue Skills
- Unit 2: Grade 13
  - Advanced Reading, Essay & Report Writing, Summary Skills, Grammar in Context, Oral/Listening

**Textbook topics (complete list, extracted books only):**

- *General English* — G12-13, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/17/general%20E%2012/general%20english.pdf)
  - Ch 01: SRI LANKAN ACHIEVERS
  - Ch 02: LIVING IN HARMONY
  - Ch 03: RELATIONSHIPS
  - Ch 04: ENGLISH AS A LOCAL AND GLOBAL LANGUAGE
  - Ch 05: CRIME AND SOCIAL RESPONSIBILITY
  - Ch 06: THE CYBER WORLD
  - Ch 07: CONTINUING EDUCATION
  - Ch 08: EMPLOYMENT
  - Ch 09: LISTENING ACTIVITIES

### General Information Technology (GIT) (`git`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - General Information Technology: Computer Basics, Office Suite, Internet, Web Basics
- Unit 2: Grade 13
  - General Information Technology: Practical Applications, Information Systems, Network & Web Basics

### Common General Test (`common-general-test`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Analytical Reasoning, Quantitative Aptitude, General Knowledge, Current Affairs
- Unit 2: Grade 13
  - Critical Thinking, Problem Solving, Data Interpretation, Science/Social/Economic Awareness

## A/L Commerce (stream assignment: 6 of 28 unique A/L subjects)

### Accounting (`accounting`)

- Level: A/L · Grades: 12, 13 · DoE code: 33
- Streams: Commerce
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 12 topics, 0 subtopics, 12 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Introduction to Accounting and Accounting Concepts
  - Accounting Equation, Double Entry, and Books of Prime Entry
  - Ledger Accounts, Trial Balance, and Bank Reconciliation
  - Control Accounts, Rectification of Errors, and Depreciation
  - Financial Statements of Sole Proprietorships (LKAS 1 / Adjustments)
  - Accounting for Non-Profit Organizations and Incomplete Records
- Unit 2: Grade 13
  - Partnership Accounts (Admission, Retirement, Dissolution, Appropriation)
  - Company Accounts (Share Capital, Reserves, Financial Statements under LKAS/SLFRS)
  - Analysis and Interpretation of Financial Statements (Ratios)
  - Cash Flow Statements (LKAS 7)
  - Cost and Management Accounting (Costing, Marginal Costing, Break-Even, Budgeting)
  - Computerized Accounting and Governance/Ethics

### Business Studies (`business-studies`)

- Level: A/L · Grades: 12, 13 · DoE code: 32
- Streams: Commerce
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 12 topics, 0 subtopics, 12 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Foundations of Business and Human Needs
  - Business Environment (Internal, Task, and Macro Environment)
  - Social Responsibility and Business Ethics
  - Business Organizations (Private and Public Sector)
  - Entrepreneurship and Small & Medium Enterprises (SMEs)
  - Money, Banking, Insurance, and Trade
- Unit 2: Grade 13
  - Management Process (Planning, Organizing, Leading, Controlling)
  - Marketing Management (Marketing Mix, Market Research, Consumer Behavior)
  - Human Resource Management (Recruitment, Training, Motivation, Appraisal)
  - Operations Management (Production Systems, Inventory, Quality Control)
  - Financial Management (Sources of Finance, Working Capital, Investment Appraisal)
  - Project Management and Globalization of Business

### Economics (`economics`)

- Level: A/L · Grades: 12, 13 · DoE code: 21
- Streams: Commerce, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 12 topics, 0 subtopics, 12 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Basic Economic Concepts (Scarcity, Opportunity Cost, PPC)
  - Market Mechanism: Demand, Supply, and Equilibrium
  - Elasticity of Demand and Supply
  - Government Intervention in the Market (Price Controls, Taxes, Subsidies)
  - Production, Costs, and Market Structures
  - National Income Accounting (GDP, GNP, Circular Flow)
- Unit 2: Grade 13
  - Macroeconomic Equilibrium, Consumption, Savings, and Investment
  - Money, Banking, and Monetary Policy
  - Fiscal Policy and Government Budget
  - Inflation, Unemployment, and Business Cycles
  - International Trade, Balance of Payments, and Exchange Rates
  - Economic Growth, Development, and Sri Lankan Economy

### General English (`general-english`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 1 book(s), 1 extracted, 0 pending · 9 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Reading Comprehension, Grammar, Vocabulary, Formal Writing, and Dialogue Skills
- Unit 2: Grade 13
  - Advanced Reading, Essay & Report Writing, Summary Skills, Grammar in Context, Oral/Listening

**Textbook topics (complete list, extracted books only):**

- *General English* — G12-13, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/17/general%20E%2012/general%20english.pdf)
  - Ch 01: SRI LANKAN ACHIEVERS
  - Ch 02: LIVING IN HARMONY
  - Ch 03: RELATIONSHIPS
  - Ch 04: ENGLISH AS A LOCAL AND GLOBAL LANGUAGE
  - Ch 05: CRIME AND SOCIAL RESPONSIBILITY
  - Ch 06: THE CYBER WORLD
  - Ch 07: CONTINUING EDUCATION
  - Ch 08: EMPLOYMENT
  - Ch 09: LISTENING ACTIVITIES

### General Information Technology (GIT) (`git`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - General Information Technology: Computer Basics, Office Suite, Internet, Web Basics
- Unit 2: Grade 13
  - General Information Technology: Practical Applications, Information Systems, Network & Web Basics

### Common General Test (`common-general-test`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Analytical Reasoning, Quantitative Aptitude, General Knowledge, Current Affairs
- Unit 2: Grade 13
  - Critical Thinking, Problem Solving, Data Interpretation, Science/Social/Economic Awareness

## A/L Technology (stream assignment: 7 of 28 unique A/L subjects)

### Information & Communication Technology — ICT (`ict-al`)

- Level: A/L · Grades: 12, 13 · DoE code: 20
- Streams: Physical Science, Technology
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 11 topics, 0 subtopics, 11 trackable leaves
- Textbook layer: 3 book(s), 2 extracted, 1 pending · 10 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Concept of ICT and Evolution of Computers
  - Data Representation (Number Systems, Binary Arithmetic, Character Coding)
  - Fundamentals of Digital Circuits (Logic Gates, Boolean Algebra, K-Maps)
  - Operating Systems (Processes, Memory, File Management)
  - Data Communication and Computer Networking (OSI Model, TCP/IP, IP Addressing)
  - Database Management Systems (ER Diagrams, Normalization, SQL)
- Unit 2: Grade 13
  - System Development Life Cycle (SDLC, Analysis, Design, Testing, Maintenance)
  - Programming (Algorithms, Flowcharts, Pseudocode, Data Structures, Python / Pascal)
  - Web Development (HTML5, CSS3, Client-Side Scripting, Web Hosting)
  - Internet of Things (IoT) and Emerging ICT Trends
  - ICT in Business, E-Commerce, Security, and Legal/Ethical Issues

**Textbook topics (complete list, extracted books only):**

- *ICT Resource Book (G.C.E. A/L)* — G12-13, English, nie.lk (https://nie.lk/pdffiles/other/eOMAL%20ICT%20Resource%20book.pdf)
  - Ch : Python Programming
  - Ch : Website Development
  - Ch : E-Commerce
  - Ch : Trends and Future Directions of ICT
- *තොරතුරු හා සන්නිවේදන තාක්ෂණය (ICT) - සම්පත් පොත (අ.පො.ස. උසස් පෙළ)* — G12-13, Sinhala, nie.lk (https://nie.lk/pdffiles/other/sOMAL%20ICT%20Resource%20book.pdf)
  - Ch : විෂයමොලො කමිටුව 5. ි හි  පේධ්‍ති
  - Ch : පයි න්න ක්‍රමතල්ඛකරණය
  - Ch : තවබ් අඩවි  සංවර්ධ්‍නය
  - Ch : විදුත් වොණිජයය (E-Commerce)
  - Ch : විමර්ශන
  - Ch : පොරිභොික ශබ්දමොලොව

### Engineering Technology (`engineering-technology`)

- Level: A/L · Grades: 12, 13 · DoE code: 65
- Streams: Technology
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 4 book(s), 0 extracted, 4 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Engineering Drawing (Orthographic, Isometric, Sectional Views, CAD)
  - Civil Technology: Construction Materials, Masonry, Concrete, Surveying
  - Mechanical Technology: Workshop Safety, Tools, Joining, Mechanisms
  - Electrical & Electronic Technology: DC Circuits, Components, Domestic Wiring
- Unit 2: Grade 13
  - Civil Technology: Structural Elements, Highway/Bridge Basics, Water Supply & Sanitation
  - Mechanical Technology: Power Transmission, Thermodynamics/IC Engines, Pneumatics/Hydraulics
  - Electrical & Electronic Technology: AC Circuits, Motors/Transformers, Digital & Microcontrollers
  - Engineering Project Management, Safety Standards, and Sustainable Engineering

### Bio Systems Technology (`bio-systems-technology`)

- Level: A/L · Grades: 12, 13 · DoE code: 66
- Streams: Technology
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 6 book(s), 2 extracted, 4 pending · 2 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Introduction to Bio Systems and Soil-Water-Plant Relationships
  - Agricultural Machinery, Irrigation Systems, and Protected Agriculture
  - Food Processing, Preservation, and Post-Harvest Technology
  - Microbiology and Biotechnology Applications in Bio Systems
- Unit 2: Grade 13
  - Crop Production, Livestock Systems, and Aquaculture/Aquatic Bioresources
  - Food Technology, Quality Assurance, Packaging, and Value Addition
  - Environmental Technology, Waste Management, and Bio-Energy
  - Biotechnology Applications, Entrepreneurship, and Bio-Safety

**Textbook topics (complete list, extracted books only):**

- *ජෛව පද්ධති තාක්ෂණවේදය - ප්‍රායෝගික ක්‍රියාකාරකම් සංග්‍රහය (12 ශ්‍රේණිය)* — G12, Sinhala, nie.lk (https://nie.lk/pdffiles/other/sGr12OM%20BST%20PracticalGuideNew.pdf)
  - Ch : Server Error
- *ජෛව පද්ධති තාක්ෂණවේදය - ප්‍රායෝගික ක්‍රියාකාරකම් සංග්‍රහය (13 ශ්‍රේණිය)* — G13, Sinhala, nie.lk (https://nie.lk/pdffiles/other/sGr13OM%20BST%20PractacalGuideNew.pdf)
  - Ch : Server Error

### Science for Technology (SFT) (`science-for-technology`)

- Level: A/L · Grades: 12, 13 · DoE code: 67
- Streams: Technology
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 8 topics, 0 subtopics, 8 trackable leaves
- Textbook layer: 3 book(s), 1 extracted, 2 pending · 1 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Basic Mathematics for Technology (Indices, Logarithms, Algebra, Geometry)
  - Physics for Technology (Units, Mechanics, Work/Energy, Waves, Optics)
  - Chemistry for Technology (Atomic Structure, Bonding, Acids/Bases, Solutions)
  - Biology for Technology (Cell Biology, Microorganisms, Genetics Basics)
- Unit 2: Grade 13
  - Applied Mathematics & Statistics for Technology (Calculus Basics, Trigonometry, Probability)
  - Applied Physics for Technology (Electricity, Magnetism, Electronics, Thermodynamics, Waves)
  - Applied Chemistry for Technology (Equilibrium, Electrochemistry, Polymers, Industrial Processes)
  - Applied Biology for Technology (Microorganisms, Ecology, Biotechnology, Health & Nutrition)

**Textbook topics (complete list, extracted books only):**

- *තාක්ෂණවේදය සඳහා විද්‍යාව - සම්පත් පොත (12 ශ්‍රේණිය)* — G12, Sinhala, nie.lk (https://nie.lk/pdffiles/other/sGr12OM%20SFT%20ResourceBookNew.pdf)
  - Ch : Server Error

### General English (`general-english`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 1 book(s), 1 extracted, 0 pending · 9 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Reading Comprehension, Grammar, Vocabulary, Formal Writing, and Dialogue Skills
- Unit 2: Grade 13
  - Advanced Reading, Essay & Report Writing, Summary Skills, Grammar in Context, Oral/Listening

**Textbook topics (complete list, extracted books only):**

- *General English* — G12-13, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/17/general%20E%2012/general%20english.pdf)
  - Ch 01: SRI LANKAN ACHIEVERS
  - Ch 02: LIVING IN HARMONY
  - Ch 03: RELATIONSHIPS
  - Ch 04: ENGLISH AS A LOCAL AND GLOBAL LANGUAGE
  - Ch 05: CRIME AND SOCIAL RESPONSIBILITY
  - Ch 06: THE CYBER WORLD
  - Ch 07: CONTINUING EDUCATION
  - Ch 08: EMPLOYMENT
  - Ch 09: LISTENING ACTIVITIES

### General Information Technology (GIT) (`git`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - General Information Technology: Computer Basics, Office Suite, Internet, Web Basics
- Unit 2: Grade 13
  - General Information Technology: Practical Applications, Information Systems, Network & Web Basics

### Common General Test (`common-general-test`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Analytical Reasoning, Quantitative Aptitude, General Knowledge, Current Affairs
- Unit 2: Grade 13
  - Critical Thinking, Problem Solving, Data Interpretation, Science/Social/Economic Awareness

## A/L Arts (stream assignment: 12 of 28 unique A/L subjects)

### Economics (`economics`)

- Level: A/L · Grades: 12, 13 · DoE code: 21
- Streams: Commerce, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 12 topics, 0 subtopics, 12 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Basic Economic Concepts (Scarcity, Opportunity Cost, PPC)
  - Market Mechanism: Demand, Supply, and Equilibrium
  - Elasticity of Demand and Supply
  - Government Intervention in the Market (Price Controls, Taxes, Subsidies)
  - Production, Costs, and Market Structures
  - National Income Accounting (GDP, GNP, Circular Flow)
- Unit 2: Grade 13
  - Macroeconomic Equilibrium, Consumption, Savings, and Investment
  - Money, Banking, and Monetary Policy
  - Fiscal Policy and Government Budget
  - Inflation, Unemployment, and Business Cycles
  - International Trade, Balance of Payments, and Exchange Rates
  - Economic Growth, Development, and Sri Lankan Economy

### Political Science (`political-science`)

- Level: A/L · Grades: 12, 13 · DoE code: 23
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 4 topics, 0 subtopics, 4 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Political Science: Nature of Politics, State, Sovereignty, and Ideologies
  - Political Science: Systems of Government, Constitutions, and Rights
- Unit 2: Grade 13
  - Political Science: Constitutional History and Governance of Sri Lanka
  - Political Science: International Relations, Foreign Policy, and Global Institutions

### Logic & Scientific Method (`logic-scientific-method`)

- Level: A/L · Grades: 12, 13 · DoE code: 24
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 4 topics, 0 subtopics, 4 trackable leaves
- Textbook layer: 1 book(s), 0 extracted, 1 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Logic: Propositions, Categorical Syllogisms, and Venn Diagrams
  - Logic: Symbolic Logic, Truth Tables, and Informal Fallacies
- Unit 2: Grade 13
  - Logic: Analogical, Inductive, and Causal Reasoning (Mill's Methods)
  - Logic: Scientific Method, Hypotheses, Probability, and Validity

### Geography (`geography-al`)

- Level: A/L · Grades: 12, 13 · DoE code: 22
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 4 topics, 0 subtopics, 4 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Geography: Geomorphology, Climatology, and Biogeography
  - Geography: 1:50,000 Topographical Maps, GIS, and Cartography
- Unit 2: Grade 13
  - Geography: Regional & Economic Geography, Development, and Resource Management
  - Geography: Environmental Hazards, Sustainable Development, and Applied Cartography

### History (`history-al`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 4 topics, 0 subtopics, 4 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - History: Ancient & Medieval Sri Lanka (Anuradhapura, Polonnaruwa, Kandyan Era)
  - History: European History (Renaissance, Reformation, Industrial Revolution)
- Unit 2: Grade 13
  - History: Modern History of Sri Lanka (British Rule, Independence, Post-1948)
  - History: Modern World History (Revolutions, World Wars, Cold War, Asia)

### Sinhala / Tamil / English Literature (`literature-al`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Sinhala / Tamil / English Literature: Classical & Modern Prose, Poetry, Drama, Criticism
- Unit 2: Grade 13
  - Sinhala / Tamil / English Literature: Prescribed Texts, Comparative Criticism, and Essays

### Communication & Media Studies (`communication-media-al`)

- Level: A/L · Grades: 12, 13 · DoE code: 29
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Communication & Media Studies: Communication Theory, Print & Broadcast Media, Ethics
- Unit 2: Grade 13
  - Communication & Media Studies: Media Law, Journalism, Cinema, New Media Production

### Home Economics (`home-economics-al`)

- Level: A/L · Grades: 12, 13 · DoE code: 28
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 1 book(s), 0 extracted, 1 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Home Economics: Nutrition, Food Science, Textiles, Family Resource Management
- Unit 2: Grade 13
  - Home Economics: Clinical Nutrition, Food Preservation, Clothing Design, Child/Family Care

### Art, Music, Dancing & Drama (Aesthetics) (`aesthetics-al`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Aesthetics (Art, Music, Dancing, Drama): Theory, History, and Practical Repertoire
- Unit 2: Grade 13
  - Aesthetics (Art, Music, Dancing, Drama): Advanced Theory, Criticism, and Performance

### General English (`general-english`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 1 book(s), 1 extracted, 0 pending · 9 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable + textbook chapters/topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Reading Comprehension, Grammar, Vocabulary, Formal Writing, and Dialogue Skills
- Unit 2: Grade 13
  - Advanced Reading, Essay & Report Writing, Summary Skills, Grammar in Context, Oral/Listening

**Textbook topics (complete list, extracted books only):**

- *General English* — G12-13, English, edupub.gov.lk (http://edupub.gov.lk/Administrator/English/17/general%20E%2012/general%20english.pdf)
  - Ch 01: SRI LANKAN ACHIEVERS
  - Ch 02: LIVING IN HARMONY
  - Ch 03: RELATIONSHIPS
  - Ch 04: ENGLISH AS A LOCAL AND GLOBAL LANGUAGE
  - Ch 05: CRIME AND SOCIAL RESPONSIBILITY
  - Ch 06: THE CYBER WORLD
  - Ch 07: CONTINUING EDUCATION
  - Ch 08: EMPLOYMENT
  - Ch 09: LISTENING ACTIVITIES

### General Information Technology (GIT) (`git`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - General Information Technology: Computer Basics, Office Suite, Internet, Web Basics
- Unit 2: Grade 13
  - General Information Technology: Practical Applications, Information Systems, Network & Web Basics

### Common General Test (`common-general-test`)

- Level: A/L · Grades: 12, 13 · DoE code: — (none assigned)
- Streams: Physical Science, Biological Science, Commerce, Technology, Arts
- Languages (catalogue): English (registry names si/ta where present)
- Source: Compiled by owner from NIE textbooks and syllabuses (owner-supplied PDF, 2026-12-21)
- Official-syllabus structure: YES — 2 unit(s), 2 topics, 0 subtopics, 2 trackable leaves
- Textbook layer: 0 book(s), 0 extracted, 0 pending · 0 chapters, 0 topics, 0 subtopics
- Topic completion tracking: official topics completable

**Official-syllabus topics (complete list):**

- Unit 1: Grade 12
  - Analytical Reasoning, Quantitative Aptitude, General Knowledge, Current Affairs
- Unit 2: Grade 13
  - Critical Thinking, Problem Solving, Data Interpretation, Science/Social/Economic Awareness

## Shared / cross-stream subjects

- `physics` Physics — streams: physical, biological (counted ONCE in the 28 unique A/L subjects)
- `chemistry` Chemistry — streams: physical, biological (counted ONCE in the 28 unique A/L subjects)
- `ict-al` Information & Communication Technology — ICT — streams: physical, technology (counted ONCE in the 28 unique A/L subjects)
- `economics` Economics — streams: commerce, arts (counted ONCE in the 28 unique A/L subjects)
- `general-english` General English — streams: physical, biological, commerce, technology, arts (counted ONCE in the 28 unique A/L subjects)
- `git` General Information Technology (GIT) — streams: physical, biological, commerce, technology, arts (counted ONCE in the 28 unique A/L subjects)
- `common-general-test` Common General Test — streams: physical, biological, commerce, technology, arts (counted ONCE in the 28 unique A/L subjects)

## Subjects without topics (no trackable topics in either layer)

- None. Every catalogue subject has at least one trackable topic in at least one layer.

## Topics without source verification

Textbook-layer titles flagged ⚠legacy-font are mojibake (legacy Sinhala/Tamil font bytes decoded as Latin-1) — the underlying textbook is official (edupub.gov.lk) but the extracted title text is NOT faithful and must not be presented as verified topic names. Pending books (204) contribute no topics. Subjects whose only layer is textbook TOC are textbook-verified, NOT official-syllabus-verified.

