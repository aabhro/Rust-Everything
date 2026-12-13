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

  var PAGE_SIZE = 50;

  var STORAGE = { theme: "rust-everything-theme", accent: "rust-everything-accent", guide: "rust-everything-guide-seen" };
  var state = {
    modules: [],
    entries: [],
    totalCount: 0,
    cataloguePromise: null,
    sectionObserver: null,
    sectionTargets: [],
    sectionTargetMap: new Map(),
    chunkCache: new Map(),
    searchWorker: null,
    searchReady: false,
    searchRequestId: 0,
    pendingSearchQuery: "",
    paletteBaseCommands: [],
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

  function sectionHasVisibleEntries(section) {
    return state.starredOnly ? section.starredCount > 0 : section.count > 0;
  }

    function isStarred(entry) {
    return entry.featured || entry.recommended;
  }

  function countVisibleEntries(section) {
    return state.starredOnly ? section.starredCount : section.count;
  }
  function sectionEntryCount(section) {
    return state.starredOnly ? (section.starredIndices || []).length : (section.entryCount || 0);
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
    if (active) syncTreeActiveNode(active.id);
    else if (state.activeTreeId) {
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
      if (!("IntersectionObserver" in window)) loadNearbySections();
    });
  }
  function findSectionInTree(sections, targetId) {
    for (var i = 0; i < sections.length; i++) {
      var section = sections[i];
      if (String(section.id) === String(targetId)) return section;
      var child = findSectionInTree(section.children || [], targetId);
      if (child) return child;
    }
    return null;
  }
  function findModuleForNode(id) {
    return state.modules.find(function (module) {
      return String(module.id) === String(id) || Boolean(findSectionInTree(module.sections || [], id));
    }) || null;
  }
  async function navigateTreeNode(id) {
    var targetId = String(id);
    var module = findModuleForNode(targetId);
    if (!module) return;
    var section = findSectionInTree(module.sections || [], targetId);
    if (section && sectionEntryCount(section) > 0 && section.container) {
      await loadSectionPage(section, module, 0, section.container);
    }
    if (elements.sidebar.mobile) elements.sidebar.closeMobile();
    syncTreeActiveNode(targetId);
    if (window.history && typeof window.history.replaceState === "function") {
      window.history.replaceState(null, "", "#" + targetId);
    }
    scrollToElement(targetId);
  }
  function loadHashTarget() {
    var targetId = "";
    try { targetId = decodeURIComponent(window.location.hash.replace(/^#/, "")); }
    catch (error) { targetId = window.location.hash.slice(1); }
    if (!targetId || targetId === "catalogue-start") return;
    var module = findModuleForNode(targetId);
    if (!module) return;
    document.body.classList.add("catalogue-open");
    var section = findSectionInTree(module.sections || [], targetId);
    var ready = section && sectionEntryCount(section) > 0 && section.container
      ? loadSectionPage(section, module, 0, section.container)
      : Promise.resolve();
    ready.then(function () {
      if (document.getElementById(targetId)) scrollToElement(targetId);
    });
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
    marker.setAttribute("title", marker.getAttribute("aria-label"));
    var star = document.createElement("ui-icon");
    star.setAttribute("name", "star");
    star.setAttribute("size", "13");
    star.setAttribute("aria-hidden", "true");
    marker.appendChild(star);
    item.appendChild(marker);
  }

  function getProjectPlatforms(description) {
    var source = String(description || "");
    var definitions = [
      { id: "windows", label: "Windows", pattern: /\bwindows\b/i, icon: "https://cdn.simpleicons.org/windows/9CA3AF", fallback: "monitor" },
      { id: "linux", label: "Linux", pattern: /\blinux\b/i, icon: "https://cdn.simpleicons.org/linux/9CA3AF", fallback: "terminal" },
      { id: "macos", label: "macOS", pattern: /\bmac\s?os\b|\bmacosx?\b|\bos\s?x\b/i, icon: "https://cdn.simpleicons.org/apple/9CA3AF", fallback: "laptop" },
      { id: "android", label: "Android", pattern: /\bandroid\b/i, icon: "https://cdn.simpleicons.org/android/9CA3AF", fallback: "smartphone" },
      { id: "ios", label: "iOS", pattern: /\bios\b/i, icon: "https://cdn.simpleicons.org/apple/9CA3AF", fallback: "smartphone" },
      { id: "web", label: "Web", pattern: /\bwebassembly\b|\bwasm\b|\bbrowser(?:-based)?\b|\bweb[- ]based\b|\bweb app(?:lication)?\b/i, icon: "" }
    ];
    var found = definitions.filter(function (platform) {
      if (!platform.pattern.test(source)) return false;
      var match = platform.pattern.exec(source);
      var context = source.slice(Math.max(0, match.index - 24), match.index).toLowerCase();
      return !/(?:not\s+(?:available|supported)(?:\s+officially)?\s+(?:on|for)|does\s+not\s+support|(?:no|without|except|unsupported|unavailable)\s+(?:officially\s+)?(?:on|for)?)\s*$/.test(context);
    });
    if (found.length) return found;
    if (/\bcross[- ]platform\b/i.test(source)) {
      return [{ id: "cross-platform", label: "Cross-platform", icon: "", generic: true }];
    }
    return [];
  }

  function appendProjectPopover(item, entry, link) {
    var panel = document.createElement("div");
    panel.className = "entry-popover";
    panel.id = "project-info-" + entry.id;
    panel.setAttribute("role", "tooltip");
    link.setAttribute("aria-describedby", panel.id);

    var heading = document.createElement("div");
    heading.className = "entry-popover-heading";
    var name = document.createElement("strong");
    name.textContent = entry.name;
    heading.appendChild(name);
    panel.appendChild(heading);

    var description = document.createElement("p");
    description.className = "entry-popover-description";
    description.textContent = entry.description || "No description has been added to the catalogue yet.";
    panel.appendChild(description);

    var platforms = getProjectPlatforms(entry.description);
    var platformRow = document.createElement("div");
    platformRow.className = "entry-popover-platforms";
    var platformLabel = document.createElement("span");
    platformLabel.className = "entry-popover-label";
    platformLabel.textContent = "Platforms noted";
    platformRow.appendChild(platformLabel);
    var platformList = document.createElement("div");
    platformList.className = "entry-platform-list";
    if (!platforms.length) {
      var unknown = document.createElement("span");
      unknown.className = "entry-platform-unknown";
      unknown.textContent = "Not specified";
      platformList.appendChild(unknown);
    } else {
      platforms.forEach(function (platform) {
        var chip = document.createElement("span");
        chip.className = "entry-platform-chip";
        if (platform.icon) {
          var image = document.createElement("img");
          image.src = platform.icon;
          image.alt = "";
          image.loading = "lazy";
          image.decoding = "async";
          image.referrerPolicy = "no-referrer";
          image.addEventListener("error", function () {
            var fallback = document.createElement("ui-icon");
            fallback.setAttribute("name", platform.fallback || "monitor");
            fallback.setAttribute("size", "14");
            fallback.setAttribute("aria-hidden", "true");
            if (image.parentNode) image.parentNode.replaceChild(fallback, image);
          }, { once: true });
          chip.appendChild(image);
        } else {
          var icon = document.createElement("ui-icon");
          icon.setAttribute("name", platform.generic ? "layers" : "globe");
          icon.setAttribute("size", "14");
          icon.setAttribute("aria-hidden", "true");
          chip.appendChild(icon);
        }
        var label = document.createElement("span");
        label.textContent = platform.label;
        chip.appendChild(label);
        platformList.appendChild(chip);
      });
    }
    platformRow.appendChild(platformList);
    panel.appendChild(platformRow);

    var metadata = document.createElement("div");
    metadata.className = "entry-popover-meta";
    var category = document.createElement("span");
    category.textContent = entry.type || "Catalogue entry";
    metadata.appendChild(category);
    if (entry.section) {
      var subsection = document.createElement("span");
      subsection.textContent = entry.section;
      metadata.appendChild(subsection);
    }
    if (entry.crate) {
      var crate = document.createElement("span");
      crate.className = "entry-popover-crate";
      crate.textContent = "Crate: " + entry.crate;
      metadata.appendChild(crate);
    }
    panel.appendChild(metadata);
    item.appendChild(panel);
  }

  function appendPopoverTag(parent, value) {
    var tag = document.createElement("span");
    tag.className = "entry-popover-tag";
    tag.textContent = value;
    parent.appendChild(tag);
  }

  function makeShortDescription(value) {
    var source = String(value || "")
      .replace(/\\s*\\[!\\[[^\\]]*\\]\\([^)]+\\)\\]\\([^)]+\\)/g, " ")
      .replace(/!\\[[^\\]]*\\]\\([^)]+\\)/g, " ")
      .replace(/\\[([^\\]]+)\\]\\(https?:\\/\\/[^)]+\\)/g, "$1")
      .replace(/\\*\\*([^*]+)\\*\\*/g, "$1")
      .replace(/\\*([^*]+)\\*/g, "$1")
      .replace(/\\s+/g, " ")
      .trim()
      .replace(/[—–]/g, "-");
    if (!source) return "";

    var fragments = source.split(/[,;.!?]+|\\s+(?:that|which|with|featuring|supporting|including|built with|powered by|using|and|inspired by)\\s+/i);
    var generic = /^(?:cross[- ]platform|open[- ]source|free|lightweight|simple|modern|secure|private|self[- ]hosted|enterprise|full[- ]featured|fast|blazing[- ]fast|high[- ]performance|powerful|rust[- ]powered|rust|tauri|desktop|application|app|software)$/i;
    var output = [];

    fragments.forEach(function (phrase) {
      phrase = phrase
        .replace(/^[\\s"'“”()[\\]-]+|[\\s"'“”()[\\]-]+$/g, "")
        .replace(/^(?:and|or|a|an|the|is|offers|provides|supports|features|with|for|built with|powered by|powered|by)\\s+/i, "")
        .trim();
      phrase = phrase.replace(/^(?:(?:cross[- ]platform|open[- ]source|free|lightweight|simple|modern|secure|private|self[- ]hosted|enterprise|full[- ]featured|fast|blazing[- ]fast|high[- ]performance|powerful)\\s+)+/i, "").trim();
      phrase = phrase.replace(/\\s+(?:and|or|with|for|by|to|of|from)$/i, "").trim();
      if (!phrase || generic.test(phrase)) return;

      var words = phrase.split(/\\s+/);
      if (words.length === 1 && !/^[A-Z0-9][A-Za-z0-9+.#/-]{1,}$/.test(phrase)) return;
      if (/^(?:Windows|Linux|Android|macOS|iOS)$/i.test(phrase)) return;
      if (words.length > 5) phrase = words.slice(0, 5).join(" ");
      phrase = phrase.charAt(0).toUpperCase() + phrase.slice(1);

      if (!output.some(function (item) { return item.toLowerCase() === phrase.toLowerCase(); })) output.push(phrase);
    });

    return output.slice(0, 3).join(" / ") || source.split(/\\s+/).slice(0, 5).join(" ");
  }

  function appendEntry(list, entry) {
    var item = document.createElement("li");
    item.className = "directory-entry";
    if (isStarred(entry)) item.classList.add("is-starred");

    appendStarMark(item, entry);
    var link = createAnchor(entry.name, entry.url, "project-link", true);
    item.appendChild(link);

    var summaryText = makeShortDescription(entry.description);
    if (summaryText) {
      var separator = document.createTextNode(" - ");
      separator.className = "entry-summary-separator";
      item.appendChild(separator);

      var summary = document.createElement("span");
      summary.className = "entry-summary";
      summary.textContent = summaryText;
      item.appendChild(summary);
    }

    appendProjectPopover(item, entry, link);
    list.appendChild(item);
  }

  function renderSectionTree(sections, module, fragments) {
    var output = document.createDocumentFragment();
    sections.forEach(function (section) {
      if (!sectionHasVisibleEntries(section)) return;
      var block = document.createElement("section");
      block.className = "directory-section depth-" + Math.min(section.depth, 2);
      block.id = section.id;

      var level = Math.min(5, section.level + 1);
      var heading = document.createElement("h" + level);
      heading.textContent = section.title;
      var count = document.createElement("span");
      count.className = "directory-section-count";
      var visibleCount = countVisibleEntries(section);
      count.textContent = visibleCount.toLocaleString();
      count.setAttribute("aria-label", visibleCount.toLocaleString() + " entries");
      heading.appendChild(count);
      block.appendChild(heading);

      fragments.subsections.push({ id: section.id, title: section.title, count: visibleCount, depth: section.depth });

      var ownCount = sectionEntryCount(section);
      if (ownCount > 0) {
        var container = document.createElement("div");
        container.className = "section-results";
        container.dataset.sectionId = section.id;
        container.setAttribute("aria-live", "polite");
        var note = document.createElement("p");
        note.className = "section-loading-note";
        note.textContent = "Entries load as this section comes into view.";
        container.appendChild(note);
        section.container = container;
        section.module = module;
        section.loadedPageKey = "";
        block.dataset.loadSection = section.id;
        block.appendChild(container);
        state.sectionTargets.push({ target: block, section: section, module: module, container: container });
        state.sectionTargetMap.set(section.id, { section: section, module: module, container: container, target: block });
      }

      if (section.children.length) {
        var children = renderSectionTree(section.children, module, fragments);
        var inner = document.createElement("div");
        inner.className = "directory-section-inner";
        inner.appendChild(children);
        block.appendChild(inner);
      }
      output.appendChild(block);
    });
    return output;
  }

  function renderModule(module) {
    var root = document.createElement("section");
    root.className = "directory-module";
    root.id = module.id;
    module.visibleCount = state.starredOnly ? module.starredCount : module.count;

    var header = document.createElement("div");
    header.className = "module-heading";
    var title = document.createElement("h2");
    title.textContent = module.label;
    var count = document.createElement("span");
    count.className = "module-heading-count";
    count.textContent = module.visibleCount.toLocaleString() + (module.visibleCount === 1 ? " entry" : " entries");
    header.append(title, count);
    root.appendChild(header);

    var fragments = { subsections: [] };
    var body = renderSectionTree(module.sections, module, fragments);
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

  function findChunkForIndex(module, index) {
    var low = 0, high = module.chunks.length - 1;
    while (low <= high) {
      var middle = (low + high) >> 1;
      var chunk = module.chunks[middle];
      if (index < chunk.start) high = middle - 1;
      else if (index >= chunk.start + chunk.count) low = middle + 1;
      else return chunk;
    }
    return null;
  }

  function loadDataChunk(chunk) {
    var cached = state.chunkCache.get(chunk.file);
    if (cached) {
      state.chunkCache.delete(chunk.file);
      state.chunkCache.set(chunk.file, cached);
      return cached;
    }
    var promise = fetch(chunk.file, { cache: "force-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error(chunk.file + " returned HTTP " + response.status);
        return response.json();
      })
      .catch(function (error) {
        state.chunkCache.delete(chunk.file);
        throw error;
      });
    state.chunkCache.set(chunk.file, promise);
    while (state.chunkCache.size > 16) state.chunkCache.delete(state.chunkCache.keys().next().value);
    return promise;
  }

  async function fetchEntriesAtOffsets(module, offsets) {
    var groups = new Map();
    offsets.forEach(function (offset) {
      var chunk = findChunkForIndex(module, offset);
      if (!chunk) throw new Error("No data chunk contains catalogue entry " + offset + ".");
      if (!groups.has(chunk.file)) groups.set(chunk.file, chunk);
    });
    var loaded = new Map();
    await Promise.all(Array.from(groups.entries()).map(async function (pair) {
      loaded.set(pair[0], { chunk: pair[1], records: await loadDataChunk(pair[1]) });
    }));
    return offsets.map(function (offset) {
      var chunk = findChunkForIndex(module, offset);
      var recordSet = loaded.get(chunk.file);
      return recordSet.records[offset - chunk.start];
    }).filter(Boolean);
  }

  function renderSectionPlaceholder(container, message, retry) {
    container.replaceChildren();
    var note = document.createElement("p");
    note.className = "section-loading-note";
    note.textContent = message;
    container.appendChild(note);
    if (retry) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "section-retry-button";
      button.textContent = "Retry section";
      button.addEventListener("click", function () {
        var target = state.sectionTargetMap.get(container.dataset.sectionId);
        if (target) loadSectionPage(target.section, target.module, 0, target.container, true);
      });
      container.appendChild(button);
    }
  }

  function renderSectionPage(container, entries, section, module, page, totalEntries) {
    container.replaceChildren();
    var list = document.createElement("ul");
    list.className = "directory-list";
    entries.forEach(function (entry) { appendEntry(list, entry); });
    container.appendChild(list);

    var totalPages = Math.max(1, Math.ceil(totalEntries / PAGE_SIZE));
    if (totalPages > 1) {
      var pagination = document.createElement("nav");
      pagination.className = "section-pagination";
      pagination.setAttribute("aria-label", "Pages in " + section.title);
      var previous = document.createElement("button");
      previous.type = "button";
      previous.className = "section-page-button";
      previous.textContent = "Previous";
      previous.disabled = page <= 0;
      previous.addEventListener("click", function () {
        loadSectionPage(section, module, page - 1, container);
      });
      var status = document.createElement("span");
      status.className = "section-page-status";
      status.textContent = "Page " + (page + 1).toLocaleString() + " of " + totalPages.toLocaleString();
      var next = document.createElement("button");
      next.type = "button";
      next.className = "section-page-button";
      next.textContent = "Next";
      next.disabled = page >= totalPages - 1;
      next.addEventListener("click", function () {
        loadSectionPage(section, module, page + 1, container);
      });
      pagination.append(previous, status, next);
      container.appendChild(pagination);
    }
  }

  // Build a page in display order without materializing or sorting an entire section:
  // starred/recommended entries first, followed by the remaining catalogue order.
  function orderedSectionOffsets(section, start, count) {
    var first = section.entryStart || 0;
    var total = section.entryCount || 0;
    var starred = section.starredIndices || [];
    var last = Math.min(total, start + count);
    var offsets = [];

    function starredThrough(offset) {
      var low = 0, high = starred.length;
      while (low < high) {
        var middle = (low + high) >> 1;
        if (starred[middle] <= offset) low = middle + 1;
        else high = middle;
      }
      return low;
    }

    for (var position = start; position < last; position++) {
      if (position < starred.length) {
        offsets.push(starred[position]);
        continue;
      }

      // Find the (position - starred.length + 1)th non-starred entry.
      var wanted = position - starred.length + 1;
      var low = first, high = first + total - 1;
      while (low < high) {
        var middle = (low + high) >> 1;
        var nonStarredThrough = middle - first + 1 - starredThrough(middle);
        if (nonStarredThrough >= wanted) high = middle;
        else low = middle + 1;
      }
      offsets.push(low);
    }
    return offsets;
  }

  async function loadSectionPage(section, module, page, container, force) {
    container = container || section.container;
    if (!container || !container.isConnected) return;
    var mode = state.starredOnly ? "starred" : "all";
    var totalEntries = mode === "starred"
      ? (section.starredIndices || []).length
      : (section.entryCount || 0);
    if (!totalEntries) return;

    var totalPages = Math.max(1, Math.ceil(totalEntries / PAGE_SIZE));
    page = Math.max(0, Math.min(page, totalPages - 1));
    var pageKey = mode + ":" + page;
    if (!force && section.loadedPageKey === pageKey) return;
    if (section.pendingPageKey === pageKey && section.pendingPagePromise && section.pendingContainer === container) {
      return section.pendingPagePromise;
    }

    section.pendingPageKey = pageKey;
    section.pendingContainer = container;
    section.pageRequestToken = (section.pageRequestToken || 0) + 1;
    var requestToken = section.pageRequestToken;
    container.setAttribute("aria-busy", "true");
    if (force || !container.querySelector(".directory-list")) renderSectionPlaceholder(container, "Loading " + section.title + "…");

    var start = page * PAGE_SIZE;
    var offsets = mode === "starred"
      ? (section.starredIndices || []).slice(start, start + PAGE_SIZE)
      : orderedSectionOffsets(section, start, PAGE_SIZE);

    section.pendingPagePromise = fetchEntriesAtOffsets(module, offsets).then(function (entries) {
      if (section.pageRequestToken !== requestToken || !container.isConnected || section.container !== container) return;
      renderSectionPage(container, entries, section, module, page, totalEntries);
      section.loadedPageKey = pageKey;
      container.removeAttribute("aria-busy");
    }).catch(function (error) {
      if (section.pageRequestToken !== requestToken || !container.isConnected || section.container !== container) return;
      renderSectionPlaceholder(container, "Could not load this section: " + error.message, true);
      container.removeAttribute("aria-busy");
    }).then(function (result) {
      if (section.pageRequestToken === requestToken && section.pendingContainer === container) {
        section.pendingPageKey = "";
        section.pendingPagePromise = null;
        section.pendingContainer = null;
      }
      return result;
    });
    return section.pendingPagePromise;
  }

  function observeSectionTargets() {
    if (state.sectionObserver) { state.sectionObserver.disconnect(); state.sectionObserver = null; }
    if (!state.sectionTargets.length) return;
    if ("IntersectionObserver" in window) {
      state.sectionObserver = new IntersectionObserver(function (observations) {
        observations.forEach(function (observation) {
          if (!observation.isIntersecting) return;
          var target = state.sectionTargetMap.get(observation.target.dataset.loadSection);
          if (!target) return;
          state.sectionObserver.unobserve(observation.target);
          loadSectionPage(target.section, target.module, 0, target.container);
        });
      }, { rootMargin: "700px 0px 700px 0px", threshold: 0.01 });
      state.sectionTargets.forEach(function (item) { state.sectionObserver.observe(item.target); });
    } else loadNearbySections();
  }

  function loadNearbySections() {
    state.sectionTargets.forEach(function (item) {
      var rect = item.target.getBoundingClientRect();
      if (rect.bottom >= -700 && rect.top <= window.innerHeight + 700) {
        loadSectionPage(item.section, item.module, 0, item.container);
      }
    });
  }

    function getVisibleModules() {
    return state.modules.filter(function (module) {
      if (state.module && module.id !== state.module) return false;
      if (state.type !== "all" && module.type !== state.type) return false;
      module.visibleCount = state.starredOnly ? module.starredCount : module.count;
      return module.visibleCount > 0;
    });
  }

    function renderDirectory() {
    var modules = getVisibleModules();
    var visibleCount = modules.reduce(function (sum, module) { return sum + module.visibleCount; }, 0);
    elements.total.textContent = state.totalCount.toLocaleString();
    elements.resultCount.textContent = visibleCount.toLocaleString() + (visibleCount === 1 ? " entry" : " entries");
    elements.directory.replaceChildren();
    state.sectionTargets = [];
    state.sectionTargetMap = new Map();
    renderIndex(modules);
    renderTree(modules);

    if (!visibleCount) {
      elements.directory.hidden = true;
      elements.empty.hidden = false;
    } else {
      elements.directory.hidden = false;
      elements.empty.hidden = true;
      var fragment = document.createDocumentFragment();
      modules.forEach(function (module) { fragment.appendChild(renderModule(module)); });
      elements.directory.appendChild(fragment);
      observeSectionTargets();
    }

    elements.starredFilter.classList.toggle("is-active", state.starredOnly);
    elements.starredFilter.setAttribute("aria-pressed", String(state.starredOnly));
    scheduleTreeActiveUpdate();
  }

    function updateSourceWarning() {
    if (state.failures.length) {
      elements.warning.hidden = false;
      elements.warning.textContent = "Some catalogue data could not be loaded: " + state.failures.join("; ");
    } else elements.warning.hidden = true;
  }

  function buildCommands() {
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
    });
    state.paletteBaseCommands = commands;
    elements.palette.commands = commands;
  }

  function ensureSearchWorker() {
    if (state.searchWorker) return state.searchWorker;
    try { state.searchWorker = new Worker("catalog/search-worker.js"); }
    catch (error) {
      elements.palette.announce("Search could not start in this browser.");
      return null;
    }
    state.searchWorker.addEventListener("message", function (event) {
      var message = event.data || {};
      if (message.type === "ready") {
        state.searchReady = true;
        if (state.pendingSearchQuery) sendSearchQuery(state.pendingSearchQuery);
      } else if (message.type === "results") {
        if (message.requestId !== state.searchRequestId) return;
        var results = (message.results || []).map(function (entry) {
          return {
            id: "project-" + entry.id,
            label: entry.name,
            group: entry.moduleLabel + " / " + entry.section,
            description: entry.description || entry.section,
            icon: entry.featured || entry.recommended ? "star" : "external-link",
            keywords: [entry.searchText || "", entry.section, entry.moduleLabel, entry.type, entry.crate || "", entry.isNew ? "new" : ""],
            href: entry.url,
            target: "_blank"
          };
        });
        elements.palette.commands = state.paletteBaseCommands.concat(results);
        elements.palette.render();
        elements.palette.announce(results.length.toLocaleString() +
          (results.length === 1 ? " project found." : " projects found."));
      } else if (message.type === "error") {
        elements.palette.announce("Search index could not be loaded. Close and try again.");
      }
    });
    state.searchWorker.addEventListener("error", function () {
      elements.palette.announce("Search worker failed to start.");
    });
    state.searchWorker.postMessage({
      type: "init",
      searchFiles: state.modules.reduce(function (files, module) {
        return files.concat(module.searchChunks || []);
      }, [])
    });
    return state.searchWorker;
  }

  function sendSearchQuery(query) {
    if (!state.searchWorker || !state.searchReady) return;
    state.pendingSearchQuery = query;
    var requestId = ++state.searchRequestId;
    state.searchWorker.postMessage({ type: "query", query: query, requestId: requestId });
  }

  function handlePaletteInput() {
    var query = elements.palette.input ? elements.palette.input.value.trim() : "";
    state.pendingSearchQuery = query;
    if (!query) {
      state.searchRequestId++;
      elements.palette.commands = state.paletteBaseCommands;
      elements.palette.render();
      return;
    }
    ensureSearchWorker();
    if (state.searchReady) sendSearchQuery(query);
    else elements.palette.announce("Preparing the search index…");
  }

  function openSearch() {
    elements.palette.commands = state.paletteBaseCommands;
    elements.palette.open();
  }

    async function loadCatalogue() {
    elements.loading.hidden = false;
    elements.directory.hidden = true;
    elements.empty.hidden = true;
    elements.error.hidden = true;
    elements.warning.hidden = true;
    elements.resultCount.textContent = "Loading catalogue index";

    if (state.sectionObserver) { state.sectionObserver.disconnect(); state.sectionObserver = null; }
    try {
      var response = await fetch("catalog/manifest.json", { cache: "no-cache" });
      if (!response.ok) throw new Error("catalog/manifest.json returned HTTP " + response.status);
      var manifestData = await response.json();
      if (!manifestData || manifestData.version !== 2 || !Array.isArray(manifestData.modules)) {
        throw new Error("The catalogue manifest is invalid or outdated. Regenerate it with the catalogue build script.");
      }

      function hydrateSections(sections) {
        return (sections || []).map(function (section) {
          return {
            id: section.id, title: section.title, level: section.level, depth: section.depth,
            count: section.count || 0, starredCount: section.starredCount || 0,
            entryStart: section.entryStart || 0, entryCount: section.entryCount || 0,
            starredIndices: section.starredIndices || [], children: hydrateSections(section.children),
            container: null, loadedPageKey: "", pendingPageKey: "", pendingPagePromise: null,
            pendingContainer: null, pageRequestToken: 0
          };
        });
      }

      state.modules = manifestData.modules.map(function (metadata) {
        return {
          id: metadata.id, label: metadata.label, type: metadata.type,
          count: metadata.count, starredCount: metadata.starredCount || 0,
          chunks: metadata.chunks || [], searchChunks: metadata.searchChunks || [],
          sections: hydrateSections(metadata.sections)
        };
      });
      state.totalCount = Number(manifestData.totalCount) ||
        state.modules.reduce(function (sum, module) { return sum + module.count; }, 0);
      state.entries = [];
      state.failures = [];
      state.chunkCache.clear();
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
      elements.loading.hidden = true;
      elements.directory.hidden = true;
      elements.error.hidden = false;
      elements.resultCount.textContent = "Unavailable";
      elements.warning.hidden = false;
      elements.warning.textContent = error && error.message ? error.message : "The catalogue index could not be loaded.";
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

  var accentPointerActive = false;
  var pendingAccentValue = "";

  function applyPendingAccent() {
    if (!pendingAccentValue) return;
    var value = pendingAccentValue;
    pendingAccentValue = "";
    setAccent(value, true);
  }

  function setAccent(value, persist) {
    if (!validHex(value)) return;
    // The stylesheet derives the other accent tokens from --app-accent.
    // Updating only the source token avoids redundant document-wide invalidations.
    document.documentElement.style.setProperty("--app-accent", value);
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
        observeSectionTargets();
        scrollToElement("catalogue-start");
        var start = document.getElementById("catalogue-start");
        if (start) start.focus({ preventScroll: true });
        maybeStartFirstVisitGuide();
      });
    });
    elements.mobileNav.addEventListener("click", function () { elements.sidebar.openMobile(); });
    elements.searchTrigger.addEventListener("click", openSearch);
    elements.palette.addEventListener("input", handlePaletteInput);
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
    elements.starredFilter.addEventListener("click", function () {
      state.starredOnly = !state.starredOnly;
      renderDirectory();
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
    // Omorphia emits ui-change for every pointer move while the colour wheel is dragged.
    // Keep that live preview inside the picker and recolour the page only on release.
    document.addEventListener("pointerdown", function (event) {
      if (elements.accentPicker.contains(event.target)) accentPointerActive = true;
    }, true);
    function finishAccentPointer() {
      if (!accentPointerActive) return;
      accentPointerActive = false;
      applyPendingAccent();
    }
    document.addEventListener("pointerup", finishAccentPointer, true);
    document.addEventListener("pointercancel", finishAccentPointer, true);

    elements.accentPicker.addEventListener("ui-change", function (event) {
      var value = event.detail && (event.detail.value || event.detail.color);
      if (!validHex(value)) return;
      if (accentPointerActive) {
        pendingAccentValue = value;
        return;
      }
      setAccent(value, true);
    });
    document.getElementById("reset-appearance").addEventListener("click", function () {
      accentPointerActive = false;
      pendingAccentValue = "";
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
