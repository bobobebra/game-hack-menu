# Game Hack Menu

Paste-in cheat menus for browser games. No extensions, no installs — run them from Chrome DevTools or from the address bar with `javascript:`.

| Game | Folder | Info panel |
|---|---|---|
| Snow Rider 3D | [`snow-rider-3d/`](snow-rider-3d/) | [`README.md`](snow-rider-3d/README.md) |
| Geometry Dash Lite | [`geometry-dash-lite/`](geometry-dash-lite/) | [`README.md`](geometry-dash-lite/README.md) |
| Slope | [`slope/`](slope/) | [`README.md`](slope/README.md) |
| Run 3 | [`run-3/`](run-3/) | [`README.md`](run-3/README.md) |
| Moto X3M | [`moto-x3m/`](moto-x3m/) | [`README.md`](moto-x3m/README.md) |
| Tunnel Rush | [`tunnel-rush/`](tunnel-rush/) | [`README.md`](tunnel-rush/README.md) |
| Drift Boss | [`drift-boss/`](drift-boss/) | [`README.md`](drift-boss/README.md) |
| 2048 | [`2048/`](2048/) | [`README.md`](2048/README.md) |
| Chrome Dino Game | [`chrome-dino/`](chrome-dino/) | [`README.md`](chrome-dino/README.md) |
| OvO | [`ovo/`](ovo/) | [`README.md`](ovo/README.md) |
| Fireboy and Watergirl | [`fireboy-and-watergirl/`](fireboy-and-watergirl/) | [`README.md`](fireboy-and-watergirl/README.md) |
| Slither.io | [`slither-io/`](slither-io/) | [`README.md`](slither-io/README.md) |
| Agar.io | [`agar-io/`](agar-io/) | [`README.md`](agar-io/README.md) |
| Cookie Clicker | [`cookie-clicker/`](cookie-clicker/) | [`README.md`](cookie-clicker/README.md) |
| Friday Night Funkin' | [`friday-night-funkin/`](friday-night-funkin/) | [`README.md`](friday-night-funkin/README.md) |
| Stickman Hook | [`stickman-hook/`](stickman-hook/) | [`README.md`](stickman-hook/README.md) |
| Paper.io 2 | [`paper-io-2/`](paper-io-2/) | [`README.md`](paper-io-2/README.md) |
| Retro Bowl | [`retro-bowl/`](retro-bowl/) | [`README.md`](retro-bowl/README.md) |
| Basketball Stars | [`basketball-stars/`](basketball-stars/) | [`README.md`](basketball-stars/README.md) |
| Little Alchemy 2 | [`little-alchemy-2/`](little-alchemy-2/) | [`README.md`](little-alchemy-2/README.md) |

## Option 1 — Chrome DevTools

1. Open the game using the link in its section below.
2. Press **F12** (or `Ctrl` + `Shift` + `J`) and open the **Console** tab.
3. Paste the game's **Console loader** command below and press **Enter**.
   - You can also paste the whole `cheat-menu.js` file instead.
   - If Chrome asks before letting you paste, type `allow pasting` in the console first.
4. The menu loads inside the game. Press **F5** to go back to vanilla.

## Option 2 — Address bar (`javascript:`)

1. Open the game using the link in its section below.
2. Click the address bar and **type** `javascript:` by hand (Chrome strips it when pasted).
3. Paste the rest of the **Address bar** command below on the same line and press **Enter**.
4. The menu loads inside the game. Press **F5** to go back to vanilla.

---

## Snow Rider 3D

Open the playable game frame directly:

<https://html5.gamedistribution.com/rvvASMiM/3b79a8537ebc414fb4f9672a9b8c68c8/index.html>

> Snow Rider 3D runs in a cross-origin frame on `snowrider3d.com`, so the address bar method must be run on the direct link above. If you already clicked Play on `snowrider3d.com`, open DevTools → Console, pick the `html5.gamedistribution.com` frame in the context dropdown, and run the Console loader there.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/snow-rider-3d/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/snow-rider-3d/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Geometry Dash Lite

