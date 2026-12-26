/*
 * ============================================================================
 *  CHROME DINO GAME — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://wayou.github.io/t-rex-runner/  (the classic Chrome T-Rex
 *  runner from Chromium's offline easter egg, HTML5 canvas, top-level page)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open https://wayou.github.io/t-rex-runner/ (top-level page, no iframe,
 *       no ads, no login).
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *    3. The panel appears in the top-right corner. Press Space to start a run
 *       (or paste while one is already running).
 *    4. F5 reloads the original page = vanilla.
 *
 *  CHEATS
 *    - God Mode (Smash Through): obstacles that hit the dino are removed on
 *      contact instead of ending the run; you keep running and the score
 *      keeps counting (the hit counter goes up). OFF restores the game's own
 *      gameOver handler: the next collision crashes you like normal.
 *    - Time Warp: 0.25x - 3.00x game speed, live. The game computes its frame
 *      delta from performance.now(); the menu feeds that clock a virtual
 *      time source, so running speed, gravity, obstacles and distance all
 *      speed up or slow down together.
 *    - Set Score + High Score to 99,999: writes the live distance meter and
 *      the session high score in one click.
 *    - Clear Obstacles: removes every obstacle currently on screen.
 *    - Restart Run: the game's own restart routine (keeps the panel and your
 *      settings).
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: wayou.github.io/t-rex-runner index.js (Chromium T-Rex
 *  runner extract, global Runner.instance_). This page keeps the high score
 *  for the session only (the game code has no local storage).
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://wayou.github.io/t-rex-runner/';
  var CFG = {
    gameName: 'CHROME DINO',
    pageRe: /^https?:\/\/wayou\.github\.io\/t-rex-runner\//i,
    wrongPageMsg: 'Chrome Dino cheat menu:\n\nOpen ' + GAME_URL + ' first (the Chrome T-Rex runner), then paste this snippet there.',
    storageKey: '__glc_dino_settings_v1'
  };
  var win = window, doc = document;

  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] Chrome Dino cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!CFG.pageRe.test(location.href) || typeof win.Runner !== 'function') {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] Chrome Dino: open ' + GAME_URL + ' first (Runner not found on this page).');
    return;
  }

  try { console.log('[GLC] Chrome Dino runtime active'); } catch (eLog) { }
  var realPerf = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var realDateNow = Date.now.bind(Date);
  var nowReal = realPerf;

  var state = {
    god: true, speed: 1, hits: 0, installed: false, toast: '', toastType: '', toastUntil: 0
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
  } catch (e1) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { } }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 2500); refreshUI(); }

  function getRunner() {
    try {
      var r = win.Runner && win.Runner.instance_;
      return (r && r.tRex && r.horizon && r.distanceMeter) ? r : null;
    } catch (e) { return null; }
  }

  /* ========================================================================
   *  1. VIRTUAL CLOCK (Time Warp) + GAME HOOKS
   * ====================================================================== */

  // The game reads getTimeStamp() -> performance.now() for every frame delta.
  // A continuous virtual-time offset scales that clock (and Date.now/Date for
  // safety) while the menu's own UI keeps using the real clock.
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
    win.__GLC_CLOCK__ = c;
  }

  // God Mode: swap the live instance's gameOver() for a handler that removes
  // the obstacle the dino just hit and keeps the run going. OFF restores the
  // original function from the instance.
  function applyGod() {
    var r = getRunner(); if (!r) return;
    if (state.god) {
      if (!r.__glcGod) {
        r.__glcOrigGameOver = r.gameOver;
        r.__glcGod = true;
        r.gameOver = function () {
          state.hits++;
          try {
            if (this.horizon && this.horizon.obstacles && this.horizon.obstacles.length) this.horizon.obstacles.shift();
          } catch (e) { }
          state.toast = 'Obstacle smashed (' + state.hits + ')';
          state.toastType = 'ok';
          state.toastUntil = nowReal() + 1400;
        };
      }
    } else if (r.__glcGod) {
      r.gameOver = r.__glcOrigGameOver;
      r.__glcGod = false;
    }
  }

  function clearObstacles() {
    var r = getRunner();
    if (!r) { toast('Game is still loading...', 'warn', 2200); return; }
    try {
      var n = r.horizon.obstacles.length;
      r.horizon.obstacles.length = 0;
      toast(n ? 'Cleared ' + n + ' obstacle' + (n === 1 ? '' : 's') + '.' : 'No obstacles on screen right now.', n ? 'ok' : 'warn', 2000);
    } catch (e) { toast('Clear failed: ' + ((e && e.message) || e), 'bad', 3000); }
  }

  function setScore() {
    var r = getRunner();
    if (!r) { toast('Game is still loading...', 'warn', 2200); return; }
    try {
      // displayed score = round(distanceRan * 0.025); 3,999,960 -> 99,999
      r.distanceRan = 3999960;
      if (!(r.highestScore >= 3999960)) r.highestScore = 3999960;
      if (r.distanceMeter && r.distanceMeter.setHighScore) r.distanceMeter.setHighScore(r.highestScore);
      toast('Score and high score set to 99,999.', 'ok', 2600);
    } catch (e) { toast('Score edit failed: ' + ((e && e.message) || e), 'bad', 3000); }
  }

  function restartRun() {
    var r = getRunner();
    if (!r) { toast('Game is still loading...', 'warn', 2200); return; }
    try {
      if (r.raqId) { try { r.stop(); } catch (e) { } }
      r.restart();
      toast('Run restarted.', 'ok', 1800);
    } catch (e2) { toast('Restart failed: ' + ((e2 && e2.message) || e2), 'bad', 3000); }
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
    '      <div class="glc-row"><span class="glc-row-label">God Mode<small>obstacles smash on contact instead of ending the run</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp</div>',
    '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Score</div>',
    '      <button type="button" class="glc-btn glc-primary" id="glc-score">Set Score + High Score to 99,999</button>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Extras</div>',
    '      <button type="button" class="glc-btn" id="glc-clear">Clear Obstacles</button>',
    '      <button type="button" class="glc-btn" id="glc-reload">Restart Run (keep cheats)</button>',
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
      if (state.god) toast('God Mode ON - obstacles smash on contact.', 'ok', 2200);
      else toast('God Mode OFF - obstacles crash you like normal.', 'warn', 2200);
    });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    q('glc-score').addEventListener('click', function (e) { setScore(); e.currentTarget.blur(); });
    q('glc-clear').addEventListener('click', function (e) { clearObstacles(); e.currentTarget.blur(); });
    q('glc-reload').addEventListener('click', function (e) { restartRun(); e.currentTarget.blur(); });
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

  function displayScore(r) {
    try { return Math.round(Math.ceil(r.distanceRan) * 0.025); } catch (e) { return 0; }
  }

  function gameStatus() {
    var r = getRunner();
    if (!r) return { text: 'Starting Chrome Dino...', cls: '' };
    if (!state.god) return { text: 'Off - hitting an obstacle crashes you like normal.', cls: '' };
    if (!r.playing && !r.crashed) return { text: 'Armed - press Space to start; collisions will be smashed.', cls: 'glc-ok' };
    return { text: 'ACTIVE - obstacles smash on contact; you keep running. Hits: ' + state.hits + '.', cls: 'glc-ok' };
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
    var r = getRunner();
    var extra = 'score ' + (r ? displayScore(r) : '-') + ' \u00b7 hi ' + (r ? Math.round((r.highestScore || 0) * 0.025) : '-') + ' \u00b7 hits ' + state.hits;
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
    applyAll: applyAll, tick: tick, toast: toast, getRunner: getRunner, setScore: setScore,
    clearObstacles: clearObstacles, restartRun: restartRun, realNow: nowReal
  };

  try { installClock(); } catch (e6) { console.warn('[GLC] clock setup failed', e6); }
  try { applyGod(); } catch (e7) { }
  try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
  state.installed = true;
  win.setInterval(tick, 100);
  refreshUI();
})();
