# Headless colony dialogue session isolation

- Bug: Independent headless colony runs can inherit live dialogue sessions keyed by reused citizen IDs.
- Status: resolved
- Severity: medium
- Date discovered: 2026-12-02
- Version/build: 0.6.5.1, development target 0.6.5.2
- Reporter: GitHub Actions
- Area: deterministic headless simulation and regression harness
- Owner module: scripts/colonyHealth.ts (scenario setup); src/game/humanChat.ts (dialogue lifecycle)
- Related PR/commit: [#278](https://github.com/Rengerams/wilderfolk/pull/278), b5ebf30415f0e6726b4e157415f94513c574ccbb

## Status history
- 2026-12-12 — resolved: verified in the merged tree; the current standard and full gates pass.
- 2026-12-02 — investigating: CI reproduced persisted-state divergence; canonical world adoption added to headless setup, pending rerun.

## Observed behavior
The 45-day producer run passes, but the subsequent vocational-observation A/B test fails exact persisted-byte equality. RNG snapshots compare equal. Comparing the complete expected and received JSON reveals differences only in dialogue history, active chat partner/phrase/session/ticks and associated animation frames for three citizens.

## Expected behavior
New seeded colony instances have isolated dialogue session lifecycles; observing a vocational census cannot change the run.

## Reproduction steps
1. Run `npm test -- colony-integration` at the original PR head.
2. Run the existing producer simulation and two 15-day seeded colonies in the same realm, with vocational observation enabled only in the second.
3. Compare the full save payload and RNG snapshots using the existing unchanged assertions.

## Evidence
[Failing Actions job](https://github.com/Rengerams/wilderfolk/actions/runs/46791427695/job/143154580095), tests/longRunColony.integration.test.ts:269. Citizen IDs 901, 951 and 1007 have different courtship chat state/history; all RNG owner states match.

## Root cause
A concrete isolation defect exists: prepareColonyWorld calls initGame directly, bypassing GameLoop's retainDialogueSessionsForWorld boundary. The dialogue owner maintains a module-level Map keyed by citizen IDs; startDialogueTreeChat rejects an existing key. Reusing the same seed and citizen IDs can therefore suppress a new scene because a previous world's session remains. This explains the class of differences in the CI log; confirmation that it is the only cause awaits rerunning the gate.

## Fix / proposed fix
Call the existing retainDialogueSessionsForWorld(world) once when the shared headless scenario is created, before ticking. No new dialogue owner, cache, scheduler, RNG rule or production gameplay change. Keep the existing persisted-byte and RNG equality assertions unchanged.

## Save/migration impact
None. No persisted fields are changed.

## Verification result
Original head: npm test -- colony-integration FAIL (45-day producer test PASS, observation parity FAIL). Existing dialogue world-replacement regression covers the reused lifecycle owner. Updated branch: local execution NOT RUN; CI pending.
