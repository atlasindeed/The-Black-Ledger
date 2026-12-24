# Campaign endurance audit 01

Executed 365 consecutive player shelter actions on freshCampaign() using the actual simulation module in a JavaScript compatibility runtime. No player work or trading. Native CI not verified.

| Day | Paid workers | People | Events | Accounting total |
|---|---:|---:|---:|---:|
| 1 | 30 | 31 | 91 | 55222 |
| 30 | 30 | 31 | 2583 | 55222 |
| 90 | 30 | 31 | 7594 | 55222 |
| 365 | 30 | 31 | 30566 | 55222 |

Year-end external balance -417729; domestic money 472951; ledger 46020 entries; serialized state 5593064 bytes. All six firms solvent. validSave true at checkpoints.

Blockers: external demand permits excessive domestic money accumulation; routine histories grow without bounds; only six provisional firms and 30 aggregate workers; no demographic turnover yet. The test is a one-year smoke test, not a validated 200-year economy. Prioritize bounded routine history and regional budget constraints before long-duration runs. Preserve consequential historical records.
