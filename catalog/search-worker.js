/* Full-catalogue search is isolated from scrolling and DOM rendering. */
"use strict";

let records = null;
let loading = null;
let latestRequestId = 0;

function loadIndex() {
  if (loading) return loading;
  loading = fetch("search-index.json", { cache: "force-cache" })
    .then(function (response) {
      if (!response.ok) throw new Error("Search index returned HTTP " + response.status);
      return response.json();
    })
    .then(function (data) {
      if (!Array.isArray(data)) throw new Error("Search index has an invalid format.");
      records = data;
      return records;
    });
  return loading;
}

function scoreRecord(record, terms) {
  const name = String(record.name || "").toLowerCase();
  const text = String(record.searchText || "");
  let score = 0;
  for (const term of terms) {
    if (!text.includes(term)) return -1;
    if (name === term) score += 120;
    else if (name.startsWith(term)) score += 80;
    else if (name.includes(term)) score += 55;
    else if (String(record.section || "").toLowerCase().includes(term)) score += 24;
    else if (String(record.moduleLabel || "").toLowerCase().includes(term)) score += 18;
    else score += 8;
  }
  return score;
}

async function runSearch(query, requestId) {
  latestRequestId = requestId;
  const terms = String(query || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!terms.length) {
    self.postMessage({ type: "results", requestId: requestId, results: [] });
    return;
  }
  const matches = [];
  const source = records || [];
  for (let index = 0; index < source.length; index++) {
    const score = scoreRecord(source[index], terms);
    if (score >= 0) matches.push({ score: score, record: source[index] });
    if (index > 0 && index % 4000 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (requestId !== latestRequestId) return;
    }
  }
  if (requestId !== latestRequestId) return;
  matches.sort(function (a, b) {
    return b.score - a.score || a.record.name.localeCompare(b.record.name);
  });
  self.postMessage({
    type: "results",
    requestId: requestId,
    results: matches.slice(0, 50).map(function (match) { return match.record; })
  });
}

self.addEventListener("message", async function (event) {
  const message = event.data || {};
  if (message.type === "init") {
    try {
      await loadIndex();
      self.postMessage({ type: "ready" });
    } catch (error) {
      self.postMessage({ type: "error", message: error.message || "Could not load search index." });
    }
    return;
  }
  if (message.type === "query") {
    latestRequestId = message.requestId;
    try {
      if (!records) await loadIndex();
      await runSearch(message.query, message.requestId);
    } catch (error) {
      self.postMessage({ type: "error", requestId: message.requestId, message: error.message || "Search failed." });
    }
  }
});
