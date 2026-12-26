# Drift Boss Cheat Menu

The Drift Boss hack menu, packed into one paste-in script. A small floating panel gives you God Mode with fall rescue, a speed slider, a live score editor and a restart button without installing anything.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu`

| At a glance | |
|---|---|
| **1 guard** | Game Over intercepted, car rescued to a safe platform |
| **0.25×–3×** | game speed range |
| **100,000** | run score in one click |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

Drift Boss runs as a direct top-level page on Y8's storage host, so no iframe switching is needed.

1. Open the playable game page directly: <https://storage.y8.com/y8-studio/html5/common/drift_boss_v3/?key=8465263&value=238115>.
2. Wait 10–25 seconds for the menu to load. If the Y8 **Consent** dialog appears, click **Consent** (it blocks clicks until dismissed).
3. Click the blue **Play** triangle and get into a run through the tutorial/booster screens until the car is driving on the track.
4. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
5. The panel appears in the top-right corner. In the menu or tutorial it shows `Armed - waiting for a run to start`; it switches to `ACTIVE` as soon as a run is live, so you can also paste it earlier and wait.
6. Press **F5** to reload the original page = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/drift-boss/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/drift-boss/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Wait for the game page before running the menu.** If the snippet is pasted on another page, it shows a short alert with the game URL instead of changing the page. Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Falls that would end your run are turned into rescues while it is on.

- Wraps the game's own `ig.game.goToLevel` and swallows the `GameOver` transition: instead of showing GAME OVER, it resets the game-over timer and calls the game's own `moveCarToSafePlatform()` so the car is put back on the nearest safe platform. Your run score is preserved and the rescue counter goes up.
- Switch it off mid-run and the original `goToLevel` is restored immediately: the next fall shows the normal GAME OVER screen.
- Panel clicks are filtered out of the game's focus handler, so pressing buttons in the panel does not pause the game loop.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-run. Scales the car's physics speed (`carSkeleton.speed` / `maxSpeed`) together with the Impact engine clock (`ig.Timer.timeScale` / `maxStep`), and puts every original value back exactly at 1×.

### 🏆 Set Score to 100000

One click writes **100000** into the live run score after the car crosses the START line.

- The HUD updates immediately and keeps counting up from there as you drive.
- It edits the current run's score (`ig.game.lastScore`), not a saved best-score record.

### 🔄 Restart Run

Replays the game's own in-game level reload (`goToLevel('Gameplay')`).

- Keeps the panel, God Mode, speed setting and rescue counter; the run score resets for the new attempt.
- The intro animation replays — tap **SKIP ANIMATION** if it appears.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so the car does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets the genuine MarketJS Drift Boss `1.0.1-dailyreward` HTML5 leaf on Y8 (`game.js` 5,106,553 bytes, Impact + BabylonJS/CannonJS engine). If the game updates, the status line reports waiting/armed instead of faking success, but hook points may need re-checking.
- **Slow first load.** The game takes 10–25 seconds to reach its menu on the test machine, and the Y8 consent dialog is intermittent; dismiss it with **Consent** if clicks do nothing.
- **God Mode is a rescue, not flight.** When the game's own fall branch calls `goToLevel('GameOver')`, the car is put back on the nearest safe platform (in testing, a flat platform slightly behind the fall point). The run and score survive, but forward progress can be lost. The built-in booster-2 insurance was not active in these runs.
- **Fall test was induced.** The fall was triggered through the game's real death branch (the live chassis was moved below the last platform and `gameOverTimer` shortened so the game's own update called `goToLevel('GameOver')`), not by driving off the track in real time on the slow software-rendered test machine. With God Mode off the same branch produced the normal GAME OVER screen.
- **Normal tutorial flow not played end-to-end.** Verification went Play → Tutorial → `ig.game.goToLevel('Gameplay')` → real click on **SKIP ANIMATION**. Playing the tutorial and booster-select screens normally should work the same way, but was not traversed here.
- **Time Warp on slow machines.** The test machine rendered at about 2–7 fps. Measured there, car forward displacement per wall-second was **1.90×** at 2×, **2.89×** at 3× and **0.485×** at 0.5× versus 1×, and returning to 1× restored every field exactly. Engine-clock per-wall ratios were frame-rate bound and are not clean multiples; exact steady-state 2.00× / 3.00× on a normal 60 fps GPU was not measured in this environment.
- **No save editor in this version.** Coins, cars and best-score records are not edited; the menu provides God Mode, Time Warp, run score and Restart Run. The game's save key (`y8-drift-boss-game-advanced-v1.0.1-dailyreward`) is documented in the engineering notes for a future version.
- **Baseline Y8 console noise.** Before the menu is pasted (and again after F5 back to vanilla), the Y8 page logs its own errors in the headless test environment (a Y8 login callback null, unload policy, SDK state mismatch). While the panel was active there were zero console or page errors and no pause/resume loops.
- **Single-player scope.** The menu changes local client state only; no account, server or leaderboard is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome with software WebGL) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{god, speed}` in local storage under `__glc_driftboss_settings_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Drift Boss ↗](https://storage.y8.com/y8-studio/html5/common/drift_boss_v3/?key=8465263&value=238115)

Drift Boss hack menu · folder `drift-boss/` · part of [Game Hack Menu](../README.md).
