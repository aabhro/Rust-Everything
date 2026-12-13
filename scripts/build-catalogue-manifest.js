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

function makeShortDescription(value) {
  const source = cleanDescription(value).replace(/[—–]/g, "-");
  if (!source) return "";

  const fragments = source.split(/[,;.!?]+|\s+(?:that|which|with|featuring|supporting|including|built with|powered by|using|and|inspired by)\s+/i);
  const generic = /^(?:cross[- ]platform|open[- ]source|free|lightweight|simple|modern|secure|private|self[- ]hosted|enterprise|full[- ]featured|fast|blazing[- ]fast|high[- ]performance|powerful|rust[- ]powered|rust|tauri|desktop|application|app|software)$/i;
  const output = [];

  for (let phrase of fragments) {
    phrase = phrase
      .replace(/^[\s"'“”()[\]-]+|[\s"'“”()[\]-]+$/g, "")
      .replace(/^(?:and|or|a|an|the|is|offers|provides|supports|features|with|for|built with|powered by|powered|by)\s+/i, "")
      .trim();
    phrase = phrase.replace(/^(?:(?:cross[- ]platform|open[- ]source|free|lightweight|simple|modern|secure|private|self[- ]hosted|enterprise|full[- ]featured|fast|blazing[- ]fast|high[- ]performance|powerful)\s+)+/i, "").trim();
    phrase = phrase.replace(/\s+(?:and|or|with|for|by|to|of|from)$/i, "").trim();
    if (!phrase || generic.test(phrase)) continue;

    const words = phrase.split(/\s+/);
    if (words.length === 1 && !/^[A-Z0-9][A-Za-z0-9+.#/-]{1,}$/.test(phrase)) continue;
    if (/^(?:Windows|Linux|Android|macOS|iOS)$/i.test(phrase)) continue;
    if (words.length > 5) phrase = words.slice(0, 5).join(" ");
    phrase = phrase.charAt(0).toUpperCase() + phrase.slice(1);

    if (!output.some(item => item.toLowerCase() === phrase.toLowerCase())) output.push(phrase);
    if (output.length === 3) break;
  }

  return output.join(" / ") || source.split(/\s+/).slice(0, 5).join(" ");
}

function buildCatalogue()
  const recommendations = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog/recommendations.json"), "utf8"));
  const featured = new Set((recommendations.featured || []).map(normalizeUrl));
  const newEntries = new Set((recommendations.new || []).map(normalizeUrl));
  const globalSeen = new Set();
  const modules = [];
  const summarySeen = new Set();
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
      const summary = makeShortDescription(description);
      if (summary) {
        const summaryKey = summary.toLowerCase();
        if (summarySeen.has(summaryKey)) throw new Error("Duplicate short description: " + summary);
        summarySeen.add(summaryKey);
      }
      const section = stack[stack.length - 1];
      const recommendationKey = Object.keys(recommended).find(keyName =>
        keyName.toLowerCase() === section.title.toLowerCase()
      );
      const isRecommended = !!recommendationKey && normalizeUrl(recommended[recommendationKey]) === key;
      const isFeatured = featured.has(key);
      const isNew = newEntries.has(key);
      const index = entries.length;

      const record = {
        id: definition.id + "-" + index,
        name,
        url,
        description,
        summary,
        type: definition.type,
        section: section.title,
        sectionId: section.id,
        moduleId: definition.id,
        moduleLabel: definition.label,
        crate: crateMatch ? cleanDescription(crateMatch[1]) : "",
        crateUrl: crateMatch ? crateMatch[2] : "",
        featured: isFeatured,
        recommended: isRecommended,
        isNew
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
