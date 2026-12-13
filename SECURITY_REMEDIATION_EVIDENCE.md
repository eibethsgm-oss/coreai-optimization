# Security Remediation Evidence — 2026-12-14

## Implemented in this PR
- Replaced unbounded `FileHandle.readFile()` with descriptor-based chunked reads that enforce the byte ceiling during the read and compare descriptor identity/size/timestamps before and after.
- Directory traversal now opens directories with no-follow/directory flags and enumerates through the opened descriptor on Linux (`/proc/self/fd`) and macOS (`/dev/fd`). Unsupported platforms fail closed rather than using path-based traversal.
- Manifest comparison reports entries without two valid SHA-256 hashes as `indeterminate`, never as unchanged.
- Pinned UCS workflow actions to verified full commit SHAs:
  - `actions/checkout@11d5960a326750d5838078e36cf38b85af677262` (v4)
  - `actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020` (v4)
- Added regression coverage for file growth after discovery, symlink traversal, and null-hash comparison.

## Regression evidence
- [UCS CI run 49150347979](https://github.com/eibethsgm-oss/coreai-optimization/actions/runs/49150347979): Node 20, 22, and 24 jobs passed; 9 tests passed in each job; configuration validation completed.
- Earlier pre-merge runs failed because this remediation branch did not yet include the separate UCS feature branch. PR #2 is now based on `feat/ucs-v0.2.0`, and the source branch is integrated as a merge commit.
- The prior repository-wide pre-commit failure remains a separate provenance decision: generated Apple copyright headers must be reviewed by the maintainer. This PR does not invent or change copyright ownership.

## Residual risks / required maintainer action
- Windows is deliberately fail-closed for traversal until a safe descriptor-relative directory enumeration implementation is available there.
- Full repository `make check` and the pre-commit provenance issue must be independently re-run/reviewed; the UCS matrix result does not prove all repository checks pass.
- Branch protection is a GitHub settings control and is not changed by this source PR.

## Safety
No `main` changes, force-push, merge, deployment, or release publication performed.
