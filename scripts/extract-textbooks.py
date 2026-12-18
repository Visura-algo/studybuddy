#!/usr/bin/env python3
"""Extract chapter/topic structures from downloaded edupub textbook PDFs.

Strategy per PDF: locate the Contents page(s) in the front matter, parse
numbered entries (unit / chapter / decimal sub-entries) with page numbers,
then emit one JSON per book under scripts/.cache-textbooks/extracted/.

Falls back to the PDF's own outline (bookmarks) when no contents page parses.
Nothing is invented: only entries actually present in the PDF are recorded.
"""
import json, os, re, sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
try:
    import pymupdf
except ImportError:
    import fitz as pymupdf

CACHE = os.path.join("scripts", ".cache-textbooks")
PDF_DIR = os.path.join(os.environ.get("TEMP", "/tmp"), "opencode", "textbook-pdfs")
OUT = os.path.join(CACHE, "extracted")

CONTENTS_MARKERS = ["contents", "පටුන", "உள்ளடக்கம்", "உள்ளடக்கம்.", "உள்ளடக்கம்:"]
UNIT_PREFIX = re.compile(r"^(unit|part\s*i+|ඒකකය|அலகு|பகுதி)\b", re.I)
# "12 Some title .... 145" / "1.2 Title 23" / "12) Title - 145"
ENTRY = re.compile(r"^\s*(\d+(?:\.\d+)*)[\.\)\:]?\s+(.+?)\s*[\.…\-\u2026\s]*?(\d{1,4})\s*$")
DOTTED = re.compile(r"[\.…]{2,}")

def detect_language(text):
    sin = len(re.findall(r"[\u0D80-\u0DFF]", text))
    tam = len(re.findall(r"[\u0B80-\u0BFF]", text))
    lat = len(re.findall(r"[A-Za-z]", text))
    best = max((("Sinhala", sin), ("Tamil", tam), ("English", lat)), key=lambda x: x[1])
    return best[0] if best[1] > 0 else "English"

def clean_title(t):
    t = DOTTED.sub(" ", t)
    t = re.sub(r"\s+", " ", t).strip(" .…-\u2026")
    return t

def parse_contents_pages(doc, page_idx):
    """Parse one or more contiguous contents pages starting at page_idx.
    Returns (entries, pages_consumed)."""
    entries, consumed, cur = [], 0, None
    for pi in range(page_idx, min(page_idx + 6, doc.page_count)):
        text = doc[pi].get_text("text")
        lines = [l.rstrip() for l in text.splitlines() if l.strip()]
        if pi > page_idx and not any(
            e for e in entries[-6:]
        ) and not lines:
            break
        page_entries = 0
        for ln in lines:
            if re.match(r"^\s*\d{1,4}\s*$", ln):  # bare page number
                continue
            m = ENTRY.match(ln)
            if m and not UNIT_PREFIX.match(m.group(2)):
                num, title, page = m.group(1), clean_title(m.group(2)), int(m.group(3))
                if not title or len(title) < 2:
                    continue
                entries.append({"no": num, "title": title, "page": page})
                page_entries += 1
            elif re.match(r"^\s*\d", ln) and cur is not None and len(ln.strip()) > 2 and page_entries == 0:
                # continuation of previous title (wrapped line)
                cur["title"] = (cur["title"] + " " + clean_title(ln)).strip()
                if len(cur["title"]) > 200:
                    cur["title"] = cur["title"][:200]
        if page_entries == 0 and pi > page_idx:
            break
        consumed += 1
    # drop trailing fragments: keep only prefix that looks like an ordered list
    return entries, consumed

def find_contents_start(doc):
    for pi in range(0, min(20, doc.page_count)):
        text = doc[pi].get_text("text").lower()
        if any(m in text for m in CONTENTS_MARKERS):
            # the contents heading page may precede the entries page
            nxt = doc[min(pi + 1, doc.page_count - 1)].get_text("text")
            if ENTRY.search(nxt):
                return pi + 1
            if ENTRY.search(text):
                return pi
    return None

def from_outline(doc):
    toc = doc.get_toc(simple=True)
    out = []
    for lvl, title, page in toc:
        title = clean_title(title)
        if title:
            out.append({"level": lvl, "title": title, "page": page})
    return out

def build_structure(entries):
    """Convert flat contents entries into units/chapters/topics."""
    units, cur_unit, cur_ch = [], None, None
    has_decimals = any("." in e["no"] for e in entries)
    for e in entries:
        num, title, page = e["no"], e["title"], e["page"]
        if UNIT_PREFIX.match(title):
            cur_unit = {"title": title, "chapters": []}
            units.append(cur_unit)
            cur_ch = None
            continue
        if "." in num or (has_decimals and num.isdigit() and cur_ch is not None
                          and int(num) <= 40 and False):
            # decimal entry -> topic under current chapter
            if cur_ch is None:
                if cur_unit is None:
                    cur_unit = {"title": None, "chapters": []}
                    units.append(cur_unit)
                cur_ch = {"no": num.split(".")[0], "title": title, "page": page, "topics": []}
                cur_unit["chapters"].append(cur_ch)
            else:
                cur_ch["topics"].append({"no": num, "title": title, "page": page})
        else:
            # integer chapter
            if cur_unit is None:
                cur_unit = {"title": None, "chapters": []}
                units.append(cur_unit)
            cur_ch = {"no": num, "title": title, "page": page, "topics": []}
            cur_unit["chapters"].append(cur_ch)
    return units

