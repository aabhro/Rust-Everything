/* Full-catalogue search is isolated from scrolling and DOM rendering. */
"use strict";

let records = null;
let loading = null;
let latestRequestId = 0;

function decodeRecord(row) {
  return {
    id: row[0],
    name: row[1],
    url: row[2],
    description: row[3],
    type: row[4],
    section: row[5],
    moduleId: row[6],
    moduleLabel: row[7],
    crate: row[8],
    crateUrl: row[9],
    featured: row[10] === 1,
    recommended: row[11] === 1,
    isNew: row[12] === 1,
    searchText: [row[1], row[3], row[5], row[7], row[4], row[8]].join(" ").toLowerCase()
  };
}

function loadIndex(searchFiles) {
  if (loading) return loading;
  if (!Array.isArray(searchFiles) || !searchFiles.length) {
    return Promise.reject(new Error("No catalogue search shards were provided."));
  }

  loading = Promise.all(searchFiles.map(function (file) {
    return fetch(file, { cache: "force-cache" }).then(function (response) {
      if (!response.ok) throw new Error(file + " returned HTTP " + response.status);
      return response.json();
    });
  })).then(function (shards) {
    records = [];
    shards.forEach(function (shard) {
      if (!Array.isArray(shard)) throw new Error("A catalogue search shard has an invalid format.");
      shard.forEach(function (row) { records.push(decodeRecord(row)); });
    });
    return records;
  }).catch(function (error) {
    loading = null;
    throw error;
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

function compareMatches(a, b) {
  return b.score - a.score || a.record.name.localeCompare(b.record.name);
}

function keepTopMatches(matches) {
  matches.sort(compareMatches);
  if (matches.length > 50) matches.length = 50;
}

async function runSearch(query, requestId) {
  if (requestId !== latestRequestId) return;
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
    if (matches.length >= 2000) keepTopMatches(matches);
    if (index > 0 && index % 4000 === 0) {
      await new Promise(resolve => setTimeout(resolve, 0));
      if (requestId !== latestRequestId) return;
    }
  }
  if (requestId !== latestRequestId) return;

  keepTopMatches(matches);
  self.postMessage({
    type: "results",
    requestId: requestId,
    results: matches.map(function (match) { return match.record; })
  });
}

self.addEventListener("message", async function (event) {
  const message = event.data || {};
  if (message.type === "init") {
    try {
      await loadIndex(message.searchFiles);
      self.postMessage({ type: "ready" });
    } catch (error) {
      self.postMessage({ type: "error", message: error.message || "Could not load catalogue search shards." });
    }
    return;
  }
  if (message.type === "query") {
    latestRequestId = message.requestId;
    try {
      if (!records) {
        if (Array.isArray(message.searchFiles) && message.searchFiles.length) await loadIndex(message.searchFiles);
        else throw new Error("The search index is not initialized.");
      }
      await runSearch(message.query, message.requestId);
    } catch (error) {
      self.postMessage({ type: "error", requestId: message.requestId, message: error.message || "Search failed." });
    }
  }
});
