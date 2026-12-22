/**
 * Rendered behaviour for the two workforce rules the building inspector must not restate: which
 * workplaces staff by hand, and how many guard posts a Prison offers beside its cells.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import SelectedBuildingPanel from '../src/components/SelectedBuildingPanel';
import { BuildingType, JobType } from '../src/game/gameTypes';
import { TICKS_PER_HOUR } from '../src/game/dayCycleClock';
import { commuteHumanToBuilding, humanBuildingTarget } from '../src/game/simulation/humanMovement';
import type { Building, Entity, WorldState } from '../src/game/gameTypes';
import {
  assignStaffWorkerToBuilding,
  canAssignWorkerToBuilding,
  getWorkerAssignmentRefusal,
} from '../src/game/buildingStaffingActions';
import { getBuildingConfig } from '../src/game/buildingConfig';
import { GRAVEYARD_CAPACITY_PER_YARD } from '../src/game/eventLog';
import { assignWorkerInPlace, staffingCapFor } from '../src/game/workforce';
import { building, human } from '../src/test/factories';

function makeWorld(entities: Entity[], buildings: Building[]): WorldState {
  return {
    entities,
    buildings,
    tick: 0,
    worldMap: null,
    workSchedule: { startHour: 7, endHour: 16 },
    resources: { wood: 0, stone: 0, food: 1000, gold: 0, iron: 0 },
    floatingTexts: [],
    notifications: [],
    nextFloatingTextId: 1,
  } as unknown as WorldState;
}

/** The panel's props as the App shell wires them for the selected building. */
function renderPanel(target: Building, state: WorldState): string {
  return renderToStaticMarkup(
    createElement(SelectedBuildingPanel, {
      building: target,
      state,
      onRepair: () => {},
      onUpgrade: () => {},
      onDemolish: () => {},
      canAssignWorker: canAssignWorkerToBuilding(state, target.id),
    }),
  );
}

const AUTO_STAFFING_CLAIM = 'Workers are assigned here automatically';

describe('automatic employment in the building inspector', () => {
  it('ignores a legacy manual mode and shows automatic staffing', () => {
    const school = building(5, BuildingType.School, { staffingMode: 'manual' });
    const html = renderPanel(school, makeWorld([], [school]));
    expect(html).toContain(AUTO_STAFFING_CLAIM);
    expect(html).not.toContain('Choose worker:');
    expect(html).not.toContain('Manual</button>');
  });

  it('keeps the automatic staffing explanation for a completed Farm', () => {
    const farm = building(6, BuildingType.Farm);
    expect(renderPanel(farm, makeWorld([], [farm]))).toContain(AUTO_STAFFING_CLAIM);
  });
});

describe('automatic vacancy explanation', () => {
  it('replaces every blanket refusal with aggregate eligibility and possible commute', () => {
    const farm = building(6, BuildingType.Farm, { x: 0, y: 0 });
    const farHome = building(7, BuildingType.House, { x: 3000, y: 0 });
    const otherJob = building(8, BuildingType.Farm);
    const site = building(9, BuildingType.House, { completed: false, occupants: [6] });
    const people = [
      human(1, { name: 'NearbyIdle', x: 0, y: 0 }),
      human(2, { name: 'FarIdle', residenceBuildingId: farHome.id, x: 0, y: 0 }),
      human(3, { name: 'Employed', workerBuildingId: otherJob.id }),
      human(4, { name: 'Apprentice', apprenticeOfId: 3 }),
      human(5, { name: 'Child', age: 8, isJuvenile: true }),
      human(6, { name: 'Builder' }),
      human(7, { name: 'Prisoner', prisonBuildingId: 10 }),
    ];
    const html = renderPanel(farm, makeWorld(people, [farm, farHome, otherJob, site]));
    expect(html).toContain('Idle eligible adults: 2');
    expect(html).toContain('Potentially within commute range: 1');
    expect(html).toContain('nearby count is an upper bound');
    expect(html).not.toContain('individual worker selection is unavailable');
    expect(html).not.toContain('more unavailable');
    expect(html).not.toContain('NearbyIdle');
    expect(html).not.toContain('FarIdle');
  });

  it('distinguishes no eligible adults from homes beyond the possible commute range', () => {
    const farm = building(6, BuildingType.Farm, { x: 0, y: 0 });
    const home = building(7, BuildingType.House, { x: 3000, y: 0 });
    const occupied = renderPanel(farm, makeWorld([human(1, { apprenticeOfId: 3 })], [farm, home]));
    expect(occupied).toContain('Idle eligible adults: 0');
    expect(occupied).toContain('No unassigned eligible adults');
    const distant = renderPanel(farm, makeWorld([human(2, { residenceBuildingId: home.id })], [farm, home]));
    expect(distant).toContain('Idle eligible adults: 1');
    expect(distant).toContain('Potentially within commute range: 0');
    expect(distant).toContain('Closer housing may help');
  });
});