def extract_book(book, part_files):
    meta = {"parts": [], "method": None, "issues": []}
    all_units = []
    for path in part_files:
        try:
            doc = pymupdf.open(path)
        except Exception as e:
            meta["issues"].append(f"open-failed: {str(e)[:80]}")
            continue
        start = find_contents_start(doc)
        entries = []
        if start is not None:
            entries, _ = parse_contents_pages(doc, start)
        if entries and len(entries) >= 3:
            method = "contents-page"
        else:
            entries = []
            outline = from_outline(doc)
            if len(outline) >= 3:
                method = "outline"
                # flatten outline levels 1-2
                units, cur_unit, cur_ch = [], None, None
                for o in outline:
                    if o["level"] <= 1:
                        cur_unit = {"title": o["title"], "chapters": []}
                        units.append(cur_unit)
                        cur_ch = None
                    else:
                        if cur_unit is None:
                            cur_unit = {"title": None, "chapters": []}
                            units.append(cur_unit)
                        cur_ch = {"no": str(len(cur_unit["chapters"]) + 1), "title": o["title"],
                                  "page": o["page"], "topics": []}
                        cur_unit["chapters"].append(cur_ch)
                all_units.extend(units)
                meta["parts"].append({"file": os.path.basename(path), "pages": doc.page_count,
                                      "method": method, "chapters": sum(len(u["chapters"]) for u in units)})
                doc.close()
                continue
            method = "unparsed"
        units = build_structure(entries) if entries else []
        all_units.extend(units)
        meta["parts"].append({"file": os.path.basename(path), "pages": doc.page_count,
                              "method": method, "chapters": sum(len(u["chapters"]) for u in units)})
        doc.close()
    return all_units, meta

def main():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(CACHE, "books-mapped.json"), encoding="utf-8") as f:
        books = json.load(f)["books"]
    only = sys.argv[1:] if len(sys.argv) > 1 else None
    summary = []
    for b in books:
        if only and b["bookId"] not in [int(x) for x in only]:
            continue
        if not b.get("subjectId"):
            continue
        pdfs = b.get("pdfs", [])
        if not pdfs:
            summary.append({"bookId": b["bookId"], "status": "no-pdf-listed"})
            continue
        files = []
        for i in range(len(pdfs)):
            name = f"{b['bookId']}_{i}.pdf" if len(pdfs) > 1 else f"{b['bookId']}.pdf"
            p = os.path.join(PDF_DIR, name)
            if os.path.exists(p) and os.path.getsize(p) > 1000:
                files.append(p)
        if not files:
            summary.append({"bookId": b["bookId"], "status": "not-downloaded"})
            continue
        units, meta = extract_book(b, files)
        chapters = sum(len(u["chapters"]) for u in units)
        topics = sum(len(c["topics"]) for u in units for c in u["chapters"])
        out_rec = {
            "bookId": b["bookId"], "bookName": b["bookName"], "subjectId": b["subjectId"],
            "grade": b["grade"], "language": b["language"], "edition": b["edition"],
            "sourceUrls": [p["url"] for p in pdfs],
            "units": units, "extraction": meta,
        }
        with open(os.path.join(OUT, f"{b['bookId']}.json"), "w", encoding="utf-8") as f:
            json.dump(out_rec, f, ensure_ascii=False, indent=1)
        status = "ok" if chapters >= 3 else ("sparse" if chapters >= 1 else "unparsed")
        summary.append({"bookId": b["bookId"], "subjectId": b["subjectId"], "grade": b["grade"],
                        "language": b["language"], "status": status, "units": len(units),
                        "chapters": chapters, "topics": topics,
                        "methods": sorted({p["method"] for p in meta["parts"]})})
        print(f"{status:<9} {b['bookId']:<6} {b['language'][:3]:<4} G{b['grade']:<5} u={len(units):<3} ch={chapters:<3} tp={topics:<4} {b['bookName'][:46]}", flush=True)
    with open(os.path.join(CACHE, "extraction-summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=1)
    n_ok = sum(1 for s in summary if s.get("status") == "ok")
    print(f"SUMMARY books={len(summary)} ok={n_ok} sparse={sum(1 for s in summary if s.get('status')=='sparse')} unparsed={sum(1 for s in summary if s.get('status')=='unparsed')}", flush=True)

if __name__ == "__main__":
    main()
