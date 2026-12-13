# Rust Everything — Development, Launch & Growth Roadmap

> **Purpose:** This is the project's shared source of truth for launch preparation, publicity, discoverability, and sustainable community growth. Read it before planning promotional or growth work. Keep the checkboxes and progress log current so future contributors and agents can resume without relying on chat history.

**Last reviewed:** 2026-12-13  
**Overall status:** Preparation  
**Primary objective:** Help more people discover, use, improve, and contribute to Rust Everything. Stars are a useful visibility signal, but they are not the only measure of success.

---

## 1. Project positioning

### One-line description

> A searchable, community-curated directory of Rust applications, desktop tools, developer utilities, libraries, and frameworks.

### What makes this project worth sharing?

Rust Everything should be presented as a **discovery experience**, not merely another long list of links.

Its strengths are:

- A browsable website, rather than requiring visitors to read one enormous README.
- A broad catalogue spanning everyday desktop software, customization, developer tooling, infrastructure, libraries, and resources.
- Categories and subsections that help visitors find projects by use case.
- A practical starting point for people looking for Rust-powered alternatives and tools.
- A visible contribution path with project-suggestion and bug-report issue templates, plus a pull-request template.

### Audience

Prioritize people who can use, improve, or share the catalogue:

1. Rust developers and people exploring the Rust ecosystem.
2. Windows and desktop users looking for Rust-powered software.
3. Open-source maintainers whose projects belong in the catalogue.
4. Developers, library authors, and people building with Rust.
5. Curators, technical writers, and open-source contributors.

### Positioning rule

Do not try to win by claiming to be the largest or most complete Rust list. Differentiate through browsing, useful categorization, practical discovery, and approachable contributions. Keep comparisons with other directories respectful and factual.

---

## 2. Current baseline

Snapshot captured on **2026-12-13** from the GitHub repository metadata and the committed catalogue manifest. This is a dated baseline, not a live counter; refresh it during each campaign review.

| Item | Baseline | Required action |
|---|---:|---|
| GitHub stars | 0 | Track growth over time; never solicit artificial stars |
| Forks | 0 | Track outside reuse and contribution activity |
| Open issues | 0 | Review new suggestions and bug reports during weekly maintenance |
| Repository description | "A rust alternative to default apps." | Replace with the broader one-line description above |
| GitHub website field | Empty | Set to the live catalogue after validating it |
| Repository topics | None | Add accurate discovery topics |
| Recognized repository license | MIT detected | Keep the code/data licensing distinction documented |
| Social preview | Not verified | Create and set a branded preview image |
| Catalogue browser | Published at https://aabhro.github.io/Rust-Everything/ | Recheck the live experience and key flows before launch |
| Committed catalogue manifest | 1,351 unique records across 7 modules | Keep README and catalogue-index counts synchronized with the generated manifest |
| Latest main-branch checks | Deploy, catalogue validation, and section-order validation passed for `d40f0f3` on 2026-12-13 | Recheck after each relevant change; workflow success is not a substitute for browser QA |

### Existing groundwork — already present

- [x] Interactive catalogue website and seven catalogue modules.
- [x] Ferris mascot hero and an Explore action.
- [x] Search, category browsing, and starred/featured discovery.
- [x] Inline Assistance section with issue and pull-request guidance.
- [x] Project-suggestion and bug-report issue templates.
- [x] Pull-request template and contribution instructions.
- [x] A public catalogue index and source/attribution documentation.

Do not redo completed groundwork unless an audit finds a regression. Verify the live site before announcing that any feature works.

---

## 3. Phase 0 — repository launch readiness

**Priority: P0 · Complete these before the main public launch.**

