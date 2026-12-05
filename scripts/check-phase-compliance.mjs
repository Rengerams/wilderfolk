#!/usr/bin/env node
/**
 * Phase-compliance gate: the one machine-readable map from stable acceptance IDs to exact executable proof.
 * Phase identity comes from the stacked head branch in the manifest, never from a PR title or a
 * checkbox. An unknown phase requires a verified out-of-scope PR diff. Usage:
 *   node scripts/check-phase-compliance.mjs [--branch=<name>] [--self-test]
 * The proof run uses the repository's own vitest binary; no second test framework.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'config', 'phase-compliance.json');
/** The binding phase sequence from the canonical plan; an unlisted phase is a manifest defect. */
const KNOWN_PHASES = new Set(['A1', 'A2', 'B', 'C']);
const GATE_FILES = ['.github/workflows/phase-compliance.yml', 'config/phase-compliance.json', 'scripts/check-phase-compliance.mjs'];
const COMMIT_PATTERN = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const REQUIRED_IDS = {
  A1: ['A1-duty-window', 'A1-duty-consumers', 'A1-duty-hotpath', 'ALL-guard-selftest'],
  A2: ['A2-roster-rotation', 'A2-roster-transitions', 'A2-roster-persistence', 'ALL-ownership'],
  B: ['B-market-bonus', 'B-shared-hub', 'B-civic-neutral', 'B-trade-lifecycle'],
  C: ['C-attendance-facts', 'C-day-close', 'C-career-credit', 'C-fatigue-retired', 'C-save-worker'],
};
const SOURCE_GUARD_ID = 'ALL-guard-selftest';

/** Every defect in the manifest, or an empty list. `fileExists` is injectable for the self-test. */
function validateManifest(manifest, fileExists = (file) => existsSync(path.join(ROOT, file))) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || manifest.version !== 2) {
    errors.push('manifest version must be 2');
  }
  const scopeFiles = manifest?.scopeFiles;
  if (!Array.isArray(scopeFiles) || scopeFiles.length === 0 || new Set(scopeFiles).size !== scopeFiles.length ||
    scopeFiles.some((file) => typeof file !== 'string' || !/^[\w./-]+$/.test(file) ||
      file.startsWith('/') || file.split('/').some((part) => !part || part === '.' || part === '..'))) {
    errors.push('manifest.scopeFiles must contain unique repository-relative file paths');
  }
  const phases = manifest?.phases;
  if (!phases || typeof phases !== 'object' || Array.isArray(phases) || Object.keys(phases).length === 0) {
    errors.push('manifest.phases is required');
    return errors;
  }
  for (const phase of KNOWN_PHASES) {
    if (!Object.hasOwn(phases, phase)) {
      const later = [...KNOWN_PHASES].slice([...KNOWN_PHASES].indexOf(phase) + 1);
      if (later.some((next) => Object.hasOwn(phases, next))) errors.push(`missing prerequisite phase "${phase}"`);
    }
  }
  const branches = new Set();
  const acceptanceIds = new Set();
  for (const [phase, entry] of Object.entries(phases)) {
    if (!KNOWN_PHASES.has(phase)) errors.push(`unknown phase id "${phase}"`);
    if (!entry || typeof entry !== 'object') {
      errors.push(`phase ${phase} must be an object`);
      continue;
    }
    if (!Array.isArray(entry.branches) || entry.branches.length === 0) {
      errors.push(`phase ${phase} needs at least one stacked branch`);
    } else {
      for (const branch of entry.branches) {
        if (typeof branch !== 'string' || branch.trim() !== branch || !branch) {
          errors.push(`phase ${phase} has an invalid branch identity`);
        } else if (branches.has(branch)) {
          errors.push(`duplicate phase branch "${branch}"`);
        } else {
          branches.add(branch);
        }
      }
    }
    const ids = entry.ids;
    if (!ids || typeof ids !== 'object' || Array.isArray(ids)) {
      errors.push(`phase ${phase} needs an acceptance ID map`);
      continue;
    }
    const required = REQUIRED_IDS[phase] ?? [];
    for (const id of required) {
      if (!Object.hasOwn(ids, id)) errors.push(`phase ${phase} missing required acceptance ID "${id}"`);
    }
    for (const [id, evidence] of Object.entries(ids)) {
      if (!required.includes(id)) errors.push(`phase ${phase} has unexpected acceptance ID "${id}"`);
      if (acceptanceIds.has(id)) errors.push(`duplicate acceptance id "${id}"`);
      acceptanceIds.add(id);
      const { files, cases, sourceGuardSelfTest } = evidence ?? {};
      if (!Array.isArray(files) || new Set(files).size !== files.length ||
        !cases || typeof cases !== 'object' || Array.isArray(cases)) {
        errors.push(`acceptance ID ${id} needs unique proof files and a case map`);
        continue;
      }
      if (id === SOURCE_GUARD_ID) {
        if (sourceGuardSelfTest !== true || files.length > 0 || Object.keys(cases).length > 0) {
          errors.push(`acceptance ID ${id} must use the existing source guard self-test and check only`);
        }
        continue;
      }
      if (sourceGuardSelfTest !== undefined || files.length === 0 || Object.keys(cases).length === 0) {
        errors.push(`acceptance ID ${id} needs executable named tests`);
      }
      for (const file of files) {
        if (typeof file !== 'string' || !/^tests\/[\w.-]+(?:\/[\w.-]+)*\.test\.tsx?$/.test(file) ||
          file.split('/').some((part) => part === '.' || part === '..')) {
          errors.push(`acceptance ID ${id} has invalid proof file "${file}"`);
        } else if (!fileExists(file)) {
          errors.push(`acceptance ID ${id} proof file is missing: ${file}`);
        }
      }
      for (const [file, names] of Object.entries(cases)) {
        if (!files.includes(file) || !Array.isArray(names) || names.length === 0 ||
          new Set(names).size !== names.length ||
          names.some((name) => typeof name !== 'string' || !name || name.trim() !== name)) {
          errors.push(`acceptance ID ${id} has invalid or duplicate case names in "${file}"`);
        }
      }
    }
  }
  return errors;
}

