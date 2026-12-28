# Retro Bowl Cheat Menu

A paste-in cheat panel for the Poki HTML5 version of Retro Bowl. It adds an Infinite Credits switch, a credits editor, game-speed Time Warp, a Fan Rating 100% button and a Reload Page button.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Poki GameMaker HTML5 build`

| At a glance | | | |
|---|---|---|---|
| **Infinite Credits** | main switch — credits held at 999,999 | | |
| **Credits editor** | Set Credits · +100,000 | | |
| **0.5×–3×** | Time Warp game speed | | |
| **Fan Rating 100%** | maxes the team fan rating | | |
| **Reload Page** | reloads the frame to vanilla | | |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) | | |

The menu runs locally in your browser and edits only local client-side game state and the game's own local save data (browser local storage). The menu itself sends nothing anywhere.

## How to run

1. Open Retro Bowl on Poki: <https://poki.com/en/g/retro-bowl> and dismiss any privacy/consent dialog. Let the game load.
   - Retro Bowl runs in a cross-origin frame (`*.gdn.poki.com`). Open DevTools → **Console**, and in the **context dropdown** (top-left of the Console) pick the frame ending in `gdn.poki.com` with `index.html` in its URL. Pasting on the `poki.com` top page shows an alert with these instructions.
2. Paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) into that frame's Console and press **Enter**.
3. The panel appears top-right immediately — **no page reload or game restart**. The loader does not rewrite the page; it reads the GameMaker runtime's own globals and hooks the game's frame scheduler.
4. Play normally. Press **F5** (or click **Reload Page**) to return to the vanilla game.

### Chrome DevTools

Paste this in the console (in the `*.gdn.poki.com` game frame's context), or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/retro-bowl/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

The game frame is cross-origin, so a `javascript:` address-bar command runs on the top `poki.com` page and shows the frame-selection alert. Use it only as a shortcut to the instructions; to actually install the menu, use the DevTools Console in the game frame. (The automated tests used the DevTools Console loader; the address-bar route itself was not exercised.)

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/retro-bowl/cheat-menu.js').then(r=>r.text()).then(eval)
```

## What the menu does

The panel is draggable and minimisable, fits the game frame without scrolling, and remembers your Infinite Credits / speed settings between sessions.

### 💰 Infinite Credits — main switch

Keeps the game's coach credits topped up at **999,999**.

- **ON:** immediately sets your credits to 999,999 and, every 0.4 s, tops them back up to 999,999 whenever they drop (so you can spend freely). The game's own save is written after every top-up. Status shows `ACTIVE - credits held at 999,999 (topped up as you spend).`
- **OFF:** credits behave normally again and stay at whatever value they currently have (status `Off - credits only change through normal play.`). Spending then reduces them as usual.
- Verified live: after entering a new career, the panel set credits to 999,999 and the game save (`RetroBowl.0.savedata.ini`) contained `coach_credit=999999`; setting the live credits to 5,000 (simulating spending) was topped back to 999,999 and saved again.

### ✏️ Credits editor

- **Set Credits** — type a whole amount (0 to 99,999,999) and click **Set** (or press Enter). Sets the current credits and writes the game save immediately. If Infinite Credits is on and you set a value below 999,999, the menu turns Infinite Credits off so your custom amount sticks. Verified live: setting `12345` showed `Credits: 12,345` and saved `coach_credit=12345`; with Infinite Credits off the value stayed at 12,345 a second later.
- **+100,000 Credits** — adds 100,000 to the current credits and saves. Verified live: 12,345 → 112,345, saved as `coach_credit=112345`.

### ⏩ Time Warp (Game Speed)

Change the game speed from **0.5× to 3×** with the slider or the **0.5× / 1× / 2× / 3×** chips.

- Sets the GameMaker runtime's target frame rate (`game_set_speed`) to **30 / 60 / 120 / 180 FPS** for 0.5× / 1× / 2× / 3×.
- **1×** is the untouched game: it restores the original `requestAnimationFrame` scheduler and 60 FPS.
- For **0.5×, 2× and 3×**, the menu drives the game loop with a timer at the matching interval (**33 ms / 8 ms / 6 ms**) instead of `requestAnimationFrame`, so higher speeds can run above the display refresh cap.
- Verified live: `game_get_speed(0)` read back **30 / 60 / 120 / 180 / 60** for 0.5× / 1× / 2× / 3× / back to 1×; the scheduler requested timers of **33 ms / 8 ms / 6 ms** at those speeds, and at 1× the original `requestAnimationFrame` scheduler was restored.
- Measured game-loop ticks in the headless test container (software rendering, where `requestAnimationFrame` is itself throttled to a few frames per second and the renderer sometimes stalls for hundreds of milliseconds): best of three 1.3 s windows were about **5 ticks/s at 1×, 32 ticks/s at 0.5×, 29 ticks/s at 2× and 18 ticks/s at 3×** (full per-window numbers are in the evidence report). On a normal GPU-accelerated browser, 1× runs at the game's usual speed and 2×/3× drive the loop at up to 120/180 ticks per second.

