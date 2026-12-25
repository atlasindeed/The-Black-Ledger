# The Black Ledger — Development map evidence

[Home](../README.md) · [Roadmap](../ROADMAP.md) · [Development status](development-status.md)

![Development map](development-map.svg)

**How to read it.** Each rectangle represents one defined, equally sized acceptance unit, not a share of total effort or a release-completion estimate. Larger groups have more defined units. Verified means that the narrowly described scope has relevant evidence; it does not mean the whole underlying system is finished. Partial means implemented in part; in progress means active work; planned means not yet evidenced in the integrated build.

Edit only [development-map.json](development-map.json), recording the evidence and scope of each changed unit. Run `npm run map` to refresh this index and the SVG; `npm run map:check` checks whether both are current. No install, hosting, or other tracker is needed. Keep roadmap priorities 1–5 aligned with [the roadmap](../ROADMAP.md).

## Campaign & people — 6/6 verified units

| Scoped unit | Evidence state | Scope and acceptance evidence |
|---|---|---|
| World clock | Verified slice | One canonical timebase controls ordinary actions and settlement; six dayparts are labels. 89/89 scoped ordinary and 200-year checks; 92-unit commute/work/shop/rest day, public meetings, saved replay and migration. Shared clock is the integrated baseline. [Evidence](../reboot/quarter-hour-report.md) |
| Save & replay | Verified slice | Terminal commands save, recover and replay the same deterministic world. The ordinary transport scenario and saved-world replay agree. [Evidence](../reboot/transport-report.md) |
| Named families | Verified slice | A named cast has marriages, descendants, and linked family histories. Two independent canonical century runs yielded identical yearly state hashes. [Evidence](../reboot/century-audit-report.md) |
| Courtship & choice | Verified slice | Mutual adult courtship, class and family opposition have independent consequences. A fresh six-penny character meets, courts and marries through ordinary actions; family opposition changes the outcome. [Evidence](../reboot/scenario-one-report.md) |
| Aging & succession | Verified slice | Death, inherited holdings and generational continuity exist in the playable model. The century report traces living descendants and named businesses changing hands. [Evidence](../reboot/century-audit-report.md) |
| 15-minute shared clock | Verified slice | A universal 96-unit day with shared actor action durations, physical movement and non-overlapping public encounters. 89/89 scoped ordinary and 200-year checks; 92-unit commute/work/shop/rest day, public meetings, saved replay and migration. Shared clock is the integrated baseline. [Evidence](../reboot/quarter-hour-report.md) |

## Economy & work — 5/7 verified units

| Scoped unit | Evidence state | Scope and acceptance evidence |
|---|---|---|
| Funded named jobs | Verified slice | Named employees consume actual job slots and receive paid wages. The named textile employment audit reconciles wages and household purchases. [Evidence](../reboot/economic-repair-report.md) |
| Physical industry chains | Verified slice | Two representative chains maintain actual staff, inputs, carriage, output and payments. Focused inventory and payroll tests reconcile quantities; one-year and ten-year ordinary runs conserve money. [Evidence](../reboot/industry-report.md) |
| **1.** Sustainable economy | Partial | Sustained funded demand, viable firms, capital circulation and meaningful fiscal responses in the same long-run audit. 107/107 accepted ordinary and 200-year checks; corrected food and lawful orders conserve money. Regional private cash concentration and business churn remain unresolved; experimental expansion excluded. [Evidence](../reboot/funded-lawful-order-report.md) |
| **2.** Industry diversity | Partial | Broader source-to-consumer chains and service professions, with real goods, jobs, buyers and emerging opportunities. The integrated checkpoint proves six staple supply chains, but broader industrial coverage, service professions and continuously arising opportunities are not complete. [Evidence](../reboot/staple-industry-report.md) |
| **3.** Opening livelihoods | Verified slice | Explain opening support or actual hardship for every one of the 340 named residents: jobs, family, ownership, savings, retirement or need. Integrated checkpoint: 223 employed, 14 owners, 23 savings, 2 family support, 67 retired savings, 7 dependent children, 3 orphan wards with savings and the six-penny player in hardship. 70/70 including 200 years; ordinary terminal inspection confirmed. [Evidence](../reboot/livelihood-report.md) |
| Funded recovery | Verified slice | Means-tested funded household relief and owner distributions from earned operating surplus. The integrated checkpoint passed 67/67 including the 200-year audit; all 6,033,006 pennies reconcile. Year-100 reopenings fell from 18,769 to 14,181. This is a verified repair, not an entire sustainable economy. [Evidence](../reboot/sustainability-report.md) |
| Six staple chains | Verified slice | Named local grain/corn, milk/cheese, eggs/chickens, potato/turnip, plus the two existing representative chains; real inputs, output, staff and purchases. Integrated checkpoint: 6 chains, 18 facilities, 77 workers, 16,536d wage payments in year one; all goods and pennies reconcile. 68/68 normal and 200-year tests. [Evidence](../reboot/staple-industry-report.md) |