/** The phase a stacked branch belongs to, or `null` for an unknown branch. */
function resolvePhase(manifest, branch) {
  for (const [phase, entry] of Object.entries(manifest.phases)) {
    if (Array.isArray(entry.branches) && entry.branches.includes(branch)) return phase;
  }
  return null;
}

/** Cumulative proof entries in the binding phase order. */
function proofForPhase(manifest, phase) {
  const criteria = [];
  for (const predecessor of KNOWN_PHASES) {
    criteria.push(...Object.entries(manifest.phases[predecessor].ids));
    if (predecessor === phase) break;
  }
  return criteria;
}

/** Cumulative, deduplicated files for the existing Vitest run. */
function proofFilesForPhase(manifest, phase) {
  return [...new Set(proofForPhase(manifest, phase).flatMap(([, evidence]) => evidence.files))];
}

/** An exact case in the specified file must execute once and pass; skipped cases are not evidence. */
function evaluateNamedProofs(criteria, report) {
  const byFile = new Map();
  for (const result of report?.testResults ?? []) {
    const file = path.relative(ROOT, result.name).split(path.sep).join('/');
    const counts = byFile.get(file) ?? new Map();
    for (const test of result.assertionResults ?? []) {
      const match = counts.get(test.fullName) ?? { total: 0, passed: 0 };
      match.total++;
      if (test.status === 'passed') match.passed++;
      counts.set(test.fullName, match);
    }
    byFile.set(file, counts);
  }
  return criteria.filter(([, evidence]) => !evidence.sourceGuardSelfTest).map(([id, evidence]) => {
    const missing = [];
    let count = 0;
    for (const [file, names] of Object.entries(evidence.cases)) {
      for (const name of names) {
        count++;
        const match = byFile.get(file)?.get(name);
        if (match?.total !== 1 || match.passed !== 1) missing.push(`${file} :: ${name}`);
      }
    }
    return { id, count, missing };
  });
}

