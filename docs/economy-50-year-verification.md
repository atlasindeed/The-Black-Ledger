# Matched 50-year economy: prototype and integrated V3

Both seed-1851 campaigns completed 2,600 weekly settlements on the reviewed repaired-core source, public [b424d6e](https://github.com/atlasindeed/The-Black-Ledger/tree/b424d6ec32b019c1dbedc3182112c8e26c4dcf8a), runtime fingerprint `f90e9cc4059f8f6730c9db0886bf824dc50b7b47ce712d037ce4644d8768b053`. Annual saved continuations matched, including an independent reopening of both year-50 saves and exact week-2602 state. Total currency remained 6,033,006d in both worlds.

[![Matched actual 50-year economy](economy-v3-50y.png)](economy-v3-50y.png)

| Measured outcome through year 50 | Prototype | Integrated V3 |
|---|---:|---:|
| Cumulative hungry named resident-weeks | 174,210 | 177,216 |
| Cumulative unfulfilled named resident-weeks | 169,186 | 163,596 |
| Actual paid industrial resident-weeks | 172,750 | 86,802 |
| Hungry named residents at endpoint | 51 | 77 |
| Operating firms at endpoint | 27 | 26 |
| Closure events | 1,008 | 1,336 |
| Distinct firms experiencing closure | 51 | 58 |
| Repeated closure events beyond first per site | 957 | 1,278 |
| Closures without paid labor | 591 | 1,215 |
| Reopening events | 975 | 1,296 |
| Town purchasing account (d) | 1,313,379 | 1,720,551 |
| Municipal treasury (d) | 96,210 | 82,594 |

The early twenty-year household gains do not survive the fifty-year horizon. The integrated profile improves cumulative fulfilled provision relative to the prototype but records slightly more hungry resident-weeks and roughly half the actual paid industrial attendance. The closure diagnosis points to repeated activity at the same sites and lack of actual funded labor, rather than a simple count of unique failed businesses. At year 50, 1,215 of 1,336 closure events in the integrated profile have no paid labor; 234 still retain goods and 981 are empty.

The viable next measures are already-funded demand, actual paid attendance, source/carrier/retail stock access and independent owner/workforce choices. The separately reviewed optional outlet portfolio and named budget experiments are measured in the [development status](development-status.md); they were not selected in this matched historical core run.

## Reproduce

Use Node.js 24.24.0 and the exact historical source above. Run the configured observer separately with seed 1851 and unique files/directories:

```sh
node reboot/resumable-century-observer.mjs prototype 50 1851 prototype.events.jsonl --checkpoint-dir prototype-checkpoints > prototype-years.jsonl
node reboot/resumable-century-observer.mjs experimental 50 1851 experimental.events.jsonl --checkpoint-dir experimental-checkpoints > experimental-years.jsonl
```

[Annual structured audit](economy-v3-50y-data.json) · [Final comparison](economy-v3-50y-final.json) · [Closure repetition summary](economy-v3-50y-closures.json).
