import { describe, expect, it } from 'vitest';
import { BuildingType } from '../src/game/gameTypes';
import { TICKS_PER_DAY } from '../src/game/dayCycleClock';
import {
  AUTO_JOB_TRANSFER_COOLDOWN_TICKS,
  canAutoChangeWorkplace,
  buildWorkforceAssignmentIndex,
  rankOverstaffedDonorBuildings,
  pickWorkerToTransfer,
  transferWorkerBetweenBuildings,
  assignMissingWorkers,
  rebalanceJobWorkers,
} from '../src/game/workforce';
import { building, human } from '../src/test/factories';

describe('automatic job stability without blocking new colonies', () => {
  it('tries a larger donor when a smaller crew cannot spare a worker above the recipient baseline', () => {
    const recipient = building(10, BuildingType.Market, { occupants: [1] });
    const small = building(11, BuildingType.Market, { occupants: [2, 3] });
    const large = building(12, BuildingType.Market, { occupants: [4, 5, 6] });
    const workers = [human(1, { workerBuildingId: recipient.id }),
      ...[2, 3].map((id) => human(id, { workerBuildingId: small.id })),
      ...[4, 5, 6].map((id) => human(id, { workerBuildingId: large.id }))];
    rebalanceJobWorkers(workers, [recipient, small, large], undefined, 100);
    expect(recipient.occupants).toHaveLength(2);
    expect(small.occupants).toHaveLength(2);
    expect(large.occupants).toHaveLength(2);
  });

  it('never counts bonded apprentices as movable, including emergency food transfers', () => {
    const quarry = building(10, BuildingType.Quarry, { occupants: [1, 2] });
    const farm = building(11, BuildingType.Farm);
    const workers = [1, 2].map((id) => human(id, {
      workerBuildingId: quarry.id, apprenticeOfId: 99,
    }));
    expect(canAutoChangeWorkplace(workers[0], 100, true)).toBe(false);
    expect(rankOverstaffedDonorBuildings([quarry, farm], buildWorkforceAssignmentIndex(workers, 100, true), farm, true)).toEqual([]);
    expect(pickWorkerToTransfer(workers, quarry, farm, 100, [quarry, farm], undefined, true)).toBeUndefined();
  });

  it('does not drain the critical food crew while staffing a guard post', () => {
    const farm = building(10, BuildingType.Farm, { occupants: [1, 2, 3] });
    const barracks = building(11, BuildingType.Barracks, { occupants: [] });
    const workers = [1, 2, 3].map((id) => human(id, { workerBuildingId: 10 }));
    rebalanceJobWorkers(workers, [farm, barracks], undefined, 100);
    expect(farm.occupants).toHaveLength(2);
    expect(barracks.occupants).toHaveLength(1);
    expect(workers.filter((worker) => worker.workerBuildingId === 11)).toHaveLength(1);
    expect(workers.filter((worker) => worker.lastAutoJobTransferTick === 100)).toHaveLength(1);
    // A Farm has two staffed posts, both protected; guards cannot drain them further.
    rebalanceJobWorkers(workers, [farm, barracks], undefined, 101);
    expect(farm.occupants).toHaveLength(2);
    expect(barracks.occupants).toHaveLength(1);
    rebalanceJobWorkers(workers, [farm, barracks], undefined, 102);
    expect(farm.occupants).toHaveLength(2);
    expect(barracks.occupants).toHaveLength(1);

    // Once the donor reaches its two-post capacity, later passes remain stable.
    const assignments = workers.map((worker) => worker.workerBuildingId);
    for (const tick of [103, 104, 100 + AUTO_JOB_TRANSFER_COOLDOWN_TICKS]) {
      rebalanceJobWorkers(workers, [farm, barracks], undefined, tick);
      expect(workers.map((worker) => worker.workerBuildingId)).toEqual(assignments);
    }
  });

  it('tops up a staffed workplace from a surplus without spending protected coverage', () => {
    const farm = building(10, BuildingType.Farm, { occupants: [1, 2, 3] });
    const market = building(11, BuildingType.Market, { occupants: [4] });
    const workers = [1, 2, 3].map((id) => human(id, { workerBuildingId: 10 }));
    workers.push(human(4, { workerBuildingId: 11 }));

    rebalanceJobWorkers(workers, [farm, market], undefined, 100);
    expect(farm.occupants).toHaveLength(2);
    expect(market.occupants).toHaveLength(2);

    // The surplus is spent: later pulses leave both rosters alone.
    const settled = workers.map((worker) => worker.workerBuildingId);
    for (const tick of [101, 100 + AUTO_JOB_TRANSFER_COOLDOWN_TICKS]) {
      rebalanceJobWorkers(workers, [farm, market], undefined, tick);
      expect(workers.map((worker) => worker.workerBuildingId)).toEqual(settled);
    }
  });

  it('borrows from ordinary Quarry surplus before draining protected Farm coverage', () => {
    const quarry = building(10, BuildingType.Quarry, { occupants: [1, 2, 3] });
    const barracks = building(11, BuildingType.Barracks, { occupants: [4] });
    const farm = building(12, BuildingType.Farm, { occupants: [5, 6] });
    const workers = [
      ...[1, 2, 3].map((id) => human(id, { workerBuildingId: 10 })),
      human(4, { workerBuildingId: 11 }),
      ...[5, 6].map((id) => human(id, { workerBuildingId: 12 })),
    ];

    rebalanceJobWorkers(workers, [quarry, barracks, farm], undefined, 100);
    // The entire reachable minimum-coverage transfer completes before the
    // cached workforce fingerprint can suppress later pulses.
    expect(quarry.occupants).toHaveLength(1);
    expect(barracks.occupants).toHaveLength(3);
    expect(farm.occupants).toHaveLength(2);
    const newWorker = workers.find((worker) => worker.workerBuildingId === 11 && worker.id !== 4);
    expect(newWorker?.lastAutoJobTransferTick).toBe(100);
    rebalanceJobWorkers(workers, [quarry, barracks, farm], undefined, 101);
    expect(quarry.occupants).toHaveLength(1);
    expect(barracks.occupants).toHaveLength(3);
    expect(farm.occupants).toHaveLength(2);
    const assignments = workers.map((worker) => worker.workerBuildingId);
    rebalanceJobWorkers(workers, [quarry, barracks, farm], undefined, 102);
    expect(workers.map((worker) => worker.workerBuildingId)).toEqual(assignments);
  });

  it('staffs an uncrewed Farm from Quarry surplus and keeps one stone worker', () => {
    const quarry = building(10, BuildingType.Quarry, { occupants: [1, 2, 3] });
    const farm = building(11, BuildingType.Farm);
    const workers = [1, 2, 3].map((id) => human(id, { workerBuildingId: quarry.id }));
    expect(rankOverstaffedDonorBuildings([quarry, farm], buildWorkforceAssignmentIndex(workers, 100), farm, true)[0]?.id).toBe(quarry.id);
    rebalanceJobWorkers(workers, [quarry, farm], undefined, 100);
    expect(quarry.occupants).toHaveLength(1);
    expect(farm.occupants).toHaveLength(2);
    rebalanceJobWorkers(workers, [quarry, farm], undefined, 101);
    expect(quarry.occupants).toHaveLength(1);
    expect(farm.occupants).toHaveLength(2);
    const assignments = workers.map((worker) => worker.workerBuildingId);
    rebalanceJobWorkers(workers, [quarry, farm], undefined, 102);
    expect(workers.map((worker) => worker.workerBuildingId)).toEqual(assignments);
  });

  it('tries another donor when the smallest crew cannot commute to a vacant Farm', () => {
    const distantLumber = building(20, BuildingType.LumberMill, {
      x: 100_000, y: 100_000, occupants: [1, 2],
    });
    const nearbyQuarry = building(21, BuildingType.Quarry, {
      x: 0, y: 0, occupants: [3, 4, 5],
    });
    const farm = building(22, BuildingType.Farm, { x: 0, y: 0 });
    const workers = [
      human(1, { x: 100_000, y: 100_000, workerBuildingId: 20 }),
      human(2, { x: 100_000, y: 100_000, workerBuildingId: 20 }),
      human(3, { x: 0, y: 0, workerBuildingId: 21 }),
      human(4, { x: 0, y: 0, workerBuildingId: 21 }),
      human(5, { x: 0, y: 0, workerBuildingId: 21 }),
    ];
    rebalanceJobWorkers(workers, [distantLumber, nearbyQuarry, farm], undefined, 100);
    expect(distantLumber.occupants).toEqual([1, 2]);
    expect(nearbyQuarry.occupants).toHaveLength(1);
    expect(farm.occupants).toHaveLength(2);
    expect(workers.filter((worker) => worker.workerBuildingId === 22)).toHaveLength(2);
    // No further reshuffle once all safe donors are down to their minimum.
    rebalanceJobWorkers(workers, [distantLumber, nearbyQuarry, farm], undefined, 101);
    expect(farm.occupants).toHaveLength(2);
  });

  it('tries many rejected donor rosters without repeatedly scanning unrelated settlers', () => {
    const distant = Array.from({ length: 60 }, (_, i) => building(100 + i, BuildingType.LumberMill, {
      x: 100_000, y: 100_000, occupants: [1000 + i * 2, 1001 + i * 2],
    }));
    const nearby = building(200, BuildingType.Quarry, { x: 0, y: 0, occupants: [1, 2, 3] });
    const recipient = building(201, BuildingType.Farm, { x: 0, y: 0 });
    const unrelated = building(202, BuildingType.Farm, { x: 100_000, y: 100_000, occupants: [4, 5] });
    const probe = human(4, { x: 100_000, y: 100_000, workerBuildingId: unrelated.id });
    let reads = 0;
    let assignment = probe.workerBuildingId;
    Object.defineProperty(probe, 'workerBuildingId', {
      get: () => { reads++; return assignment; },
      set: (value: typeof assignment) => { assignment = value; },
      configurable: true,
    });
    const workers = [
      ...distant.flatMap((site) => site.occupants.map((id) =>
        human(id, { x: site.x, y: site.y, workerBuildingId: site.id }))),
      ...[1, 2, 3].map((id) => human(id, { x: 0, y: 0, workerBuildingId: nearby.id })),
      probe, human(5, { x: 100_000, y: 100_000, workerBuildingId: unrelated.id }),
    ];
    rebalanceJobWorkers(workers, [...distant, nearby, recipient, unrelated], undefined, 100);
    expect(recipient.occupants).toHaveLength(2);
    expect(nearby.occupants).toHaveLength(1);
    expect(distant.every((site) => site.occupants.length === 2)).toBe(true);
    // No wall-clock assertion: the unrelated worker must not be inspected once per donor.
    expect(reads).toBeLessThan(30);
  });

  it('lets a full two-post food building seed another food site without emptying itself', () => {
    const farm = building(10, BuildingType.Farm, { occupants: [1, 2] });
    const empty = building(11, BuildingType.Greenhouse);
    const workers = [1, 2].map((id) => human(id, { workerBuildingId: farm.id }));
    // Manual staffing may request an eligible worker; auto-staff can share a full food crew across
    // food sites, because two half-crewed sites out-produce one full site and an idle one.
    expect(rankOverstaffedDonorBuildings([farm, empty], buildWorkforceAssignmentIndex(workers, 100), empty)[0]?.id).toBe(farm.id);
    expect(rankOverstaffedDonorBuildings([farm, empty], buildWorkforceAssignmentIndex(workers, 100), empty, true)[0]?.id).toBe(farm.id);
    rebalanceJobWorkers(workers, [farm, empty], undefined, 100);
    expect(farm.occupants).toHaveLength(1);
    expect(empty.occupants).toHaveLength(1);

    // The donor keeps its single hand: no later pulse can drain it.
    const settled = workers.map((worker) => worker.workerBuildingId);
    rebalanceJobWorkers(workers, [farm, empty], undefined, 101);
    expect(workers.map((worker) => worker.workerBuildingId)).toEqual(settled);
  });

  it('does not move recently assigned workers, but allows transfers again after three days', () => {
    const farm = building(10, BuildingType.Farm, { occupants: [1, 2] });
    const quarry = building(11, BuildingType.Quarry, { occupants: [] });
    const workers = [
      human(1, { workerBuildingId: 10, lastAutoJobTransferTick: 100 }),
      human(2, { workerBuildingId: 10, lastAutoJobTransferTick: 100 }),
    ];
    const jobs = [farm, quarry];

    expect(AUTO_JOB_TRANSFER_COOLDOWN_TICKS).toBe(3 * TICKS_PER_DAY);
    expect(canAutoChangeWorkplace(workers[0], 100 + AUTO_JOB_TRANSFER_COOLDOWN_TICKS - 1)).toBe(false);
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers, 101), jobs.find((site) => site.id === 11))).toEqual([]);
    expect(pickWorkerToTransfer(workers, farm, quarry, 101)).toBeUndefined();

    const eligibleTick = 100 + AUTO_JOB_TRANSFER_COOLDOWN_TICKS;
    expect(canAutoChangeWorkplace(workers[0], eligibleTick)).toBe(true);
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers, eligibleTick), jobs.find((site) => site.id === 11))[0]?.id).toBe(10);
    const eligible = pickWorkerToTransfer(workers, farm, quarry, eligibleTick);
    expect(eligible).toBeDefined();
    transferWorkerBetweenBuildings(eligible!, farm, quarry, eligibleTick);
    expect(eligible?.workerBuildingId).toBe(11);
    expect(eligible?.lastAutoJobTransferTick).toBe(eligibleTick);
    expect(pickWorkerToTransfer(workers, quarry, farm, eligibleTick + 1)).toBeUndefined();
  });

  it('balances an existing Quarry 3 / Mine 1 roster without an idle settler or a manual button', () => {
    const quarry = building(4, BuildingType.Quarry, { occupants: [1, 2, 3] });
    const mine = building(5, BuildingType.Mine, { occupants: [4] });
    const workers = [1, 2, 3].map((id) => human(id, { workerBuildingId: 4 }));
    workers.push(human(4, { workerBuildingId: 5 }));

    rebalanceJobWorkers(workers, [quarry, mine], undefined, 24 * TICKS_PER_DAY);
    expect(quarry.occupants).toHaveLength(2);
    expect(mine.occupants).toHaveLength(2);
    expect(workers.filter((worker) => worker.workerBuildingId === 5)).toHaveLength(2);
  });

  it('chooses the smallest eligible donor, preserving source order for ties', () => {
    const jobs = [
      building(10, BuildingType.Farm, { occupants: [1, 2, 3] }),
      building(11, BuildingType.Quarry, { occupants: [4, 5] }),
      building(12, BuildingType.Mine, { occupants: [6, 7] }),
      building(13, BuildingType.Hotel, { staffingMode: 'manual', occupants: [8, 9] }),
    ];
    const workers = [
      ...[1, 2, 3].map((id) => human(id, { workerBuildingId: 10 })),
      ...[4, 5].map((id) => human(id, { workerBuildingId: 11 })),
      ...[6, 7].map((id) => human(id, { workerBuildingId: 12 })),
      ...[8, 9].map((id) => human(id, { workerBuildingId: 13 })),
    ];
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers), undefined)[0]?.id).toBe(11);
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers), jobs.find((site) => site.id === 11))[0]?.id).toBe(12);
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers), jobs.find((site) => site.id === 12))[0]?.id).toBe(11);
    // Recipient-specific filtering must retain ranking and respect the rejected-donor set.
    const index = buildWorkforceAssignmentIndex(workers);
    expect(rankOverstaffedDonorBuildings(jobs, index, jobs[0], false, undefined,
      (site) => site.id !== 11)[0]?.id).toBe(12);
    expect(rankOverstaffedDonorBuildings(jobs, index, jobs[0], false, new Set([12]),
      (site) => site.id !== 11)[0]?.id).toBe(13);
    // An eligible worker at a donor is necessary, not merely two assigned employees.
    workers[3].lastAutoJobTransferTick = 99;
    workers[4].lastAutoJobTransferTick = 99;
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers, 100), undefined)[0]?.id).toBe(12);
  });

  it('handles thousands of settlers without one population scan per donor building', () => {
    const jobs = Array.from({ length: 200 }, (_, i) =>
      building(1000 + i, BuildingType.Farm),
    );
    const workers = Array.from({ length: 8000 }, (_, i) =>
      human(10000 + i, { workerBuildingId: 1000 + Math.floor(i / 40) }),
    );
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers), undefined)[0]?.id).toBe(1000);
    expect(rankOverstaffedDonorBuildings(jobs, buildWorkforceAssignmentIndex(workers), jobs[0])[0]?.id).toBe(1001);
  });

  it('allows older saves without timestamps and never blocks a first job', () => {
    const fresh = human(4);
    expect(canAutoChangeWorkplace(fresh, 2000)).toBe(true);

    const house = building(2, BuildingType.House, { occupants: [4] });
    const farm = building(3, BuildingType.Farm, { occupants: [] });
    const adults = [human(4, { residenceBuildingId: 2 })];
    assignMissingWorkers(adults, [house, farm], {
      tick: 2000,
      tavernSchedule: undefined,
      hotelSchedule: undefined,
      workforcePolicy: undefined,
    });
    expect(adults[0].workerBuildingId).toBe(3);
    expect(adults[0].lastAutoJobTransferTick).toBeUndefined();
  });
});

