# 05 — iRoots AI Games Community Sync Security Baseline

## Architecture context

The project design baseline describes an event-driven integration using JSON over HTTP between game runtime/SDKs, an iBeth workspace, and community services. A proposed flow is:

Game runtime / SDK → HTTP gateway → request validation → durable inbox → queue/workers → iBeth workspace and community services.

This is a design reference from prior project context. The live deployment, actual endpoint URLs, runtime implementation, and production configuration have not been verified in this inspection.

## Required message security

- Verify HMAC over the exact raw request body before JSON parsing.
- Use constant-time signature comparison.
- Validate signed timestamp against a bounded freshness window.
- Enforce replay protection using event ID and timestamp/nonce policy.
- Enforce idempotency with a durable unique event ID constraint.
- Validate schema, event type, tenant, actor, ownership, and payload size.
- Reject malformed or unauthorized events; do not silently downgrade verification.
- Avoid logging raw payloads where they may contain personal or sensitive data.

## Prior protocol response expectations (design baseline; not runtime verified)

| Condition | Expected response |
|---|---:|
| Accepted event | 202 |
| Duplicate event | 200 |
| Invalid signature or stale timestamp | 401 |
| Invalid schema/type | 422 |

These are proposed contract expectations and must be confirmed against implementation and tests before acceptance.

## Multi-language SDK scope

Prior design work referenced C#, Python, Go, PHP, Java, Rust, Ruby, and JavaScript SDKs. Each SDK must share canonical signing rules, timestamp units, encoding, error handling, and test vectors.

## Required security tests

- Tampered body and signature mismatch.
- Stale/future timestamp boundaries.
- Replay of previously accepted event.
- Duplicate event under concurrent delivery.
- Cross-tenant event substitution.
- Invalid schema, oversized payload, unknown event type.
- HMAC key rotation and overlapping key IDs.
- Retry after timeout and worker crash recovery.
- Queue poison-message handling and dead-letter access controls.

## Status

Design baseline documented; implementation and runtime security remain **not assessed**.
