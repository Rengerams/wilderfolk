# Phase gate rejects exact import repoints

- Status: resolved
- Date discovered: 2026-12-05
- Severity: medium
- Area: acceptance CI
- Owner: `scripts/check-phase-compliance.mjs`

An identical rename of the prey options module was rejected because two phase-owned files repointed imports. The gate treated those specifier edits as phase implementation changes.

After all cutovers are on main, verify the renamed file against Git's exact rename diff. A qualifying move keeps the same directory and both paths are outside phase scope. Require the complete protected file to match with only static module specifiers repointed. Run the existing cumulative proofs. Changed module contents, unrelated code edits and repoints to a different target do not qualify. The phase self-test covers all four outcomes.
