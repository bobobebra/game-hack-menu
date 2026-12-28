# Geometry Dash Lite Hack Menu

The Geometry Dash Lite hack menu, packed into one paste-in script. A small floating panel gives you God Mode, a speed slider, and save tools without installing anything.

**At a glance:** No extension · Chrome DevTools · Address bar `javascript:` · Single-file menu · Game folder `geometry-dash-lite/`

| At a glance | |
| --- | --- |
| **1 guard** | hazard fail routine |
| **0.25×–3×** | game speed range |
| **1 click** | unlock everything |
| **1 file** | `cheat-menu.js` |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

Load Geometry Dash Lite first, then run the menu from DevTools or the address bar.

1. Open <https://geometrylitepc.net/>.
2. Click **Consent** if the cookie dialog appears.
3. Click **Play now** and wait for the game to finish loading.
4. Use either option below. The menu restarts the game frame with the panel in its top-right corner.

### Chrome DevTools

Press F12 → Console, paste this, press Enter. You can also paste the full `cheat-menu.js`.

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/geometry-dash-lite/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter.

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/geometry-dash-lite/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Wait for the game before running the menu.** If the game frame is not loaded yet, the menu shows a short alert asking you to click **Play now**; click it, wait for the game, then run the menu again. Press **F5** at any time to return to vanilla.

## Features

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Spikes, spike fields, and blocks cannot kill you while it is on.

- Guards the game-over event routine in memory while the switch is on.
- Switch it off mid-level and normal deaths return immediately.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-level.

### 🔓 Unlock Everything + Max Stats

One click rewrites your save and reloads the game with everything unlocked.

- Sets every level to **100%**, unlocks all icons and characters, completes all achievements, and maxes your stars and stats.
- Your original save is backed up automatically before the first edit.

### ♻️ Restore Original Save

Puts your real save back exactly as it was before the unlock.

- Uses the automatic backup taken before the save edit.

### 🔄 Reload Game

Restarts the game frame and re-applies the cheats.

- Useful after a save edit or when you want a clean run.

### 🖱️ Draggable Panel

Move the panel anywhere in the game area, minimise it to the title bar, and keep your settings between reloads. While you type or click inside the panel, the game's keyboard handlers are blocked so the game does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### Limitations

- **Build-specific.** God Mode is tied to the current Geometry Dash Lite web build. If the site updates the game, the patch may need to be re-derived.
- **Load order matters.** Click **Play now** and let the game load before running the menu.
- **Single-player scope.** The menu changes local client state only; no online leaderboards or accounts are modified.
- **Browser coverage.** Aimed at Chromium-based browsers (Chrome, Edge, Brave) through DevTools or the address bar.

### Notes

- **No extension.** Run it from the DevTools Console, or type `javascript:` in the address bar and paste the loader command.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The README loader pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Source.** This menu comes from the separate [geometry-dash-lite-hack-menu](https://github.com/bobobebra/geometry-dash-lite-hack-menu) repository and is kept here unchanged.

## Links

- [cheat-menu.js](cheat-menu.js)
- [run instructions](../README.md)
- [Open Geometry Dash Lite](https://geometrylitepc.net/)

Part of [Game Hack Menu](../README.md).
