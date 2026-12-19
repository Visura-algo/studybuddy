#!/usr/bin/env python3
"""Extract chapter/topic structures from downloaded edupub (Grades 9-11)
textbook PDFs. edupub Contents pages list a chapter's topics BEFORE the
chapter header line (e.g. "9.1 Temperature ... 1" ... "9. Heat ... 1"), so
entries are grouped by their numeric prefix rather than by position.

Reuses the NIE parser's title cleaning / page handling ideas. Nothing is
invented: only entries printed in the PDF Contents pages are recorded, and
titles must use the book's own script (legacy-font garble is rejected and
marked source-unavailable-legacy-font). Books whose PDFs are not yet fully
downloaded / openable are marked incomplete-download.
Output: scripts/.cache-textbooks/extracted/<bookId>.json (one per book).
"""
import json
import os
import re
import sys

import pymupdf

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

CACHE = os.path.join("scripts", ".cache-textbooks")
PDF_DIR = os.path.join(os.environ.get("TEMP", "/tmp"), "opencode", "textbook-pdfs")
OUT = os.path.join(CACHE, "extracted")

PAGE_RE = re.compile(r"^\s*(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?\s*$")
CH_RE = re.compile(r"^\s*(\d{1,2})\.?\s+(.+?)\s*$")
TOPIC_RE = re.compile(r"^\s*(\d{1,2})\.(\d{1,2})\s*(.+?)\s*$")
SUB_RE = re.compile(r"^\s*(\d{1,2})\.(\d{1,2})\.(\d{1,2})\s*(.+?)\s*$")
NUM_ONLY_RE = re.compile(r"^\s*(\d{1,2})\.(\d{1,2})(?:\.(\d{1,2}))?\s*\.?\s*$")
ROMAN_RE = re.compile(r"^[ivx]{1,6}$", re.I)
SKIP_PREFIX = ("message", "contents", "content", "page", "preface", "introduction",
               "board of", "panel", "references", "glossary", "index", "foreword")
SCRIPT_RANGES = {"Sinhala": ("඀", "෿"), "Tamil": ("஀", "௿")}


def script_ok(title, language):
    lo, hi = SCRIPT_RANGES.get(language, (None, None))
    if lo is None:
        return True
    letters = [c for c in title if c.isalpha()]
    if not letters:
        return False
    inside = sum(1 for c in letters if lo <= c <= hi)
    return inside / len(letters) >= 0.3


def clean(title):
    t = re.sub(r"[\s.…·•\-–]+\d{1,4}\s*[-–]?\s*\d{0,4}\s*$", "", title)
    t = re.sub(r"[\s.…·•]{2,}.*$", "", t) if re.search(r"[.…·•]{2,}", t) else t
    return t.strip(" .…·•-–")


# Exercise/body-text markers: a numbered body page (exercise sheet, summary
# table) can masquerade as a contents page. Such "titles" must never be
# imported as topics — better an honest pending book than garbage items.
MEAS_RE = re.compile(r"^\d+(\.\d+)?\s*(kg|cm|mm|km|m|g|ml|l|s|ha)\b", re.I)
ROMAN_PAREN_RE = re.compile(r"\(\s*[ivx]+\s*\)", re.I)
EXERCISE_RE = re.compile(r"\bexercise\s*\d", re.I)
LEAD_QUOTE_FRAG_RE = re.compile(r"^['\"“”].{0,30}$")


def garbage_title(t):
    if not t:
        return True
    if len(t) > 140:  # body paragraphs, not headings
        return True
    if sum(1 for c in t if c.isalpha()) < 2:  # "2", "× 2", "37", "1313"
        return True
    if t.count(". ") >= 3:  # multi-sentence prose
        return True
    low = t.lower()
    if ("for free distribution" in low or ROMAN_PAREN_RE.search(t)
            or EXERCISE_RE.search(t) or MEAS_RE.match(t)):  # "0kg …"
        return True
    if (LEAD_QUOTE_FRAG_RE.match(t) and any(c.isdigit() for c in t)
            and len(t.split()) <= 4):  # '" 4 and' fragments
        return True
    return False


