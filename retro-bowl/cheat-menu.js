/*
 * ============================================================================
 *  RETRO BOWL — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://poki.com/en/g/retro-bowl  (Poki HTML5 build, GameMaker HTML5)
 * ----------------------------------------------------------------------------
 *  Single-player browser game (Poki licensed web version, GameMaker HTML5
 *  runtime). Everything here runs locally in your browser tab and edits only
 *  local client-side game state / save data.
 *
 *  HOW TO USE (console snippet)
 *    1. Open https://poki.com/en/g/retro-bowl and let the game load.
 *    2. Press F12 -> Console. In the Console context dropdown pick the game
 *       frame ending in gdn.poki.com (the game is embedded in a Poki page).
 *    3. Paste this whole file (or the one-line loader command) and press Enter.
 *    4. The panel appears top-right immediately (no page reload needed).
 *       Press F5 or "Reload Page" to return to vanilla.
 *
 *  CHEATS
 *    - Infinite Credits (main switch): keeps the game's coach credits topped
 *      up at 999,999 (spend freely; it refills).
 *    - Set Credits / +100,000: edits the live credits value and saves the
 *      game's own save file.
 *    - Time Warp 0.5x - 3x: changes the game's target frame rate and (for
 *      speeds other than 1x) drives its frame scheduler with a timer instead
 *      of requestAnimationFrame so higher speeds can run above the display
 *      refresh cap.
 *    - Max Fan Rating: sets the team's fan rating to 100%.
 *    - Reload Page: reloads the game frame (vanilla).
 *
 *  Build-specific: targets the GameMaker HTML5 runtime where the compiled GML
 *  functions are global (window.GetWithArray / YYASSET_REF / gml_Script_*),
 *  the save-game controller is object ref 0x00000056 and its fields include
 *  gmlcoach_credit / gmlfans. If those are missing the status line reports
 *  waiting instead of pretending success.
 * ============================================================================
 */
