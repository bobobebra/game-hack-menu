# Tunnel Rush Cheat Menu

The Tunnel Rush hack menu, packed into one paste-in script. A small floating panel gives you God Mode with crash immunity, a speed slider, a level unlocker, level skip and a restart button without installing anything.

`No extension` · `Chrome DevTools` · `Single-file menu` · `Poki HTML5 build`

| At a glance | |
|---|---|
| **1 guard** | crash handler neutralised on the live player |
| **0.25×–3×** | game speed range |
| **100 levels** | unlock-all with 3 stars each |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

Tunnel Rush runs in a cross-origin frame on Poki, so the menu has to be pasted inside the game frame with the DevTools console.

1. Open <https://poki.com/en/g/tunnel-rush>.
2. Click **AGREE** on the privacy dialog if it appears (it blocks clicks on the page until dismissed).
3. Press **F12** (or `Ctrl` + `Shift` + `J`) and open the **Console** tab.
4. Click the **context dropdown** at the top-left of the console (it shows `top`) and choose the frame on `*.gdn.poki.com` that runs `index.html` (usually the last frame in the list).
5. Paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
6. The loader restarts Tunnel Rush in a clean, self-contained copy of the game inside the same frame and puts the panel in the top-right corner.
7. Press **F5** on the Poki page to return to vanilla.

If you paste on the `poki.com` top page (or in the middle frame) the snippet cannot reach the cross-origin game frame; it shows an alert with these frame-selection instructions and changes nothing.

### Chrome DevTools (inside the game frame)

Paste this in the `*.gdn.poki.com` frame's console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/tunnel-rush/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The game frame is cross-origin, so a `javascript:` address-bar command runs on the top `poki.com` page and shows the same frame-selection alert. Use it only as a shortcut to the instructions:

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/tunnel-rush/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Paste inside the game frame.** A full page reload (F5) brings back the original Poki page without the menu. Your save and panel settings stay in the game frame's local storage.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

Obstacles can no longer crash you while it is on.

- The live player's `OnCrashed` handler (the function the game's own obstacle raycast calls on a hit) is replaced with a silent counter, so walls, blocks and gates no longer set `crashed` or trigger Game Over — you ride straight through them. The hit counter in the panel goes up.
- Both player objects are hooked, and a safety net revives the bike in place if a crash slips through while you are playing.
- Switch it off mid-run and the original handlers are restored: the next crash explodes the bike and shows the Restart screen like normal.

### ⏩ Time Warp

Change the game speed from 0.25× to 3× with a slider or quick chips.

- Presets for **0.5×**, **1×**, **2×**, and **3×**.
- Works live, mid-run. The menu wraps the game's own frame update: each rendered frame advances the simulation 0–3 times according to the slider (1× is exactly the original single call), so the multiplier is exact at any frame rate. At 0.5× the update runs every other frame (slow motion).

### 🔓 Unlock All Levels + Restore Original Save

One click marks all 100 levels as passed with 3 stars each.

- Uses the game's own save setters (`SetHighestLevel(100)` and `SetScore(level, 3)` for levels 1–100), so `SaveData` in local storage stays in the game's own format.
- Open the in-game **LEVELS** menu and pick any level 1–100; every level shows three stars. Classic Mode continues from level 100 like a finished save (the game's own "continue from highest level" behaviour).
- Your original save is backed up automatically before the first edit. **Restore Original Save** puts it back byte-for-byte (and resyncs the live save).
- Only level unlocks and stars are edited; difficulty and audio settings are left alone.

### ⏭️ Skip to Next Level

Jumps straight to the next level during a run.

- Uses the game's own level-advance routine and keeps God Mode and the panel active.

### 🔄 Restart Level

Replays the game's own start-game reset for the current level.

- Keeps the panel, God Mode and speed settings; works from a run or from the crash screen.

### 🖱️ Draggable Panel

Move the panel anywhere in the game frame, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so the bike does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** The loader targets the Poki Tunnel Rush build (`main.js` 1,154,444 bytes, Babylon.js 4.0.3, Howler audio, save key `SaveData`). It looks for the game's instance hook in `main.js`; if the build changes, it shows an alert saying the build is not recognised and leaves the game untouched.
- **Paste inside the game frame.** `poki.com` wraps the game in a cross-origin iframe; a snippet pasted on the top page only shows instructions. Opening the leaf URL directly returned a Cloudflare 403 from this test network, so the Poki page is the documented entry point.
- **Self-contained copy, no ads.** When the loader runs, the game frame is rebuilt as a self-contained same-origin copy of the same game with the Poki ad SDK replaced by a tiny stub. That means no ad breaks in the restarted game, and the original page's ad/analytics SDK is gone. Your save and panel settings use the same origin storage and stay intact. F5 reloads the original Poki page.
- **God Mode is ghost-style.** Crashed obstacles do not bounce you back; the bike rides through the obstacle geometry. The live verification called the player's own crash handler (`OnCrashed`, the exact function the obstacle raycast calls) with God Mode on (hit absorbed, `crashed` stays false, run continues) and off (crash → Game Over screen). A natural drive-into-obstacle crash was not captured end-to-end on the 2 fps software-rendered test machine.
- **Time Warp on slow machines.** The test machine renders in software at about 2 fps. Measured there: the game update ran exactly 1 / 2 / 3 times per rendered frame at 1× / 2× / 3× (and 1× again after), and scroll distance per real second rose about 3.2 → 6.2 → 14.2 units (not exactly 2× / 3× in those short windows because the bike also accelerates faster from its 0.5 starting pace). On a normal 60 fps browser each frame is short, so 2× and 3× track the slider; exact steady-state ratios on a real GPU were not measured in this environment.
- **Unlock All is a level/stars edit.** This build stores stars per level (1–3), not a numeric score, so there is no score value to set. If you unlock in the middle of a run, the current run's level counter stays where it is; from the menu, Classic Mode continues at level 100.
- **Skip works during a run.** It advances with the game's own next-level routine while playing; from the menus it shows a hint instead.
- **Two-player mode.** Both player objects are hooked, but split-screen 2 Player mode was not played end-to-end.
- **Single-player scope.** The menu changes local client state only; no account, server or leaderboard is touched.
- **Console noise on the vanilla page.** In the headless test environment the untouched Poki page's SDK logs its own ad-library/401 errors before the menu loads and again after F5. Inside the menu's copy the console is clean (no errors from the menu or the game).
- **Browser coverage.** Tested in Chromium (headless Chrome with software WebGL) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools console inside the `*.gdn.poki.com` frame.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{god, speed}` in local storage under `__glc_tr_settings_v1`; the save backup lives under `__glc_tr_backup_v1`.
- **Vanilla button.** Press **F5** to reload the original Poki page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Tunnel Rush ↗](https://poki.com/en/g/tunnel-rush)

Tunnel Rush hack menu · folder `tunnel-rush/` · part of [Game Hack Menu](../README.md).
