#!/usr/bin/env python3
"""Map edupub.gov.lk textbooks (manifest.json) onto the StudyBuddy subject
registry (js/curriculum-data.js ids). Emits scripts/.cache-textbooks/books-mapped.json
plus a console report of unmapped books. Read-only w.r.t. the site."""
import html, json, os, sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

CACHE = os.path.join("scripts", ".cache-textbooks")

# Substring rules, per language, first match wins (order matters).
RULES = {
    "English": [
        ("English Literary Appreciation", "apprec-english-lit"),
        ("English Workbook", "english-lang"),
        ("English Work Book", "english-lang"),
        ("English work book", "english-lang"),
        ("English Pupils Book", "english-lang"),
        ("English Pupils' Book", "english-lang"),
        ("General English", "general-english"),
        ("Business & Accounting", "business-accounting"),
        ("Entrepreneur", "entrepreneurship"),
        ("Health", "health-pe"),
        ("Mathematics", "mathematics"),
        ("Civic", "civic-education"),
        ("Science", "science"),
        ("Information and Communication Technology", "ict"),
        ("Information Communication Technology", "ict"),
        ("Geography", "geography"),
        ("History", "history"),
        ("Catholicism", "catholicism"),
    ],
    "Sinhala": [
        # second-language books contain cross-language titles: check first
        ("දෙවන බස සිංහල", "second-lang-sinhala"),
        ("இரண்டாம் மொழி தமிழ்", "second-lang-tamil"),
        ("இரண்டாம் மொழி (தமிழ்)", "second-lang-tamil"),
        ("බුද්ධ ධර්මය", "buddhism"),
        ("කතෝලික", "catholicism"),
        ("ක්‍රිස්තු", "christianity"),
        ("ක්‍රිස්තියානි", "christianity"),
        ("ඉස්ලාම්", "islam-ol"),
        ("දෙවන බස සිංහල", "second-lang-sinhala"),  # also in Tamil-listed books
        ("ශි්ල්ප", "art-crafts"),  # site variant (broken virama) of ශිල්ප
        ("ශිල්ප කලා", "art-crafts"),
        ("සෞඛය", "health-pe"),  # site variant of සෞඛ්‍ය
        ("ව්‍යාපාර හා ගිණුම්", "business-accounting"),
        ("ගිණුමිකරණ", "business-accounting"),
        ("සිංහල සාහිත්‍යය සංග්‍රහ", "apprec-sinhala-lit"),
        ("සිංහල සාහිත්‍ය රස", "apprec-sinhala-lit"),
        ("සිංහල භාෂාව හා සාහිත්‍ය", "sinhala-lang-lit"),
        ("ගණිතය", "mathematics"),
        ("විද්‍යාව", "science"),
        ("සෞඛ්‍ය", "health-pe"),
        ("පුරවැසි", "civic-education"),
        ("තොරතුරු හා සන්නිවේදන", "ict"),
        ("භූගෝල", "geography"),
        ("ඉතිහාසය", "history"),
        ("කෘෂි", "agriculture-food-tech"),
        ("නිර්මාණකරණය හා ඉදිකිරීම්", "design-construction"),
        ("නිර්මාණකරණය හා යාන්ත්‍රික", "design-mechanical"),
        ("නිර්මාණකරණය විදුලි", "design-electrical"),
        ("ගෘහ ආර්ථික", "home-economics"),
        ("සන්නිවේදනය හා මාධ්‍ය", "communication-media"),
        ("ශිල්ප කලා", "art-crafts"),
        ("ව්‍යවසායකත්ව", "entrepreneurship"),
        ("ව්‍යාපාර හා ගිණුම්", "business-accounting"),
        ("ජපන්", "japanese"),
        ("ජලජ ජීව", "aquatic-bioresources"),
    ],
    "Tamil": [
        ("දෙවන බස සිංහල", "second-lang-sinhala"),  # Sinhala-titled books listed under Tamil grades
        ("இரண்டாம் மொழி (சிங்களம்)", "second-lang-sinhala"),
        ("இரண்டாம் மொழி சிங்களம்", "second-lang-sinhala"),
        ("இரண்டாம் மொழி தமிழ்", "second-lang-tamil"),
        ("இரண்டாம் மொழி - தமிழ்", "second-lang-tamil"),
        ("தமிழ் இலக்கிய நயம்", "apprec-tamil-lit"),
        ("தமிழ் இலக்கியத் தொகுப்பு", "apprec-tamil-lit"),
        ("தமிழ் மொழியும்", "tamil-lang-lit"),
        ("தமிழ் மொழி மற்றும்", "tamil-lang-lit"),
        ("சைவ நெறி", "saivanery"),
        ("சைவநெறி", "saivanery"),
        ("கிறிஸ்தவம்", "christianity"),
        ("குடியியற்", "civic-education"),
        ("தொடர்பாடலும்", "communication-media"),
        ("மொழி - சிங்களம்", "second-lang-sinhala"),  # entity-encoded legacy title
        ("இஸ்லாம்", "islam-ol"),
        ("கத்தோலிக்க", "catholicism"),
        ("வணிகமும்", "business-accounting"),
        ("முயற்சியாண்மை", "entrepreneurship"),
        ("விவசாயமும்", "agriculture-food-tech"),
        ("நீருயிரின", "aquatic-bioresources"),
        ("வடிவமைப்பும் நிருமாணத்", "design-construction"),
        ("வடிவமைப்பும் இயந்திரத்", "design-mechanical"),
        ("வடிவமைப்பும் மின்", "design-electrical"),
        ("கைத்திறன்", "art-crafts"),
        ("மனைப்", "home-economics"),
        ("சுகாதாரமும்", "health-pe"),
        ("தகவல் மற்றும் தொடர்பாடல் தொழினுட்பவியல்", "ict"),
        ("தொடர்பாடல் மற்றும் ஊடக", "communication-media"),
        ("குடியுரிமைக்", "civic-education"),
        ("கணிதம்", "mathematics"),
        ("விஞ்ஞானம்", "science"),
        ("புவியியல்", "geography"),
        ("வரலாறு", "history"),
    ],
}

