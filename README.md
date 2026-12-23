# Lanternspire v0.2.1 (private test, floors 1 to 10)

The game after Lanternguard. Six heroes climb a tower where every floor is its own little world. You get them ready at camp, press Climb, and they find their own way. When they find the way up you choose: go up with what you have, or stay and clear the floor.

Plain files, no build step. Run any small web server in this folder and open it, for example `python -m http.server 8793 --bind 127.0.0.1`. The save stays in that browser, under `lanternspire2`.

| File | What it does |
|---|---|
| tower.js | Heroes, skills, gear, monsters, the ten worlds' rules, the floor maker |
| run.js | One climb, step by step: exploring, fights, big moves, the boss |
| camp.js | Levels, skills, shop, blessings, scouting, rewards, the report |
| words.js | Everything the party says |
| game.js | Joins rules and screen: camp, party strip, map, close-ups, saving |
| world.js | How the ten worlds look |
| view.js | 3D drawing (WebGL2) |
| title.js | The start screen and the whole tower |
| audio.js | All music and sound, played live |
| sprite.js, beasts.js, icons.js | Characters, monsters, pictures |
| checks.js | `node checks.js 10000`: every floor can be finished, same seed gives the same climb, nothing hangs |
| bots.js | `node bots.js 6 1`: bot players, to see how hard each floor is |

The logo is made in `../brand`. Fonts are Poppins (licence in `fonts/`).