- [ ] **Update the GitHub description.** Use: "A searchable, community-curated directory of Rust applications, desktop tools, developer utilities, libraries, and frameworks."
- [ ] **Set the GitHub website field.** Use https://aabhro.github.io/Rust-Everything/; open it in a clean browser session and confirm the live deployment works first.
- [ ] **Add repository topics.** Suggested starting set: rust, rust-ecosystem, rust-tools, rust-applications, rust-libraries, developer-tools, curated-list, open-source, awesome-list. Only retain topics that accurately describe the repository.
- [x] **Resolve licensing.** Merged and verified: original software/code under MIT ([LICENSE](../LICENSE)); original catalogue records and descriptive metadata under CC0 1.0 ([dataLicense.md](dataLicense.md)); upstream `awesome-rust` CC0 attribution retained in [sources.md](sources.md); third-party materials retain their own terms. GitHub now detects the repository's MIT license.
- [ ] **Create a GitHub social preview.** Recommended canvas: 1280 × 640. Use Ferris, the project name, and the short positioning line. Keep the typography large, the composition simple, and the image readable at small preview sizes.
- [ ] **Polish the README above the fold.** Make the purpose, live browser link, scope, and contribution route obvious without scrolling. Keep all entry counts accurate and dated or clearly described as approximate.
- [ ] **Check the website end-to-end.** Test desktop and mobile layouts, direct section links, navigation, search, filters, theme selection, and the Assistance section. Confirm GitHub links and issue-template links work.
- [ ] **Check catalogue health.** Spot-check project URLs, remove obvious duplicates, and correct stale or unsupported platform/status claims. Do not claim every record has been individually revalidated unless it has.
- [ ] **Check the contribution funnel.** Inspect the rendered issue and PR templates. Confirm contributors can find the contribution guide from both the website and README.

**Phase 0 exit criteria:** repository metadata is accurate; the license decision is resolved; the README and preview explain the project; the live website and contribution path have been tested.

---

## 4. Phase 1 — launch assets and story

**Priority: P1 · Prepare these before outreach.**

- [ ] **Record a 10–15 second walkthrough.** Suggested sequence: Ferris hero → Explore → browse a module → search/filter → open Assistance. Show the real site and avoid fabricated UI or unverified counts.
- [ ] **Prepare three clean screenshots.** Capture (1) the hero, (2) a readable catalogue section, and (3) the search/navigation or contribution guide. Use current production pages.
- [ ] **Create platform-appropriate media.** Keep a high-quality video master; export a lightweight GIF only where a platform benefits from it. Add captions or short on-screen labels so the clip works without audio.
- [ ] **Add a compact preview to the README.** Prefer one strong screenshot or lightweight demo link over a large gallery that pushes important information down the page.
- [ ] **Prepare a short launch description.** Use the project positioning line from Section 1 and link directly to the browser.
- [ ] **Prepare three genuinely useful editorial posts:**
  - "Rust apps that can replace everyday Windows software" — practical desktop discoveries, with caveats about platform support and feature parity.
  - "The Rust developer toolkit" — editors, terminals, build tools, debuggers, formatters, and other development utilities.
  - "Beyond applications: exploring the Rust ecosystem" — libraries, frameworks, infrastructure, and specialist projects.
- [ ] **Prepare a short maintainer introduction.** Explain why the catalogue was started, what problem the browser solves, what is included, and what kinds of contributions would help.

**Asset quality checklist:** accurate, current, readable on mobile, no unlicensed third-party artwork, no unsupported performance or completeness claims, and no misleading compatibility claims.

---

## 5. Phase 2 — public launch and outreach

**Priority: P1 · Launch selectively, not everywhere at once.**

Before posting to any community, re-read its current rules, pinned posts, and moderation guidance. Platform policies change; the channel notes below are a starting strategy, not permanent permission to post.

### Channel order

