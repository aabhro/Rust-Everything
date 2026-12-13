const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const app = fs.readFileSync("app.js", "utf8");
const start = app.indexOf("  function orderedSectionOffsets(section, start, count) {");
const end = app.indexOf("\n  async function loadSectionPage", start);
assert.notEqual(start, -1, "production section-order helper must exist");
assert.notEqual(end, -1, "production section-order helper must end before the section loader");

const helper = app.slice(start, end);
const context = {};
vm.runInNewContext(helper + "\nglobalThis.orderedSectionOffsets = orderedSectionOffsets;", context);
const order = context.orderedSectionOffsets;

assert.deepEqual(Array.from(order({ entryStart: 0, entryCount: 10, starredIndices: [2, 6, 9] }, 0, 4)), [2, 6, 9, 0]);
assert.deepEqual(Array.from(order({ entryStart: 0, entryCount: 10, starredIndices: [2, 6, 9] }, 4, 4)), [1, 3, 4, 5]);
assert.deepEqual(Array.from(order({ entryStart: 0, entryCount: 10, starredIndices: [2, 6, 9] }, 8, 4)), [7, 8]);
assert.deepEqual(Array.from(order({ entryStart: 100, entryCount: 6, starredIndices: [101, 104] }, 0, 6)), [101, 104, 100, 102, 103, 105]);
assert.deepEqual(Array.from(order({ entryStart: 12, entryCount: 5, starredIndices: [] }, 0, 5)), [12, 13, 14, 15, 16]);
assert.deepEqual(Array.from(order({ entryStart: 4, entryCount: 3, starredIndices: [4, 5, 6] }, 0, 3)), [4, 5, 6]);
assert.deepEqual(Array.from(order({ entryStart: 0, entryCount: 120, starredIndices: [3, 55, 119] }, 49, 50)),
  [47, 48, 49, 50, 51, 52, 53, 54, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97]);

process.stdout.write("Section ordering tests passed.\n");
