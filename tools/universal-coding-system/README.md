# Universal Coding System (UCS) v0.2.0

UCS is an isolated, dependency-free Node.js utility for deterministic multi-language project discovery, basic configuration validation, heuristic security checks, and SHA-256 file manifests.

## Scope

- Recognizes common application, systems, web, database, shell, configuration, DevOps, and documentation file types.
- Walks a project tree deterministically with file-count, depth, and size limits.
- Skips symbolic links and common generated/dependency directories.
- Detects selected secret patterns and risky dynamic-execution APIs.
- Produces metadata-only manifests; file contents are never included in manifest output.
- Does **not** compile, execute, translate, install, upload, push, merge, or delete project files.

UCS is not a universal compiler or semantic source translator. Security scanning is heuristic and can produce false positives and false negatives.

## Requirements

- Node.js 20 or newer
- No third-party runtime dependencies

## Usage

From this directory:

```sh
npm run lint
npm test
npm run validate -- /path/to/project
npm run security -- /path/to/project
npm run manifest -- /path/to/project
```

Or invoke directly:

```sh
node src/cli.js detect /path/to/project
node src/cli.js manifest /path/to/project
```

The CLI reads `ucs.config.json` from the project root when present. Limits are deliberately bounded. Unknown configuration keys and invalid values are rejected.

## Repository integration

This implementation lives under `tools/universal-coding-system/` and does not modify the existing `coreai_opt` package, its dependencies, public APIs, model optimization behavior, or release process. It inherits this repository's BSD-3-Clause license; see the repository root `LICENSE`.

## Roadmap (not implemented)

Compiler adapters, semantic transformations, isolated execution, dependency graph resolution, and remote synchronization require separate threat models and explicit design review. No arbitrary code execution or remote write capability is provided in v0.2.0.
