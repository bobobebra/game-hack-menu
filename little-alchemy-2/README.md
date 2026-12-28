# Little Alchemy 2 Cheat Menu

A paste-in cheat panel for the official Little Alchemy 2 browser game. It adds an Unlock All Elements switch (filling the game's own encyclopedia), an animation-speed Time Warp, a read-only recipe lookup and a Reload Page button.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Official littlealchemy2.com build`

| At a glance | | | |
|---|---|---|---|
| **Unlock All Elements** | main switch — unlocks all 719 discoverable elements | | |
| **0.5×–3×** | Time Warp animation speed (CSS animations/transitions) | | |
| **Recipe Lookup** | type an element name to see its ingredients | | |
| **Reload Page** | reloads the page to vanilla | | |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) | | |

The menu runs locally in your browser. It edits the game's own local discovery history (and local save) for the Unlock All Elements cheat; Recipe Lookup is read-only and nothing is sent anywhere by the menu.

## How to run

1. Open the official game page: <https://littlealchemy2.com/> (top-level page; the game is not in a cross-origin iframe).
2. Press **F12** → **Console**, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
3. The panel appears top-right immediately — no page reload. If you paste it on the title screen, it waits for the game to start: click **PLAY**.
4. Once the game data is loaded the panel applies your saved settings (Unlock All Elements is on by default, so it unlocks the encyclopedia right away).
5. Press **F5** or **Reload Page (vanilla)** to reload the page without the menu.

> 💡 **Top-level page only.** Paste the snippet on `https://littlealchemy2.com/` itself, not inside the encyclopedia frame or another site. Pasting elsewhere shows an alert with this instruction.

### Chrome DevTools

Paste this in the console on `https://littlealchemy2.com/`, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/little-alchemy-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The game is a top-level page, so the address-bar command can run there too. On Chrome, type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted. (The automated tests used the DevTools Console loader; the address-bar route itself was not exercised.)

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/little-alchemy-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

## What the menu does

The panel is draggable and minimisable, and remembers your Unlock All Elements / animation-speed settings between sessions.

### 📖 Unlock All Elements — main switch

Unlocks the whole encyclopedia by adding one valid recipe for every element to the game's own combination history (`history`).

- **ON:** reads the game's own 720-element data, adds one recipe pair for each craftable element to the game's history, recalculates progress with the game's own `progressCalculate` action and saves. The game's encyclopedia counter shows **719** discovered (the game's own progress count for the full data set: 4 starting primes + base/final/progress elements; one list entry is not counted by its progress logic), the element library fills with all elements, and the panel shows `Discovered: 719 / 720 · history entries: 718`.
- **OFF:** restores the discovery history you had before unlocking (saved to `__glc_la_history_backup_v1` when you turn it on) and recalculates progress. In a fresh game that goes back to 0 history entries/0 discovered (just the four starting elements).
- Verified live: ON → `total: 719`, `history: 718`, `localStorage['history']` 718 entries, backup saved with the original length 0; OFF → `total: 0`, `history: 0`, backup removed, status `Off - your own discovery progress (all-elements unlock removed).`; ON again → 719/718 with a new backup. The panel's shared check toggles OFF/ON and ends ON.
- If you play and mix new things while the switch is ON, turning it OFF restores your pre-unlock history (the mixes made while ON are not kept).

### ⏩ Time Warp (Animation Speed)

Change the page's CSS animation and transition speed from **0.5× to 3×** with the slider or the **0.5× / 1× / 2× / 3×** chips.

- Applies your chosen playback rate to animations returned by the browser's `document.getAnimations()` (the game's CSS mix/popup/menu animations and transitions) while the speed is not 1×; at **1×** existing animations are reset to normal rate and the loop stops.
- Verified live with a real 400 ms CSS transition on the page: at **1×** it took about **401 ms** (playback rate 1); at **2×** about **212 ms** (rate 2); at **0.5×** about **900 ms** (rate 0.5); at **3×** about **185 ms** (rate 3; the rate is applied by a `requestAnimationFrame` loop, so very short animations can finish partly before the loop catches them in a slow headless browser); back at **1×** about **399 ms** (rate 1). The game's own running UI animations were also observed at playback rate 2 while 2× was selected.
- This is a UI/animation speed control only: Little Alchemy 2 is a turn-based puzzle game, so there is no simulation clock to speed up.

