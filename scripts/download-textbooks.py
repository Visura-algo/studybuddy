#!/usr/bin/env python3
"""Download every enumerated edupub textbook PDF (via curl.exe; the site
throttles python-urllib to empty responses) into a local cache outside the
OneDrive repo: %TEMP%/opencode/textbook-pdfs. Resumable; verifies non-empty,
PDF-magic output."""
import json, os, subprocess, sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
CACHE = os.path.join("scripts", ".cache-textbooks")
DEST = os.path.join(os.environ.get("TEMP", "/tmp"), "opencode", "textbook-pdfs")

os.makedirs(DEST, exist_ok=True)
with open(os.path.join(CACHE, "books-mapped.json"), encoding="utf-8") as f:
    mapped = json.load(f)["books"]

tasks = []
for b in mapped:
    for i, p in enumerate(b.get("pdfs", [])):
        name = f"{b['bookId']}_{i}.pdf" if len(b.get("pdfs", [])) > 1 else f"{b['bookId']}.pdf"
        tasks.append((name, p["url"]))

def is_valid(path):
    try:
        with open(path, "rb") as f:
            head = f.read(5)
        return head == b"%PDF-"
    except OSError:
        return False

print(f"{len(tasks)} pdfs to ensure", flush=True)
ok = skip = fail = 0
for name, url in tasks:
    path = os.path.join(DEST, name)
    if os.path.exists(path) and is_valid(path):
        skip += 1
        continue
    if os.path.exists(path):
        os.remove(path)  # zero-byte / corrupt leftover
    for attempt in range(3):
        r = subprocess.run(
            ["curl.exe", "-s", "-L", "--max-time", "300", "--retry", "2",
             "-A", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
             "-o", path, url],
            capture_output=True, text=True)
        if r.returncode == 0 and is_valid(path):
            ok += 1
            print(f"ok   {name} {os.path.getsize(path)//1024}KB", flush=True)
            break
        if attempt == 2:
            fail += 1
            print(f"FAIL {name} rc={r.returncode} {url[:90]}", flush=True)

print(f"done ok={ok} skip={skip} fail={fail} total={len(tasks)}", flush=True)
