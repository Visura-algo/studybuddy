#!/usr/bin/env python3
"""Enumerate all official textbooks available on edupub.gov.lk (Educational
Publications Department, Sri Lanka) for Grades 9-13 in all three media.

Walks the site's own search flow:
  1. POST SelectSyllabuss.php (BookLanguage, BookGrade) -> book list
  2. POST SelectChapter.php   (bookId, BookGrade, BookLanguageView, bookName) -> PDF urls

Writes scripts/.cache-textbooks/manifest.json. Read-only on the site.
"""
import json, os, re, sys, time, urllib.parse, urllib.request

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BASE = "http://edupub.gov.lk/"
HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
LANGS = {1: "English", 2: "Sinhala", 3: "Tamil"}
GRADES = {9: "9", 10: "10", 11: "11", 17: "12-13"}
CACHE = "scripts/.cache-textbooks"

def post(path, fields):
    data = urllib.parse.urlencode(fields).encode()
    req = urllib.request.Request(BASE + path, data=data, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read().decode("utf-8", "replace")

def book_list(lang, grade):
    html = post("SelectSyllabuss.php", {"BookLanguage": lang, "BookGrade": grade})
    out = []
    for m in re.finditer(r'<a href="#Syllabuss" class="SelectSyllabuss" bookName="(.*?)" bookId="(\d+)"', html):
        name = m.group(1).replace("&amp;", "&").strip()
        out.append({"bookId": int(m.group(2)), "bookName": re.sub(r"\s+", " ", name)})
    return out

def chapter_links(lang_label, grade_num, book):
    fields = {"bookId": book["bookId"], "BookGrade": grade_num,
              "BookLanguageView": " " + lang_label, "bookName": book["bookName"]}
    html = post("SelectChapter.php", fields)
    links = []
    for m in re.finditer(r'<a href="([^"]+\.pdf)" class="SelectChapter"[^>]*>(.*?)</a>', html, re.S):
        url = urllib.parse.quote(m.group(1).strip(), safe=":/ _%()+,&-'")
        url = "http://edupub.gov.lk/" + m.group(1).strip().replace(" ", "%20")
        title = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", m.group(2))).strip()
        links.append({"url": url, "label": title})
    return links

def main():
    os.makedirs(CACHE, exist_ok=True)
    manifest = {"generatedAt": time.strftime("%Y-%m-%d %H:%M:%S"), "source": "edupub.gov.lk", "books": []}
    for lang, llabel in LANGS.items():
        for grade, glabel in GRADES.items():
            try:
                books = book_list(lang, grade)
            except Exception as e:
                print(f"LIST FAIL lang={lang} grade={grade}: {e}", flush=True)
                continue
            print(f"lang={llabel} grade={glabel}: {len(books)} books", flush=True)
            for b in books:
                time.sleep(0.6)
                try:
                    b["pdfs"] = chapter_links(llabel, grade, b)
                except Exception as e:
                    b["pdfs"] = []
                    b["error"] = str(e)[:200]
                    print(f"  CH FAIL {b['bookId']} {b['bookName'][:40]}: {e}", flush=True)
                b["language"] = llabel
                b["gradeLabel"] = f"Grade {glabel}"
                manifest["books"].append(b)
                done = len(b["pdfs"])
                print(f"  {b['bookId']} {b['bookName'][:58]} -> {done} pdf(s)", flush=True)
    with open(CACHE + "/manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    n_ok = sum(1 for b in manifest["books"] if b.get("pdfs"))
    print(f"TOTAL books={len(manifest['books'])} with_pdf={n_ok}", flush=True)

if __name__ == "__main__":
    main()