def quality_filter(chapters):
    """Drop garbage topics/chapters from a parsed contents page."""
    out = []
    for c in chapters:
        g = garbage_title(c["title"])
        topics = [t for t in c["topics"] if not garbage_title(t["title"])]
        for t in topics:
            t["subtopics"] = [s for s in t.get("subtopics", [])
                              if not garbage_title(s["title"])]
        if g and not topics:
            continue
        if g:
            c["title"] = ""
        c["topics"] = topics
        if c["title"] or c["topics"]:
            out.append(c)
    return out


def parse_entries(text):
    """Flatten TOC text into entries: {depth, no, title, page}."""
    entries = []
    pending = None  # entry awaiting its page number / title continuation
    for raw in text.splitlines():
        line = raw.strip()
        if not line or set(line) <= set(".…•-– "):
            continue
        mp = PAGE_RE.match(line)
        if mp:
            if pending is not None:
                pending["page"] = mp.group(1)
                pending["pageEnd"] = mp.group(2)
                entries.append(pending)
                pending = None
            continue
        if ROMAN_RE.match(line):
            continue
        msub = SUB_RE.match(line)
        mtop = TOPIC_RE.match(line)
        mnum = NUM_ONLY_RE.match(line)
        mch = CH_RE.match(line)
        if msub:
            if pending is not None:
                entries.append(pending)
            pending = {"depth": 3, "no": f"{msub.group(1)}.{msub.group(2)}.{msub.group(3)}",
                       "title": clean(msub.group(4)), "page": None, "pageEnd": None}
            continue
        if mtop and mtop.group(3).strip():
            if pending is not None:
                entries.append(pending)
            pending = {"depth": 2, "no": f"{mtop.group(1)}.{mtop.group(2)}",
                       "title": clean(mtop.group(3)), "page": None, "pageEnd": None}
            continue
        if mnum:
            if pending is not None:
                entries.append(pending)
            if mnum.group(3):
                no, depth = f"{mnum.group(1)}.{mnum.group(2)}.{mnum.group(3)}", 3
            else:
                no, depth = f"{mnum.group(1)}.{mnum.group(2)}", 2
            pending = {"depth": depth, "no": no, "title": "", "page": None, "pageEnd": None}
            continue
        if mch and not re.match(r"^\d+\.\d+", line):
            title = clean(mch.group(2))
            if title and not title.lower().startswith(SKIP_PREFIX):
                # same-line "9. Heat 1" form
                tail = re.search(r"^(.*?)\s+(\d{1,4})\s*$", title)
                if pending is not None:
                    entries.append(pending)
                if tail and len(tail.group(1)) >= 2:
                    pending = {"depth": 1, "no": mch.group(1), "title": tail.group(1),
                               "page": tail.group(2), "pageEnd": None}
                    entries.append(pending)
                    pending = None
                else:
                    pending = {"depth": 1, "no": mch.group(1), "title": title,
                               "page": None, "pageEnd": None}
                continue
        # continuation of the pending entry's title
        if pending is not None:
            if not pending["title"]:
                if line.lower().startswith(SKIP_PREFIX):
                    pending = None
                else:
                    pending["title"] = clean(line)
            else:
                pending["title"] = (pending["title"] + " " + line).strip()
    if pending is not None and pending["title"]:
        entries.append(pending)
    return entries


def group_entries(entries):
    chapters = {}
    order = []
    def chap(no):
        if no not in chapters:
            chapters[no] = {"no": no, "title": "", "page": None, "pageEnd": None, "topics": []}
            order.append(no)
        return chapters[no]
    topics = {}
    for e in entries:
        if not e["title"]:
            continue
        parts = e["no"].split(".")
        if e["depth"] == 1:
            c = chap(e["no"])
            if not c["title"]:
                c["title"], c["page"], c["pageEnd"] = e["title"], e.get("page"), e.get("pageEnd")
        elif e["depth"] == 2:
            c = chap(parts[0])
            t = {"no": e["no"], "title": e["title"], "page": e.get("page"), "subtopics": []}
            c["topics"].append(t)
            topics[e["no"]] = t
        elif e["depth"] == 3:
            c = chap(parts[0])
            parent = topics.get(f"{parts[0]}.{parts[1]}")
            if parent is None:
                parent = {"no": f"{parts[0]}.{parts[1]}", "title": "", "page": None, "subtopics": []}
                c["topics"].append(parent)
                topics[parent["no"]] = parent
            parent["subtopics"].append({"no": e["no"], "title": e["title"]})
    out = []
    for no in order:
        c = chapters[no]
        # drop placeholder topic shells with no title (unresolved subtopic parents)
        c["topics"] = [t for t in c["topics"] if t["title"]]
        if c["title"] or c["topics"]:
            out.append(c)
    def key(c):
        try:
            return int(c["no"])
        except ValueError:
            return 999
    return sorted(out, key=key)


