/* ArrowStudy Paper Hub search engine — pure, testable (UMD like js/store.js).
   Records: data/papers-index.json (mirrored to window.SB_PapersIndex).
   No network, no scraping at runtime, no paid APIs. */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.SBPaperSearch = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ALIASES = { maths: 'mathematics', 'a/l': 'al', 'o/l': 'ol', 'math': 'mathematics' };
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

  function haystack(r) {
    return [
      r.level, r.subject, r.subjectSi, r.subjectTa, r.subjectSlug, String(r.year || ''),
      r.medium, r.stream, r.type, r.component, r.syllabusVariant, r.title, r.source, r.sourceLabel,
      r.markingUrl ? 'marking scheme marking schemes' : ''
    ].join(' ').toLowerCase();
  }
  function queryTokens(q) {
    return norm(q).split(/[^a-z0-9]+/).filter(Boolean).map(t => ALIASES[t] || t);
  }
  function matchesQuery(r, q) {
    if (!q || !String(q).trim()) return true;
    const hay = haystack(r);
    return queryTokens(q).every(tok => hay.includes(tok));
  }
  function applyFilters(list, f) {
    f = f || {};
    return list.filter(r =>
      (!f.level || r.level === f.level) &&
      (!f.stream || norm(r.stream).includes(norm(f.stream))) &&
      (!f.subject || r.subject === f.subject) &&
      (!f.year || String(r.year) === String(f.year)) &&
      (!f.medium || r.medium === f.medium) &&
      (!f.type || r.type === f.type) &&
      (!f.component || componentOf(r) === f.component) &&
      matchesQuery(r, f.q)
    );
  }
  function componentOf(r) {
    if (r.component === 'Paper I' || r.component === 'Paper II') return r.component;
    if (r.component === 'Complete paper') return 'Other';
    return 'Other';
  }
  function sortRecords(list, mode) {
    const out = list.slice();
    const bySubject = (a, b) => String(a.subject).localeCompare(String(b.subject)) || (b.year - a.year);
    if (mode === 'oldest') out.sort((a, b) => (a.year - b.year) || bySubject(a, b));
    else if (mode === 'subject') out.sort(bySubject);
    else if (mode === 'recent') out.sort((a, b) => String(b.lastChecked || '').localeCompare(String(a.lastChecked || '')) || (b.year - a.year));
    else out.sort((a, b) => (b.year - a.year) || bySubject(a, b)); // newest first (default)
    return out;
  }
  function searchPapers(records, filters) {
    return sortRecords(applyFilters(records || [], filters || {}), (filters || {}).sort || 'newest');
  }
  /* Faceted option values: distinct values among records matching every OTHER
     active filter, so dropdowns never offer impossible combinations. */
  function facetOptions(records, filters, facet) {
    const f = Object.assign({}, filters || {});
    delete f[facet];
    const base = applyFilters(records || [], f);
    const vals = new Map();
    base.forEach(r => {
      const v = facet === 'component' ? componentOf(r) : r[facet];
      if (v !== undefined && v !== null && v !== '') vals.set(String(v), (vals.get(String(v)) || 0) + 1);
    });
    return [...vals.entries()].map(([value, count]) => ({ value, count })).sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true }));
  }
  function activeChips(filters) {
    const labels = { level: 'Level', stream: 'Stream', subject: 'Subject', year: 'Year', medium: 'Medium', type: 'Type', component: 'Component' };
    return Object.keys(labels).filter(k => filters && filters[k]).map(k => ({ key: k, label: labels[k], value: String(filters[k]) }));
  }

  return { norm, haystack, queryTokens, matchesQuery, applyFilters, componentOf, sortRecords, searchPapers, facetOptions, activeChips };
});