### 🔎 Recipe Lookup (hint only)

Type an element name (exact, or a unique prefix) and click **Find** (or press Enter) to see how to make it, using the game's own recipe data. It does not change any game state.

- Verified live: `steam` → `steam = water + heat (1 of 4 recipes)`; `earth` → `earth: starting/base element (no recipe).`; an unknown name → `No element named "zzzznope".`

### ♻️ Reload Page (vanilla)

Reloads the page (`location.reload()`) without the menu. The panel disappears; paste it again to reinstall (your panel settings are kept). Verified live: after Reload the page had no panel/runtime globals; the unlocked history persisted in local storage and the game loaded it after clicking PLAY (`total: 719`, `history: 718`, backup still present). Re-pasting showed the panel with the switch ON and `Discovered: 719 / 720`; switching it OFF restored the original history, and after an F5 the vanilla game loaded with the original progress and no menu. **F5** on the page reloads vanilla too.

### 🖱️ Draggable Panel

Move the panel anywhere on the page and minimise it to the title bar. While you type in the panel, the game's keyboard handlers are blocked so typing an element name does not trigger game shortcuts.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets the official Vue 2 single-page app at `https://littlealchemy2.com/` (app bundle `app.64a51313.js`, version `1.2.1`). The menu reads the Vuex store from `document.querySelector('#app').__vue__.$store` (getters `elements`, `history`, `total`, `progress`; actions `historySet`, `progressCalculate`) and relies on the game's `history` local-storage save key and `pagehide` save trigger. If the store or the 720-element data is missing, the status line reports waiting instead of pretending success.
- **Top-level page.** No game iframe is involved; pasting on any other page (or inside the encyclopedia frame) shows an alert and changes nothing.
- **Unlock All Elements edits local save data.** It replaces the game's combination history with one recipe per craftable element and writes the game's own local storage (`history`) plus the game's other normal save entries via its `pagehide` save handler. The panel keeps a backup of your previous history in `__glc_la_history_backup_v1`; turning the switch OFF restores it. Progress made while the switch is ON is not merged back when you turn it OFF. The live test backed up the page's original local-storage snapshot and restored it exactly afterwards (verified key-for-key).
- **Why 719 / 720?** The game's element data contains 720 entries, but its own progress calculation counts 719 discoverable elements (4 starting primes plus the base/final/progress elements; one data entry is not counted in its progress counter). The menu does not alter that logic; the encyclopedia counter shows 719.
- **Time Warp is animation speed only.** It changes `Animation.playbackRate` on the page's CSS animations/transitions. It does not speed up game logic (there is no timer in the puzzle itself). Application uses a `requestAnimationFrame` loop, so in a heavily throttled browser a very short animation can complete partly before the rate is applied.
- **Recipe Lookup is a read-only hint.** It shows the game's first recipe for the matched element (and how many recipes exist in total); it does not add the element to your workspace or discover it by itself.
- **Test setup and coverage.** Live evidence is from a headless Chromium run (1280×800) against the real official site: all required checks passed with **0 menu-caused console/page errors**. The test clicked PLAY on the title screen, verified the panel/UX via the shared panel check, the unlock/restore switch, recipe lookup, Time Warp transition timings, Reload Page + persisted unlock + re-paste + OFF, F5 vanilla and local-storage backup/restore. The headless page's title-screen `PLAY` element was clicked by coordinates in the test; a real-GPU / 60 fps browser, mobile/touch, Firefox/Safari, offline mode and other Little Alchemy 2 builds were not exercised.
- **Console noise.** The site logs its own network/news/firebase messages; none of them were caused by the menu.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console on the game page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings keys.** The panel saves `{on, speed}` in local storage under `__glc_littlealchemy2_settings_v1` and the previous-history backup under `__glc_la_history_backup_v1`.
- **Vanilla button.** Click **Reload Page (vanilla)** or press **F5** to reload the page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Little Alchemy 2 ↗](https://littlealchemy2.com/)

Little Alchemy 2 cheat menu · folder `little-alchemy-2/` · part of [Game Hack Menu](../README.md).
