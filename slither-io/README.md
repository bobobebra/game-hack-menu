# Slither.io Local Helper Menu

A small paste-in helper panel for Slither.io. It changes only what happens in your own browser tab: a local camera zoom and a boost toggle built on the game's own accelerate flag.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Local-only (online game)`

| At a glance | |
|---|---|
| **0.25×–3×** | local camera zoom |
| **1 button** | boost toggle |
| **0 edits** | your mass and stats stay server-side |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

> **Local-only, honestly labelled.** Slither.io is an online multiplayer game with a server-authoritative simulation: your mass, speed and death are decided on the server, and the page exposes only your own snake object and a few client helpers. This menu is therefore a **local helper** (camera zoom + boost macro), not a god mode — it cannot change your mass, size, speed or survival on the server.

## How to run

1. Open <https://slither.io/> in desktop Chrome. (In some automated/headless setups the site's CDN turns away non-desktop user agents with a 403; a normal desktop browser is fine.)
2. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**. Pasting at the menu or during a match both work.
3. The panel appears in the top-right corner. Type a nickname and click **Play** (or **Play Again**) to enter a match; the status flips from `Armed` to `ACTIVE`.
4. Press **F5** to reload the original page = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slither-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slither-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Reload after death is not needed.** The panel stays in the page when you die; click **Play Again** and it re-arms automatically. Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your settings are remembered.

### 🧭 Local Helper Mode — Live toggle

The main switch turns the menu's local helpers on or off.

- **On:** camera zoom and the boost toggle are active. Status says `ACTIVE` once your snake is in a match.
- **Off:** the menu releases everything — the render scale is handed straight back to the game's own value and boost is released. Status shows `Off - local helpers released (vanilla view & boost)`.

### 🔍 Camera Zoom

Change your local view zoom from 0.25× to 3× with a slider or quick chips (0.5×, 1×, 2×, 3×).

- While zoom is not 1× the menu keeps the game's render scale (`gsc`) at your chosen multiple of its natural size-based value, so the view zooms in or out on your screen only.
- At **1×** the menu sets the scale back to the game's own natural value immediately, and stops overriding it.
- This is a view change only — the game clock and simulation are untouched, and other players see their own view.

### 🚀 Boost (Toggle)

One button holds the game's own accelerate flag on.

- Uses the same `setAcceleration` call the game makes when you hold the mouse button or Space, so normal boost rules apply: it burns mass and the server decides the result.
- The button label shows the game's live boost state (`Boost: ON/OFF`), and the helper releases boost when you turn Helper Mode off or your snake dies.

### ♻️ Reload Page

Reloads slither.io. The panel must be pasted again after the reload.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your `helper on` / `zoom` settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so your snake does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Local-only by design.** Slither.io runs its simulation on the server; the page exposes only your own snake (`window.slither`) and client helpers. There is no local mass/size/speed/health value to cheat, so this menu gives you a local camera zoom and a boost toggle only. Labels and docs say so everywhere.
- **Zoom is a visual advantage, not a server change.** A wider view lets you see more of the arena on your screen; your snake, mass and speed on the server are unchanged. Use it fairly.
- **Boost is the normal boost.** It consumes mass and can be punished by the server like any boost; the toggle simply holds the same flag that holding the mouse button does.
- **Build-specific.** Targets slither.io build `s/game1107249518.js` (globals `slither`, `gsc`, `sgsc`, `setAcceleration`). If the site updates its client bundle, the zoom override or boost call may need re-checking; the panel reports waiting/armed states rather than faking success.
- **Desktop user agent.** In the headless test environment the site's CDN returned 403 for a default headless user agent, so the test used a normal desktop Chrome user agent. A regular desktop browser is fine.
- **Test steering.** During the automated in-match check the snake was kept circling with a synthetic mouse-move loop so it would not swim off while the zoom and boost checks ran (each check takes a fraction of a second). Normal play needs no such loop.
- **Console noise from the site.** Before the menu is pasted (and after F5 back to vanilla) the page logs a few IPv6 WebSocket connection errors for its telemetry/ads in this headless environment; while the panel was active it produced **zero** console or page errors of its own.
- **Single-tab scope.** The menu changes local client state in your tab only; no account is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{on, zoom}` in local storage under `__glc_slither_settings_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Slither.io ↗](https://slither.io/)

Slither.io helper menu · folder `slither-io/` · part of [Game Hack Menu](../README.md).
