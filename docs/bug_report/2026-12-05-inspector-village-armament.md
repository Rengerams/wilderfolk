# Personal inspector repeats village armament

- Status: resolved
- Date discovered: 2026-12-05
- Severity: low
- Area: settler inspector and personal combat
- Owners: `combat.ts`, `SelectedEntityPanel.tsx`

An adult civilian's selected-person card displayed the village equipment tier even when the person had no sword. Open an adult farmer after completing the sword forge order to reproduce. The personal row now appears only for active soldiers with forged swords, using the same eligibility as predator defence. The village Armament tab still reports village availability. Prison guards retain their spear and armour tiers but are not given the soldier sword tier.

Rendered tests cover active and off-duty soldiers, missing forge completion, farmers and guards. Personal combat tests verify the guard cannot use a village sword. Phase compliance compares the exact panel text outside the equipment row and replays shipped proofs.