describe("the inspector measures a Prison by the owner's guard posts", () => {
  it('counts guards, not guards and prisoners, against the posts', () => {
    const guards = [1, 2, 3].map((id) => human(id, { workerBuildingId: 9 }));
    const inmates = [4, 5, 6, 7].map((id) =>
      human(id, { prisonBuildingId: 9, prisonerUntilTick: 500 }),
    );
    const prison = building(9, BuildingType.Prison, { occupants: [1, 2, 3, 4, 5, 6, 7] });
    const state = makeWorld([...guards, ...inmates], [prison]);

    const { cap, staffed } = staffingCapFor(prison, state.entities);
    expect(cap).toBeLessThan(prison.occupants.length);
    const html = renderPanel(prison, state);
    expect(html).toContain(`Guard capacity: ${staffed} of ${cap} filled`);
    expect(html).toContain(`${cap - staffed} open`);
    expect(html).toContain('Prison cells: 4 of 4 occupied · 0 free');
    expect(html).not.toContain(`Guard capacity: ${prison.occupants.length} of `);
  });

  it('does not offer the empty-picker notice once every post is filled', () => {
    const guards = [1, 2, 3, 4].map((id) => human(id, { workerBuildingId: 9 }));
    const prison = building(9, BuildingType.Prison, { occupants: [1, 2, 3, 4] });
    const state = makeWorld(guards, [prison]);

    const { cap, staffed } = staffingCapFor(prison, state.entities);
    expect(staffed).toBe(cap);
    expect(prison.occupants.length).toBeLessThan(
      getBuildingConfig(BuildingType.Prison).maxOccupants,
    );
    expect(renderPanel(prison, state)).not.toContain('No idle settlers');
  });
  it('lists prison guards as workers without duplicating prisoners in the duty roster', () => {
    const guard = human(1, { name: 'GuardUnique', workerBuildingId: 9, job: JobType.PrisonGuard });
    const inmate = human(2, { name: 'InmateUnique', prisonBuildingId: 9, prisonerUntilTick: 500 });
    const prison = building(9, BuildingType.Prison, { occupants: [1, 2] });
    const html = renderPanel(prison, makeWorld([guard, inmate], [prison]));

    expect(html).toContain('👷 GuardUnique');
    expect(html).not.toContain('👷 InmateUnique');
    expect(html).toContain('⛓️ InmateUnique');
  });
});

describe('jailed assignments leave active staffing vacancies', () => {
  it('backfills an active vacancy while keeping the jailed workers linked for release', () => {
    const farm = building(35, BuildingType.Farm, { occupants: [] });
    const cap = getBuildingConfig(BuildingType.Farm).maxOccupants;
    const prisoners = Array.from({ length: cap }, (_, index) =>
      human(100 + index, { workerBuildingId: farm.id, prisonBuildingId: 99, prisonerUntilTick: 500 }));
    const idle = human(999);
    const state = makeWorld([...prisoners, idle], [farm]);

    expect(staffingCapFor(farm, state.entities)).toEqual({ cap, staffed: 0 });
    expect(assignWorkerInPlace(farm, state.entities, state.buildings)).toBe(true);
    expect(idle.workerBuildingId).toBe(farm.id);
    expect(staffingCapFor(farm, state.entities)).toEqual({ cap, staffed: 1 });
    expect(prisoners.every((prisoner) => prisoner.workerBuildingId === farm.id)).toBe(true);
  });

  it('reports the counted workers the hiring pass uses, not stale occupant slots', () => {
    const farm = building(36, BuildingType.Farm, { occupants: [1, 2] });
    const hired = human(1, { workerBuildingId: farm.id, job: JobType.Farmer });
    const state = makeWorld([hired], [farm]);

    expect(staffingCapFor(farm, state.entities).staffed).toBe(1);
  });
});

