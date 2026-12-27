# Kit’s first payday

Launch the canonical client with `node presentation/living/launch.mjs --relief`. Use a fresh seed-1851 campaign or pass `--life-save` and the absolute path to a **copy** of the opening save. The client autosaves. These directions use the observed opening for this seed. Other lives may have different offers.

## Play through Sunday

1. **Monday and Tuesday.** Walk to East Docks, observe the tavern and take two paid shifts. Observe again after each change. Accept affiliation, then observe again and apply for regular employment. Rent a room, sleep eight hours and wait four hours three times. Advance 15 minutes and finish the current shift. Walk through The Rookery to Market Ward. Buy bread, retrace the walk, eat and sleep eight hours. The verified opening reaches Wednesday at 06:00 with 20d.
2. **Wednesday.** Visit the market, buy bread and use People here to meet the first visitor. Kit learns Olive Kent’s name. Buy another loaf, walk home through The Rookery and eat. Advance 15 minutes and use Finish shift. Repeat that pair once. Wait five hours and sleep eight.
3. **Thursday.** Wait five hours, eat the saved loaf and advance 15 minutes. Finish the shift, wait five hours and sleep eight.
4. **Friday.** Visit the market, buy two loaves, walk home as before and eat one. Advance 15 minutes and finish the shift twice, as on Wednesday. Wait four hours and sleep eight.
5. **Saturday.** Wait five hours, eat, wait four hours then five hours and sleep eight.
6. **Sunday.** Visit the market and buy one loaf. At 06:00 Kit has 5d. Eat immediately to keep the cash, or spend another 3d on a second loaf and eat one after returning home. Walk home via The Rookery in either case. Wait five hours then two hours and sleep eight. On the cash route advance 15 minutes and follow the reservation until settlement.

At midnight Kit receives 12d of standing payroll and the household pays 4d rent. Kit keeps the Night Jar job and rented East Docks room in both runs. The cash route ends with 13d and no food in reserve. The second route ends with 10d and one portion. The full ledger stays at 6,033,006d. One payday cannot establish long-run solvency. Meeting Olive establishes an introduction only.

## Reproduce from the repository root

Prepare and import Living as described in [the client guide](README.md). Choose new directories.

```sh
out=$(mktemp -d)
node presentation/living/browser-proof.mjs "$out/open" --opening --headless --reduced-motion
node presentation/living/seven-days.mjs "$out/open/33-216.json" "$out/week" --bookings --native
node --test presentation/living/{scene-time,bridge,venue-work}.test.mjs
```

The opening proof uses the original individual ticks. The continuation compares each Godot action to ordinary engine orders and individual ticks. The two processes reopen the same Sunday save, `state-37.json`. See `route.json` and `extra.json` for the full order and save hashes. Use `--graphic` instead of `--native` on a graphical display for stills. Omit `--bookings` to reproduce the older unit-598 choice. Its intermediate and final states differ. No save migration or new game rules.
