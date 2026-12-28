# Cookie Clicker Cheat Menu

A paste-in cheat panel for the official Cookie Clicker browser game. It adds cookies, boosts income, multiplies your clicks, claims and spawns golden cookies, speeds up the game clock, unlocks everything, and takes real save backups you can restore.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Single-player local save`

| At a glance | | |
|---|---|---|
| **Auto goldens** | claims golden cookies + spawns one every 8 s | |
| **0.25×–3×** | Time Warp game-tick speed | |
| **+1M / +1B / custom** | Add Cookies via `Game.Earn` | |
| **×10 / ×100** | CpS boost · **Mega Click ×100** | |
| **Backup / Restore** | byte-identical save snapshot · **Unlock Everything** | |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) | |

Everything runs locally in the page. No account, server, or external save service is involved — Cookie Clicker is a single-player game with a local browser save.

## How to run

1. Open <https://orteil.dashnet.org/cookieclicker/> in a desktop browser. Dismiss the Google consent layer if it covers the page, pick **English** if the language list appears (the page reloads once), and wait until the big cookie and the cookie counter are visible.
2. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
3. The panel appears in the top-right corner. Press **F5** to reload the untouched page = vanilla.

### Chrome DevTools

Paste this in the console, or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/cookie-clicker/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Type `javascript:` by hand, paste the rest on the same line, press Enter. The game is a top-level page, so no frame selection is needed (if your browser blocks `javascript:` URLs, use the console command above).

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/cookie-clicker/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **Wait for the big cookie first.** The page starts loading the game behind the consent/language overlays; if you paste before the game is ready, the menu shows a short loading alert asking you to wait and paste again. Pasting twice never duplicates the panel.

## What the menu does

The panel is draggable and minimisable, and your settings are remembered between sessions.

### 🌟 Golden Cookies

- **Auto Golden Cookies — main switch.** While ON, the menu claims any golden cookie on screen (through the game's own shimmer `pop()`), and spawns a fresh golden cookie every 8 seconds with the game's normal golden-cookie logic. Golden-cookie clicks, Frenzy/Lucky buffs and achievements count normally. While OFF, golden cookies stay on screen until you click them.
  - At higher grandmapocalypse stages wrath cookies are claimed too, so Clot/Ruin effects are possible — that is normal golden-cookie behaviour.
- **Spawn Golden Cookie.** Drops a golden cookie immediately; useful when Auto Golden Cookies is OFF.

### ⏩ Time Warp

Change the game's simulation speed from **0.25× to 3×** with the slider or the **0.5× / 1× / 2× / 3×** chips.

- The menu wraps the game's own tick loop: above 1× it runs extra `Game.Logic()` ticks per frame, below 1× it skips frames; **1×** leaves the original loop untouched.
- This scales simulation ticks (income, golden-cookie timers, buff timers) — it does not make the browser render faster. At higher speeds the real-time speed-up is limited by how fast your browser can run the loop, and at 0.5× the display updates about half as often.

### 🍪 Cookies

- **Add Cookies** — `+1 Million`, `+1 Billion`, or type any custom amount. Uses the game's `Game.Earn`, so the cookies count toward cookies earned and unlock achievements normally.
- **CpS boost ×1 / ×10 / ×100** — multiplies cookies-per-second income on top of buffs, live in the HUD. **×1 normal** returns to the normal rate.

### 🖱️ Click Power

- **Mega Click ×100** — every click on the big cookie earns 100× its normal value (still one click). Other mouse clicks (menus, shop buttons) are untouched. Turn it off for normal clicks.

### 💾 Save & Progress

- **Save Backup** — flushes the real game save and stores its exact bytes in a separate local-storage slot (`__glc_cc_backup_v1`), with a summary of cookies, upgrades, achievements and bakery name.
- **Restore Backup** — loads that save back through the game's own import function and writes the exact bytes back to the game's save slot, so it survives reloading. The save is restored byte-for-byte.
- **Unlock Everything (RuinTheFun)** — calls the game's own `Game.RuinTheFun()` (all upgrades, achievements, 1e30 cookies, max specials). It keeps an existing backup; if you have none, it makes one automatically first. Revert with **Restore Backup**.
- **Reload Page (vanilla)** — reloads the page. The menu must be pasted again after the reload; your backup and settings are kept.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your speed / boost / click settings between sessions. While you click or type inside the panel, the game's keyboard handlers are blocked so typing a custom cookie amount does not trigger game hotkeys.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Verified on Cookie Clicker **v2.058** (`main.js?v=13h`, save key `CookieClickerGame`). If Orteil ships a new version, the `Game` functions, tick loop or save format this menu relies on could change.
- **Time Warp is tick scaling, not a guaranteed wall-clock multiplier.** The menu runs extra `Game.Logic()` ticks above 1× and skips frames below 1× (1× leaves the loop untouched). Tick counts were verified live (3× adds two extra ticks per loop, 2× adds one, 0.5× skips about every other frame, and income matches ticks × CpS ÷ 30). In the headless software-rendered test the page loop itself stalled for long stretches, so the four wall-clock income-ratio checks in the 37-check script failed while every other check passed (33/37; 0 menu errors) — on a slow browser the real-time speed-up can be lower than the chosen factor even though the tick scaling is correct.
- **Cloudflare on reload.** On the test date, reloading `orteil.dashnet.org` in the same headless session was intercepted by Cloudflare's "Just a moment…" challenge and never finished. Save persistence across reload and "reload comes back vanilla" were therefore verified by cold-loading the game in a fresh browser context seeded with the restored local storage — the exact save F5 would read — which loaded the byte-identical save, matched the restored game state, and showed no menu or hooks. On a normal desktop browser F5 is expected to work as usual.
- **Golden cookies are boosted.** Auto Golden Cookies spawns one every 8 seconds (natural cadence is 5–15 minutes), claims wrath cookies too, and produces the normal buffs and achievements.
- **Backup timing.** Restoring a save older than about a minute can legitimately trigger the game's normal offline-earnings logic. Backups live under `__glc_cc_backup_v1`, separate from the game's save, and survive reload; paste the menu again after a reload and click **Restore Backup** to use one.
- **RuinTheFun is one-way** except through **Restore Backup**. It does not buy buildings; it maxes upgrades, achievements, cookies and special levels.
- **Mega Click** only boosts clicks on the big cookie. It handles that click itself, so other page clicks are unaffected.
- **Ads, consent and site noise are not touched.** The consent dialog, language list and console messages from optional site data files (403 `cookieclickerinfo.json` etc.) come from the site; the menu itself caused **0** console/page errors while active.
- **Test setup.** Live evidence was recorded in headless Chromium (software GL) at 1280×800 with a desktop user agent; real-GPU/60 fps, Firefox/Safari, mobile and other Cookie Clicker builds are unverified.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on this top-level page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Settings keys.** The menu stores its settings in `__glc_cc_settings_v1` and your backup in `__glc_cc_backup_v1`. Your actual game save stays in the game's own key (`CookieClickerGame`).
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Cookie Clicker ↗](https://orteil.dashnet.org/cookieclicker/)

Cookie Clicker cheat menu · folder `cookie-clicker/` · part of [Game Hack Menu](../README.md).
