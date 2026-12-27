#!/usr/bin/env node
/**
 * Phase-compliance gate: the one machine-readable map from stable acceptance IDs to exact executable proof.
 * Phase identity comes from the stacked head branch in the manifest, never from a PR title or a
 * checkbox. Unregistered branches require verified out-of-scope changes or post-cutover integration proof. Usage:
 *   node scripts/check-phase-compliance.mjs [--branch=<name>] [--self-test]
 * The proof run uses the repository's own vitest binary; no second test framework.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = process.cwd();
const MANIFEST = path.join(ROOT, 'config', 'phase-compliance.json');
/** The binding phase sequence from the canonical plan; an unlisted phase is a manifest defect. */
const KNOWN_PHASES = new Set(['A1', 'A2', 'B', 'C']);
const SCOPE_FILES_REQUIRED = ['.github/workflows/phase-compliance.yml', 'config/phase-compliance.json', 'scripts/check-phase-compliance.mjs'];
const BOOKKEEPING_FILES = new Set(['CHANGELOG.md', 'OWNERSHIP_OVERVIEW.md', 'docs/BUG_REPORTS/SUMMARY.md']);
const POST_CUTOVER_INTEGRATION = new Set([
  'scripts/check-phase-compliance.mjs',
  'src/game/gameTick.ts',
  'src/game/simWorker/simPrep.ts',
  'src/game/simulation/decisionRegistry.ts',
]);
const EQUIPMENT_PANEL = 'src/components/SelectedEntityPanel.tsx';
const EQUIPMENT_SPAN = [[
  '          <p className="text-amber-300">⚔️ In combat</p>',
  '        {entity.tamedBy && (',
]];
// Restrict the romance follow-up to first-meeting movement and its optional ID.
// Any additional change to duty or attendance still fails the scope comparison.
const APPROACH_SPANS = [
  ['  isEligibleToCourt,', '  isMaritalHomeOccupiedBySpouse,'],
  ['    entity.indoorBuildingId = undefined;', '    reconcileAffairPartner(entity, entityById, state.tick);'],
  ['        hasAffairPartner(entity, entityById) ||', '        (state.tick + entity.id) % OFFSCREEN_HUMAN_THROTTLE === 0);'],
  ['          ? currentPartner', '      // A candidate that has not been ticked yet may still be asleep. Wait for'],
  ['            // Binding remains owned by the close-contact branch below.', '            const chaseSpeed = atHome ? 0.35 : 0.45;'],
  ['            (h) => isValidAffairTarget(entity, h, state.tick) && canMeetAffair(h),', '        const trystTarget = getAffairTrystTarget(entity, paramour, entityById, buildingById);'],
];
// The owner approved the shared duty-rest follow-up on the already open PR, not a phase reopen.
const SHARED_DUTY_REST_PR = {
  branch: 'refactor/rename-hunting-spot-prey',
  number: '283',
  files: new Set([
    'src/components/SelectedBuildingPanel.tsx',
    'src/game/buildings.ts',
    'src/game/gameTick.ts',
    'src/game/gameTypes.ts',
    'src/game/hospitalShifts.ts',
    'src/game/prisonGuardDuty.ts',
    'src/game/prisonShifts.ts',
    'src/game/saveLoad.ts',
    'src/game/saveSchema.ts',
    'src/game/simBuffers/simDelta.ts',
    'src/game/simWorker/gameWorker.ts',
    'src/game/simulation/decisionRegistry.ts',
    'src/game/workDuty.ts',
    'src/game/workSchedule.ts',
    'tests/hospitalShifts.test.ts',
    'tests/prisonShifts.test.ts',
  ]),
};
// The owner approved this exact producer CI repair for PR #294; all phase proofs still apply.
const PRODUCER_PARITY_CI_PR = {
  branch: 'fix/producer-parity-baseline-20261222',
  number: '294',
  files: {
    '.github/workflows/calendar-scheduler.yml': {
      before: '763ecae28f3080ea738d92e1741cc4bbe35cdc6600c64dfaf1c483e9b03b9e83',
      after: '9d19fcb09eb1cde48bc4ee1bf749901d09ee89a7303594007563be0c69f8c933',
    },
    'package.json': {
      before: 'c66d26b22ebb20999e6638588f324e8f6e35fe22b2c09ce2f633d0a5cb076921',
      after: '38a5745eea941b31a47575e5308f0852f810916e186375c130975c2ecdc06047',
    },
  },
};
// PR #300 only changes the age-specific sleep plan and its consumers.
const CHILD_SLEEP_PR = {
  branch: 'fix/preschool-bedtime-20261223',
  number: '300',
  files: {
    'src/game/humanSchedule.ts': {
      before: 'ae5e84d2ef3b4d1b7c04e23c4e364d52e4c9bdddef040b632db7256f9958e531',
      after: '8c45e3538dc3b624e44a269774449493487843a72d92d458e7dad5115cd0bc24',
    },
    'src/game/humanTick.ts': {
      before: '76b20ee900ed2efa43883087fa9bfcaa8a739f676e0b79d1025458f907dd2a36',
      after: '595f73b44718263789ced35e6ae97e80817ab98f13ab014f5e70e13253f89bba',
    },
    'src/game/humanStatus.ts': {
      before: '488607f1291d9b6de4ad569a76cb1a310a6edcd2e6e42c9203272aeea12ac198',
      after: '42b5f69307c483d4cf1ce729704be6a61a6e0ac42be1d535bb33ff97346aba1e',
    },
  },
};
// PR #298 changes only the vacancy projection and exports the existing idle predicate.
const STAFFING_VACANCY_PR = {
  branch: 'fix/staffing-vacancy-explanation-20261222',
  number: '298',
  files: {
    'src/components/SelectedBuildingPanel.tsx': {
      before: '589b9bcb011b3204320f2304d159e201055a3ab86c706e262d643a93840589ac',
      after: 'dd33440730e4d5e44e0ca19a8327725b8e495de4fa32bd4a3b849e98066a86bd',
    },
    'src/game/dashboardData.ts': {
      before: 'e1971f6d53c88f09456828d369421ee02c2b159c57990b2d401795c87a845dfc',
      after: '4f641ee9c549637a4f4de4ad56fdc10d3c139c3445e290c46ebed5e14a68d4a3',
    },
    'src/game/workforce.ts': {
      before: 'a5ffc9758a01a1aed0f8b99443e2924cfc7e88e489a2594daf3f1ee66d2606a9',
      after: '416cdeb4cb9cd5202080d92ee609186ab370c0c16d795669d4c8e166d890f043',
    },
  },
};
// PR #299 changes only the candidate scan order and safe ranking prune.
const STAFFING_ROUTE_ORDER_PR = {
  branch: 'fix/staffing-route-order-20261223',
  number: '299',
  files: {
    'src/game/workforce.ts': {
      before: '416cdeb4cb9cd5202080d92ee609186ab370c0c16d795669d4c8e166d890f043',
      after: '9d20a272ea4b9a2343b98a0a06b2360bf6e32e6bb5226d08087a6301fd0d6e15',
    },
  },
};
// PR #301 changes only supervised hotel lodging consumers; all shipped phase proofs still apply.
const HOTEL_SUPERVISION_PR = {
  branch: 'fix/child-hotel-supervision-20261223',
  number: '301',
  files: {
    'src/game/humanTick.ts': {
      before: '595f73b44718263789ced35e6ae97e80817ab98f13ab014f5e70e13253f89bba',
      after: 'aa1ec7d691058256096bcffee83100db289edaf0e2d8f6bc2afe9519d211ead7',
    },
    'src/game/humanStatus.ts': {
      before: '42b5f69307c483d4cf1ce729704be6a61a6e0ac42be1d535bb33ff97346aba1e',
      after: 'a4e710ec40fad7ccae8e6b79eba3f6df2439dabf2351f0be17735df517233589',
    },
    'src/components/SelectedBuildingPanel.tsx': {
      before: 'dd33440730e4d5e44e0ca19a8327725b8e495de4fa32bd4a3b849e98066a86bd',
      after: '07a8e502954ea0d2a1b089f454e3ab491968c170172870a03bd68af206391840',
    },
  },
};
// PR #304 reuses the housing search during the staffing prepass; duty code is unchanged.
const ASSIGNMENT_SEARCH_PR = {
  branch: 'fix/assignment-performance-20261223',
  number: '304',
  files: {
    'src/game/workforce.ts': {
      before: '9d20a272ea4b9a2343b98a0a06b2360bf6e32e6bb5226d08087a6301fd0d6e15',
      after: '1f9e318ecf678f1798585cbd258adefcd33b8de411ed86c26b49f157400eba0c',
    },
  },
};
// PR #307 releases only Fishing Spot posts with zero valid physical approaches and explains that verdict.
const FISHING_SHORE_ACCESS_PR = {
  branch: 'fix/fishing-shore-access-20261226',
  number: '307',
  files: {
    'src/game/workforce.ts': {
      before: '1f9e318ecf678f1798585cbd258adefcd33b8de411ed86c26b49f157400eba0c',
      after: 'e2e6f0efb94d9474e967a94c4afd5dceb293facf4e8220d15416d2dbca5b0682',
    },
    'src/game/dashboardData.ts': {
      before: '4f641ee9c549637a4f4de4ad56fdc10d3c139c3445e290c46ebed5e14a68d4a3',
      after: 'b99cb7290f04917bdc24ea50f26f5c039869b47d274d2a0749f1c343c63130ce',
    },
  },
};
// PR #308 changes only the protected package version; replay every shipped phase proof.
const RELEASE_VERSION_PR = {
  branch: 'release/v0.6.5.2',
  number: '308',
  files: {
    'package.json': {
      before: '38a5745eea941b31a47575e5308f0852f810916e186375c130975c2ecdc06047',
      after: '95195fb3316503fcce403b695e96070d4de399eecd7fc4d368d07d47329468db',
    },
  },
};
// Backlog PR #310: exact, approved feature batch. All cumulative phase evidence still runs.
const BACKLOG_ROUND_PR = {
  branch: 'backlog/round1-20261226',
  number: '310',
  files: {
    'src/App.tsx': {
      before: '9364bfdddb16884609cc15985bee4c2d029780276353da8a2476404c198b2710',
      after: '3bb7655183573ad66baadffa433a3b8359a94ecc58ecabfa1080cb26e9d933f2',
    },
    'src/game/careers/careerHistory.ts': {
      before: 'e4c14d1239be07bc16d4e8623e8c2a60213d1ffffa5f42f0f27dba8b2f1f8466',
      after: '4154a0d5a124a244e9216b3cb67e962c113bd5f8d7d91f254a68ec5205f99039',
    },
    'src/game/dailyBuildingEconomy.ts': {
      before: '1bb2cedd844c126651a9d7a464f1f45faf70ffa293bf9e3e11228d60444aafd2',
      after: '1e2b4eed12777345e6e99ac364a237987e3a9cfb5ef42a054a8dc567f533fbea',
    },
    'src/game/dailyWorkAttendance.ts': {
      before: '773b2be5eefa89ef89c1c90caebd83eb69c949fc3c8823cc81f11e5f024e2e63',
      after: 'b50f28be81c8f6bc69a215686ee1f2a3a787156da73427c19f256f852c17abdf',
    },
    'src/game/dashboardData.ts': {
      before: 'b99cb7290f04917bdc24ea50f26f5c039869b47d274d2a0749f1c343c63130ce',
      after: 'b5f3c2139f9428960aaab825b85362d51fb3ac7a67e397d2695b21757de438e7',
    },
    'src/game/dayCycle.ts': {
      before: 'f7c5f47f62fe2309985232fa81d99d1281e65036749ee50d3510c7cf3346769d',
      after: 'a3a0759bfbea6f11039c9b33fa2b135e15b1eb4cf8913a0a6f05d222bf150346',
    },
    'src/game/gameTypes.ts': {
      before: '47f58422c99893ad73828d8060868fdc4c49753ce3354430319c29315a7554cb',
      after: 'c9cddc58c5e0c22c3f073a692d8c217a3eaf73bd0ef5f880109246342708ea29',
    },
    'src/game/humanLeisureBehavior.ts': {
      before: '418203098a86d68c41c3efb6afb1319873d468da345ca1b09c728bd130b50c65',
      after: 'c46775149606e84d1fac5aab5bc8670cb369fd0994b862431e6d36be8829b706',
    },
    'src/game/humanSchedule.ts': {
      before: '8c45e3538dc3b624e44a269774449493487843a72d92d458e7dad5115cd0bc24',
      after: '86ea3b25a0779f0b7dddb9c6719b81d79ab461f07302da010f2bbf9865651f52',
    },
    'src/game/humanStatus.ts': {
      before: 'a4e710ec40fad7ccae8e6b79eba3f6df2439dabf2351f0be17735df517233589',
      after: 'f0c2631299384ff82c701c829a4f9aa719a3fca4e9c3ccbc8360b9f9eb2600a6',
    },
    'src/game/humanTick.ts': {
      before: 'aa1ec7d691058256096bcffee83100db289edaf0e2d8f6bc2afe9519d211ead7',
      after: '3f253850b5d396ad6d77fbf298af2562a04cebde98271a007d9fb295a7e84210',
    },
    'src/game/saveLoad.ts': {
      before: '4bbe31590bd7e39c61af5b7b596caddf05c19f9ce27848573ab62ba3ebef3769',
      after: 'bcc956a01dc2897326eabbace73a69345e2049b54b2a73a66f14f4a6531f2861',
    },
    'src/game/saveSchema.ts': {
      before: 'ca407010a428ee0d1d4bd0f9fc46f2ee3f0cf378f05b12fb0120f73207203ca5',
      after: '40160d6d0830aaab0f1eda9bdd22aa15df9c36384fe93a2d2c19cff1fbe25c13',
    },
    'src/game/simBuffers/simDelta.ts': {
      before: '4d0b0c2f29a45b7d0523cf2e2932c7d1114b55887769a7e969cf7e5579c5893d',
      after: 'c711f7af977445ddd8c34f71b08bd63588668dc4ad6181608c3c632246e21007',
    },
    'src/game/simulation/humanPhysiology.ts': {
      before: 'e9673c8ca73a5cec8cd6efe5cd1b272e3c722643a6344c25fd78b9cd24ffd50c',
      after: '23d5254e5061e8c365321ca35bbccbbeae298a38d1070b202b2cba6ad22cc130',
    },
    'src/game/skills.ts': {
      before: '2605259b976b697188809b36bb499b07d72a5ebefece24668a2f066317e84e9c',
      after: '4b74a9d171c68403fd8ef4901f4c012b8d63e69e20df82d9d553a9dd84aeb468',
    },
    'src/game/tickLayerDaily.ts': {
      before: '0b8a50e021ca650ede086ae7ca8318c32231fd1184e6cfb2d0b09c25428c8abb',
      after: 'ac717b240064c738464a9be8d76d985b2b8991ef52b6b48d0ea4d3a1e7986c72',
    },
    'src/game/townHall.ts': {
      before: '1ae89bb67848d5eea12642ca6e1f570db67d2f917599afb32d3ffc8e46e7460f',
      after: 'c0a553290fe3cad43c079e1aa5ddd7a4c82c9af64bfe1d23ded33d6360ebca0a',
    },
    'src/game/tradeCaravans.ts': {
      before: '7cd1070568e4dc47fc655d68ec97d2713178c8d611e17a8ad3629ab4804fb188',
      after: '4c92c7e44a2bb03dea2ad58e010c66f0c2c926a490e367098c33ac7d348e7055',
    },
    'src/game/workAbsence.ts': {
      before: 'e76a36c732a5dff1f1013218047bdbdfa89210dd550c8875eb7f65728fe6b0e6',
      after: '5dfe2a8b9bfd9d17f31ad516e0ea22c5ee03c3084e7b849dec2ca7f3d518eb71',
    },
    'src/game/workAttendance.ts': {
      before: 'f72e3bd75e6d5722b5dcb1a2ecb70c15c80b6eef41bf02b4903337a9b909aa82',
      after: '038c2e316dc2681ed7444472a2f2035457ea98e500f79b5be3d229f445c2c039',
    },
    'src/game/workforce.ts': {
      before: 'e2e6f0efb94d9474e967a94c4afd5dceb293facf4e8220d15416d2dbca5b0682',
      after: '9fab4fe09e03a6760d8abf72f3c3f8aec2e6cc4de1de81e12966db9b83a4d0af',
    },
    'tests/simulation.decisionRegistry.test.ts': {
      before: '65f38d4973ee146924ed22d780a64efec286e49d985199764df292bf7060ea34',
      after: 'df798e83529f154b2b626c8fffbd139eb78c91db37c6ff2364430c73ef746f6e',
    },
    'tests/tradeCaravan.carrierRetention.test.ts': {
      before: 'd3035bafe67747d1973f053ae14135516df7493763c1d4960635bbb7703d11d2',
      after: 'b8d5ab021a369ffb16259a91d011a3776b729a1e24337f677e42793a24600bba',
    },
  },
};
// PR #311: exact post-merge recruitment, placement, observation and child-follow repairs.
const RECRUIT_RECURRENCE_PR = {
  branch: 'fix/recruitment-after-310',
  number: '311',
  files: {
    'src/game/dashboardData.ts': {
      before: 'b5f3c2139f9428960aaab825b85362d51fb3ac7a67e397d2695b21757de438e7',
      after: 'e164d15f0fa9aa40405faf7b483c0ae2e3d0a5af68b423aef0cbf463606d8c21',
    },
    'src/game/gameTypes.ts': {
      before: 'c9cddc58c5e0c22c3f073a692d8c217a3eaf73bd0ef5f880109246342708ea29',
      after: '63472b3ef9e5fdbd31d260de593f36b132eabd77a94fff7f2974439156496f07',
    },
    'src/game/humanLeisureBehavior.ts': {
      before: 'c46775149606e84d1fac5aab5bc8670cb369fd0994b862431e6d36be8829b706',
      after: '8199f0584b6c80b3370dd12934f64eaa06dfddbef87f5c3ee51f26640e5f1bba',
    },
    'src/game/humanStatus.ts': {
      before: 'f0c2631299384ff82c701c829a4f9aa719a3fca4e9c3ccbc8360b9f9eb2600a6',
      after: '61d3911608536edc597c7ffc5917fbf8864627c04a63133f79471215d61d9356',
    },
    'src/game/humanTick.ts': {
      before: '3f253850b5d396ad6d77fbf298af2562a04cebde98271a007d9fb295a7e84210',
      after: 'd420a2af05a0f43a58400b708516f469ce87bb7c9de18108045cbf34774b08af',
    },
    'src/game/movementExplanation.ts': {
      before: '51bcef182e040154717e07f4b0429b214277f7a7b255b01004f1882adab21e77',
      after: '4151f09ce16709c5d9466d40bec4aaa8fc754deb67f5e0d0b701506a55e5a545',
    },
    'src/game/simBuffers/simDelta.ts': {
      before: 'c711f7af977445ddd8c34f71b08bd63588668dc4ad6181608c3c632246e21007',
      after: '438faaf57f83290c51016bfb1666bef52320e814fc12b0657a425e5420a3bc0e',
    },
    'src/game/simWorker/GameWorkerHost.ts': {
      before: 'fca6ca270bac876f0eb482018aefacf66f5b08b6aba0b45c662c342f415df8ff',
      after: '0c07b07af6bb1f930ce2f9693f738a4b50462fe8e251d43325d4ade0f2f60cff',
    },
    'src/game/simWorker/gameWorker.ts': {
      before: '25256c5df5cb164f40e118324254248c76f1d0e297e78e89ab22f65b814e55ba',
      after: 'fbcebfa7333fdb57785b305beee1559734a37a9eb4c854e8e8b5fc873c85d72f',
    },
    'src/game/workAbsence.ts': {
      before: '5dfe2a8b9bfd9d17f31ad516e0ea22c5ee03c3084e7b849dec2ca7f3d518eb71',
      after: '3d047a980ecf15996c56c5368f1f6e640c23a3c56eeb3499f72f0fa2bb098b87',
    },
    'src/game/workAttendance.ts': {
      before: '038c2e316dc2681ed7444472a2f2035457ea98e500f79b5be3d229f445c2c039',
      after: 'dac01a4d93444f546de04749e3eceaed45aafca6d2f44b5a444e16cd5ab6cadb',
    },
    'src/game/workforce.ts': {
      before: '9fab4fe09e03a6760d8abf72f3c3f8aec2e6cc4de1de81e12966db9b83a4d0af',
      after: '9b75227bf76038c456c8e55b2f734f71588f756bacb6baac572a14679361c97f',
    },
    'tests/gameWorker.seed.test.ts': {
      before: '9f2c46a6d7b0ba1335b67986b24b04183391b2d8ab5fc64db6e930e4652424c7',
      after: 'd35672a04172886ec27775c71fb202e392627c485be8165463ccdcd739c02b48',
    },
    'tests/humanStatus.projection.test.ts': {
      before: '6794a9db887b5d3b05fa8a15516a3d1285e85a2f5624d26c1fa12b480c6a630a',
      after: '50a2934a576603ad8770d90d708b25a5cdd81672775a51a1ba0b67a0d14bdebd',
    },
  },
};
// PR #312 retains the daily heating budget during routine repair; the shipped phase tests still run.
const ANNUAL_HEATING_RESERVE_PR = {
  branch: 'fix/annual-housing-material-recovery',
  number: '312',
  files: {
    'src/game/dailyBuildingEconomy.ts': {
      before: '1e2b4eed12777345e6e99ac364a237987e3a9cfb5ef42a054a8dc567f533fbea',
      after: '06895bdcf4085337fe39ae625bc916102873712e2c6d0ccd9b08c3bc655a582d',
    },
    'tests/dailyEconomy.ledgerEcology.test.ts': {
      before: '617b2041c6b58d4cc45e6cd8c9b767beea70e4112b0abc32ddee29c99cac6524',
      after: 'e6fcf4d6882d387a8b68de9971f558fe5d1d780660cf5a938bee72545469477d',
    },
  },
};
const EXACT_PATCH_PRS = [ANNUAL_HEATING_RESERVE_PR, RECRUIT_RECURRENCE_PR, BACKLOG_ROUND_PR, RELEASE_VERSION_PR, FISHING_SHORE_ACCESS_PR, ASSIGNMENT_SEARCH_PR, PRODUCER_PARITY_CI_PR, STAFFING_VACANCY_PR, STAFFING_ROUTE_ORDER_PR, HOTEL_SUPERVISION_PR];
// PR #297 changes only the housing sweep cache; the duty/attendance code must be byte-identical.
const HOUSING_PACKING_PR = {
  branch: 'fix/housing-size-packing-20261222',
  number: '297',
  file: 'src/game/tickLayerAssign.ts',
  edits: [
    ['const housingChangedThisDay = new WeakMap<WorldState, boolean>();',
      'const housingChangedThisDay = new WeakMap<WorldState, boolean>();\n/** A bounded size-packing pass that moved households earns another final sweep until stable. */\nconst housingPackingPending = new WeakMap<WorldState, boolean>();'],
    ['if (housingChanged || (finalDailySweep && housingChangedThisDay.get(world)) || safetyAudit) {',
      'if (housingChanged || (finalDailySweep && (housingChangedThisDay.get(world) || housingPackingPending.get(world))) || safetyAudit) {'],
    ['if (finalDailySweep) housingChangedThisDay.set(world, false);',
      "if (finalDailySweep) {\n      housingChangedThisDay.set(world, false);\n      housingPackingPending.set(world, report.relocations.some((move) => move.reason === 'home-size-exchange'));\n    }"],
  ],
};
const COMMIT_PATTERN = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i;
const REQUIRED_IDS = {
  A1: ['A1-duty-window', 'A1-duty-consumers', 'A1-duty-hotpath', 'ALL-guard-selftest'],
  A2: ['A2-roster-rotation', 'A2-roster-transitions', 'A2-roster-persistence', 'ALL-ownership'],
  B: ['B-market-bonus', 'B-shared-hub', 'B-civic-neutral', 'B-trade-lifecycle'],
  C: ['C-attendance-facts', 'C-day-close', 'C-career-credit', 'C-fatigue-retired', 'C-save-worker'],
};
const SOURCE_GUARD_ID = 'ALL-guard-selftest';

