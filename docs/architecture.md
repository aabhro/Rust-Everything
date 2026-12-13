# Catalogue rendering and scale architecture

## Source of truth

The Markdown files under `../catalog/` remain the human-editable source of truth. The browser does not parse those Markdown files.

Before the GitHub Pages artifact is uploaded, `node ../scripts/build-catalogue-manifest.js` compiles them into:

- `../catalog/manifest.json`: module/section hierarchy, stable section IDs, counts, and offsets.
- `../catalog/data/*.json`: ordered data chunks of at most 250 records.
- `../catalog/search/*.json`: compact-array full-text search shards capped at 10,000 records each, loaded only when a visitor searches.

Generated data chunks and the search index are build artifacts and are ignored by Git. Do not edit them manually.

## Browser loading model

1. Initial startup downloads only the small manifest. The page can immediately show the catalogue count, module list, subsection navigation, and sidebar tree.
2. A section's first page is requested when it approaches the viewport or is selected through navigation.
3. Each visible section renders at most 50 records at a time. Previous/Next replaces that page rather than appending an unbounded list to the DOM.
4. Data chunks are 250 records each. A small least-recently-used cache keeps recently viewed chunks in memory; the browser's HTTP cache can reuse previously fetched files.
5. Compact search shards are loaded lazily inside `../catalog/search-worker.js`. On the first non-empty query, the worker currently fetches every module's search shard in parallel, decodes the records, and retains the resulting full search set in the worker. Search matching and ranking run away from the main thread; scans yield periodically so newer queries can cancel stale work. Only the top 50 matches are sent back to the command palette.

## Why the runtime remains JavaScript

The performance-critical browser tasks are network scheduling, Web Worker search, and DOM updates. Rust/WASM would not make DOM construction faster because the browser DOM APIs are still called from JavaScript, and it would introduce a separate WASM download and initialization cost. The build-time generator is dependency-free Node.js; it does not run in the browser.

Consider a Rust generator or WASM module only if profiling later identifies catalogue compilation or search scoring as a CPU bottleneck. Do not change languages on principle.

## Search scaling checkpoints

### Current behavior

The current implementation performs a **global client-side search**. The main thread passes every module's search-shard paths to the worker; the first non-empty query causes the worker to fetch all of those shards in parallel, decode every record, and keep the full decoded index in worker memory. The generator caps each shard at 10,000 records, but sharding limits individual file size — it does not currently make first-search loading selective.

At the current 1,351-record size, the manifest contains one search shard per module (seven shards total). This is simple and appropriate for the present catalogue. No cold-load or query-latency benchmark has been recorded yet, so do not describe the current search path as validated at larger scales.

### Checkpoints

- **Current size (1,351 records):** capture a reproducible baseline before optimizing. Measure cold first-search bytes and request count, worker fetch/parse/decode time, time to first results, query p50/p95, and memory where tooling permits. Record browser/device, network throttling, and cache state.
- **10,000 records:** repeat the same test with a deterministic, representative fixture. Confirm that generated shards stay at or below 10,000 records and check whether loading every module's shard is still acceptable.
- **25,000–50,000 records:** run the benchmark again and review the first-search transfer, worker initialization, and memory trend. If loading the complete global index becomes a noticeable cost, introduce a small routing index (for example, token/prefix-to-module-or-shard metadata) and fetch candidate shards incrementally. Preserve global result coverage and ranking; do not silently search only the active UI module.
- **100,000 records:** run a full synthetic-scale test before claiming support at this size. Prefer incremental client-side retrieval while it meets the measured experience targets. Evaluate a hosted search service/API only if profiling shows the browser approach is no longer acceptable or product requirements need server-side ranking, facets, or frequent updates.

Treat these record counts as review gates, not proof of performance. Compare cold and warm runs on representative desktop and mobile devices, report medians and p95 values, and make architecture changes in response to measurements rather than an arbitrary language rewrite.

## Scale targets and next thresholds

The design avoids loading all entries or creating one DOM node per catalogue record. With 100,000 entries, the data layer grows by adding more 250-record chunks; the viewer requests only chunks for the sections/pages being read.

Revisit the design when measurements show one of these thresholds:
- The manifest grows beyond roughly 250 KB. Split section metadata into module-level metadata files.
- The search index becomes too large for a comfortable first-search download. Split it into versioned module shards or add prefix/token indexes and fetch only relevant shards.
- The catalogue requires server-side ranking, facets, personalization, or frequent updates. At that point, evaluate a dedicated search service/API rather than adding a backend prematurely.
- Browser profiling shows the section headings/tree themselves dominate DOM or layout costs. Add windowing to the section outline before considering a full framework rewrite.

## Verification

The build script validates unique URLs, module totals, chunk totals, section totals, and search-index cardinality. The single Pages workflow regenerates data from the Markdown sources on every deploy. The obsolete Jekyll deployment workflow is removed to prevent two workflows racing to publish different artifacts.
