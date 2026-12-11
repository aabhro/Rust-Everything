(function () {
  "use strict";

  var MODULES = [
    { id: "desktop", label: "Desktop, media & productivity", type: "Applications", file: "catalog/01-applications-desktop-and-productivity.md" },
    { id: "systems", label: "Systems, security & infrastructure", type: "Applications", file: "catalog/02-applications-infrastructure-and-systems.md" },
    { id: "development", label: "Development tools", type: "Development tools", file: "catalog/03-development-tools.md" },
    { id: "ai-libraries", label: "AI, data & computation", type: "Libraries", file: "catalog/04-libraries-data-and-ai.md" },
    { id: "systems-libraries", label: "Systems & networking", type: "Libraries", file: "catalog/05-libraries-systems-and-networking.md" },
    { id: "gui-libraries", label: "GUI, media & text", type: "Libraries", file: "catalog/06-libraries-gui-media-and-text.md" },
    { id: "resources", label: "Registries & resources", type: "Registries & resources", file: "catalog/07-registries-resources-and-windows-additions.md" }
  ];

  var STORAGE = { theme: "rust-everything-theme", accent: "rust-everything-accent" };
  var state = { entries: [], baseEntries: [], module: null, type: "all", query: "", failures: [] };

  var elements = {
    sidebar: document.getElementById("catalog-sidebar"),
    search: document.getElementById("catalog-search"),
    typeFilter: document.getElementById("type-filter"),
    table: document.getElementById("catalogue-table"),
    loading: document.getElementById("loading-state"),
    error: document.getElementById("error-state"),
    retry: document.getElementById("retry-button"),
    total: document.getElementById("total-count"),
    resultCount: document.getElementById("result-count"),
    resultsTitle: document.getElementById("results-title"),
    resultsDescription: document.getElementById("results-description"),
    breadcrumb: document.getElementById("breadcrumb-current"),
    warning: document.getElementById("source-warning"),
    themeTrigger: document.getElementById("theme-trigger"),
    appearanceTrigger: document.getElementById("appearance-trigger"),
    drawer: document.getElementById("appearance-drawer"),
    appearanceClose: document.getElementById("appearance-close"),
    themeSelect: document.getElementById("theme-select"),
    accentPicker: document.getElementById("accent-picker")
  };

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

  function parseModule(markdown, module) {
    var lines = String(markdown || "").split(/\r?\n/);
    var section = module.label;
    var entries = [];
    var seen = new Set();

    lines.forEach(function (line) {
      var heading = line.match(/^#{2,4}\s+(.+?)\s*#*\s*$/);
      if (heading) {
        section = cleanDescription(heading[1]);
        return;
      }

      var match = line.match(/^\*\s+\[([^\]]+)\]\((https?:\/\/[^)]+)\)(.*)$/);
      if (!match) return;

      var name = cleanDescription(match[1]);
      var url = match[2].trim();
      var tail = match[3] || "";
      var crateMatch = tail.match(/\[\[([^\]]+)\]\((https?:\/\/[^)]+)\)\]/);
      var descriptionTail = tail
        .replace(/\[!\[[^\]]*\]\([^)]+\)\]\([^)]+\)/g, "")
        .replace(/\[\[[^\]]+\]\(https?:\/\/[^)]+\)\]/g, "")
        .trim();
      var descriptionMatch = descriptionTail.match(/^[-–]\s+(.+)$/);
      var description = descriptionMatch ? cleanDescription(descriptionMatch[1]) : "";
      var key = normalizeUrl(url);
      if (!name || !key || seen.has(key)) return;
      seen.add(key);

      entries.push({
        id: module.id + "-" + entries.length,
        name: name,
        url: url,
        type: module.type,
        description: description,
        section: section,
        module: module.label,
        moduleId: module.id,
        crate: crateMatch ? cleanDescription(crateMatch[1]) : "",
        crateUrl: crateMatch ? crateMatch[2] : ""
      });
    });

    return entries;
  }

  function projectCell(value, row) {
    var wrap = document.createElement("div");
    wrap.className = "project-name-cell";

    var link = document.createElement("a");
    link.className = "project-link";
    link.href = row.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = value;

    var external = document.createElement("ui-icon");
    external.setAttribute("name", "external-link");
    external.setAttribute("size", "12");
    link.appendChild(external);
    wrap.appendChild(link);

    if (row.crateUrl) {
      var crate = document.createElement("a");
      crate.className = "crate-link";
      crate.href = row.crateUrl;
      crate.target = "_blank";
      crate.rel = "noopener noreferrer";
      crate.textContent = row.crate ? "Crate: " + row.crate : "crates.io";
      wrap.appendChild(crate);
    }
    return wrap;
  }

  function configureTable() {
    elements.table.columns = [
      { key: "name", label: "Project", format: projectCell },
      { key: "type", label: "Type", format: function (value) {
        var span = document.createElement("span");
        span.className = "entry-type";
        span.textContent = value;
        return span;
      } },
      { key: "description", label: "Description", format: function (value) {
        var span = document.createElement("span");
        span.className = "entry-description";
        span.textContent = value || "";
        return span;
      } },
      { key: "section", label: "Section", format: function (value) {
        var span = document.createElement("span");
        span.className = "entry-section";
        span.textContent = value || "";
        return span;
      } }
    ];
  }

  function setActiveNavigation(moduleId) {
    var items = elements.sidebar.querySelectorAll("ui-sidebar-item[href]");
    items.forEach(function (item) {
      item.toggleAttribute("active", item.getAttribute("href") === (moduleId ? "#" + moduleId : "#all"));
    });
  }

  function updateHeadings() {
    var module = MODULES.find(function (item) { return item.id === state.module; }) || null;
    var heading = module ? module.label : (state.type === "all" ? "All entries" : state.type);
    elements.resultsTitle.textContent = heading;
    elements.breadcrumb.textContent = heading;
    elements.resultsDescription.textContent = module
      ? "Entries from " + module.file + "."
      : "Browse the seven Markdown modules in their source order.";
  }

  function updateSummary() {
    var query = state.query.trim().toLowerCase();
    var count = query
      ? state.baseEntries.filter(function (entry) {
          return [entry.name, entry.type, entry.description, entry.section, entry.module]
            .join(" ").toLowerCase().includes(query);
        }).length
      : state.baseEntries.length;

    elements.resultCount.textContent = count.toLocaleString() + (count === 1 ? " entry" : " entries");
    elements.total.textContent = state.entries.length.toLocaleString();

    if (state.module || state.type !== "all" || query) {
      elements.resultsDescription.textContent = "Filtered from " + state.entries.length.toLocaleString() + " catalogue entries.";
    } else {
      elements.resultsDescription.textContent = "Browse the seven Markdown modules in their source order.";
    }
  }

  function applyFilters() {
    state.baseEntries = state.entries.filter(function (entry) {
      if (state.module && entry.moduleId !== state.module) return false;
      if (state.type !== "all" && entry.type !== state.type) return false;
      return true;
    });

    elements.table.data = state.baseEntries;
    elements.table.setFilter(state.query);
    updateHeadings();
    setActiveNavigation(state.module);
    updateSummary();
  }

  async function loadCatalogue() {
    elements.loading.hidden = false;
    elements.table.hidden = true;
    elements.error.hidden = true;
    elements.warning.hidden = true;
    elements.resultCount.textContent = "Loading";

    var loaded = await Promise.allSettled(MODULES.map(async function (module) {
      var response = await fetch(module.file, { cache: "no-cache" });
      if (!response.ok) throw new Error(module.file + " returned HTTP " + response.status);
      return parseModule(await response.text(), module);
    }));

    var entries = [];
    var failures = [];
    var seenGlobal = new Set();
    loaded.forEach(function (result, index) {
      if (result.status === "fulfilled") {
        result.value.forEach(function (entry) {
          var key = normalizeUrl(entry.url);
          if (!seenGlobal.has(key)) {
            seenGlobal.add(key);
            entries.push(entry);
          }
        });
      } else failures.push(MODULES[index].file + ": " + (result.reason && result.reason.message ? result.reason.message : "request failed"));
    });

    if (!entries.length) {
      state.entries = [];
      state.failures = failures;
      elements.loading.hidden = true;
      elements.error.hidden = false;
      elements.resultCount.textContent = "Unavailable";
      elements.resultsDescription.textContent = "No catalogue modules could be read.";
      return;
    }

    state.entries = entries;
    state.failures = failures;
    elements.loading.hidden = true;
    elements.table.hidden = false;
    applyFilters();

    if (failures.length) {
      elements.warning.hidden = false;
      elements.warning.textContent = "Loaded " + entries.length.toLocaleString() + " entries. " + failures.length + " module(s) could not be read: " + failures.join("; ");
    } else {
      elements.warning.hidden = true;
    }
  }

  function validHex(value) {
    return /^#[0-9a-f]{6}$/i.test(String(value || ""));
  }

  function setAccent(value, persist) {
    if (!validHex(value)) return;
    document.documentElement.style.setProperty("--app-accent", value);
    document.documentElement.style.setProperty("--ui-accent", value);
    document.documentElement.style.setProperty("--ui-accent-soft", "color-mix(in srgb, " + value + " 14%, transparent)");
    document.documentElement.style.setProperty("--ui-focus", "color-mix(in srgb, " + value + " 42%, transparent)");
    var hex = value.slice(1);
    var channels = [0, 2, 4].map(function (index) {
      var component = parseInt(hex.slice(index, index + 2), 16) / 255;
      return component <= 0.04045 ? component / 12.92 : Math.pow((component + 0.055) / 1.055, 2.4);
    });
    var luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    var blackContrast = (luminance + 0.05) / 0.05;
    var whiteContrast = 1.05 / (luminance + 0.05);
    document.documentElement.style.setProperty("--ui-accent-contrast", blackContrast >= whiteContrast ? "#0a0a0a" : "#fafafa");
    if (persist) {
      try { localStorage.setItem(STORAGE.accent, value); } catch (error) { /* Storage may be unavailable. */ }
    }
  }

  function setTheme(theme, persist) {
    var mode = ["dark", "light", "auto"].includes(theme) ? theme : "dark";
    if (window.Omorphia && window.Omorphia.theme && typeof window.Omorphia.theme.set === "function") {
      window.Omorphia.theme.set(mode);
    } else {
      document.documentElement.setAttribute("data-ui-theme", mode);
    }
    elements.themeSelect.value = mode;
    elements.themeTrigger.setAttribute("icon", mode === "light" ? "moon" : "sun");
    elements.themeTrigger.setAttribute("label", mode === "light" ? "Switch to dark theme" : "Switch to light theme");
    elements.themeTrigger.setAttribute("aria-label", mode === "light" ? "Switch to dark theme" : "Switch to light theme");
    if (persist) {
      try { localStorage.setItem(STORAGE.theme, mode); } catch (error) { /* Storage may be unavailable. */ }
    }
  }

  function bindEvents() {
    elements.search.addEventListener("ui-input", function (event) {
      state.query = event.detail && event.detail.value != null ? event.detail.value : "";
      if (!elements.table.hidden) {
        elements.table.setFilter(state.query);
        updateSummary();
      }
    });

    elements.typeFilter.addEventListener("ui-change", function (event) {
      state.type = event.detail && event.detail.value ? event.detail.value : "all";
      state.module = null;
      if (!elements.table.hidden) applyFilters();
    });

    elements.sidebar.addEventListener("ui-select", function (event) {
      var href = event.detail && event.detail.href ? event.detail.href : "";
      if (!href) return;
      event.preventDefault();
      state.module = href === "#all" ? null : href.slice(1);
      state.type = "all";
      elements.typeFilter.value = "all";
      if (!elements.table.hidden) applyFilters();
    });

    elements.retry.addEventListener("click", loadCatalogue);
    elements.appearanceTrigger.addEventListener("click", function () { elements.drawer.show(); });
    elements.appearanceClose.addEventListener("click", function () { elements.drawer.close("done"); });
    document.getElementById("reset-appearance").addEventListener("click", function () {
      setTheme("dark", true);
      setAccent("#C56A3C", true);
      elements.accentPicker.value = "#C56A3C";
      elements.themeSelect.value = "dark";
    });

    elements.themeTrigger.addEventListener("click", function () {
      var current = document.documentElement.getAttribute("data-ui-theme") || "dark";
      setTheme(current === "light" ? "dark" : "light", true);
    });

    elements.themeSelect.addEventListener("ui-change", function (event) {
      setTheme(event.detail && event.detail.value ? event.detail.value : "dark", true);
    });

    elements.accentPicker.addEventListener("ui-change", function (event) {
      var value = event.detail && (event.detail.value || event.detail.color);
      setAccent(value, true);
    });
  }

  function restorePreferences() {
    var theme = "dark";
    var accent = "#C56A3C";
    try {
      theme = localStorage.getItem(STORAGE.theme) || theme;
      accent = localStorage.getItem(STORAGE.accent) || accent;
    } catch (error) { /* Storage may be unavailable. */ }
    setTheme(theme, false);
    setAccent(accent, false);
    elements.accentPicker.value = accent;
    elements.themeSelect.value = theme;
  }

  function start() {
    configureTable();
    bindEvents();
    restorePreferences();
    loadCatalogue().catch(function (error) {
      elements.loading.hidden = true;
      elements.table.hidden = true;
      elements.error.hidden = false;
      elements.resultsDescription.textContent = "Catalogue loading failed: " + (error && error.message ? error.message : "Unknown error");
      elements.resultCount.textContent = "Unavailable";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
