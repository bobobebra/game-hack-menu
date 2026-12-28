# Stickman Hook Cheat Menu

A paste-in cheat panel for the Poki HTML5 build of Stickman Hook. It adds a God Mode auto-rescue hook, game-speed Time Warp, level select, a Complete Level button, Unlock All Skins and a Reload Page button.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Poki HTML5 build`

| At a glance | | | |
|---|---|---|---|
| **God Mode** | auto-rescue hook when you fall | | |
| **0.5×–3×** | Time Warp game speed | | |
| **Level Select** | jump to any level number | | |
| **Complete Level** | game's own level-complete routine | | |
| **Unlock All Skins** | all 84 skins in this build | | |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) | | |

The menu runs locally in your browser and changes only local client-side game state and save data. The game's own normal code (and its Poki/first-party analytics calls, where wired) still runs; nothing is sent by the menu itself.

## How to run

1. Open Stickman Hook on Poki: <https://poki.com/en/g/stickman-hook> and dismiss any privacy/consent dialog.
   - The game runs in a cross-origin frame (`*.gdn.poki.com`). Open DevTools → **Console**, and in the **context dropdown** (top-left of the Console) pick the frame ending in `gdn.poki.com` with `index.html` in its URL. Pasting on the `poki.com` top page shows an alert with these instructions.
2. Paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) into that frame's Console and press **Enter**.
3. The loader fetches the page and `bundle.js`, adds two tiny hooks to expose the game instance and skin list, and rebuilds the game frame as a self-contained same-origin copy with the panel attached. The panel appears top-right.
4. Play normally. Press **F5** on the Poki page (or click **Reload Page (vanilla)**) to return to the original game without the menu.

### Chrome DevTools

Paste this in the console (in the `*.gdn.poki.com` game frame's context), or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/stickman-hook/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The game frame is cross-origin, so a `javascript:` address-bar command runs on the top `poki.com` page and shows the frame-selection alert. Use it only as a shortcut to the instructions; to actually install the menu, use the DevTools Console in the game frame. (The automated tests used the DevTools Console loader; the address-bar route itself was not exercised.)

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/stickman-hook/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Self-contained copy.** The loader replaces the game frame with a self-contained copy of the same game: `bundle.js` is inlined with the two hooks, and the Poki ad SDK is replaced by a tiny stub (same pattern as the other Poki menus). That means no ad breaks/consent in the copied frame; rewarded-ad buttons in the Shop complete immediately because the stub's `rewardedBreak()` resolves at once. **Reload Page (vanilla)** brings back the original frame (and real Poki page behaviour).

## What the menu does

The panel is draggable and minimisable, and your God Mode / speed settings are remembered between sessions.

### 🛡️ God Mode — main switch

An auto-rescue for falls. Before each simulation step, if the game's death check is about to fire (the stickman would drop below the screen or past the left edge with no hook attached and falling), the menu attaches the stickman to the **nearest hook** using the game's own `stickman.hookTo()` — instead of the normal respawn (`onDead()` / `levelFailed`).

- **ON:** falling is caught by the nearest hook; you keep the level and progress. In the live run, with the stickman placed just above the fall line (falling, unhooked), the menu hooked it to the nearest hook (`rescues: 1`) and the level attempt counter stayed at 1; it was still alive and swinging 1.8 s later. Status shows `ACTIVE — nearest hook saves you when you fall (rescues: N).`
- **OFF:** health behaves normally — the same near-fall state respawned the stickman at the level start and incremented `attempts` (1 → 2). Status shows `Off - normal falls respawn at the start of the level.`
- Outside a level (e.g. the Shop) the status shows `Armed - start a level; the nearest hook will catch you if you fall.`
- The rescue only hooks you to an existing hook; it does not teleport you to the finish. Obstacles bounce you in this game rather than killing you, and the game's **R** key respawn calls `onDead()` directly, so it still resets the level while God Mode is on. The menu does not intercept the pause menu or the game's buttons.

### ⏩ Time Warp (Game Speed)

Change the simulation speed from **0.5× to 3×** with the slider or the **0.5× / 1× / 2× / 3×** chips.

- The menu hooks the game's ticker step and scales the simulation step passed to the level: **0.5×** runs `scene.step(dt × 0.5)`, **1×** is exactly the original single `scene.step(dt)`, and **2× / 3×** run `scene.step(dt)` twice / three times per rendered frame.
- Measured live per rendered frame (headless Chromium ran at about 3 fps with the game's own 0.025 s cap, so each frame's dt was 0.025 s): simulated time per frame was **0.025 s at 1×, 0.05 s at 2×, 0.0125 s at 0.5×, 0.075 s at 3×, and 0.025 s again after returning to 1×** — ratios **2.00 / 0.50 / 3.00 / 1.00**. At a normal 60 fps, the same multiplier applies to each frame's real step.
- Real-time timers outside the physics step (such as the 2-second victory delay and UI transitions) are not scaled.

### 🎯 Level Select & Complete Level

- **Level Select** — type a whole level number (1 = first level; the game's own level generator handles levels beyond the fixed list) and click **Go** (or press Enter). The menu sets the current level, saves it to `STICKMANHOOK_currentLevel`, and loads that level with the game's own `gotoLevel()`. Verified live: entering `7` loaded level index 6 (`scene.id: 6`, `level: 6`, saved value `6`, panel info `Level 7`).
- **Complete Level** — calls the current level's own `onComplete()` routine (the same path as touching the finish line): the level marks itself complete, the victory screen opens after the game's 2-second delay, and the game advances and saves your level. It refuses with a toast when you are not in a live level or the level is already complete. Verified live from level 7: `completed` became true, the scene switched to `victory`, `level` became 7 and the saved level became `7`.
- The input accepts whole numbers from 1 to 100,000; invalid/empty entries show a toast and change nothing.

### 🎨 Unlock All Skins

Adds every skin in the game's own skin list (84 skins in this build, including seasonal/rewarded ones) to your live `playerInfos.unlockedSkins` and writes the game's own `STICKMANHOOK_unlockedSkins` save key. No purchase, ad or reward flow is triggered.

- Verified live: all 84 skin IDs were present in the live list and the saved JSON (0 missing), and the Shop's locked-skin buttons went from **39 locked before → 0 locked after**.
- Re-open the Shop if you already have it open so it re-renders with the new unlocks; the toast reminds you.

### ♻️ Reload Page (vanilla)

Returns to the original game page (the frame's original `index.html`) without the menu. In the live run the frame navigated back to its original URL, the panel and runtime globals were gone, and the vanilla game booted again. Pressing **F5** on the Poki page also reloads the vanilla page.

### 🖱️ Draggable Panel

Move the panel anywhere over the game, minimise it to the title bar, and keep your God Mode / speed settings between sessions. While you click or type inside the panel, the game's keyboard handlers are blocked so typing a level number does not press game keys.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets the Poki Stickman Hook build: leaf HTML 874 bytes (`poki-sdk.js` + `bundle.js`), `bundle.js` 1,810,429 bytes (webpack, pixi.js 5.3.12 + React UI, single-player, no sockets). The loader looks for two anchors in `bundle.js` (`Pw=Dw;function Iw(t)` and `return i}var sB=0,hB=0;`); if the build changes, it alerts and leaves the page untouched.
- **Paste inside the game frame.** The game is embedded in a cross-origin `*.gdn.poki.com` frame; pasting on the top `poki.com` page shows an alert explaining how to pick the frame. The loader must fetch `bundle.js` from that frame.
- **Self-contained copy, stubbed Poki SDK.** The loader rebuilds the frame from its own HTML + a patched inline copy of `bundle.js` (plus a relative-URL base tag so the game's images/sounds still resolve) and replaces the external Poki SDK with a minimal stub. Consequences: no ad breaks/consent in the copied frame, rewarded-ad skin buttons complete instantly, and the outer Poki page's own analytics are unaffected. The game's internal analytics calls still run, but the SDK-specific calls become no-ops.
- **Game boots straight into the current level.** In the live runs this build loaded directly into level 1 (the same scene as the untouched page), so the `Armed` status was verified on the Shop screen; a separate title-screen check was not part of the final run.
- **God Mode is an auto-rescue, not invincibility everywhere.** It only catches the fall-out-of-bounds death handled in the level step by hooking you to the nearest hook. Pressing **R** still calls the game's respawn directly, and hazards/obstacles still bounce you as normal. Because the hook may be behind you, a rescue can swing you backwards or into an obstacle.
- **Time Warp changes simulation speed, not wall-clock timers.** It scales the simulation step in the level loop; the game's real-time `setTimeout` paths (e.g. victory delay) are untouched. 2×/3× run extra simulation steps per rendered frame; tested at up to 3× in headless Chromium.
- **Level Select / Complete Level / Unlock All Skins edit local save data.** They write the game's own `STICKMANHOOK_currentLevel` and `STICKMANHOOK_unlockedSkins` keys (and the live game state). No server or account is involved. The menu has no backup/restore button; the live test backed up all `STICKMANHOOK_*` / `Stickman_Hook_*` local-storage keys before testing and restored them afterwards (restore verified key-for-key).
- **Console noise from the outer Poki page.** The untouched Poki page logs its own `poki-auth` 401 and "Ad libraries not yet loaded" messages before the menu loads and again after the F5 check; inside the rewritten game frame the console was clean, with **0 menu-caused errors**.
- **Test setup and coverage.** Live evidence is from one full headless Chromium run (software WebGL, 1280×800) of the shipped file against `https://poki.com/en/g/stickman-hook`; all required checks passed. The headless renderer ran at only ~3 fps with the game's 0.025 s step cap, so the fall tests placed the stickman just above the death line (y = 1.14, downward speed 0.5) to exercise the real `onDead()` / rescue code paths quickly; Time Warp was measured as simulated time per rendered frame for the same reason. Real-GPU/60 fps, Firefox/Safari, mobile and other Stickman Hook builds are unverified. The address-bar route was not exercised, and refreshing the rewritten blob copy itself (rather than using **Reload Page (vanilla)** or F5 on the Poki page) was not tested.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console in the `*.gdn.poki.com` game frame.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted. On the cross-origin Poki page this only reaches the top frame and shows the frame-selection alert.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{on, speed}` in local storage under `__glc_stickmanhook_settings_v1`; the original frame URL for **Reload Page** is kept in session storage under `__glc_stickmanhook_origin_url`.
- **Vanilla button.** Click **Reload Page (vanilla)** or press **F5** on the Poki page to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Stickman Hook on Poki ↗](https://poki.com/en/g/stickman-hook)

Stickman Hook cheat menu · folder `stickman-hook/` · part of [Game Hack Menu](../README.md).
