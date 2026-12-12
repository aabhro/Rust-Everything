#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.resolve(__dirname, "..");
const MODULES = [
  { id: "desktop", label: "Desktop, media & productivity", type: "Applications", file: "catalog/01-applications-desktop-and-productivity.md" },
  { id: "systems", label: "Systems, security & infrastructure", type: "Applications", file: "catalog/02-applications-infrastructure-and-systems.md" },
  { id: "development", label: "Development tools", type: "Development tools", file: "catalog/03-development-tools.md" },
  { id: "ai-libraries", label: "AI, data & computation", type: "Libraries", file: "catalog/04-libraries-data-and-ai.md" },
  { id: "systems-libraries", label: "Systems & networking", type: "Libraries", file: "catalog/05-libraries-systems-and-networking.md" },
  { id: "gui-libraries", label: "GUI, media & text", type: "Libraries", file: "catalog/06-libraries-gui-media-and-text.md" },
  { id: "resources", label: "Registries & resources", type: "Registries & resources", file: "catalog/07-registries-resources-and-windows-additions.md" }
];
function normalizeUrl(url) { return String(url || "").replace(/\/+$/, "").toLowerCase(); }
function cleanDescription(value) {
  return String(value || "")
    .replace(/\s*\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
function buildManifest() {
  const recommendations = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog/recommendations.json"), "utf8"));
  const featured = new Set((recommendations.featured || []).map(normalizeUrl));
  const globalSeen = new Set();
  const modules = MODULES.map(function (module) {
    const markdown = fs.readFileSync(path.join(ROOT, module.file), "utf8");
    const roots = [], stack = [], localSeen = new Set(), omitUrls = [];
    const recommended = recommendations.recommended && recommendations.recommended[module.id] ? recommendations.recommended[module.id] : {};
    let headingIndex = 0, count = 0;
    markdown.split(/\r?\n/).forEach(function (line) {
      const heading = line.match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        const level = heading[1].length;
        while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
        const section = { id: module.id + "-section-" + (++headingIndex), title: cleanDescription(heading[2]), level, depth: level - 2, directCount: 0, directStarredCount: 0, children: [] };
        if (stack.length) stack[stack.length - 1].children.push(section); else roots.push(section);
        stack.push(section); return;
      }
      const entry = line.match(/^\*\s+\[([^\]]+)\]\((https?:\/\/[^)]+)\)(.*)$/);
      if (!entry) return;
      const name = cleanDescription(entry[1]), url = normalizeUrl(entry[2]);
      if (!name || !url || localSeen.has(url)) return;
      localSeen.add(url);
      if (globalSeen.has(url)) { omitUrls.push(url); return; }
      globalSeen.add(url);
      if (!stack.length) {
        const section = { id: module.id + "-section-general", title: module.label, level: 2, depth: 0, directCount: 0, directStarredCount: 0, children: [] };
        roots.push(section); stack.push(section);
      }
      const current = stack[stack.length - 1];
      const recommendationKey = Object.keys(recommended).find(key => key.toLowerCase() === current.title.toLowerCase());
      const isRecommended = !!recommendationKey && normalizeUrl(recommended[recommendationKey]) === url;
      current.directCount++; if (featured.has(url) || isRecommended) current.directStarredCount++; count++;
    });
    function prune(sections) {
      return sections.filter(function (section) {
        section.children = prune(section.children);
        section.count = section.directCount + section.children.reduce((sum, child) => sum + child.count, 0);
        section.starredCount = section.directStarredCount + section.children.reduce((sum, child) => sum + child.starredCount, 0);
        delete section.directCount; delete section.directStarredCount;
        return section.count > 0;
      });
    }
    const sections = prune(roots);
    return { id: module.id, label: module.label, type: module.type, file: module.file, count,
      starredCount: sections.reduce((sum, section) => sum + section.starredCount, 0), omitUrls, sections };
  });
  return { version: 1, totalCount: modules.reduce((sum, module) => sum + module.count, 0), modules };
}
const manifest = buildManifest();
if (manifest.totalCount !== 1345) throw new Error("Expected 1,345 unique catalogue records; generated " + manifest.totalCount + ".");
const destination = path.join(ROOT, "catalog/manifest.json");
fs.writeFileSync(destination, JSON.stringify(manifest, null, 2) + "\n", "utf8");
process.stdout.write("Wrote catalog/manifest.json (" + manifest.totalCount + " records).\n");
