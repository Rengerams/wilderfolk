#!/usr/bin/env node
/**
 * Phase-compliance gate: the one machine-readable map from stable acceptance IDs to proof files.
 * Phase identity comes from the stacked head branch in the manifest, never from a PR title or a
 * checkbox. An unknown phase or an invalid manifest fails closed. Usage:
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
const ID_PATTERN = /^[A-Z][A-Z0-9]*-[a-z0-9-]+$/;

/** Every defect in the manifest, or an empty list. `fileExists` is injectable for the self-test. */
function validateManifest(manifest, fileExists = (file) => existsSync(path.join(ROOT, file))) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || manifest.version !== 1) {
    errors.push('manifest version must be 1');
  }
  const phases = manifest?.phases;
  if (!phases || typeof phases !== 'object') {
    errors.push('manifest.phases is required');
    return errors;
  }
  for (const phase of KNOWN_PHASES) {
    if (!Object.hasOwn(phases, phase)) {
      const later = [...KNOWN_PHASES].slice([...KNOWN_PHASES].indexOf(phase) + 1);
      if (later.some((next) => Object.hasOwn(phases, next))) errors.push(`missing prerequisite phase "${phase}"`);
    }
  }
  for (const [phase, entry] of Object.entries(phases)) {
    if (!KNOWN_PHASES.has(phase)) errors.push(`unknown phase id "${phase}"`);
    if (!entry || typeof entry !== 'object') {
      errors.push(`phase ${phase} must be an object`);
      continue;
    }
    if (!Array.isArray(entry.branches) || entry.branches.length === 0) {
      errors.push(`phase ${phase} needs at least one stacked branch`);
    }
    const ids = entry.ids;
    if (!ids || typeof ids !== 'object' || Object.keys(ids).length === 0) {
      errors.push(`phase ${phase} needs at least one acceptance id`);
      continue;
    }
    for (const [id, files] of Object.entries(ids)) {
      if (!ID_PATTERN.test(id)) errors.push(`invalid acceptance id "${id}"`);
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

function runSelfTest() {
  const valid = {
    version: 1,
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
      version: 1,
      phases: { Z9: { branches: ['x'], ids: { 'A1-duty-window': ['tests/a.test.ts'] } } },
    }, true, 1],
    ['missing branches fails', {
      version: 1,
      phases: { A1: { ids: { 'A1-duty-window': ['tests/a.test.ts'] } } },
    }, true, 1],
    ['empty ids fails', { version: 1, phases: { A1: { branches: ['x'], ids: {} } } }, true, 1],
    ['invalid acceptance id fails', {
      version: 1,
      phases: { A1: { branches: ['x'], ids: { 'bad id': ['tests/a.test.ts'] } } },
    }, true, 1],
    ['missing proof file fails', {
      version: 1,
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
  console.log(`${resolutionOk ? 'PASS' : 'FAIL'} branch resolution is explicit and unknown branches fail closed`);
  const cumulative = {
    version: 1,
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
    validateManifest({ version: 1, phases: { A2: cumulative.phases.A2 } }, () => true).length > 0;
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
if (!phase) {
  console.error(`phase-compliance: unknown phase for branch "${branch}"; add it to config/phase-compliance.json`);
  process.exit(1);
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
