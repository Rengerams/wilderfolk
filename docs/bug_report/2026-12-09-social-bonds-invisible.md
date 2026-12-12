# Friendships and feuds existed in state but were invisible to the player

- Bug: The simulation maintained reciprocal friendships and feuds, but no player surface listed them, so social play read as inert even when 16 marriages, 9 feuds and 12 affairs had occurred in a 90-day colony.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-09
- Version/build: 0.6.5.1
- Reporter: social-system audit of a 90-day bot colony
- Area: Settler inspector / social presentation
- Owner module: `src/game/relationships.ts` (read-only projection); `src/components/SelectedEntityPanel.tsx`
- Related PR/commit: none yet

## Status history
- 2026-12-09 — resolved: added the owner projection and inspector rows.

## Observed behavior

The inspector showed marriage, courtship, affair and youth-love links, but not the friendship or feud
maps. Friendship scores grew from shared home/work/trade context at 06:00 and feuds from scandals and
conflict drift, yet the player had no way to see either without reading save data.

A 90-day `producers` bot colony ended with 42 settlers, 16 marriages, 10 births, 5 active marriages,
5 courtships, 12 affairs, 9 feuds started and 11 pregnancies. The systems were active; the bond state
was simply never presented.

## Expected behavior

The settler inspector lists the strongest friends (close vs ordinary) and active feuds, using the
relationship owner's scores. The panel must not re-parse prefixes or re-derive thresholds.

## Reproduction steps
1. Load the 90-day producers probe or any colony with shared housing/work.
2. Open the inspector for a settler with a high `friendships` entry.
3. Observe no friend/feud row, despite the score affecting stamina recovery and feud decay.

## Evidence

- `src/game/relationships.ts` — `friendCount`, `relationshipScore`, `FRIEND_CLOSE_THRESHOLD`.
- `src/components/SelectedEntityPanel.tsx` — relationship rows existed for romance but not friendship/feud.
- `docs/log/event-log-producers-seed12345-90d-2026-12-09T10-19-25-258Z.jsonl` — feuds, marriages and scandals did occur.

## Root cause

Social state was owned and simulated but had no read-only presentation projection.

## Fix

Added `relationships.summarizeSocialBonds(entity)` and `SocialBondEntry`/`SocialBondSummary`. It sorts
by score then id, marks close friends with the existing threshold and ignores malformed/zero/negative
entries. `SelectedEntityPanel` lists up to three friends and three feuds by name, with a short
empty-state explanation. The relationship pass also logs the first close-friend crossing to the
Chronicle, so the bond is visible even when the inspector is closed.

## Save/migration impact

None. Read-only projection over existing saved maps.

## Verification result

- PASS: `tests/relationships.socialBonds.test.ts` (2 tests: ordering/close flag; malformed-entry filtering)
- PASS: `tests/relationships.sharedHomeFriendship.test.ts` (close-friend crossing announced once)
- PASS: `npm run test:types`