1. Open <https://geometrylitepc.net/>.
2. Click **Consent** if the cookie dialog appears.
3. Click **Play now** and wait for the game to load.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/geometry-dash-lite/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/geometry-dash-lite/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Slope

Open the official Y8 game page directly:

<https://storage.y8.com/y8-studio/unity_webgl/Gani/slope_2026_v2/>

> On `y8.com` the game runs in a cross-origin `storage.y8.com` frame, so a snippet pasted on the y8.com page cannot reach it. Use the direct link above, or click **Play** on y8.com, open DevTools → Console, pick the `storage.y8.com` frame in the context dropdown, and run the Console loader there.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slope/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slope/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Run 3

Open the official HTML5 beta directly:

<https://player03.com/run/3/beta/>

> Run 3 is a top-level page (no iframe). Pasting the loader restarts the game in a fresh embedded copy on the same page and puts the panel in the top-right corner. The site's Content-Security-Policy blocks `javascript:` URLs in current Chrome, so use the **DevTools Console** command below (press F12, open the Console tab, paste, press Enter). Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/run-3/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/run-3/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Moto X3M

Open Moto X3M on Poki:

<https://poki.com/en/g/moto-x3m>

> Moto X3M runs in a cross-origin `*.gdn.poki.com` frame, so the snippet must be pasted INSIDE the game frame. Dismiss the privacy dialog with **AGREE**, click **Play**, press **Space** on the level map, then open DevTools → Console, pick the `*.gdn.poki.com` `index.html` frame in the context dropdown, and paste the Console loader below. Pasting on the poki.com top page only shows an alert with these instructions. **Unlock All** / **Restore Original Save** reload the game frame; paste the menu again after the menu screen returns. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/moto-x3m/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/moto-x3m/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Tunnel Rush

Open Tunnel Rush on Poki:

<https://poki.com/en/g/tunnel-rush>

> Tunnel Rush runs in a cross-origin `*.gdn.poki.com` frame, so the snippet must be pasted INSIDE the game frame. Dismiss the privacy dialog with **AGREE**, then open DevTools → Console, pick the `*.gdn.poki.com` `index.html` frame in the context dropdown, and paste the Console loader below. Pasting on the poki.com top page only shows an alert with these instructions. The loader restarts the game in a self-contained same-origin copy (no ad breaks) with the menu panel; press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/tunnel-rush/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/tunnel-rush/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Drift Boss

Open the playable Drift Boss page directly on Y8's storage host (top-level page, no iframe):

<https://storage.y8.com/y8-studio/html5/common/drift_boss_v3/?key=8465263&value=238115>

> Wait 10–25 seconds for the menu. If the Y8 **Consent** dialog appears, click **Consent**. Click the blue **Play** triangle and get into a run through the tutorial/booster screens, then press F12, open the Console tab and paste the Console loader below. You can also paste while the menu or tutorial is up: the status shows `Armed` and switches to `ACTIVE` once a run is live. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/drift-boss/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/drift-boss/cheat-menu.js').then(r=>r.text()).then(eval)
```

## 2048

Open 2048 directly (top-level page, no iframe):

<https://2048game.com/>

> Click **AGREE** on the privacy bar if it covers the board. Press F12, open the Console tab and paste the Console loader below. The panel appears top-right; make **one move** with the arrow keys (or a swipe) so the menu connects to the running game (`Armed` → `ACTIVE`). Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/2048/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/2048/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Chrome Dino Game

Open the Chrome T-Rex runner directly (top-level page, no iframe):

<https://wayou.github.io/t-rex-runner/>

> Press F12, open the Console tab and paste the Console loader below. The panel appears top-right; press **Space** to start a run (or paste mid-run). Score and "HI" digits are drawn under the panel's default spot — drag the panel by its header to watch them. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/chrome-dino/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/chrome-dino/cheat-menu.js').then(r=>r.text()).then(eval)
```

## OvO

Open the playable OvO page directly (top-level page, no iframe):

<https://html5.gamedistribution.com/rvvASMiM/1377b99c10284c229423118a941af3b1/index.html>

