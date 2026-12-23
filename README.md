# Lanternspire, first playable test (v0.1.0)

A sequel to Lanternguard. Six heroes climb a tower, one floor at a time. You set them up at camp, press Climb, and watch them explore the floor on their own. Floors 1 to 10 are in, with the Wickwarden waiting on floor 10.

This is a private test build. It is not published anywhere.

## How to play it

The game is plain files. Any small local web server works. From inside this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/ in Chrome, Safari, Firefox or Edge. On a phone on the same Wi-Fi, open your computer's address on port 8000 instead.

Opening index.html straight from the folder (file://) also works in Chrome and Firefox, but a web server is the safer test.

The save lives only in that browser, under the name `lanternspire1`. Lanternguard's save is never read or changed.

## Check it in your browser

Open **http://localhost:8000/?test** (add `?test` to the address). The page plays floors 1 and 2 at high speed, loses floor 7 on purpose, checks that the menu and buttons fit the screen, reloads itself once to see the save come back, and then shows a list of PASS and FAIL lines. Your own save is copied first and put back at the end. Try it at full desktop size and in the phone sizes of the browser's device toolbar (390x844 and 360x640).

## Run the rule checks (Node 18 or newer)

```
node checks.js all        # everything below, and writes checks/results.md
node checks.js floors 5000
node checks.js same
node checks.js bots 40
node checks.js setups 12
node checks.js time
```

`checks/results.md` holds the last full run.

## What each file does

| File | What it does |
|---|---|
| index.html | The page: screens, styles, and the list of scripts (each with ?v=0.1.0). |
| tower.js | The rules of the tower: heroes, skills, gear, monsters, the ten floors, and the floor maker. Runs in Node too. |
| run.js | One climb of one floor, played out step by step: light and oil, exploring, choosing, fights, the report's facts. Runs in Node too. |
| camp.js | Camp: levels, skills, gear, the shop, the bag, standing orders, the end of a run, the report and its "Try this" idea. Runs in Node too. |
| words.js | What the heroes say, and why. |
| game.js | Joins the rules to the screen: start menu, camp, watching a climb, the report, saving. |
| view.js | The floor in 3D on WebGL2. Grown from Lanternguard's view.js. |
| title.js | The start screen: the night, the tower, the climb past the windows and back down to the party. |
| logo.js | Draws the Lanternspire logo from shapes. |
| audio.js | All music and sound, played live with Web Audio. The sound engine is Lanternguard's; the six songs are new. |
| sprite.js | Your finished characters, unchanged from the file you sent. |
| beasts.js | The two new monsters: the Lidjaw (a chest that bites) and the Wickwarden (the floor 10 keeper). |
| icons.js | Skill, gear and supply pictures. From Lanternguard's icons.js, with new ones for spoons, bells and supplies. |
| selftest.js | The in-browser check above. Does nothing unless the address has ?test. |
| checks.js | The Node checks: random floors, same seed, four bot players, fixed setups, timing. |
| checks/results.md | The numbers from the last full check run. |
| fonts/ | Poppins, from the Lanternguard repo, with its licence (OFL.txt). |

The Lanternguard repo was only copied from. Nothing in it was changed.

## What is in

- Camp before each floor, as one full-screen menu: claim level-ups, turn skills on and off for free, buy and equip gear, pack supplies into the bag, set the marching order and four standing orders. The tabs open one at a time over floors 1 to 5, each with one line saying what it is for.
- Each floor has its own reason, a true hint and an optional goal. Cleared floors can be played again.
- The party explores in the dark, walks in marching order, spreads out to fight, and says why when it makes a big choice ("I bet that key opens the stairs door. I bet a hundred.").
- Lantern oil is the clock. Less light means they see less, monsters hit harder, and chests give more.
- The report says what decided the run and offers one change to try with what you already own, with a "Do it" button. After a loss: Same floor again or New layout. After a win: Next floor in one tap.
- Levels stay after a lost run, and XP is shared. Each hero picks one of two paths at level 10.
- Start screen with the tower climb, lit windows for cleared floors, logo, and Continue, New climb (asks before erasing) and Songs.
- Six new songs: opening, camp, climbing (it builds with low oil and fights), the boss, floor cleared, and worn out.

## Changes I made beyond the handoff, and why

- **Joma carries the lantern.** The tank stands in front, so the light reaches the monsters first. If Joma sits down, the next hero picks it up.
- **Luka names the rooms** as the party walks in ("Welcome to the Book Fort! I named it."). It shows the handmade rooms and gives Luka his made-up rules without a wall of text.
- **Two new monsters**: the Lidjaw on the treasure floor (some chests bite, and the front hero opens them), and the Wickwarden on floor 10 (snuffs the light and calls moths). The other monsters come from Lanternguard's art.
- **Four standing orders**: where to go, heal below, head for the stairs at, and how to fight. Short enough to show on screen during a climb.
- **Floors 3 and 9 have a locked stair.** The key is always in a side room the party can reach.

## Not finished yet

- Only floors 1 to 10. No story scenes between floors.
- Optional goals pay gold, but nothing else uses them yet.
- No settings screen (volume, speed default, reduced motion).
- The hero lines are first drafts and repeat on long runs.
- Balance is first-pass. See the weak spots below.

## Next, once you say go

You asked for these after the first pass was built. None of them is in this build yet:

- Floor 10 built by hand instead of from random rooms.
- One empty handmade story room on the way to the stairs on every normal floor.
- One slot per floor for a special rule (flooded, dark and so on). Floors already have one rule each, but it isn't a separate slot yet.
- No limited bag and no marching order: the party lines itself up.
- Camp sets everything up by default, and anything you change by hand stays locked.
- Pause the run and stop all sound when the tab is hidden or the browser is minimized, with a paused screen and a Continue button.

The bag and the marching order are still in this build, and the bot results below were measured with them.

## Tested, and not tested

What was checked, and how, is in the report that came with this folder and in checks/results.md. The short version of what was **not** checked:

- **No real browser.** The build machine could not run a real browser, so I never saw the game on screen. I played it through in jsdom (a browser made of code) at 390x844, 360x640 and 1280x800 with stand-ins for WebGL and audio: wins, a loss, Next floor, every camp tab, reopening from the save, no console errors. That catches broken code, not broken pictures. The shaders, the 3D floors, how text fits on a phone, touch dragging and pinch zoom, and the frame rate are all untested. The `?test` page checks the layout and the frame rate in your browser.
- **Music and sound were never heard.** The note lengths and song lengths were checked in code only.
- **Pictures were checked only as still images** rendered in Node: the logo, start screen frames, icons and the two new monsters.

## Weakest parts

1. Some layouts are much harder than others. The bots that never try a new layout can lose the same layout many times in a row. A real player would press New layout.
2. Floors 4 (water) and 7 (Husks) are the hardest middle floors, and floor 10 is a real wall. This matches the handoff, but the swings are big.
3. Gold piles up after floor 8, because by then the party owns most of the gear.
4. Setup choices make a difference of a few points on most floors and a big one on floors 4, 8 and 10. Some floors could use a sharper reason to change the setup.
