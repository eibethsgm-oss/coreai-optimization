# 06 — Evidence Register, Findings & Acceptance

## Evidence register

Evidence is limited to metadata and file contents read through authenticated repository/app inspection. No credentials or token material were collected.

| ID | Evidence | Observed result |
|---|---|---|
| EV-001 | GitHub target repository | eibethsgm-oss/coreai-optimization accessible |
| EV-002 | GitHub default branch | main |
| EV-003 | Feature branch | feature/api-security-connection-audit-ibethsgm-iroots-2026-12-22 created from main |
| EV-004 | Base44 app | ID 6b21cc1df018e37020d0bbf8 resolved |
| EV-005 | Base44 branches | main active; no feature branch returned |
| EV-006 | Base44 connector metadata | GitHub, HubSpot, Dropbox, Google Workspace all disconnected; 0 connected |
| EV-007 | UCS ucs.config.json | Git blob SHA 02d77730ac15381cdc09e3596c5fe3da474d5331 |
| EV-008 | UCS package.json | Git blob SHA 35a8eb666a8bce3274de48a1d82f61e1a6e3fd78 |
| EV-009 | UCS SECURITY.md | Git blob SHA 88535762a667e8abea07331739c78cd5673f92b9 |
| EV-010 | UCS src/cli.js | Git blob SHA 22affde59430ae19a09fe257e475f1f5d59e9f33 |
| EV-011 | Prior UCS security PR #2 | Closed and merged; head security/remediation-2026-12-14; merge SHA 44ada25321134151096c9bfcc80bd818093105bf |

**Hash distinction:** EV-007 through EV-010 are Git blob identifiers, not SHA-256 checksums. A separate SHA-256 evidence run over exact file bytes is still required. No SHA-256 result is claimed in this initial register.

## Initial findings

| Finding | Severity | Status | Description |
|---|---|---|---|
| AUD-OAUTH-001 | Medium (provisional) | Open / evidence gap | Granted OAuth scopes unavailable because all inspected Base44 connectors are disconnected. |
| AUD-TOKEN-001 | Medium (provisional) | Open / evidence gap | Token expiry, rotation, and revocation metadata unavailable. |
| AUD-ENDPOINT-001 | Medium (provisional) | Open / evidence gap | Base44 backend routes, RLS, and endpoint-level authorization were not inspected. |
| AUD-IROOTS-001 | Medium (provisional) | Open / design-only | iRoots event security requirements documented, but runtime implementation and test evidence not verified. |
| AUD-EVIDENCE-001 | Low | Open | SHA-256 checksums for source evidence and working-copy artifacts remain pending. |

Severity is provisional and reflects audit evidence gaps, not a confirmed exploit.

## Acceptance gates

- [ ] Enumerate all API endpoints and data flows for each in-scope system.
- [ ] Verify exact OAuth scopes and least-privilege grants.
- [ ] Verify token expiry, rotation, storage, and revocation.
- [ ] Verify endpoint authentication, authorization, tenant isolation, and RLS.
- [ ] Inspect iRoots gateway implementation and shared SDK signing test vectors.
- [ ] Run approved static and dependency security checks on a separate working environment.
- [ ] Produce SHA-256 checksums for all evidence artifacts.
- [ ] Review findings with owner and record explicit remediation approvals.

## Change boundary

This working copy contains audit documentation only. No main-branch edits, Base44 changes, connector authorization changes, deployment, rollback, restore, or production sync were performed. Draft PR creation and remediation implementation remain separate approval gates.
