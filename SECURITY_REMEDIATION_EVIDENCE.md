# Security Remediation Evidence — 2026-12-14

## Implemented in this PR
- Replaced unbounded `FileHandle.readFile()` with descriptor-based chunked reads that enforce the byte ceiling during the read and compare descriptor identity, size, and timestamps before/after.
- Directory traversal opens directories with no-follow/directory flags and enumerates through the opened descriptor on Linux (`/proc/self/fd`) and macOS (`/dev/fd`). Unsupported platforms fail closed.
- Manifest comparison reports entries without two valid SHA-256 hashes as `indeterminate`, never as unchanged.
- Pinned UCS workflow actions to verified full commit SHAs.
- Added regression coverage for file growth, directory replacement after discovery, symlink traversal, null-hash comparison, and licensing-header provenance.
- Excluded only the new UCS subtree from the inherited Apple-specific copyright insertion hook and added `SPDX-License-Identifier: BSD-3-Clause` to the UCS source/test files. This prevents false Apple copyright attribution while preserving the repository's BSD-3-Clause license scope.

## Regression evidence
- [UCS CI run 49151469336](https://github.com/eibethsgm-oss/coreai-optimization/actions/runs/49151469336): Node 20, 22, and 24 each passed all 11 tests; configuration validation passed.
- The earlier repository-wide `make check` failed because the inherited pre-commit hook inserted `Copyright 2026 Apple Inc.` into the new UCS files. The hook exclusion and SPDX identifiers address that exact mutation without asserting Apple authorship.
- A new full repository-wide `make check` has not yet been verified after this change.

## Residual risks / required maintainer action
- Windows traversal deliberately fails closed until descriptor-relative directory enumeration is implemented there.
- The full repository CI / `make check` must be rerun and confirmed.
- Branch protection is a GitHub settings control and is not changed by this source PR.

## Safety
No `main` changes, force-push, merge, deployment, or release publication performed.
