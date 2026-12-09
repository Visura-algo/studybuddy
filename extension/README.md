# StudyBuddy browser extension (Chrome / Edge / Brave / Firefox — MV3)

Quick Capture popup: save the current page title as a **task** or **note** in one click.
Captures are stored in the extension's local storage (`sb_captures_v1`) on your device.

## Install (developer mode, free, ~1 minute)

1. Open your browser's extensions page (`chrome://extensions`, `edge://extensions`, or `about:addons` → Firefox ≥109 supports MV3).
2. Turn on **Developer mode**.
3. **Load unpacked** → choose this `extension/` folder.
4. Pin "StudyBuddy — Quick Capture" and click it on any page.

## Moving captures into StudyBuddy

Open the extension popup → your captures count is shown. The web app's
**Settings → Import backup** accepts StudyBuddy JSON exports; full extension→app
one-click sync arrives with the Supabase sync release (see `../BLOCKERS.md`).
Until then the extension is a faithful offline capture tool — nothing is uploaded anywhere.
