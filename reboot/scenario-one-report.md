# Scenario 1 — six pennies, love and family opposition

Owner's player goal: boot a fresh campaign as an 18-year-old adult man with six pennies and no contacts. Discover a wealthy adult heiress with reciprocal interest, attempt a real courtship, encounter believable family opposition, then explore their choices and consequences. This is a scenario-led acceptance run, not an authored quest. Each replay uses the ordinary terminal, the same simulation and a new save. No imported characters, preset bonds, free funds, forced relationship outcomes or direct save edits.

## Actual playthrough, seed 1851

| Day/block | Player-visible event |
|---|---|
| Day 1, morning | From a street start, Kit walks to the public garden and meets an unintroduced well-dressed adult interested in music: Olive Kent, 22. She seems interested; Kit's own impression is ordinary. He does not pursue her. |
| Day 1, evening | He meets Ruth Hart, 21, interested in books, from a wealthy household, at the market. Her displayed interest and his own impression are both positive. |
| Day 2, morning | After rest, both explicitly agree to court. |
| Day 3, morning | After a household meeting, Kit gives Mary Lane a modest 1d gift. It transfers real cash, not a guaranteed outcome. |
| Day 3, evening | Mary Lane and Edwin Lake independently oppose the match on family/class concerns. |
| Days 4–9 | Kit schedules time with Ruth on separate days. Rest and other activities continue; attraction develops through mutual meetings, not a one-click override. |
| Day 9, noon | The adult couple choose marriage despite opposition. Both parents exclude Ruth from their estate. Kit has 5d; Ruth has 105d from her existing account and simulation income. Neither controls a family firm. Both now lack family accommodation. |

The city has processed 51 actual blocks and is in week 2. All 6,033,006 pennies remain accounted for. The terminal replay completes without rejected commands and reloads exactly. The initial starting player has no recorded acquaintances; a visit to an unknown character is rejected without time advancing. This resolved the first discovery/agency gap.

## Other observed branches, not prescribed endings

- **Rent:** Seed 1851, same initial decisions, then a shared room. Kit pays 5d, Ruth voluntarily contributes 3d to the 8d municipal room cost; they remain independent and her estate exclusions persist. Weekly rent is a real subsequent household transaction, not a free status change.
- **Reconcile:** Seed 1851, same independent marriage, then further actual family conversations over time. Mary eventually supports the couple, Edwin later supports them too. Both remove their estate exclusions; the couple choose family accommodation. At block 132 the household has genuine restored connections, not automatic ownership of the parents' businesses.
- **Leave:** Seed 1900, a different fresh start. Kit meets Olive, they agree to court, encounter opposition, independently marry and choose to depart together. The two living citizens are archived as departed rather than deceased, their remaining funds move to the regional account, their city campaign ends; simulated time no longer ages them. This is a different outcome, not an alternate simulator.
- **Refusal:** Seed 1851, the same elopement proposal is accepted but Ruth declines the subsequent suggestion to leave Blackwater. They remain married in the city. A declined request does not overwrite her preference or force departure.
- **Initiative:** Ordinary introductions may lead to an NPC invitation in a later week. A player can decline; that invitation is not repeated automatically.

## Missing interactions uncovered and built

- Age-18 new game and real class-sensitive founding family relationships, with resources derived from existing ownership/cash rather than a cosmetic class label.
- Discoverable public destinations, schedule-dependent adults, readable profile cues, named introductions and reciprocal interests instead of omniscient access to strangers.
- Shared calendar blocks for meetings, deliberate courtship, visits, real cash gifts and bakery meals; NPC initiative and refusal.
- Distinct relatives' opinions, family meetings, independent adult marriage, estate exclusions and reconciliation. Family opinion is not consent on the adult's behalf.
- Real modest rental cost, household contributions, no automatic access to an estranged family's support, optional family accommodation after reconciliation, and actual off-map departure records.

## Player experience gap and next reusable work

Although this scenario can now play from a fresh start to the observed conclusions, the user sees a reprinted terminal dashboard and command prompt. An eventual interface should offer location cards, encounter cards, relationship/status feedback, household dossiers and visible decisions without typing identifiers. The approved pocket-ledger/desk/file metaphor fits these underlying views; no GUI is implemented here. Other limits: simple class/affection thresholds and public venue schedules need calibration; municipal lodging is finite but does not yet have detailed individual landlords or a housing construction market; richer gift inventory, invitations and conversation themes remain opportunities; working/middle origins and actual visual maps are still future work. The early fast romance and reconciliation are observed outcomes, not proof that long-run social pacing is calibrated. No claim that all nine other scenario cases pass yet.

Run `node reboot/play.mjs new-courtship.json --seed 1851 < reboot/scenario-one.txt` for an actual normal-command replay. The `scenario-courtship.mjs` test policy follows visible cards and ordinary actions; `scenario.test.mjs` replays major endings through the terminal from fresh saves and compares serialized outcomes. No test-only play mode exists.

## Cross-system pivot: same character, different ambition

Atlas's follow-up asked whether a player could abandon the romance at the first meeting and pursue another career. Actual test: fresh seed 1851, replay through meeting Ruth (still 6d, no courtship), then continue the existing ordinary commercial-career regression in that same state. By week 7 Kit owned one opium venue and had one named employee, Ruth remained an acquaintance, the player was still person 0 and money remained exactly 6,033,006d. No rejected commands in the pivot. This is a game-state integration proof, not an assertion of citywide market dominance.

The next concrete agency gap is that markets currently have pooled customers and supply, so discovering individual business contacts and counterparties is not yet comparable to discovering Ruth. A shared fictional commercial contact and transaction presentation layer can be reused by all businesses; it should retain named parties, finite inventory, actual payments, distinct demand and consequences without a second career simulator. The player still needs a better market/portfolio interface to navigate this pivot without memorizing commands. Test the next career goal separately from this scenario rather than silently treating the existing menu as full agency.
