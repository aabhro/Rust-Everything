<p align="center">
  <img src="assets/ferris.svg" alt="Ferris, the Rust crab mascot" width="168">
</p>

<h1 align="center">Rust Everything</h1>


A modular, expandable catalogue of **Rust-built software, applications, customization tools, command-line utilities, developer tooling, libraries and frameworks**.

The original idea was to find Rust replacements for everyday Windows software. The scope has grown into a broader map of the Rust ecosystem: useful replacements, enhancements, add-ons and building blocks across desktop, terminal, server and development workflows.

<p align="center">
  <strong>1,000+ projects and resources · 7 focused catalogue modules · open to contributions</strong>
</p>

<p align="center"><a href="https://aabhro.github.io/Rust-Everything/"><strong>Open the interactive catalogue browser</strong></a></p>

## Explore the catalogue

Start with the [catalogue index](catalog/README.md), or jump directly into a section:

| Section | What you'll find |
|---|---|
| [Desktop, media & productivity](catalog/01-applications-desktop-and-productivity.md) | File managers, media players, creative apps, productivity and utilities |
| [Systems, security & infrastructure](catalog/02-applications-infrastructure-and-systems.md) | Networking, databases, system tools, security, servers and platforms |
| [Development tools](catalog/03-development-tools.md) | Editors, compilers, build systems, debugging, testing and deployment |
| [AI, data & computation libraries](catalog/04-libraries-data-and-ai.md) | AI/ML, scientific computing, data processing and visualization |
| [Systems & networking libraries](catalog/05-libraries-systems-and-networking.md) | Async, concurrency, storage, cryptography, networking and OS primitives |
| [GUI, media, text & specialist libraries](catalog/06-libraries-gui-media-and-text.md) | GUI frameworks, graphics, audio/video, text processing and specialist domains |
| [Registries, resources & Windows additions](catalog/07-registries-resources-and-windows-additions.md) | Package registries, guides and Windows-focused projects |

## Windows-first starting points

These are useful places to begin when looking for software to try on Windows. Some are full desktop applications; others are terminal tools or Rust-backed apps with a non-Rust frontend.

| Project | Potential replacement or role |
|---|---|
| [RustyFiles](https://github.com/gelenmedya/rustyfiles) | File Explorer |
| [Sigma File Manager](https://github.com/aleksey-hoffman/sigma-file-manager) | File Explorer; Rust/Tauri backend with Vue UI |
| [SquirrelDisk](https://github.com/adileo/squirreldisk) | WizTree / WinDirStat-style disk usage visualizer |
| [GlazeWM](https://github.com/glzr-io/glazewm) | Window tiling and workspace customization |
| [Espanso](https://github.com/espanso/espanso) | System-wide text expansion |
| [Sniffnet](https://github.com/GyulyVGC/sniffnet) | Network traffic monitoring |
| [RustDesk](https://github.com/rustdesk/rustdesk) | TeamViewer / AnyDesk-style remote desktop |
| [WezTerm](https://github.com/wez/wezterm) | Terminal emulator and multiplexer |
| [Zed](https://github.com/zed-industries/zed) | Code editor |
| [Lapce](https://github.com/lapce/lapce) | Code editor |
| [Nushell](https://github.com/nushell/nushell) | Modern shell and structured command-line workflows |
| [Yazi](https://github.com/sxyazi/yazi) | Terminal file manager |
| [LibreGet](https://github.com/OpenSelena/libreget) | Download manager and media toolbox |
| [rqbit](https://github.com/ikatson/rqbit) | BitTorrent client |

This is a discovery list, not a claim that every project is a drop-in replacement. Check Windows version requirements, release downloads, signing and feature parity before switching.

## What belongs here?

The catalogue is intentionally broader than GUI applications:

- **Alternatives:** software that can replace or compete with an existing app or workflow.
- **Customization:** window managers, launchers, shell enhancements, input tools, themes and desktop extensions.
- **Additions:** utilities, plugins, extensions, automation, integrations and specialist tools.
- **Developer ecosystem:** editors, compilers, debuggers, formatters, build tools, CI helpers and testing tools.
- **Libraries and frameworks:** reusable Rust components that power other software.

A project may use Rust for its core, backend or major subsystem while using another language for its UI. Such projects are welcome, but the Rust role should be stated honestly.

## Platform and project-status notes

This is a cross-platform Rust catalogue, not a Windows-only compatibility list.

- Inclusion does **not** guarantee Windows support.
- A terminal application is not the same as a traditional Windows GUI application.
- Server-side tools, libraries and frameworks are not direct desktop replacements.
- Check the project's official documentation and release page for supported operating systems.
- Check repository activity and issue history before relying on a project.
- An archived or inactive project should be clearly marked when that status is known.

## How the catalogue is organized

The files under [catalog/](catalog/README.md) are split by use case so the project can keep growing without turning the root README into a wall of links. Each project should have one primary home. Use cross-links for related sections rather than duplicating entries.

The catalogue contains **1,350 unique records** after duplicate primary links were removed, including the latest additions from the upstream Awesome Rust list. This includes application projects, development tools, libraries, registries and reference resources. See [SOURCES.md](SOURCES.md) for the seed source and attribution.

## Contributing

See the [project roadmap](ROADMAP.md) for launch priorities, publicity plans, and the ongoing development checklist.

Contributions are welcome. Before adding a project:

1. Confirm that Rust is a meaningful part of the project (primary implementation, core engine or major subsystem).
2. Link to the official repository or project website.
3. Write a short, factual description of what it does.
4. Add it to the most relevant module and keep entries alphabetized within the subsection where practical.
5. Do not add a duplicate just because a project fits more than one use case.
6. Do not claim Windows support unless the project documents it.
7. Mark projects as archived, deprecated or experimental when known.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the entry format and review checklist. The [catalogue architecture](ARCHITECTURE.md) explains how static data is chunked, loaded and searched. The [catalogue architecture](ARCHITECTURE.md) explains how static data is chunked, loaded and searched.

## Licensing

- **Website and original software code:** [MIT License](LICENSE).
- **Curated catalogue data:** [CC0 1.0 Universal](DATA-LICENSE.md).

These licenses cover different parts of the repository. Third-party projects retain their own licenses, names, trademarks, and assets. See [SOURCES.md](SOURCES.md) for upstream attribution and provenance.

## Sources and attribution

The initial large catalogue seed was adapted from [rust-unofficial/awesome-rust](https://github.com/rust-unofficial/awesome-rust), whose list is released under **CC0 1.0 Universal**. Individual project links and their own licenses remain with their respective authors. See [SOURCES.md](SOURCES.md) and [DATA-LICENSE.md](DATA-LICENSE.md).
