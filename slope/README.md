# Slope Cheat Menu

The Slope hack menu, packed into one paste-in script. A small floating panel gives you God Mode with fall restart, a speed slider, and a high-score editor without installing anything.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu`

| At a glance | |
|---|---|
| **1 guard** | collision death event blocked |
| **0.25×–3×** | game speed range |
| **999,999** | high score in one click |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

Open the Slope game page first, then run the menu from DevTools or the address bar.

1. Open the game page directly: <https://storage.y8.com/y8-studio/unity_webgl/Gani/slope_2026_v2/>.
2. On **y8.com** the game runs in a cross-origin `storage.y8.com` frame, so a snippet pasted on the y8.com page cannot reach it. Either use the direct link above, or click **Play** on y8.com, pick the `storage.y8.com` frame in the DevTools console context menu, and paste the menu there.
3. Use either option below. The menu reloads the page into a clean standalone game window with the panel in its top-right corner.

### Chrome DevTools

Press F12 → Console, paste this, press Enter. You can also paste the full [`cheat-menu.js`](cheat-menu.js).

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slope/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter.

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slope/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Wait for the game before running the menu.** If the console context cannot reach the game (for example you pasted on the y8.com page), the menu shows a short alert with the direct link instead of changing the page — open the direct game page (or pick the `storage.y8.com` frame in the DevTools console context menu), wait for the game to load, then run the command again. Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode (live toggle)

Red walls, obstacles and tunnels cannot end your run while it is on.

- The menu swallows the `collide death` event at the PlayMaker `Fsm.Event` level, so the EventManager never hears obstacle hits.
- Hit an obstacle and you bounce or slide along it instead of exploding; steer away to keep rolling.
- Roll off the track and the normal fall / game-over plays; the menu then presses **Again** for you as soon as the game-over screen is ready, so the run restarts from the start line using the game's own complete reset flow.
- Switch it off mid-run and normal deaths return immediately.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Drives Unity's virtual clock, so it works live, mid-run.

### 🏆 High Score Editor

One click sets the local `HighScoreSlope` record to **999,999** and reloads the game with it.

- Edits the game's own PlayerPrefs record in IndexedDB byte-for-byte (same typed format, other keys untouched) and creates the record if this profile has never saved.
- Your original save is backed up automatically before the first edit.
- **Quirk of this build:** the game shows no high-score value in its UI, and its next finished run overwrites the record with that run's score (it behaves like a per-session best that starts at 0 on every page load). The edit is real and survives reloads, but the leaderboard is not touched.

### ♻️ Restore Original Save

Puts your real save back exactly as it was before the edit.

- Uses the automatic backup taken before the save edit.

### 🔄 Reload Game

Restarts the rewritten game and re-applies the cheats.

- Keeps God Mode and speed; useful after a save edit or for a clean run.

### 🧹 Clean, Ad-Free Window

The loader skips the Y8 mini-SDK script the game injects, so the consent pop-up, "More Games" badge and interstitial ad overlays do not cover the canvas or the panel. The panel itself is draggable, minimisable, and your toggles are remembered between reloads. While you use the panel, the game's keyboard handlers are blocked so the ball does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** The guard is tied to the current Y8 build (`slope_2026_v2`, Unity 2022.3.62f3, wasm 26.5 MB, 65,685 functions). If Y8 publishes a new build, the function index and event names must be re-derived.
- **Falls restart the run.** Falling off plays the normal fall and game-over sequence (you will see the game-over screen for a moment, longer at low frame rates), then the menu's automatic Again press restarts from the start line and the run score / score-point count begins again from zero. Collisions never reset anything.
- **Obstacles are still solid.** God Mode stops the death, not the physics: a head-on hit can stop the ball against a wall; steer left/right to roll away.
- **High score is a local record only.** This Y8 build neither displays `HighScoreSlope` nor seeds it from storage at start-up, so the next finished run overwrites the edited value. The leaderboard and Y8 account are not touched.
- **Single-player scope.** The menu changes local client state only; online leaderboard entries already submitted are not touched.
- **Browser coverage.** Tested in Chromium (headless Chrome with software WebGL) through DevTools; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or type `javascript:` in the address bar and paste the loader command.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Why the direct link?** On y8.com the game is a cross-origin `storage.y8.com` iframe; JavaScript pasted on the y8.com page cannot reach it. Pasting on the y8.com page shows a short alert with the direct link instead of changing the page.
- **Fresh copy.** The loader pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Slope ↗](https://storage.y8.com/y8-studio/unity_webgl/Gani/slope_2026_v2/)

Slope hack menu · folder `slope/` · part of [Game Hack Menu](../README.md).
