# Historical producer parity check is gated on an obsolete branch and has invalid JavaScript

- Bug: Historical producer parity check is gated on an obsolete branch and has invalid JavaScript.
- Status: investigating — historical baseline compatibility and fail-fast fix smoke-tested; full CI verification pending
- Severity: medium
- Date discovered: 2026-11-11
- Version/build: 0.6.5.2 development, main 926eb5f
- Reporter: 2026-11-11 code audit
- Area: test and CI infrastructure
- Owner module: .github/workflows/calendar-scheduler.yml
- Related branch: fix/audit-ci-gates-20261111

## Status history
- 2026-11-11 — investigating: reproduced by a source-level control-flow trace; targeted configuration patch committed, CI pending.

- 2026-12-22 — investigating: the trigger and comparison loop are now repaired, but main run 51073262667 demonstrates that the copied current harness fails before producing a baseline checkpoint.

## Observed behavior
The producer-parity job only runs when the PR head equals `fix/a1-calendar-restpunten-20261107`, so it is skipped for normal PRs and main pushes. If activated, its final Node script contains `for (const day of)` and cannot parse. The simulation output is piped through `tee` without explicitly enabling Bash pipefail.

## Expected behavior
The expensive historical A1 comparison is an explicit, usable optional check. When selected, it compares days 7, 30 and 360, failing on missing checkpoints or failed harness commands; the short calendar scheduler remains required.

## Reproduction steps
1. Inspect the `producer-parity` job in `.github/workflows/calendar-scheduler.yml` at main `926eb5f`.
2. Its branch-name condition is false for any other head, and the push event does not provide a PR head.
3. `for (const day of)` is invalid JavaScript; a run would fail in the final comparison step.

## Evidence
The named exact source paths and step conditions above were read at main `926eb5f`; no runtime outcome is invented.

## Root cause
A one-off historical branch condition persisted and the checkpoint loop lost its iterable list.

## Fix / proposed fix
Make the expensive job opt-in via typed `workflow_dispatch.inputs.producer_parity`, repair `for (const day of [7, 30, 360])`, and use explicit Bash for `-eo pipefail`. Keep the short calendar scheduler running on every PR and main push.

## Save/migration impact
None. No gameplay or persisted-state code changes.

## Verification result
NOT RUN for the optional 360-day job; manual dispatch and full workload remain to be verified. Calendar scheduler is exercised by PR CI.


## 2026-12-22 follow-up: baseline compatibility and failure propagation

- Evidence: [main run 51073262667, producer-parity](https://github.com/Rengerams/wilderfolk/actions/runs/51073262667/job/157699039708), commit `fe4881d`. The baseline exits with `ERR_MODULE_NOT_FOUND` for `tests/helpers/vocationalDiagnostics`; the current side completes and the comparison later reports missing day 7. The baseline revision `2a0acd8` also lacks the vocational balance export. No producer parity was measured.
- Expected: a producer run without `--vocational` works on both revisions with the identical harness; a failed harness exits immediately, and each seven-day log contains a day-7 checkpoint before the 360-day runs begin.
- Fix: load the two vocational-only modules only with `--vocational`; retain the existing census and balance output when requested. Select explicit Bash for every piped producer command and validate both day-7 checkpoints before long runs. Baseline, scenario, seed, thresholds and gameplay remain unchanged.
- Verification: historical failure confirmed from the GitHub job log. New implementation: PASS — copied identical harness into `2a0acd8` and current `fe4881d`; both `node --import tsx scripts/run-full-year.mts --scenario=producers --days=7 --bot --verbose` exit 0 with healthy colonies and day-7 checkpoints (baseline food 3457, skill 7.6, settlers 5; current food 3738, skill 8.646, settlers 9). Current `--days=1 --vocational` exits 0 with census at day 0 and 1. Exact early checkpoint validation and Bash pipefail check passed, and `tsc -p tsconfig.node.json --noEmit` passed. The local sandbox blocks the tsx CLI IPC socket; `node --import tsx` uses its loader without that socket. Full 360-day CI run NOT RUN.

## PR #294 phase scope

The phase gate correctly rejected an unregistered branch editing the protected calendar workflow. Renger approved this exact CI repair. The gate now binds permission to PR #294, its original branch, and the SHA-256 digests of the before/after workflow; any other protected edit remains subject to existing policy. A current main merge base and all four recorded cutovers are still required, and all cumulative proofs run. No gameplay or proof threshold is changed.

Local phase gate verification: PASS — exact real PR diff and current main ancestry accepted, all four cutovers verified, source guards and all 42 proof files passed (542 tests, every named acceptance case). Negative scope fixtures passed, including arbitrary workflow/package changes and incorrect PR identity.

The later concurrent dependency upgrade supersedes the initial compiler pin. The approved scope contains only the exact workflow edit; any package-manifest modification again fails the protected scope check.
Replayed again on the final 7.1.2 dependency merge (`2243de4` base): all 42 proof files, 542 tests, source guards and every named case PASS.

Follow-up: the concurrent dependency update also added unused standalone `ast`. On PR #294 only, the package-manifest digest pair now permits precisely its removal; the upgraded TypeScript version is preserved and every other protected change remains rejected. The complete cumulative phase proof is still required.
