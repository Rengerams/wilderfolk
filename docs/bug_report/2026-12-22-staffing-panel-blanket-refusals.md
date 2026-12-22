# Automatic staffing panel lists every settler as unavailable

Date: 2026-12-22

Observed: a workplace with 0/4 assigned workers listed four names and 1,770 more as unavailable. The same automatic-employment refusal applied to all of them, including potential idle workers.

Cause: the inspector called the manual assignment refusal for each player settler even though completed jobs are automatically staffed. Its repeated entity lookups also scaled poorly.

Fix: keep the actual staffing capacity and roster, but replace the refusal list with aggregate idle eligibility from the workforce owner. For completed jobs show a conservative possible-commute count, explicitly an upper bound rather than confirmed route eligibility. Distinguish no idle adults, no possible nearby idle adults, and pending automatic allocation. Never label current workers as unavailable. No changes to worker assignment rules or routing.

Verification: rendered inspector tests cover idle, employed, distant, apprentice, incarcerated, child and builder cases, partial rosters, and full posts. 83 targeted tests passed, as did 542 cumulative phase proof tests. A real Chromium mount displayed 2 idle adults and 1 potentially nearby candidate, with no blanket refusal. TypeScript, full Knip, source guards and duplicate gate passed locally.
