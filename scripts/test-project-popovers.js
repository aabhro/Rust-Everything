#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const platformMatch = source.match(/function getProjectPlatforms\(description\) \{[\s\S]*?\n  \}/);
assert.ok(platformMatch, "getProjectPlatforms helper must exist");
const detect = vm.runInNewContext("(" + platformMatch[0] + ")");
assert.deepEqual(Array.from(detect("Desktop app for Windows and Linux")).map(p => p.id), ["windows", "linux"]);
assert.deepEqual(Array.from(detect("Windows only")).map(p => p.id), ["windows"]);
assert.deepEqual(Array.from(detect("Linux desktop utility")).map(p => p.id), ["linux"]);
assert.equal(detect("Not available for Windows").length, 0);
assert.equal(detect("Not supported on Linux").length, 0);
assert.equal(detect("A server-side library with no desktop UI").length, 0);

const iconsMatch = source.match(/function appendPlatformIcons\(item, entry\) \{[\s\S]*?\n  \}/);
assert.ok(iconsMatch, "inline platform icon renderer must exist");
assert.match(iconsMatch[0], /image\.src = platform\.icon/);\nassert.match(css, /color: #fff/);
assert.match(iconsMatch[0], /addEventListener\("error"/);
assert.ok(source.includes("data:image/svg+xml") && source.includes("%23ffffff"), "Windows SVG must use a white fill");
assert.ok(source.includes("https://cdn.simpleicons.org/linux/fff"), "Linux Simple Icon must request white");
assert.match(source, /link\.setAttribute\("title", tooltip\)/);
assert.doesNotMatch(source, /appendProjectPopover|entry-popover/);

const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
assert.match(css, /\.entry-platform-icons/);\nassert.match(css, /color: #fff/);
assert.doesNotMatch(css, /\.entry-popover/);
console.log("Inline platform icon and tooltip tests passed.");
