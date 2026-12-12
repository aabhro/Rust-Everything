"use strict";

const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const issueNumber = process.env.ISSUE_NUMBER;
if (!repo || !token || !issueNumber) throw new Error("Missing GitHub issue context.");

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
  if (!response.ok && response.status !== 422) {
    throw new Error("GitHub API " + response.status + ": " + await response.text());
  }
  return response.status === 204 ? null : response.json().catch(() => null);
}

(async function () {
  const labels = [
    { name: "project-suggestion", color: "1D76DB", description: "Community project submission" },
    { name: "needs-review", color: "FBCA04", description: "Awaiting maintainer review" },
    { name: "accepted", color: "0E8A16", description: "Accepted into the catalogue pull request" },
    { name: "declined", color: "B60205", description: "Reviewed and declined" }
  ];
  for (const label of labels) {
    await request("/labels", "POST", label);
  }
  await request("/issues/" + issueNumber + "/labels", "POST", {
    labels: ["project-suggestion", "needs-review"]
  });
})().catch(error => { console.error(error); process.exit(1); });
