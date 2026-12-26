# Chrome Dino Game Cheat Menu

The Chrome Dino hack menu, packed into one paste-in script. A small floating panel gives you God Mode that smashes obstacles on contact, a speed slider, a score editor and a restart button without installing anything.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu`

| At a glance | |
|---|---|
| **1 guard** | obstacles are removed on contact instead of crashing you |
| **0.25×–3×** | game speed range |
| **99,999** | score and high score in one click |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

The classic Chrome T-Rex runner is playable as a normal top-level page on GitHub Pages (a mirror of Chromium's offline dino easter egg), so no frame switching is needed.

1. Open <https://wayou.github.io/t-rex-runner/>.
2. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
3. The panel appears in the top-right corner. Press **Space** to start a run (or paste while one is already running).
4. Press **F5** to reload the original page = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/chrome-dino/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/chrome-dino/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Paste at the title screen or mid-run.** Both work: the menu latches onto the live `Runner.instance_` object. The score and "HI" digits are drawn at the top-right of the page, under the panel by default — drag the panel by its header (or minimise it) to watch them. Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Obstacles that hit the dino are smashed away on contact instead of ending the run.

- Replaces the live runner's `gameOver` handler: when the game detects a collision it removes that obstacle from the horizon and keeps the run going, so distance, speed and score keep counting. The hit counter goes up and a short toast confirms each smash.
- Switch it off mid-run and the original `gameOver` handler is restored: the next collision crashes the dino and shows the normal GAME OVER panel.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-run. The game computes its frame delta from `performance.now()`; the menu feeds that clock (and `Date`/`Date.now`) a virtual time source, so running speed, jumps, gravity, obstacles and score all speed up or slow down together.
- Turning it back to 1× puts the clock back in step with real time.

### 🏆 Set Score + High Score to 99,999

One click writes **99,999** into the live distance meter and the session high score ("HI").

- The score keeps counting up from there in normal play.

### 🧹 Clear Obstacles

Removes every obstacle currently on screen in one click.

- New obstacles appear again normally as the run continues.

### 🔄 Restart Run

Replays the game's own restart routine from the title screen, mid-run or from the crash screen.

- Keeps the panel, God Mode and speed settings; resets distance and speed for a fresh run.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so the dino does not jump by accident. The score digits are drawn under the panel's default top-right spot, so drag it aside to see them.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets `wayou.github.io/t-rex-runner` (`index.js`, Chromium's T-Rex runner extract with the global `Runner.instance_`). If the page or engine changes, the status line reports `Starting Chrome Dino...` instead of faking success.
- **No persistent high score.** The game code on this page has no local storage; the "HI" score lives for the session only. The score editor therefore edits the live distance/score and the session high score, not a saved record. (If the page is reloaded, the score starts from zero again.)
- **God Mode smashes obstacles.** The obstacle the dino touches is removed on contact rather than passed through; that is what keeps the run alive and the score flowing. It is tested by letting the dino run into real obstacles without jumping (hit counter rises, `crashed` stays false, run and score continue), and with God Mode off the same natural collision crashes the dino normally.
- **Speed slider applies to the whole simulation.** Because the game's frame clock is scaled, the difficulty ramp, night-mode trigger distance and jump timing scale with the speed as well.
- **Clear Obstacles does not pause spawning.** The horizon immediately spawns a fresh obstacle after the clear, so the screen refills as you run.
- **Score digits sit under the default panel position.** Drag the panel by its header or minimise it to watch the live score at the top-right.
- **Single-player scope.** The menu changes local client state only; no account, server or leaderboard is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{god, speed}` in local storage under `__glc_dino_settings_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Chrome Dino ↗](https://wayou.github.io/t-rex-runner/)

Chrome Dino hack menu · folder `chrome-dino/` · part of [Game Hack Menu](../README.md).
