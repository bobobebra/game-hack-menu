# Agar.io Local Helper Menu

A paste-in helper panel for Agar.io. It drives the game's own camera, display and input functions from your browser tab: a real camera zoom, a few display toggles, and Split/Eject macro buttons.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Local-only (online game)`

| At a glance | | |
|---|---|---|
| **0.25×–3×** | camera zoom via `core.playerZoom` | |
| **4 toggles** | dark theme · show mass · greyscale · hide minimap | |
| **2 macros** | Split (Space) · Eject (W) | |
| **1 switch** | Local Helper Mode wraps/restores 7 `core` calls | |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) | |

Everything runs locally in the page. No account, server, or external save service is involved.

> **Local-only, honestly labelled.** Agar.io runs on a remote arena server: your mass, size, eating, XP, coins and leaderboard are decided there. This menu is a **local camera / display / input helper**. It does **not** change your mass, size, XP, coins, or anything on the server — there is no god mode, no instant mass, and no speed hack.

## How to run

1. Open <https://agar.io/> in a normal desktop browser. Dismiss the privacy dialog(s) with real clicks (**Do not consent**, then **Disagree** if the second dialog appears), optionally type a nickname and click **Play**, and wait for your cell to spawn.
   - In an automated/headless browser the site's CDN may return `403 ERROR / Request blocked` for the default headless User-Agent; a normal desktop Chrome is fine.
2. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab (context: `top` — there is no game iframe), paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
3. The panel appears in the top-right corner. Press **F5** (or **Reload Page**) to load the untouched page again = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/agar-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/agar-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Paste before or after you spawn.** The panel works in the start menu too, but the final live evidence was recorded by pasting after the cell spawned. Wait for your cell (it can take 10–60 s in a headless browser, much faster normally) before using the zoom and display controls.

## What the menu does

The panel is draggable and minimisable, and your helper/zoom/display settings are remembered.

### 🎛️ Local Helper Mode — main switch

The main switch turns the menu's helpers on or off.

- **On:** wraps seven `window.core` methods with pass-through wrappers (saving the exact originals) and applies your zoom and display settings. Status shows `ACTIVE - helper ON, 7/7 core methods wrapped...`.
- **Off:** neutralises the helper's zoom and display changes, restores the **exact** original `core` functions, and disables the zoom/macro/toggle controls. Status shows `Off - helpers paused; original core functions restored.`
- Turning it back **On** re-wraps the methods and re-applies your saved settings.

### 🔍 Camera Zoom

Drive the same `core.playerZoom(delta)` function the game's mouse wheel uses.

- **Slider** (0.25×–3×), quick chips (**0.5×, 1×, 2×, 3×**), and **Zoom In / Zoom Out / Reset Zoom** buttons.
- The displayed `N.NN×` is a **nominal** factor calibrated from live play: **2× = `playerZoom(-30)`** (measured ≈2× zoom-in), **1× = neutral**. Calls are sent in safe chunks of at most ±30 (for example 1×→3× sends `-30, -18`).
- **Reset Zoom** sends the inverse of the tracked offset to return to neutral.

### 🎨 Display toggles

Each calls the game's own `core` setter. Only options visually confirmed in the real game are included:

- **Dark theme** — `core.setDarkTheme(true/false)`
- **Show mass** — `core.setShowMass(true/false)` (your mass number appears under your cell)
- **Greyscale colours** — `core.setColors(false/true)` (plain cells/food turn grey; skins keep their art)
- **Hide minimap** — `core.setMinimap(false/true)`

### ⚡ Input macros

- **Split (Space)** — calls `core.split()`, the same entry point as pressing Space.
- **Eject (W)** — calls `core.eject()`, the same entry point as pressing W.
- The server still decides whether a split/eject is legal; the macro only sends the normal game intent.

### ♻️ Reload Page

Reloads agar.io. The panel must be pasted again after the reload.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so your cell does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Local-only by design.** Agar.io is server-authoritative and exposes no JS player/entity object — the simulation lives in a WebAssembly module. So there is **no god mode, instant mass, eat-anyone, XP/coin editor or speed hack** here; the menu only changes camera, display and input calls in your tab.
- **Zoom is nominal.** `N.NN×` is calibrated from `playerZoom(-30)` ≈ 2× and `playerZoom(+30)` back to neutral. The real camera may clamp differently at extreme cell sizes or after respawn; use **Reset Zoom** if in doubt.
- **Macros are normal game intents.** Split/Eject can be refused (for example, too small) or throttled by the server. A later live screenshot shows the player split into 3 cells, but exact split/eject timing was not isolated in the automated run.
- **Hide minimap visual proof.** The final run verified the `setMinimap(false)` call/state; the visual before/after screenshots come from the earlier recon experiment (minimap box hidden vs shown, partly under the site's ad).
- **Zoom visual proof.** Only 2× and back to 1× were screenshotted in the final run (the 2× frame visibly doubles the view — 99.85% of game-region pixels changed). Other factors were verified by their `playerZoom` calls and displayed value.
- **Build-specific.** Verified on the agar.io build with config v15/10939 and client log `3.07.02-RC-B2BF` (`agario.core.wasm` 312,697 bytes). If Miniclip ships a new client, the status line reports which core methods are missing instead of faking success.
- **Ads and consent are site content.** The menu does not hide or alter them. Dismiss the privacy dialog(s) with real clicks before Play; ad banners can overlap the bottom corners of the arena.
- **Panel covers the leaderboard while expanded.** It sits top-right at 1280×800 (300×765, all controls in view); drag it or minimise it.
- **Site error noise.** Reload/F5 can trigger two site-owned `Synchronous XHR in page dismissal` page errors from the site's tracker (`goliath.bi.miniclippt.com`) plus ad/unload console warnings. In the in-match test window the menu caused **0** JS errors and **0** page errors.
- **Test setup.** Live evidence is one headless Chromium/SwiftShader session at 1280×800 with a desktop user agent, guest FFA play. Non-FFA modes, signed-in accounts, real-GPU/60 fps, mobile and other browsers are unverified.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{god, speed, dark, showMass, noColors, hideMinimap}` in local storage under `__glc_agar_settings_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Agar.io ↗](https://agar.io/)

Agar.io local helper menu · folder `agar-io/` · part of [Game Hack Menu](../README.md).
