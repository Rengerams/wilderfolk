# Pending route discards commanded walk

- Status: investigating
- Severity: medium
- Discovered: 2026-12-04
- Build: 099a06d3f5283eb8447dae2aa9872ece73b77fde
- Owner: pathfinding.steerWithPath; simulation/humanMovement.ts
- Related PR: [#267](https://github.com/Rengerams/wilderfolk/pull/267)

A capped movement search was reported as blocked, even when its retry cache explicitly retained a pending route. commuteHumanToBuilding cleared the commanded walk and resumeHumanWalk skipped stopped walkers; an unresolved route could not resume on offscreen ticks. A maxNodes=0 observation also promoted shared cache entries and could create an absent same-tile result.

Expected: a stopped unresolved leg retains its commanded destination and pace, while a definitive failure can release the facade. The current path owner remains the only steering verdict; no new walk target writer. The existing integrator still enforces physical step legality.

Change: distinguish pending from blocked in steerWithPath and retain/reissue pending commands through the existing humanMovement owner. Other direct consumers already branch on direct vs non-direct and preserve zero velocity. Zero-budget quote reads no longer promote or create entries. Existing retry budgets remain until the aggregate scheduler is implemented.

Regression coverage: tests/pathfinding.roadBudget.test.ts, including zero-budget observation and the expensive-route/definitive-disconnection distinction. CI not yet run on this commit.
