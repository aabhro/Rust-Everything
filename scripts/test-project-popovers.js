#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const match = source.match(/function getProjectPlatforms\(description\) \{[\s\S]*?\n  \}/);
assert.ok(match, "getProjectPlatforms helper must exist");
const detect = vm.runInNewContext("(" + match[0] + ")");
assert.deepEqual(Array.from(detect("Desktop app for Windows and Linux")).map(p => p.id), ["windows", "linux"]);
assert.deepEqual(Array.from(detect("Native app for macOS, Android and iOS")).map(p => p.id), ["macos", "android", "ios"]);
assert.equal(detect("Cross-platform utility")[0].id, "cross-platform");
assert.equal(detect("A server-side library with no desktop UI").length, 0);
assert.equal(detect("Not available for Windows").length, 0);\nassert.equal(detect("Not supported on Linux").length, 0);
assert.equal(detect("No platform details here").length, 0);
console.log("Project hover metadata tests passed.");
