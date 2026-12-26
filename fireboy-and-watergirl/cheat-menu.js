/*
 * ============================================================================
 *  FIREBOY AND WATERGIRL — CHEAT MENU  (single-file paste-in console snippet)
 *  For "Fireboy and Watergirl 1: The Forest Temple" (HTML5 build by Agame /
 *  Oslo Albet, Phaser 2 + Box2D, GameDistribution leaf):
 *    https://html5.gamedistribution.com/rvvASMiM/a55c9cc9c21e4fc683c8c6857f3d0c75/index.html
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open the game URL above (top-level page, no iframe). Click PLAY on the
 *       Agame splash (skip the ad if one plays), then PLAY on the title screen.
 *    2. Press F12 -> Console, paste this whole file, press Enter. (Pasting at
 *       the splash/menu also works: the panel says "Armed" until a level is up.)
 *    3. The panel appears in the top-right corner. F5 reloads the page = vanilla.
 *
 *  CHEATS
 *    - God Mode: Fireboy and Watergirl cannot die in the wrong liquid (water /
 *      lava / green goo). The menu replaces the live characters' kill()
 *      handler while ON, so touching a lethal liquid does nothing; OFF
 *      restores the original handler and the liquids kill again.
 *    - Time Warp: 0.25x - 3.00x game speed, live. Feeds the browser's frame
 *      timestamps (which Phaser's game loop uses as its clock) a virtual time
 *      source, so physics, timers and animations all scale together.
 *    - Finish Level: records the current level as completed with its current
 *      diamonds/time and opens the success screen (Next Level / Replay).
 *    - Unlock All Levels (3 Stars Each): sets a 3-star best result on every
 *      level of every temple through the game's own progress model and saves
 *      it (automatic backup first).
 *    - Restore Original Save: writes the backup save back and reloads the page.
 *    - Restart Level: the game's own retry flow for the current level.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: GameDistribution Fireboy & Watergirl 1 Forest Temple build
 *  (fireboy-and-watergirl-forest-temple.min.js, Phaser 2 + Box2D; saves in
 *  localStorage keys "fb-forest:progress" and "fb-forest-dprog").
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://html5.gamedistribution.com/rvvASMiM/a55c9cc9c21e4fc683c8c6857f3d0c75/index.html';
  var CFG = {
    gameName: 'FIREBOY & WATERGIRL',
    pageRe: /^https?:\/\/html5\.gamedistribution\.com\/rvvASMiM\/a55c9cc9c21e4fc683c8c6857f3d0c75\//i,
    wrongPageMsg: 'Fireboy and Watergirl cheat menu:\n\nOpen the playable game page first:\n' + GAME_URL + '\n\nThen paste this snippet there.',
    storageKey: '__glc_fbwg_settings_v1',
    backupKey: '__glc_fbwg_backup_v1'
  };
  var win = window, doc = document;

  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] Fireboy and Watergirl cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!CFG.pageRe.test(location.href)) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    return;
  }

  try { console.log('[GLC] Fireboy & Watergirl runtime active'); } catch (eLog) { }
  var realPerf = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var realDateNow = Date.now.bind(Date);
  var nowReal = realPerf;

  var state = {
    god: true, speed: 1, blocked: 0, installed: false, toast: '', toastType: '', toastUntil: 0
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
  } catch (e1) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { } }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 2800); refreshUI(); }

  function getGame() {
    try {
      var P = win.Phaser;
      var g = P && P.GAMES && P.GAMES[0];
      return (g && g.state && g.state.getCurrentState) ? g : null;
    } catch (e) { return null; }
  }
  function getLevel() {
    var g = getGame();
    try {
      if (!g || g.state.current !== 'level') return null;
      var st = g.state.getCurrentState();
      return (st && st.pers1 && st.pers2) ? st : null;
    } catch (e2) { return null; }
  }

  /* ========================================================================
   *  1. VIRTUAL CLOCK (Time Warp) + GAME HOOKS
   * ====================================================================== */

  // Phaser 2's game loop drives TimeManager.update(time) from the timestamp
  // handed to requestAnimationFrame; the menu shifts that timestamp (and
  // performance.now / Date / Date.now) by a continuous virtual offset.
  var realRAF = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : null;
  function installClock() {
    if (win.__GLC_CLOCK__) return;
    var c = { speed: state.speed };
    var basePerf = realPerf();
    var virt = 0, lastR = basePerf;
    c.advance = function () { var r = realPerf(); virt += (r - lastR) * c.speed; lastR = r; return virt; };
    c.offset = function () { var r = realPerf(); c.advance(); return virt - (r - basePerf); };
    c.nowMs = function () { return realPerf() + c.offset(); };
    c.dateMs = function () { return Math.floor(realDateNow() + c.offset()); };
    try { Object.defineProperty(win.performance, 'now', { configurable: true, writable: true, value: c.nowMs }); }
    catch (e) { try { win.performance.now = c.nowMs; } catch (e2) { } }
    try {
      if (typeof Proxy === 'function') {
        var RealDate = win.Date;
        var VDate = new Proxy(RealDate, {
          construct: function (target, args) { return args.length ? Reflect.construct(target, args) : new target(c.dateMs()); },
          apply: function (target, thisArg, args) { return args.length ? Reflect.apply(target, thisArg, args) : new target(c.dateMs()).toString(); }
        });
        win.Date = VDate;
        try { Object.defineProperty(VDate, 'now', { configurable: true, writable: true, value: c.dateMs }); } catch (e3) { }
      } else { win.Date.now = function () { return c.dateMs(); }; }
    } catch (e4) { }
    if (realRAF) {
      win.requestAnimationFrame = function (cb) {
        return realRAF(function (ts) {
          var off = 0;
          try { off = c.offset(); } catch (e5) { }
          return cb(ts + off);
        });
      };
    }
    win.__GLC_CLOCK__ = c;
  }

  // God Mode: liquids call character.kill() (water kills Fireboy, lava kills
  // Watergirl, green goo kills both). While ON those handlers are replaced by
  // a counter, so the characters stay alive in the liquid.
  function applyGod() {
    var st = getLevel(); if (!st) return;
    var chars = [st.pers1, st.pers2];
    for (var i = 0; i < chars.length; i++) {
      var p = chars[i];
      if (!p || typeof p.kill !== 'function') continue;
      if (state.god) {
        if (!p.__glcGod) {
          p.__glcOrigKill = p.kill;
          p.kill = function () {
            state.blocked++;
            state.toast = 'Liquid death blocked (' + state.blocked + ')';
            state.toastType = 'ok';
            state.toastUntil = nowReal() + 1400;
          };
          p.__glcGod = true;
        }
      } else if (p.__glcGod) {
        p.kill = p.__glcOrigKill;
        p.__glcGod = false;
      }
    }
  }

  function finishLevel() {
    var st = getLevel();
    if (!st) { toast('Start a level first (PLAY -> level).', 'warn', 2600); return; }
    try {
      if (typeof st.gameFinish !== 'function') { toast('Finish is not available in this room.', 'warn', 2600); return; }
      st.gameFinish();
      toast('Level marked as finished.', 'ok', 2200);
    } catch (e) { toast('Finish failed: ' + ((e && e.message) || e), 'bad', 3500); }
  }

  function restartLevel() {
    var st = getLevel();
    var g = getGame();
    if (!st && g) {
      try {
        if (g.state.current === 'endGame') {
          var es = g.state.getCurrentState();
          if (es && es.menu && typeof es.menu.retry === 'function') {
            es.menu.retry();
            toast('Level restarted.', 'ok', 2200);
            return;
          }
        }
      } catch (e0) { }
    }
    if (!st) { toast('Start a level first (PLAY -> level).', 'warn', 2600); return; }
    try {
      st.retry();
      toast('Level restarted.', 'ok', 2200);
    } catch (e) { toast('Restart failed: ' + ((e && e.message) || e), 'bad', 3500); }
  }

  // Save editor: the game keeps its progress in a Backbone model
  // (game.progress -> localStorage "fb-forest:progress"); process() rebuilds
  // totalStars, level unlock states and saves through the game's own code.
  function unlockAll() {
    var g = getGame();
    if (!g || !g.progress || typeof g.progress.get !== 'function') { toast('The game is still loading...', 'warn', 2400); return; }
    try {
      var bk = { progress: win.localStorage.getItem('fb-forest:progress'), dprog: win.localStorage.getItem('fb-forest-dprog') };
      if (!win.localStorage.getItem(CFG.backupKey)) win.localStorage.setItem(CFG.backupKey, JSON.stringify(bk));
      var temples = g.progress.get('temples') || [];
      var levels = 0;
      for (var t = 0; t < temples.length; t++) {
        var lv = temples[t].levels || [];
        for (var i = 0; i < lv.length; i++) {
          var level = lv[i];
          var total = level.totalDiamonds || level.diamondsTotal || level.diamonds || 0;
          level.best = { stars: 3, diamonds: total, time: 0 };
          level.skipped = true;
          levels++;
        }
      }
      g.progress.process();
      toast('Unlocked ' + levels + ' levels with 3-star results (backup stored).', 'ok', 3600);
    } catch (e) { toast('Unlock failed: ' + ((e && e.message) || e), 'bad', 3800); }
  }

  function restoreSave() {
    var raw = null;
    try { raw = win.localStorage.getItem(CFG.backupKey); } catch (e) { }
    if (!raw) { toast('No backup yet - use Unlock All Levels first.', 'warn', 3000); return; }
    try {
      var bk = JSON.parse(raw);
      if (bk.progress === null || typeof bk.progress === 'undefined') win.localStorage.removeItem('fb-forest:progress');
      else win.localStorage.setItem('fb-forest:progress', bk.progress);
      if (bk.dprog === null || typeof bk.dprog === 'undefined') win.localStorage.removeItem('fb-forest-dprog');
      else win.localStorage.setItem('fb-forest-dprog', bk.dprog);
      toast('Original save restored - reloading the page...', 'ok', 2200);
      win.setTimeout(function () { try { location.reload(); } catch (e2) { } }, 700);
    } catch (e) { toast('Restore failed: ' + ((e && e.message) || e), 'bad', 3500); }
  }

  function applyAll() {
    if (win.__GLC_CLOCK__) win.__GLC_CLOCK__.speed = state.speed;
    try { applyGod(); } catch (e) { }
    refreshUI();
  }

  /* ========================================================================
   *  2. UI  (same panel ids/UX as the other Game Hack Menu panels)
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
    '      <div class="glc-row"><span class="glc-row-label">God Mode<small>water, lava and goo cannot kill you</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp</div>',
    '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Level &amp; Save</div>',
    '      <button type="button" class="glc-btn glc-primary" id="glc-unlock">Unlock All Levels (3 Stars Each)</button>',
    '      <button type="button" class="glc-btn" id="glc-restore">Restore Original Save</button>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Extras</div>',
    '      <button type="button" class="glc-btn" id="glc-finish">Finish Level</button>',
    '      <button type="button" class="glc-btn" id="glc-reload">Restart Level (keep cheats)</button>',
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
    ui.god.addEventListener('change', function () {
      state.god = !!ui.god.checked; saveSettings(); applyAll(); ui.god.blur();
      if (state.god) toast('God Mode ON - lethal liquids cannot kill you.', 'ok', 2200);
      else toast('God Mode OFF - water, lava and goo kill like normal.', 'warn', 2200);
    });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    q('glc-unlock').addEventListener('click', function (e) { unlockAll(); e.currentTarget.blur(); });
    q('glc-restore').addEventListener('click', function (e) { restoreSave(); e.currentTarget.blur(); });
    q('glc-finish').addEventListener('click', function (e) { finishLevel(); e.currentTarget.blur(); });
    q('glc-reload').addEventListener('click', function (e) { restartLevel(); e.currentTarget.blur(); });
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
    state.speed = Math.round(v * 100) / 100; saveSettings(); applyAll();
  }

  function gameStatus() {
    var g = getGame();
    if (!g) return { text: 'Waiting for the game to load...', cls: '' };
    if (!state.god) return { text: 'Off - water, lava and goo kill you like normal.', cls: '' };
    var st = getLevel();
    if (!st) return { text: 'Armed - waiting for a level (press PLAY on the title screen).', cls: 'glc-ok' };
    return { text: 'ACTIVE - lethal liquids cannot kill you. Blocked: ' + state.blocked + '.', cls: 'glc-ok' };
  }

  function refreshUI() {
    if (!ui.root) return;
    var st = { text: '', cls: '' };
    try { st = gameStatus(); } catch (e) { st = { text: 'status error: ' + ((e && e.message) || e), cls: 'glc-bad' }; }
    var sv = state.speed.toFixed(2) + '\u00d7';
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (doc.activeElement !== ui.god) ui.god.checked = !!state.god;
    if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
    if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
    var lvl = null; try { var lv = getLevel(); lvl = lv && lv.levelData ? (lv.levelData._id || lv.levelData.id || '?') : null; } catch (e2) { }
    var extra = 'level ' + (lvl !== null ? lvl : '-') + ' \u00b7 blocked ' + state.blocked + (win.localStorage.getItem(CFG.backupKey) ? ' \u00b7 backup stored' : '');
    var foot = 'clock ' + sv + ' \u00b7 ' + extra + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }

  function tick() {
    try { applyGod(); } catch (e) { }
    refreshUI();
  }

  win.__GLC = state;
  state._diag = {
    applyAll: applyAll, tick: tick, toast: toast, getGame: getGame, getLevel: getLevel,
    unlockAll: unlockAll, restoreSave: restoreSave, finishLevel: finishLevel, restartLevel: restartLevel, realNow: nowReal
  };

  try { installClock(); } catch (e6) { console.warn('[GLC] clock setup failed', e6); }
  try { applyGod(); } catch (e7) { }
  try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
  state.installed = true;
  win.setInterval(tick, 100);
  refreshUI();
})();