(function () {
  'use strict';

  var CFG = {
    gameName: 'RETRO BOWL',
    pageRe: /^https?:\/\/[a-z0-9-]+\.gdn\.poki\.com\//i,
    gameUrl: 'https://poki.com/en/g/retro-bowl',
    wrongPageMsg: 'Retro Bowl cheat menu:\n\nOpen https://poki.com/en/g/retro-bowl and paste this in the game frame.\n\nIn the DevTools Console context dropdown pick the frame ending in gdn.poki.com, then paste again.',
    storageKey: '__glc_retrobowl_settings_v1',
    ctrlRef: 0x56
  };
  var win = window, doc = document;

  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.info('[GLC] Retro Bowl cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!CFG.pageRe.test(location.href)) {
    try { alert(CFG.wrongPageMsg); } catch (eW) { }
    console.warn('[GLC] Retro Bowl: open ' + CFG.gameUrl + ' and paste in the gdn.poki.com game frame.');
    return;
  }
  var hasGameScript = false;
  try {
    for (var si = 0; si < doc.scripts.length; si++) {
      var sc = doc.scripts[si];
      if (sc.src && /RetroBowl\.js/i.test(sc.src)) { hasGameScript = true; break; }
    }
  } catch (eS) { }
  if (!hasGameScript) {
    try { alert(CFG.wrongPageMsg); } catch (eW2) { }
    console.warn('[GLC] Retro Bowl: RetroBowl.js script not found on this frame.');
    return;
  }

  var realLog = (console && console.log) ? console.log.bind(console) : function () { };
  var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;

  var state = {
    on: true, speed: 1, installed: false, toast: '', toastType: '', toastUntil: 0
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.on === 'boolean') state.on = saved.on;
    if (typeof saved.speed === 'number' && saved.speed >= 0.5 && saved.speed <= 3) state.speed = saved.speed;
  } catch (e1) { }
  function saveSettings() {
    try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ on: state.on, speed: state.speed })); } catch (e) { }
  }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 2400); refreshUI(); }

  var CREDIT_CAP = 999999;
  var MAX_CREDITS = 99999999;
  var origVq3 = null;
  var origFps = 60;
  var timerVq3Active = false;
  var lastLockCredit = -1;

  /* ------------------------------------------------------------------------
   *  Game access (GameMaker HTML5 runtime globals)
   * ---------------------------------------------------------------------- */
  function runtimeReady() {
    try {
      return typeof win.GetWithArray === 'function' && typeof win.YYASSET_REF === 'function' &&
        win.global && typeof win.global === 'object' &&
        typeof win.gml_Script_s_savegame === 'function' && typeof win._Vq3 === 'function';
    } catch (e) { return false; }
  }
  function getCtrl() {
    try {
      if (typeof win.GetWithArray !== 'function' || typeof win.YYASSET_REF !== 'function') return null;
      var arr = win.GetWithArray(win.YYASSET_REF(CFG.ctrlRef));
      return (arr && arr.length) ? arr[0] : null;
    } catch (e) { return null; }
  }
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : (typeof v === 'string' ? parseFloat(v) : NaN); }
  function getCredit() { var c = getCtrl(); return c ? num(c.gmlcoach_credit) : NaN; }
  function getFans() { var c = getCtrl(); return c ? num(c.gmlfans) : NaN; }
  function setCredit(v) {
    var c = getCtrl();
    if (!c) return false;
    v = Math.round(v);
    if (!isFinite(v) || v < 0) v = 0;
    if (v > MAX_CREDITS) v = MAX_CREDITS;
    c.gmlcoach_credit = v;
    return true;
  }
  function saveGame() {
    var c = getCtrl();
    if (!c) return false;
    try {
      if (typeof win.gml_Script_s_savegame !== 'function') return false;
      var first = !!c.gmlfirst_load;
      win.gml_Script_s_savegame(c, c);
      if (first) win.gml_Script_s_savegame(c, c);
      return true;
    } catch (e) { return false; }
  }

  /* ------------------------------------------------------------------------
   *  Time Warp: target frame rate + scheduler override for speeds != 1x
   * ---------------------------------------------------------------------- */
  function timerVq3(cb) {
    var sp = Math.round(state.speed * 100) / 100;
    if (!(sp > 0)) sp = 1;
    var interval = Math.max(4, Math.round(1000 / (origFps * sp)));
    // Keep the GameMaker runtime's own frame pacer from adding a second delay
    // on top of this timer (it would otherwise accumulate lead and double-pace).
    try { if (typeof win._Nq3 === 'number') win._Nq3 = 0; } catch (eN) { }
    return win.setTimeout(function () {
      try { cb((win.performance && win.performance.now) ? win.performance.now() : Date.now()); } catch (e) { }
    }, interval);
  }
  function applySpeed() {
    if (!runtimeReady()) return;
    try {
      if (!origVq3) {
        origVq3 = win._Vq3;
        origFps = (typeof win.game_get_speed === 'function') ? (num(win.game_get_speed(0)) || 60) : 60;
        if (!(origFps > 0)) origFps = 60;
      }
      var sp = Math.round(state.speed * 100) / 100;
      try { if (typeof win._Nq3 === 'number') win._Nq3 = 0; } catch (eN0) { }
      if (sp === 1) {
        if (timerVq3Active) { win._Vq3 = origVq3; timerVq3Active = false; }
        if (typeof win.game_set_speed === 'function') win.game_set_speed(origFps, 0);
      } else {
        if (!timerVq3Active) { win._Vq3 = timerVq3; timerVq3Active = true; }
        else if (win._Vq3 !== timerVq3) { win._Vq3 = timerVq3; }
        if (typeof win.game_set_speed === 'function') win.game_set_speed(origFps * sp, 0);
      }
    } catch (e) { }
  }

  function setSpeed(v) {
    if (!(typeof v === 'number' && isFinite(v))) return;
    if (v < 0.5) v = 0.5;
    if (v > 3) v = 3;
    state.speed = Math.round(v * 100) / 100;
    saveSettings();
    applySpeed();
    refreshUI();
  }

  /* ------------------------------------------------------------------------
   *  Actions
   * ---------------------------------------------------------------------- */
  function setInfinite(on, silent) {
    state.on = !!on;
    saveSettings();
    if (state.on) {
      if (setCredit(CREDIT_CAP)) saveGame();
      lastLockCredit = CREDIT_CAP;
      if (!silent) toast('Infinite Credits ON - credits held at ' + CREDIT_CAP.toLocaleString() + '.', 'ok', 2600);
    } else if (!silent) {
      toast('Infinite Credits OFF - normal credits.', 'warn', 2400);
    }
    refreshUI();
  }

  function applyCredits(value, label) {
    var v = parseInt(value, 10);
    if (!isFinite(v) || v < 0) { toast('Enter a whole credit amount (0 or higher).', 'warn', 2600); return false; }
    if (v > MAX_CREDITS) v = MAX_CREDITS;
    if (state.on && v < CREDIT_CAP) {
      state.on = false; saveSettings();
    }
    if (!setCredit(v)) { toast('Game is not ready yet.', 'warn', 2200); return false; }
    saveGame();
    lastLockCredit = v;
    toast((label || 'Credits set to') + ' ' + v.toLocaleString() + '.', 'ok', 2600);
    refreshUI();
    return true;
  }

  function addCredits(delta) {
    var cur = getCredit();
    if (!isFinite(cur)) { toast('Game is not ready yet.', 'warn', 2200); return false; }
    var v = Math.min(MAX_CREDITS, Math.max(0, Math.round(cur + delta)));
    if (!setCredit(v)) return false;
    saveGame();
    lastLockCredit = v;
    toast('Added ' + Math.round(delta).toLocaleString() + ' credits - now ' + v.toLocaleString() + '.', 'ok', 2800);
    refreshUI();
    return true;
  }

  function maxFans() {
    var c = getCtrl();
    if (!c) { toast('Game is not ready yet.', 'warn', 2200); return false; }
    c.gmlfans = 100;
    saveGame();
    toast('Fan rating set to 100%.', 'ok', 2400);
    refreshUI();
    return true;
  }

  function reloadPage() {
    toast('Reloading Retro Bowl (vanilla)...', 'ok', 1400);
    win.setTimeout(function () { try { location.reload(); } catch (e) { } }, 350);
  }

  /* ========================================================================
   *  UI  (same panel ids/UX as the other Game Hack Menu panels)
   * ==================================================================== */
  var ui = {};
  function q(id) { return doc.getElementById(id); }

  var CSS = [
    '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
    '#glc-root *{box-sizing:border-box}',
    '#glc-panel{position:absolute;pointer-events:auto;top:14px;right:14px;width:300px;background:linear-gradient(180deg,rgba(10,20,40,.97),rgba(5,10,22,.98));border:1px solid rgba(126,178,255,.30);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
    '#glc-panel.glc-min{width:auto;min-width:226px}',
    '#glc-panel.glc-min .glc-body{display:none}',
    '#glc-panel.glc-min .glc-head{border-bottom:0}',
    '.glc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 11px 10px 13px;cursor:grab;background:linear-gradient(90deg,rgba(126,178,255,.24),rgba(255,166,77,.08) 60%,rgba(255,255,255,0) 100%);border-bottom:1px solid rgba(255,255,255,.08)}',
    '.glc-head:active{cursor:grabbing}',
    '.glc-title{display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.7px;font-size:12.5px;text-transform:uppercase;white-space:nowrap}',
    '.glc-dot{width:9px;height:9px;border-radius:50%;background:#ffa64d;box-shadow:0 0 10px #ffa64d;flex:none}',
    '.glc-sub{font-weight:600;color:#95aecf;font-size:10px;letter-spacing:.5px}',
    '.glc-minbtn{border:0;background:rgba(255,255,255,.09);color:#dfeefc;width:25px;height:25px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex:none}',
    '.glc-minbtn:hover{background:rgba(255,255,255,.18)}',
    '.glc-body{padding:8px 9px 9px;display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - 76px);overflow-y:auto}',
    '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(126,178,255,.14);border-radius:10px;padding:7px 9px 8px;display:flex;flex-direction:column;gap:6px}',
    '.glc-sec-title{font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#91abc9;display:flex;justify-content:space-between;align-items:center}',
    '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.glc-row-label{font-weight:600;font-size:13px;color:#eef6ff}',
    '.glc-row-label small{display:block;font-weight:500;font-size:10.5px;color:#8fa8c4;margin-top:1px}',
    '.glc-switch{appearance:none;-webkit-appearance:none;width:44px;height:25px;border-radius:999px;background:#26364d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
    '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#cfdcec;transition:left .15s,background .15s}',
    '.glc-switch:checked{background:#1d6fc4;border-color:rgba(126,178,255,.7)}',
    '.glc-switch:checked::after{left:21px;background:#b9dcff}',
    '.glc-status{font-size:11px;color:#9fb6d1;min-height:14px;overflow-wrap:anywhere}',
    '.glc-status.glc-ok{color:#7ed0ff}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
    '.glc-val{font-weight:800;font-size:13px;color:#7ec2ff;font-variant-numeric:tabular-nums}',
    '.glc-range{width:100%;height:20px;margin:0;accent-color:#ffa64d;cursor:pointer}',
    '.glc-chips{display:flex;gap:5px}',
    '.glc-chips button{flex:1;border:1px solid rgba(126,178,255,.18);background:rgba(126,178,255,.08);color:#dff1ff;border-radius:7px;padding:4px 0;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.glc-chips button:hover{background:rgba(126,178,255,.22);border-color:rgba(126,178,255,.55)}',
    '.glc-btn{width:100%;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:8px;padding:7px 9px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
    '.glc-btnrow{display:flex;gap:6px} .glc-btnrow .glc-btn{flex:1;padding:7px 4px;font-size:11px}',
    '.glc-btn:hover{background:rgba(255,255,255,.12)}',
    '.glc-btn:disabled{opacity:.5;cursor:default}',
    '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(255,166,77,.24),rgba(126,178,255,.20));border-color:rgba(255,166,77,.5)}',
    '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(255,166,77,.36),rgba(126,178,255,.30))}',
    '.glc-inputrow{display:flex;gap:6px;align-items:center}',
    '.glc-input{flex:1;width:100%;min-width:0;border:1px solid rgba(126,178,255,.24);background:rgba(0,0,0,.32);color:#eef6ff;border-radius:8px;padding:6px 8px;font-size:12.5px;font-weight:700;font-family:inherit;outline:none}',
    '.glc-input:focus{border-color:rgba(255,166,77,.7)}',
    '.glc-smallbtn{flex:none;width:auto;padding:6px 12px}',
    '.glc-info{font-size:10.5px;color:#8fa9c4}',
    '.glc-foot{font-size:10.5px;color:#849db8;text-align:center;min-height:14px}',
    '.glc-toast{font-size:11px;font-weight:600;text-align:center;min-height:0;color:#7ec2ff}',
    '.glc-toast.glc-ok{color:#7ed0ff}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}'
  ].join('\n');

  var PANEL_HTML = [
    '<div id="glc-panel">',
    '  <div class="glc-head" id="glc-drag">',
    '    <div class="glc-title"><span class="glc-dot"></span>' + CFG.gameName + ' <span class="glc-sub">cheat menu</span></div>',
    '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
    '  </div>',
    '  <div class="glc-body">',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Infinite Credits</div>',
    '      <div class="glc-row"><span class="glc-row-label">Infinite Credits<small>keeps coach credits topped up at 999,999</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Credits</div>',
    '      <div class="glc-inputrow"><input type="number" class="glc-input" id="glc-credits-input" min="0" max="99999999" step="1" placeholder="Credits amount" aria-label="Credits amount"><button type="button" class="glc-btn glc-primary glc-smallbtn" id="glc-credits-set">Set</button></div>',
    '      <button type="button" class="glc-btn" id="glc-credits-add">+100,000 Credits</button>',
    '      <div class="glc-info" id="glc-info"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp <span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.8">game speed</span></div>',
    '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.5" max="3" step="0.25" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Extras</div>',
    '      <div class="glc-btnrow"><button type="button" class="glc-btn" id="glc-fans" title="Set the team fan rating to 100%">Fan Rating 100%</button><button type="button" class="glc-btn" id="glc-reload" title="Reload the page (vanilla)">Reload Page</button></div>',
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
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot');
    ui.minbtn = q('glc-minbtn'); ui.creditsInput = q('glc-credits-input'); ui.creditsSet = q('glc-credits-set');
    ui.creditsAdd = q('glc-credits-add'); ui.info = q('glc-info'); ui.fans = q('glc-fans');
    ui.god.checked = !!state.on; ui.speed.value = String(state.speed);
    ui.god.addEventListener('change', function () { setInfinite(!!ui.god.checked, false); ui.god.blur(); });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    ui.creditsSet.addEventListener('click', function (e) { applyCredits(ui.creditsInput.value, 'Credits set to'); e.currentTarget.blur(); });
    ui.creditsInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); applyCredits(ui.creditsInput.value, 'Credits set to'); ui.creditsInput.blur(); }
    });
    ui.creditsAdd.addEventListener('click', function (e) { addCredits(100000); e.currentTarget.blur(); });
    ui.fans.addEventListener('click', function (e) { maxFans(); e.currentTarget.blur(); });
    q('glc-reload').addEventListener('click', function (e) { reloadPage(); e.currentTarget.blur(); });
    ui.minbtn.addEventListener('click', function (e) {
      e.stopPropagation(); var m = ui.panel.classList.toggle('glc-min'); ui.minbtn.innerHTML = m ? '+' : '&#8211;'; ui.minbtn.blur();
    });
    ['keydown', 'keyup', 'keypress'].forEach(function (t) {
      root.addEventListener(t, function (e) { e.stopPropagation(); }, false);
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

  function gameStatus() {
    if (!runtimeReady()) return { text: 'Waiting for Retro Bowl to finish loading...', cls: '' };
    if (!state.on) return { text: 'Off - credits only change through normal play.', cls: '' };
    if (!getCtrl()) return { text: 'Waiting for the game save to load...', cls: '' };
    return { text: 'ACTIVE - credits held at ' + CREDIT_CAP.toLocaleString() + ' (topped up as you spend).', cls: 'glc-ok' };
  }

  function refreshUI() {
    if (!ui.root) return;
    var st = { text: '', cls: '' };
    try { st = gameStatus(); } catch (e) { st = { text: 'status error: ' + ((e && e.message) || e), cls: 'glc-bad' }; }
    var sv = state.speed.toFixed(2) + '\u00d7';
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (doc.activeElement !== ui.god) ui.god.checked = !!state.on;
    if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
    if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
    var cr = getCredit(), fa = getFans();
    var info = 'Credits: ' + (isFinite(cr) ? Math.round(cr).toLocaleString() : '-') + ' \u00b7 Fans: ' + (isFinite(fa) ? Math.round(fa) + '%' : '-');
    if (ui.info && ui.info.textContent !== info) ui.info.textContent = info;
    if (ui.creditsInput && doc.activeElement !== ui.creditsInput && !ui.creditsInput.value) {
      // leave empty so the user can type easily; no sync needed
    }
    var foot = 'infinite ' + (state.on ? 'on' : 'off') + ' \u00b7 credits ' + (isFinite(cr) ? Math.round(cr).toLocaleString() : '-') + ' \u00b7 speed ' + sv + ' \u00b7 fans ' + (isFinite(fa) ? Math.round(fa) + '%' : '-') + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }

  function tick() {
    try {
      if (state.on) {
        var c = getCtrl();
        if (c) {
          var cr = num(c.gmlcoach_credit);
          if (cr < CREDIT_CAP) {
            c.gmlcoach_credit = CREDIT_CAP;
            lastLockCredit = CREDIT_CAP;
            saveGame();
          }
        }
      }
      refreshUI();
    } catch (e) { }
  }

  win.__GLC = state;
  state._diag = {
    getCtrl: getCtrl, runtimeReady: runtimeReady, getCredit: getCredit, getFans: getFans,
    setCredit: setCredit, applyCredits: applyCredits, addCredits: addCredits, maxFans: maxFans,
    setInfinite: setInfinite, setSpeed: setSpeed, applySpeed: applySpeed, saveGame: saveGame,
    reloadPage: reloadPage, toast: toast, refreshUI: refreshUI, realNow: nowReal,
    getState: function () { return { on: state.on, speed: state.speed, installed: state.installed, timerVq3Active: timerVq3Active, origFps: origFps }; }
  };

  try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
  win.setInterval(tick, 400);
  refreshUI();

  // Wait for the GameMaker runtime and then attach our Time Warp scheduler.
  var tries = 0;
  function waitForRuntime() {
    tries++;
    if (runtimeReady()) {
      try {
        state.installed = true;
        applySpeed();
        if (state.on) {
          var c = getCtrl();
          if (c && num(c.gmlcoach_credit) < CREDIT_CAP) setInfinite(true, true);
        }
        realLog('[GLC] Retro Bowl runtime attached');
        refreshUI();
      } catch (eA) { console.error('[GLC] attach failed', eA); }
      return true;
    }
    if (tries > 600) { console.warn('[GLC] Retro Bowl runtime did not appear.'); return true; }
    return false;
  }
  if (!waitForRuntime()) {
    var waitTimer = win.setInterval(function () {
      if (waitForRuntime()) win.clearInterval(waitTimer);
    }, 100);
  }
})();
