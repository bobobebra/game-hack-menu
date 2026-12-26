# Moto X3M Cheat Menu

The Moto X3M hack menu, packed into one paste-in script. A small floating panel gives you God Mode with crash immunity, a speed slider, a timer freeze, level skip, and an unlock-all save editor without installing anything.

`No extension` · `Chrome DevTools` · `Single-file menu` · `Poki HTML5 build`

| At a glance | |
|---|---|
| **1 guard** | crash handlers neutralised on the live bike |
| **0.25×–3×** | game speed range |
| **50 levels** | unlock-all in one click |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

Moto X3M runs in a cross-origin frame on Poki, so the menu has to be pasted inside the game frame with the DevTools console.

1. Open <https://poki.com/en/g/moto-x3m>.
2. Click **AGREE** on the privacy dialog if it appears (it blocks clicks on the page until dismissed).
3. Click **Play** and press **Space** on the level map so a level is running.
4. Press **F12** (or `Ctrl` + `Shift` + `J`) and open the **Console** tab.
5. Click the **context dropdown** at the top-left of the console (it shows `top`) and choose the frame on `*.gdn.poki.com` that runs `index.html` (usually the last frame in the list).
6. Paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
7. The panel appears in the top-right corner of the game frame. Press **F5** on the Poki page to return to vanilla.

If you paste on the `poki.com` top page (or in the middle frame) the snippet cannot reach the cross-origin game frame; it shows an alert with these frame-selection instructions and changes nothing.

### Chrome DevTools (inside the game frame)

Paste this in the `*.gdn.poki.com` frame's console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/moto-x3m/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The game frame is cross-origin, so a `javascript:` address-bar command runs on the top `poki.com` page and shows the same frame-selection alert. Use it only as a shortcut to the instructions, or open the direct game frame first and run it there:

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/moto-x3m/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Re-paste after reloads.** A full page reload (F5) or the **Unlock All** / **Restore Original Save** buttons reload the game frame, which removes the panel until you paste the snippet into the frame again. Your panel settings survive in the leaf's local storage. Press **F5** for vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Crash hits no longer kill or wreck the bike while it is on.

- Replaces the live bike's crash handlers (`processDriverGround`, `processDriverSpikes`, `explode`) with guarded versions, so spikes, saws and hard ground hits stop setting `dead` and stop exploding the bike.
- A watchdog re-arms the guard whenever a new bike appears (next level, restart) and auto-respawns you at the last checkpoint or restarts the level if something gets through (for example falling into water).
- Switch it off mid-run and the original handlers are restored immediately: crashes explode the bike and show "Press SPACE to continue" again.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-run. The game runs fixed 1/30 s steps from `Date.now()`; the menu feeds it a virtual clock and lifts the per-frame catch-up clamp while faster than 1× so slower machines still feel the boost.
- The original frame clamp returns at 1×.

### ⏱️ Timer Freeze

Stops the level timer used for best times.

- While on, the timer stays frozen at its current value; turn it off and the clock runs normally again.
- Restarting the level resets the timer to zero as usual.

### ⏭️ Skip to Next Level

Loads the next level straight away.

- The new bike is hooked automatically, so God Mode stays armed on the next level.
- The footer shows the current level number.

### 🔓 Unlock All Levels + Restore Original Save

One click writes the game's hashed save so all 50 levels (10 intro + 40 main) are marked as passed, then reloads the game frame.

- Uses the game's own `unlockAll` value (`_r = 2`) for `ri_1`–`ri_10` and `r_1`–`r_40`, recomputes the save hash, and keeps your existing values, stars currency and skin.
- Stars shown on the map become 100 because the game sums those level ratings — that is the game's own unlock behaviour. Level times and scores are not written.
- Your original save pair is backed up automatically before the first edit. **Restore Original Save** puts it back byte-for-byte and reloads the frame.
- The panel disappears after the frame reload; paste the menu again once the game menu is back.

### 🔄 Restart Level

Replays the game's own hard restart for the current level.

- Keeps the panel, God Mode and speed setting; useful after a crash or for a clean attempt.

### 🖱️ Draggable Panel

Move the panel anywhere in the game frame, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so the bike does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** The hooks target Moto X3M `1.5.6p` on Poki (`motox3m.min.js?3178cbfd2cb550d3920a`, leaf `55d9475f-c88a-4900-b4e6-886cdd3c425e`). If the game updates, the status line reports waiting/not found instead of pretending to work, but the hook points may need re-checking.
- **Paste inside the game frame.** `poki.com` wraps the game in a cross-origin iframe; a snippet pasted on the top page cannot reach it and only shows instructions. A Tampermonkey userscript matching `*.gdn.poki.com` is possible but was not tested.
- **Re-paste after a frame reload.** Unlock All / Restore Original Save reload the game frame (the panel goes away until you paste again), and a page F5 resets everything to vanilla. Direct top-level opening of the leaf URL returned a Cloudflare 403 from this test network, so the Poki page is the documented entry point.
- **Timer Freeze and saved times.** The freeze stops the live level clock (and what the game records from it); already-saved best times are not touched.
- **Time Warp on very slow machines.** The test machine renders in software at 1–4 fps, so Time Warp ratios measured there are frame-rate bound and noisy (2× measured about 1.5–1.8×, 3× about 1–2.8× in different runs). The speed-up mechanism and raised clamp were verified; exact 2.00× / 3.00× wall-clock speed on a normal 60 fps GPU was not measured in this environment.
- **Crash test scope.** A natural crash with God Mode on was not captured in the recorded run; the proof is the game's own spike collision handler invoked with the live bike (bike stayed alive, hit counter rose) and the guarded handler calls (no death, no explosion). With God Mode off the same handler kills and explodes the bike as normal.
- **Water / dead-bike rescue is untested live.** It is implemented as a watchdog safety net with the game's own respawn calls and falls back silently if unavailable; no water contact happened in the automated runs.
- **Ads.** Poki commercial breaks were not triggered during testing; behaviour during an ad pause is untested.
- **Single-player scope.** The menu changes local client state only; no account, server or leaderboard is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome with software WebGL) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools console inside the `*.gdn.poki.com` frame.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{god, speed, freeze}` and the save-editor backup in the game frame's local storage (`__glc_game_settings_v1`, `__glc_mx3m_backup_v1`).
- **Vanilla button.** Press **F5** to reload the original Poki page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Moto X3M ↗](https://poki.com/en/g/moto-x3m)

Moto X3M hack menu · folder `moto-x3m/` · part of [Game Hack Menu](../README.md).
