# 02 — OAuth Scopes & Consent Review

## Observed Base44 connector metadata

Base44 app ID: `6b21cc1df018e37020d0bbf8`

| Connector | Auth method | Connected | Scopes returned | Token expiry returned |
|---|---|---:|---|---|
| GitHub API | OAuth | No | Not exposed | Not exposed |
| HubSpot | OAuth | No | Not exposed | Not exposed |
| Dropbox | OAuth | No | Not exposed | Not exposed |
| Google Workspace | OAuth | No | Not exposed | Not exposed |

The connector metadata returned `connected=false` for all four connectors and `connected_count=0`. It did not return a granted-scope list, access token, refresh token, expiry timestamp, or consent record.

## Assessment

- No OAuth scope can be certified as least-privilege from the available evidence.
- Disconnected connector status is not evidence that a provider-side grant has been revoked.
- No credentials were requested, displayed, or stored.
- Scope names must be collected from provider consent/grant metadata or the connector's documented configuration, not inferred from product descriptions.

## Scope review checklist

For each future active connector, verify:
- Exact granted scopes versus requested scopes.
- Read-only versus write scopes.
- Organization/repository/app resource restrictions.
- Offline access / refresh-token scope.
- Admin or broad account-wide scopes.
- User consent versus organization-admin consent.
- OAuth redirect URI exact match and state/PKCE protections where supported.
- Scope changes require owner approval and a new evidence record.

## Acceptance rule

**Not assessed / unavailable** is the correct result until provider-issued scope evidence is available. Do not label an integration compliant based only on connector name or connection status.
