#!/usr/bin/env python3
"""Extract chapter/topic/subtopic structures from the downloaded NIE A/L
resource books (nie-al-books.json). Handles the three observed TOC layouts:
  1. Chemistry style: chapters "4.0  Title .... 01-42", topics "1.1 Title" +
     page on next line, subtopics "1.1.1 ..." (no page).
  2. Physics style: "Unit 1  Measurement" header, topic titles each closed by
     a bare page-number line.
  3. Biology style: "Unit01-Title" headers, wrapped topic titles closed by a
     page-number line.
Output: scripts/.cache-textbooks/extracted/nie-<subjectId>-g<grade>-<lang>.json
One file per (subject, grade, language); multi-part books become volumes.
Never fabricates: only what the PDF's own contents pages state is recorded.
"""
import glob
import json
import os
import re
import sys

import pymupdf

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

CACHE = os.path.join("scripts", ".cache-textbooks")
OUT = os.path.join(CACHE, "extracted")
DEST = os.path.join(os.environ.get("TEMP", "/tmp"), "opencode", "textbook-pdfs", "nie")

CH_UNIT_RE = re.compile(r"^\s*Unit\s*0*(\d+)\s*[-–—.: ]*\s*(\S.*)$", re.I)
CH_NUM_RE = re.compile(r"^\s*(\d+)\.0\s+(\S.*)$")
TOPIC_NUM_RE = re.compile(r"^\s*(\d+\.\d+)\s+(\S.*)$")
SUB_NUM_RE = re.compile(r"^\s*(\d+\.\d+\.\d+)\s*(\S.*)$")
PAGE_RE = re.compile(r"^\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*$")
NOISE_RE = re.compile(
    r"^(content|contents|පටුන|உள்ளடக்கம்|pages|page|references|message\b|"
    r"resource book|g\.c\.e|\d+\s*\|?\s*$)", re.I)


def looks_like_toc(text):
    """Main TOC pages: dense x.y numbering + page numbers; excludes the
    per-unit 'G.C.E. (A/L) ...: Unit N' content pages."""
    first = (text.strip().splitlines() or [""])[0]
    if re.search(r"G\.?\s*C\.?\s*E|CHEMISTRY:|PHYSICS:|BIOLOGY:|රසායන|භෞතික|ජීව\s*රස|வேதியியல்", first):
        return False
    numbered = len(re.findall(r"^\s*\d+\.\d+(\.\d+)?\s+\S", text, re.M))
    units = len(re.findall(r"^\s*Unit\s*\d+", text, re.M))
    if ("ontent" in text or "පටුන" in text or "අන්තර්ගතය" in text or "உள்ளடக்க" in text or "பொருளடக்க" in text) and (numbered >= 3 or units >= 2):
        return True
    if units >= 3 and numbered >= 3:
        return True
    return numbered >= 5


def toc_pages(doc):
    pages = []
    for pi in range(min(14, doc.page_count)):
        t = doc[pi].get_text("text")
        if looks_like_toc(t):
            pages.append(t)
    return pages


def clean_title(title):
    """Strip trailing dot-leaders and page ranges from a TOC line."""
    t = re.sub(r"[\s.…·•\-–]*\d{1,3}\s*[-–]\s*\d{1,3}\s*$", "", title)
    t = re.sub(r"[\s.…·•]+[-–]+\s*$", "", t)
    t = re.sub(r"[\s.…·•]{2,}.*$", "", t) if re.search(r"[.…·•]{2,}", t) else t
    return t.strip(" .…·•-–")


class TocState:
    def __init__(self):
        self.tno, self.ttitle, self.tpage, self.tsubs = "", [], None, []
        self.last_sub = None  # index into tsubs of the subtopic still open
        self.page_seen = False

    def open_topic(self, no, title):
        self.tno, self.ttitle, self.tpage, self.tsubs = no, [title] if title else [], None, []
        self.last_sub, self.page_seen = None, False


