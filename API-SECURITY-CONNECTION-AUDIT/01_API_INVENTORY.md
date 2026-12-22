# 01 — API Inventory & Integration Boundaries

## Scope

| System | Observed integration surface | Current evidence | Audit status |
|---|---|---|---|
| GitHub | Repository API / repository contents / branches / pull requests | Repository access and repository files were readable | Partially verified |
| Base44 | App management and connector metadata | App ID resolved; main branch observed; connector metadata readable | Partially verified |
| HubSpot | Base44 OAuth connector metadata | Connector reported disconnected | Not connected |
| Dropbox | Base44 OAuth connector metadata | Connector reported disconnected | Not connected |
| Google Workspace | Base44 OAuth connector metadata | Connector reported disconnected | Not connected |
| Firecrawl | External research provider | No app-level connector or endpoint metadata captured in this audit | Not assessed |
| iRoots AI Games Community Sync | Event-driven HTTP integration | Prior project design context describes JSON-over-HTTP and signed event delivery | Design baseline only; runtime not verified |

## Trust boundaries

1. Owner/operator identity and approval boundary.
2. GitHub repository and branch permissions.
3. Base44 app runtime, app-user permissions, and connector credentials.
4. Third-party OAuth authorization servers and resource APIs.
5. iRoots game runtime / SDK to HTTP gateway.
6. Gateway validation to durable inbox / queue / workers.
7. Audit logs, evidence storage, and downstream community services.

## Data classification

- **Secrets:** OAuth access/refresh tokens, API keys, HMAC secrets, private keys, session tokens. Never store in repository audit files.
- **Sensitive operational metadata:** account identifiers, connector configuration, permission grants, callback URLs, endpoint names, request IDs.
- **Audit-safe evidence:** connector connected/disconnected booleans, documented scope names where provider exposes them, redacted permission matrices, token expiry timestamps without token values, commit/blob identifiers, and hashes.

## Inventory gaps

- Complete Base44 source tree and backend route inventory not inspected.
- No provider-side OAuth grant/consent screen or token introspection metadata available.
- No endpoint-by-endpoint authentication and authorization matrix supplied.
- Firecrawl API endpoint and account-level permission metadata not captured.
- iRoots runtime endpoints, deployed gateway, webhook configuration, and production telemetry not verified.

## Required follow-up evidence

For each integration, capture provider name, environment, base URL (non-secret), authentication mechanism, OAuth client identity (non-secret), exact scopes, callback URI, resource owner, endpoint list, required role, rate limits, token lifetime, rotation/revocation procedure, and evidence timestamp. Redact secrets and personal data.
