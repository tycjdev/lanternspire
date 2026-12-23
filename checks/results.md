# Lanternspire checks

Run on 2026-12-23 with Node v22.24.0.

## 5000 random floors (561s)

| Check | Result |
|---|---|
| Floors built | 5000 (500 of each floor 1 to 10) |
| Stairs reachable and every rule kept | 5000 of 5000 |
| Floors with a locked door | 1000, the exploring party always found the key and opened the door: yes |
| Party exploring everything reached the stairs | 5000 of 5000 |
| Party going straight for the stairs reached them | 5000 of 5000 |
| Chests the explorer left unopened | 6 floors |
| Longest exploring run (strong party) | 326s of game time |

## Same seed, same setup, same run

| Floor | Run A | Run B | Run C (new game object) | Same |
|---|---|---|---|---|
| 1 | won 188.2 17 | won 188.2 17 | won 188.2 17 | yes |
| 2 | won 176.9 0 | won 176.9 0 | won 176.9 0 | yes |
| 3 | won 215.3 0 | won 215.3 0 | won 215.3 0 | yes |
| 4 | lost 155.8 46 | lost 155.8 46 | lost 155.8 46 | yes |
| 5 | won 249.5 0 | won 249.5 0 | won 249.5 0 | yes |
| 6 | won 241.4 0 | won 241.4 0 | won 241.4 0 | yes |
| 7 | lost 127.0 20 | lost 127.0 20 | lost 127.0 20 | yes |
| 8 | lost 148.4 60 | lost 148.4 60 | lost 148.4 60 | yes |
| 9 | lost 219.8 27 | lost 219.8 27 | lost 219.8 27 | yes |
| 10 | lost 213.5 0 | lost 213.5 0 | lost 213.5 0 | yes |

A different marching order on the same seed gives a different run: yes


## Bot players: 40 climbs each, up to 45 runs per climb

This part was cut short in the run above. These numbers come from the run just before it, when the Wickwarden had 3,000 health. It has 3,400 in this build, so floor 10 is a little harder than shown.

Win rate = runs won on that floor / runs tried there (runs tried in brackets).

| Bot | F1 | F2 | F3 | F4 | F5 | F6 | F7 | F8 | F9 | F10 | Beat floor 10 | Lost to the boss at least once | Stuck before floor 5 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| careless | 41% (96) | 15% (228) | 0% (1266) | 0% (210) | - | - | - | - | - | - | 0% | - | 100% |
| greedy | 100% (40) | 100% (40) | 65% (62) | 32% (122) | 100% (39) | 81% (48) | 43% (90) | 59% (66) | 81% (48) | 9% (325) | 75% | 36% of 39 | 3% |
| careful | 95% (42) | 100% (40) | 89% (45) | 26% (151) | 100% (39) | 97% (39) | 54% (71) | 78% (49) | 100% (38) | 16% (225) | 88% | 39% of 38 | 3% |
| planner | 95% (42) | 100% (40) | 85% (47) | 83% (48) | 100% (40) | 95% (42) | 69% (58) | 82% (49) | 100% (40) | 53% (75) | 100% | 43% of 40 | 0% |

- careless: only presses Climb, never claims a level-up or changes anything.
- greedy: treasure first, no supplies, buys the best gear it can.
- careful: plays it safe, fills the bag with supplies, leaves at half oil.
- planner: reads the hint and sets up for each floor, tries the report's idea after a loss, and a new layout after two.

Not run in this pass: the fixed-setup check (node checks.js setups) and the timing check (node checks.js time).
