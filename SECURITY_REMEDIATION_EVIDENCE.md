# Security Remediation Evidence — 2026-12-14

## Scope and disposition
This PR records verified findings and establishes a reviewable remediation baseline. It does **not** claim that the underlying defects are fixed. The branch is based on `main` at `5867243974ac89822aac69e031da1c50abdaa562`. Existing UCS work remains on `feat/ucs-v0.2.0`; this branch is separate.

## Evidence-backed findings

### COREAI-01 — CI check failure caused by mutating pre-commit hooks
- Evidence: [Actions run 49117130784](https://github.com/eibethsgm-oss/coreai-optimization/actions/runs/49117130784).
- Job: `Linux / make check`.
- Log reports: `pre-commit hook(s) made changes`, followed by a diff and non-zero exit.
- The displayed diff inserts Apple copyright/BSD-3-Clause headers into:
  - `tools/universal-coding-system/src/cli.js`
  - `tools/universal-coding-system/src/index.js`
  - `tools/universal-coding-system/tests/ucs.test.js`
- This is a CI/reproducibility failure and a provenance/licensing review item. Do not retain generated attribution without confirming authorship and applicable license.

### COREAI-02 — File read limit is not enforced during the read
- Evidence: `tools/universal-coding-system/src/index.js`, `safeReadFile()`.
- The function checks path metadata, opens the file, checks descriptor metadata, then calls `handle.readFile()` without a streaming byte cap.
- A file that grows after the size check can cause memory consumption beyond the configured bound.
- Required remediation: bounded descriptor reads, hard byte limit while reading, and regression tests for concurrent growth.

### COREAI-03 — Directory traversal has a path-based race window
- Evidence: `tools/universal-coding-system/src/index.js`, `walkFiles()`.
- The implementation uses `lstat()` and subsequently traverses a pathname. A directory can be replaced between those operations.
- Required remediation: descriptor-relative traversal where supported, or explicitly documented platform-specific mitigation and race tests.

### COREAI-04 — Workflow action references are mutable tags
- Evidence: [UCS workflow](https://github.com/eibethsgm-oss/coreai-optimization/blob/main/.github/workflows/ci.yml).
- Workflow dependencies use version tags rather than immutable full commit SHAs.
- Required remediation: pin third-party actions to verified full-length commit SHAs and retain readable version comments.

## Verification state
- UCS test workflow was reported successful in run 49117130702.
- The repository `make check` job failed in run 49117130784.
- A passing UCS-specific test run does not override the failing repository-wide check.
- No code remediation or clean rerun is included in this evidence-only commit.

## Acceptance criteria
1. `make check` passes without hooks modifying the worktree.
2. Bounded-read tests prove memory/byte limits under file growth and replacement.
3. Traversal tests cover symlink and directory replacement races.
4. Action pins are verified against upstream release SHAs.
5. License/provenance review approves all new file headers.
6. Full CI passes on the remediation branch.

## Safety
No changes to `main`; no force-push; no merge or deployment performed.
