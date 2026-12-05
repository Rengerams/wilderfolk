# Trade route overlay points to a different home hub

- Bug: Rendered route origin uses array order and building center instead of the actual caravan home access point.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, PR #266
- Reporter: static source trace
- Area: Trade and rendering
- Owner module: tradeCaravans.ts
- Related PR: #266

## Status history

- 2026-12-04: Canonical hub projection replaces the renderer's independent selection. Verification pending.

- 2026-12-04: Automated geometry and cumulative CI passed on fd28a48; browser verification remains open.

## Evidence and reproduction

Place a completed Store before a completed Market in building order and establish a route. The previous renderer chose the Store center, while the caravan targeted the Market access point. With no completed buildings the renderer omitted routes although caravans still had a fallback.

## Fix and verification

The render snapshot projects getTradeHubCenter for active routes; the renderer draws from that point. The trade regression asserts Market priority and door geometry. No persisted route state changes. Cumulative phase and standard CI passed on fd28a48. Browser verification not run; no local execution claimed.
