"use strict";
const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const issueNumbers = String(process.env.ISSUE_NUMBERS || "").split(",").filter(Boolean);
const prUrl = process.env.PULL_REQUEST_URL;
if (!repo || !token || !prUrl) throw new Error("Missing pull request finalization context.");
async function request(path, method, body) {
  const response = await fetch("https://api.github.com/repos/" + repo + path, {
    method: method || "GET",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) throw new Error("GitHub API " + response.status + ": " + await response.text());
  return response.status === 204 ? null : response.json();
}
(async function () {
  try {
    await request("/labels", "POST", {
      name: "accepted",
      color: "0E8A16",
      description: "Accepted into the catalogue pull request"
    });
  } catch (error) {
    if (!String(error.message).includes("422")) throw error;
  }
  for (const number of issueNumbers) {
    await request("/issues/" + number + "/labels", "POST", { labels: ["accepted"] });
    const remove = await fetch("https://api.github.com/repos/" + repo + "/issues/" + number + "/labels/needs-review", {
      method: "DELETE",
      headers: { Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28" }
    });
    if (!remove.ok && remove.status !== 404) throw new Error("Could not remove needs-review label.");
    await request("/issues/" + number, "PATCH", { state: "closed", state_reason: "completed" });
    await request("/issues/" + number + "/comments", "POST", {
      body: "Thanks! This submission has been added to the catalogue review pull request: " + prUrl + "\n\nIt will appear on the site after that pull request is merged."
    });
  }
})().catch(error => { console.error(error); process.exit(1); });
