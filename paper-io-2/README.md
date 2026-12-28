# Paper.io 2 Local Helper Menu

A small paste-in helper panel for the CrazyGames browser version of Paper.io 2. It changes only what happens in your own browser tab: a local camera zoom (field-of-view), a local Hide HUD toggle and a Reload Game button.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `CrazyGames HTML5 build`

| At a glance | | | |
|---|---|---|---|
| **Helper Mode** | main switch — releases all local helpers when off | | |
| **0.5×–3×** | Camera zoom via the game's own camera FOV | | |
| **Hide HUD** | hides coins, stats, ranking, timer, banners | | |
| **Reset View** | back to 1× (natural FOV 35) | | |
| **Reload Game** | reloads the game frame to vanilla | | |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) | | |

> **Local-only, honestly labelled.** Paper.io 2 is an online multiplayer game and its simulation is server-side: territory, kills, coins and progression are decided by the game server. The page exposes only the app instance and the camera object, so this is a **local view helper** (camera zoom + local CSS HUD hiding) — it does not change your territory, speed, score, coins or anything on the server, and it gives no unfair gameplay advantage.

## How to run

1. Open Paper.io 2 on CrazyGames: <https://www.crazygames.com/game/paper-io-2> and accept the consent dialog if one appears.
2. Wait for the game to load, then open DevTools → **Console**.
3. In the **context dropdown** (top-left of the Console, usually `top`), select the frame **`paper-io-2.game-files.crazygames.com`** (`index.html`).
4. Paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) into that frame's Console and press **Enter**.
5. The game frame reloads in place (same URL/origin) and the panel appears top-right of the game area. Press **Play** to start a match; the status goes from `Armed` to `ACTIVE`.
6. **Reload Game** or **F5** on the portal returns to vanilla; paste again to reinstall.

> 💡 **Paste inside the game frame.** Paper.io 2 runs in a cross-origin `paper-io-2.game-files.crazygames.com` frame nested inside the CrazyGames wrapper. Pasting on the portal page or another page only shows an alert with the frame-selection instructions and changes nothing.

### Chrome DevTools

Paste this in the console (in the `paper-io-2.game-files.crazygames.com` frame's context), or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/paper-io-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The game runs in a cross-origin frame, so an address-bar `javascript:` command runs on the top CrazyGames page and shows the frame-selection alert. Use it only as a shortcut to the instructions; run the menu itself in the game frame's DevTools Console. (The automated tests used the DevTools Console loader; the address-bar route itself was not exercised.)

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/paper-io-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

## What the menu does

The panel is draggable and minimisable and fits the small game frame without scrolling. Your Helper Mode, zoom and Hide HUD settings are remembered between sessions.

### 🛡️ Helper Mode — main switch

Turns the menu's local helpers on or off.

- **ON:** the saved zoom and Hide HUD settings apply. Status shows `Armed - start a match (Play) to use the helpers.` in the menus and `ACTIVE - local view helper only; no gameplay/server edits.` during a match.
- **OFF:** the natural camera FOV is restored (`35`), the HUD-hiding style is removed and the zoom/HUD controls are disabled. Status shows `Off - natural camera FOV and HUD restored.`
- Turning Helper Mode back on re-applies your saved zoom and Hide HUD settings.

### 🔎 Camera Zoom (local FOV)

Change how far you see from **0.5× to 3×** with the slider or the **0.5× / 1× / 2× / 3×** chips, or press **Reset View (1×)**.

- It maps your chosen zoom onto the game's own camera `initFov` / `fov`: target FOV = native FOV ÷ zoom. The native FOV (`35`) is captured when first overridden and restored at 1×, Reset View or Helper OFF.
- Verified live: native `35` → **2× = 17.5**, **0.5× = 70**, slider **1.5× = 23.33**, **1× / Reset View = 35**; Helper OFF restored `35`, Helper ON re-applied `17.5`.
- This changes only your local camera view; the simulation is untouched.

### 👁️ Hide HUD

Hides the game's local HUD elements with a scoped CSS style: coins counter, stats/ranking panels, bonus timer, banners and wrappers.

- Verified live: ON hid all 21 sampled HUD nodes; OFF removed the style and showed them again; turning Helper Mode off also removes the style.
- It is a local CSS hide only — nothing is changed or disabled in the game.

### ♻️ Reload Game

Reloads the game frame (`location.reload()` inside the `paper-io-2.game-files.crazygames.com` frame) to the original vanilla game. The panel disappears (re-paste to reinstall); your settings are kept in local storage. In the live run the frame reloaded with no panel/runtime globals and the vanilla game booted again; re-pasting booted the panel with saved settings, and **F5** on the portal reloaded the vanilla frame too.

### 🖱️ Draggable Panel

Move the panel anywhere over the game area and minimise it to the title bar. The panel sits above the game canvas, and while you type in it the game's keyboard handlers are blocked so you do not trigger game controls by accident.

## Good to know

Scope, limits, and caveats for this helper.

### ⚠️ Limitations

- **Build-specific.** Targets the CrazyGames Paper.io 2 build 10 (`paper-io-2.game-files.crazygames.com/paper-io-2/10/index.html`, Three.js custom engine). The loader patches the anchor `const r2=new d2;var q=r2;` in the game's `index.js` to expose the app and camera; if the build changes so that anchor is missing or not unique, it alerts and leaves the page untouched. The official `paper-io.com` site is currently a marketing page and Poki's embed is a moved placeholder, so CrazyGames is the verified host.
- **Local-only by design (online game).** Paper.io 2's gameplay is server-authoritative. This menu only changes local camera FOV and local CSS HUD visibility. It does not edit territory, speed, score, coins, progression, the store or network traffic, and it does not give a gameplay advantage.
- **Paste inside the game frame.** The game runs in a cross-origin frame; pasting on the CrazyGames portal or any other page shows an alert with instructions and changes nothing. The frame reloads in place when the loader runs (same origin/URL), so the game restarts once.
- **Not covered by the live test.** The automated run verified loading through the real CrazyGames portal, the panel/UX, Helper OFF/ON, camera FOV zoom and restoration, Hide HUD styles, wrong-page alerts, Reload Game → vanilla, re-paste and F5 → vanilla, with 0 menu-caused console errors. It did **not** play a full match, death/Game Over, return-to-Home or score/progression flow; steering under a changed FOV and audio output/duplication were not exercised; persistence across a full browser restart, other CrazyGames builds/localizations, mobile/touch and real-GPU/60 fps were not tested.
- **Test environment notes.** The live test ran in headless Chromium (software WebGL, 1280×800) and blocked third-party ad/analytics networks for speed (the portal, CMP, CrazyGames SDK and live game file loaded normally). Under the headless compositor some transition screenshots lagged behind the state changes, so the recorded JSON state measurements rather than transition screenshots are the authoritative evidence. Third-party ad/analytics noise appeared on the portal page; none of it was caused by the menu.
- **Screenshots on the portal.** The CrazyGames portal itself is unchanged; the panel lives inside the game frame.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console in the `paper-io-2.game-files.crazygames.com` frame.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted. On the portal page it only reaches the top frame and shows the frame-selection alert.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{on, zoom, hideHud}` in local storage under `__glc_paper2_settings_v1`.
- **Vanilla button.** Click **Reload Game** or press **F5** on the portal to reload the original game frame without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Paper.io 2 on CrazyGames ↗](https://www.crazygames.com/game/paper-io-2)

Paper.io 2 local helper menu · folder `paper-io-2/` · part of [Game Hack Menu](../README.md).
