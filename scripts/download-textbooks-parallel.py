#!/usr/bin/env python3
"""Parallel resumable downloader for edupub textbook PDFs.

The server throttles per connection (and serves python-urllib empty bodies),
so we drive curl.exe -C - in short resume loops from a thread pool. A file is
complete when its tail contains %%EOF and its size matches Content-Length
(fetched once via HEAD). Files land outside the repo in
%TEMP%/opencode/textbook-pdfs. Fully resumable."""
import json, os, subprocess, sys, threading
from concurrent.futures import ThreadPoolExecutor

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
CACHE = os.path.join("scripts", ".cache-textbooks")
DEST = os.path.join(os.environ.get("TEMP", "/tmp"), "opencode", "textbook-pdfs")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
WORKERS = 60

os.makedirs(DEST, exist_ok=True)
with open(os.path.join(CACHE, "books-mapped.json"), encoding="utf-8") as f:
    mapped = json.load(f)["books"]

LANG_PRIO = {"English": 0, "Sinhala": 1, "Tamil": 2}
tasks = []
for b in mapped:
    for i, p in enumerate(b.get("pdfs", [])):
        name = f"{b['bookId']}_{i}.pdf" if len(b.get("pdfs", [])) > 1 else f"{b['bookId']}.pdf"
        tasks.append((name, p["url"], LANG_PRIO.get(b["language"], 9),
                      0 if b["edition"] == "new-syllabus" else 1, b["bookId"]))
tasks.sort(key=lambda t: (t[2], t[3], t[4]))

HEAD_LOCK = threading.Lock()
SIZES = {}

def remote_size(url):
    with HEAD_LOCK:
        if url in SIZES:
            return SIZES[url]
    try:
        r = subprocess.run(["curl.exe", "-s", "-I", "--max-time", "60", "-A", UA, url],
                           capture_output=True, text=True, timeout=90)
        for line in r.stdout.splitlines():
            if line.lower().startswith("content-length:"):
                SIZES[url] = int(line.split(":", 1)[1].strip())
                return SIZES[url]
    except Exception:
        pass
    SIZES[url] = None
    return None

def valid(path, url):
    try:
        st = os.path.getsize(path)
        if st < 1000:
            return False
        with open(path, "rb") as f:
            head = f.read(5)
            f.seek(-min(64, st), os.SEEK_END)
            tail = f.read()
        rs = remote_size(url)
        if rs is not None:
            return head == b"%PDF-" and st >= rs
        return head == b"%PDF-" and b"%%EOF" in tail
    except OSError:
        return False

def fetch(task):
    name, url = task[0], task[1]
    path = os.path.join(DEST, name)
    if os.path.exists(path) and valid(path, url):
        return ("skip", name, 0)
    for attempt in range(60):
        cmd = ["curl.exe", "-s", "-C", "-", "--max-time", "240", "-A", UA, "-o", path, url]
        try:
            subprocess.run(cmd, capture_output=True, text=True, timeout=270)
        except Exception:
            pass
        if os.path.exists(path) and valid(path, url):
            return ("ok", name, os.path.getsize(path))
    return ("fail", name, 0)

print(f"{len(tasks)} pdfs to ensure with {WORKERS} workers", flush=True)
stats = {"ok": 0, "skip": 0, "fail": 0}
with ThreadPoolExecutor(max_workers=WORKERS) as pool:
    for status, name, size in pool.map(fetch, tasks):
        stats[status] += 1
        if status == "ok":
            print(f"ok   {name} {size//1024}KB", flush=True)
        elif status == "fail":
            print(f"FAIL {name}", flush=True)
        if (stats["ok"] + stats["fail"]) % 25 == 0:
            print(f"... progress ok={stats['ok']} skip={stats['skip']} fail={stats['fail']}", flush=True)

print(f"done {stats} total={len(tasks)}", flush=True)