def toc_texts(doc):
    texts = []
    for pi in range(min(25, doc.page_count)):
        t = doc[pi].get_text("text")
        dense = len(re.findall(r"^\s*\d+\.\d+", t, re.M))
        if ("ontent" in t or "අන්තර්ගත" in t or "பொருளடக்க" in t or "உள்ளடக்க" in t) and dense >= 2:
            texts.append(t)
        elif dense >= 6:
            texts.append(t)
    return texts


def flat_parse(text):
    """Flat contents layouts (many G9-11 books): `01 - TITLE .... 26` on one
    line, or numbered title wrapped over lines with the page on its own line.
    Each listed section becomes a chapter leaf (no topics are printed)."""
    chapters, pending = [], None
    skip = re.compile(r"^(foreword|preface|message|board of|panel of|acknowledg|"
                      r"content|contents|curriculum committee|team of|publisher|"
                      r"isbn|first print|second print|third print|all rights)", re.I)
    def flush(page=None):
        nonlocal pending
        if pending and pending["title"] and not skip.match(pending["title"]):
            chapters.append({"no": pending["no"], "title": pending["title"],
                             "page": page or pending.get("page"), "pageEnd": None, "topics": []})
        pending = None
    lines = [ln.strip() for ln in text.splitlines()]
    idx = 0
    while idx < len(lines):
        line = lines[idx]
        idx += 1
        if not line or set(line) <= set(".…•-–• "):
            continue
        # "01" / "- TITLE" / "26" three-line layout (workbook contents)
        nxt = lines[idx] if idx < len(lines) else ""
        if re.fullmatch(r"\d{1,2}", line) and re.match(r"^[-–—]\s*\S", nxt):
            flush()
            pending = {"no": line, "title": clean(nxt[1:].strip()), "page": None}
            idx += 1
            continue
        mp = PAGE_RE.match(line)
        if mp:
            flush(mp.group(1))
            continue
        m = re.match(r"^(\d{1,2})\s*[-–.)]\s*(.+)$", line)
        if m and not re.match(r"^\d+\.\d+", line):
            flush()
            rest = m.group(2).strip()
            tail = re.search(r"^(.*?)\s+(\d{1,4})\s*$", rest)
            if tail and len(tail.group(1)) >= 2 and not re.fullmatch(r"[\d\s.]+", tail.group(1)):
                pending = {"no": m.group(1), "title": clean(tail.group(1)), "page": tail.group(2)}
                flush()
            else:
                pending = {"no": m.group(1), "title": clean(rest), "page": None}
            continue
        if pending is not None and not skip.match(line):
            pending["title"] = (pending["title"] + " " + line).strip() if pending["title"] else clean(line)
    flush()
    # de-duplicate identical (no,title) pairs keeping first occurrence
    seen, out = set(), []
    for c in chapters:
        k = (c["no"], c["title"])
        if k not in seen:
            seen.add(k); out.append(c)
    return out


def flat_candidate_pages(doc):
    pages = []
    pat = re.compile(r"^\s*\d{1,2}\s*[-–.)]\s*\S")
    keys = ("ontent", "අන්තර්ගත", "உள்ளடக்க", "பொருளடக்க")
    for pi in range(min(25, doc.page_count)):
        t = doc[pi].get_text("text")
        if not any(k in t.lower() for k in keys):
            continue
        hits = sum(1 for ln in t.splitlines() if pat.match(ln.strip()))
        bare = sum(1 for ln in t.splitlines() if re.fullmatch(r"\d{1,2}", ln.strip()))
        if hits >= 3 or bare >= 4:
            pages.append(t)
    return pages


