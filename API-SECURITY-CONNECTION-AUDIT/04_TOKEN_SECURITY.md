# 04 — Token Security & Lifecycle

## Evidence status

No access-token or refresh-token values were retrieved. No provider-issued token expiry, issued-at, audience, issuer, scopes, or revocation status was exposed in the inspected Base44 connector metadata.

| Control | Current result |
|---|---|
| Token values disclosed | No |
| Token expiry verified | No — metadata unavailable |
| Refresh-token rotation verified | No — metadata unavailable |
| Revocation verified | No — metadata unavailable |
| Token storage encryption verified | No — implementation not inspected |
| Secret redaction in logs verified | No — runtime logs not inspected |

## Required controls

1. Store credentials only in an approved secret store; never commit them to source or audit evidence.
2. Use short-lived access tokens where supported and refresh-token rotation with reuse detection.
3. Restrict token audience, resource, scopes, and tenant.
4. Validate issuer, audience, signature, expiry, not-before, and algorithm for JWTs.
5. Revoke credentials promptly after suspected compromise, owner removal, or integration retirement.
6. Prevent tokens from appearing in logs, URLs, analytics, exceptions, screenshots, or support exports.
7. Maintain key/token rotation runbooks and test revocation behavior in a non-production environment.
8. Separate development, staging, and production credentials.

## Evidence collection rules

Capture only redacted metadata such as token type, issuer, audience, issued-at, expiry timestamp, scope names, key ID, and rotation policy. Never capture raw token strings, client secrets, signing keys, or Authorization headers.

## Finding

**AUD- TOKEN-001 — Token lifecycle unverifiable.** Severity: Medium (provisional; evidence gap, not proof of an exploitable defect). Owner action: provide redacted provider metadata or approved connector documentation for review.
