# Fireboy and Watergirl Cheat Menu

The Fireboy and Watergirl hack menu, packed into one paste-in script. A small floating panel gives you God Mode against lethal liquids, a speed slider, a level unlocker, level finish/restart buttons without installing anything.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu`

| At a glance | |
|---|---|
| **1 guard** | lethal liquids can't kill either character |
| **0.25×–3×** | game speed range |
| **3 stars** | every level unlocked with a 3-star result |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

The HTML5 build of Fireboy and Watergirl 1: The Forest Temple runs as a normal top-level page on GameDistribution's host, so no frame switching is needed.

1. Open the playable game page directly: <https://html5.gamedistribution.com/rvvASMiM/a55c9cc9c21e4fc683c8c6857f3d0c75/index.html>.
2. Click **PLAY** on the Agame splash screen. If a video ad plays, skip it or let it finish; if a cookie **Consent** dialog covers the page, click **Consent**. Click **PLAY** on the game's title screen to start Level 1.
3. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
4. The panel appears in the top-right corner. You can paste at the splash or title screen too — the panel shows `Armed` until a level is up.
5. Press **F5** to reload the original page = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/fireboy-and-watergirl/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/fireboy-and-watergirl/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Paste on the direct game page.** The splash/ad wrapper is part of the page; the panel sits above it and connects when a level starts. If the snippet is pasted on another page, it shows a short alert with the exact game URL. Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Water, lava and green goo can no longer kill Fireboy or Watergirl while it is on.

- The menu replaces the live characters' `kill` handler — the function the game's liquid sensor calls when Fireboy touches water, Watergirl touches lava, or either touches goo. Touching a lethal liquid does nothing; the characters keep running and stay visible, and the blocked counter goes up.
- Works on newly started levels too: the menu re-hooks the fresh characters each time a level loads or restarts.
- Switch it off and the original handler is restored: the next lethal touch plays the death animation and shows the normal **GAME OVER** screen.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-run. The game's frame clock (browser frame timestamps that Phaser turns into frame deltas, plus `performance.now` / `Date`) is fed a virtual time source, so movement, physics, timers and animations all speed up or slow down together. At 1× the clock matches real time again.

### 🔓 Unlock All Levels (3 Stars Each)

One click marks every level of every temple as completed with a 3-star result.

- Uses the game's own progress model (`game.progress`): every level gets a best result of 3 stars with zero time, then the game's own `process()` rebuilds the star totals, level unlock states and saves to local storage (`fb-forest:progress`).
- Your original save keys are backed up automatically before the first edit (stored under `__glc_fbwg_backup_v1`).
- Only level results/unlocks are edited; the diamond collection counter is left as it was.

### ♻️ Restore Original Save

Writes the backup save keys back (`fb-forest:progress` and `fb-forest-dprog`) and reloads the page so the game loads them.

- The panel disappears after the reload; paste the menu again if you want it back.

### 🏁 Finish Level

Records the current level as finished with your current diamonds and time and opens the game's success screen (Next Level / Retry).

### 🔄 Restart Level

Runs the game's own retry flow for the current level.

- Keeps the panel, God Mode and speed setting; if you are on the GAME OVER screen it uses that screen's own Retry action.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so the characters do not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets the GameDistribution HTML5 build of Fireboy & Watergirl 1: The Forest Temple (`fireboy-and-watergirl-forest-temple.min.js`, Phaser 2 + Box2D, saves in `fb-forest:progress` / `fb-forest-dprog`). Other portals ship other builds; if Phaser or the level state is missing, the status line reports waiting/armed instead of faking success.
- **Splash, ads and consent.** The page shows an Agame splash with **PLAY**, may play a video ad (skippable) and may show a cookie consent dialog (click **Consent**). The menu works while those are on screen; it only becomes `ACTIVE` once a level is running. A short ad can also play on the GAME OVER screen before Retry responds.
- **How God Mode was verified.** The live test called `liquidTouched(5)` (water on Fireboy), `liquidTouched(6)` (lava on Watergirl) and `liquidTouched(7)` (goo on both) — the exact calls the liquid sensor callback makes — with God Mode on (all four blocked, both characters alive, level kept running) and off (Fireboy's death animation played and the game entered its GAME OVER screen). Walking a character into a pool with the arrow keys was not driven end-to-end in the automated test.
- **Pits and crushing are not covered.** Death in this game comes from liquids; other hazards (if any in later levels) were not part of the tested scope.
- **Time Warp on slow machines.** The test machine renders in software at about 2–4 fps. In one run the summed game-time per real second measured **0.999 / 1.949 / 3.042 / 1.000** at 1× / 2× / 3× / back to 1×; a noisier run measured 0.91 / 1.70 / 2.26 / 0.74. Exact 2.00× / 3.00× wall-clock speed on a normal 60 fps GPU was not measured in this environment.
- **Unlock is a results edit.** It writes 3-star best results through the game's progress model; it does not touch the separate diamond-collection counter, and the timer shown in-game keeps counting normally.
- **Reload-based restore.** Restore Original Save writes the backup and reloads the page, so the panel goes away until you paste it again (F5 also returns vanilla).
- **Game's own console noise.** During state transitions the game itself logs two messages in this build (`Error pausing clock ...` from its clock class and a `"[object Object]" is not valid JSON` page error that also appears during a plain load without the menu). The menu produced no console or page errors of its own while active.
- **Single-player scope.** The menu changes local client state only; no account, server or leaderboard is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome with software WebGL) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings keys.** The panel saves `{god, speed}` under `__glc_fbwg_settings_v1`; the save backup lives under `__glc_fbwg_backup_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Fireboy and Watergirl ↗](https://html5.gamedistribution.com/rvvASMiM/a55c9cc9c21e4fc683c8c6857f3d0c75/index.html)

Fireboy and Watergirl hack menu · folder `fireboy-and-watergirl/` · part of [Game Hack Menu](../README.md).
