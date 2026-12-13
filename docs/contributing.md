# Contributing to Rust Everything

Thanks for helping expand the catalogue.

## What qualifies?

Add projects where Rust is a meaningful part of the software:

- Rust is the primary implementation language.
- Rust powers the core engine or a significant backend while another language provides the UI.
- The project is a Rust library, framework, command-line tool, service, utility, plugin or extension.

Avoid entries where Rust is incidental, used only in examples, or unrelated to the actual project.

## Entry format

Use a concise bullet with an official link and a factual one-sentence description:

```markdown
* [Project Name](https://github.com/OWNER/REPOSITORY) - What it does, who it is for and any important limitation.
```

Where relevant, add a compact note after the description:

- `Windows`, `Linux`, `macOS`, `Cross-platform`, `Web`, `Android` or `iOS`
- `GUI`, `CLI/TUI`, `Server`, `Library`, `Framework`, `Plugin` or `Extension`
- `Rust-first` or `Rust core / mixed UI`
- `Experimental`, `Archived` or `Deprecated`

Do not guess platform support, project status, license or feature claims. Link to official release/documentation pages when those details matter.

## Where to add it

1. Choose the most specific file under `../catalog/`.
2. Place each project in one primary category.
3. Keep the subsection alphabetized where possible.
4. If it belongs in several sections, add a short cross-reference instead of copying the full entry.
5. Update the counts in `../catalog/README.md` when adding or removing records.
6. The GitHub Pages workflow rebuilds the manifest, chunked data files and search index from Markdown before deployment. For local testing, run `node ../scripts/build-catalogue-manifest.js`. Do not edit generated files under `../catalog/data/`, `../catalog/search/`, or `../catalog/manifest.json` by hand.

## Quality checklist

- [ ] Official project URL works.
- [ ] Rust is a substantial part of the project.
- [ ] The description is concise and factual.
- [ ] The entry is not already listed elsewhere.
- [ ] The chosen category is appropriate.
- [ ] Platform support is only stated when documented.
- [ ] Abandoned or archived status is noted when known.
- [ ] The project is not a duplicate of a renamed or moved repository.

## Scope

This repository includes more than Windows desktop replacements. It also covers terminal programs, development tooling, self-hosted services, libraries and frameworks. Make the project's type clear so readers do not mistake a library or server for an installable Windows application.


## Contribution licensing

Different parts of this repository use different licenses:

- **Original software/code contributions** are accepted under the repository's MIT License.
- **Original catalogue records and descriptive metadata** are dedicated to the public domain under CC0 1.0. By submitting catalogue-data changes, you confirm that you have the right to contribute the material and agree to its release under CC0 1.0.
- **Third-party text, images, logos, and other assets** are not relicensed by this project. Only include them when their terms permit the intended use, and identify their source and license.

The catalogue policy and exclusions are documented in [dataLicense.md](dataLicense.md). The initial CC0 source attribution is preserved in [sources.md](sources.md).

Do not submit material you do not have the right to license in this way. If a proposed contribution contains material under different terms, identify those terms in the pull request before submitting it.

## Opening issues and pull requests

Use an issue to suggest a project or report a problem before starting larger work. The repository provides separate GitHub issue templates:

- **Project suggestion:** include the official URL, the project's meaningful Rust component, the best catalogue category, and any platform or status details that can be verified.
- **Bug report:** explain what happened, how to reproduce it, and what you expected to happen.

Suggested issue title formats:

- `[Project suggestion] Project Name`
- `[Bug] Short description of the problem`

For code or catalogue changes, fork the repository, create a focused branch, make the change, push it to your fork, and open a pull request against `main`.

Suggested pull request title prefixes:

- `catalog: add project-name`
- `fix: describe the correction`
- `docs: describe the documentation change`
- `ui: describe the interface change`

Use the pull-request template and include:

1. **Summary:** what problem the change solves.
2. **Changes:** the files or behaviour changed.
3. **Verification:** checks performed, plus screenshots for visual changes.

Keep a pull request focused, link a related issue when applicable, and complete the catalogue quality checklist above when adding or removing entries.