## City & institutions — 4/5 verified units

| Scoped unit | Evidence state | Scope and acceptance evidence |
|---|---|---|
| Public finances | Verified slice | Separate finite government accounts, funded taxes, salaries and conditional credit. The civic report records actual funded public posts and conditional debt; long-run fiscal health is tracked separately. [Evidence](../reboot/civic-report.md) |
| Public careers | Verified slice | Paid schooling, timed credentials, qualification checks and salaried public careers. Fresh six-penny player earns a legal qualification and attorney job; closed-school shared eligibility verified with 107/107 and exact 200-year baseline parity. [Evidence](../reboot/civic-closed-school-report.md) |
| Operating transport | Verified slice | Named riders pay fares, workers receive pay, and actual owners can receive distributions. Normal play reaches controlling stakes in two operating omnibus routes with real passenger receipts. [Evidence](../reboot/transport-report.md) |
| **4.** Travel & knowledge | Partial | Complete home/work commute costs, schedules, shared time rules and fair information access. The integrated checkpoint adds physical attendance, acquired public share notices and same execution gate, with 76/76 including 200 years. Universal movement, legacy wage contracts, projected social venues and knowledge parity remain open. [Evidence](../reboot/mobility-information-report.md) |
| Commute & notices | Verified slice | Actual detailed and coarse commutes affect paid attendance; public share notices are observer-specific, stale quotes rejected and household information relayed. The integrated checkpoint passes 76/76 normal and 200-year regressions with conserved ledger. Legacy wage contracts and projected social venues are not covered by this narrow verified slice. [Evidence](../reboot/mobility-information-report.md) |

## Enterprise & scale — 3/5 verified units

| Scoped unit | Evidence state | Scope and acceptance evidence |
|---|---|---|
| Investment & titles | Verified slice | Existing enterprise shares transfer using ordinary commands and finite cash. A fresh-player cross-sector acceptance run acquires actual controlling ownership, not awarded stakes. [Evidence](../reboot/transport-report.md) |
| Independent businesses | Partial | Enterprises can enter and exit based on opportunity rather than a lifetime branch cap. The hard limit was removed but the extended integrated baseline still exhibits repeated failures and churn. [Evidence](../reboot/economic-repair-report.md) |
| Named management | Verified slice | A manager can leave under competition, and a replacement is hired using ordinary actions. The restored campaign replay verifies the portfolio against continuous and reloaded state. [Evidence](../reboot/economic-repair-report.md) |
| **5.** Delegated empire | Partial | Scalable authority, ownership, staff, delegation and independent rivals across a diverse network. The integrated checkpoint verifies bounded mandates and voluntary industry/transit title transfers. Broader legacy-equity rules, authority, competing empires and late-horizon economic viability remain open. [Evidence](../reboot/delegation-report.md) |
| Mandates & title transfers | Verified slice | Real named employee mandates with weekly funded bounds and voluntary industry/transit title transfers requiring attendance, money, authority and consent. The integrated checkpoint passes 81/81 normal and 200-year tests; fresh six-penny route ownership and employee appointment replay pass; exact total 6,033,006d. [Evidence](../reboot/delegation-report.md) |

## Player experience — 1/3 verified units

| Scoped unit | Evidence state | Scope and acceptance evidence |
|---|---|---|
| Playable terminal | Verified slice | An ordinary new game exposes commands, contextual views and meaningful decisions. The 96-action terminal acceptance replay performs the same ordinary actions and reloads exactly. [Evidence](../reboot/transport-report.md) |
| Visual city & ledger | Partial | An integrated interactive map, rich person context, illustrated encounters and evolving player-facing affairs. Integrated Godot source preview with actual home, society, family, career, enterprise, transit and inventory replays. Nine Godot and seven independent terminal groups passed on the integrated source kit; Windows graphical/release QA remains open. [Evidence](../presentation/release-preview/README.md) |
| Release polish | Planned | Accessibility, packaging, presentation breadth and release checks for a finished game. The current roadmap explicitly reserves breadth and release polish for later; prototype evidence is not release readiness. [Evidence](../ROADMAP.md) |


*Generated from development-map.json; do not edit this page directly.*
