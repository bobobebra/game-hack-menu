# Friday Night Funkin' Cheat Menu

A paste-in cheat panel for the Newgrounds HTML5 build of Friday Night Funkin'. It adds a God Mode health guard, music-speed Time Warp, Auto Play (the game's own Bot Play), a score editor and a Complete Song button.

`No extension` · `Chrome DevTools` · `Address bar javascript:` · `Single-file menu` · `Newgrounds HTML5 build`

| At a glance | | |
|---|---|---|
| **Health guard** | God Mode — missed notes can't bring your health to zero | |
| **0.5×–3×** | Time Warp music speed (pitch follows) | |
| **Bot Play** | Auto Play — the game auto-hits player notes | |
| **Score editor** | set any score · +100,000 | |
| **Complete Song** | end the song via the game's own end-song routine | |
| **1 file** | [`cheat-menu.js`](cheat-menu.js) | |

The menu itself runs locally in your browser and makes no network requests. It changes only client-side gameplay state in your tab; the game's own normal behaviour (including its usual Newgrounds score submission at song end) still runs.

## How to run

1. Open the game on Newgrounds: <https://www.newgrounds.com/portal/view/770371>
   - Newgrounds embeds the game in a cross-origin frame (`uploads.ungrounded.net`). Either open that **game frame URL directly** or stay on the Newgrounds page and select the `uploads.ungrounded.net` frame in the DevTools **Console** context dropdown before pasting.
2. Press **F12** (or `Ctrl` + `Shift` + `J`), open the **Console** tab, paste the whole [`cheat-menu.js`](cheat-menu.js) (or the loader command below) and press **Enter**.
3. The loader fetches the page and `Funkin.js`, exposes the game's classes and reboots the game once with the panel attached. The panel appears top-right from the reboot onward.
4. Wait for the **TOUCH HERE TO PLAY!** splash to finish loading, pause a moment (the game ignores very early clicks), then click the game once.
5. Play: at the title press **Enter**, choose **Story Mode**, pick a week and press **Enter**. Press **F5** to reload the original page = vanilla.

### Chrome DevTools

Paste this in the console (in the game frame's context), or paste the full [`cheat-menu.js`](cheat-menu.js):

```js
fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/friday-night-funkin/cheat-menu.js').then(r=>r.text()).then(eval)
```

### Address bar

Open the game frame URL directly first, then type `javascript:` by hand, paste the rest on the same line and press Enter. (The automated tests used the DevTools Console loader; the address-bar route was not exercised in them and depends on your browser allowing `javascript:` URLs.)

```text
javascript:fetch('https://raw.githubusercontent.com/bobobebra/game-hack-menu/main/friday-night-funkin/cheat-menu.js').then(r=>r.text()).then(eval)
```

> 💡 **One-time reboot.** The loader has to patch `Funkin.js` to expose the game classes, so the game restarts once when you paste it (you will see the preloader again). The menu does not persist across a reload — paste it again after F5.

## What the menu does

The panel is draggable and minimisable, and your settings are remembered between sessions.

### 🛡️ God Mode (Health Guard) — main switch

A guard around the game's play-state update: before each update, if your health is below 1.0 it is raised back to 1.0. Since the game's game-over check only fires when health reaches 0, missed notes can no longer kill you.

- **ON:** you keep playing through missed notes; misses still break your combo and cost score like normal. Status shows `ACTIVE — health floor 1.0`.
- **OFF:** health behaves normally again and you can fail like in vanilla. Status shows `Off — normal health and game over.`
- At the title or in menus the status shows `Armed` until a song starts.
- The guard runs before the game's own update. Actions that set health to 0 *inside* an update — such as the game's reset key — can still end the run.

### ⏩ Time Warp (Music Speed)

Change the song speed from **0.5× to 3×** with the slider or the **0.5× / 1× / 2× / 3×** chips.

- Sets the game's own playback rate and applies it to the song's instrumental and vocals audio, so the chart and music speed up or slow down together.
- Like any playback-rate change it **changes pitch too** (higher = faster/higher, lower = slower/deeper).
- **1×** returns to normal speed. The chosen speed is kept and re-applied when the next song starts.

### 🤖 Auto Play (Bot Play)

Turns on the game's built-in **Bot Play** flag.

- **ON:** player notes are hit automatically as perfect; the score HUD shows `Bot Play Enabled` and missed notes no longer drain your health. Verified live: after Bot Play was switched on (with Time Warp 2×), the game's Bot Play path auto-hit an arriving player note (the player strumline's own `hitNote()` call was observed) within ~12 s.
- **OFF:** returns to manual play and the normal `Score: …` HUD returns; the auto-hit counter stopped after switching it off.

### 🎯 Score & Song

- **Set Score** — type a non-negative whole number and click **Set Score** (or press Enter in the box) to set the current song's score; decimals are rounded down and invalid/negative entries become 0. The HUD updates immediately. **+100,000** adds 100,000 to the current score.
- **Complete Song** — calls the game's own end-song routine (`endSong(true)`), marking the song as ended and heading to the results screen. It refuses (with a toast) while the countdown is still running, while you are dying / on the Game Over screen, while the pause menu is open, or before song data is loaded.

### ♻️ Reload Page (vanilla)

Reloads the page. The menu must be pasted again after the reload; your settings are kept.

### 🖱️ Draggable Panel