def flush_topic(ch, st):
    if st.ttitle:
        ch["topics"].append({"no": st.tno, "title": " ".join(st.ttitle).strip(),
                             "page": st.tpage, "subtopics": st.tsubs})


def flush_chapter(chapters, ch, st):
    flush_topic(ch, st)
    if ch and (ch["title"] or ch["topics"]):
        chapters.append(ch)


def parse_toc(text):
    chapters, ch, st = [], None, TocState()
    style = None  # "num" (chemistry) or "unit" (physics/biology)
    for raw in text.splitlines():
        line = raw.strip()
        if not line or set(line) <= set(".…•-– "):
            continue
        m = CH_NUM_RE.match(line)
        mu = CH_UNIT_RE.match(line)
        if m and (style is None or style == "num"):
            style = "num"
            flush_chapter(chapters, ch, st)
            ch = {"no": m.group(1) + ".0", "title": clean_title(m.group(2)), "page": None,
                  "pageEnd": None, "topics": []}
            mr = re.search(r"(\d{1,3})\s*[-–]\s*(\d{1,3})\s*$", m.group(2))
            if mr:
                ch["page"], ch["pageEnd"] = mr.group(1), mr.group(2)
            st.open_topic("", "")
            continue
        if mu and (style is None or style == "unit"):
            style = "unit"
            flush_chapter(chapters, ch, st)
            ch = {"no": "Unit " + mu.group(1), "title": mu.group(2).strip(), "page": None,
                  "pageEnd": None, "topics": []}
            st.open_topic("", "")
            continue
        if ch is None:
            continue
        mp = PAGE_RE.match(line)
        if mp:
            if st.ttitle:
                st.tpage = mp.group(1)
                if style == "unit":
                    flush_topic(ch, st)
                    st.open_topic("", "")
            elif ch["page"] is None:
                ch["page"] = mp.group(1)
            continue
        ms = SUB_NUM_RE.match(line)
        mt = TOPIC_NUM_RE.match(line)
        if ms and style == "num":
            st.tsubs.append({"no": ms.group(1), "title": ms.group(2).strip()})
            st.last_sub = len(st.tsubs) - 1
            continue
        if mt and style == "num":
            flush_topic(ch, st)
            st.open_topic(mt.group(1), mt.group(2))
            continue
        if NOISE_RE.match(line):
            continue
        # continuation line: route it to the title still being built
        if style == "num":
            if st.tno and not st.tpage and st.ttitle:
                st.ttitle.append(line)
            elif st.last_sub is not None:
                st.tsubs[st.last_sub]["title"] += " " + line
        else:  # unit style: after the page closes a topic, a new one begins
            if st.tpage is not None or not st.ttitle:
                flush_topic(ch, st)
                st.open_topic("", line)
            else:
                st.ttitle.append(line)
    flush_chapter(chapters, ch, st)
    return chapters


def flat_parse(text):
    """ICT-style TOC: alternating title line / bare page-number line.
    Returns chapters (each listed section is a chapter; no topics in TOC)."""
    chapters, pending = [], None
    skip_words = ("message", "curriculum committee", "committee", "preface",
                  "introduction", "references", "glossary", "content", "contents",
                  "panel", "subject committee", "team of")
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if re.fullmatch(r"\d{1,3}\.", line):
            pending = None  # new numbered TOC entry begins; drop orphan title
            continue
        mp = PAGE_RE.match(line)
        if mp:
            if pending and not any(w in pending.lower() for w in skip_words):
                chapters.append({"no": "", "title": pending, "page": mp.group(1),
                                 "pageEnd": mp.group(2), "topics": []})
            pending = None
            continue
        if NOISE_RE.match(line) or re.fullmatch(r"[ivx]{1,6}", line, re.I):
            continue
        if pending:
            pending = pending + " " + line
        else:
            pending = line
    return chapters


def outline_parse(doc):
    chapters = []
    for lvl, title, pg in doc.get_toc():
        t = title.strip()
        if lvl != 1 or not t or t.lower().startswith(("first pages", "blank")):
            continue
        chapters.append({"no": "", "title": t, "page": str(pg), "pageEnd": None, "topics": []})
    return chapters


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


