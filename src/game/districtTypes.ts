/** Persisted district boundary contract, independent of the district simulation owner. */
export const DISTRICT_KINDS = ['residential', 'farming', 'industrial', 'civic', 'defensive', 'mixed'] as const;
export type DistrictKind = (typeof DISTRICT_KINDS)[number];

export interface DistrictDraft {
  readonly name: string;
  readonly kind: DistrictKind;
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly preferExpansion?: boolean;
}
export interface District extends DistrictDraft { readonly id: number }
export interface DistrictPlan { readonly nextId: number; readonly districts: readonly District[] }
