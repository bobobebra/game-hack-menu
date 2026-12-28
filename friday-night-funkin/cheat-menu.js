/*
 * ============================================================================
 *  FRIDAY NIGHT FUNKIN' — CHEAT MENU  (single-file paste-in console snippet)
 *  For the Newgrounds HTML5 build (HaxeFlixel / Lime / OpenFL):
 *    https://www.newgrounds.com/portal/view/770371
 *    (game frame: https://uploads.ungrounded.net/alternate/.../index.html)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open the Newgrounds game page and let the game frame load, or open the
 *       game frame's own URL directly (uploads.ungrounded.net/alternate/...).
 *       If you use the Newgrounds portal page, pick the game frame in the
 *       DevTools Console context dropdown (top frame is cross-origin).
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *       The loader fetches the page + Funkin.js, exposes the game's classes
 *       and reboots the game once with the cheat panel attached.
 *    3. Wait for the "TOUCH HERE TO PLAY!" splash, then click the game once
 *       (the game wants a click before it starts). F5 = vanilla.
 *
 *  CHEATS
 *    - God Mode (Health Guard): before each play update the health is kept at
 *      or above 1.0, so missing notes can never drop it to 0 and kill you.
 *      Misses still break your combo and score like normal. OFF = normal
 *      health and game over. (Pressing the game's own reset key still works.)
 *    - Time Warp (Music Speed): 0.5x - 3x. Sets the game's own playbackRate on
 *      the song and changes the music + vocals rate, so the chart follows the
 *      music at the chosen speed. Like any rate change, it changes pitch too.
 *    - Auto Play (Bot Play): turns on the game's built-in Bot Play flag, which
 *      auto-hits every player note as perfect. OFF returns to manual play.
 *    - Score: set the current song score to any number, or add 100,000.
 *    - Complete Song: calls the game's own endSong(true) to finish the song
 *      and go to the results screen with your current score.
 *    - Reload Page: fresh vanilla page.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: Newgrounds FNF HTML5 build (Funkin.js ~16.5 MB, Haxe 4.3.7
 *  HaxeFlixel/OpenFL; classes funkin.play.PlayState, funkin.Conductor,
 *  flixel.FlxG). A new build may move the injection anchor; the loader checks
 *  it and reports an error instead of faking success.
 * ============================================================================
 */