### 🎯 Fan Rating 100%

Sets the team's fan rating (`gmlfans`) to **100%** and saves the game. Verified live: the live value became 100, the panel showed `Fans: 100%`, the save contained `fans=100`, and the game awarded its "Get 100% fan rating" achievement. Fan rating affects the game's fan-rating display and its coin-reward thresholds.

### ♻️ Reload Page (vanilla)

Reloads the game frame (`location.reload()` inside the `gdn.poki.com` frame) to the original game without the menu. The panel disappears; paste it again to reinstall (your panel settings are kept). Verified live: the frame reloaded with no panel/runtime globals, the saved credits/fans reloaded as 112,345 / 100, and re-pasting showed those saved values in the panel. **F5** on the Poki page also returns vanilla, with the game's save data intact.

### 🖱️ Draggable Panel

Move the panel anywhere over the game frame and minimise it to the title bar. While you type in the panel, the game's keyboard handlers are blocked so typing a credit amount does not press game keys.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets the Poki Retro Bowl build (GameMaker HTML5; leaf `806e2242-...gdn.poki.com/9a5a5ef4-.../index.html`, `html5game/RetroBowl.js` 7.18 MB). The menu relies on the runtime's global functions/objects (`GetWithArray`, `YYASSET_REF`, `gml_Script_s_savegame`, `game_set_speed`) and the save controller object `0x56` with fields `gmlcoach_credit` / `gmlfans`. If those are missing, the status line reports `Waiting for Retro Bowl to finish loading...` instead of pretending success.
- **Paste inside the game frame.** Retro Bowl is embedded in a cross-origin `*.gdn.poki.com` frame; pasting on the top `poki.com` page shows an alert explaining how to pick the frame.
- **Local save edits.** Set Credits, +100,000, Fan Rating 100% and the Infinite Credits lock write the game's own local save (`RetroBowl.0.savedata.ini`, about 260 KB in local storage). There is no backup/restore button in the menu; the live test backed up the original `RetroBowl.*` keys and restored them afterwards (restore verified key-for-key). Real-money purchases and the online/account side of the game are untouched; the menu sends nothing.
- **Time Warp measurement is approximate in this headless container.** The test machine renders Retro Bowl in software at very low frame rates (requestAnimationFrame delivered ~3–9 ticks/s) and the scheduler sometimes stalled for hundreds of milliseconds, so wall-clock speed ratios were noisy. The exact, verified parts are the runtime's target frame rate (`game_get_speed(0)` = 30/60/120/180), the timer intervals requested (33/8/6 ms), and the restored requestAnimationFrame scheduler at 1×; the measured tick counts are reported honestly in the evidence and summarized above. Real-GPU/60 Hz behaviour was not tested.
- **Infinite Credits cap.** Credits are capped by the menu at 99,999,999; the game itself may display or handle large values differently.
- **Test setup and coverage.** Live evidence is from headless Chromium (software WebGL, 1280×800) against `https://poki.com/en/g/retro-bowl`; all required checks passed with 0 menu-caused console/page errors. The live run created a new career (through the intro screens) in a fresh browser profile, then verified the panel/UX, the credits lock and editor, Fan Rating 100%, Time Warp targets/intervals/ticks, Reload Page → vanilla with the save persisted and reloaded, re-paste, and F5 → vanilla, and finally restored the original save keys. The automated run drove the intro screens with held mouse clicks (the GameMaker input loop ignored very short clicks at low headless fps) and used the GameMaker runtime globals for checks; a full football match, gameplay balance, other Retro Bowl builds/platforms, mobile and real-GPU rendering were not exercised.
- **Console noise.** The outer Poki page logs its own ad/analytics messages; none of them were caused by the menu. The game itself logs normal GML debug lines (room names, save status) to the console.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console in the `*.gdn.poki.com` game frame.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted. On the cross-origin Poki page this only reaches the top frame and shows the frame-selection alert.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{on, speed}` in local storage under `__glc_retrobowl_settings_v1`.
- **Vanilla button.** Click **Reload Page** or press **F5** on the Poki page to reload the original game without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Retro Bowl on Poki ↗](https://poki.com/en/g/retro-bowl)

Retro Bowl cheat menu · folder `retro-bowl/` · part of [Game Hack Menu](../README.md).
