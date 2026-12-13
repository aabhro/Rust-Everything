#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const match = app.match(/function makeShortDescription\(value\) \{[\s\S]*?\n  \}/);
assert.ok(match, "makeShortDescription helper must exist");
const summarize = vm.runInNewContext("(" + match[0] + ")");
assert.equal(summarize("A file manager for Windows that never freezes, GPU-rendered with GPUI"), "File manager for Windows / Never freezes / GPU-rendered");
assert.equal(summarize("Cross-platform Tauri download manager with a multi-connection Rust transfer core, userspace WireGuard/proxy per-download routing, and file-host exploration"), "Tauri download manager / Multi-connection Rust transfer core / Userspace WireGuard/proxy per-download routing");
assert.equal(summarize("An interactive assembly shell."), "Interactive assembly shell");
assert.equal(summarize(""), "");
assert.ok(!summarize("A GPU-rendered tool — fast and lightweight").includes("—"));

const files = [
  "01-applications-desktop-and-productivity.md",
  "02-applications-infrastructure-and-systems.md",
  "03-development-tools.md",
  "04-libraries-data-and-ai.md",
  "05-libraries-systems-and-networking.md",
  "06-libraries-gui-media-and-text.md",
  "07-registries-resources-and-windows-additions.md"
];
const seenUrls = new Set();
const seenSummaries = new Map();
let total = 0;
let described = 0;
for (const file of files) {
  const source = fs.readFileSync(path.join(__dirname, "..", "catalog", file), "utf8");
  for (const line of source.split(/\r?\n/)) {
    const item = line.match(/^\*\s+\[[^\]]+\]\((https?:\/\/[^)]+)\)(.*)$/);
    if (!item) continue;
    const url = item[1].replace(/\/+$/, "").toLowerCase();
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    total += 1;
    const tail = item[2]
      .replace(/\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)/g, "")
      .replace(/\[\[[^\]]+\]\(https?:\/\/[^)]+\)\]/g, "")
      .trim();
    const description = tail.match(/^[-–]\s+(.+)$/);
    if (!description) continue;
    const summary = summarize(description[1]);
    if (!summary) continue;
    described += 1;
    const key = summary.toLowerCase();
    const sourceKey = description[1]
      .replace(/!\\[[^\\]]*\\]\\([^)]+\\)/g, "")
      .replace(/\\[\\s*\\]/g, "")
      .replace(/[.!?]+/g, "")
      .replace(/\\s+/g, " ")
      .trim()
      .toLowerCase();
    if (seenSummaries.has(key)) {
      assert.equal(
        seenSummaries.get(key).sourceKey,
        sourceKey,
        "Different source descriptions produced the same summary: " + summary
      );
    } else {
      seenSummaries.set(key, { item: item[0], sourceKey });
    }
  }
}
assert.ok(total > 1000, "Expected to cover the full catalogue, found " + total);
console.log("Project summary tests passed for " + total + " links; " + described + " have unique source-derived summaries.");