> Wait for the OvO logo / main menu. Press F12, open the Console tab and paste the Console loader below. The panel appears top-right under the timer; press **PLAY** in the game to start Level 1. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/ovo/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/ovo/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Fireboy and Watergirl

Open the playable Fireboy and Watergirl 1 page directly (top-level page, no iframe):

<https://html5.gamedistribution.com/rvvASMiM/a55c9cc9c21e4fc683c8c6857f3d0c75/index.html>

> Click **PLAY** on the Agame splash (skip the ad if one plays; click **Consent** if a cookie dialog covers the page), then **PLAY** on the title screen to start Level 1. Press F12, open the Console tab and paste the Console loader below. The panel appears top-right and shows `Armed` until a level is running. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/fireboy-and-watergirl/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/fireboy-and-watergirl/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Slither.io

Open Slither.io directly (top-level page, no iframe; a desktop Chrome user agent may be required to get past the site's CDN):

<https://slither.io/>

> **Local-only helper (online game).** Slither.io is server-authoritative, so this menu only changes your own view and input: a local camera zoom (0.25×–3×) and a boost toggle that holds the game's own accelerate flag. It does not change your mass, size or survival on the server.
>
> Press F12, open the Console tab and paste the Console loader below (at the menu or in a match). The panel appears top-right; type a nickname and click **Play** to enter a match. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slither-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/slither-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Agar.io

Open Agar.io directly (top-level page, no iframe; a desktop Chrome user agent may be required to get past the site's CDN 403 check):

<https://agar.io/>

> **Local-only helper (online game).** Agar.io is server-authoritative, so this menu only changes your own tab: a camera zoom that drives the game's `core.playerZoom`, display toggles (dark theme, show mass, greyscale colours, hide minimap), and Split/Eject macro buttons that call the game's own `core.split()`/`core.eject()`. It does not change your mass, size, XP or survival on the server.
>
> Dismiss the privacy dialog(s) with real clicks, click **Play** and wait for your cell to spawn. Press F12, open the Console tab (context `top`) and paste the Console loader below. The panel appears top-right. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/agar-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/agar-io/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Cookie Clicker

Open the official Cookie Clicker page directly (top-level page, no game iframe):

<https://orteil.dashnet.org/cookieclicker/>

> **Single-player local save.** Dismiss the Google consent layer if it covers the page, choose **English** if the language list appears (the page reloads once), and wait for the big cookie. Press F12, open the Console tab and paste the Console loader below. The panel appears top-right: Auto Golden Cookies (main switch), Spawn Golden Cookie, Time Warp 0.25×–3×, Add Cookies, CpS boost, Mega Click ×100, Save Backup / Restore Backup, Unlock Everything (RuinTheFun) and Reload Page. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/cookie-clicker/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/cookie-clicker/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Friday Night Funkin'

Open the Newgrounds HTML5 game first: <https://www.newgrounds.com/portal/view/770371> — the game runs in a cross-origin frame, so either open the `uploads.ungrounded.net` game frame URL directly or pick that frame in the DevTools Console context dropdown before pasting.

> **Single-player local cheats.** The loader fetches the page and `Funkin.js`, exposes the game's classes and reboots the game once with the panel attached. Wait for the **TOUCH HERE TO PLAY!** splash, then click the game once. Panel features: God Mode (health guard), Time Warp music speed 0.5×–3×, Auto Play (Bot Play), Set Score / +100,000, Complete Song and Reload Page. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/friday-night-funkin/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/friday-night-funkin/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Stickman Hook

Open Stickman Hook on Poki:

<https://poki.com/en/g/stickman-hook>

> Stickman Hook runs in a cross-origin `*.gdn.poki.com` frame, so paste the snippet INSIDE the game frame: dismiss any privacy dialog, open DevTools → Console, pick the `*.gdn.poki.com` `index.html` frame in the context dropdown, and paste the Console loader below. Pasting on the poki.com top page only shows an alert with these instructions. The loader restarts the game in a self-contained same-origin copy (Poki ad SDK replaced by a tiny stub, so no ad breaks) with the panel attached. Panel features: God Mode (auto-rescue hook when you fall), Time Warp game speed 0.5×–3×, Level Select, Complete Level, Unlock All Skins and Reload Page. Press **F5** on the Poki page (or click **Reload Page**) for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/stickman-hook/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/stickman-hook/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Paper.io 2

Open Paper.io 2 on CrazyGames:

<https://www.crazygames.com/game/paper-io-2>

> Paper.io 2 runs in a cross-origin `paper-io-2.game-files.crazygames.com` frame, so paste the snippet INSIDE that game frame: open DevTools → Console, pick the `paper-io-2.game-files.crazygames.com` `index.html` frame in the context dropdown, and paste the Console loader below. Pasting on the portal page only shows an alert with these instructions. The game frame reloads in place with the panel attached. Panel features: **Local Helper Mode** (local-only helper; online game, server decides territory/scores), **Camera Zoom 0.5×–3×** (local camera FOV), **Hide HUD**, **Reset View** and **Reload Game**. Press **F5** on the portal for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/paper-io-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/paper-io-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Retro Bowl

Open Retro Bowl on Poki:

<https://poki.com/en/g/retro-bowl>

> Retro Bowl runs in a cross-origin `*.gdn.poki.com` frame, so paste the snippet INSIDE the game frame: dismiss any privacy dialog, open DevTools → Console, pick the `*.gdn.poki.com` `index.html` frame in the context dropdown, and paste the Console loader below. Pasting on the poki.com top page only shows an alert with these instructions. The menu installs in place (no page reload) using the game's own local save: **Infinite Credits** main switch (credits topped up at 999,999), **Set / +100,000 credits**, **Time Warp** game speed 0.5×–3×, **Fan Rating 100%** and **Reload Page**. Press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/retro-bowl/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/retro-bowl/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Basketball Stars

Open Basketball Stars on Poki:

<https://poki.com/en/g/basketball-stars>

> Basketball Stars runs in a cross-origin `*.gdn.poki.com` frame, so paste the snippet INSIDE that game frame: dismiss the privacy dialog with **AGREE**, open DevTools → Console, pick the `*.gdn.poki.com` `index.html` frame (title "Basketball Legends") in the context dropdown, and paste the Console loader below. Pasting on the poki.com top page only shows an alert with these instructions. The loader rewrites the frame in place (Poki blocks blob-URL navigation) with the panel attached. Browser build is local (1P vs CPU / local 2P), not online multiplayer; score/speed/clock edits are current-match, in-memory only. Panel features: **Helper Mode** (local match helper), **Game Speed 0.5×–3×**, **Freeze clock**, **P1/P2 +1/+2/+3 score and reset**, **Backup/Restore** local save keys and **Reload Game**. Press **F5** on the portal for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/basketball-stars/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/basketball-stars/cheat-menu.js').then(r=>r.text()).then(eval)
```

## Little Alchemy 2

Open Little Alchemy 2 on the official site:

<https://littlealchemy2.com/>

> This is a top-level page (no game iframe): open DevTools → Console, paste the Console loader below on `https://littlealchemy2.com/` itself, and press Enter. Pasting elsewhere shows an alert. If you paste on the title screen, click **PLAY** and the panel attaches when the game data loads. Panel features: **Unlock All Elements** main switch (unlocks all 719 discoverable elements in the game's own encyclopedia/history; OFF restores your own history), **Time Warp** animation speed 0.5×–3× (CSS animations/transitions), **Recipe Lookup** (read-only hint: type an element name to see its ingredients) and **Reload Page**. It edits the game's local save history; press **F5** for vanilla.

**DevTools Console**

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/little-alchemy-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

**Address bar**

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/little-alchemy-2/cheat-menu.js').then(r=>r.text()).then(eval)
```

---

Each game folder holds its `cheat-menu.js` and a `README.md` info panel listing its features, run steps and notes — open the folder on GitHub to see it rendered. To add another game, create a new folder with those two files and add a row to the table above.
