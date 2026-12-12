#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const CHUNK_SIZE = 250;
const SEARCH_CHUNK_SIZE = 10000;
const MODULES = [
  { id: "desktop", label: "Desktop, media & productivity", type: "Applications", file: "catalog/01-applications-desktop-and-productivity.md" },
  { id: "systems", label: "Systems, security & infrastructure", type: "Applications", file: "catalog/02-applications-infrastructure-and-systems.md" },
  { id: "development", label: "Development tools", type: "Development tools", file: "catalog/03-development-tools.md" },
  { id: "ai-libraries", label: "AI, data & computation", type: "Libraries", file: "catalog/04-libraries-data-and-ai.md" },
  { id: "systems-libraries", label: "Systems & networking", type: "Libraries", file: "catalog/05-libraries-systems-and-networking.md" },
  { id: "gui-libraries", label: "GUI, media & text", type: "Libraries", file: "catalog/06-libraries-gui-media-and-text.md" },
  { id: "resources", label: "Registries & resources", type: "Registries & resources", file: "catalog/07-registries-resources-and-windows-additions.md" }
];

function normalizeUrl(url) {
  return String(url || "").replace(/\/+$/, "").toLowerCase();
}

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

function buildCatalogue() {
  const recommendations = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog/recommendations.json"), "utf8"));
  const tags = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog/tags.json"), "utf8"));
  const newEntries = new Set((tags.new || []).map(normalizeUrl));
  const featured = new Set((recommendations.featured || []).map(normalizeUrl));
  const globalSeen = new Set();
  const modules = [];
  const chunkDirectory = path.join(ROOT, "catalog/data");
  const searchDirectory = path.join(ROOT, "catalog/search");

  fs.rmSync(chunkDirectory, { recursive: true, force: true });
  fs.rmSync(searchDirectory, { recursive: true, force: true });
  fs.mkdirSync(chunkDirectory, { recursive: true });
  fs.mkdirSync(searchDirectory, { recursive: true });

  for (const definition of MODULES) {
    const markdown = fs.readFileSync(path.join(ROOT, definition.file), "utf8");
    const roots = [];
    const stack = [];
    const localSeen = new Set();
    const entries = [];
    const searchRecords = [];
    const recommended = recommendations.recommended && recommendations.recommended[definition.id]
      ? recommendations.recommended[definition.id]
      : {};
    let headingIndex = 0;

    for (const line of markdown.split(/\r?\n/)) {
      const heading = line.match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        const level = heading[1].length;
        while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
        const section = {
          id: definition.id + "-section-" + (++headingIndex),
          title: cleanDescription(heading[2]),
          level,
          depth: level - 2,
          entryStart: entries.length,
          entryCount: 0,
          starredIndices: [],
          children: []
        };
        if (stack.length) stack[stack.length - 1].children.push(section);
        else roots.push(section);
        stack.push(section);
        continue;
      }

      const match = line.match(/^\*\s+\[([^\]]+)\]\((https?:\/\/[^)]+)\)(.*)$/);
      if (!match) continue;
      const name = cleanDescription(match[1]);
      const url = match[2].trim();
      const key = normalizeUrl(url);
      const tail = match[3] || "";
      if (!name || !key || localSeen.has(key) || globalSeen.has(key)) continue;
      localSeen.add(key);
      globalSeen.add(key);

      if (!stack.length) {
        const section = {
          id: definition.id + "-section-general",
          title: definition.label,
          level: 2,
          depth: 0,
          entryStart: entries.length,
          entryCount: 0,
          starredIndices: [],
          children: []
        };
        roots.push(section);
        stack.push(section);
      }

      const crateMatch = tail.match(/\[\[([^\]]+)\]\((https?:\/\/[^)]+)\)\]/);
      const descriptionTail = tail
        .replace(/\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)/g, "")
        .replace(/\[\[[^\]]+\]\(https?:\/\/[^)]+\)\]/g, "")
        .trim();
      const descriptionMatch = descriptionTail.match(/^[-–]\s+(.+)$/);
      const description = descriptionMatch ? cleanDescription(descriptionMatch[1]) : "";
      const section = stack[stack.length - 1];
      const recommendationKey = Object.keys(recommended).find(keyName =>
        keyName.toLowerCase() === section.title.toLowerCase()
      );
      const isRecommended = !!recommendationKey && normalizeUrl(recommended[recommendationKey]) === key;
      const isFeatured = featured.has(key);
      const index = entries.length;

      const record = {
        id: definition.id + "-" + index,
        name,
        url,
        description,
        type: definition.type,
        section: section.title,
        sectionId: section.id,
        moduleId: definition.id,
        moduleLabel: definition.label,
        crate: crateMatch ? cleanDescription(crateMatch[1]) : "",
        crateUrl: crateMatch ? crateMatch[2] : "",
        featured: isFeatured,
        recommended: isRecommended,
        isNew: newEntries.has(key)
      };
      entries.push(record);
      section.entryCount += 1;
      if (isFeatured || isRecommended) section.starredIndices.push(index);
      searchRecords.push([
        record.id, record.name, record.url, record.description, record.type,
        record.section, record.moduleId, record.moduleLabel, record.crate,
        record.crateUrl, record.featured ? 1 : 0, record.recommended ? 1 : 0,
        record.isNew ? 1 : 0
      ]);
    }

    function prune(sections) {
      return sections.filter(section => {
        section.children = prune(section.children);
        section.count = section.entryCount + section.children.reduce((sum, child) => sum + child.count, 0);
        section.starredCount = section.starredIndices.length +
          section.children.reduce((sum, child) => sum + child.starredCount, 0);
        return section.count > 0;
      });
    }

    const sections = prune(roots);
    const chunks = [];
    for (let start = 0, chunkNumber = 0; start < entries.length; start += CHUNK_SIZE, chunkNumber += 1) {
      const chunk = entries.slice(start, start + CHUNK_SIZE);
      const file = "catalog/data/" + definition.id + "-" + String(chunkNumber).padStart(4, "0") + ".json";
      fs.writeFileSync(path.join(ROOT, file), JSON.stringify(chunk), "utf8");
      chunks.push({ file, start, count: chunk.length });
    }

    const searchChunks = [];
    for (let start = 0, shardNumber = 0; start < searchRecords.length; start += SEARCH_CHUNK_SIZE, shardNumber += 1) {
      const shard = searchRecords.slice(start, start + SEARCH_CHUNK_SIZE);
      const shardName = definition.id + "-" + String(shardNumber).padStart(4, "0") + ".json";
      fs.writeFileSync(path.join(ROOT, "catalog/search", shardName), JSON.stringify(shard), "utf8");
      searchChunks.push("search/" + shardName);
    }

    modules.push({
      id: definition.id,
      label: definition.label,
      type: definition.type,
      count: entries.length,
      starredCount: sections.reduce((sum, section) => sum + section.starredCount, 0),
      chunks,
      searchChunks,
      sections
    });
    if (chunks.reduce((sum, chunk) => sum + chunk.count, 0) !== entries.length) {
      throw new Error("Chunk count mismatch in " + definition.id);
    }
  }

  const totalCount = modules.reduce((sum, module) => sum + module.count, 0);
  if (globalSeen.size !== totalCount) {
    throw new Error("Catalogue cardinality mismatch.");
  }

  const manifest = {
    version: 2,
    totalCount,
    chunkSize: CHUNK_SIZE,
    sectionPageSize: 50,
    searchChunkSize: SEARCH_CHUNK_SIZE,
    modules
  };
  fs.writeFileSync(path.join(ROOT, "catalog/manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  process.stdout.write(
    "Built " + totalCount.toLocaleString() + " unique catalogue records in " +
    modules.reduce((sum, module) => sum + module.chunks.length, 0) +
    " data chunks and " + modules.reduce((sum, module) => sum + module.searchChunks.length, 0) + " compact search shards.\n"
  );
}

buildCatalogue();