def extract_part(path, language):
    try:
        doc = pymupdf.open(path)
    except Exception:
        return {"file": os.path.basename(path), "pages": 0, "status": "incomplete-download",
                "chapters": []}
    if doc.page_count == 0:
        return {"file": os.path.basename(path), "pages": 0, "status": "incomplete-download",
                "chapters": []}
    texts = toc_texts(doc)
    chapters = quality_filter(group_entries(parse_entries("\n".join(texts)))) if texts else []
    status = "toc-numbered" if chapters else "no-toc-in-part"
    if chapters:
        good = [c for c in chapters if script_ok(c["title"], language) or
                all(script_ok(t["title"], language) for t in c["topics"][:2])]
        if len(good) < len(chapters) * 0.5:
            chapters, status = [], "source-unavailable-legacy-font"
    if not chapters:
        cand = quality_filter(flat_parse("\n".join(flat_candidate_pages(doc))))
        cand = [c for c in cand if c["title"]]
        # Writers-panel/body pages can mimic flat lists: if most entries carry
        # a printed page, drop the page-less residue; if most lack pages, the
        # page was not a contents page at all.
        if cand:
            with_page = [c for c in cand if c.get("page")]
            if len(with_page) >= len(cand) * 0.7:
                cand = with_page
            elif len(with_page) < len(cand) * 0.3:
                cand = []
        if len(cand) >= 2 and sum(1 for c in cand if script_ok(c["title"], language)) >= len(cand) * 0.5:
            chapters, status = cand, "toc-flat"
        elif cand:
            status = "source-unavailable-legacy-font"
    vols = doc.get_toc()
    if not chapters and vols:
        entries, n = [], 0
        for lvl, t, p in vols:
            if lvl == 1 and t.strip():
                n += 1
                entries.append({"depth": 1, "no": str(n), "title": t.strip(),
                                "page": str(p) if p else None, "pageEnd": None})
        oc = quality_filter(group_entries(entries))
        if oc and all(script_ok(c["title"], language) for c in oc):
            chapters, status = oc, "pdf-outline"
    return {"file": os.path.basename(path), "pages": doc.page_count, "status": status,
            "chapters": chapters,
            "counts": {"chapters": len(chapters),
                       "topics": sum(len(c["topics"]) for c in chapters),
                       "subtopics": sum(len(t["subtopics"]) for c in chapters for t in c["topics"])}}


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(CACHE, "books-mapped.json"), encoding="utf-8") as f:
        books = json.load(f)
    if isinstance(books, dict):
        books = books.get("books", [])
    only = sys.argv[1:]
    n_ok = n_none = 0
    for b in books:
        bid = str(b.get("bookId", ""))
        if only and bid not in only:
            continue
        lang = b.get("language", "English")
        pdfs = [p.get("url", "") if isinstance(p, dict) else str(p) for p in (b.get("pdfs") or [])]
        volumes = []
        for i in range(len(pdfs)):
            p = os.path.join(PDF_DIR, f"{bid}.pdf" if len(pdfs) == 1 else f"{bid}_{i}.pdf")
            if os.path.exists(p):
                try:
                    volumes.append(extract_part(p, lang))
                except Exception as ex:
                    volumes.append({"file": os.path.basename(p), "pages": 0,
                                    "status": "extraction-error", "chapters": [],
                                    "error": str(ex)[:200]})
            else:
                volumes.append({"file": os.path.basename(p), "pages": 0,
                                "status": "not-downloaded", "chapters": []})
        have = any(v["chapters"] for v in volumes)
        if have:
            n_ok += 1
        else:
            n_none += 1
        out = {"source": "edupub.gov.lk", "sourceUrl": pdfs[0] if pdfs else "",
               "bookId": bid, "subjectId": b.get("subjectId", ""), "grade": b.get("grade", ""),
               "language": lang, "edition": b.get("edition", ""), "title": b.get("name") or b.get("bookName", ""),
               "status": "extracted" if have else "unresolved", "volumes": volumes}
        with open(os.path.join(OUT, f"{bid}.json"), "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        tot = {k: sum(v.get("counts", {}).get(k, 0) for v in volumes)
               for k in ("chapters", "topics", "subtopics")}
        print(f"{bid} {lang} G{b.get('grade')} ch={tot['chapters']} tp={tot['topics']} "
              f"st={tot['subtopics']} vols={len(volumes)} "
              f"stat={[v['status'] for v in volumes][:3]}", flush=True)
    print(f"SUMMARY ok={n_ok} unresolved={n_none}")


if __name__ == "__main__":
    main()
