# Lanternspire v1.1.0 (private test, all 100 floors)

The game after Lanternguard. Six heroes climb a tower where every floor is its own little world. You get them ready at camp, press Climb, and they find their own way. When they find the way up you choose: go up with what you have, or stay and clear the floor.

Plain files, no build step. Run any small web server in this folder and open it, for example `python -m http.server 8793 --bind 127.0.0.1`. The save stays in that browser, under `lanternspire2`.

| File | What it does |
|---|---|
| tower.js, data.js, scales.js | Heroes, skills, gear, monsters and the rules of all 100 floors. scales.js is measured by tune.js |
| run.js, power.js | One climb, step by step. power.js is what every skill, item, blessing and monster does |
| fancy.js | Hats, capes, lantern colours, feasts, the curtain, and changing Rare items |
| camp.js | Levels, paths, shop, Wick's bench, blessings, scouting, rewards, the report |
| words.js, words2.js | Everything the party says |
| story.js, story2.js, film.js | The cutscenes, from the first page to the ending |
| game.js, campui.js | Joins rules and screen: party strip, map, close-ups, saving. campui.js is the camp |
| world.js, world2.js, view.js | How the worlds look, and the 3D drawing (WebGL2) |
| title.js | The start screen and the whole tower |
| audio.js | All music and sound, played live |
| sprite.js, beasts.js, beasts2.js, icons.js, icons2.js | Characters, monsters, pictures |
| checks.js | `node checks.js 4000`: every floor can be finished, same seed gives the same climb, nothing hangs |
| tune.js | `node tune.js 10 100`: bots climb the tower and set how tough each floor is (half an hour) |
| balance.js, bots.js | What each skill, blessing and item is worth, and how hard floors 1 to 10 are |

The logo is made in `../brand`. Fonts are Poppins (licence in `fonts/`).
