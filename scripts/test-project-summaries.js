#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const buildSource = fs.readFileSync(path.join(__dirname, "build-catalogue-manifest.js"), "utf8");
const cleanMatch = buildSource.match(/function cleanDescription\(value\) \{[\s\S]*?\n\}/);
const summaryMatch = buildSource.match(/function makeShortDescription\(value\) \{[\s\S]*?\n\}/);
assert.ok(cleanMatch, "cleanDescription helper must exist");
assert.ok(summaryMatch, "makeShortDescription helper must exist");

const context = {};
vm.runInNewContext(cleanMatch[0] + "\n" + summaryMatch[0] + "\nthis.makeShortDescription = makeShortDescription;", context);
const summarize = context.makeShortDescription;

assert.equal(
  summarize("A file manager for Windows that never freezes, GPU-rendered with GPUI"),
  "File manager for Windows / Never freezes / GPUI"
);
assert.equal(
  summarize("Cross-platform Tauri download manager with a multi-connection Rust transfer core, userspace WireGuard/proxy per-download routing, and file-host exploration"),
  "Tauri download manager / Multi-connection Rust transfer core / Userspace WireGuard/proxy per-download routing"
);
assert.equal(summarize("An interactive assembly shell."), "Interactive assembly shell");
assert.equal(summarize(""), "");
assert.ok(!summarize("A GPU-rendered tool — fast and lightweight").includes("—"), "summaries must not contain em dashes");

const dataDir = path.join(__dirname, "..", "catalog", "data");
assert.ok(fs.existsSync(dataDir), "catalogue data must be built before summary tests run");
const files = fs.readdirSync(dataDir).filter(file => file.endsWith(".json"));
assert.ok(files.length > 0, "generated catalogue chunks must exist");

const seen = new Map();
let total = 0;
let missing = 0;
for (const file of files) {
  const entries = JSON.parse(fs.readFileSync(path.join(dataDir, file), "utf8"));
  for (const entry of entries) {
    total += 1;
    if (!entry.description) {
      missing += 1;
      assert.equal(entry.summary, "", entry.name + " has no source description and must not receive an invented summary");
      continue;
    }
    assert.ok(entry.summary, entry.name + " should have a source-derived summary");
    const key = entry.summary.toLowerCase();
    assert.ok(!seen.has(key), "summary is duplicated by " + entry.name + " and " + seen.get(key));
    seen.set(key, entry.name);
  }
}
assert.equal(total, 1350, "all unique catalogue records should be covered");
console.log("Project summary tests passed for " + total + " records (" + missing + " without source descriptions).");
