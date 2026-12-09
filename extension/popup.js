/* StudyBuddy extension popup: quick-capture tasks/notes into chrome.storage.
   The web app's Import (Settings) accepts this shape; a future sync release
   pushes these straight to Supabase. Captures never leave the device on their own. */
const KEY = 'sb_captures_v1';
const $ = id => document.getElementById(id);
const today = new Date().toISOString().slice(0, 10);
$('due').value = today;

async function refreshCount() {
  const data = await chrome.storage.local.get(KEY);
  const n = (data[KEY] || []).length;
  $('count').textContent = n ? `${n} capture(s) waiting — open StudyBuddy → Settings → Import (export from here: see README)` : 'No captures yet.';
}
async function prefillFromTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && !$('title').value) $('title').value = (tab.title || '').slice(0, 90);
  } catch { /* activeTab permission may be denied — title stays_manual */ }
}
$('save').addEventListener('click', async () => {
  const title = $('title').value.trim();
  if (!title) { $('msg').textContent = 'Please enter a title first.'; return; }
  const kind = $('kind').value === 'note' ? 'note' : 'task';
  const data = await chrome.storage.local.get(KEY);
  const items = data[KEY] || [];
  items.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    kind,
    title,
    due: kind === 'task' ? ($('due').value || today) : null,
    createdAt: new Date().toISOString()
  });
  await chrome.storage.local.set({ [KEY]: items });
  $('title').value = '';
  $('msg').textContent = '✅ Saved!';
  refreshCount();
});
prefillFromTab();
refreshCount();