describe('the assignment refusal answers for the settler the owner accepted', () => {
  it('accepts a settler already on a completed workplace roster', () => {
    const farm = building(37, BuildingType.Farm, { occupants: [1] });
    const posted = human(1, { workerBuildingId: farm.id, job: JobType.Farmer });
    const applicant = human(2);
    const state = makeWorld([posted, applicant], [farm]);

    expect(getWorkerAssignmentRefusal(state, farm.id, 1)).toBeNull();
    expect(getWorkerAssignmentRefusal(state, farm.id, 2)).toBe('automatic-job');
  });

  it('refuses an apprentice as a builder, matching the construction writer', () => {
    const site = building(39, BuildingType.Farm, { completed: false, occupants: [] });
    const apprentice = human(1, { apprenticeOfId: 99 });
    const state = makeWorld([apprentice], [site]);

    expect(getWorkerAssignmentRefusal(state, site.id, apprentice.id)).toBe('apprentice');
  });

  it('refuses a building type it does not know instead of throwing', () => {
    const unknownType = 'not_a_building' as BuildingType;
    const unknown = building(38, unknownType, { completed: false, occupants: [] });
    const applicant = human(1);
    const state = makeWorld([applicant], [unknown]);

    expect(() => canAssignWorkerToBuilding(state, unknown.id)).not.toThrow();
    expect(canAssignWorkerToBuilding(state, unknown.id)).toBe(false);
    expect(getWorkerAssignmentRefusal(state, unknown.id, applicant.id)).toBe('building-full');
    expect(() => assignStaffWorkerToBuilding(state, unknown.id, applicant.id)).not.toThrow();
  });
});

describe('individual job selection is unavailable', () => {
  it('retains the staffing roster but does not offer manual selection', () => {
    const school = building(5, BuildingType.School, { staffingMode: 'manual' });
    const state = makeWorld([human(1)], [school]);
    const html = renderPanel(school, state);
    expect(html).toContain('Employment is automatic');
    expect(html).not.toContain('Choose worker:');
  });
});

describe('building worker roster shows work duty, not private activities', () => {
  it('shows both assigned soldiers patrolling during duty without a barracks check-in', () => {
    const barracks = building(20, BuildingType.Barracks, { occupants: [1, 2] });
    const atPost = humanBuildingTarget(barracks, 1);
    const present = human(1, { name: 'NearGuard', workerBuildingId: barracks.id, job: JobType.Soldier, x: atPost.x, y: atPost.y });
    const distant = human(2, { name: 'DistantGuard', workerBuildingId: barracks.id, job: JobType.Soldier, x: 3000, y: 3000 });
    const state = makeWorld([present, distant], [barracks]);
    state.tick = 10 * TICKS_PER_HOUR;
    const html = renderPanel(barracks, state);
    expect(html.match(/ · Patrolling/g)).toHaveLength(2);
    expect(html).not.toContain('Walking to work');
    expect(html).not.toContain('Soldiers are manual only');
    expect(html).toContain('even off shift');
    expect(html).not.toContain('during work shifts');
  });

  it('distinguishes working and walking to work at an ordinary workplace', () => {
    const farm = building(20, BuildingType.Farm, { occupants: [1, 2] });
    const atPost = humanBuildingTarget(farm, 1);
    const present = human(1, { workerBuildingId: farm.id, job: JobType.Farmer, x: atPost.x, y: atPost.y });
    const commuter = human(2, { workerBuildingId: farm.id, job: JobType.Farmer, x: 3000, y: 3000 });
    const state = makeWorld([present, commuter], [farm]);
    state.tick = 10 * TICKS_PER_HOUR;
    expect(commuteHumanToBuilding(commuter, farm, 2)).toBe(false);
    expect(Math.hypot(commuter.vx, commuter.vy)).toBeGreaterThan(0);
    const html = renderPanel(farm, state);
    expect(html).toContain(' · Working');
    expect(html).toContain(' · Walking to work');
    expect(html).not.toContain(' · Patrolling');
  });

  it('shows off duty even when an assigned soldier is sleeping at home', () => {
    const barracks = building(20, BuildingType.Barracks, { occupants: [1] });
    const house = building(21, BuildingType.House, { x: 500, y: 500 });
    const sleeper = human(1, {
      workerBuildingId: barracks.id,
      residenceBuildingId: house.id,
      job: JobType.Soldier,
      x: house.x + house.width / 2,
      y: house.y + house.height / 2,
    });
    const state = makeWorld([sleeper], [barracks, house]);
    state.tick = 23 * TICKS_PER_HOUR;
    const html = renderPanel(barracks, state);
    expect(html).toContain('Off duty');
    expect(html).not.toContain(' · Sleeping');
  });
});

