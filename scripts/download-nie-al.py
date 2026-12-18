#!/usr/bin/env python3
"""Download the direct-PDF NIE A/L resource books (nie-al-books.json) into
%TEMP%/opencode/textbook-pdfs/nie/. Parallel; PDF-magic validated; resumable."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
CACHE = os.path.join("scripts", ".cache-textbooks")
DEST = os.path.join(os.environ.get("TEMP", "/tmp"), "opencode", "textbook-pdfs", "nie")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"

os.makedirs(DEST, exist_ok=True)
with open(os.path.join(CACHE, "nie-al-books.json"), encoding="utf-8") as f:
    books = [b for b in json.load(f)["books"] if b["direct"]]

def valid(path):
    try:
        with open(path, "rb") as f:
            head = f.read(5)
            f.seek(-min(64, os.path.getsize(path)), os.SEEK_END)
            tail = f.read()
        return head == b"%PDF-" and (b"%%EOF" in tail or b"startxref" in tail)
    except OSError:
        return False

def fetch(b):
    slug = "".join(c if c.isalnum() or c in " -" else "_" for c in
                   f"{b['subjectId']}_g{b['grade']}_{b['language'][:2]}_{b['title'][:40]}").replace(" ", "_")
    path = os.path.join(DEST, slug + ".pdf")
    if os.path.exists(path) and valid(path):
        return ("skip", slug, 0)
    for attempt in range(3):
        r = subprocess.run(["curl.exe", "-s", "-L", "--max-time", "600", "--retry", "2",
                            "-C", "-", "-A", UA, "-o", path, b["url"]],
                           capture_output=True, text=True, timeout=630)
        if r.returncode == 0 and os.path.exists(path) and valid(path):
            return ("ok", slug, os.path.getsize(path))
    return ("fail", slug, 0)

print(f"{len(books)} direct NIE pdfs", flush=True)
stats = {"ok": 0, "skip": 0, "fail": 0}
fails = []
with ThreadPoolExecutor(max_workers=10) as ex:
    for status, slug, size in ex.map(fetch, books):
        stats[status] += 1
        if status == "fail":
            fails.append(slug)
            print(f"FAIL {slug}", flush=True)
print(f"done {stats}", flush=True)
for s in fails:
    print("FAILED:", s)