/** PR changes since the real merge base, including both names of a moved file. */
function readChangedPaths(base, head) {
  if (!COMMIT_PATTERN.test(base ?? '') || !COMMIT_PATTERN.test(head ?? '')) {
    throw new Error('verified scope requires full PHASE_BASE_SHA and PHASE_HEAD_SHA commit IDs');
  }
  const diff = spawnSync('git', ['diff', '--name-only', '--no-renames', '-z', `${base}...${head}`, '--'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (diff.status !== 0) throw new Error(diff.error?.message ?? (diff.stderr.trim() || 'git diff failed'));
  return diff.stdout.split('\0').filter(Boolean);
}

/** Match changed paths against the protected runtime, gate and registered proof files. */
function changedPhasePaths(manifest, files) {
  const scope = new Set([
    ...GATE_FILES,
    ...manifest.scopeFiles,
    ...Object.values(manifest.phases).flatMap((entry) => Object.values(entry.ids).flatMap((evidence) => evidence.files)),
  ]);
  return files.filter((file) => scope.has(file));
}

function runSelfTest() {
  const file = 'tests/workDuty.window.test.ts';
  const name = 'suite exact case';
  const proof = { files: [file], cases: { [file]: [name] } };
  const manifest = {
    version: 2,
    scopeFiles: ['src/game/workDuty.ts'],
    phases: {
      A1: {
        branches: ['impl/266-a1-duty'],
        ids: {
          'A1-duty-window': proof,
          'A1-duty-consumers': proof,
          'A1-duty-hotpath': proof,
          [SOURCE_GUARD_ID]: { files: [], cases: {}, sourceGuardSelfTest: true },
        },
      },
    },
  };
  const mutated = (evidence) => ({
    ...manifest,
    phases: { A1: { ...manifest.phases.A1, ids: { ...manifest.phases.A1.ids, 'A1-duty-window': evidence } } },
  });
  const cumulative = {
    ...manifest,
    phases: {
      ...manifest.phases,
      A2: {
        branches: ['impl/266-a2-hospital'],
        ids: Object.fromEntries(REQUIRED_IDS.A2.map((id) => [id, proof])),
      },
    },
  };
  cumulative.phases.A2.ids['A2-roster-rotation'] = {
    files: ['tests/hospitalShifts.test.ts'], cases: { 'tests/hospitalShifts.test.ts': [name] },
  };
  const conflicting = structuredClone(cumulative);
  conflicting.phases.A2.branches = manifest.phases.A1.branches;
  conflicting.phases.A2.ids['A1-duty-window'] = proof;
  const missingId = structuredClone(manifest);
  delete missingId.phases.A1.ids['A1-duty-window'];
  const skipCase = { fullName: name, status: 'pending' };
  const passCase = { fullName: name, status: 'passed' };
  const cases = [
    ['valid manifest passes', validateManifest(manifest, () => true).length === 0],
    ['wrong version fails', validateManifest({ ...manifest, version: 1 }, () => true).length > 0],
    ['unknown phase fails', validateManifest({ ...manifest, phases: { Z9: manifest.phases.A1 } }, () => true).length > 0],
    ['missing phase fails', validateManifest({ ...cumulative, phases: { A2: cumulative.phases.A2 } }, () => true)
      .some((error) => error.includes('missing prerequisite'))],
    ['missing acceptance ID fails', validateManifest(missingId, () => true).some((error) => error.includes('missing required'))],
    ['missing proof file fails', validateManifest(manifest, () => false).length > 0],
    ['missing and duplicate case names fail', [[], [name, name]].every((names) =>
      validateManifest(mutated({ ...proof, cases: { [file]: names } }), () => true).length > 0)],
    ['branch and acceptance conflicts fail', ['duplicate phase branch', 'duplicate acceptance id'].every((reason) =>
      validateManifest(conflicting, () => true).some((error) => error.includes(reason)))],
    ['branch resolution is explicit', resolvePhase(manifest, 'impl/266-a1-duty') === 'A1' &&
      resolvePhase(manifest, 'feature/unknown') === null],
    ['scope distinguishes unrelated changes, owners, proofs and the gate',
      changedPhasePaths(manifest, ['docs/unrelated.md', 'src/game/unrelated.ts']).length === 0 &&
      changedPhasePaths(manifest, ['src/game/workDuty.ts', file, GATE_FILES[0]]).length === 3],
    ['downstream proof includes prerequisites once', proofForPhase(cumulative, 'A2').length === 8 &&
      proofFilesForPhase(cumulative, 'A2').join(',') === `${file},tests/hospitalShifts.test.ts`],
    ...[
      ['records one passing exact case', [passCase], true],
      ['rejects an absent case', [], false],
      ['rejects a near-match case name', [{ ...passCase, fullName: `${name} renamed` }], false],
      ['rejects a skipped exact case', [skipCase], false],
      ['rejects duplicate exact cases', [passCase, passCase], false],
    ].map(([label, assertionResults, shouldPass]) => [
      label, (evaluateNamedProofs([['A1-duty-window', proof]], {
        testResults: [{ name: path.join(ROOT, file), assertionResults }],
      })[0].missing.length === 0) === shouldPass,
    ]),
  ];
  for (const [label, passed] of cases) console.log(`${passed ? 'PASS' : 'FAIL'} ${label}`);
  const failed = cases.filter(([, passed]) => !passed).length;
  if (failed > 0) {
    console.error(`phase-compliance self-test: FAILED (${failed} case(s))`);
    process.exit(1);
  }
  console.log('phase-compliance self-test: PASS');
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
} catch (error) {
  console.error(`phase-compliance: cannot read ${path.relative(ROOT, MANIFEST)}: ${error.message}`);
  process.exit(1);
}
const errors = validateManifest(manifest);
if (errors.length > 0) {
  console.error(`phase-compliance: invalid manifest\n  ${errors.join('\n  ')}`);
  process.exit(1);
}

const branchFlag = args.find((arg) => arg.startsWith('--branch='));
const branch = process.env.PHASE_BRANCH ?? process.env.GITHUB_HEAD_REF ?? branchFlag?.slice('--branch='.length);
if (!branch) {
  console.error('phase-compliance: no stacked branch identity (set PHASE_BRANCH or GITHUB_HEAD_REF)');
  process.exit(1);
}
const phase = resolvePhase(manifest, branch);
const base = process.env.PHASE_BASE_SHA;
const head = process.env.PHASE_HEAD_SHA;
if (!phase || base !== undefined || head !== undefined) {
  let scopedChanges;
  try {
    scopedChanges = changedPhasePaths(manifest, readChangedPaths(base, head));
  } catch (error) {
    console.error(`phase-compliance: unable to verify PR scope: ${error.message}`);
    process.exit(1);
  }
  if (!phase) {
    if (scopedChanges.length === 0) {
      console.log(`phase-compliance: NOT_APPLICABLE — verified PR diff for "${branch}" has no phase-scope changes`);
      process.exit(0);
    }
    console.error(`phase-compliance: unknown phase for in-scope branch "${branch}": ${scopedChanges.join(', ')}`);
    process.exit(1);
  }
}

const criteria = proofForPhase(manifest, phase);
const files = proofFilesForPhase(manifest, phase);
console.log(`phase-compliance: ${phase} on ${branch} (${head ?? 'local checkout'}) — ${files.length} proof file(s)`);
let failed = false;
if (criteria.some(([id]) => id === SOURCE_GUARD_ID)) {
  for (const guardArgs of [['--self-test'], []]) {
    const command = ['scripts/check-source-guards.mjs', ...guardArgs];
    console.log(`phase-compliance: ${SOURCE_GUARD_ID} RUN node ${command.join(' ')}`);
    const guard = spawnSync(process.execPath, command, { cwd: ROOT, stdio: 'inherit' });
    failed ||= guard.status !== 0;
  }
  console.log(`phase-compliance: ${SOURCE_GUARD_ID} ${failed ? 'FAIL' : 'PASS'}`);
}

const bin = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');
const temp = mkdtempSync(path.join(tmpdir(), 'wilderfolk-phase-'));
const reportPath = path.join(temp, 'results.json');
try {
  const testArgs = [bin, 'run', ...files, '--reporter=default', '--reporter=json', `--outputFile.json=${reportPath}`];
  console.log(`phase-compliance: RUN node ${testArgs.join(' ')}`);
  const result = spawnSync(process.execPath, testArgs, { cwd: ROOT, stdio: 'inherit' });
  failed ||= result.status !== 0;
  const report = JSON.parse(readFileSync(reportPath, 'utf8'));
  for (const { id, count, missing } of evaluateNamedProofs(criteria, report)) {
    console.log(`phase-compliance: ${id} ${missing.length ? 'FAIL' : 'PASS'} (${count - missing.length}/${count} named cases)`);
    if (missing.length) {
      console.error(`  Missing, duplicate, skipped or failed exact case:\n  ${missing.join('\n  ')}`);
      failed = true;
    }
  }
} catch (error) {
  failed = true;
  console.error(`phase-compliance: unable to verify executed test cases: ${error.message}`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;
