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

  var STORAGE = { theme: "rust-everything-theme", accent: "rust-everything-accent", guide: "rust-everything-guide-seen" };
  var state = {
    modules: [],
    entries: [],
    recommendationData: { featured: [], recommended: {} },
    recommendationPromise: null,
    totalCount: 0,
    moduleObserver: null,
    cataloguePromise: null,
    searchPromise: null,
    module: null,
    type: "all",
    starredOnly: false,
    failures: [],
    exploreRequested: false,
    activeTreeId: null,
    guideQueued: false,
    unregisterCommands: null
  };

  var elements = {
    sidebar: document.getElementById("catalog-sidebar"),
    tree: document.getElementById("catalog-tree"),
    mobileNav: document.querySelector(".mobile-nav-button"),
    searchTrigger: document.getElementById("search-trigger"),
    guideTrigger: document.getElementById("guide-trigger"),
    landingExplore: document.getElementById("landing-explore"),
    tour: document.getElementById("first-visit-guide"),
    palette: document.getElementById("project-search"),
    typeFilter: document.getElementById("type-filter"),
    starredFilter: document.getElementById("starred-filter"),
    index: document.getElementById("directory-index-links"),
    directory: document.getElementById("directory-content"),
    loading: document.getElementById("loading-state"),
    empty: document.getElementById("empty-state"),
    clearStarred: document.getElementById("clear-starred"),
    error: document.getElementById("error-state"),
    retry: document.getElementById("retry-button"),
    total: document.getElementById("total-count"),
    resultCount: document.getElementById("result-count"),
    warning: document.getElementById("source-warning"),
    appearanceTrigger: document.getElementById("appearance-trigger"),
    heroAssistanceTrigger: document.getElementById("hero-assistance-trigger"),
    heroAssistance: document.getElementById("hero-assistance"),
    heroAssistanceClose: document.getElementById("hero-assistance-close"),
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
    var stack = [];
    var seen = new Set();
    var excluded = new Set((module.omitUrls || []).map(normalizeUrl));
    var sectionIndex = 0;

    lines.forEach(function (line) {
      var heading = line.match(/^(#{2,4})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        var level = heading[1].length;
        while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
        var section = {
          id: module.id + "-section-" + (++sectionIndex),
          title: cleanDescription(heading[2]),
          level: level,
          depth: level - 2,
          entries: [],
          children: []
        };
        if (stack.length) stack[stack.length - 1].children.push(section);
        else sections.push(section);
        stack.push(section);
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
      if (!name || !key || seen.has(key) || excluded.has(key)) return;
      seen.add(key);

      if (!stack.length) {
        stack.push({
          id: module.id + "-section-general",
          title: module.label,
          level: 2,
          depth: 0,
          entries: [],
          children: []
        });
        sections.push(stack[0]);
      }

      var entry = {
        id: module.id + "-" + entries.length,
        name: name,
        url: url,
        type: module.type,
        description: description,
        section: stack[stack.length - 1].title,
        sectionId: stack[stack.length - 1].id,
        moduleId: module.id,
        crate: crateMatch ? cleanDescription(crateMatch[1]) : "",
        crateUrl: crateMatch ? crateMatch[2] : "",
        featured: false,
        recommended: false
      };
      entries.push(entry);
      stack[stack.length - 1].entries.push(entry);
    });

    function prune(sectionList) {
      return sectionList.filter(function (section) {
        section.children = prune(section.children);
        return section.entries.length > 0 || section.children.length > 0;
      });
    }
    sections = prune(sections);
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

  function sectionHasVisibleEntries(section, query) {
    if (section.metadataOnly) return state.starredOnly ? section.starredCount > 0 : section.count > 0;
    if (section.entries.some(function (entry) { return isVisibleEntry(entry, query); })) return true;
    return section.children.some(function (child) { return sectionHasVisibleEntries(child, query); });
  }

    function isStarred(entry) {
    return entry.featured || entry.recommended;
  }

  function isVisibleEntry(entry, query) {
    if (state.starredOnly && !isStarred(entry)) return false;
    if (!query) return true;
    return [entry.name, entry.type, entry.description, entry.section, entry.moduleId]
      .join(" ").toLowerCase().includes(query);
  }

  function countVisibleEntries(section, query) {
    if (section.metadataOnly) return state.starredOnly ? section.starredCount : section.count;
    var own = section.entries.filter(function (entry) { return isVisibleEntry(entry, query); }).length;
    return own + section.children.reduce(function (sum, child) { return sum + countVisibleEntries(child, query); }, 0);
  }

    function treeSectionNode(section) {
    if (!sectionHasVisibleEntries(section, "")) return null;
    return {
      id: section.id,
      label: section.title,
      children: section.children.map(treeSectionNode).filter(Boolean)
    };
  }

  function setOmorphiaTooltip(target, content, layout) {
    if (!target || !content) return;
    var wrapper = target.parentElement;
    if (!wrapper || wrapper.localName !== "ui-tooltip") {
      var parent = target.parentNode;
      var next = target.nextSibling;
      wrapper = document.createElement("ui-tooltip");
      wrapper.setAttribute("placement", "right");
      wrapper.appendChild(target);
      parent.insertBefore(wrapper, next);
    }

    wrapper.setAttribute("content", content);
    wrapper.setAttribute("placement", "right");
    target.removeAttribute("title");

    if (layout === "tree-select") {
      wrapper.style.display = "flex";
      wrapper.style.flex = "1 1 auto";
      wrapper.style.minWidth = "0";
    } else if (layout === "tree-toggle") {
      wrapper.style.display = "grid";
      wrapper.style.flex = "0 0 24px";
      wrapper.style.width = "24px";
      wrapper.style.height = "26px";
      wrapper.style.placeItems = "center";
    } else if (layout === "sidebar-toggle") {
      wrapper.style.display = "block";
      wrapper.style.width = "100%";
    } else if (layout === "source-link") {
      wrapper.style.display = "inline-flex";
      wrapper.style.flex = "0 0 32px";
      wrapper.style.width = "32px";
      wrapper.style.height = "32px";
    }
  }

  function decorateTreeButtons() {
    if (elements.tree) {
      elements.tree.querySelectorAll(".ui-tree-row[data-node-id]").forEach(function (row) {
        var record = elements.tree.find(row.dataset.nodeId);
        var button = row.querySelector(".ui-tree-select");
        var toggle = row.querySelector(".ui-tree-toggle");
        if (record && button) {
          button.setAttribute("aria-label", record.node.label);
          setOmorphiaTooltip(button, record.node.label, "tree-select");
        }
        if (toggle) {
          setOmorphiaTooltip(
            toggle,
            toggle.getAttribute("aria-label") || "Toggle section",
            "tree-toggle"
          );
        }
      });
    }

    if (elements.sidebar) {
      var collapseButton = elements.sidebar.querySelector(".ui-side-foot .ui-side-link");
      if (collapseButton) {
        var action = elements.sidebar.mobile
          ? (elements.sidebar.hasAttribute("open") ? "Close navigation" : "Open navigation")
          : (elements.sidebar.collapsed ? "Expand sidebar" : "Collapse sidebar");
        collapseButton.setAttribute("aria-label", action);
        setOmorphiaTooltip(collapseButton, action, "sidebar-toggle");
      }

      var sourceLink = elements.sidebar.querySelector(".sidebar-foot a");
      if (sourceLink) {
        setOmorphiaTooltip(
          sourceLink,
          sourceLink.getAttribute("aria-label") || "View source on GitHub",
          "source-link"
        );
      }
    }
  }

  function renderTree(modules) {
    if (!elements.tree) return;
    var icons = {
      desktop: "monitor",
      systems: "server",
      development: "terminal",
      "ai-libraries": "brain-circuit",
      "systems-libraries": "network",
      "gui-libraries": "panels-top-left",
      resources: "book-open"
    };
    var nodes = modules.map(function (module) {
      return {
        id: module.id,
        label: module.label,
        icon: icons[module.id] || "folder",
        children: module.sections.map(treeSectionNode).filter(Boolean)
      };
    });

    var expandedBeforeRender = elements.tree.expanded || [];
    var validIds = new Set();
    function collectIds(items) {
      items.forEach(function (item) {
        validIds.add(String(item.id));
        collectIds(item.children || []);
      });
    }
    collectIds(nodes);

    elements.tree.data = nodes;
    elements.tree.expanded = expandedBeforeRender.filter(function (id) {
      return validIds.has(String(id));
    });
    if (state.activeTreeId && validIds.has(String(state.activeTreeId))) {
      syncTreeActiveNode(state.activeTreeId);
    } else {
      state.activeTreeId = null;
      elements.tree.value = [];
    }
    decorateTreeButtons();
  }

  function syncTreeActiveNode(id) {
    if (!elements.tree || !id) return;
    var found = elements.tree.find(id);
    if (!found) return;

    var expanded = new Set(elements.tree.expanded || []);
    var parent = found.parent;
    while (parent) {
      expanded.add(String(parent.id));
      var parentRecord = elements.tree.find(parent.id);
      parent = parentRecord ? parentRecord.parent : null;
    }

    var nextExpanded = Array.from(expanded);
    var currentExpanded = elements.tree.expanded || [];
    var changed = nextExpanded.length !== currentExpanded.length ||
      nextExpanded.some(function (value) { return currentExpanded.indexOf(value) < 0; });
    if (changed) elements.tree.expanded = nextExpanded;

    var selected = elements.tree.value || [];
    if (selected.length !== 1 || String(selected[0]) !== String(id)) {
      elements.tree.value = [String(id)];
    }
    state.activeTreeId = String(id);
    decorateTreeButtons();
  }

  function updateTreeActiveFromScroll() {
    if (!elements.tree || !elements.directory || elements.directory.hidden) return;
    var targets = elements.directory.querySelectorAll(".directory-module[id], .directory-section[id]");
    if (!targets.length) return;

    var marker = Math.max(104, Math.min(160, window.innerHeight * 0.22));
    var active = null;
    targets.forEach(function (target) {
      if (target.getBoundingClientRect().top <= marker) active = target;
    });
    if (active) {
      syncTreeActiveNode(active.id);
    } else if (state.activeTreeId) {
      state.activeTreeId = null;
      elements.tree.value = [];
      decorateTreeButtons();
    }
  }

  var treeScrollFrame = null;
  function scheduleTreeActiveUpdate() {
    if (treeScrollFrame !== null) return;
    treeScrollFrame = window.requestAnimationFrame(function () {
      treeScrollFrame = null;
      updateTreeActiveFromScroll();
      if (!("IntersectionObserver" in window)) loadNearbyModules();
    });
  }

  function findModuleForNode(id) {
    function contains(sections, targetId) {
      return sections.some(function (section) { return String(section.id) === String(targetId) || contains(section.children || [], targetId); });
    }
    return state.modules.find(function (module) { return String(module.id) === String(id) || contains(module.sections || [], id); }) || null;
  }
  async function navigateTreeNode(id) {
    var targetId = String(id), module = findModuleForNode(targetId);
    if (!module) return;
    if (elements.sidebar.mobile) elements.sidebar.closeMobile();
    await loadModule(module);
    if (!module.loaded) return;
    syncTreeActiveNode(targetId);
    if (window.history && typeof window.history.replaceState === "function") window.history.replaceState(null, "", "#" + targetId);
    scrollToElement(document.getElementById(targetId) ? targetId : module.id);
  }
  function loadHashTarget() {
    var targetId = "";
    try { targetId = decodeURIComponent(window.location.hash.replace(/^#/, "")); }
    catch (error) { targetId = window.location.hash.slice(1); }
    if (!targetId || targetId === "catalogue-start") return;
    var module = findModuleForNode(targetId);
    if (!module) return;
    document.body.classList.add("catalogue-open");
    loadModule(module).then(function () { if (document.getElementById(targetId)) scrollToElement(targetId); });
  }

    function scrollToElement(id) {
    var target = document.getElementById(id);
    if (!target) return;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function renderIndex(modules) {
    var icons = {
      desktop: "monitor",
      systems: "server",
      development: "terminal",
      "ai-libraries": "brain-circuit",
      "systems-libraries": "network",
      "gui-libraries": "panels-top-left",
      resources: "book-open"
    };
    elements.index.replaceChildren();
    var fragment = document.createDocumentFragment();
    modules.forEach(function (module) {
      var anchor = createAnchor(module.label, "#" + module.id, "index-link");
      var icon = document.createElement("ui-icon");
      icon.setAttribute("name", icons[module.id] || "folder");
      icon.setAttribute("size", "17");
      icon.setAttribute("aria-hidden", "true");

      var label = document.createElement("span");
      label.className = "index-link-label";
      label.textContent = module.label;

      var count = document.createElement("span");
      count.className = "index-link-count";
      count.textContent = module.visibleCount.toLocaleString();
      count.setAttribute("aria-hidden", "true");
      anchor.setAttribute("aria-label", module.label + ", " + module.visibleCount.toLocaleString() +
        (module.visibleCount === 1 ? " entry" : " entries"));

      anchor.replaceChildren(icon, label, count);
      fragment.appendChild(anchor);
    });
    elements.index.appendChild(fragment);
  }

  function appendStarMark(item, entry) {
    if (!isStarred(entry)) return;
    var marker = document.createElement("span");
    marker.className = "entry-star";
    marker.setAttribute("aria-label", entry.featured && entry.recommended
      ? "Featured and recommended"
      : entry.featured ? "Featured project" : "Recommended project");
    var star = document.createElement("ui-icon");
    star.setAttribute("name", "star");
    star.setAttribute("size", "13");
    star.setAttribute("label", "Starred recommendation");
    var label = document.createElement("span");
    label.className = "entry-star-label";
    label.textContent = entry.featured && entry.recommended
      ? "Featured · Recommended"
      : entry.featured ? "Featured" : "Recommended";
    marker.append(star, label);
    item.appendChild(marker);
  }

  function appendEntry(list, entry) {
    var item = document.createElement("li");
    item.className = "directory-entry";
    if (isStarred(entry)) item.classList.add("is-starred");

    appendStarMark(item, entry);
    item.appendChild(createAnchor(entry.name, entry.url, "project-link", true));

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

  function renderSectionTree(sections, query, module, fragments) {
    var output = document.createDocumentFragment();
    sections.forEach(function (section) {
      if (!sectionHasVisibleEntries(section, query)) return;

      var block = document.createElement("section");
      block.className = "directory-section depth-" + Math.min(section.depth, 2);
      block.id = section.id;

      var level = Math.min(5, section.level + 1);
      var heading = document.createElement("h" + level);
      heading.textContent = section.title;
      block.appendChild(heading);

      var visibleEntries = section.entries.filter(function (entry) { return isVisibleEntry(entry, query); });
      var starredEntries = [];
      var regularEntries = [];
      visibleEntries.forEach(function (entry) {
        (isStarred(entry) ? starredEntries : regularEntries).push(entry);
      });
      visibleEntries = starredEntries.concat(regularEntries);
      var total = countVisibleEntries(section, query);
      fragments.subsections.push({ id: section.id, title: section.title, count: total, depth: section.depth });

      if (visibleEntries.length) {
        var list = document.createElement("ul");
        list.className = "directory-list";
        visibleEntries.forEach(function (entry) { appendEntry(list, entry); });
        block.appendChild(list);
      }

      if (section.children.length) {
        var children = renderSectionTree(section.children, query, module, fragments);
        var inner = document.createElement("div");
        inner.className = "directory-section-inner";
        inner.appendChild(children);
        block.appendChild(inner);
      }
      output.appendChild(block);
    });
    return output;
  }

  function renderModule(module, query) {
    var root = document.createElement("section");
    root.className = "directory-module";
    root.id = module.id;
    var visibleCount = countVisibleEntries({ entries: [], children: module.sections }, query);
    module.visibleCount = visibleCount;
    var header = document.createElement("div");
    header.className = "module-heading";
    var title = document.createElement("h2");
    title.textContent = module.label;
    var count = document.createElement("span");
    count.className = "module-heading-count";
    count.textContent = visibleCount.toLocaleString() + (visibleCount === 1 ? " entry" : " entries");
    header.append(title, count);
    root.appendChild(header);
    var fragments = { subsections: [] };
    var body = renderSectionTree(module.sections, query, module, fragments);
    if (fragments.subsections.length > 1) {
      var nav = document.createElement("nav");
      nav.className = "module-subindex";
      nav.setAttribute("aria-label", "Subsections in " + module.label);
      fragments.subsections.forEach(function (section) {
        var link = createAnchor(section.title, "#" + section.id);
        link.appendChild(document.createTextNode(" (" + section.count.toLocaleString() + ")"));
        if (section.depth > 0) link.style.marginLeft = (section.depth * 14) + "px";
        nav.appendChild(link);
      });
      root.appendChild(nav);
    }
    root.appendChild(body);
    return root;
  }
  function renderModulePlaceholder(module) {
    var root = document.createElement("section");
    root.className = "directory-module directory-module-placeholder";
    root.id = module.id;
    root.dataset.moduleId = module.id;
    root.setAttribute("aria-busy", module.loading ? "true" : "false");
    var header = document.createElement("div");
    header.className = "module-heading";
    var title = document.createElement("h2");
    title.textContent = module.label;
    var count = document.createElement("span");
    count.className = "module-heading-count";
    count.textContent = module.visibleCount.toLocaleString() + (module.visibleCount === 1 ? " entry" : " entries");
    header.append(title, count);
    root.appendChild(header);
    if (module.error) {
      var message = document.createElement("p");
      message.className = "module-load-error";
      message.textContent = "This section could not be loaded. Check your connection and retry.";
      var retry = document.createElement("button");
      retry.className = "module-retry-button";
      retry.type = "button";
      retry.textContent = "Retry section";
      retry.addEventListener("click", function () { loadModule(module); });
      root.append(message, retry);
    } else {
      var note = document.createElement("p");
      note.className = "module-placeholder-note";
      note.textContent = module.loading ? "Loading this section…" : "This section loads as you browse.";
      var skeleton = document.createElement("ui-skeleton");
      skeleton.className = "module-load-skeleton";
      skeleton.setAttribute("variant", "text");
      skeleton.setAttribute("lines", "4");
      skeleton.setAttribute("label", "Loading " + module.label);
      root.append(note, skeleton);
    }
    return root;
  }

    function renderModulePlaceholderState(module) {
    var placeholders = elements.directory.querySelectorAll(".directory-module-placeholder[data-module-id]");
    for (var i = 0; i < placeholders.length; i++) {
      if (placeholders[i].dataset.moduleId !== module.id) continue;
      placeholders[i].replaceWith(module.loaded ? renderModule(module, "") : renderModulePlaceholder(module));
      scheduleTreeActiveUpdate();
      return;
    }
  }

  function getVisibleModules() {
    return state.modules.filter(function (module) {
      if (state.module && module.id !== state.module) return false;
      if (state.type !== "all" && module.type !== state.type) return false;
      module.visibleCount = module.loaded
        ? countVisibleEntries({ entries: [], children: module.sections }, "")
        : (state.starredOnly ? module.starredCount : module.count);
      return module.visibleCount > 0;
    });
  }

    function renderDirectory() {
    var modules = getVisibleModules();
    var visibleCount = modules.reduce(function (sum, module) { return sum + module.visibleCount; }, 0);
    elements.total.textContent = state.totalCount.toLocaleString();
    elements.resultCount.textContent = visibleCount.toLocaleString() + (visibleCount === 1 ? " entry" : " entries");
    elements.directory.replaceChildren();
    renderIndex(modules);
    renderTree(modules);
    if (!visibleCount) {
      elements.directory.hidden = true;
      elements.empty.hidden = false;
    } else {
      elements.directory.hidden = false;
      elements.empty.hidden = true;
      var fragment = document.createDocumentFragment();
      modules.forEach(function (module) {
        fragment.appendChild(module.loaded ? renderModule(module, "") : renderModulePlaceholder(module));
      });
      elements.directory.appendChild(fragment);
      observeModulePlaceholders();
    }
    elements.starredFilter.classList.toggle("is-active", state.starredOnly);
    elements.starredFilter.setAttribute("aria-pressed", String(state.starredOnly));
    scheduleTreeActiveUpdate();
  }
  function observeModulePlaceholders() {
    if (state.moduleObserver) { state.moduleObserver.disconnect(); state.moduleObserver = null; }
    var placeholders = elements.directory.querySelectorAll(".directory-module-placeholder[data-module-id]");
    if (!placeholders.length) return;
    if ("IntersectionObserver" in window) {
      state.moduleObserver = new IntersectionObserver(function (observations) {
        observations.forEach(function (observation) {
          if (!observation.isIntersecting) return;
          var module = state.modules.find(function (item) { return item.id === observation.target.dataset.moduleId; });
          state.moduleObserver.unobserve(observation.target);
          if (module) loadModule(module);
        });
      }, { rootMargin: "480px 0px 480px 0px", threshold: 0.01 });
      placeholders.forEach(function (placeholder) { state.moduleObserver.observe(placeholder); });
    } else loadNearbyModules();
  }
  function loadNearbyModules() {
    if (!elements.directory || elements.directory.hidden) return;
    elements.directory.querySelectorAll(".directory-module-placeholder[data-module-id]").forEach(function (placeholder) {
      var rect = placeholder.getBoundingClientRect();
      if (rect.bottom >= -480 && rect.top <= window.innerHeight + 480) {
        var module = state.modules.find(function (item) { return item.id === placeholder.dataset.moduleId; });
        if (module) loadModule(module);
      }
    });
  }

    function updateSourceWarning() {
    if (state.failures.length) {
      elements.warning.hidden = false;
      elements.warning.textContent = "Some catalogue data could not be loaded: " + state.failures.join("; ");
    } else elements.warning.hidden = true;
  }
  function loadRecommendations() {
    if (!state.recommendationPromise) {
      state.recommendationPromise = fetch("catalog/recommendations.json")
        .then(function (response) {
          if (!response.ok) throw new Error("catalog/recommendations.json returned HTTP " + response.status);
          return response.json();
        })
        .catch(function (error) {
          state.failures.push("Recommendation metadata: " + (error.message || "request failed"));
          updateSourceWarning();
          return { featured: [], recommended: {} };
        });
    }
    return state.recommendationPromise;
  }
  function applyRecommendations(data, targetModule) {
    state.recommendationData = data || { featured: [], recommended: {} };
    var featured = new Set((state.recommendationData.featured || []).map(normalizeUrl));
    var modules = targetModule ? [targetModule] : state.modules.filter(function (module) { return module.loaded; });
    modules.forEach(function (module) {
      var map = state.recommendationData.recommended && state.recommendationData.recommended[module.id]
        ? state.recommendationData.recommended[module.id] : {};
      module.entries.forEach(function (entry) {
        entry.featured = featured.has(normalizeUrl(entry.url));
        entry.recommended = Object.keys(map).some(function (sectionTitle) {
          return sectionTitle.toLowerCase() === entry.section.toLowerCase() &&
            normalizeUrl(map[sectionTitle]) === normalizeUrl(entry.url);
        });
      });
    });
  }
  async function loadModule(module, options) {
    options = options || {};
    if (!module || module.loaded) return module;
    if (module.loadingPromise) return module.loadingPromise;
    module.loading = true;
    module.error = "";
    module.loadingPromise = Promise.all([
      fetch(module.file).then(function (response) {
        if (!response.ok) throw new Error(module.file + " returned HTTP " + response.status);
        return response.text();
      }),
      loadRecommendations()
    ]).then(function (results) {
      var parsed = parseModule(results[0], module);
      module.sections = parsed.sections;
      module.entries = parsed.entries;
      module.loaded = true;
      module.error = "";
      applyRecommendations(results[1], module);
      state.entries = state.modules.reduce(function (all, item) {
        return item.loaded ? all.concat(item.entries) : all;
      }, []);
      updateSourceWarning();
      return module;
    }).catch(function (error) {
      module.error = error && error.message ? error.message : "request failed";
      var failure = module.file + ": " + module.error;
      if (state.failures.indexOf(failure) < 0) state.failures.push(failure);
      updateSourceWarning();
      return null;
    }).then(function (result) {
      module.loading = false;
      module.loadingPromise = null;
      if (!options.silent) renderModulePlaceholderState(module);
      return result;
    });
    return module.loadingPromise;
  }
  async function ensureAllModulesLoaded() {
    if (state.cataloguePromise) await state.cataloguePromise;
    if (!state.modules.length) return;
    var pending = state.modules.filter(function (module) { return !module.loaded; });
    var cursor = 0;
    async function worker() {
      while (cursor < pending.length) {
        var module = pending[cursor++];
        await loadModule(module, { silent: true });
      }
    }
    await Promise.all([worker(), worker()]);
    renderDirectory();
  }

    function buildCommands() {
    if (state.unregisterCommands) state.unregisterCommands();
    var commands = [{
      id: "navigate-all", label: "Browse all sections", group: "Navigate",
      description: "Show the full Rust Everything directory", icon: "layout-dashboard",
      keywords: ["home", "catalogue", "all projects"],
      onSelect: function () {
        state.module = null; state.type = "all"; state.starredOnly = false;
        elements.typeFilter.value = "all"; renderDirectory(); scrollToElement("main-content");
      }
    }, {
      id: "navigate-starred", label: "Show featured and recommended projects", group: "Navigate",
      description: "Filter the directory to star-marked picks", icon: "star",
      keywords: ["star", "featured", "recommended", "best"],
      onSelect: function () {
        state.module = null; state.type = "all"; state.starredOnly = true;
        elements.typeFilter.value = "all"; renderDirectory(); scrollToElement("results-title");
      }
    }];
    state.modules.forEach(function (module) {
      commands.push({
        id: "module-" + module.id, label: module.label, group: "Sections",
        description: module.count.toLocaleString() + " entries", icon: "folder",
        keywords: [module.type, "category", "module"],
        onSelect: function () { navigateTreeNode(module.id); }
      });
      function addSectionCommands(sections) {
        sections.forEach(function (section) {
          commands.push({
            id: "section-" + section.id, label: section.title,
            group: module.label + " / Subsections", description: module.label,
            icon: "book-open", keywords: [module.type, module.label, "topic"],
            onSelect: function () { navigateTreeNode(section.id); }
          });
          addSectionCommands(section.children || []);
        });
      }
      addSectionCommands(module.sections || []);
      module.entries.forEach(function (entry) {
        commands.push({
          id: "project-" + entry.id, label: entry.name,
          group: module.label + " / " + entry.section,
          description: entry.description || entry.section,
          icon: isStarred(entry) ? "star" : "external-link",
          keywords: [entry.section, module.label, entry.type, entry.crate || ""],
          href: entry.url, target: "_blank"
        });
      });
    });
    state.unregisterCommands = elements.palette.register(commands);
  }
  async function openSearch() {
    if (state.searchPromise) return state.searchPromise;
    state.searchPromise = ensureAllModulesLoaded().then(function () {
      buildCommands(); elements.palette.open();
    }).catch(function (error) {
      state.failures.push("Search preparation: " + (error.message || "request failed"));
      updateSourceWarning(); buildCommands(); elements.palette.open();
    }).then(function (result) { state.searchPromise = null; return result; });
    return state.searchPromise;
  }

    async function loadCatalogue() {
    elements.loading.hidden = false;
    elements.directory.hidden = true;
    elements.empty.hidden = true;
    elements.error.hidden = true;
    elements.warning.hidden = true;
    elements.resultCount.textContent = "Loading catalogue index";
    if (state.moduleObserver) { state.moduleObserver.disconnect(); state.moduleObserver = null; }
    try {
      var response = await fetch("catalog/manifest.json");
      if (!response.ok) throw new Error("catalog/manifest.json returned HTTP " + response.status);
      var manifestData = await response.json();
      if (!manifestData || !Array.isArray(manifestData.modules)) throw new Error("The catalogue manifest is invalid.");
      function hydrateSections(sections) {
        return (sections || []).map(function (section) {
          return {
            id: section.id, title: section.title, level: section.level, depth: section.depth,
            count: section.count || 0, starredCount: section.starredCount || 0,
            metadataOnly: true, entries: [], children: hydrateSections(section.children)
          };
        });
      }
      var manifestById = new Map(manifestData.modules.map(function (module) { return [module.id, module]; }));
      state.modules = MODULES.map(function (definition) {
        var metadata = manifestById.get(definition.id);
        if (!metadata) throw new Error("Missing module metadata for " + definition.id);
        return {
          id: definition.id, label: definition.label, type: definition.type, file: definition.file,
          count: metadata.count, starredCount: metadata.starredCount || 0,
          omitUrls: metadata.omitUrls || [], sections: hydrateSections(metadata.sections),
          entries: [], loaded: false, loading: false, loadingPromise: null, error: "",
          visibleCount: metadata.count
        };
      });
      state.totalCount = Number(manifestData.totalCount) || state.modules.reduce(function (sum, module) { return sum + module.count; }, 0);
      state.entries = [];
      state.failures = [];
      state.recommendationData = { featured: [], recommended: {} };
      state.recommendationPromise = null;
      elements.loading.hidden = true;
      buildCommands();
      renderDirectory();
      maybeStartFirstVisitGuide();
      var hash = "";
      try { hash = decodeURIComponent(window.location.hash.replace(/^#/, "")); }
      catch (error) { hash = window.location.hash.slice(1); }
      if (hash && findModuleForNode(hash)) {
        document.body.classList.add("catalogue-open");
        loadHashTarget();
      }
    } catch (error) {
      elements.loading.hidden = true; elements.directory.hidden = true;
      elements.error.hidden = false; elements.resultCount.textContent = "Unavailable";
    }
  }

    function configureGuide() {
    elements.tour.steps = [
      {
        selector: "#directory-index-links",
        title: "Jump between sections",
        description: "Use these links to move through the catalogue modules and their subsections."
      },
      {
        selector: "#search-trigger",
        title: "Search the catalogue",
        description: "Search projects, sections and descriptions. Press Ctrl + Shift + K on Windows or Command + Shift + K on macOS to open search from anywhere."
      },
      {
        selector: "#type-filter",
        title: "Filter by type",
        description: "Narrow the list to applications, development tools, libraries, or resources."
      },
      {
        selector: "#starred-filter",
        title: "Find recommended projects",
        description: "Show only the featured projects and recommended starting points."
      },
      {
        selector: "#appearance-trigger",
        title: "Adjust the appearance",
        description: "Choose a light or dark theme and customize the accent colour."
      }
    ];
  }

  function guideWasSeen() {
    try { return localStorage.getItem(STORAGE.guide) === "1"; }
    catch (error) { return false; }
  }

  function startGuide() {
    if (!state.modules.length) return false;
    var started = elements.tour.start();
    if (started) {
      try { localStorage.setItem(STORAGE.guide, "1"); } catch (error) { /* Storage may be unavailable. */ }
    }
    return started;
  }

  function maybeStartFirstVisitGuide() {
    if (!state.exploreRequested || !state.modules.length || guideWasSeen() || state.guideQueued) return;
    state.guideQueued = true;
    window.setTimeout(function () {
      state.guideQueued = false;
      if (state.exploreRequested && !guideWasSeen()) startGuide();
    }, 520);
  }

  function validHex(value) { return /^#[0-9a-f]{6}$/i.test(String(value || "")); }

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
    if (persist) {
      try { localStorage.setItem(STORAGE.theme, mode); } catch (error) { /* Storage may be unavailable. */ }
    }
  }

  function bindEvents() {
    function setHeroAssistanceOpen(open) {
      elements.heroAssistance.hidden = !open;
      elements.heroAssistanceTrigger.setAttribute("aria-expanded", String(open));
      if (open) {
        var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        elements.heroAssistance.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start"
        });
        elements.heroAssistanceClose.focus({ preventScroll: true });
      } else {
        elements.heroAssistanceTrigger.focus();
      }
    }
    elements.heroAssistanceTrigger.addEventListener("click", function () {
      setHeroAssistanceOpen(elements.heroAssistance.hidden);
    });
    elements.heroAssistanceClose.addEventListener("click", function () {
      setHeroAssistanceOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !elements.heroAssistance.hidden) {
        setHeroAssistanceOpen(false);
      }
    });

    elements.landingExplore.addEventListener("click", function (event) {
      event.preventDefault();
      document.body.classList.add("catalogue-open");
      state.exploreRequested = true;
      window.location.hash = "catalogue-start";
      window.requestAnimationFrame(function () {
        observeModulePlaceholders();
        scrollToElement("catalogue-start");
        var start = document.getElementById("catalogue-start");
        if (start) start.focus({ preventScroll: true });
        maybeStartFirstVisitGuide();
      });
    });
    elements.mobileNav.addEventListener("click", function () { elements.sidebar.openMobile(); });
    elements.searchTrigger.addEventListener("click", openSearch);
    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && String(event.key).toLowerCase() === "k") {
        event.preventDefault(); openSearch();
      }
    });
    elements.guideTrigger.addEventListener("click", startGuide);
    elements.typeFilter.addEventListener("ui-change", function (event) {
      state.type = event.detail && event.detail.value ? event.detail.value : "all";
      state.module = null;
      renderDirectory();
    });
    elements.starredFilter.addEventListener("click", async function () {
      var next = !state.starredOnly;
      if (next) await ensureAllModulesLoaded();
      state.starredOnly = next; renderDirectory();
    });
    elements.clearStarred.addEventListener("click", function () {
      state.starredOnly = false;
      renderDirectory();
    });
    elements.tree.addEventListener("ui-change", function (event) {
      var node = event.detail && event.detail.node;
      if (node && node.id) navigateTreeNode(node.id);
    });
    elements.tree.addEventListener("ui-activate", function (event) {
      var id = event.detail && event.detail.id;
      if (id) navigateTreeNode(id);
    });
    elements.tree.addEventListener("ui-expand", decorateTreeButtons);
    elements.sidebar.addEventListener("ui-toggle", decorateTreeButtons);
    window.addEventListener("scroll", scheduleTreeActiveUpdate, { passive: true });
    window.addEventListener("resize", scheduleTreeActiveUpdate);
    window.addEventListener("hashchange", function () { scheduleTreeActiveUpdate(); loadHashTarget(); });
    elements.retry.addEventListener("click", function () { state.cataloguePromise = loadCatalogue(); });
    elements.appearanceTrigger.addEventListener("click", function () { elements.drawer.show(); });
    elements.appearanceClose.addEventListener("click", function () { elements.drawer.close("done"); });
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
    configureGuide();
    bindEvents();
    restorePreferences();
    state.cataloguePromise = loadCatalogue();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
