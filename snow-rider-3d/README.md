# Snow Rider 3D Hack Menu

A client-side cheat panel for the browser version of Snow Rider 3D. It loads inside the game tab, stays out of your way, and changes only what happens in your own browser.

**At a glance:** No extension · Chrome DevTools · Address bar `javascript:` · Single-file menu · Game folder `snow-rider-3d/`

| Build target | |
| --- | --- |
| **v5.0.6.6** | Snow Rider 3D GD build |
| **Unity 6** | 6000.4.5f1 · IL2CPP wasm |
| **5** | God-mode guards |
| **1 file** | `cheat-menu.js` |

Everything runs locally in the tab. No account, server, or network attack is involved.

## How to run

Snow Rider 3D sits in a cross-origin frame on `snowrider3d.com`, so run the menu on the playable frame directly.

Open this game frame first:

<https://html5.gamedistribution.com/rvvASMiM/3b79a8537ebc414fb4f9672a9b8c68c8/index.html>

### Chrome DevTools

Press F12 → Console, paste this, press Enter. You can also paste the full `cheat-menu.js`.

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/snow-rider-3d/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter.

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/snow-rider-3d/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Already clicked Play on snowrider3d.com?** Open DevTools → Console, select the `html5.gamedistribution.com` frame in the context dropdown, and run the Console command there. The address-bar method needs the direct game link above. Press **F5** at any time to return to vanilla.

## Features

Every switch works live while you ride. Settings are remembered between reloads.

### 🛡️ God Mode (No Death) — On by default

Blocks every fail dispatch from `GameControl.OnEnd` and short-circuits the crash triggers at the wasm level, so crashes and bad landings do not end the run.

- Covers obstacle crashes, cracked-ice falls, bad flip landings, enemy collisions, and out-of-bounds.
- **Auto-rescue:** if the sled falls off the course, a 100 ms watchdog uses the game's own reset recovery to put it back upright.
- Turn it off mid-run and normal crashing returns immediately.

### ⏩ Time Warp

Change game speed live with the slider or quick chips.

- Range: **0.25× – 3.00×**; chips for 0.5×, 1×, 2×, and 3×.
- Uses one virtual clock for `performance.now()` and `Date.now()`.

### 🎁 Save Editor

One click applies a maxed-out save, with an automatic backup first.

- **Max Gifts + 6 Sleds + Scores** — sets Gifts to 9,999,999, top best scores to 999,999 across Normal / Hard / Insane (old and new versions), and pre-unlocks 6 sleigh keys.
- The other 5 sleighs are affordable with the 9,999,999 gifts in the in-game Sleds shop. Six keys are pre-unlocked because this build rewrites saves whose sleigh-key string is too long.
- Your original `PlayerPrefs` save is backed up in browser storage before the first edit.
- **Restore Original Save** writes the backup back and reloads the game.

### 📺 Free Rewarded Ads

The GameDistribution SDK is stubbed so reward-ad calls resolve immediately as a success.

- Reward flows (revive, double gifts, free gifts) take the success path without an ad break.
- The real SDK script injection is blocked inside the menu page.

### 🔄 Reload Game (Keep Cheats)

Restarts the game with God Mode and your speed setting kept.

- Old timers, animation frames, and audio contexts are stopped first so the previous run does not keep simulating.

### 🖱️ Panel Controls

Drag the header to move the panel anywhere, or tap the minus button to collapse it to the title bar. Its position and settings (God Mode, speed) persist in local storage.

## Good to know

Scope, limits, and caveats for this build.

### Limitations

- **Build-specific.** Patch offsets target GameDistribution build `snow-rider-3d_gd_v5_0_6_6`. If the game updates, the hook does not bind and the panel shows a patch error instead of pretending to work.
- **Direct frame needed.** Code run on the top `snowrider3d.com` page cannot reach the cross-origin game frame.
- **Auto-rescue is not instant teleport.** The sled can tumble for about a second after leaving the course before the watchdog stands it back upright. The run is not reset.
- **Speed above 2× is frame-rate dependent** on very slow or software-rendered machines.
- **Save editor scope.** Six sleigh keys are pre-unlocked; the other five are bought with gifts in the shop. Individual shop purchases and achievement claims are not separately automated.
- **Free rewards.** The ad SDK is stubbed; in-game reward buttons were not individually clicked in automated tests.

### Scope & testing

- **Local only.** Single-player client state. No server, account, or leaderboard is touched; multiply/online modes are outside the tested scope.
- **Verified flow.** God Mode ON/OFF, auto-rescue, Time Warp timing, save edit/restore persistence, reload-keeps-cheats, and F5 vanilla reload were exercised in headless Chromium with software WebGL.
- **Platform coverage.** Chromium on Linux only in the original test run; Firefox, Safari, and physical GPUs were not tested.
- **Site dialogs.** The cookie consent dialog on `snowrider3d.com` is the site's own; accept it if you use the site. Direct-frame use skips it.
- **No data leaves the page.** The menu only edits what is already in your browser tab.

## Links

- [cheat-menu.js](cheat-menu.js)
- [run instructions](../README.md)
- [Open Snow Rider 3D frame](https://html5.gamedistribution.com/rvvASMiM/3b79a8537ebc414fb4f9672a9b8c68c8/index.html)

Part of [Game Hack Menu](../README.md).