/** Exact repository-relative files: no globs, absolute locations or traversal. */
function isScopePath(file) {
  return typeof file === 'string' && /^[\w./-]+$/.test(file) &&
    file.split('/').every((part) => part && part !== '.' && part !== '..');
}

/** Every defect in the manifest, or an empty list. `fileExists` is injectable for the self-test. */
function validateManifest(manifest, fileExists = (file) => existsSync(path.join(ROOT, file))) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || manifest.version !== 3) {
    errors.push('manifest version must be 3');
  }
  const shared = manifest?.sharedScopeFiles;
  if (!Array.isArray(shared) || new Set(shared).size !== shared.length || shared.some((file) => !isScopePath(file)) ||
    !SCOPE_FILES_REQUIRED.every((file) => shared.includes(file))) {
    errors.push('manifest.sharedScopeFiles must contain unique repository-relative paths and include the gate');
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
  const combined = manifest.combined;
  if (Object.hasOwn(phases, 'C') || combined !== undefined) {
    if (!combined || !Number.isSafeInteger(combined.pullRequest) || combined.pullRequest <= 0 ||
      typeof combined.branch !== 'string' || resolvePhase(manifest, combined.branch) !== 'C') {
      errors.push('combined implementation must identify one registered C branch and its approved PR number');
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
    if (!COMMIT_PATTERN.test(entry.cutoverCommit ?? '')) {
      errors.push(`phase ${phase} needs an exact cutover commit for later dependency checks`);
    }
    const scope = entry.scopeFiles;
    if (!Array.isArray(scope) || new Set(scope).size !== scope.length ||
      scope.some((file) => !isScopePath(file) || (Array.isArray(shared) && shared.includes(file)))) {
      errors.push(`phase ${phase} needs unique repository-relative scope paths not listed in shared scope`);
    }
    if (entry.scopeRegions !== undefined) {
      const regions = entry.scopeRegions;
      if (!regions || typeof regions !== 'object' || Array.isArray(regions) ||
        Object.entries(regions).some(([file, spans]) => !Array.isArray(scope) || !scope.includes(file) ||
          !Array.isArray(spans) || spans.length === 0 || spans.some(span => !Array.isArray(span) || span.length !== 2 ||
            span[0] === span[1] || span.some(anchor => typeof anchor !== 'string' || !anchor.trim() || /[\r\n]/.test(anchor))))) {
        errors.push(`phase ${phase} has invalid restricted source regions`);
      }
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

/** Read a Git fact without a shell or mutable local ref assumptions. */
function gitOutput(args) {
  const result = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' });
  if (result.status !== 0) throw new Error(result.error?.message ?? (result.stderr.trim() || `git ${args[0]} failed`));
  return result.stdout;
}

/** PR changes since the real merge base, including both names of a moved file. */
function readPrDiff(base, head) {
  if (!COMMIT_PATTERN.test(base ?? '') || !COMMIT_PATTERN.test(head ?? '')) {
    throw new Error('verified scope requires full PHASE_BASE_SHA and PHASE_HEAD_SHA commit IDs');
  }
  const mergeBase = gitOutput(['merge-base', base, head]).trim();
  if (!COMMIT_PATTERN.test(mergeBase)) throw new Error('Git did not identify a usable merge base');
  const files = gitOutput(['diff', '--name-only', '--no-renames', '-z', mergeBase, head, '--']).split('\0').filter(Boolean);
  return { mergeBase, files };
}

/** A merged or stacked base must actually contain the recorded prerequisite. */
function hasCutoverCommit(cutover, candidate) {
  const result = spawnSync('git', ['merge-base', '--is-ancestor', cutover, candidate], { cwd: ROOT, encoding: 'utf8' });
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  throw new Error(`unverifiable prerequisite ${cutover.slice(0, 7)}: ${result.error?.message ?? result.stderr.trim()}`);
}

/** Bind the proof to the event's checkout and head, and allow only an ancestor event base. */
function verifyActionsMerge(runSha, eventBase, eventHead, checkout, hasCommit = hasCutoverCommit) {
  const [checkedOut, realBase, realHead, ...extra] = checkout.trim().split(/\s+/);
  if (![runSha, eventBase, eventHead, realBase].every(sha => COMMIT_PATTERN.test(sha ?? '')) ||
    checkedOut !== runSha || realHead !== eventHead || extra.length !== 0) {
    throw new Error('checkout does not match the advertised PR merge result');
  }
  if (realBase !== eventBase && !hasCommit(eventBase, realBase)) {
    throw new Error('PR merge base does not descend from the event base SHA');
  }
  return realBase;
}

/** File ownership is exact. Only bug reports use their existing dedicated documentation namespace. */
function phaseScopePaths(manifest, phases) {
  const scope = new Set(manifest.sharedScopeFiles);
  for (const phase of phases) {
    const entry = manifest.phases[phase];
    for (const file of entry.scopeFiles) scope.add(file);
    for (const evidence of Object.values(entry.ids)) {
      for (const file of evidence.files) scope.add(file);
    }
  }
  return scope;
}

/** Identify phase-specific changes in a PR on an unregistered branch. */
function changedPhasePaths(manifest, files) {
  const scope = phaseScopePaths(manifest, Object.keys(manifest.phases));
  return files.filter((file) => scope.has(file) && !BOOKKEEPING_FILES.has(file));
}

/** Detect byte-identical same-directory source renames outside all protected phase paths. */
function readUnprotectedModuleRenames(manifest, base, head) {
  const scope = phaseScopePaths(manifest, Object.keys(manifest.phases));
  const entries = gitOutput(['diff', '-z', '--name-status', '--find-renames=100%', '--diff-filter=R', base, head, '--']).split('\0');
  const renames = new Map();
  for (let i = 0; i + 2 < entries.length; i += 3) {
    const [status, from, to] = entries.slice(i, i + 3);
    if (status === 'R100' && [from, to].every(file => /^src\/[\w./-]+\.ts$/.test(file) && !scope.has(file)) &&
      path.posix.dirname(from) === path.posix.dirname(to)) {
      renames.set(from, to);
    }
  }
  return renames;
}

/** All bytes except single-line static import/export module specifiers must remain unchanged. */
function onlyRepointsModuleRenames(file, before, after, renames) {
  const fromDir = path.posix.dirname(file);
  const projected = before.replace(
    /^([ \t]*(?:import|export)[ \t]+(?:type[ \t]+)?(?:[\w$*, \t{}]+)[ \t]+from[ \t]+)(['"])(\.{1,2}\/[^'"\r\n]+)\2(?=[ \t]*;?[ \t]*(?:\/\/[^\r\n]*)?\r?$)/gm,
    (original, prefix, quote, specifier) => {
      const resolved = path.posix.join(fromDir, specifier + '.ts');
      const renamed = renames.get(resolved);
      if (!renamed) return original;
      const relative = path.posix.relative(fromDir, renamed.slice(0, -3));
      return prefix + quote + (relative.startsWith('../') ? relative : './' + relative) + quote;
    },
  );
  return projected !== before && projected === after;
}

/** Shared integration or a verified mechanical update replays the shipped proof. */
function unregisteredProofPhase(manifest, { branch, prNumber, baseRef, base, head, mergeBase, files },
  hasCommit = hasCutoverCommit, readRenames = readUnprotectedModuleRenames,
  readSource = (sha, file) => gitOutput(['show', `${sha}:${file}`])) {
  const scopedChanges = changedPhasePaths(manifest, files);
  if (scopedChanges.length === 0) return null;
  const approvedDutyFollowUp = branch === SHARED_DUTY_REST_PR.branch && prNumber === SHARED_DUTY_REST_PR.number;
  const protectedEdits = scopedChanges.filter(file =>
    !POST_CUTOVER_INTEGRATION.has(file) && !(approvedDutyFollowUp && SHARED_DUTY_REST_PR.files.has(file)));
  if (protectedEdits.length > 0) {
    const renames = readRenames(manifest, mergeBase, head);
    const permitted = protectedEdits.every(file => {
      const exactPatch = [CHILD_SLEEP_PR, ...EXACT_PATCH_PRS].find((pr) => branch === pr.branch && prNumber === pr.number);
      if (exactPatch && Object.hasOwn(exactPatch.files, file)) {
        const approved = exactPatch.files[file];
        return createHash('sha256').update(readSource(mergeBase, file)).digest('hex') === approved.before &&
          createHash('sha256').update(readSource(head, file)).digest('hex') === approved.after;
      }
      if (branch === HOUSING_PACKING_PR.branch && prNumber === HOUSING_PACKING_PR.number && file === HOUSING_PACKING_PR.file) {
        let expected = readSource(mergeBase, file);
        for (const [before, after] of HOUSING_PACKING_PR.edits) {
          if (expected.split(before).length !== 2) return false;
          expected = expected.replace(before, after);
        }
        return expected === readSource(head, file);
      }
      if (branch === 'fix/romantic-approach-continuity' && prNumber === '290') {
        if (file === 'src/game/humanTick.ts') {
          return outsideScopeRegions(readSource(mergeBase, file), APPROACH_SPANS) ===
            outsideScopeRegions(readSource(head, file), APPROACH_SPANS);
        }
        if (file === 'src/game/gameTypes.ts') {
          const field = '  /** Travel only. Revalidated each tick and never used as relationship evidence. */\n  romanticApproachId?: number;\n';
          const anchor = '  pastPartnerTicks?: Record<number, number>;\n';
          return readSource(mergeBase, file).replace(anchor, anchor + field) === readSource(head, file);
        }
      }
      if (file === EQUIPMENT_PANEL) {
        return outsideScopeRegions(readSource(mergeBase, file), EQUIPMENT_SPAN) ===
          outsideScopeRegions(readSource(head, file), EQUIPMENT_SPAN);
      }
      return renames.size > 0 && /^src\/[\w./-]+\.ts$/.test(file) &&
        onlyRepointsModuleRenames(file, readSource(mergeBase, file), readSource(head, file), renames);
    });
    if (!permitted) throw new Error(`unknown phase for in-scope branch "${branch}": ${scopedChanges.join(', ')}`);
  }
  if (baseRef !== 'main' || mergeBase !== base) {
    throw new Error('shared integration proof requires the PR head to contain its advertised main base');
  }
  for (const phase of KNOWN_PHASES) {
    const cutover = manifest.phases[phase]?.cutoverCommit;
    if (!cutover || !hasCommit(cutover, base)) {
      throw new Error(`shared integration base lacks implemented ${phase} cutover`);
    }
  }
  return 'C';
}

/** Remove only the interiors of uniquely anchored spans, keeping all other content exact. */
function outsideScopeRegions(source, spans) {
  const lines = source.split(/\r?\n/);
  const kept = [];
  let from = 0;
  for (const [start, end] of spans) {
    const startLine = lines.indexOf(start);
    const endLine = lines.indexOf(end);
    if (startLine < from || endLine <= startLine || lines.lastIndexOf(start) !== startLine || lines.lastIndexOf(end) !== endLine) {
      throw new Error('restricted source anchors are missing, ambiguous or out of order');
    }
    kept.push(...lines.slice(from, startLine + 1));
    from = endLine;
  }
  kept.push(...lines.slice(from));
  return kept.join('\n');
}

/** The combined PR is one explicit exception, not permission for any other mixed-phase diff. */
function validatePrScope(manifest, { branch, phase, prNumber, baseRef, base, head, mergeBase, files },
  hasCommit = hasCutoverCommit, readSource = (sha, file) => gitOutput(['show', `${sha}:${file}`])) {
  const combined = manifest.combined?.branch === branch;
  if (combined && String(manifest.combined.pullRequest) !== prNumber) {
    throw new Error(`combined branch is authorized only for PR #${manifest.combined.pullRequest}`);
  }
  const sequence = [...KNOWN_PHASES];
  const phaseIndex = sequence.indexOf(phase);
  const predecessor = sequence[phaseIndex - 1];
  if (baseRef !== 'main' && (combined || !predecessor || resolvePhase(manifest, baseRef) !== predecessor)) {
    throw new Error(`wrong PR base "${baseRef}" for ${combined ? 'the combined implementation' : phase}; rebase onto main or the immediately preceding phase as applicable`);
  }
  if (mergeBase !== base) throw new Error('PR head does not contain its advertised base; rebase before running phase acceptance');
  const phases = combined ? sequence : [phase];
  const scope = phaseScopePaths(manifest, phases);
  const escaped = files.filter((file) => !scope.has(file) && !/^docs\/bug_report\/[\w.-]+\.md$/.test(file));
  if (escaped.length > 0) throw new Error(`${phase} out-of-scope paths: ${escaped.join(', ')}`);
  if (!combined) {
    for (const [file, spans] of Object.entries(manifest.phases[phase].scopeRegions ?? {})) {
      if (!files.includes(file)) continue;
      const before = outsideScopeRegions(readSource(base, file), spans);
      const after = outsideScopeRegions(readSource(head, file), spans);
      if (before !== after) throw new Error(`${phase} changes outside its approved section of ${file}`);
    }
  }
  if (files.length === 0) throw new Error('registered phase has an empty PR diff');
  for (const required of combined ? sequence : sequence.slice(0, phaseIndex)) {
    const cutover = manifest.phases[required].cutoverCommit;
    const candidate = combined ? head : base;
    if (!hasCommit(cutover, candidate)) {
      throw new Error(`${combined ? 'combined PR head' : 'PR base'} lacks implemented ${required} cutover ${cutover.slice(0, 7)}; reconcile any squash/rebase explicitly`);
    }
  }
  return combined ? 'combined A1/A2/B/C' : phase;
}

function runSelfTest() {
  const file = 'tests/workDuty.window.test.ts';
  const name = 'suite exact case';
  const proof = { files: [file], cases: { [file]: [name] } };
  const manifest = {
    version: 3,
    sharedScopeFiles: [...SCOPE_FILES_REQUIRED, ...BOOKKEEPING_FILES],
    phases: {
      A1: {
        branches: ['impl/266-a1-duty'],
        cutoverCommit: 'a'.repeat(40),
        scopeFiles: ['src/game/workDuty.ts'],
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
        cutoverCommit: 'b'.repeat(40),
        scopeFiles: ['src/game/hospitalShifts.ts'],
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
  const head = 'f'.repeat(40);
  const base = 'a'.repeat(40);
  const scoped = {
    branch: 'impl/266-a2-hospital', phase: 'A2', prNumber: '1', base, head, mergeBase: base,
    baseRef: 'impl/266-a1-duty', files: ['src/game/hospitalShifts.ts'],
  };
  const full = {
    ...cumulative,
    combined: { branch: 'plan/scheduling-market-physiology', pullRequest: 266 },
    phases: {
      ...cumulative.phases,
      B: { branches: ['impl/266-b-market'], scopeFiles: ['src/game/tradeCaravans.ts'], cutoverCommit: 'c'.repeat(40), ids: {} },
      C: { branches: ['impl/266-c-physiology', 'plan/scheduling-market-physiology'],
        scopeFiles: ['src/game/workAttendance.ts'], cutoverCommit: 'd'.repeat(40), ids: {} },
    },
  };
  const combined = { ...scoped, branch: full.combined.branch, phase: 'C', prNumber: '266',
    baseRef: 'main', files: ['src/game/workDuty.ts', 'src/game/tradeCaravans.ts', 'src/game/workAttendance.ts'] };
  const scopedFile = 'src/game/workDuty.ts';
  const regionManifest = structuredClone(cumulative);
  regionManifest.phases.A2.scopeFiles.push(scopedFile);
  regionManifest.phases.A2.scopeRegions = { [scopedFile]: [['hospital start', 'prison start']] };
  const oldSource = 'ordinary\nhospital start\nold adapter\nprison start\nnight watch';
  const checkout = 'e'.repeat(40);
  const eventBase = '0'.repeat(40);
  const mergeCases = [
    ['Actions verifies a pinned merge checkout', checkout, base, head, `${checkout} ${base} ${head}`, true],
    ['Actions accepts an event base that advanced to the actual merge parent', checkout, eventBase, head, `${checkout} ${base} ${head}`, true],
    ['Actions rejects an unrelated event base', checkout, eventBase, head, `${checkout} ${base} ${head}`, false, /does not descend/],
    ['Actions rejects a checkout different from the run SHA', head, base, head, `${checkout} ${base} ${head}`, true, /does not match/],
    ['Actions rejects a different head parent', checkout, base, head, `${checkout} ${base} ${eventBase}`, true, /does not match/],
  ];
  const scopeCases = [
    ['A2 on verified A1 stack base passes', cumulative, scoped, true, 'A2'],
    ['A2 on main with verified A1 passes', cumulative, { ...scoped, baseRef: 'main' }, true, 'A2'],
    ['A2 can update only the hospital adapter in shared duty code', regionManifest, { ...scoped, files: [scopedFile] },
      true, 'A2', oldSource.replace('old adapter', 'new adapter')],
    ['A2 cannot change the prison caller beside its hospital adapter', regionManifest, { ...scoped, files: [scopedFile] },
      true, /outside its approved section/, oldSource.replace('night watch', 'other watch')],
    ['A2 requires uniquely identifiable source anchors', regionManifest, { ...scoped, files: [scopedFile] },
      true, /anchors/, oldSource.replace('prison start', 'unrecognized anchor')],
    ['rejects a repository base other than main or its preceding phase', cumulative, { ...scoped, baseRef: 'feature/other' }, true, /wrong PR base/],
    ['rejects main without the earlier implementation', cumulative, { ...scoped, baseRef: 'main' }, false, /lacks implemented A1/],
    ['rejects a named stack base without the earlier implementation', cumulative, scoped, false, /lacks implemented A1/],
    ['rejects an A2 change in an unrelated A1 duty caller', cumulative, { ...scoped, files: ['src/game/workDuty.ts'] }, true, /out-of-scope/],
    ['rejects a phase head behind its advertised base', cumulative, { ...scoped, mergeBase: '0'.repeat(40) }, true, /rebase/],
    ['the actual combined PR may touch all four scopes', full, combined, true, 'combined A1/A2/B/C'],
    ['a different PR cannot reuse the combined branch exception', full, { ...combined, prNumber: '267' }, true, /only for PR #266/],
    ['combined PR head missing an approved cutover fails', full, combined, false, /combined PR head lacks implemented/],
    ['standalone C cannot carry the whole combined diff', full, { ...combined, branch: 'impl/266-c-physiology' }, true, /out-of-scope/],
    ['combined scope still rejects unrelated code', full, { ...combined, files: ['src/game/unrelated.ts'] }, true, /out-of-scope/],
  ];
  const integrationManifest = structuredClone(full);
  const registry = 'src/game/simulation/decisionRegistry.ts';
  const tick = 'src/game/gameTick.ts';
  const prep = 'src/game/simWorker/simPrep.ts';
  integrationManifest.sharedScopeFiles.push(registry);
  integrationManifest.phases.C.scopeFiles.push(tick, prep);
  const integration = { ...combined, branch: 'feature/navigation', files: [tick, prep, registry, 'scripts/check-phase-compliance.mjs'] };
  const plainImport = "import type { Prey } from './huntingSpots';";
  const updatedImport = plainImport.replace('huntingSpots', 'huntingSpotPrey');
  const renamedImportSource = new Map([['src/game/huntingSpots.ts', 'src/game/huntingSpotPrey.ts']]);
  const protectedSource = 'src/game/workAttendance.ts';
  const integrationModuleMove = { ...integration, files: [protectedSource] };
  const repointCases = [
    ['exact static import repoint runs shipped phase proof', updatedImport, renamedImportSource, 'C'],
    ['import repoint without an exact rename fails', updatedImport, new Map(), /unknown phase/],
    ['import repoint with other source changes fails', updatedImport + '\nexport const extra = 1;', renamedImportSource, /unknown phase/],
    ['import repoint to another module fails', plainImport.replace('huntingSpots', 'otherPrey'), renamedImportSource, /unknown phase/],
  ];
  const integrationCases = [
    ['the approved follow-up replays shipped proofs', { ...integration, branch: SHARED_DUTY_REST_PR.branch,
      prNumber: SHARED_DUTY_REST_PR.number, files: ['src/game/hospitalShifts.ts'] }, '', 'C'],
    ['another PR cannot claim the approved follow-up', { ...integration, branch: SHARED_DUTY_REST_PR.branch,
      prNumber: '284', files: ['src/game/hospitalShifts.ts'] }, '', /unknown phase/],
    ['the approved follow-up cannot change attendance owners', { ...integration, branch: SHARED_DUTY_REST_PR.branch,
      prNumber: SHARED_DUTY_REST_PR.number, files: ['src/game/workAttendance.ts'] }, '', /unknown phase/],
    ['shared integration is covered by all shipped phase proofs', integration, '', 'C'],
    ['unrelated changes still do not run the phase proofs', { ...integration, files: ['src/game/navigation.ts'] }, '', null],
    ['shared integration cannot open a phase-owned module', { ...integration, files: [tick, 'src/game/workAttendance.ts'] }, '', /unknown phase/],
    ['shared integration cannot change the manifest', { ...integration, files: [tick, 'config/phase-compliance.json'] }, '', /unknown phase/],
    ['shared integration cannot change the workflow', { ...integration, files: [tick, SCOPE_FILES_REQUIRED[0]] }, '', /unknown phase/],
    ['shared integration cannot change a proof file', { ...integration, files: [tick, file] }, '', /unknown phase/],
    ['shared integration requires main', { ...integration, baseRef: 'feature/base' }, '', /advertised main base/],
    ['shared integration cannot use a stale merge base', { ...integration, mergeBase: eventBase }, '', /advertised main base/],
    ['shared integration fails if any phase cutover is absent', integration, 'b'.repeat(40), /lacks implemented A2/],
  ];
  integrationManifest.sharedScopeFiles.push(...Object.keys(PRODUCER_PARITY_CI_PR.files));
  const producerRepair = { ...integration, branch: PRODUCER_PARITY_CI_PR.branch,
    prNumber: PRODUCER_PARITY_CI_PR.number, files: ['.github/workflows/calendar-scheduler.yml'] };
  integrationManifest.sharedScopeFiles.push(...Object.keys(STAFFING_VACANCY_PR.files));
  integrationManifest.sharedScopeFiles.push(...Object.keys(CHILD_SLEEP_PR.files));
  integrationManifest.sharedScopeFiles.push(...Object.keys(HOTEL_SUPERVISION_PR.files));
  const staffScope = { ...integration, branch: STAFFING_VACANCY_PR.branch,
    prNumber: STAFFING_VACANCY_PR.number, files: ['src/game/workforce.ts'] };
  const routeScope = { ...integration, branch: STAFFING_ROUTE_ORDER_PR.branch,
    prNumber: STAFFING_ROUTE_ORDER_PR.number, files: ['src/game/workforce.ts'] };
  const hotelScope = { ...integration, branch: HOTEL_SUPERVISION_PR.branch,
    prNumber: HOTEL_SUPERVISION_PR.number, files: ['src/game/humanTick.ts'] };
  const assignmentSearchScope = { ...integration, branch: ASSIGNMENT_SEARCH_PR.branch,
    prNumber: ASSIGNMENT_SEARCH_PR.number, files: ['src/game/workforce.ts'] };
  const fishingScope = { ...integration, branch: FISHING_SHORE_ACCESS_PR.branch,
    prNumber: FISHING_SHORE_ACCESS_PR.number, files: ['src/game/workforce.ts'] };
  const releaseScope = { ...integration, branch: RELEASE_VERSION_PR.branch,
    prNumber: RELEASE_VERSION_PR.number, files: ['package.json'] };
  integrationManifest.sharedScopeFiles.push(...Object.keys(BACKLOG_ROUND_PR.files));
  const backlogScope = { ...integration, branch: BACKLOG_ROUND_PR.branch,
    prNumber: BACKLOG_ROUND_PR.number, files: ['src/game/humanLeisureBehavior.ts'] };
  integrationManifest.sharedScopeFiles.push(...Object.keys(RECRUIT_RECURRENCE_PR.files));
  const recruitRecurrenceScope = { ...integration, branch: RECRUIT_RECURRENCE_PR.branch,
    prNumber: RECRUIT_RECURRENCE_PR.number, files: ['src/game/humanTick.ts'] };
  integrationManifest.sharedScopeFiles.push(...Object.keys(ANNUAL_HEATING_RESERVE_PR.files));
  const annualHeatingScope = { ...integration, branch: ANNUAL_HEATING_RESERVE_PR.branch,
    prNumber: ANNUAL_HEATING_RESERVE_PR.number, files: ['src/game/dailyBuildingEconomy.ts'] };
  const exactPatchCases = [
    ['annual heating reserve cannot change arbitrary economy code', annualHeatingScope],
    ['annual heating reserve cannot edit an unrelated attendance owner', { ...annualHeatingScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim annual heating reserve scope', { ...annualHeatingScope, prNumber: '313' }],
    ['recruitment recurrence cannot approve arbitrary duty edits', recruitRecurrenceScope],
    ['another PR cannot claim recruitment recurrence scope', { ...recruitRecurrenceScope, prNumber: '312' }],
    ['backlog feature batch cannot change arbitrary leisure owner code', backlogScope],
    ['backlog feature batch cannot edit an attendance owner beyond the approved patch', { ...backlogScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim backlog feature scope', { ...backlogScope, prNumber: '311' }],
    ['release version bump cannot change arbitrary package content', releaseScope],
    ['release version bump cannot edit an unrelated attendance owner', { ...releaseScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim release version scope', { ...releaseScope, prNumber: '309' }],
    ['fishing shore access cannot change arbitrary workforce code', fishingScope],
    ['fishing shore access cannot edit an unrelated attendance owner', { ...fishingScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim fishing shore access scope', { ...fishingScope, prNumber: '308' }],    ['assignment search cannot change arbitrary workforce code', assignmentSearchScope],
    ['assignment search cannot edit an unrelated attendance owner', { ...assignmentSearchScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim assignment search scope', { ...assignmentSearchScope, prNumber: '305' }],
    ['hotel supervision cannot change arbitrary realtime code', hotelScope],
    ['hotel supervision cannot edit an unrelated attendance owner', { ...hotelScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim hotel supervision scope', { ...hotelScope, prNumber: '302' }],
    ['staff route ordering cannot change arbitrary workforce code', routeScope],
    ['staff route ordering cannot edit another protected owner', { ...routeScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim staff route scope', { ...routeScope, prNumber: '300' }],
    ['staff vacancy scope cannot change arbitrary workforce code', staffScope],
    ['staff vacancy scope cannot edit an unrelated attendance owner', { ...staffScope, files: ['src/game/workAttendance.ts'] }],
    ['another PR cannot claim staff vacancy scope', { ...staffScope, prNumber: '299' }],
    ['approved producer repair cannot change arbitrary workflow content', producerRepair],
    ['approved producer repair cannot change arbitrary package content', { ...producerRepair, files: ['package.json'] }],
    ['another PR cannot claim producer repair scope', { ...producerRepair, prNumber: '295' }],
    ['producer repair cannot edit a protected owner', { ...producerRepair, files: ['src/game/workAttendance.ts'] }],
    ['preschool sleep cannot change arbitrary realtime code', { ...integration, branch: CHILD_SLEEP_PR.branch,
      prNumber: CHILD_SLEEP_PR.number, files: ['src/game/humanTick.ts'] }],
    ['another PR cannot claim preschool sleep scope', { ...integration, branch: CHILD_SLEEP_PR.branch,
      prNumber: '301', files: ['src/game/humanTick.ts'] }],
    ['preschool sleep cannot edit an unrelated attendance owner', { ...integration, branch: CHILD_SLEEP_PR.branch,
      prNumber: CHILD_SLEEP_PR.number, files: ['src/game/workAttendance.ts'] }],
  ];
  integrationManifest.phases.A2.scopeFiles.push(HOUSING_PACKING_PR.file);
  const housingPackingInfo = { ...integration, branch: HOUSING_PACKING_PR.branch,
    prNumber: HOUSING_PACKING_PR.number, files: [HOUSING_PACKING_PR.file] };
  const housingBefore = [...HOUSING_PACKING_PR.edits.map(([before]) => before), 'untouched duty'].join('\n');
  const housingAfter = [...HOUSING_PACKING_PR.edits.map(([, after]) => after), 'untouched duty'].join('\n');
  const housingPackingCases = [
    ['exact housing packing replays all shipped proofs', housingPackingInfo, housingAfter, 'C'],
    ['housing packing cannot also edit duty', housingPackingInfo, housingAfter.replace('untouched duty', 'changed duty'), /unknown phase/],
    ['another PR cannot claim housing packing scope', { ...housingPackingInfo, prNumber: '298' }, housingAfter, /unknown phase/],
  ];
  const displayManifest = structuredClone(integrationManifest);
  displayManifest.phases.A1.scopeFiles.push(EQUIPMENT_PANEL);
  const displayInfo = { ...integration, files: [EQUIPMENT_PANEL] };
  const [[displayStart, displayEnd]] = EQUIPMENT_SPAN;
  const oldDisplay = ['before', displayStart, 'old gear', displayEnd, 'other duty'].join('\n');
  const displayCases = [
    ['non-duty gear display still runs shipped proof', oldDisplay.replace('old gear', 'new gear'), 'C'],
    ['non-duty display cannot also edit duty text', oldDisplay.replace('other duty', 'changed duty'), /unknown phase/],
  ];
  const approachInfo = { ...integration, branch: 'fix/romantic-approach-continuity', prNumber: '290', files: ['src/game/humanTick.ts'] };
  integrationManifest.phases.C.scopeFiles.push(...approachInfo.files);
  const original = [...APPROACH_SPANS.flat(), 'duty'].join('\n');
  const moved = original.replace(APPROACH_SPANS[0][0], '$&\n  isCourtshipCandidate,');
  const cases = [
    ...[
      ['approach movement replays all proofs', approachInfo, moved, 'C'],
      ['approach cannot change duty', approachInfo, moved + ' changed', /unknown phase/],
      ['other PR cannot claim approach scope', { ...approachInfo, prNumber: '291' }, moved, /unknown phase/],
    ].map(([label, info, after, expected]) => {
      try {
        const actual = unregisteredProofPhase(integrationManifest, info, () => true,
          () => new Map(), sha => sha === base ? original : after);
        return [label, expected === actual];
      } catch (error) {
        return [label, expected instanceof RegExp && expected.test(error.message)];
      }
    }),
    ...mergeCases.map(([label, run, event, prHead, parents, ancestor, expected]) => {
      try {
        const actual = verifyActionsMerge(run, event, prHead, parents, () => ancestor);
        return [label, expected === undefined && actual === base];
      } catch (error) {
        return [label, expected instanceof RegExp && expected.test(error.message)];
      }
    }),
    ...scopeCases.map(([label, sample, info, ancestor, expected, updatedSource]) => {
      try {
        return [label, validatePrScope(sample, info, () => ancestor, (sha) => sha === base ? oldSource : updatedSource) === expected];
      } catch (error) {
        return [label, expected instanceof RegExp && expected.test(error.message)];
      }
    }),
    ...housingPackingCases.map(([label, info, after, expected]) => {
      try {
        const actual = unregisteredProofPhase(integrationManifest, info, () => true,
          () => new Map(), sha => sha === base ? housingBefore : after);
        return [label, expected === actual];
      } catch (error) {
        return [label, expected instanceof RegExp && expected.test(error.message)];
      }
    }),
    ...exactPatchCases.map(([label, info]) => {
      try {
        unregisteredProofPhase(integrationManifest, info, () => true, () => new Map(),
          sha => sha === base ? 'original workflow' : 'arbitrary workflow');
        return [label, false];
      } catch (error) {
        return [label, /unknown phase/.test(error.message)];
      }
    }),
    ...integrationCases.map(([label, info, missing, expected]) => {
      try {
        const actual = unregisteredProofPhase(integrationManifest, info, cutover => cutover !== missing, () => new Map());
        return [label, expected === actual];
      } catch (error) {
        return [label, expected instanceof RegExp && expected.test(error.message)];
      }
    }),
    ...repointCases.map(([label, after, renames, expected]) => {
      try {
        const actual = unregisteredProofPhase(integrationManifest, integrationModuleMove, () => true,
          () => renames, sha => sha === base ? plainImport : after);
        return [label, expected === actual];
      } catch (error) {
        return [label, expected instanceof RegExp && expected.test(error.message)];
      }
    }),
    ...displayCases.map(([label, after, expected]) => {
      try {
        const actual = unregisteredProofPhase(displayManifest, displayInfo, () => true,
          () => new Map(), sha => sha === base ? oldDisplay : after);
        return [label, expected === actual];
      } catch (error) {
        return [label, expected instanceof RegExp && expected.test(error.message)];
      }
    }),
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
      changedPhasePaths(manifest, ['docs/unrelated.md', 'src/game/unrelated.ts', ...BOOKKEEPING_FILES]).length === 0 &&
      changedPhasePaths(manifest, ['src/game/workDuty.ts', file, SCOPE_FILES_REQUIRED[0]]).length === 3],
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
let proofPhase = phase;
const eventBase = process.env.PHASE_BASE_SHA;
const head = process.env.PHASE_HEAD_SHA;
const baseRef = process.env.PHASE_BASE_REF;
const prNumber = process.env.PHASE_PR_NUMBER;
const inActions = process.env.GITHUB_ACTIONS === 'true';
if (inActions || !phase || [eventBase, head, baseRef, prNumber].some(value => value !== undefined)) {
  try {
    if (!baseRef || !/^[1-9]\d*$/.test(prNumber ?? '')) throw new Error('verified scope requires the PR base ref and number');
    const base = inActions
      ? verifyActionsMerge(process.env.GITHUB_SHA, eventBase, head, gitOutput(['rev-list', '--parents', '-1', 'HEAD']))
      : eventBase;
    if (base !== eventBase) console.log(`phase-compliance: event base advanced from ${eventBase} to merge parent ${base}`);
    const { mergeBase, files } = readPrDiff(base, head);
    const info = { branch, phase, prNumber, baseRef, base, head, mergeBase, files };
    if (phase) {
      const identity = validatePrScope(manifest, info);
      console.log(`phase-compliance: scope PASS — ${identity}, PR #${prNumber}, base ${baseRef}@${base}, head ${head}`);
    } else {
      proofPhase = unregisteredProofPhase(manifest, info);
      if (!proofPhase) {
        console.log(`phase-compliance: NOT_APPLICABLE — verified PR diff for "${branch}" has no phase-scope changes`);
        process.exit(0);
      }
      console.log(`phase-compliance: post-cutover integration proof on PR #${prNumber} — replay all shipped phase proofs`);
    }
  } catch (error) {
    console.error(`phase-compliance: unable to verify PR scope: ${error.message}`);
    process.exit(1);
  }
} else {
  console.log('phase-compliance: LOCAL PROOF ONLY — PR ancestry and change scope not verified');
}

const criteria = proofForPhase(manifest, proofPhase);
const files = proofFilesForPhase(manifest, proofPhase);
console.log(`phase-compliance: ${phase ?? 'A1/A2/B/C regression proof'} on ${branch} (${head ?? 'local checkout'}) — ${files.length} proof file(s)`);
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
