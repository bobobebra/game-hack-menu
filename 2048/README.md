# 2048 Cheat Menu

The 2048 hack menu, packed into one paste-in script. A small floating panel gives you God Mode with game-over rescue, a 30-move undo history, a score editor, a 2048 tile button and an animation speed slider without installing anything.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu`

| At a glance | |
|---|---|
| **1 guard** | locked boards clear a low tile instead of ending |
| **30 moves** | undo history |
| **999,999** | score and best score in one click |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) |

Everything runs locally in the page. No account, server, or external save service is involved.

## How to run

2048 runs as a normal top-level page on 2048game.com (the classic open-source 2048 by Gabriele Cirulli), so no frame switching is needed.

1. Open <https://2048game.com/>.
2. If the privacy bar covers the bottom of the page, click **AGREE**.
3. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
4. The panel appears in the top-right corner. Make **one move** with the arrow keys (or a swipe): the menu latches onto the running game and the status flips from `Armed` to `ACTIVE` (or `Off`).
5. Press **F5** to reload the original page = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/2048/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/2048/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Make one move after pasting.** 2048 creates its game object inside a private closure, so the menu connects on the first arrow key / swipe (the board already on screen is kept). Press **F5** at any time to return to vanilla.

## What the menu does

The panel is draggable and minimisable, and your toggles are remembered.

### 🛡️ God Mode — Live toggle

A locked board no longer ends your run while it is on.

- When a move fills the board with no moves left, the game sets its game-over state; the menu catches that right after the move, removes the lowest tile (a 2 if there is one) so a move exists again, clears the "Game over!" overlay, and re-saves the game state. Your score is kept and the rescue counter goes up.
- Turning it on while you are already on the Game Over screen rescues that board too.
- Switch it off and a full board ends the run normally again: the GAME OVER overlay appears and the game clears its saved state like vanilla.

### ↩️ Undo Last Move

Every move snapshots the board before it happens, so one click puts the board and score back the way they were.

- Keeps up to **30 moves** of history for the current game.
- Works with the game's own state format: grid, score, won / keep-playing flags and the saved `gameState` all go back together.

### 🏆 Set Score + Best to 999,999

One click sets the live run score to **999,999** and writes the same value as your saved best score.

- The HUD updates immediately and the score keeps counting normally from there.
- Saves the game state in the game's own format.

### 🎯 Biggest Tile → 2048

Turns your highest tile into a **2048** tile in one click (rendered in its gold 2048 style and saved).

- This button does **not** trigger the "You win!" banner by itself: the game only sets `won` on a merge that creates 2048, so merge two 1024 tiles in play to see it the normal way.

### 🔄 New Game (keep cheats)

Starts a fresh two-tile board without reloading the page, so the panel and cheats stay put.

- Clears the undo history and resets the score for the new run.

### ⏩ Time Warp — tile animation speed

2048 is turn-based and has no game clock, so the speed slider scales the board's animations instead of a simulation.

- Range **0.25× – 3×** with chips for 0.5×, 1×, 2× and 3×. At 1× every animation runs at its original duration.
- At 2× the tile slide takes 50 ms instead of 100 ms and the pop/appear animations run in half the time; at 0.5× everything is twice as slow. The score pop-up and game-over fade scale the same way.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your settings between reloads. While you click or type inside the panel, the game's keyboard handlers are blocked so the board does not react by accident.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets 2048game.com's copy of the classic 2048 code (`js/game_manager.js`, `js/html_actuator_local.js`, local storage keys `gameState` and `bestScore`). If the site changes its engine, the hooks may not bind; the status line reports `Armed` instead of faking success.
- **One move to connect.** The page creates its `GameManager` inside a private callback, so the menu wraps the shared prototype methods and latches on when you make your first move (or when the board next redraws). Before that, the status says `Armed - make one move...` and the action buttons ask for one move.
- **God Mode is a rescue.** When the board locks, the menu clears the lowest tile and continues — you keep your score and the game keeps going, but the cleared tile is gone. It is not invincibility against a full board.
- **Undo scope.** History starts when the menu is pasted (seeded from the saved game if a game is in progress), holds at most 30 moves, and is cleared by New Game or a page reload. Undo restores the board and score; it does not rewind the best-score value.
- **Biggest Tile → 2048 does not trigger the win banner by itself.** The classic game only sets `won` when a merge creates 2048, so merge two 1024s (or keep playing) to see "You win!".
- **Time Warp is animation speed only.** 2048 is turn-based; there is no simulation clock to scale. Verified in the panel: tile slide transition 0.1 s → 0.05 s at 2×, 0.2 s at 0.5×, 0.033 s at 3×, and the appear animation 0.25 s → 0.125 s at 2×, returning to 0.1 s / 0.25 s at 1×.
- **Ad-heavy page.** 2048game.com loads a large ad stack that logs many third-party network errors in the console (CORS / 451 / failed requests) before and while the menu is active. Those come from the site's ad scripts; the menu and game code produced **zero page errors and zero own console errors** during verification, and every cheat worked with the ad stack running.
- **Privacy bar.** The consent bar at the bottom of the page must be dismissed with **AGREE** before clicking the lower part of the board (the menu panel is above it).
- **Single-player scope.** The menu changes local client state only; no account, server or leaderboard is touched.
- **Browser coverage.** Tested in Chromium (headless Chrome) through the DevTools console; aimed at Chromium-based browsers.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings key.** The panel saves `{god, speed}` in local storage under `__glc_2048_settings_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open 2048 ↗](https://2048game.com/)

2048 hack menu · folder `2048/` · part of [Game Hack Menu](../README.md).