Move the panel anywhere on the page, minimise it to the title bar, and keep your God Mode / speed / Auto Play settings between sessions. While you click or type inside the panel, the game's keyboard handlers are blocked so typing a score does not press game keys.

## Good to know

Scope, limits, and caveats for this hack.

### ⚠️ Limitations

- **Build-specific.** Targets the Newgrounds HTML5 build (`Funkin.js` ≈ 16.5 MB, HaxeFlixel / Lime / OpenFL, Haxe 4.3.7). The loader injects at the `flixel_FlxG.__name__ = "flixel.FlxG";` anchor and shows an alert if that anchor is missing; if the class registry changes in another way, the panel status reports `PlayState class missing` instead of faking success.
- **Game frame required.** The loader must run in the game frame's own context (`uploads.ungrounded.net/alternate/...`). On the Newgrounds portal page choose that frame in the DevTools console context, or open the frame URL directly; pasting in the top Newgrounds frame shows an alert explaining this.
- **One-time reboot and click timing.** Pasting the menu reboots the game once (the preloader runs again) because the loader patches `Funkin.js` before re-instantiating the game. Wait for **TOUCH HERE TO PLAY!**, pause briefly, then click once — the game ignores input until its preloader finishes and can ignore a click made too early.
- **God Mode is a health floor, not blanket invincibility.** It restores health to 1.0 before each update so missed notes alone don't trigger game over. Missing notes still break combo and cost score, and anything that sets health to 0 inside an update (the game's reset key) can still fail. The status line's "you can't fail" refers to missed-note damage.
- **Time Warp changes pitch.** It uses the game's own playback rate and Howler audio rate for the instrumental and vocals. In the final automated check the music clock advanced about 2.55× the 1× baseline at 2× speed, about 0.68× at 0.5× speed, and about 0.99× after returning to 1×, with playback rate and audio pitch exactly 2 / 0.5 / 1 (the conductor and music clocks moved in lockstep). Headless Chromium's audio clock is heavily throttled under software rendering (the game logged "Normal Conductor Update — are you lagging?" warnings), so absolute wall-clock ratios are not exact; 1× is always the game's untouched rate.
- **Auto Play uses the game's Bot Play.** Bot-played runs are flagged by the game itself (the HUD shows `Bot Play Enabled`); whether such a score counts for leaderboards is the game's own behaviour. The menu only flips the local flag.
- **Score and Complete Song are client-side.** Score edits go into the current song's score and HUD; Complete Song calls the game's own end-song path (`endSong(true)`) with that score. The final run exercised it with a non-zero edited score (1,334,367): `isSongEnd` became true within 1 s and the song ended; the game's end-song flow loads the results screen from there (the automated run did not wait for that screen). The game's normal Newgrounds score submission still runs on its own (the menu sends nothing).
- **Test-environment accommodations.** The live verification ran in a headless Chromium container with a 2.5 GB memory limit. To fit, the tests set the optional low-memory audio flag `window.__GLC_FNF_MP3_HTML5__ = true` before pasting (streams non-song `.mp3` sources — menus, SFX, game-over audio — with HTML5 Audio instead of WebAudio decoding; song tracks under `/songs/` stay WebAudio) and skipped the optional cutscene `videos` library load for the test song. Neither changes gameplay logic, scoring or the menu.
- **Test setup and coverage.** Live evidence comes from four headless Chromium (software WebGL, 1280×800) runs, all passing with 0 menu-caused console/page errors: (1) loader/UI/song/God-ON guard/Time Warp/score/Complete Song, (2) God-OFF death → Game Over → retry, (3) Auto Play hits and switch-off, (4) F5 → vanilla and wrong-page alert. Navigation through the title/menus in the automated runs drove the game's own routines (`TitleState.skipIntro()` + `moveToMainMenu()`, the main-menu `accept()`, and `StoryMenuState.selectLevel()`) because synthetic Enter key events proved unreliable under headless frame stalls — real keyboard play through those menus was not exercised end-to-end in the final automated runs. The Auto Play run used TimeWarp 2× to reach the sparse tutorial notes sooner and counted one auto-hit before switching it off. Real-GPU/60 fps, Firefox/Safari, mobile and other FNF builds are unverified.

### 🧭 Notes

- **No extension.** Run it from the DevTools Console, or use the address-bar command on the game frame page.
- **Address bar on Chrome.** Type `javascript:` by hand; Chrome strips the scheme if the whole command is pasted.
- **Fresh copy.** The loader command pulls this folder's `cheat-menu.js` from the repository, so you always run the file shown here.
- **Optional low-memory audio.** Set `window.__GLC_FNF_MP3_HTML5__ = true` in the console before pasting the loader to stream non-song `.mp3` sources with HTML5 Audio instead of WebAudio decoding (intended to reduce audio memory on low-RAM machines; only the headless test used this flag, and the normal WebAudio path was live-verified through the title/menus in earlier runs, not through a full song in this container).
- **Settings key.** The panel saves `{god, speed, bot}` in local storage under `__glc_fnf_settings_v1`.
- **Vanilla button.** Press **F5** to reload the original page without the menu.

---

[Open `cheat-menu.js`](cheat-menu.js) · [Run instructions](../README.md) · [Open Friday Night Funkin' on Newgrounds ↗](https://www.newgrounds.com/portal/view/770371)

Friday Night Funkin' cheat menu · folder `friday-night-funkin/` · part of [Game Hack Menu](../README.md).
