> Historical development evidence. Current public baseline and limits: [release verification](release-consolidation.md).

# Staffed medical service

[Development status](development-status.md) · [Functional acceptance](dopewars-parity.md)

## Actual ordinary life

The full-world opening records one qualified named municipal physician, Forest Todd, and the public Old Borough Dispensary at its registered municipal site. The physician has an actual workplace, commute, scheduled attendance and salary. No treatment, cash, illness or qualification is granted to the player. The existing ordinary-start and existing save policies remain unchanged.

An ordinary sixpenny character works three actual railway shifts, rests, spends an excessively long time awake and suffers the existing exhaustion consequence. He travels to Old Borough, rests while the clinic is closed and visits during a complete physician appointment. Cash changes from 45d to 41d; the municipal treasury receives exactly 4d, quarter-hour clock 328→332, temporary recovery 2→1. The receipt records the actual provider, appointment time, site, fee and private outcome. Repeat visits in that week and remote/unstaffed requests do not generate fees or treatment. Save/reload preserves the receipt. The physician's salary is from actual attendance, not consultation volume. Unattended named adults can seek this same consultation autonomously.

These are game parameters only, not real medical advice. No real diagnostic or treatment procedure is modeled; inherited conditions and permanent vulnerabilities are not cured.

## Unattended evidence

The actual seed 1851 full-world five-year run (260 weekly boundaries) ended at week 261 with the same 6,033,006d ledger, 57 completed consultations, 228d in clinic fees and 4,680d in actual physician payroll. All patient/week receipt identities and fee totals reconciled every week; all five annual save/reloads matched exactly. The public salary subsidy is a real municipal expense, not a claim of private commercial viability.

## Same model, distinct surfaces

- Terminal: `clinic` shows the public address and posted fee; `consultclinic` reserves the actual one-hour window. The physician must be present, working and qualified, with no concurrent appointment. If the doctor is absent, the player cannot buy a service.
- City diagram: the public clinic is projected from the registered municipal opening site, without revealing patient or provider identity. Actual movement is still ward-level; the anchor is a public architectural location, not an exact doorstep coordinate.
- Daybook: a medical care panel shows the player’s own status, the publicly registered address, current staffed availability, optional walk/wait controls and actor-private receipt. It uses the existing local bridge and does not maintain a separate medical simulation. No new clinic scenery has been merged. The standalone art atelier is a distinct workstream.
- Public finance: fees enter the municipal ledger; named physician attendance wages come from it. The former unconditional incident-related medical bill is retained only in the old startup policy. Full-world injuries do not automatically buy or charge treatment.
- Career: medicine now has a data-defined funded course and a physician post. Staff changes retain normal eligibility/qualification rules. A complete fresh-life physician career and broad hospital services are not yet verified.

## Reproduction

From repository root:

```sh
node --test reboot/medical.test.mjs presentation/living/city-map.test.mjs
npm run test:medical
node reboot/medical-audit.mjs 5 1851
```

To generate a real earned, unwell player at the clinic, then exercise the actual Godot daybook after preparing the existing art archives:

```sh
node presentation/living/medical-replay.mjs --prepare /tmp/blackwater-clinic-proof.json
cd presentation/living
python3 prepare.py
godot --headless --import
godot --headless -- verify life medical --life-save /tmp/blackwater-clinic-proof.json
```

The prepare command refuses to overwrite an existing save. The Godot check spends the actual fee and updates this disposable save. Final ordinary native suite: 307/307; living presentation: 21/21; development map: 5/5. The isolated actual Godot 4.8 Daybook control and bridge replay has passed, including reload. Full scene-client art re-import and graphical clinic composition remain outstanding. There is no fabricated clinic room, medical supply chain, or treatment animation. 

## Workforce continuity: measured gap and correction

The released full-world seed 1851 was run unattended for **40 years / 2,080 weekly boundaries**, preserving 6,033,006d and exact annual save/reloads. The opening physician retired in year 24. At that point 263 consultations had generated 1,052d in municipal fees and actual attendance wages totaled 22,428d. No trained successor appeared through year 40: the clinic remained unavailable. The school was open; multiple named students had partially completed training but their household cash could not consistently cover tuition. This was a real causal workforce gap, not a reason to grant qualifications.

The development correction commissions a vacancy-backed municipal tuition programme through the existing education contract, currently scoped to medicine. One eligible independent, already generally educated adult can request a funded term on the four-week public schedule. The government pays the existing school 16d from actual treasury funds, retaining a 1,000d public reserve. The student completes the same ten professional terms; previous private terms count and the normal hiring gate still applies. The selected student retains their place while eligible; two missed scheduled terms, an incompatible appointment, school closure or end of the vacancy may release the place. Private tuition remains available. The same public tuition route is available to an eligible player using the ordinary study command. Civic notices publish programme status and expenditure, not the learner's private progress.

A matched continuation from the **actual unstaffed year-28 save (week 1,457)** was run for 104 weeks on both revisions. The unmodified control never appointed a physician or completed another consultation, ending with 263 total. The corrected candidate spent 96d of government cash on six actual terms for Theresa Mcdowell (four earlier terms already recorded). She qualified at week 1,480, accepted the vacant physician post at week 1,484, and the first new consultation completed week 1,485. Fourteen additional consultations occurred by week 1,561. Both continuations conserved 6,033,006d every week and matched exact final save/reloads. No actor, asset or qualification was introduced by a fixture. The player-funded-education and public tuition acceptance, closed school and exhausted budget negative checks passed. This is a narrow verified repair, not a guarantee that every future vacancy will be filled.

The replay accepts any exact saved city and runtime checkout: from repository root, use:

    node reboot/public-training-audit.mjs /path/to/actual-save.json candidate.jsonl 104
    node reboot/public-training-audit.mjs /path/to/actual-save.json control.jsonl 104 /path/to/pinned-control-repo

The original control is [historical development source pin omitted]. The saved evidence includes the 40-year annual logs and original matched input and final outputs. Both commands refuse an existing output and preserve the original input save.

### Natural full-world succession (separate 40-year candidate)

The vacancy-backed training runtime was also started fresh at seed 1851, not
only from the previously unstaffed save. Across 2,080 weekly boundaries all
6,033,006d remained accounted for and all 40 annual exact save/reloads passed.
The opening physician retired in year 24. Katharine Parke (actor 849) completed
the actual funded course, and the clinic had a qualified paid provider again
in year 25. Ten actual terms cost 160d. Year 40 ended with 386 appointments and
1,544d real fees versus 263 appointments and 1,052d fees in the original
unstaffed control. Attendance-based physician salaries totaled 36,702d versus
22,428d. This measures service availability, not unique patients or a
guarantee of every future staffing transition. The actual annual rows are
provided in [the audit](../reboot/medical-workforce-40y-audit.jsonl).