NEW_SYLLABUS_MARKERS = ["New Syllabus", "new Syllabus", "new syllabus", "නව විෂය නිර්දේශ", "නව විෂය නිර්දේෂ", "புதிய பாடத்திட்டம்", "புதிய பாட திட்டம்"]


def edition(name):
    return "new-syllabus" if any(m in name for m in NEW_SYLLABUS_MARKERS) else "older-edition"


def main():
    with open(os.path.join(CACHE, "manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    out, unmapped = [], []
    for b in manifest["books"]:
        b["bookName"] = html.unescape(b["bookName"])
    for b in manifest["books"]:
        grade_label = b["gradeLabel"]  # "Grade 9" | "Grade 10" | "Grade 11" | "Grade 12-13"
        grade = {"Grade 9": "9", "Grade 10": "10", "Grade 11": "11",
                 "Grade 12-13": "12-13"}.get(grade_label, grade_label)
        subject = None
        for needle, sid in RULES[b["language"]]:
            if needle in b["bookName"]:
                subject = sid
                break
        rec = {
            "bookId": b["bookId"], "bookName": b["bookName"], "language": b["language"],
            "grade": grade, "subjectId": subject, "edition": edition(b["bookName"]),
            "pdfs": b["pdfs"],
        }
        if "error" in b:
            rec["error"] = b["error"]
        out.append(rec)
        if subject is None:
            unmapped.append(rec)

    with open(os.path.join(CACHE, "books-mapped.json"), "w", encoding="utf-8") as f:
        json.dump({"source": "edupub.gov.lk", "mappedAt": manifest.get("generatedAt"), "books": out},
                  f, ensure_ascii=False, indent=1)

    mapped = [r for r in out if r["subjectId"]]
    print(f"total={len(out)} mapped={len(mapped)} unmapped={len(unmapped)}")
    print("--- UNMAPPED ---")
    for r in unmapped:
        print(f"{r['language']:<8} G{r['grade']:<5} {r['bookId']:<6} {r['bookName'][:70]}")
    print("--- per subject/grade coverage ---")
    cov = {}
    for r in mapped:
        cov.setdefault(r["subjectId"], set()).add((r["grade"], r["language"]))
    for sid in sorted(cov):
        gs = sorted({g for g, _ in cov[sid]}, key=lambda x: (len(x), x))
        langs = sorted({l for _, l in cov[sid]})
        print(f"{sid:<24} grades={','.join(gs):<12} media={','.join(langs)} books={sum(1 for r in mapped if r['subjectId']==sid)}")


if __name__ == "__main__":
    main()
