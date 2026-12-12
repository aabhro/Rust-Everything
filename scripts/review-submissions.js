"use strict";
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.resolve(__dirname, "..");
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const inputs = event.inputs || {};
const action = String(inputs.action || "").trim();
const issueNumbers = Array.from(new Set(String(inputs.issue_numbers || "").split(/[,\s]+/).map(value => value.trim()).filter(Boolean)));
const suppliedUrls = String(inputs.urls || "").split(/[,\s]+/).map(value => value.trim()).filter(Boolean);
const requestedSection = String(inputs.section || "").trim();
if (!repo || !token) throw new Error("Missing GitHub API credentials.");
const MODULES = [
  "catalog/01-applications-desktop-and-productivity.md",
  "catalog/02-applications-infrastructure-and-systems.md",
  "catalog/03-development-tools.md",
  "catalog/04-libraries-data-and-ai.md",
  "catalog/05-libraries-systems-and-networking.md",
  "catalog/06-libraries-gui-media-and-text.md",
  "catalog/07-registries-resources-and-windows-additions.md"
];
function normalizeUrl(value) { return String(value || "").replace(/\/+$/, "").toLowerCase(); }
function escapeRegex(value) { return String(value).replace(/[|\\{}()[\]^$+*?.-]/g, "\\$&"); }
function api(pathname, method, body) {
  return fetch("https://api.github.com/repos/" + repo + pathname, {
    method: method || "GET",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  }).then(async response => {
    if (!response.ok) throw new Error("GitHub API " + response.status + ": " + await response.text());
    return response.status === 204 ? null : response.json();
  });
}
function output(name, value) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, name + "=" + String(value).replace(/\n/g, "%0A") + "\n");
}
function field(body, label) {
  const pattern = new RegExp("^\\s*-\\s*\\*\\*" + escapeRegex(label) + ":\\*\\*\\s*(.*?)\\s*$", "mi");
  const match = String(body || "").match(pattern);
  return match ? match[1].trim() : "";
}
function sectionText(body, heading) {
  const pattern = new RegExp("^##\\s+" + escapeRegex(heading) + "\\s*\\n([\\s\\S]*?)(?=^##\\s+|$)", "mi");
  const match = String(body || "").match(pattern);
  return match ? match[1].trim().replace(/\s+/g, " ") : "";
}
function safeDescription(value) { return String(value || "").replace(/!?\[[^\]]*\]\([^)]*\)/g, " ").replace(/<[^>]*>/g, " ").replace(/[\r\n]+/g, " ").replace(/[\\`*_~]/g, "").replace(/\s+/g, " ").trim(); }
function entryUrls(markdown) {
  return Array.from(String(markdown).matchAll(/^\*\s+\[[^\]]+\]\((https?:\/\/[^)]+)\)/gm), match => match[1]);
}
function markdownFiles() {
  return MODULES.map(file => ({ file, content: fs.readFileSync(path.join(ROOT, file), "utf8") }));
}
function countUnique(files) {
  const seen = new Set();
  for (const item of files) for (const url of entryUrls(item.content)) seen.add(normalizeUrl(url));
  return seen.size;
}
function updateCounts(files) {
  const byFile = new Map(files.map(item => [item.file, item.content]));
  const countFiles = names => {
    const seen = new Set();
    for (const name of names) for (const url of entryUrls(byFile.get(name) || "")) seen.add(normalizeUrl(url));
    return seen.size;
  };
  const applications = countFiles(MODULES.slice(0, 2));
  const development = countFiles([MODULES[2]]);
  const libraries = countFiles(MODULES.slice(3, 6));
  const resourceText = byFile.get(MODULES[6]) || "";
  const additional = (resourceText.split(/^## Additional Windows-focused projects\s*$/m)[1] || "").split(/^##\s+/m)[0];
  const additionalCount = entryUrls(additional).length;
  const resources = Math.max(0, countFiles([MODULES[6]]) - additionalCount);
  const total = countUnique(files);
  const readmePath = path.join(ROOT, "catalog/README.md");
  let readme = fs.readFileSync(readmePath, "utf8");
  readme = readme.replace(/\| Applications \| \d+ \|/, "| Applications | " + applications + " |");
  readme = readme.replace(/\| Development tools \| \d+ \|/, "| Development tools | " + development + " |");
  readme = readme.replace(/\| Libraries and frameworks \| \d+ \|/, "| Libraries and frameworks | " + libraries + " |");
  readme = readme.replace(/\| Additional Windows-focused applications \| \d+ \|/, "| Additional Windows-focused applications | " + additionalCount + " |");
  readme = readme.replace(/\| Registries and resources \| \d+ \|/, "| Registries and resources | " + resources + " |");
  readme = readme.replace(/\| \*\*Total catalogue records\*\* \| \d+ \|/, "| **Total catalogue records** | " + total + " |");
  fs.writeFileSync(readmePath, readme);
}
function findSection(files, requestedTitle) {
  const parts = String(requestedTitle).split("::");
  const title = parts.length > 1 ? parts.slice(1).join("::").trim() : String(requestedTitle).trim();
  const qualifier = parts.length > 1 ? parts[0].trim() : "";
  const matches = [];
  for (const item of files) {
    if (qualifier && item.file !== qualifier && !item.file.endsWith("/" + qualifier)) continue;
    const lines = item.content.split(/\r?\n/);
    for (let index = 0; index < lines.length; index++) {
      const match = lines[index].match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (match && match[2].trim().toLowerCase() === title.toLowerCase()) matches.push({ file: item.file, lines, index, level: match[1].length, heading: title });
    }
  }
  if (matches.length !== 1) {
    const hint = qualifier ? "Check the file path and heading." : "If the heading appears in multiple files, prefix it with the catalogue file path and ' :: '.";
    throw new Error("Section '" + requestedTitle + "' matched " + matches.length + " catalogue sections. " + hint);
  }
  return matches[0];
}
function addEntry(files, project) {
  const target = findSection(files, project.section);
  const urlKey = normalizeUrl(project.url);
  for (const item of files) {
    if (entryUrls(item.content).some(url => normalizeUrl(url) === urlKey)) throw new Error("This URL is already in the catalogue: " + project.url);
  }
  const lines = target.lines;
  let end = target.index + 1;
  while (end < lines.length) {
    const heading = lines[end].match(/^(#{2,4})\s+/);
    if (heading && heading[1].length <= target.level) break;
    end++;
  }
  const bulletIndexes = [];
  for (let i = target.index + 1; i < end; i++) {
    const match = lines[i].match(/^\*\s+\[([^\]]+)\]\(https?:\/\/[^)]+\)/);
    if (match) bulletIndexes.push({ index: i, name: match[1].toLowerCase() });
  }
  const newLine = "* [" + project.name.replace(/[\[\]]/g, "") + "](" + project.url + ") - " + project.description;
  let insertAt = end;
  for (const item of bulletIndexes) {
    if (project.name.toLowerCase().localeCompare(item.name) < 0) { insertAt = item.index; break; }
  }
  lines.splice(insertAt, 0, newLine);
  const file = files.find(item => item.file === target.file);
  file.content = lines.join("\n");
  fs.writeFileSync(path.join(ROOT, target.file), file.content);
}
function extractProject(issue) {
  const name = field(issue.body, "Project name");
  const url = field(issue.body, "Official project URL");
  const section = field(issue.body, "Suggested catalogue section");
  const description = safeDescription(sectionText(issue.body, "What does it do?"));
  if (!name || !url || !section || !description) throw new Error("Issue #" + issue.number + " is incomplete. It needs a project name, official URL, exact catalogue subsection and description.");
  let parsed;
  try { parsed = new URL(url); } catch (_) { throw new Error("Issue #" + issue.number + " has an invalid project URL."); }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error("Issue #" + issue.number + " must use an HTTP(S) project URL.");
  return { name, url: parsed.href.replace(/\/$/, ""), section, description };
}
async function getIssues() {
  const issues = [];
  for (const number of issueNumbers) {
    if (!/^\d+$/.test(number)) throw new Error("Invalid issue number: " + number);
    const issue = await api("/issues/" + number);
    if (issue.pull_request || issue.state !== "open") throw new Error("Issue #" + number + " is not an open issue.");
    if (!/^\[Project suggestion\]/i.test(issue.title)) throw new Error("Issue #" + number + " is not a project suggestion.");
    issues.push(issue);
  }
  return issues;
}
function validateProjectUrls(urls) {
  for (const url of urls) {
    let parsed;
    try { parsed = new URL(url); } catch (_) { throw new Error("Invalid project URL: " + url); }
    if (!/^https?:$/.test(parsed.protocol)) throw new Error("Project URLs must use HTTP(S): " + url);
  }
}
function updateFeatured(urls, add) {
  const file = path.join(ROOT, "catalog/recommendations.json");
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const current = new Map((data.featured || []).map(url => [normalizeUrl(url), url]));
  for (const url of urls) {
    const key = normalizeUrl(url);
    if (add) current.set(key, url); else current.delete(key);
  }
  data.featured = Array.from(current.values()).sort((a, b) => a.localeCompare(b));
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
function updateRecommended(urls, section, add, files) {
  if (!section) throw new Error("Enter the exact catalogue subsection heading for a recommendation.");
  if (urls.length !== 1) throw new Error("Choose exactly one project URL for a section recommendation.");
  validateProjectUrls(urls);
  const target = findSection(files, section);
  const moduleId = ({
    "catalog/01-applications-desktop-and-productivity.md": "desktop",
    "catalog/02-applications-infrastructure-and-systems.md": "systems",
    "catalog/03-development-tools.md": "development",
    "catalog/04-libraries-data-and-ai.md": "ai-libraries",
    "catalog/05-libraries-systems-and-networking.md": "systems-libraries",
    "catalog/06-libraries-gui-media-and-text.md": "gui-libraries",
    "catalog/07-registries-resources-and-windows-additions.md": "resources"
  })[target.file];
  const dataPath = path.join(ROOT, "catalog/recommendations.json");
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  data.recommended = data.recommended || {};
  data.recommended[moduleId] = data.recommended[moduleId] || {};
  if (add) data.recommended[moduleId][target.heading] = urls[0];
  else delete data.recommended[moduleId][target.heading];
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2) + "\n");
}
async function ensureLabel(name, color, description) {
  try { await api("/labels", "POST", { name, color, description }); }
  catch (error) { if (!String(error.message).includes("422")) throw error; }
}
async function declineIssues(issues) {
  await ensureLabel("declined", "B60205", "Reviewed and declined");
  for (const issue of issues) {
    await api("/issues/" + issue.number + "/labels", "POST", { labels: ["declined"] });
    await api("/issues/" + issue.number, "PATCH", { state: "closed", state_reason: "not_planned" });
    await api("/issues/" + issue.number + "/comments", "POST", { body: "Thanks for the suggestion. This submission has been reviewed and declined." });
  }
}
(async function main() {
  if (!["accept", "decline", "feature", "unfeature", "recommend", "unrecommend"].includes(action)) throw new Error("Unsupported review action.");
  const issues = issueNumbers.length ? await getIssues() : [];
  if ((action === "accept" || action === "decline") && !issues.length) throw new Error("Select at least one project suggestion issue.");
  if (action === "decline") {
    await declineIssues(issues);
    output("changed", "false");
    output("issue_numbers", "");
    return;
  }
  let urls = suppliedUrls.slice();
  if (issues.length && ["feature", "unfeature", "recommend", "unrecommend"].includes(action)) urls.push(...issues.map(issue => extractProject(issue).url));
  urls = Array.from(new Map(urls.map(url => [normalizeUrl(url), url])).values());
  if (["feature", "unfeature", "recommend", "unrecommend"].includes(action) && !urls.length) throw new Error("Select submissions or enter at least one project URL.");
  const files = markdownFiles();
  if (action === "accept") {
    const projects = issues.map(extractProject);
    const tagsPath = path.join(ROOT, "catalog/tags.json");
    const tags = JSON.parse(fs.readFileSync(tagsPath, "utf8"));
    for (const project of projects) addEntry(files, project);
    tags.new = projects.map(project => project.url);
    fs.writeFileSync(tagsPath, JSON.stringify(tags, null, 2) + "\n");
    updateCounts(files);
  } else if (action === "feature" || action === "unfeature") {
    validateProjectUrls(urls, files);
    updateFeatured(urls, action === "feature");
  } else if (action === "recommend") updateRecommended(urls, requestedSection, true, files);
  else if (action === "unrecommend") updateRecommended(urls, requestedSection, false, files);
  output("changed", "true");
  output("issue_numbers", issues.map(issue => issue.number).join(","));
})().catch(error => { console.error(error); process.exit(1); });
