/*
 * ============================================================================
 *  RUN 3 — CHEAT MENU  (single-file paste-in console snippet)
 *  For the official HTML5 beta by Player_03:
 *    https://player03.com/run/3/beta/
 *    (OpenFL / Lime Haxe->JS build, bundle Run3.js, build 26461)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open the Run 3 page directly:
 *       https://player03.com/run/3/beta/
 *       (top-level page, no iframe, no ads, no login)
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *    3. The loader restarts Run 3 in a fresh embedded copy of the game on the
 *       same page (the old canvas is hidden) and installs the cheat panel in
 *       the top-right corner. F5 loads the original page = vanilla.
 *
 *  CHEATS
 *    - God Mode (Auto-Rescue): when you slip out of the tunnel, the menu
 *      catches the fall before the death/respawn routine fires and calls the
 *      game's own respawn (Tunnel.resetCharacter) instead. You reappear at
 *      the level's spawn point without dying; the rescue counter goes up.
 *      Switch it off mid-run and falls kill you like normal again.
 *    - Time Warp: 0.25x - 3.00x game speed, live. The game's frame clock
 *      (new Date().getTime()/1000 and requestAnimationFrame timestamps) is
 *      fed a virtual clock, and the 0.15 s per-frame delta clamp is widened
 *      in proportion to the speed so faster settings also work on slower
 *      machines; both are restored at 1x.
 *    - Restart Level: replays the game's own reset-to-spawn flow.
 *    - Reload: fresh menu + game with settings kept.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: player03.com Run 3 HTML5 beta, build 26461
 *  (Run3.js 7,386,950 B). Runtime class/field names (Tunnel, Runner,
 *  onCharacterDeath, resetCharacter, oob/oobTime...) are read from the live
 *  game object; a different build needs fresh reconnaissance.
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://player03.com/run/3/beta/';
  var CFG = {
    gameName: 'RUN 3',
    pageRe: /^https?:\/\/player03\.com\/run\/3\/beta\//i,
    wrongPageMsg: 'Run 3 cheat menu:\n\nOpen ' + GAME_URL + ' first, then paste this snippet there.',
    storageKey: '__glc_run3_settings_v1'
  };

  var win = window, doc = document;

  // Must be pasted on the official Run 3 page (lime.embed + Run3 script present).
  var limeObj = win.lime;
  if (!CFG.pageRe.test(location.href) || !limeObj || typeof limeObj.embed !== 'function' || !limeObj.$scripts || !limeObj.$scripts.Run3) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] Run 3: open ' + GAME_URL + ' first (lime.embed / Run3 script not found on this page).');
    return;
  }

  // Already installed in this window? Just bring the panel back.
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] Run 3 cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  var realPerf = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var realDateNow = Date.now.bind(Date);
  var nowReal = realPerf;

  var state = {
    god: true, speed: 1, rescues: 0, installed: false, toast: '', toastType: '', toastUntil: 0, lastRescue: -1e9
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
  } catch (e1) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { } }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3500); refreshUI(); }

  /* ========================================================================
   *  1. GAME BOOTSTRAP  (bind capture + virtual clock + fresh embedded copy)
   * ====================================================================== */

  // OpenFL binds its frame callbacks during startup. We catch the new
  // Application object (has onUpdate + __windows) via Function.prototype.bind
  // before lime.embed() runs, and the Window/DocumentClass objects that carry
  // lastFrame + stage while the new copy boots.
  function installBindHook() {
    if (win.__GLC_BIND_HOOKED__) return;
    win.__GLC_BIND_HOOKED__ = true;
    win.__GLC_BOUND__ = [];
    var origBind = Function.prototype.bind;
    Function.prototype.bind = function (thisArg) {
      try {
        if (thisArg && (typeof thisArg === 'object' || typeof thisArg === 'function') && win.__GLC_BOUND__.length < 80 && !thisArg.__glcSeen) {
          var ks = null; try { ks = Object.keys(thisArg); } catch (e) { }
          if (ks && (ks.indexOf('onUpdate') !== -1 || (ks.indexOf('lastFrame') !== -1 && ks.indexOf('stage') !== -1))) {
            try { Object.defineProperty(thisArg, '__glcSeen', { value: true, configurable: true, enumerable: false }); } catch (e) { }
            win.__GLC_BOUND__.push(thisArg);
          }
        }
      } catch (e) { }
      return origBind.apply(this, arguments);
    };
  }

  // Virtual clock: the game's onEnterFrame reads `new Date().getTime() / 1000`
  // (Haxe Timer stamp) and/or frame timestamps from requestAnimationFrame.
  // We scale all of them (Date constructor, Date.now, performance.now and
  // rAF timestamps) from one continuous offset, while our own UI keeps using
  // the real clock captured above.
  function installClock() {
    if (win.__GLC_CLOCK__) return;
    var c = { speed: state.speed };
    var basePerf = realPerf();
    var virt = 0, lastR = basePerf;
    c.advance = function () { var r = realPerf(); virt += (r - lastR) * c.speed; lastR = r; return virt; };
    c.offset = function () { var r = realPerf(); c.advance(); return virt - (r - basePerf); };   // virtual minus real, in ms
    c.nowMs = function () { return realPerf() + c.offset(); };
    c.dateMs = function () { return Math.floor(realDateNow() + c.offset()); };

    try { Object.defineProperty(win.performance, 'now', { configurable: true, writable: true, value: c.nowMs }); }
    catch (e) { try { win.performance.now = c.nowMs; } catch (e2) { } }

    // Replace the Date constructor with a Proxy so `new Date()` (no args)
    // returns virtual time, while `new Date(ms)` / `new Date(y, m, ...)` and
    // Date.parse / Date.UTC keep working normally.
    try {
      if (typeof Proxy === 'function') {
        var RealDate = win.Date;
        var VDate = new Proxy(RealDate, {
          construct: function (target, args) {
            if (!args.length) return new target(c.dateMs());
            return Reflect.construct(target, args);
          },
          apply: function (target, thisArg, args) {
            if (!args.length) return new target(c.dateMs()).toString();
            return Reflect.apply(target, thisArg, args);
          }
        });
        win.Date = VDate;
        try { Object.defineProperty(VDate, 'now', { configurable: true, writable: true, value: c.dateMs }); } catch (e4) { }
      } else {
        win.Date.now = function () { return c.dateMs(); };
      }
    } catch (e3) { try { win.Date.now = function () { return c.dateMs(); }; } catch (e3b) { } }

    win.__GLC_CLOCK__ = c;
  }

  // requestAnimationFrame gate + virtual timestamps:
  //  - callbacks scheduled before a generation bump are dropped once (the
  //    page's original game loop never reschedules, so it stops burning CPU);
  //  - timestamps handed to callbacks are shifted by the current virtual
  //    clock offset, so frame-timestamp driven dt also scales with Time Warp.
  var realRAF = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : null;
  var rafGen = 0;
  if (realRAF) {
    win.requestAnimationFrame = function (cb) {
      var g = rafGen;
      return realRAF(function (ts) {
        if (g !== rafGen) return;
        var off = 0;
        try { if (win.__GLC_CLOCK__) off = win.__GLC_CLOCK__.offset(); } catch (e) { }
        return cb(ts + off);
      });
    };
  }

  function getApp() {
    var apps = win.__GLC_BOUND__ || [], app = null;
    for (var i = 0; i < apps.length; i++) { try { if (apps[i].__windows && typeof apps[i].onUpdate !== 'undefined') app = apps[i]; } catch (e) { } }
    return app;
  }
  function getStage() {
    var app = getApp();
    try { return app && app.__windows && app.__windows[0] ? app.__windows[0].stage : null; } catch (e) { return null; }
  }
  function getDoc() {
    var st = getStage();
    try {
      var clip = st && st.__children && st.__children[0];
      var d = clip && clip.__children && clip.__children[0];
      return d || null;
    } catch (e) { return null; }
  }
  function isDocReady(d) {
    if (!d) return false;
    try { if (d.initDone !== undefined || d.level !== undefined || (d.__class__ && d.__class__.__name__ === 'DocumentClass')) return true; } catch (e) { }
    return false;
  }
  function getTunnel(d) {
    try { var L = d && d.level; return (L && L.characters && L.characters.__array) ? L : null; } catch (e) { return null; }
  }
  function getRunner(L) {
    try { return L && L.characters && L.characters.__array && L.characters.__array[0]; } catch (e) { return null; }
  }

  // Stop the original page's copy (rAF-gated) and embed a fresh Run 3 copy in
  // its own full-window container so the panel and hooks live from frame 0.
  function startCleanGame() {
    try { var old = doc.getElementById('openfl-content'); if (old) old.style.display = 'none'; } catch (e) { }
    var container = doc.createElement('div');
    container.id = 'glc-stage';
    container.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#000;z-index:1';
    (doc.body || doc.documentElement).appendChild(container);
    rafGen++;
    win.lime.embed('Run3', container, 800, 600);
  }

  // Best effort: if the old copy's Window/DocumentClass got captured by the
  // bind hook before its loop stopped, close its window so it stops too.
  function retireOldCopies(newStage) {
    var list = win.__GLC_BOUND__ || [];
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      try {
        if (o && o.stage && o.stage !== newStage && typeof o.lastFrame !== 'undefined') {
          var w = o.stage.window;
          if (w && typeof w.close === 'function' && !o.__glcRetired) {
            Object.defineProperty(o, '__glcRetired', { value: true, configurable: true, enumerable: false });
            w.close();
          }
        }
      } catch (e) { }
    }
  }

  /* ========================================================================
   *  2. PER-GAME HOOKS  (God Mode auto-rescue, restart level)
   * ====================================================================== */
  function rescueRun(d) {
    var L = getTunnel(d); if (!L) return false;
    var R = getRunner(L); if (!R) return false;
    var t = nowReal();
    if (t - state.lastRescue < 450) return false;
    state.lastRescue = t;
    try {
      if (typeof L.resetCharacter === 'function') L.resetCharacter();
      else { L.resetSpawnPoint(); R.reset(); L.reset2(); }
      state.rescues++;
      toast('Fall rescued - back to spawn', 'ok', 2000);
      return true;
    } catch (e) {
      toast('Rescue failed: ' + ((e && e.message) || e), 'bad', 4000);
      return false;
    }
  }

  function restartLevel() {
    var d = getDoc();
    if (!isDocReady(d)) { toast('Run 3 is still loading...', 'warn', 2500); return; }
    var L = getTunnel(d);
    if (!L) { toast('No level running yet - press Play first.', 'warn', 2500); return; }
    var R = getRunner(L);
    try {
      if (R && R.beingReset) { toast('Already resetting...', 'warn', 2000); return; }
      if (typeof L.resetCharacter === 'function') L.resetCharacter();
      else if (R) { L.resetSpawnPoint(); R.reset(); L.reset2(); }
      state.lastRescue = nowReal();
      toast('Level restarted.', 'ok', 2500);
    } catch (e) { toast('Restart failed: ' + ((e && e.message) || e), 'bad', 4000); }
  }

  // Time Warp companion: the game clamps a frame's delta to maxDeltaTime
  // (0.15 s) and drops frames slower than dropFrameCutoff (0.5 s). While
  // running faster than 1x we widen both caps (proportionally to speed) so
  // the speed-up still works on machines that render below ~20 fps, and put
  // the original caps back at 1x or below.
  function applySpeedCap(d) {
    try {
      if (!d || d.initDone === undefined) return;
      var want = state.speed;
      if (d.__glcCapSpeed === want) return;
      if (d.__glcCapOrigMax === undefined) { d.__glcCapOrigMax = d.maxDeltaTime; d.__glcCapOrigCut = d.dropFrameCutoff; }
      if (typeof d.__glcCapOrigMax === 'number') d.maxDeltaTime = want > 1 ? Math.max(d.__glcCapOrigMax, 0.35 * want) : d.__glcCapOrigMax;
      if (typeof d.__glcCapOrigCut === 'number') d.dropFrameCutoff = want > 1 ? Math.max(d.__glcCapOrigCut, 0.5 * want) : d.__glcCapOrigCut;
      d.__glcCapSpeed = want;
    } catch (e) { }
  }

  function enforce() {
    var d0 = getDoc();
    if (isDocReady(d0)) applySpeedCap(d0);
    if (!state.god) return;
    var d = d0;
    if (!isDocReady(d)) return;
    try { if (d.paused) return; } catch (e) { }
    var L = getTunnel(d); if (!L) return;
    try { if (L.won) return; } catch (e2) { }
    var R = getRunner(L); if (!R) return;
    if (R.beingReset) return;
    var oob = R.oob || 0, oobT = R.oobTime || 0;
    // oob 1 = leaving the tunnel bounds, 2 = fully out; natural death fires at
    // ~0.8 s (oobTime). Rescue once it is clearly a real fall, well before that.
    if (oob > 0 && (oob >= 2 || oobT > 0.12)) rescueRun(d);
  }

  var Game = {
    install: function (w) { /* hooks are live objects found on every tick */ },
    armed: function () { var d = getDoc(); return !!(isDocReady(d) && getTunnel(d) && getRunner(getTunnel(d))); },
    apply: function () { try { enforce(); } catch (e) { } },
    status: function () {
      var d = getDoc();
      if (!d || !isDocReady(d)) return { text: 'Starting Run 3...', cls: '' };
      var L = getTunnel(d);
      if (!L || !getRunner(L)) {
        return state.god ? { text: 'Armed - waiting for a level... (press Play)', cls: 'glc-ok' }
                         : { text: 'Off - you fall & die like normal.', cls: '' };
      }
      if (!state.god) return { text: 'Off - you fall & die like normal.', cls: '' };
      return { text: 'ACTIVE - falls auto-rescue to spawn (' + state.rescues + ' rescued)', cls: 'glc-ok' };
    },
    extra: function () { return 'rescues ' + state.rescues; },
    buttons: [
      { id: 'glc-reload', label: 'Restart Level (keep cheats)', cls: '', onClick: function () { restartLevel(); } }
    ]
  };

  /* ========================================================================
   *  3. GENERIC ENGINE  (panel, clock, watchdog)
   * ====================================================================== */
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
    '.glc-toast.glc-ok{color:#8cff3a}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}'
  ].join('\n');

  var PANEL_HTML = [
    '<div id="glc-panel">',
    '  <div class="glc-head" id="glc-drag">',
    '    <div class="glc-title"><span class="glc-dot"></span>' + CFG.gameName + ' <span class="glc-sub">cheat menu</span></div>',
    '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
    '  </div>',
    '  <div class="glc-body">',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Player</div>',
    '      <div class="glc-row"><span class="glc-row-label">God Mode<small>falls auto-rescue to spawn</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp</div>',
    '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec" id="glc-extra-sec" style="display:none">',
    '      <div class="glc-sec-title">Extras</div>',
    '      <div id="glc-extra-btns"></div>',
    '    </div>',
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
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn');
    ui.god.checked = !!state.god; ui.speed.value = String(state.speed);
    ui.god.addEventListener('change', function () { state.god = !!ui.god.checked; saveSettings(); applyAll(); refreshUI(); ui.god.blur(); if (state.god) toast('God Mode ON - falls auto-rescue.', 'ok', 2200); else toast('God Mode OFF - falls are lethal again.', 'warn', 2200); });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    var wrap = q('glc-extra-btns'), sec = q('glc-extra-sec');
    if (Game.buttons && Game.buttons.length) {
      sec.style.display = '';
      Game.buttons.forEach(function (def) {
        var b = doc.createElement('button'); b.type = 'button'; b.className = 'glc-btn' + (def.cls ? ' ' + def.cls : ''); b.id = def.id; b.textContent = def.label;
        b.style.marginBottom = '6px';
        b.addEventListener('click', function () { try { def.onClick(b); } catch (e) { toast('Action failed: ' + ((e && e.message) || e), 'bad', 5000); } b.blur(); });
        wrap.appendChild(b);
      });
    }
    ui.minbtn.addEventListener('click', function (e) {
      e.stopPropagation(); var m = ui.panel.classList.toggle('glc-min'); ui.minbtn.innerHTML = m ? '+' : '&#8211;'; ui.minbtn.blur();
    });
    ['keydown', 'keyup', 'keypress'].forEach(function (t) {
      root.addEventListener(t, function (e) { if (e.target && e.target.id === 'glc-speed') return; e.stopPropagation(); }, true);
    });
    var drag = null, head = q('glc-drag');
    head.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('.glc-minbtn')) return;
      var r = ui.panel.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width };
      try { head.setPointerCapture(e.pointerId); } catch (er) { } e.preventDefault();
    });
    head.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var x = e.clientX - drag.dx, y = e.clientY - drag.dy;
      var maxX = Math.max(0, win.innerWidth - 60), maxY = Math.max(0, win.innerHeight - 30);
      x = Math.max(-drag.w + 80, Math.min(maxX, x)); y = Math.max(0, Math.min(maxY, y));
      ui.panel.style.left = x + 'px'; ui.panel.style.top = y + 'px'; ui.panel.style.right = 'auto';
    });
    function endDrag() { drag = null; }
    head.addEventListener('pointerup', endDrag); head.addEventListener('pointercancel', endDrag);
  }

  function setSpeed(v) {
    if (!(v >= 0.1 && v <= 5)) return;
    state.speed = Math.round(v * 100) / 100; saveSettings(); applyAll(); refreshUI();
  }
  function applyAll() {
    if (win.__GLC_CLOCK__) win.__GLC_CLOCK__.speed = state.speed;
    try { Game.apply(); } catch (e) { }
  }
  function refreshUI() {
    if (!ui.root) return;
    var st = { text: '', cls: '' };
    try { st = Game.status() || st; } catch (e) { st = { text: 'status error: ' + ((e && e.message) || e), cls: 'glc-bad' }; }
    var sv = state.speed.toFixed(2) + '\u00d7';
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (doc.activeElement !== ui.god) ui.god.checked = !!state.god;
    if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
    if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
    var extra = ''; try { extra = Game.extra() || ''; } catch (e2) { }
    var foot = 'clock ' + sv + (extra ? ' \u00b7 ' + extra : '') + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }
  function tick() {
    try { enforce(); } catch (e) { }
    try { var st = getStage(); if (st) retireOldCopies(st); } catch (e2) { }
    refreshUI();
  }

  win.__GLC = state;
  state._diag = { applyAll: applyAll, tick: tick, Game: Game, CFG: CFG, toast: toast, getDoc: getDoc, getTunnel: getTunnel, getRunner: getRunner, rescueRun: rescueRun, restartLevel: restartLevel, realNow: nowReal };
  win.__GLC_ALIVE__ = true;

  try { installClock(); } catch (e6) { console.warn('[GLC] clock setup failed', e6); }
  try { installBindHook(); } catch (e7) { }
  try { Game.install(win); state.installed = true; } catch (e8) { console.error('[GLC] hook install failed', e8); }
  try { buildUI(); } catch (e9) { console.error('[GLC] panel build failed', e9); }

  try { startCleanGame(); } catch (e10) {
    console.error('[GLC] Run 3 embed failed', e10);
    toast('Run 3 restart failed: ' + ((e10 && e10.message) || e10), 'bad', 8000);
  }

  // Watchdog: once the fresh copy is up, retire old copies; keep UI live.
  win.setInterval(tick, 100);
  // Per-frame rescue loop uses the native rAF directly so it starts under the
  // current generation (after the bump in startCleanGame).
  if (realRAF) {
    (function loop() {
      try { if (state.god) enforce(); } catch (e) { }
      if (!win.__GLC_ALIVE__) return;
      realRAF(loop);
    })();
  }
  refreshUI();
})();
