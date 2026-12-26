# Run 3 Cheat Menu

The Run 3 hack menu, packed into one paste-in script. A small floating panel gives you God Mode with fall auto-rescue, a speed slider, and a restart button without installing anything.

`No extension` · `Chrome DevTools` · `Single-file menu` · `Official HTML5 beta`

| At a glance | |
|---|---|
| **1 guard** | airborne falls auto-rescued to spawn |
| **0.25×–3×** | game speed range |
| **1 click** | restart the current level |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

Open the official Run 3 page first, then run the menu from the DevTools console.

1. Open the official HTML5 beta by Player_03 directly: <https://player03.com/run/3/beta/>. It is a top-level page with no iframe, ads or login.
2. Press **F12** (or `Ctrl` + `Shift` + `J`) and open the **Console** tab.
3. Paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
   - If Chrome asks before letting you paste, type `allow pasting` in the console first.
4. The loader restarts Run 3 in a fresh embedded copy of the game on the same page (the old canvas is hidden) and puts the panel in the top-right corner.
5. Press **F5** to reload the original page = vanilla.

### Console loader

The loader is the full `cheat-menu.js`. To fetch this folder's copy from the repository instead, paste the matching command below:

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/run-3/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The page's Content-Security-Policy (`script-src 'self' 'unsafe-eval'`) blocks `javascript:` URLs in current Chrome, so the DevTools console above is the reliable path. If your browser allows it, the equivalent address-bar command is:

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/run-3/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Wait for the page to load before running the menu.** If the snippet is pasted somewhere that is not the Run 3 page, it shows a short alert with the game URL instead of changing the page. After the loader runs, the panel sits over a fresh copy of the game and the original copy stops running. Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Falling out of the tunnel can no longer kill your run while it is on.

- Each frame the menu watches the runner's out-of-bounds flag (`oob` / `oobTime`) and catches a real fall about 0.12 s in, well before the game's own death timer (about 0.8 s).
- Instead of the death and respawn sequence it calls the game's own respawn routine (`Tunnel.resetCharacter`), so the runner is put back at the level's spawn point and the run keeps going. The rescue counter goes up in the panel.
- Switch it off mid-run and falls kill you like normal again.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-run. The menu feeds the game's own frame clock (`new Date().getTime()` and frame timestamps) a virtual clock.
- While faster than 1× it widens the game's per-frame time clamp in proportion to the speed, so faster settings still work on slower machines; the original clamps come back at 1×.

### 🔄 Restart Level

Replays the game's own reset-to-spawn flow for the current level.

- Keeps God Mode and the speed setting; useful if you get stuck or want a clean attempt.
- In the tutorial this replays the tutorial's start state.

### 🖱️ Draggable Panel

Move the panel anywhere in the game area, minimise it to the title bar, and keep your God Mode / speed settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so the runner does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** The hooks target the official player03.com HTML5 beta, build `26461` (`Run3.js` 7,386,950 bytes, OpenFL / Lime Haxe→JS). They are found at runtime by class and field names (`DocumentClass.level`, `Runner.oob` / `oobTime`, `Tunnel.resetCharacter`). If the game is updated the panel reports starting/waiting status instead of pretending to work.
- **Falls still return you to spawn.** God Mode is an auto-rescue, not flight: when you slip out of the tunnel the runner is put back at the level's spawn point, the same place a normal death would send you — there is just no death and no respawn interruption. Progress inside the level restarts from that spawn point.
- **Start of the run only.** The menu restarts Run 3 into a fresh embedded copy of the same game when it is loaded (the original copy stops). Your save and settings in local storage are untouched.
- **Tutorial-tested.** The live verification (God Mode, Time Warp, Restart Level) ran in the tutorial level, which uses the same Tunnel and Runner classes as the rest of the game. Explore and Infinite levels were not played to the end here.
- **Time Warp and slow machines.** The test machine renders in software at 2–5 fps, where the game's default 0.15 s per-frame clamp caps the 1× baseline. Measured there: the virtual clock runs at exactly 1.000× / 2.000× / 3.000× real time, and the game's processed time per frame rises from about 0.14 s at 1× to 0.44 s at 2× and 0.73 s at 3×. On a normal 60 fps browser the frame delta stays far below the clamp, so 2× and 3× track the slider; exact 2.00× / 3.00× wall-clock speed on a normal GPU was not measured in this environment.
- **No save editor in this version.** Batteries, characters and level unlocks are not edited; only God Mode, speed and Restart are provided.
- **Single-player scope.** The menu changes local client state only; no online leaderboard or account is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome with software WebGL) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console.
- **CSP and the address bar.** The site sends `script-src 'self' 'unsafe-eval'`, which blocks `javascript:` URLs in current Chrome — paste in the console instead.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{god, speed}` in local storage under `__glc_run3_settings_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Run 3 ↗](https://player03.com/run/3/beta/)

Run 3 hack menu · folder `run-3/` · part of [Game Hack Menu](../README.md).
