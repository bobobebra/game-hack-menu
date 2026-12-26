# OvO Cheat Menu

The OvO hack menu, packed into one paste-in script. A small floating panel gives you God Mode against hazards, a speed slider, an unlock-all save editor and a restart button without installing anything.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu`

| At a glance | |
|---|---|
| **1 guard** | hazard deaths swallowed while you are in the level |
| **0.25×–3×** | game speed range |
| **52 levels** | unlock-all + 100 skins in one click |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

OvO runs as a normal top-level page on GameDistribution's HTML5 host (the genuine OvO by Dedra Games), so no frame switching is needed.

1. Open the playable game page directly: <https://html5.gamedistribution.com/rvvASMiM/1377b99c10284c229423118a941af3b1/index.html>.
2. Wait for the OvO logo / main menu.
3. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
4. The panel appears in the top-right corner, under the timer. Press **PLAY** in the game to start Level 1 — you can paste from the menu as well as during a level.
5. Press **F5** to reload the original page = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/ovo/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/ovo/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Wait for the game page before running the menu.** If the snippet is pasted on another page (Y8, the GameDistribution loader link without `/index.html`, etc.), it shows a short alert with the exact game URL instead of changing the page. Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Spikes, saws and enemies can no longer kill you while you are on the level.

- The menu wraps Construct 2's function-call trigger and swallows the game's own `Gameplay > Death` call for hazards (the exact call the game's spike/saw/enemy code makes). The hit counter goes up and your character keeps running.
- **Pits stay a normal fail.** If you fall out of the level, that death is let through and the level restarts the way vanilla does; the panel counts it separately as a pit fall. The status line and toast say so.
- Switch it off and the wrapper is removed completely: hazards kill you and restart the level like normal again.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-run. Uses the engine's own timescale (`rt.timescale`), so Construct 2's frame delta scales with it and everything moves together.
- Leaves the game's own pause alone: when the game pauses with timescale 0, the panel does not overwrite it and re-applies your chosen speed when play resumes. At 1× the timescale is exactly 1.

### 🔓 Unlock All Levels + Skins

One click runs the game's own unlock-all function.

- Marks **52 levels** as unlocked, gives all **100 skins**, unlocks achievements and adds the game's +10 gold bonus, saved through the game's own save routine.
- Your whole save is deep-copied automatically before the first edit (kept in memory and in local storage under `__glc_ovo_backup_v1`), so it survives a page reload for Restore.
- The Levels menu and skin count read the save when a screen opens — reopen the Levels menu or reload the page to see the unlocked list.

### ♻️ Restore Original Save

Writes the automatic backup back into the live save and saves it through the game.

- Verified to restore the original save values exactly and to persist through a page reload.

### 🔄 Restart Level

Runs the engine's own Restart Layout action for the current screen, so the level restarts immediately.

- Keeps the panel, God Mode and your speed setting; on the main menu it restarts the menu.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so your character does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets the GameDistribution OvO build by Dedra Games, version `1.4.4` (`c2runtime.js` 1,568,531 bytes, `data.js` 2,483,523 bytes, 2022-08-23). The hooks use runtime object ids (`t42` player, `t12` save store) and game function names (`Gameplay > Death`, `unlockAllLevels`, `Save > Save`) from this build. Other portals ship other builds and were not tested; if the runtime is missing, the panel reports "Waiting for OvO to load..." instead of faking success.
- **God Mode covers hazards, pits still restart.** The game treats falling out of the layout as a normal death; the panel deliberately lets that through (and counts it as a pit fall) so the level restarts cleanly instead of leaving you falling forever.
- **How God Mode was verified.** Live testing invoked the game's own `Gameplay > Death` function (the single call the hazard code makes) three times and confirmed the player stayed alive, and triggered a real pit fall through the game's own off-layout check. Steering into a spike sprite in every level was not played through; the death call itself is unchanged.
- **Counters can climb in hazards.** While you stand inside a hazard with God Mode on, the game calls Death every tick, so the hit counter climbs quickly. That is cosmetic.
- **Time Warp on slow machines.** The test machine renders at about 2–4 fps, where Construct 2's 1/30 s frame-delta clamp and 0.5 s drop rule dominate. Verified there: on every clean frame the engine's game-time step equals `min(frame time, 1/30 s) × timescale` exactly (max error 0 at 0.5×, 1×, 2× and 3×), and the timescale is exactly 1 back at 1×. Exact wall-clock speed ratios on a normal 60 fps GPU were not measured in this environment.
- **Save editor scope.** Only the game's own unlock-all and a full restore are wired (no individual level, gold or skin editors). The unlock is the game's own easter-egg function, so it also adds +10 gold and some achievements and shows its own in-game notification.
- **Reload test method.** Persistence and restore across a reload were verified with fresh tabs in the same browser profile (a full cold page load of the vanilla URL) because the headless renderer crashed on a third in-place reload.
- **Game's own console noise.** OvO itself logs a handful of console errors during a plain boot with no menu (ProUI/Aekiro messages, a 403 for an ad script). While the panel was active it caused **zero** console errors or page errors of its own.
- **Single-player scope.** The menu changes local client state only; no account, server or leaderboard is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome with software WebGL) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings keys.** The panel saves `{god, speed}` under `__glc_ovo_settings_v1`; the save backup lives under `__glc_ovo_backup_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open OvO ↗](https://html5.gamedistribution.com/rvvASMiM/1377b99c10284c229423118a941af3b1/index.html)

OvO hack menu · folder `ovo/` · part of [Game Hack Menu](../README.md).
