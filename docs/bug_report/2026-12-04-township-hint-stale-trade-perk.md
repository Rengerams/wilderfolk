# Township hint lists a retired Town Hall trade perk

- Bug: The township hint lists trade as a reason to staff Town Hall officials after caravan rewards moved to the Market.
- Status: resolved
- Severity: low
- Date discovered: 2026-12-04
- Version/build: 0.6.5.2 development, ad4d3ee
- Reporter: Final Market presentation audit
- Area: Focus hints
- Owner module: focusHints.ts
- Related PR: [#266](https://github.com/Rengerams/wilderfolk/pull/266)

## Status history

- 2026-12-04 — resolved: removed the retired trade claim from the township hint.

## Reproduction and expected behavior

Inspect “Path to township” with at least eight completed buildings before Urban Planning. The hint advertised trade under Town Hall staffing, even though caravan rewards come from the Market and trade research. The hint now lists the civic functions.

## Save and migration impact

None. This change only updates explanatory text.

## Verification

The source no longer attributes trade to Town Hall officials. Market route and reward behavior is covered by the existing phase suite and the Ironport browser round trip.