1. **Rust subreddit — [r/rust](https://www.reddit.com/r/rust/).** Participate in the appropriate weekly project/showcase thread when its current rules permit. Do not assume a standalone promotional post is allowed. Lead with what the catalogue helps Rust readers discover and invite specific feedback.
2. **DEV Community — [Show DEV](https://dev.to/t/showdev).** Publish a useful project showcase with screenshots or a short walkthrough. Explain the problem, the design, how the catalogue is organized, and how readers can contribute.
3. **Hacker News — [news.ycombinator.com](https://news.ycombinator.com/).** Consider a normal link submission with a factual title and concise description. Do not label it "Show HN" unless the current rules clearly make the project eligible for that format. Do not ask for votes.
4. **Open-source subreddit — [r/opensource](https://www.reddit.com/r/opensource/).** Consider after the repository licensing position is clear. Follow current self-promotion rules and provide useful context rather than a bare link.
5. **Lobsters — [lobste.rs](https://lobste.rs/).** Lower priority. Participate genuinely first and verify current self-promotion/account-activity requirements before considering a submission.

Other communities (Rust forums, Discord servers, newsletters, social networks, or project directories) should be approached only when their audience is relevant and their posting rules are understood.

### Posting sequence

- [ ] Complete Phase 0 and Phase 1.
- [ ] Select one channel and check its current rules on the day of posting.
- [ ] Tailor the post to that community; do not cross-post identical copy everywhere.
- [ ] Link directly to the live browser and, where useful, to a relevant catalogue section.
- [ ] Include one clear invitation: try the browser, point out a missing project, or suggest a category improvement.
- [ ] Reply constructively to genuine questions and feedback.
- [ ] Record the date, destination, post URL, and outcome in the progress log.
- [ ] Wait for meaningful new material before posting another announcement to the same community.

### Outreach principles

- Be transparent that this is a project by its maintainer.
- Make the post useful even to someone who does not click or star the repository.
- Invite feedback and contributions; do not ask for star exchanges, coordinated votes, or artificial engagement.
- Do not spam communities, tag maintainers without a reason, or send unsolicited bulk messages.
- Never claim endorsements, partnerships, traffic, or user numbers without evidence.
- Obtain maintainer approval before publishing from project or personal accounts. Agents may prepare drafts, but must not publish them without explicit approval.

---

## 6. Phase 3 — ongoing discovery and community growth

**Priority: P2 · Build a useful recurring habit after launch.**

### Weekly maintenance

- [ ] Review newly suggested projects and open issues.
- [ ] Verify candidate projects against the contribution criteria in [contributing.md](contributing.md).
- [ ] Review a small batch of catalogue links and descriptions for obvious staleness.
- [ ] Merge useful, well-reviewed contributions and thank contributors.
- [ ] Prepare a focused "discoveries this week" post only when there are genuinely useful new additions or improvements.
- [ ] Record meaningful changes in the progress log.

### Monthly review

- [ ] Refresh GitHub stars, forks, open issues, and contributor counts.
- [ ] Review website traffic and referral sources if analytics are configured and available.
- [ ] Review which catalogue sections and outgoing links attract interest, if reliable aggregate data is available.
- [ ] Count project suggestions, submitted pull requests, accepted contributions, and outside contributors.
- [ ] Identify stale or underrepresented categories.
- [ ] Choose the next month's content theme based on actual gaps and audience feedback.
- [ ] Update this roadmap's baseline, status, and progress log.

### Editorial series

Publish only when each installment adds real value. Possible subjects:

- Rust-powered desktop software worth trying.
- Alternatives for common Windows workflows.
- Useful Rust command-line tools.
- Rust developer tools that improve everyday work.
- Libraries that make building Rust applications easier.
- New, maintained, and actively developed projects from the catalogue.
- How to contribute a missing project in a few minutes.

Each post should link to relevant catalogue sections and credit the projects being discussed. Check their official pages before making claims about platform support, features, or maintenance status.

---

## 7. Measurement — what success looks like

Stars are a visible signal, but they do not explain whether the catalogue is useful. Track a balanced set of indicators.

| Indicator | What it tells us | How to use it |
|---|---|---|
| GitHub stars | People who chose to bookmark the repository | Track the trend; never optimize through manipulation |
| Forks and outside contributors | Reuse and willingness to improve the project | Look for meaningful external participation |
| Website visits | Whether people reach the browser | Compare launch periods and referral sources when available |
| Referral sources | Which communities or posts send relevant visitors | Repeat channels that lead to real use and feedback |
| Catalogue navigation/search usage | Which sections visitors explore | Use aggregate analytics only if configured and privacy-appropriate |
| Project suggestions and issues | Whether readers are identifying gaps | Improve the catalogue and contributor guidance |
| Pull requests merged | Whether visitors become contributors | Keep review approachable and acknowledge contributors |
| Catalogue freshness | Whether the resource remains trustworthy | Audit links, categories, and factual claims regularly |

### Measurement rules

- [ ] Establish the first post-launch measurement baseline.
- [ ] Compare like-for-like periods rather than celebrating a single spike.
- [ ] Attribute spikes to known posts only when referral data supports that explanation.
- [ ] Do not add intrusive analytics solely to increase measurement detail. Prefer privacy-respecting aggregate data.
- [ ] Use feedback and contribution quality alongside star counts when deciding what to improve next.

---

## 8. Future-agent handoff and working rules

This section is operational guidance for any future chat, agent, or contributor picking up the plan.

1. **Read this file first.** Then inspect [README.md](../README.md), [contributing.md](contributing.md), relevant catalogue files, recent commits, open issues, and pull requests before making changes.
2. **Refresh facts before acting.** Repository settings, star counts, community rules, links, and deployment status can change. Do not treat the baseline or channel guidance above as live facts.
3. **Check whether work is already done.** Inspect the main branch and the live website to avoid repeating merged work.
4. **Use pull requests by default.** Make changes on a focused branch and open a PR. Commit directly to the main branch only when the maintainer explicitly asks for that.
5. **Do not mark work complete just because a PR is open.** Mark a checkbox complete only after the change is merged and, when relevant, deployed and verified.
6. **Be precise about verification.** Report which checks actually ran. Do not say CI passed when no CI run or status check exists.
7. **Do not publish without approval.** Draft posts, outreach messages, and social content are fine; publishing from the maintainer's or project's accounts requires explicit approval.
8. **Preserve this roadmap.** Update the existing checklist and progress log rather than creating competing plans. Do not remove completed items or rewrite history without a clear reason.
9. **Log outcomes.** For completed work, record the date and the relevant commit, PR, published post, or measured result.
10. **Prefer useful improvements over vanity work.** Do not add entries, analytics, badges, or promotional material unless they improve discovery, accuracy, accessibility, or contribution quality.

---

## 10. Performance and scale architecture

- [x] Keep Markdown as the human-edited source of truth and compile it at deploy time.
- [x] Generate compact module/section metadata plus 250-record data chunks.
- [x] Render bounded 50-record pages per section instead of appending every entry to the DOM.
- [x] Move global catalogue search into a lazily initialized Web Worker with compact shards capped at 10,000 records and cancellable scans. The first non-empty query currently loads every module's search shard into the worker.
- [x] Generate ignored runtime data assets during GitHub Pages deployment.
- [ ] Capture a real-device baseline at the current 1,351-record size: cold first-search transfer bytes/requests, worker fetch and decode time, time to first results, query p50/p95, and memory where available.
- [ ] Repeat the search benchmark with a deterministic 10,000-record fixture and verify shard generation, cold/warm behavior, and first-query cost.
- [ ] At 25,000–50,000 records, review the measured cost of loading the complete global index. If it is material, design and benchmark a routing index plus incremental candidate-shard retrieval while preserving global search coverage.
- [ ] Run a 100,000-record synthetic test before making scale claims. Consider a hosted search service only if measurements or product requirements justify it.
- [ ] Revisit section metadata sharding if the manifest exceeds approximately 250 KB.

See [architecture.md](architecture.md) for the build/data flow, technology trade-offs, and scale thresholds.

---

## 9. Progress log

Append new entries at the top. Use dates in ISO format (YYYY-MM-DD) and include links wherever possible.

### 2026-12-12 — Licensing decision documented and merged

- Decision: original software/code under MIT; original catalogue records and descriptive metadata under CC0 1.0.
- Added a code license and separate catalogue-data policy; retained the upstream `awesome-rust` CC0 attribution.
- Updated the README, contributor guide, and PR template to explain the distinction and obtain contributor acknowledgement.
- Evidence: the default branch contains the MIT [LICENSE](../LICENSE), separate [dataLicense.md](dataLicense.md), contribution policy, and retained upstream attribution. GitHub repository metadata reports the recognized MIT license.
- Follow-up: complete repository description, website, topics, and social-preview settings separately.

### 2026-12-12 — Roadmap created

- Recorded the initial repository-discovery baseline.
- Captured the agreed positioning, launch-readiness tasks, media plan, community channels, and recurring maintenance checklist.
- Existing browser, Assistance guide, and contribution templates recorded as completed groundwork.
- No campaign activity has been logged in this file yet.

### Future entry format

~~~markdown
### YYYY-MM-DD — Short outcome

- Completed: [task or checklist reference]
- Evidence: [commit, PR, published post, or metric source]
- Result: [what changed or what was learned]
- Follow-up: [next action, or "None"]
~~~
