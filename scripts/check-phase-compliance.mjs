#!/usr/bin/env node
/**
 * Phase-compliance gate: the one machine-readable map from stable acceptance IDs to proof files.
 * Phase identity comes from the stacked head branch in the manifest, never from a PR title or a
 * checkbox. An unknown phase requires a verified out-of-scope PR diff. Usage:
 *   node scripts/check-phase-compliance.mjs [--branch=<name>] [--self-test]
 * The proof run uses the repository's own vitest binary; no second test framework.
 */
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'config', 'phase-compliance.json');
/** The binding phase sequence from the canonical plan; an unlisted phase is a manifest defect. */
const KNOWN_PHASES = new Set(['A1', 'A2', 'B', 'C']);
const GATE_FILES = ['.github/workflows/phase-compliance.yml', 'config/phase-compliance.json', 'scripts/check-phase-compliance.mjs'];
const COMMIT_PATTERN = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const ID_PATTERN = /^[A-Z][A-Z0-9]*-[a-z0-9-]+$/;

/** Every defect in the manifest, or an empty list. `fileExists` is injectable for the self-test. */
function validateManifest(manifest, fileExists = (file) => existsSync(path.join(ROOT, file))) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || manifest.version !== 1) {
    errors.push('manifest version must be 1');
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
    if (!ids || typeof ids !== 'object' || Object.keys(ids).length === 0) {
      errors.push(`phase ${phase} needs at least one acceptance id`);
      continue;
    }
    for (const [id, files] of Object.entries(ids)) {
      if (!ID_PATTERN.test(id)) errors.push(`invalid acceptance id "${id}"`);
      if (acceptanceIds.has(id)) errors.push(`duplicate acceptance id "${id}"`);
      acceptanceIds.add(id);
      if (!Array.isArray(files) || files.length === 0) {
        errors.push(`acceptance id ${id} needs proof files`);
        continue;
      }
      for (const file of files) {
        if (typeof file !== 'string' || !file.startsWith('tests/')) {
          errors.push(`acceptance id ${id} has invalid proof file "${file}"`);
        } else if (!fileExists(file)) {
          errors.push(`acceptance id ${id} proof file is missing: ${file}`);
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

/** Cumulative, deduplicated proof files in the binding phase order. */
function proofFilesForPhase(manifest, phase) {
  const files = new Set();
  for (const predecessor of KNOWN_PHASES) {
    for (const file of Object.values(manifest.phases[predecessor].ids).flat()) files.add(file);
    if (predecessor === phase) break;
  }
  return [...files];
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
    ...Object.values(manifest.phases).flatMap((entry) => Object.values(entry.ids).flat()),
  ]);
  return files.filter((file) => scope.has(file));
}

function runSelfTest() {
  const valid = {
    version: 1,
    scopeFiles: ['src/game/workDuty.ts'],
    phases: {
      A1: {
        branches: ['impl/266-a1-duty'],
        ids: { 'A1-duty-window': ['tests/workDuty.window.test.ts'] },
      },
    },
  };
  const cases = [
    ['valid manifest passes', valid, true, 0],
    ['wrong version fails', { ...valid, version: 2 }, true, 1],
    ['unknown phase id fails', {
      ...valid,
      phases: { Z9: { branches: ['x'], ids: { 'A1-duty-window': ['tests/a.test.ts'] } } },
    }, true, 1],
    ['missing branches fails', {
      ...valid,
      phases: { A1: { ids: { 'A1-duty-window': ['tests/a.test.ts'] } } },
    }, true, 1],
    ['empty ids fails', { version: 1, phases: { A1: { branches: ['x'], ids: {} } } }, true, 1],
    ['invalid acceptance id fails', {
      ...valid,
      phases: { A1: { branches: ['x'], ids: { 'bad id': ['tests/a.test.ts'] } } },
    }, true, 1],
    ['missing proof file fails', {
      ...valid,
      phases: { A1: { branches: ['x'], ids: { 'A1-duty-window': ['tests/a.test.ts'] } } },
    }, false, 1],
  ];
  let failed = 0;
  for (const [label, manifest, fileExists, expected] of cases) {
    const errors = validateManifest(manifest, () => fileExists);
    const ok = (errors.length === 0 ? 0 : 1) === expected;
    if (!ok) failed++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${ok ? '' : ` (errors: ${errors.join('; ')})`}`);
  }
  const resolved = resolvePhase(valid, 'impl/266-a1-duty');
  const unknown = resolvePhase(valid, 'feature/unknown');
  const resolutionOk = resolved === 'A1' && unknown === null;
  if (!resolutionOk) failed++;
  console.log(`${resolutionOk ? 'PASS' : 'FAIL'} branch resolution is explicit`);
  const unrelated = changedPhasePaths(valid, ['docs/unrelated.md', 'src/game/unrelated.ts']);
  const inScope = ['src/game/workDuty.ts', 'tests/workDuty.window.test.ts', GATE_FILES[0]];
  const scopeOk = unrelated.length === 0 &&
    JSON.stringify(changedPhasePaths(valid, ['docs/unrelated.md', ...inScope])) === JSON.stringify(inScope);
  if (!scopeOk) failed++;
  console.log(`${scopeOk ? 'PASS' : 'FAIL'} scope distinguishes unrelated changes, owners, proofs and the gate`);
  const cumulative = {
    ...valid,
    phases: {
      ...valid.phases,
      A2: {
        branches: ['plan/scheduling-market-physiology'],
        ids: { 'A2-roster-rotation': ['tests/workDuty.window.test.ts', 'tests/hospitalShifts.test.ts'] },
      },
    },
  };
  const expectedA1 = ['tests/workDuty.window.test.ts'];
  const expectedA2 = [...expectedA1, 'tests/hospitalShifts.test.ts'];
  const proofOk =
    JSON.stringify(proofFilesForPhase(cumulative, 'A1')) === JSON.stringify(expectedA1) &&
    JSON.stringify(proofFilesForPhase(cumulative, 'A2')) === JSON.stringify(expectedA2) &&
    validateManifest({ ...valid, phases: { A2: cumulative.phases.A2 } }, () => true)
      .some((error) => error.includes('missing prerequisite'));
  const ambiguous = {
    ...cumulative,
    phases: {
      ...cumulative.phases,
      A2: { ...cumulative.phases.A2, branches: valid.phases.A1.branches, ids: valid.phases.A1.ids },
    },
  };
  const manifestErrors = validateManifest(ambiguous, () => true);
  const identityOk = manifestErrors.some((error) => error.includes('duplicate phase branch')) &&
    manifestErrors.some((error) => error.includes('duplicate acceptance id'));
  if (!identityOk) failed++;
  console.log(`${identityOk ? 'PASS' : 'FAIL'} conflicting branch and acceptance identities fail closed`);
  if (!proofOk) failed++;
  console.log(`${proofOk ? 'PASS' : 'FAIL'} downstream proof includes prerequisites once and missing prerequisites fail closed`);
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

const files = proofFilesForPhase(manifest, phase);
console.log(`phase-compliance: ${phase} on ${branch} — ${files.length} proof file(s)`);
const bin = path.join(ROOT, 'node_modules', '.bin', 'vitest');
const result = spawnSync(bin, ['run', ...files], {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, PATH: `${path.dirname(bin)}${path.delimiter}${process.env.PATH ?? ''}` },
});
process.exit(result.status ?? 1);
