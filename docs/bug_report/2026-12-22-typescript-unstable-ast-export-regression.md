# Floating TypeScript version breaks CI source guards

- Bug: TypeScript 7.1.2 removes an unstable AST export used by repository verification tools.
- Status: investigating — public AST export migrated, CI verification pending
- Severity: high (required CI blocks otherwise unrelated changes)
- Date discovered: 2026-12-22
- Version/build: main `58a3147`, PR #294
- Reporter: GitHub Actions logs
- Area: CI/dependency tooling
- Owner module: package manifest and lockfile, compiler API consumers in verification scripts
- Related PR: [#294](https://github.com/Rengerams/wilderfolk/pull/294)

## Status history
- 2026-12-22 — investigating: main and PR jobs fail with identical package-export error after lockfile update.

## Observed behavior
The required Node.js CI halts at the legacy DNA guard before it can build or execute the standard tests. The main lockfile changed TypeScript from 7.0.2 to 7.1.2 while the manifest allowed compatible minor upgrades using a caret range.

## Expected behavior
The package lock installs the compiler API version used by existing source guards, and unchanged guards execute normally before substantive tests.

## Reproduction steps
1. Check out main `58a3147`, install its lockfile with `npm ci`.
2. Run the existing standard check or legacy DNA guard.
3. Node reports `ERR_PACKAGE_PATH_NOT_EXPORTED` for `typescript/unstable/ast`.

## Evidence
[Main CI job](https://github.com/Rengerams/wilderfolk/actions/runs/51149318328/job/157965335633); [PR CI job](https://github.com/Rengerams/wilderfolk/actions/runs/51149582074/job/157966276105). The prior main `fe4881d` used TypeScript 7.0.2 and passed Node.js CI.

## Root cause
An unstable compiler API is not guaranteed stable across minor releases. Version 7.1.2 no longer exports this subpath; the caret range allowed the unsuitable version.

## Fix / proposed fix
The initial 7.0.2 pin proved the cause. Main then explicitly upgraded the manifest and lockfile to 7.1.2 in `2243de4`; retain those changes and migrate the sole legacy guard import to `typescript/ast`, the exported 7.1 API containing the same scanner and enums. Preserve all scanner checks; TypeScript 7.1 classifies `source` as a contextual keyword, so use the scanner’s identifier predicate alongside the original token kind to keep the existing alias-chain test passing.

## Save/migration impact
None. Development dependency only.

## Verification result
GitHub failure reproduced from logs. Local `npm ci` PASS; `typescript/package.json` reports 7.0.2 and `require.resolve('typescript/unstable/ast')` succeeds. `node --import tsx scripts/check-legacy-dna.mts` exits 0 (guard and scanner self-tests PASS). Both application and Node TypeScript builds passed (`tsc -p tsconfig.app.json --noEmit`, `tsc -p tsconfig.node.json --noEmit`). Compare of package versions verified no unrelated versions changed. Full Node.js CI pending.

Final follow-up: main `2243de4` explicitly updates TypeScript to 7.1.2. The initial local pin results above are historical; the final fix adopts the upgraded manifest and lockfile unchanged and migrates the import.

Final migration smoke: `npm ci` on the updated main lockfile PASS, TypeScript 7.1.2 public AST export resolved; the unchanged positive/negative fixture suite initially caught the new `source` contextual-keyword behavior. After using the scanner identifier predicate, the full legacy DNA guard and its scanner self-tests PASS. All existing assertions retain their original expected results.
Both TypeScript application and node checks PASS on 7.1.2. The real phase scope and all cumulative proofs also PASS (42 files, 542 tests, every named acceptance case). Full hosted CI remains pending.

The same dependency update introduced standalone `ast`, which is not the TypeScript AST subpath and has no caller. [PR full audit](https://github.com/Rengerams/wilderfolk/actions/runs/51152835018/job/157977576702) and [production audit](https://github.com/Rengerams/wilderfolk/actions/runs/51152835018/job/157977575945) both rejected it. Removed only that package and its unreachable dependency tree, and removed the obsolete browser-smoke URL suppression identified by Knip. Exact local `knip` and `knip --production --exclude exports,nsExports,types,nsTypes,enumMembers,namespaceMembers,duplicates` exit 0 with no output. No audit threshold or actual import is suppressed.