(function () {
  'use strict';

  var win = window, doc = document;

  /* ========================================================================
   *  RUNTIME  (stringified and re-installed inside the rebooted game page)
   * ====================================================================== */
  function glcRuntime() {
    'use strict';
    var win = window, doc = document;

    if (win.__GLC_FNF_BOOTED__ && win.__GLC && win.__GLC._diag && doc.getElementById('glc-panel')) {
      try {
        var pr = doc.getElementById('glc-panel');
        if (pr) pr.classList.remove('glc-min');
        if (typeof win.__GLC._diag.toast === 'function') win.__GLC._diag.toast('Cheat menu already installed.', 'ok', 2000);
      } catch (e0) { }
      return;
    }
    win.__GLC_FNF_BOOTED__ = true;
    try { win.__GLC_FNF_LOADING__ = 0; } catch (eLoad) { }

    // Optional low-memory audio mode: set `window.__GLC_FNF_MP3_HTML5__ = true` before pasting
    // to stream .mp3 sources with HTML5 Audio instead of decoding all of them with WebAudio.
    if (win.__GLC_FNF_MP3_HTML5__ && typeof win.Howl === 'function' && !win.Howl.__glcHtml5Mp3) {
      try {
        var OrigHowl = win.Howl;
        var Html5Mp3Howl = function (o) {
          o = Object.assign({}, o || {});
          var srcs = Array.isArray(o.src) ? o.src : [o.src];
          if (srcs.some(function (x) { var q = String(x); return /\.mp3(\?|$)/i.test(q) && !/\/songs\//i.test(q); })) o.html5 = true;
          return new OrigHowl(o);
        };
        Html5Mp3Howl.prototype = OrigHowl.prototype;
        Html5Mp3Howl.__glcHtml5Mp3 = true;
        win.Howl = Html5Mp3Howl;
      } catch (eHowl) { }
    }

    var CFG = {
      gameName: "FRIDAY NIGHT FUNKIN'",
      storageKey: '__glc_fnf_settings_v1'
    };
    var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;

    var state = {
      god: true, speed: 1, bot: false,
      installed: true, toast: '', toastType: '', toastUntil: 0
    };
    try {
      var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
      if (typeof saved.god === 'boolean') state.god = saved.god;
      if (typeof saved.speed === 'number' && saved.speed >= 0.5 && saved.speed <= 3) state.speed = saved.speed;
      if (typeof saved.bot === 'boolean') state.bot = saved.bot;
    } catch (e1) { }
    function saveSettings() {
      try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed, bot: state.bot })); } catch (e) { }
    }
    function toast(msg, type, ms) {
      state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 2600);
      refreshUI();
    }

    /* ----------------------------------------------------------------------
     *  1. GAME ACCESSORS
     * -------------------------------------------------------------------- */
    function getFNF() { try { return win.__GLC_FNF || null; } catch (e) { return null; } }
    function getFlx() { var F = getFNF(); try { return F && F.FlxG ? F.FlxG : null; } catch (e) { return null; } }
    function getPlayClass() {
      var F = getFNF();
      try { return F && F.classes ? F.classes['funkin.play.PlayState'] : null; } catch (e) { return null; }
    }
    function getPlay() {
      var PS = getPlayClass();
      try { return PS && PS.instance ? PS.instance : null; } catch (e) { return null; }
    }
    function getGame() { var G = getFlx(); try { return G && G.game ? G.game : null; } catch (e) { return null; } }
    function getStateObj() { var gm = getGame(); try { return gm && gm._state ? gm._state : null; } catch (e) { return null; } }
    function stateName(s) { try { return s && s.__class__ ? (s.__class__.__name__ || '') : ''; } catch (e) { return ''; } }
    function songLabel(ps) {
      try {
        var cs = ps.currentSong;
        if (!cs) return '';
        return cs.id || cs.songName || cs.name || '';
      } catch (e) { return ''; }
    }

    /* ----------------------------------------------------------------------
     *  2. CHEATS
     * -------------------------------------------------------------------- */

    // God Mode: a thin wrapper around PlayState.update() that floors health at
    // 1.0 right before the game's own update runs. The game's death trigger is
    // `health <= HEALTH_MIN (0.0) && !isPlayerDying`, so it never fires.
    function ensureHook() {
      var PS = getPlayClass();
      if (!PS || !PS.prototype) return false;
      if (PS.prototype.__glcGodWrapped) return true;
      var orig = PS.prototype.update;
      if (typeof orig !== 'function') return false;
      PS.prototype.update = function (elapsed) {
        try {
          if (state.god && !this.isPlayerDying && !this.isGameOverState && !this.isSongEnd) {
            var h = this.health;
            if (typeof h === 'number' && h < 1.0) this.health = 1.0;
          }
        } catch (e) { }
        return orig.call(this, elapsed);
      };
      PS.prototype.__glcGodWrapped = true;
      PS.prototype.__glcGodOrig = orig;
      return true;
    }

    // Time Warp: drive the game's own playbackRate + audio rate (Howler rate)
    // for the song instrumental and vocals. Conductor reads the music time, so
    // notes follow at the chosen speed.
    var applied = { ps: null, music: null, vocals: null, rate: null };
    function applySpeed() {
      var ps = getPlay();
      var G = getFlx();
      var music = null;
      try { music = G && G.sound ? G.sound.music : null; } catch (e0) { }
      if (!ps) { applied.ps = null; applied.music = null; applied.vocals = null; applied.rate = null; return; }
      var rate = state.speed;
      var vocals = null;
      try { vocals = ps.vocals || null; } catch (e2) { }
      if (ps !== applied.ps) { applied.ps = ps; applied.music = null; applied.vocals = null; applied.rate = null; }
      try { if (ps.playbackRate !== rate) ps.playbackRate = rate; } catch (e1) { }
      if (music && (music !== applied.music || applied.rate !== rate || vocals !== applied.vocals)) {
        try { if (typeof music.set_pitch === 'function') music.set_pitch(rate); } catch (e3) { }
        try { if (vocals && typeof vocals.set_pitch === 'function') vocals.set_pitch(rate); } catch (e4) { }
        applied.music = music; applied.vocals = vocals; applied.rate = rate;
      }
    }

    // Auto Play: flip the game's own isBotPlayMode flag.
    function applyBot() {
      var ps = getPlay();
      if (!ps) return;
      var want = !!state.bot;
      var cur = !!ps.isBotPlayMode;
      if (cur !== want) {
        try { ps.isBotPlayMode = want; } catch (e0) { }
        try { if (typeof ps.updateScoreText === 'function') ps.updateScoreText(); } catch (e1) { }
      }
    }

    function fmtInt(n) { try { return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); } catch (e) { return String(n); } }

    function setScore(v, label) {
      var ps = getPlay();
      if (!ps) { toast('Start a song first.', 'warn'); return false; }
      if (typeof v !== 'number' || !isFinite(v) || v < 0) v = 0;
      v = Math.floor(v);
      try { ps.songScore = v; } catch (e0) { toast('Score edit failed.', 'bad'); return false; }
      try { if (typeof ps.updateScoreText === 'function') ps.updateScoreText(); } catch (e1) { }
      toast((label || 'Score set to') + ' ' + fmtInt(v) + (ps.isBotPlayMode ? ' (HUD shows Bot Play Enabled while Auto Play is on).' : '.'), 'ok', 2800);
      return true;
    }
    function addScore(amount) {
      var ps = getPlay();
      if (!ps) { toast('Start a song first.', 'warn'); return false; }
      var cur = 0;
      try { cur = +ps.songScore || 0; } catch (e) { cur = 0; }
      return setScore(cur + amount, 'Score increased to');
    }
    function completeSong() {
      var ps = getPlay();
      if (!ps) { toast('Start a song first.', 'warn'); return false; }
      try {
        if (ps.startingSong) { toast('Wait for the countdown to finish, then press Complete Song.', 'warn', 2600); return false; }
        if (ps.isPlayerDying || ps.isGameOverState) { toast('You are dying / on the Game Over screen - retry first.', 'warn', 2600); return false; }
        if ((typeof ps.get_isGamePaused === 'function' && ps.get_isGamePaused()) || ps.subState) { toast('Close the pause menu first.', 'warn', 2600); return false; }
        if (!ps.currentSong) { toast('Song data is still loading.', 'warn', 2600); return false; }
      } catch (eGuard) { }
      var ending = false;
      try { ending = !!ps.isSongEnd; } catch (e0) { }
      if (ending) { toast('Song is already ending.', 'warn'); return false; }
      try {
        if (typeof ps.endSong !== 'function') throw new Error('endSong missing');
        ps.endSong(true);
        toast('Song completed — heading to results.', 'ok', 3000);
        return true;
      } catch (e1) {
        toast('Complete Song failed: ' + ((e1 && e1.message) || e1), 'bad', 3800);
        return false;
      }
    }
    function reloadPage() {
      toast('Reloading the vanilla page...', 'ok', 1400);
      win.setTimeout(function () { try { win.location.reload(); } catch (e) { } }, 280);
    }

    /* ----------------------------------------------------------------------
     *  3. UI
     * -------------------------------------------------------------------- */
    var ui = {};
    function q(id) { return doc.getElementById(id); }

    var CSS = [
    '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
    '#glc-root *{box-sizing:border-box}',
    '#glc-panel{position:absolute;pointer-events:auto;top:14px;right:14px;width:304px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
    '#glc-panel.glc-min{width:auto;min-width:226px}',
    '#glc-panel.glc-min .glc-body{display:none}',
    '#glc-panel.glc-min .glc-head{border-bottom:0}',
    '.glc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 11px 10px 13px;cursor:grab;background:linear-gradient(90deg,rgba(140,255,58,.24),rgba(127,231,255,.10) 60%,rgba(255,255,255,0) 100%);border-bottom:1px solid rgba(255,255,255,.08)}',
    '.glc-head:active{cursor:grabbing}',
    '.glc-title{display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.7px;font-size:12.5px;text-transform:uppercase;white-space:nowrap}',
    '.glc-dot{width:9px;height:9px;border-radius:50%;background:#8cff3a;box-shadow:0 0 10px #8cff3a;flex:none}',
    '.glc-sub{font-weight:600;color:#9dbfa4;font-size:10px;letter-spacing:.5px}',
    '.glc-minbtn{border:0;background:rgba(255,255,255,.09);color:#dfeefc;width:25px;height:25px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex:none}',
    '.glc-minbtn:hover{background:rgba(255,255,255,.18)}',
    '.glc-body{padding:10px 11px 11px;display:flex;flex-direction:column;gap:9px;max-height:calc(100vh - 92px);overflow-y:auto}',
    '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(140,255,58,.12);border-radius:11px;padding:9px 10px 10px;display:flex;flex-direction:column;gap:8px}',
    '.glc-sec-title{font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#96b89c;display:flex;justify-content:space-between;align-items:center}',
    '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.glc-row-label{font-weight:600;font-size:13px;color:#eef6ff}',
    '.glc-row-label small{display:block;font-weight:500;font-size:10.5px;color:#93af98;margin-top:1px}',
    '.glc-switch{appearance:none;-webkit-appearance:none;width:44px;height:25px;border-radius:999px;background:#26364d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
    '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#cfdcec;transition:left .15s,background .15s}',
    '.glc-switch:checked{background:#259c5a;border-color:rgba(140,255,58,.65)}',
    '.glc-switch:checked::after{left:21px;background:#b6ff5c}',
    '.glc-status{font-size:11px;color:#9fb6d1;min-height:14px;overflow-wrap:anywhere}',
    '.glc-status.glc-ok{color:#8cff3a}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
    '.glc-val{font-weight:800;font-size:13px;color:#7fe7ff;font-variant-numeric:tabular-nums}',
    '.glc-range{width:100%;height:20px;margin:0;accent-color:#8cff3a;cursor:pointer}',
    '.glc-chips{display:flex;gap:5px}',
    '.glc-chips button{flex:1;border:1px solid rgba(127,231,255,.16);background:rgba(127,231,255,.07);color:#dff4ff;border-radius:7px;padding:5px 0;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.glc-chips button:hover{background:rgba(127,231,255,.2);border-color:rgba(127,231,255,.5)}',
    '.glc-btn{width:100%;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:9px;padding:8px 10px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
    '.glc-btn:hover{background:rgba(255,255,255,.12)}',
    '.glc-btn:disabled{opacity:.5;cursor:default}',
    '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(140,255,58,.26),rgba(127,231,255,.20));border-color:rgba(140,255,58,.5)}',
    '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(140,255,58,.38),rgba(127,231,255,.3))}',
    '.glc-foot{font-size:10.5px;color:#86a38c;text-align:center;min-height:14px}',
    '.glc-toast{font-size:11px;font-weight:600;text-align:center;min-height:0;color:#7fe7ff}',
    '.glc-toast.glc-ok{color:#8cff3a}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}',
    '.glc-hint{font-weight:600;letter-spacing:0;text-transform:none;opacity:.8}',
    '.glc-trio{display:flex;gap:6px}',
    '.glc-trio .glc-btn{flex:1;padding:8px 6px;font-size:12px}',
    '.glc-score-row{display:flex;gap:6px;align-items:center}',
    '.glc-num{flex:1;min-width:0;background:rgba(0,0,0,.35);border:1px solid rgba(140,255,58,.22);border-radius:8px;color:#eef6ff;font:700 13px "Segoe UI",system-ui,sans-serif;padding:7px 8px;outline:none}',
    '.glc-num:focus{border-color:rgba(140,255,58,.6)}',
    '.glc-score-row .glc-btn{width:auto;flex:none;padding:8px 10px;font-size:12px}'
    ].join('\n');

    var PANEL_HTML = [
      '<div id="glc-panel">',
      '  <div class="glc-head" id="glc-drag">',
      '    <div class="glc-title"><span class="glc-dot"></span>FRIDAY NIGHT FUNKIN\' <span class="glc-sub">cheat menu</span></div>',
      '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
      '  </div>',
      '  <div class="glc-body">',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">God Mode <span class="glc-hint">health guard</span></div>',
      '      <div class="glc-row"><span class="glc-row-label">God Mode<small>can\'t fail &middot; misses still drop score/combo</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
      '      <div class="glc-status" id="glc-god-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Time Warp <span class="glc-hint">music speed</span></div>',
      '      <div class="glc-row"><span class="glc-row-label">Music speed<small>changes pitch &middot; 1&times; = normal</small></span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
      '      <input type="range" class="glc-range" id="glc-speed" min="0.5" max="3" step="0.05" value="1">',
      '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Auto Play</div>',
      '      <div class="glc-row"><span class="glc-row-label">Bot Play<small>auto-hits every player note (game\'s own flag)</small></span><input type="checkbox" class="glc-switch" id="glc-bot"></div>',
      '      <div class="glc-status" id="glc-bot-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Score &amp; Song</div>',
      '      <div class="glc-score-row"><input type="number" class="glc-num" id="glc-score-input" min="0" step="1000" value="1000000"><button type="button" class="glc-btn" id="glc-score-set">Set Score</button></div>',
      '      <div class="glc-trio"><button type="button" class="glc-btn" id="glc-score-add">+100,000</button><button type="button" class="glc-btn glc-primary" id="glc-finish">Complete Song</button></div>',
      '    </div>',
      '    <button type="button" class="glc-btn" id="glc-reload">Reload Page (vanilla)</button>',
      '    <div class="glc-toast" id="glc-toast"></div>',
      '    <div class="glc-foot" id="glc-foot">initialising...</div>',
      '  </div>',
      '</div>'
    ].join('\n');

    function buildUI() {
      if (q('glc-root')) return;
      var style = doc.createElement('style'); style.id = 'glc-style'; style.textContent = CSS;
      (doc.head || doc.documentElement).appendChild(style);
      var root = doc.createElement('div'); root.id = 'glc-root'; root.innerHTML = PANEL_HTML;
      (doc.body || doc.documentElement).appendChild(root);
      ui.root = root; ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
      ui.bot = q('glc-bot'); ui.botStatus = q('glc-bot-status');
      ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val');
      ui.scoreInput = q('glc-score-input'); ui.scoreSet = q('glc-score-set'); ui.scoreAdd = q('glc-score-add'); ui.finish = q('glc-finish');
      ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn'); ui.reload = q('glc-reload');

      ui.god.checked = !!state.god;
      ui.bot.checked = !!state.bot;
      ui.speed.value = String(state.speed);

      ui.god.addEventListener('change', function () {
        state.god = !!ui.god.checked; saveSettings(); refreshUI(); ui.god.blur();
        if (state.god) toast(getPlay() ? 'God Mode ON — health guard active (1.0 floor).' : 'God Mode ON — armed for the next song.', 'ok', 2200);
        else toast('God Mode OFF — normal health and game over.', 'warn', 2200);
      });
      ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
      ui.speed.addEventListener('change', function () { ui.speed.blur(); });
      Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
        b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
      });
      ui.bot.addEventListener('change', function () {
        state.bot = !!ui.bot.checked; saveSettings(); applyBot(); refreshUI(); ui.bot.blur();
        if (state.bot) toast(getPlay() ? 'Auto Play ON — Bot Play is hitting notes.' : 'Auto Play ON — applies when a song starts.', 'ok', 2400);
        else toast(getPlay() ? 'Auto Play OFF — manual play.' : 'Auto Play OFF.', 'warn', 2200);
      });
      ui.scoreSet.addEventListener('click', function () {
        var v = parseFloat(ui.scoreInput.value);
        if (isNaN(v)) { toast('Enter a number for the score.', 'warn'); ui.scoreInput.focus(); return; }
        setScore(v, 'Score set to'); ui.scoreSet.blur();
      });
      ui.scoreAdd.addEventListener('click', function () { addScore(100000); ui.scoreAdd.blur(); });
      ui.finish.addEventListener('click', function () { completeSong(); ui.finish.blur(); });
      ui.reload.addEventListener('click', function () { reloadPage(); ui.reload.blur(); });
      ui.scoreInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          var v = parseFloat(ui.scoreInput.value);
          if (!isNaN(v)) setScore(v, 'Score set to');
          ui.scoreInput.blur();
        }
      });
      ui.minbtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var m = ui.panel.classList.toggle('glc-min');
        ui.minbtn.innerHTML = m ? '+' : '&#8211;';
        ui.minbtn.blur();
      });
      ['keydown', 'keyup', 'keypress'].forEach(function (t) {
        doc.addEventListener(t, function (e) {
          var tg = e.target;
          if (tg && tg.closest && tg.closest('#glc-root')) e.stopPropagation();
        }, false);
      });
      var drag = null, head = q('glc-drag');
      head.addEventListener('pointerdown', function (e) {
        if (e.target && e.target.closest && e.target.closest('.glc-minbtn')) return;
        var r = ui.panel.getBoundingClientRect();
        drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width };
        try { head.setPointerCapture(e.pointerId); } catch (er) { }
        e.preventDefault();
      });
      head.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var x = e.clientX - drag.dx, y = e.clientY - drag.dy;
        var maxX = Math.max(0, win.innerWidth - 60), maxY = Math.max(0, win.innerHeight - 30);
        x = Math.max(-drag.w + 80, Math.min(maxX, x)); y = Math.max(0, Math.min(maxY, y));
        ui.panel.style.left = x + 'px'; ui.panel.style.top = y + 'px'; ui.panel.style.right = 'auto';
      });
      function endDrag() { drag = null; }
      head.addEventListener('pointerup', endDrag);
      head.addEventListener('pointercancel', endDrag);
    }

    function setSpeed(v) {
      if (!(v >= 0.5 && v <= 3)) return;
      state.speed = Math.round(v * 100) / 100;
      saveSettings(); applySpeed(); refreshUI();
    }

    function gameStatus() {
      var F = getFNF();
      if (!F || !F.FlxG) return { text: 'Game classes not exposed — reload the page and paste the menu again.', cls: 'glc-bad' };
      if (!getPlayClass()) return { text: 'PlayState class missing — this FNF build may have changed (reload and paste again).', cls: 'glc-bad' };
      var game = getGame();
      if (!game) return { text: 'Loading — wait for the TOUCH HERE TO PLAY! splash, then click the game once.', cls: '' };
      var ps = getPlay();
      if (ps) {
        var song = songLabel(ps);
        var dying = false;
        try { dying = !!(ps.isPlayerDying || ps.isGameOverState); } catch (e) { }
        if (!state.god) return { text: 'Off — normal health' + (song ? ' · ' + song : '') + (dying ? ' · failing' : '') + '.', cls: '' };
        return { text: 'ACTIVE — health floor 1.0, you can\'t fail' + (song ? ' · ' + song : '') + (dying ? ' (already dying)' : '') + '.', cls: 'glc-ok' };
      }
      var nm = stateName(getStateObj());
      if (/TitleState/.test(nm)) {
        return state.god
          ? { text: 'Armed — press Enter at the title, then Story Mode, pick a week and press Enter.', cls: 'glc-ok' }
          : { text: 'Off — normal health and game over.', cls: '' };
      }
      if (nm) {
        var shortNm = nm.split('.').pop();
        return state.god
          ? { text: 'Armed — in menus (' + shortNm + '); start a song.', cls: 'glc-ok' }
          : { text: 'Off — normal health and game over.', cls: '' };
      }
      return { text: 'Starting game...', cls: '' };
    }

    function botStatus() {
      var ps = getPlay();
      if (!state.bot) return { text: 'Off — manual play.', cls: '' };
      if (ps) {
        var on = false; try { on = !!ps.isBotPlayMode; } catch (e) { }
        return on ? { text: 'ON — Bot Play is auto-hitting every note.', cls: 'glc-ok' }
                  : { text: 'On — waiting for the song update.', cls: 'glc-ok' };
      }
      return { text: 'On — applies when a song starts.', cls: 'glc-ok' };
    }

    function refreshUI() {
      if (!ui.root) return;
      try {
        var st = { text: '', cls: '' };
        try { st = gameStatus(); } catch (eG) { st = { text: 'status error: ' + ((eG && eG.message) || eG), cls: 'glc-bad' }; }
        if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
        var gcls = 'glc-status ' + (st.cls || '');
        if (ui.godStatus.className !== gcls) ui.godStatus.className = gcls;
        if (doc.activeElement !== ui.god && ui.god.checked !== !!state.god) ui.god.checked = !!state.god;

        var bs = botStatus();
        if (ui.botStatus.textContent !== bs.text) ui.botStatus.textContent = bs.text;
        var bcls = 'glc-status ' + (bs.cls || '');
        if (ui.botStatus.className !== bcls) ui.botStatus.className = bcls;
        if (doc.activeElement !== ui.bot && ui.bot.checked !== !!state.bot) ui.bot.checked = !!state.bot;

        var sv = state.speed.toFixed(2) + '\u00d7';
        if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
        if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);

        var ps = getPlay();
        var where = ps ? 'in song' : (getGame() ? 'menus' : 'loading');
        var foot = 'god ' + (state.god ? 'on' : 'off') + ' \u00b7 speed ' + sv + ' \u00b7 bot ' + (state.bot ? 'on' : 'off') + ' \u00b7 ' + where + ' \u00b7 F5 = vanilla';
        if (ui.foot.textContent !== foot) ui.foot.textContent = foot;

        if (state.toast && nowReal() > state.toastUntil) state.toast = '';
        var tm = state.toast || '';
        if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
        var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
        if (ui.toast.className !== tcls) ui.toast.className = tcls;
      } catch (eR) { }
    }

    function tick() {
      try { ensureHook(); } catch (e0) { }
      try { applySpeed(); } catch (e1) { }
      try { applyBot(); } catch (e2) { }
      refreshUI();
    }

    win.__GLC = state;
    state._diag = {
      ensureHook: ensureHook, applySpeed: applySpeed, applyBot: applyBot, setSpeed: setSpeed, setScore: setScore, addScore: addScore,
      completeSong: completeSong, reloadPage: reloadPage, refreshUI: refreshUI, tick: tick, toast: toast,
      getPlay: getPlay, getGame: getGame, getStateObj: getStateObj, getFNF: getFNF
    };

    try { ensureHook(); } catch (eH) { console.error('[GLC] FNF hook failed', eH); }
    try { buildUI(); } catch (eB) { console.error('[GLC] FNF panel build failed', eB); }
    refreshUI();
    win.setInterval(tick, 80);
    try { console.log('[GLC] Friday Night Funkin runtime active'); } catch (eL) { }
  }

  /* ========================================================================
   *  LOADER
   * ====================================================================== */
  var PAGE_RE = /^https:\/\/uploads\.ungrounded\.net\/alternate\/[^/]+\/[^/?#]+\//i;
  var GAME_PAGE = 'https://www.newgrounds.com/portal/view/770371';
  var WRONG_MSG = "Friday Night Funkin' cheat menu:\n\nOpen the Newgrounds game first, then paste this snippet in the GAME FRAME's console:\n" +
    GAME_PAGE + "\n(open the uploads.ungrounded.net frame, or pick that frame in the DevTools Console context dropdown), or open the game frame URL directly.";

  if (!PAGE_RE.test(win.location.href)) {
    try { alert(WRONG_MSG); } catch (eA) { }
    try { console.warn('[GLC] FNF: open the Newgrounds game frame first (' + GAME_PAGE + ').'); } catch (eW) { }
    return;
  }

  if (win.__GLC_FNF_BOOTED__ && win.__GLC && win.__GLC._diag && doc.getElementById('glc-panel')) {
    try {
      var p0 = doc.getElementById('glc-panel');
      if (p0) p0.classList.remove('glc-min');
      if (typeof win.__GLC._diag.toast === 'function') win.__GLC._diag.toast('Cheat menu already installed.', 'ok', 2000);
    } catch (eP) { }
    try { console.log('[GLC] FNF cheat menu already installed.'); } catch (eL) { }
    return;
  }
  var loadStarted = typeof win.__GLC_FNF_LOADING__ === 'number' ? win.__GLC_FNF_LOADING__ : 0;
  if (loadStarted && (Date.now() - loadStarted) < 30000) {
    try { console.log('[GLC] FNF loader is already running...'); } catch (eL2) { }
    return;
  }
  win.__GLC_FNF_LOADING__ = Date.now();

  function setLoading(v) { try { win.__GLC_FNF_LOADING__ = v ? Date.now() : 0; } catch (e) { } }

  (function boot() {
    var realRAF = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : null;
    var rafGen = 0;
    if (realRAF) {
      win.requestAnimationFrame = function (cb) {
        var g = rafGen;
        return realRAF(function (ts) { if (g !== rafGen) return; return cb(ts); });
      };
    }

    var anchor = 'flixel_FlxG.__name__ = "flixel.FlxG";';
    var pageUrl = win.location.href;
    var jsUrl;
    try { jsUrl = new URL('./Funkin.js', pageUrl).href; } catch (eU) { jsUrl = pageUrl.replace(/[?#].*$/, '') + 'Funkin.js'; }

    Promise.all([
      fetch(pageUrl, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('page HTTP ' + r.status); return r.text(); }),
      fetch(jsUrl).then(function (r) { if (!r.ok) throw new Error('Funkin.js HTTP ' + r.status); return r.text(); })
    ]).then(function (res) {
      var html = res[0], js = res[1];
      if (js.indexOf(anchor) === -1) throw new Error('Funkin.js layout changed (injection anchor not found). The game build may have been updated.');
      js = js.replace(anchor, anchor + '\n$global.__GLC_FNF = { FlxG: flixel_FlxG, classes: $hxClasses, exposeTime: Date.now() };\n');
      // Optional low-memory audio mode (set window.__GLC_FNF_MP3_HTML5__ = true before pasting):
      // wrap Howl right at bundle load so .mp3 sources stream via HTML5 Audio instead of being
      // decoded with WebAudio. Installing it before the preloader starts matters for memory.
      if (win.__GLC_FNF_MP3_HTML5__) {
        js += '\n;(function(){try{var O=window.Howl;if(!O||O.__glcHtml5Mp3)return;function H(o){o=Object.assign({},o||{});var s=Array.isArray(o.src)?o.src:[o.src];function m(x){var q=String(x);return /\\.mp3(\\?|$)/i.test(q)&&!/\\/songs\\//i.test(q);}if(s.some(m))o.html5=true;return new O(o);}H.prototype=O.prototype;H.__glcHtml5Mp3=true;window.Howl=H;}catch(e){console.error("[GLC] mp3 html5 wrap failed",e);}})();\n';
      }
      var blobUrl = URL.createObjectURL(new Blob([js], { type: 'application/javascript' }));

      var scriptRe = /<script[^>]*\bsrc=["'][^"']*Funkin\.js[^"']*["'][^>]*>\s*<\/script>/i;
      if (!scriptRe.test(html)) throw new Error('Game page script tag for Funkin.js was not found.');
      html = html.replace(scriptRe, '<script type="text/javascript" src="' + blobUrl + '"></script>');

      var runtimeSrc = '(' + glcRuntime.toString() + ')();';
      runtimeSrc = runtimeSrc.replace(/<\/script/gi, '<\\/script');
      if (!/<\/body>/i.test(html)) throw new Error('Game page </body> was not found.');
      html = html.replace(/<\/body>/i, '<script type="text/javascript">' + runtimeSrc + '</script>\n</body>');

      // Stop the old copy: silence its audio and make its rAF callbacks drop.
      try { if (win.Howler && typeof win.Howler.stop === 'function') win.Howler.stop(); } catch (eH) { }
      try {
        var media = doc.querySelectorAll('audio,video');
        for (var i = 0; i < media.length; i++) { try { media[i].pause(); } catch (eM) { } }
      } catch (eQ) { }
      rafGen++;

      // Let the console paste call return before the document is replaced.
      win.setTimeout(function () {
        try {
          doc.open();
          doc.write(html);
          doc.close();
        } catch (eW) {
          setLoading(false);
          try { alert('FNF menu loader could not rewrite the page: ' + ((eW && eW.message) || eW)); } catch (eA) { }
        }
      }, 40);
    }).catch(function (err) {
      setLoading(false);
      var msg = 'FNF cheat menu loader failed: ' + ((err && err.message) || err);
      try { console.warn('[GLC] ' + msg, err); } catch (eC) { }
      try { alert(msg); } catch (eA2) { }
    });
  })();
})();
