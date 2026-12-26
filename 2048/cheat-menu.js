/*
 * ============================================================================
 *  2048 — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://2048game.com/  (classic open-source 2048 by Gabriele Cirulli,
 *  HTML5/JS, top-level page, no iframe)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open https://2048game.com/ (top-level page; dismiss any privacy
 *       dialog if it covers the board).
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *    3. The panel appears in the top-right corner. Make one move with the
 *       arrow keys (or a swipe) so the menu can latch onto the running game
 *       (status flips from "Armed" to "ACTIVE" / "Off").
 *    4. F5 reloads the original page = vanilla.
 *
 *  CHEATS
 *    - God Mode (No Game Over): when the board locks up and the game would
 *      show "Game over!", the menu clears the lowest tile so the board has a
 *      move again and you keep going. Game state is re-saved; toggle OFF and
 *      a locked board ends the run like normal again.
 *    - Undo Last Move: the menu snapshots the board before every move; one
 *      click restores the previous board and score (up to 30 moves back).
 *    - Set Score + Best to 999,999: writes both the live run score and the
 *      saved best score.
 *    - Biggest Tile -> 2048: sets your highest tile to 2048 (the win banner
 *      itself still fires the normal way, by making a 2048 merge).
 *    - New Game (keep cheats): starts a fresh 2-tile board without reloading
 *      the page, so the panel stays.
 *    - Time Warp: 2048 is turn-based with no game clock, so the speed
 *      slider scales the board's CSS animations (tile slide/pop, score
 *      pop-up, game-over fade) instead of a simulation.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: 2048game.com's copy of the classic 2048 code
 *  (js/game_manager.js, localStorage keys "gameState" and "bestScore").
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://2048game.com/';
  var CFG = {
    gameName: '2048',
    pageRe: /^https?:\/\/(www\.)?2048game\.com\//i,
    wrongPageMsg: '2048 cheat menu:\n\nOpen ' + GAME_URL + ' first (the classic 2048 by Gabriele Cirulli), then paste this snippet there.',
    storageKey: '__glc_2048_settings_v1'
  };
  var win = window, doc = document;

  // Already installed? Bring the panel back.
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] 2048 cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!CFG.pageRe.test(location.href) || typeof win.GameManager !== 'function' || !win.GameManager.prototype) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] 2048: open ' + GAME_URL + ' first (GameManager not found on this page).');
    return;
  }

  try { console.log('[GLC] 2048 runtime active'); } catch (eLog) { }
  var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var state = {
    god: true, speed: 1, rescues: 0, undo: [], toast: '', toastType: '', toastUntil: 0, lastRescue: -1e9, installed: false
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
  } catch (e1) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { } }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3000); refreshUI(); }

  function getGame() {
    var g = win.__G2048;
    return (g && g.grid && g.actuator && g.storageManager) ? g : null;
  }

  /* ========================================================================
   *  1. GAME HOOKS  (capture the GameManager instance, God Mode, Undo)
   * ====================================================================== */

  // The page's GameManager instance is created in application.js without a
  // global reference. It calls its prototype methods on every move/actuate,
  // so wrapping a few of them lets the menu latch onto the live instance.
  function pushUndo(json) {
    if (!json) return;
    state.undo.push(json);
    if (state.undo.length > 30) state.undo.shift();
  }

  function rescueIfNeeded(g) {
    if (!state.god || !g || !g.over) return;
    var t = nowReal();
    if (t - state.lastRescue < 350) return;
    state.lastRescue = t;
    var low = null;
    try {
      g.grid.eachCell(function (x, y, tile) { if (tile && (!low || tile.value < low.value)) low = tile; });
      if (low) g.grid.removeTile(low);
    } catch (e) { }
    g.over = false;
    state.rescues++;
    try { g.actuator.continueGame(); } catch (e2) { }
    try { withSuppress(function () { g.actuate(); }); } catch (e3) { }
    // The game's own game-over render may still be queued in a rAF; clear the
    // overlay right after it runs so the rescued board stays visible.
    win.setTimeout(function () {
      try { if (g && !g.over && !(g.won && !g.keepPlaying)) g.actuator.continueGame(); } catch (e4) { }
      refreshUI();
    }, 90);
    toast('Game Over rescued - cleared a ' + (low ? low.value : '?') + ' tile', 'ok', 2200);
  }

  function withSuppress(fn) {
    var prev = !!state.suppressUndo;
    state.suppressUndo = true;
    try { return fn(); } finally { state.suppressUndo = prev; }
  }

  // The page binds its input callbacks to the original method objects before
  // this snippet runs, so the reliable hook is GameManager.prototype.actuate:
  // every move, restore and new game ends with this.actuate().
  //  - it captures the live GameManager instance (window.__G2048),
  //  - it records the previous board/score for Undo whenever the state changed,
  //  - it runs the God Mode rescue if the board just locked up.
  var lastSerialized = null;
  function installHooks() {
    if (win.__GLC_2048_HOOKED__) return;
    win.__GLC_2048_HOOKED__ = true;
    try {
      var raw = win.localStorage.getItem('gameState');
      if (raw) lastSerialized = JSON.stringify(JSON.parse(raw));
    } catch (eInit) { }
    var proto = win.GameManager.prototype;

    if (typeof proto.actuate === 'function') {
      var origActuate = proto.actuate;
      proto.actuate = function () {
        win.__G2048 = this;
        var cur = null;
        try { cur = JSON.stringify(this.serialize()); } catch (e) { }
        try {
          if (cur !== null) {
            if (!state.suppressUndo) {
              if (lastSerialized !== null && cur !== lastSerialized) pushUndo(lastSerialized);
              lastSerialized = cur;
            } else {
              lastSerialized = cur;
            }
          }
        } catch (e1) { }
        var r = origActuate.apply(this, arguments);
        try { rescueIfNeeded(this); } catch (e2) { }
        return r;
      };
    }
    if (typeof proto.keepPlaying === 'function') {
      var origKeep = proto.keepPlaying;
      proto.keepPlaying = function () { win.__G2048 = this; return origKeep.apply(this, arguments); };
    }
    if (typeof proto.restart === 'function') {
      var origRestart = proto.restart;
      proto.restart = function () { win.__G2048 = this; state.undo = []; return origRestart.apply(this, arguments); };
    }
  }

  function undoMove() {
    var g = getGame();
    if (!g) { toast('Make one move first so the menu can connect.', 'warn', 3000); return; }
    if (!state.undo.length) { toast('Nothing to undo yet.', 'warn', 2200); return; }
    var snap;
    try { snap = JSON.parse(state.undo.pop()); } catch (e) { toast('Undo snapshot was unreadable.', 'bad'); return; }
    try {
      g.grid = new win.Grid(snap.grid.size, snap.grid.cells);
      g.score = snap.score;
      g.over = snap.over;
      g.won = snap.won;
      g.keepPlaying = snap.keepPlaying;
      g.actuator.continueGame();
      withSuppress(function () { g.actuate(); });
      toast('Undid last move.', 'ok', 1800);
    } catch (e2) { toast('Undo failed: ' + ((e2 && e2.message) || e2), 'bad', 3500); }
  }

  function setScore() {
    var g = getGame();
    if (!g) { toast('Make one move first so the menu can connect.', 'warn', 3000); return; }
    try {
      g.score = 999999;
      g.storageManager.setBestScore(999999);
      withSuppress(function () { g.actuate(); });
      toast('Score and best score set to 999,999.', 'ok', 2600);
    } catch (e) { toast('Score edit failed: ' + ((e && e.message) || e), 'bad', 3500); }
  }

  function maxTile() {
    var g = getGame();
    if (!g) { toast('Make one move first so the menu can connect.', 'warn', 3000); return; }
    var best = null;
    try { g.grid.eachCell(function (x, y, tile) { if (tile && (!best || tile.value > best.value)) best = tile; }); } catch (e) { }
    if (!best) { toast('No tiles on the board.', 'warn', 2200); return; }
    if (best.value >= 2048) { toast('Biggest tile is already ' + best.value + '.', 'warn', 2600); return; }
    try {
      var old = best.value;
      best.value = 2048;
      withSuppress(function () { g.actuate(); });
      toast('Biggest tile ' + old + ' -> 2048. Merge two 1024s to trigger the win banner the normal way.', 'ok', 4200);
    } catch (e2) { toast('Tile edit failed: ' + ((e2 && e2.message) || e2), 'bad', 3500); }
  }

  function newGame() {
    var g = getGame();
    if (!g) { toast('Make one move first so the menu can connect.', 'warn', 3000); return; }
    try {
      g.storageManager.clearGameState();
      withSuppress(function () { g.setup(); });
      state.undo = [];
      toast('New game started (panel kept).', 'ok', 2200);
    } catch (e) { toast('New game failed: ' + ((e && e.message) || e), 'bad', 3500); }
  }

  // Time Warp for a turn-based game: scale the CSS animation/transition
  // durations (tile slide 100 ms, pop/appear 250 ms, score pop-up 600 ms,
  // game-over fade 800 ms + 1.2 s delay) through one CSS variable.
  function applyAnimationSpeed() {
    try {
      doc.documentElement.style.setProperty('--glc-tempo', String(state.speed));
      if (win.__GLC_CLOCK__) win.__GLC_CLOCK__.speed = state.speed;
    } catch (e) { }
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

  // Time Warp stylesheet: the original durations divided by --glc-tempo.
  var ANIM_CSS = [
    '.tile{transition-duration:calc(100ms / var(--glc-tempo, 1)) !important}',
    '.tile-new .tile-inner{animation-duration:calc(250ms / var(--glc-tempo, 1)) !important;animation-delay:calc(100ms / var(--glc-tempo, 1)) !important}',
    '.tile-merged .tile-inner{animation-duration:calc(250ms / var(--glc-tempo, 1)) !important}',
    '.score-addition{animation-duration:calc(600ms / var(--glc-tempo, 1)) !important}',
    '.game-message{animation-duration:calc(800ms / var(--glc-tempo, 1)) !important;animation-delay:calc(1.2s / var(--glc-tempo, 1)) !important}'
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
    '      <div class="glc-row"><span class="glc-row-label">God Mode<small>a locked board clears a low tile instead of ending</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp <span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.8">tile animation speed</span></div>',
    '      <div class="glc-row"><span class="glc-row-label">Animation speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Score &amp; Tiles</div>',
    '      <button type="button" class="glc-btn glc-primary" id="glc-score">Set Score + Best to 999,999</button>',
    '      <button type="button" class="glc-btn" id="glc-tile">Biggest Tile &rarr; 2048</button>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Extras</div>',
    '      <button type="button" class="glc-btn" id="glc-undo">Undo Last Move</button>',
    '      <button type="button" class="glc-btn" id="glc-reload">New Game (keep cheats)</button>',
    '    </div>',
    '    <div class="glc-toast" id="glc-toast"></div>',
    '    <div class="glc-foot" id="glc-foot">initialising...</div>',
    '  </div>',
    '</div>'
  ].join('\n');

  function buildUI() {
    if (q('glc-root')) return;
    var style = doc.createElement('style'); style.id = 'glc-style'; style.textContent = CSS;
    var anim = doc.createElement('style'); anim.id = 'glc-anim-style'; anim.textContent = ANIM_CSS;
    (doc.head || doc.documentElement).appendChild(style);
    (doc.head || doc.documentElement).appendChild(anim);
    var root = doc.createElement('div'); root.id = 'glc-root'; root.innerHTML = PANEL_HTML;
    (doc.body || doc.documentElement).appendChild(root);
    ui.root = root; ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn');
    ui.god.checked = !!state.god; ui.speed.value = String(state.speed);
    ui.god.addEventListener('change', function () {
      state.god = !!ui.god.checked; saveSettings(); applyAll(); ui.god.blur();
      if (state.god) toast('God Mode ON - a locked board will clear a low tile.', 'ok', 2200);
      else toast('God Mode OFF - a full board ends the run like normal.', 'warn', 2200);
    });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    q('glc-score').addEventListener('click', function (e) { setScore(); e.currentTarget.blur(); });
    q('glc-tile').addEventListener('click', function (e) { maxTile(); e.currentTarget.blur(); });
    q('glc-undo').addEventListener('click', function (e) { undoMove(); e.currentTarget.blur(); });
    q('glc-reload').addEventListener('click', function (e) { newGame(); e.currentTarget.blur(); });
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

  function applyAll() {
    applyAnimationSpeed();
    try { var g = getGame(); if (g) rescueIfNeeded(g); } catch (e) { }
    refreshUI();
  }

  function gameStatus() {
    var g = getGame();
    if (!state.god) return { text: 'Off - a full board ends the run like normal.', cls: '' };
    if (!g) return { text: 'Armed - make one move (arrow key/swipe) to connect.', cls: 'glc-warn' };
    return { text: 'ACTIVE - a locked board clears a low tile to keep you going (rescues: ' + state.rescues + ').', cls: 'glc-ok' };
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
    var g = getGame();
    var extra = 'score ' + (g ? g.score : '-') + ' \u00b7 best ' + (g ? g.storageManager.getBestScore() : '-') + ' \u00b7 undo ' + state.undo.length;
    var foot = 'tempo ' + sv + ' \u00b7 ' + extra + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }

  function tick() {
    try {
      var g = getGame();
      if (g) rescueIfNeeded(g);
    } catch (e) { }
    refreshUI();
  }

  win.__GLC = state;
  state._diag = {
    applyAll: applyAll, tick: tick, toast: toast, getGame: getGame, setScore: setScore, maxTile: maxTile,
    undoMove: undoMove, newGame: newGame, rescueIfNeeded: rescueIfNeeded, realNow: nowReal
  };
  win.__GLC_CLOCK__ = { speed: state.speed };

  try { installHooks(); } catch (e7) { console.warn('[GLC] hook install failed', e7); }
  try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
  applyAll();
  win.setInterval(tick, 100);
  refreshUI();
})();
