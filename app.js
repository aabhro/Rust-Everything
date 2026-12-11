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
  var state = { modules: [], entries: [], visibleCount: 0, module: null, type: "all", query: "", failures: [] };

  var elements = {
    sidebar: document.getElementById("catalog-sidebar"),
    mobileNav: document.querySelector(".mobile-nav-button"),
    search: document.getElementById("catalog-search"),
    typeFilter: document.getElementById("type-filter"),
    index: document.getElementById("directory-index-links"),
    indexHint: document.getElementById("index-hint"),
    directory: document.getElementById("directory-content"),
    loading: document.getElementById("loading-state"),
    empty: document.getElementById("empty-state"),
    clearSearch: document.getElementById("clear-search"),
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
    var sections = [];
    var entries = [];
    var currentSection = null;
    var seen = new Set();
    var sectionIndex = 0;

    lines.forEach(function (line) {
      var heading = line.match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        currentSection = {
          id: module.id + "-section-" + (++sectionIndex),
          title: cleanDescription(heading[2]),
          depth: heading[1].length,
          entries: []
        };
        sections.push(currentSection);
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

      if (!currentSection) {
        currentSection = {
          id: module.id + "-section-general",
          title: module.label,
          depth: 2,
          entries: []
        };
        sections.push(currentSection);
      }

      var entry = {
        id: module.id + "-" + entries.length,
        name: name,
        url: url,
        type: module.type,
        description: description,
        section: currentSection.title,
        sectionId: currentSection.id,
        moduleId: module.id,
        crate: crateMatch ? cleanDescription(crateMatch[1]) : "",
        crateUrl: crateMatch ? crateMatch[2] : ""
      };
      entries.push(entry);
      currentSection.entries.push(entry);
    });

    sections = sections.filter(function (section) { return section.entries.length > 0; });
    return {
      id: module.id,
      label: module.label,
      type: module.type,
      file: module.file,
      entries: entries,
      sections: sections
    };
  }

  function createAnchor(label, href, className, external) {
    var anchor = document.createElement("a");
    anchor.className = className || "";
    anchor.href = href;
    anchor.textContent = label;
    if (external) {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    return anchor;
  }

  function matchesEntry(entry, query) {
    if (!query) return true;
    return [entry.name, entry.type, entry.description, entry.section, entry.moduleId]
      .join(" ").toLowerCase().includes(query);
  }

  function getVisibleModules() {
    var query = state.query.trim().toLowerCase();
    return state.modules.filter(function (module) {
      if (state.module && module.id !== state.module) return false;
      if (state.type !== "all" && module.type !== state.type) return false;
      var count = 0;
      module.sections.forEach(function (section) {
        count += section.entries.filter(function (entry) { return matchesEntry(entry, query); }).length;
      });
      module.visibleCount = count;
      return count > 0;
    });
  }

  function setActiveNavigation() {
    var currentHref = state.module ? "#" + state.module : "#all";
    elements.sidebar.querySelectorAll("ui-sidebar-item[href]").forEach(function (item) {
      item.toggleAttribute("active", item.getAttribute("href") === currentHref);
    });
  }

  function renderIndex(modules) {
    elements.index.replaceChildren();
    var fragment = document.createDocumentFragment();
    modules.forEach(function (module) {
      var anchor = createAnchor(module.label, "#" + module.id, "index-link");
      var count = document.createElement("span");
      count.className = "index-link-count";
      count.textContent = module.visibleCount.toLocaleString();
      anchor.appendChild(count);
      fragment.appendChild(anchor);
    });
    elements.index.appendChild(fragment);
    elements.indexHint.textContent = state.query
      ? "Sections containing matching entries"
      : "Jump to a catalogue module";
  }

  function appendEntry(list, entry) {
    var item = document.createElement("li");
    item.className = "directory-entry";
    item.appendChild(createAnchor(entry.name, entry.url, "", true));

    if (entry.description) {
      var separator = document.createElement("span");
      separator.className = "entry-separator";
      separator.textContent = "—";
      var description = document.createElement("span");
      description.className = "entry-description";
      description.textContent = entry.description;
      item.append(separator, description);
    }

    if (entry.crateUrl) {
      item.appendChild(createAnchor("crate: " + (entry.crate || "crates.io"), entry.crateUrl, "entry-crate", true));
    }
    list.appendChild(item);
  }

  function renderModule(module, query) {
    var root = document.createElement("section");
    root.className = "directory-module";
    root.id = module.id;

    var header = document.createElement("div");
    header.className = "module-heading";
    var title = document.createElement("h2");
    title.textContent = module.label;
    var count = document.createElement("span");
    count.textContent = module.visibleCount.toLocaleString() + " entries";
    header.append(title, count);
    root.appendChild(header);

    var visibleSections = module.sections.map(function (section) {
      return {
        source: section,
        entries: section.entries.filter(function (entry) { return matchesEntry(entry, query); })
      };
    }).filter(function (section) { return section.entries.length > 0; });

    if (visibleSections.length > 1) {
      var subindex = document.createElement("nav");
      subindex.className = "module-subindex";
      subindex.setAttribute("aria-label", "Sections in " + module.label);
      visibleSections.forEach(function (section) {
        subindex.appendChild(createAnchor(section.source.title, "#" + section.source.id));
      });
      root.appendChild(subindex);
    }

    var groups = document.createElement("div");
    groups.className = "directory-groups";

    visibleSections.forEach(function (section) {
      var block = document.createElement("section");
      block.className = "directory-block";
      block.id = section.source.id;
      var level = Math.min(5, Math.max(3, section.source.depth + 1));
      var heading = document.createElement("h" + level);
      heading.textContent = section.source.title;
      block.appendChild(heading);

      var list = document.createElement("ul");
      list.className = "directory-list";
      section.entries.forEach(function (entry) { appendEntry(list, entry); });
      block.appendChild(list);
      groups.appendChild(block);
    });

    root.appendChild(groups);
    return root;
  }

  function renderDirectory() {
    var query = state.query.trim().toLowerCase();
    var modules = getVisibleModules();
    var visibleCount = modules.reduce(function (sum, module) { return sum + module.visibleCount; }, 0);
    state.visibleCount = visibleCount;

    elements.total.textContent = state.entries.length.toLocaleString();
    elements.resultCount.textContent = visibleCount.toLocaleString() + (visibleCount === 1 ? " entry" : " entries");
    elements.directory.replaceChildren();
    renderIndex(modules);

    if (!visibleCount) {
      elements.directory.hidden = true;
      elements.empty.hidden = false;
    } else {
      elements.directory.hidden = false;
      elements.empty.hidden = true;
      var fragment = document.createDocumentFragment();
      modules.forEach(function (module) { fragment.appendChild(renderModule(module, query)); });
      elements.directory.appendChild(fragment);
    }

    var selectedModule = MODULES.find(function (module) { return module.id === state.module; });
    var heading = selectedModule ? selectedModule.label : (state.type === "all" ? "Directory" : state.type);
    elements.resultsTitle.textContent = query ? "Search results" : heading;
    elements.breadcrumb.textContent = heading;
    if (query) {
      elements.resultsDescription.textContent = "Matches for “" + state.query.trim() + "” across the catalogue.";
    } else if (selectedModule) {
      elements.resultsDescription.textContent = "Browse categories and projects in this module.";
    } else if (state.type !== "all") {
      elements.resultsDescription.textContent = "Browse " + state.type.toLowerCase() + " by category.";
    } else {
      elements.resultsDescription.textContent = "Browse all seven catalogue modules, grouped by their original Markdown headings.";
    }
    setActiveNavigation();
  }

  async function loadCatalogue() {
    elements.loading.hidden = false;
    elements.directory.hidden = true;
    elements.empty.hidden = true;
    elements.error.hidden = true;
    elements.warning.hidden = true;
    elements.resultCount.textContent = "Loading";

    var loaded = await Promise.allSettled(MODULES.map(async function (module) {
      var response = await fetch(module.file, { cache: "no-cache" });
      if (!response.ok) throw new Error(module.file + " returned HTTP " + response.status);
      return parseModule(await response.text(), module);
    }));

    var modules = [];
    var failures = [];
    var seenGlobal = new Set();
    loaded.forEach(function (result, index) {
      if (result.status === "fulfilled") {
        var module = result.value;
        module.sections.forEach(function (section) {
          section.entries = section.entries.filter(function (entry) {
            var key = normalizeUrl(entry.url);
            if (seenGlobal.has(key)) return false;
            seenGlobal.add(key);
            return true;
          });
        });
        module.sections = module.sections.filter(function (section) { return section.entries.length > 0; });
        module.entries = module.sections.reduce(function (all, section) { return all.concat(section.entries); }, []);
        modules.push(module);
      } else {
        failures.push(MODULES[index].file + ": " + (result.reason && result.reason.message ? result.reason.message : "request failed"));
      }
    });

    var entries = modules.reduce(function (all, module) { return all.concat(module.entries); }, []);
    if (!entries.length) {
      state.modules = [];
      state.entries = [];
      elements.loading.hidden = true;
      elements.error.hidden = false;
      elements.resultCount.textContent = "Unavailable";
      elements.resultsDescription.textContent = "No catalogue modules could be read.";
      return;
    }

    state.modules = modules;
    state.entries = entries;
    state.failures = failures;
    elements.loading.hidden = true;
    renderDirectory();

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
    elements.mobileNav.addEventListener("click", function () { elements.sidebar.openMobile(); });
    elements.search.addEventListener("ui-input", function (event) {
      state.query = event.detail && event.detail.value != null ? event.detail.value : "";
      renderDirectory();
    });
    elements.typeFilter.addEventListener("ui-change", function (event) {
      state.type = event.detail && event.detail.value ? event.detail.value : "all";
      state.module = null;
      renderDirectory();
    });
    elements.sidebar.addEventListener("ui-select", function (event) {
      var href = event.detail && event.detail.href ? event.detail.href : "";
      if (!href) return;
      event.preventDefault();
      state.module = href === "#all" ? null : href.slice(1);
      state.type = "all";
      elements.typeFilter.value = "all";
      renderDirectory();
    });
    elements.clearSearch.addEventListener("click", function () {
      state.query = "";
      elements.search.value = "";
      renderDirectory();
    });
    elements.retry.addEventListener("click", loadCatalogue);
    elements.appearanceTrigger.addEventListener("click", function () { elements.drawer.show(); });
    elements.appearanceClose.addEventListener("click", function () { elements.drawer.close("done"); });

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
    document.getElementById("reset-appearance").addEventListener("click", function () {
      setTheme("dark", true);
      setAccent("#C56A3C", true);
      elements.accentPicker.value = "#C56A3C";
      elements.themeSelect.value = "dark";
    });
    window.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        var input = elements.search.querySelector("input");
        if (input) input.focus();
      }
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
    bindEvents();
    restorePreferences();
    loadCatalogue().catch(function (error) {
      elements.loading.hidden = true;
      elements.directory.hidden = true;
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
