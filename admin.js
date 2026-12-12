(function () {
  "use strict";
  const OWNER = "aabhro";
  const REPO = "Rust-Everything";
  const API = "https://api.github.com/repos/" + OWNER + "/" + REPO;
  let issues = [];
  let token = "";
  const $ = id => document.getElementById(id);
  const issueList = $("issue-list");
  const activity = $("activity-panel");
  function escapeRegex(value) { return String(value).replace(/[|\\{}()[\]^$+*?.-]/g, "\\$&"); }
  function parseField(body, label) {
    const pattern = new RegExp("^\\s*-\\s*\\*\\*" + escapeRegex(label) + ":\\*\\*\\s*(.*?)\\s*$", "mi");
    const match = String(body || "").match(pattern);
    return match ? match[1].trim() : "";
  }
  function parseSection(body, title) {
    const pattern = new RegExp("^##\\s+" + escapeRegex(title) + "\\s*\\n([\\s\\S]*?)(?=^##\\s+|$)", "mi");
    const match = String(body || "").match(pattern);
    return match ? match[1].trim().replace(/\s+/g, " ") : "";
  }
  function showActivity(message, isError) {
    activity.hidden = false;
    activity.classList.toggle("error", !!isError);
    activity.textContent = message;
  }
  function getSelected() { return Array.from(issueList.querySelectorAll(".issue-select:checked")).map(input => Number(input.value)); }
  function updateSelection() {
    const selected = getSelected();
    $("selected-count").textContent = selected.length + " selected";
    $("accept-button").disabled = !selected.length;
    $("decline-button").disabled = !selected.length;
    $("select-all").checked = !!issues.length && selected.length === issues.length;
    $("select-all").indeterminate = selected.length > 0 && selected.length < issues.length;
  }
  function addText(parent, tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value;
    parent.appendChild(node);
    return node;
  }
  function renderIssues() {
    issueList.replaceChildren();
    if (!issues.length) {
      addText(issueList, "p", "empty-state", "No open project suggestions. New submissions will appear here automatically.");
      $("queue-summary").textContent = "0 awaiting review";
      updateSelection();
      return;
    }
    $("queue-summary").textContent = issues.length + " open suggestion" + (issues.length === 1 ? "" : "s");
    issues.forEach(issue => {
      const card = document.createElement("article");
      card.className = "issue-card";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "issue-select";
      checkbox.value = issue.number;
      checkbox.setAttribute("aria-label", "Select issue #" + issue.number);
      checkbox.addEventListener("change", updateSelection);
      card.appendChild(checkbox);
      const content = document.createElement("div");
      const titleRow = document.createElement("div");
      titleRow.className = "issue-title-row";
      const title = document.createElement("a");
      title.href = issue.html_url;
      title.target = "_blank";
      title.rel = "noopener noreferrer";
      title.textContent = issue.title;
      titleRow.append(title);
      addText(titleRow, "span", "issue-number", "#" + issue.number);
      addText(titleRow, "span", "issue-date", new Date(issue.created_at).toLocaleDateString());
      content.appendChild(titleRow);
      const name = parseField(issue.body, "Project name");
      const url = parseField(issue.body, "Official project URL");
      const section = parseField(issue.body, "Suggested catalogue section");
      const rustRole = parseField(issue.body, "What Rust is responsible for");
      const platforms = parseField(issue.body, "Supported platforms");
      const status = parseField(issue.body, "Project status");
      const description = parseSection(issue.body, "What does it do?");
      const rationale = parseSection(issue.body, "Why should it be included?");
      const meta = document.createElement("div");
      meta.className = "issue-meta";
      if (name) addText(meta, "span", "pill", name);
      if (section) addText(meta, "span", "pill", section);
      if (platforms) addText(meta, "span", "pill", platforms);
      if (status) addText(meta, "span", "pill", status);
      if (issue.labels && issue.labels.some(label => label.name === "needs-review")) addText(meta, "span", "pill", "Needs review");
      content.appendChild(meta);
      addText(content, "p", "issue-description", description || "No description supplied.");
      if (rustRole) addText(content, "p", "issue-description", "Rust's role: " + rustRole);
      if (rationale) addText(content, "p", "issue-description", "Why it qualifies: " + rationale);
      let safeUrl = "";
      try {
        const parsedUrl = new URL(url);
        if (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") safeUrl = parsedUrl.href;
      } catch (_) { /* Untrusted issue input: do not make invalid URLs clickable. */ }
      if (safeUrl) {
        const link = document.createElement("a");
        link.className = "issue-url";
        link.href = safeUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = safeUrl;
        content.appendChild(link);
      } else addText(content, "p", "issue-warning", url ? "Invalid project URL — only HTTP(S) links are accepted." : "Missing official project URL");
      if (!name || !url || !section || !description) addText(content, "p", "issue-warning", "Incomplete submission — inspect the issue before accepting.");
      card.appendChild(content);
      issueList.appendChild(card);
    });
    updateSelection();
  }
  async function loadIssues() {
    $("queue-summary").textContent = "Refreshing…";
    const response = await fetch(API + "/issues?state=open&per_page=100&sort=created&direction=desc", {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!response.ok) throw new Error("Could not load GitHub issues (" + response.status + ").");
    const result = await response.json();
    issues = result.filter(issue => !issue.pull_request &&
      (/^\[Project suggestion\]/i.test(issue.title) ||
       (issue.labels || []).some(label => label.name === "project-suggestion")));
    renderIssues();
  }
  async function dispatch(action, selectedNumbers, urls, section) {
    if (!token) {
      const supplied = $("github-token").value.trim();
      if (!supplied) throw new Error("Connect a fine-grained GitHub token first.");
      token = supplied;
      $("github-token").value = "";
      $("connection-state").textContent = "Connected for this page session";
      $("connection-state").classList.add("connected");
      $("disconnect-button").hidden = false;
    }
    const response = await fetch(API + "/actions/workflows/review-submissions.yml/dispatches", {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ref: "main", inputs: { action, issue_numbers: selectedNumbers.join(","), urls, section } })
    });
    if (!response.ok) throw new Error("GitHub could not start the workflow (" + response.status + "). Check that the token has Actions: read/write for this repository. " + await response.text());
    showActivity("Workflow started for " + action + ". The repository will prepare a pull request for catalogue changes. Track progress in the workflow runs page.", false);
  }
  async function run(action, selectedNumbers, urls, section) {
    try {
      showActivity("Starting review workflow…", false);
      await dispatch(action, selectedNumbers, urls, section);
      await loadIssues();
    } catch (error) { showActivity(error.message || "The workflow could not be started.", true); }
  }
  $("connect-button").addEventListener("click", async function () {
    try {
      const supplied = $("github-token").value.trim();
      if (!supplied) throw new Error("Paste your fine-grained token first.");
      token = supplied;
      const response = await fetch(API + "/actions/workflows/review-submissions.yml", {
        headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token }
      });
      if (!response.ok) throw new Error("Token check failed (" + response.status + "). It needs Actions: read/write access to this repository.");
      $("github-token").value = "";
      $("connection-state").textContent = "Connected for this page session";
      $("connection-state").classList.add("connected");
      $("disconnect-button").hidden = false;
      showActivity("Connected. Select submissions below, then accept or decline them in a batch.", false);
    } catch (error) {
      token = "";
      $("github-token").value = "";
      showActivity(error.message, true);
    }
  });
  $("disconnect-button").addEventListener("click", function () {
    token = "";
    $("connection-state").textContent = "Not connected";
    $("connection-state").classList.remove("connected");
    $("disconnect-button").hidden = true;
    showActivity("Disconnected. The token has been cleared from this page session.", false);
  });
  $("refresh-button").addEventListener("click", function () { loadIssues().catch(error => showActivity(error.message, true)); });
  $("select-all").addEventListener("change", function () {
    issueList.querySelectorAll(".issue-select").forEach(input => { input.checked = this.checked; });
    updateSelection();
  });
  $("accept-button").addEventListener("click", function () {
    const selected = getSelected();
    if (selected.length && confirm("Accept " + selected.length + " submission(s)? They will be added to one pull request and all receive the New tag.")) run("accept", selected, "", "");
  });
  $("decline-button").addEventListener("click", function () {
    const selected = getSelected();
    if (selected.length && confirm("Decline and close " + selected.length + " selected issue(s)?")) run("decline", selected, "", "");
  });
  $("apply-editorial-button").addEventListener("click", function () {
    const selected = getSelected();
    const action = $("editorial-action").value;
    const url = $("editorial-url").value.trim();
    const section = $("editorial-section").value.trim();
    if (!selected.length && !url) return showActivity("Select submissions or enter an existing project URL.", true);
    if ((action === "recommend" || action === "unrecommend") && !section) return showActivity("Enter the exact subsection heading for this recommendation.", true);
    run(action, selected, url, section);
  });
  loadIssues().catch(error => {
    $("queue-summary").textContent = "Could not load suggestions";
    showActivity(error.message, true);
    issueList.replaceChildren();
    addText(issueList, "p", "empty-state", "GitHub's public issue list could not be loaded. Refresh to try again.");
  });
})();