describe('a prisoner keeps the reserved post', () => {
  it('transfers active surplus but never the jailed holder', () => {
    const lumber = building(10, BuildingType.LumberMill, { occupants: [1, 2, 3] });
    const quarry = building(11, BuildingType.Quarry, { occupants: [] });
    const free = human(1, { workerBuildingId: 10 });
    const jailed = human(2, { workerBuildingId: 10, prisonBuildingId: 90, prisonerUntilTick: 10_000 });
    const remaining = human(3, { workerBuildingId: 10 });
    const workers = [free, jailed, remaining];
    const tick = 100 + AUTO_JOB_TRANSFER_COOLDOWN_TICKS * 2;

    expect(canAutoChangeWorkplace(jailed, tick)).toBe(false);
    // Two active workers make a donor; the jailed assignment supplies no coverage or movable worker.
    expect(rankOverstaffedDonorBuildings([lumber, quarry], buildWorkforceAssignmentIndex(workers, tick), quarry)[0]?.id).toBe(10);
    expect(pickWorkerToTransfer(workers, lumber, quarry, tick)).toBe(free);

    rebalanceJobWorkers(workers, [lumber, quarry], undefined, tick);
    expect(quarry.occupants).toEqual([1]);
    expect(jailed.workerBuildingId).toBe(10);
    expect(remaining.workerBuildingId).toBe(10);
  });

  it('does not donate the only active worker behind a jailed assignment', () => {
    const lumber = building(10, BuildingType.LumberMill, { occupants: [1, 2] });
    const quarry = building(11, BuildingType.Quarry, { occupants: [] });
    const free = human(1, { workerBuildingId: 10 });
    const jailed = human(2, { workerBuildingId: 10, prisonBuildingId: 90, prisonerUntilTick: 10_000 });
    const workers = [free, jailed];
    const tick = 100 + AUTO_JOB_TRANSFER_COOLDOWN_TICKS * 2;

    expect(rankOverstaffedDonorBuildings([lumber, quarry], buildWorkforceAssignmentIndex(workers, tick), quarry)).toEqual([]);
    rebalanceJobWorkers(workers, [lumber, quarry], undefined, tick);
    expect(quarry.occupants).toEqual([]);
    expect(free.workerBuildingId).toBe(10);
    expect(jailed.workerBuildingId).toBe(10);
  });

  it('leaves a crew of prisoners with no one to donate', () => {
    const farm = building(10, BuildingType.Farm, { occupants: [1, 2] });
    const quarry = building(11, BuildingType.Quarry, { occupants: [] });
    const prisoners = [1, 2].map((id) =>
      human(id, { workerBuildingId: 10, prisonBuildingId: 90, prisonerUntilTick: 10_000 }),
    );

    expect(rankOverstaffedDonorBuildings([farm, quarry], buildWorkforceAssignmentIndex(prisoners, 100), quarry)).toEqual([]);
    rebalanceJobWorkers(prisoners, [farm, quarry], undefined, 100);
    expect(quarry.occupants).toEqual([]);
  });
});
