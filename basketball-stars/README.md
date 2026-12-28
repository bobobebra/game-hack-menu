# Basketball Stars Local Helper Menu

A paste-in helper panel for the Poki browser version of Basketball Stars (the game frame is titled "Basketball Legends"). It adds a local Helper Mode, game speed control, a match clock freeze, Player 1 / Player 2 score buttons and a save backup/restore pair.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Poki Phaser build`

| At a glance | | | |
|---|---|---|---|
| **Helper Mode** | main switch — disables the helpers when off | | |
| **0.5×–3×** | Game Speed via the game's own `timeScale` | | |
| **Freeze clock** | holds the match countdown timer | | |
| **Score buttons** | P1/P2 +1 / +2 / +3 and reset (this match) | | |
| **Backup / Restore** | local `bb_*` save keys | | |
| **Reload Game** | returns the frame to vanilla | | |

> **Scope, honestly labelled.** The Poki browser build is **local**: 1 player vs CPU, or 2 players on one device — not online multiplayer. This menu is a **local match helper**: game speed, clock freeze and score edits apply to the **current match in memory only** and do not rewrite career stats, achievements, coins or saves. Backup/Restore copies and restores the game's own local save keys.

## How to run

1. Open Basketball Stars on Poki: <https://poki.com/en/g/basketball-stars>, accept the privacy dialog (`AGREE`) if shown, and wait for the game menu.
2. Open DevTools → **Console**, and in the **context dropdown** (top-left, usually `top`) choose the frame ending in **`gdn.poki.com`** with `index.html` in its URL (the frame title is "Basketball Legends").
3. Paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) into that frame's Console and press **Enter**.
4. The loader fetches the frame's page and game bundle, hooks the game core and inventory classes, rewrites the frame in place on the same URL, and puts the panel top-right.
5. Start a local match (`1 PLAYER → PLAY GAME → RANDOM MATCH → PLAY`, or `QUICK MATCH → PLAY` for local 2P). The status switches from `Armed` to `ACTIVE`.
6. **Reload Game** or **F5** on the Poki page returns to vanilla; paste again to reinstall.

> 💡 **Paste inside the game frame.** Basketball Stars runs in a cross-origin `*.gdn.poki.com` frame. Pasting on the top Poki page, the wrapper or any other site shows one alert with the frame-selection instructions and changes nothing.

### Chrome DevTools

Paste this in the console (in the `*.gdn.poki.com` game frame's context), or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/basketball-stars/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The game runs in a cross-origin frame, so an address-bar `javascript:` command runs on the top `poki.com` page and shows the frame-selection alert. Use it only as a shortcut to the instructions; run the menu itself in the game frame's DevTools Console. (The automated tests used the DevTools Console loader; the address-bar route itself was not exercised.)

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/basketball-stars/cheat-menu.js').then(r=>r.text()).then(eval)
```

## What the menu does

The compact panel (300×400) fits the 836×470 game frame without covering the menu's PLAY button, is draggable and minimisable, and remembers your Helper Mode / speed settings between sessions.

### 🛡️ Helper Mode — main switch

Turns the menu's local helpers on or off.

- **ON:** game speed, clock freeze and score tools are available. Status shows `Armed - start a match to use the helper.` in the menus and `ACTIVE - local match helper only.` during a match.
- **OFF:** normal game speed and clock are restored (`timeScale` back to 1; the countdown clock runs again), and the speed / freeze / score controls are disabled. The current score is kept. Status shows `Off - normal game speed and clock restored.`
- Turning Helper Mode back on re-applies your saved speed and freeze settings.

### ⏩ Game Speed

Change the simulation speed from **0.5× to 3×** with the slider or the **0.5× / 1× / 2× / 3×** chips.

- Sets and holds the game's own `MainGameCore.instance.timeScale` to your chosen speed while Helper Mode is on (restored to 1 at 1× or OFF). The engine feeds `dt × timeScale` to the physics/AI update of the live match objects.
- Measured live by summing the simulated `dt` delivered to a live match object over 1.4 s: baseline `0.50`; 0.5× gave `0.20` (ratio 0.40), 2× gave `0.80` (ratio 1.60), and 1× was `0.50` again (ratio 1.00).
- The countdown clock's own value is added by game code using raw `dt`, so the clock is not scaled by `timeScale` — use **Freeze clock** to hold it.

### ⏱️ Match Tools — Freeze clock & score

