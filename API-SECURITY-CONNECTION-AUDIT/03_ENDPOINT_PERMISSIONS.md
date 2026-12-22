# 03 — Endpoint Permissions & Authorization

## Verified permission observations

| Surface | Observed permission | Evidence | Boundary |
|---|---|---|---|
| GitHub repository | Authenticated account had Admin permission on target repository | Prior read-only repository permission inspection | Repository-level permission only |
| GitHub branch | Feature branch created from main | Branch creation result and subsequent branch search | Does not change main |
| Base44 app | App metadata and branch/connector metadata readable | App inspection | Does not establish app-user or runtime endpoint roles |
| Base44 connectors | Four OAuth connectors reported disconnected | Connector metadata | No active scopes/endpoints to inspect |

## Endpoint authorization matrix — pending runtime evidence

| Endpoint family | Authentication required | Authorization rule | Status |
|---|---|---|---|
| GitHub repository read | GitHub authenticated identity | Repository permission and resource scope | Partially verified |
| GitHub branch write | GitHub authenticated identity | Explicit owner-approved feature-branch operation | Feature branch created |
| Base44 app management | Base44 account/app authorization | App-level role and app ownership | Not fully verified |
| Base44 backend routes | Unknown | Must inspect route middleware and entity RLS | Not assessed |
| HubSpot API | OAuth | Object-level scopes and portal permissions | Disconnected / not assessed |
| Firecrawl API | API credential | Provider plan and endpoint entitlements | Not assessed |
| iRoots event ingress | Proposed HMAC + timestamp validation | Signature, freshness, replay, schema, tenant/event ownership | Design baseline only |

## Required checks

- Deny by default; require authentication on all non-public routes.
- Enforce authorization server-side for every resource and action.
- Verify tenant and owner isolation; never rely on client-side role checks.
- Restrict CORS origins and methods to explicit requirements.
- Validate content type, schema, size, pagination, and query complexity.
- Apply per-user/per-tenant rate limits and abuse controls.
- Ensure errors do not disclose tokens, stack traces, internal paths, or tenant data.
- Log security events without recording credentials or sensitive payloads.

No endpoint permissions have been changed by this audit.
