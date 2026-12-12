# Bug-report status audit — 2026-12-12

**Question:** are the reports in `docs/BUG_REPORTS/SUMMARY.md` actually resolved?

## Method

1. Parsed every `docs/bug_report/*.md` status field and every summary link.
2. Checked for orphaned reports, dead links and report/summary status disagreement.
3. For recent `investigating` reports whose fix and regression are already in merged `main`, checked
   the named owner/code path and ran the project gates.
4. Did not mass-close older reports: an investigating status is only changed when the fix, test and
   current gate result are all present.

## Result

| Status | Count |
| --- | ---: |
| resolved | 213 |
| investigating | 118 |
| non-standard status text | 6 |
| fixed (legacy wording) | 4 |
| status field still in the old bold format | 3 |

- **Every report now has a summary line**, and every summary link resolves. Four missing links were
  added (inspector armament, vocational instrumentation, leisure schedule, Leader's House arrival).
- **14 stale `investigating` reports were verified resolved** and updated: the seven 2026-12-04
  hospital/prison/attendance follow-ups from PR #266, and the seven 2026-12-02 fixes for affair
  cadence, apprentice workplace entry, headless dialogue isolation, housing placement reasons,
  weather cadence, orphan adoption and vocational instrumentation. Evidence: the fixes are in the
  merged tree and `npm test -- standard` / `npm test -- full` pass.
- **118 reports remain `investigating`.** They are not proven resolved. About **101 summary lines
  still say "CI pending"**, many from sessions whose fixes almost certainly merged later. Closing
  them without per-report evidence would repeat the stale-status problem, so they are left for
  targeted triage.

## Reports that still need live/runtime proof

Examples from the remaining set, not a complete list:

- Leader's House spouse arrival — minimal movement patch, no live-save arrival proof.
- Wildlife predator ceiling / prey collapse — long-run ecology not re-verified.
- Route backlog stalls walking — mitigation verified, long individual waits still possible.
- Settlers walk into building walls — follow-up linked to PR #136, live runtime pending.
- Large-city ecology scaling and preserve habitat recovery — balance/long-run evidence missing.
- Workforce donor-scan and session-import stalls — profiling on a large save pending.
- Reputation/election/battle-report presentation items — no current runtime observation.

## Metadata cleanup still pending

- Three reports use bold `**Status:**` instead of the template's `- Status:` line.
- Six use free-form text such as "fix implemented; CI pending"; they should become `investigating`
  until a gate run proves them.
- Fifty-five summary lines do not name a status at all (the one-line index often only describes the
  fix). This is not a contradiction, but it makes the index hard to scan.

## Verification

- `npm test -- standard` — PASS (492 files, 3,827 tests on the pushed tree).
- `npm test -- full` — PASS after the final merge and documentation pass (14 steps; integration files,
  360-day invariants, worker boundary, knip, production bundle).
- `npm test -- check` — PASS (docs links, comments, source guards).
- Local `main` and `origin/main` were verified identical after the final push.
