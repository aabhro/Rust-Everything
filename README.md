<p align="center">
  <img src="assets/ferris.svg" alt="Ferris, the Rust crab mascot" width="144">
</p>

<h1 align="center">Rust Everything</h1>

<p align="center">
  A searchable, community-curated directory of Rust applications, desktop tools, developer utilities, libraries and frameworks.
</p>

<p align="center">
  <strong>1,351 unique records · 7 catalogue modules · open to contributions</strong>
</p>

<p align="center">
  <a href="https://aabhro.github.io/Rust-Everything/">
    <img src="assets/readme/buttons/open-catalogue.svg" alt="Open the interactive catalogue" width="304" height="58">
  </a>
</p>

## Explore the catalogue

Browse the [interactive catalogue](https://aabhro.github.io/Rust-Everything/) or open any source module directly. The catalogue is organized by use case, with one primary home for each project.

|  | Catalogue area | Records | What's inside |
|:--:|---|---:|---|
| <img src="assets/readme/icons/desktop.svg" width="38" height="38" alt="Desktop and application icon"> | [**Desktop, media & productivity**](catalog/01-applications-desktop-and-productivity.md) | **400** | Desktop apps, file managers, media, creative software and everyday utilities |
| <img src="assets/readme/icons/systems.svg" width="38" height="38" alt="Systems and infrastructure icon"> | [**Systems, security & infrastructure**](catalog/02-applications-infrastructure-and-systems.md) | **380** | Databases, networking, operating systems, security, servers and platforms |
| <img src="assets/readme/icons/development.svg" width="38" height="38" alt="Development tools icon"> | [**Development tools**](catalog/03-development-tools.md) | **126** | Editors, compilers, build systems, debugging, testing and deployment |
| <img src="assets/readme/icons/ai-data.svg" width="38" height="38" alt="AI and data icon"> | [**AI, data & computation**](catalog/04-libraries-data-and-ai.md) | **160** | AI/ML, scientific computing, data processing and visualization libraries |
| <img src="assets/readme/icons/networking.svg" width="38" height="38" alt="Networking icon"> | [**Systems & networking libraries**](catalog/05-libraries-systems-and-networking.md) | **141** | Async, concurrency, storage, cryptography, networking and OS primitives |
| <img src="assets/readme/icons/gui.svg" width="38" height="38" alt="GUI and media icon"> | [**GUI, media, text & specialist libraries**](catalog/06-libraries-gui-media-and-text.md) | **125** | GUI frameworks, graphics, audio/video, text processing and specialist domains |
| <img src="assets/readme/icons/resources.svg" width="38" height="38" alt="Resources icon"> | [**Registries & resources**](catalog/07-registries-resources-and-windows-additions.md) | **19** | Package registries, guides, learning resources and additional Windows-focused projects |
|  | **Total** | **1,351** | Unique primary links after duplicate URL removal |

## What belongs here?

Rust must be a meaningful part of an entry: its primary implementation, core engine, or a significant backend. A project can use another language for its interface when Rust performs substantial work.

The catalogue includes:

- **Applications and customization:** desktop software, terminal tools, launchers, window managers, plugins and utilities.
- **Development and infrastructure:** editors, build tools, testing, deployment, networking and self-hosted services.
- **Libraries and frameworks:** reusable components for building Rust software and applications.
- **Registries and resources:** package indexes, guides and useful ecosystem references.

This is a discovery index, not an endorsement or compatibility guarantee. Inclusion does not imply Windows support, active maintenance, security review or feature parity. Check each upstream project's documentation and releases before relying on it.

## How the repository is organized

The Markdown catalogue is the human-edited source of truth. A small build script compiles it into the metadata and data files used by the static browser.

|  | Path | Purpose |
|:--:|---|---|
| <img src="assets/readme/icons/folder.svg" width="34" height="34" alt="Folder icon"> | [`catalog/`](catalog/README.md) | Seven categorized Markdown modules, the catalogue index, recommendations and generated manifest |
| <img src="assets/readme/icons/build.svg" width="34" height="34" alt="Build icon"> | [`scripts/`](scripts/) | Dependency-free catalogue generator and validation scripts |
| <img src="assets/readme/icons/browser.svg" width="34" height="34" alt="Browser icon"> | [`index.html`](index.html), [`app.js`](app.js), [`styles.css`](styles.css), [`motion/`](motion/) | Static browser interface, interaction logic, styling and motion |
| <img src="assets/readme/icons/search.svg" width="34" height="34" alt="Search icon"> | [`catalog/search-worker.js`](catalog/search-worker.js) | Lazy, worker-based full-catalogue search |
| <img src="assets/readme/icons/docs.svg" width="34" height="34" alt="Documentation icon"> | [`architecture.md`](docs/architecture.md), [`contributing.md`](docs/contributing.md), [`roadmap.md`](docs/roadmap.md) | Technical decisions, contribution rules and ongoing development plan |

At runtime, the browser loads the manifest first, fetches section data as it is needed, and keeps rendered pages bounded. Search is initialized separately in a Web Worker. See [architecture.md](docs/architecture.md) for the loading model and scaling checkpoints.

## Contributing

Suggestions, corrections and code contributions are welcome. Before adding a project, check that Rust plays a substantial role, use its official URL, write a concise factual description, choose one primary category and avoid duplicates.

<p>
  <a href="docs/contributing.md"><img src="assets/readme/buttons/contribute.svg" alt="Read the contribution guide" width="156" height="44"></a>
  &nbsp;
  <a href="https://github.com/aabhro/Rust-Everything/issues/new?template=projectSuggestion.md"><img src="assets/readme/buttons/suggest-project.svg" alt="Suggest a project" width="178" height="44"></a>
  &nbsp;
  <a href="docs/roadmap.md"><img src="assets/readme/buttons/roadmap.svg" alt="View the project roadmap" width="136" height="44"></a>
</p>

## Licensing & attribution

- **Website and original software code:** [MIT License](LICENSE).
- **Original curated catalogue records and descriptive metadata:** [CC0 1.0 Universal](docs/dataLicense.md).
- **Upstream source:** the initial catalogue seed was adapted from [rust-unofficial/awesome-rust](https://github.com/rust-unofficial/awesome-rust). Snapshot details and attribution are documented in [sources.md](docs/sources.md).

Third-party projects retain their own licenses, trademarks and assets.