def extract_pdf(path, language="English"):
    doc = pymupdf.open(path)
    text = "\n".join(toc_pages(doc))
    chapters = parse_toc(text)
    status = "toc-numbered" if chapters else None
    if not chapters:
        # flat TOC style (title + page line). Some Sinhala/Tamil TOC headers
        # extract with broken glyph spacing, so also accept any front-matter
        # page dense in bare page-number lines.
        for pi in range(min(14, doc.page_count)):
            t = doc[pi].get_text("text")
            dense = sum(1 for ln in t.splitlines() if PAGE_RE.match(ln.strip()))
            if dense >= 4 and ("ontent" in t or "පටුන" in t or "අන්තර්ගත" in t
                               or "உள்ளடக்க" in t or "பொருளடக்க" in t or dense >= 6):
                cand = flat_parse(t)
                if len(cand) >= 3:
                    chapters = cand
                    status = "toc-flat"
                    break
    if not chapters:
        chapters = outline_parse(doc)
        if chapters:
            status = "pdf-outline"
    # reject legacy-font garble: titles must use the book's own script
    if chapters and status != "pdf-outline":
        good = [c for c in chapters if script_ok(c["title"], language)]
        if len(good) < len(chapters) * 0.5:
            chapters = []
            status = "source-unavailable-legacy-font"
            oc = outline_parse(doc)
            if oc:
                chapters, status = oc, "pdf-outline"
    if not chapters and status is None:
        status = "unresolved-no-toc"
    return {"file": os.path.basename(path), "pages": doc.page_count, "chapters": chapters,
            "status": status,
            "counts": {"chapters": len(chapters),
                       "topics": sum(len(c["topics"]) for c in chapters),
                       "subtopics": sum(len(t["subtopics"]) for c in chapters for t in c["topics"])}}


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(CACHE, "nie-al-books.json"), encoding="utf-8") as f:
        books = [b for b in json.load(f)["books"] if b["direct"]]
    groups = {}
    for b in books:
        slug = "".join(c if c.isalnum() or c in " -" else "_"
                       for c in f"{b['subjectId']}_g{b['grade']}_{b['language'][:2]}_{b['title'][:40]}").replace(" ", "_")
        groups.setdefault(slug[:60], []).append(b)
    seen = set()
    nbooks = 0
    for b in books:
        key = f"{b['subjectId']}|{b['grade']}|{b['language']}"
        if key in seen:
            continue
        seen.add(key)
        slug = "".join(c if c.isalnum() or c in " -" else "_"
                       for c in f"{b['subjectId']}_{b['language'][:2]}_")
        pat = os.path.join(DEST, slug.replace(" ", "_") + "*.pdf")
        # glob on subject+lang prefix, but keep only files of this grade prefix
        prefix = "".join(c if c.isalnum() or c in " -" else "_"
                         for c in f"{b['subjectId']}_g{b['grade']}_{b['language'][:2]}_").replace(" ", "_")
        files = sorted(glob.glob(os.path.join(DEST, prefix + "*.pdf")))
        if not files:
            print(f"MISSING pdf for {key} ({prefix})")
            continue
        volumes = [extract_pdf(p, b["language"]) for p in files]
        out = {"source": "nie.lk", "sourceUrl": b["url"], "subjectId": b["subjectId"],
               "grade": b["grade"], "language": b["language"], "kind": b.get("kind", "resource-book"),
               "title": b["title"], "volumes": volumes}
        fn = os.path.join(OUT, f"nie-{b['subjectId']}-g{b['grade']}-{b['language']}.json")
        with open(fn, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        tot = {k: sum(v["counts"][k] for v in volumes) for k in ("chapters", "topics", "subtopics")}
        nbooks += 1
        print(f"{b['subjectId']} g{b['grade']} {b['language']}: {len(files)} vol, "
              f"ch={tot['chapters']} tp={tot['topics']} st={tot['subtopics']}")
    print(f"extracted {nbooks} nie groups")


if __name__ == "__main__":
    main()