- **Freeze clock** — wraps the core's update step so that while enabled in a live match (`isPlaying`, not paused, not in training) the match countdown `matchTime` and the HUD clock stay put while physics/AI keep running. Verified live: ON → `matchTime` delta `0.000` over 1.5 s and HUD clock unchanged (`54.7 → 54.7`); OFF → clock resumed (delta `0.400` over 1.4 s). Freeze is gated to live matches; it does nothing in menus or training.
- **P1 / P2 +1 / +2 / +3 & reset score** — edit the local match score array (`Inventory.instance.matchData.matchScore`) and refresh the game's own score HUD (`infoPanel.updateScore`). Verified live: reset 0–0; P1 +2 → `[2,0]` (HUD and panel `2`/`0`); P1 +3 → `[5,0]`; P2 +1 → `[5,1]`; reset → `[0,0]`. Edits are in memory for the current match only.

### 💾 Save Backup / Restore

- **Backup** copies the game's local save keys (`bb_poki`, `bb_pokih`, `bb_sfx_sv`, `bb_sfx_svh` — save data + hash pair and sound settings) into a separate local key (`__glc_bs_save_backup_v1`), with the time shown in the panel.
- **Restore** writes those values back and removes any extra `bb_*` key added since the backup. Verified live: mutating `bb_sfx_sv` and adding a test key, then Restore, restored all original values and removed the added key. Restore applies to the game's save storage; reload the game for a running session to pick it up.

### ♻️ Reload Game

Reloads the game frame (the original `gdn.poki.com` page, vanilla). The panel and hooks disappear; paste again to reinstall. Verified live: fresh document on the original URL, no panel/hooks, game running; re-pasting rebuilt the frame cleanly with your saved settings and backup status. **F5** on the Poki page also reloads everything to vanilla.

### 🖱️ Draggable Panel

Move the panel anywhere over the game frame and minimise it to the title bar. While you click or type inside the panel, the game's keyboard handlers are blocked so you do not steer the players by accident.

## Good to know

Scope, limits, and caveats for this helper.

### ⚠️ Limitations

- **Build-specific.** Targets the Poki Basketball Stars build (`Basketball Legends` `1.3.1p`, Phaser 2.6.4 + Nape, bundle `basketball_legends_2019.min.js`). The loader patches two anchors in the game bundle (`e.MainGameCore=v}` and `e.Inventory=l}`) to expose the core/inventory classes; if the build changes so an anchor is missing or not unique, it alerts before modifying the page. Only this Poki frame was verified; the CrazyGames variant is untested.
- **Local game only.** The browser build is 1 player vs CPU or local 2-player on one device — not online multiplayer. Nothing is sent anywhere; no account, server or online score is touched. Score/speed/clock edits are current-match, in-memory only and reset on reload; career stats, achievements, coins and saves are not rewritten.
- **Frame sandbox.** Poki's sandbox blocks navigating the game frame to a `blob:` URL, so the loader rebuilds the frame in place with `document.open/write/close`, a patched inline game bundle and a tiny Poki SDK stub. That means no ad breaks/commercials inside the rebuilt frame (the stub returns resolved promises). The loader waits for the old Phaser game to finish loading, then detaches it (stops its RAF loop, mutes/stops sound, removes input listeners) before starting the patched one. Audio output/duplication was not acoustically verified in headless testing.
- **Clock freeze scope.** Freeze works only during a live match (`isPlaying && !isPaused && isLearning() === false`); training/tutorial and tournament modes were not separately exercised. It keeps physics/AI running while holding the countdown.
- **Score scope.** The score buttons edit the match score and HUD only; the game's own win/lose logic may also use other match state (possession/clock), so setting a score is a local display/score edit, not a guaranteed official result.
- **Time Warp caveat.** The game-speed measurement used the simulated `dt` delivered to live match objects; ratios were 0.40 (0.5×), 1.60 (2×) and 1.00 (1×) under headless software rendering, i.e. directionally correct with some frame-time overhead. Steering/input under extreme speeds and long 3× runs were not separately tested.
- **Test setup and coverage.** Live evidence is from a headless Chromium run (software WebGL, 1280×800) against the real Poki portal and live game frame: all 37 checks passed with **0 menu-caused console/page errors**. The test blocked third-party ad/analytics networks in its browser only (the portal, consent manager, wrapper and live game files loaded normally). Some feature clicks used DOM `.click()` fallbacks if Playwright clicks timed out on the loaded host; the shared panel check used real clicks. Headless screenshots are supplementary to the state measurements (the SwiftShader compositor lags rapid UI changes). A full match to the final whistle, training/tournament modes, other builds/platforms, mobile/touch and real-GPU rendering were not exercised.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console in the `*.gdn.poki.com` game frame.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted. On the cross-origin Poki page this only reaches the top frame and shows the frame-selection alert.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves its settings in local storage under `__glc_bs_settings_v1`; the save backup lives under `__glc_bs_save_backup_v1`.
- **Vanilla button.** Click **Reload Game** or press **F5** on the Poki page to reload the original game frame without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Basketball Stars on Poki ↗](https://poki.com/en/g/basketball-stars)

Basketball Stars local helper menu · folder `basketball-stars/` · part of [Game Hack Menu](../README.md).
