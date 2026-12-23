# Lanternspire

![The Lanternspire logo: a tall figure and five small heroes walking to a tower with a lantern at the top](shots/logo.jpg)

A hundred floors. And every floor is a world.

**Play it: [tycj.dev/lanternspire](https://tycj.dev/lanternspire/)**. Free, no sign-up, nothing to install. Works on phones too.

**Watch the [trailer](https://youtu.be/-Y8Xi1Xd5ug)** (1:48).

> **Spoiler warning:** the whole story is in this code, including the ending. If you want to find out what's at the top, play first and stay out of `story.js`, `story2.js`, `words.js` and `words2.js`.

## How it plays

| Every floor is a world | They do the climbing |
|---|---|
| ![Six heroes walking through a forest of glowing blue trees](shots/world.jpg) | ![Luka swinging a giant bell in a fight on a floating island](shots/fight.jpg) |
| Windmills, a river of soup, northern lights, a night fair. Boss floors stay the same; the rest are laid out fresh. | You get six heroes ready at camp. Then they find their own way, and you decide when to go up and when to stay for one more chest. |

It's a party RPG: a small team that levels up together and collects skills, gear, blessings and hats. It continues the story of [Lanternguard](https://github.com/tycjdev/lanternguard).

## How it's built

Plain JavaScript with no libraries and no build step. The page loads its scripts, one logo and a font.

| File | What it does |
|---|---|
| `tower.js`, `data.js`, `scales.js` | Heroes, skills, gear, monsters and the rules of all 100 floors. `scales.js` holds how tough each floor is, measured by `tune.js` |
| `run.js`, `power.js` | One climb, step by step. `power.js` is what every skill, item, blessing and monster does |
| `camp.js`, `fancy.js` | Levels, paths, shop, upgrades, blessings, scouting, hats and capes |
| `game.js`, `campui.js` | Joins the rules to the screen: party strip, map, close-ups, saving, and the camp |
| `world.js`, `world2.js`, `view.js` | How the worlds look, and the 3D drawing in WebGL2 |
| `title.js` | The start screen and the whole tower |
| `sprite.js`, `beasts.js`, `beasts2.js`, `icons.js`, `icons2.js` | Characters, monsters and small pictures, all drawn by code |
| `audio.js` | Plays all music and sound live with Web Audio. There are no sound files |
| `film.js`, `story.js`, `story2.js` | The cutscenes (spoilers) |
| `words.js`, `words2.js` | Everything the party says (spoilers) |
| `checks.js`, `tune.js`, `balance.js`, `bots.js` | Computer players that test the game |

A few choices worth a look:

- **Rules and drawing are separate.** The same climb runs in the page, or thousands of times in Node without a screen.
- **The difficulty is measured.** Computer players climb the tower over and over, and the results set how tough each floor is.
- **Climbs are repeatable.** The random numbers start from a **seed**, a starting number, so the same seed and the same party give the same climb.
- **It costs almost nothing to host.** It's a folder of plain files. Progress is saved in your browser only.

## Run it yourself

```
python -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000.

To check that every floor can be finished after changing a rule (needs Node):

```
node checks.js 300
```

## How it was made

I came up with the idea and the design, played it, and kept asking for changes. AI tools helped turn that into code, art, music and story. There's more on the blog: [I Was a Gamer Kid. Now I Can Make the Games.](https://tycj.dev/blog/i-was-a-gamer-kid-now-i-make-games/)

## Licence

The code is [MIT](LICENSE). The name, logo, characters, worlds, pictures, music and story are not: see [ASSETS.md](ASSETS.md).

More projects and plain-language explainers: [tycj.dev](https://tycj.dev) and [YouTube](https://www.youtube.com/@tycjdev).