describe('construction crews are filled automatically', () => {
  it('offers no manual fill control on an unfinished site', () => {
    const site = building(30, BuildingType.House, { completed: false, constructionProgress: 0 });
    const state = makeWorld([human(1)], [site]);

    // The owner would accept this settler, so the old command button would have rendered.
    expect(canAssignWorkerToBuilding(state, site.id)).toBe(true);
    const html = renderPanel(site, state);
    expect(html).not.toContain('Fill builders');
    expect(html).toContain('Builders are assigned automatically');
  });
});

describe('assigned workers vs actual presence', () => {
  it('does not present barracks staffing as soldiers currently standing at the barracks', () => {
    const barracks = building(10, BuildingType.Barracks, {
      x: 400, y: 400, occupants: [1, 2],
    });
    const home = building(11, BuildingType.House, { x: 0, y: 0, occupants: [1, 2] });
    const soldiers = [
      human(1, { workerBuildingId: 10, residenceBuildingId: 11, x: 0, y: 0 }),
      human(2, { workerBuildingId: 10, residenceBuildingId: 11, x: 0, y: 0 }),
    ];
    const html = renderPanel(barracks, makeWorld(soldiers, [home, barracks]));
    expect(html).toContain('Worker capacity: 2 of 4 filled');
    expect(html).toContain('2 open');
    expect(html).toContain('not necessarily here right now');
    expect(html).toContain('Off duty');
  });
});

describe('the repair button follows the repair owner', () => {
  it("is disabled and states the owner's bill when the colony cannot pay", () => {
    const farm = building(40, BuildingType.Farm, { health: 50 });
    const html = renderPanel(farm, makeWorld([], [farm]));

    const repairButton = html.match(/<button[^>]*>🔧 Repair[^<]*<\/button>/)?.[0] ?? '';
    expect(repairButton).toContain('disabled=""');
    expect(html).toContain('Cannot repair yet — Need 10w 5s');
  });

  it('is enabled and priced when the owner would run the repair', () => {
    const farm = building(40, BuildingType.Farm, { health: 50 });
    const state = makeWorld([], [farm]);
    state.resources = { ...state.resources, wood: 10, stone: 5 };
    const html = renderPanel(farm, state);

    const repairButton = html.match(/<button[^>]*>🔧 Repair[^<]*<\/button>/)?.[0] ?? '';
    expect(repairButton).toContain('🔧 Repair (10w 5s)');
    expect(repairButton).not.toContain('disabled=""');
    expect(html).not.toContain('Cannot repair');
  });
});

describe('workshop affordability belongs to the recipe owner', () => {
  it('asks `canAffordWorkshopRecipe` instead of keeping a local input loop', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/SelectedBuildingPanel.tsx'), 'utf8');
    expect(source).toContain('canAffordWorkshopRecipe(state.resources');
    expect(source).not.toContain('function canAffordRecipe');
  });
});

describe('a partially staffed completed workplace explains itself', () => {
  it('counts idle candidates separately from the assigned roster', () => {
    const farm = building(41, BuildingType.Farm, { occupants: [2] });
    const idle = human(1, { name: 'IdleUnique' });
    const assigned = human(2, { name: 'AssignedUnique', workerBuildingId: farm.id });
    const html = renderPanel(farm, makeWorld([idle, assigned], [farm]));

    expect(html).toContain('Idle eligible adults: 1');
    expect(html).toContain('Potentially within commute range: 1');
    expect(html).toContain('AssignedUnique');
    expect(html).not.toContain('IdleUnique');
    expect(html).not.toContain('Unavailable');
  });
});

describe("the graveyard memorial reads the burial owner's capacity", () => {
  it("counts only linked player graves and states the owner's cap", () => {
    const graveyard = building(42, BuildingType.Graveyard);
    const state = makeWorld([], [graveyard]);
    state.graveRecords = [{ name: 'OldUnique', faction: 'player', tick: 0, graveyardId: graveyard.id }];

    const html = renderPanel(graveyard, state);
    expect(html).toContain(`Graves: 1 / ${GRAVEYARD_CAPACITY_PER_YARD}`);
    expect(html).toContain('Village — OldUnique');
    expect(html).not.toContain('Enemy —');
  });

  it('does not keep its own capacity literal', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/components/SelectedBuildingPanel.tsx'), 'utf8');
    expect(source).toContain('GRAVEYARD_CAPACITY_PER_YARD');
    expect(source).not.toMatch(/\/ 50 · One gravekeeper/);
  });
});
