/*
 * ============================================================================
 *  SLITHER.IO — LOCAL HELPER MENU  (single-file paste-in console snippet)
 *  For https://slither.io/  (the classic browser snake game, HTML5 canvas)
 * ----------------------------------------------------------------------------
 *  Slither.io is an online multiplayer game with a server-authoritative
 *  simulation: your mass, speed and death are decided on the server, and the
 *  page exposes only your own snake object (window.slither) and a handful of
 *  client helpers. This menu is therefore a LOCAL-ONLY helper: it changes your
 *  camera zoom and gives you a boost toggle, and it does not (and cannot)
 *  change your mass, size or stats on the server.
 *
 *  HOW TO USE (console snippet)
 *    1. Open https://slither.io/ (top-level page; a desktop Chrome user agent
 *       may be required to get past the CDN).
 *    2. Press F12 -> Console, paste this whole file, press Enter. (Pasting at
 *       the menu or after entering a match both work.)
 *    3. The panel appears in the top-right corner. F5 reloads = vanilla.
 *
 *  HELPERS
 *    - Local Helper toggle: turns the menu's local helpers on/off. OFF stops
 *      the zoom override (the game returns to its own scale) and releases
 *      boost.
 *    - Camera Zoom: 0.25x - 3x view scale, applied by keeping the game's
 *      render scale (gsc) at your chosen multiple of its natural value. This
 *      only changes how far you see on your screen - the simulation clock is
 *      untouched.
 *    - Boost: toggles the game's own accelerate flag (setAcceleration), the
 *      same thing holding the mouse button / Space does. Normal boost rules
 *      apply: it burns mass and the server decides the result.
 *    - Reload Page: reloads slither.io (the panel must be pasted again).
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: slither.io game build s/game1107249518.js (globals slither,
 *  gsc, sgsc, setAcceleration).
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://slither.io/';
  var CFG = {
    gameName: 'SLITHER.IO',
    pageRe: /^https?:\/\/slither\.io\//i,
    wrongPageMsg: 'Slither.io helper menu:\n\nOpen ' + GAME_URL + ' first, then paste this snippet there.',
    storageKey: '__glc_slither_settings_v1'
  };
  var win = window, doc = document;

  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] Slither.io helper menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!CFG.pageRe.test(location.href) || !('gsc' in win) || !('sgsc' in win)) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] Slither.io: open ' + GAME_URL + ' first.');
    return;
  }

  try { console.log('[GLC] Slither.io runtime active'); } catch (eLog) { }
  var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;

  var state = {
    on: true, zoom: 1, boost: false, installed: true, toast: '', toastType: '', toastUntil: 0
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.on === 'boolean') state.on = saved.on;
    if (typeof saved.zoom === 'number' && saved.zoom >= 0.25 && saved.zoom <= 3) state.zoom = saved.zoom;
  } catch (e1) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ on: state.on, zoom: state.zoom })); } catch (e) { } }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 2400); refreshUI(); }

  function getSnake() { try { return win.slither || null; } catch (e) { return null; } }
  function naturalScale() {
    var sl = getSnake();
    if (sl && typeof sl.sct === 'number') return 0.64285 + 0.514285714 / Math.max(1, (sl.sct + 16) / 36);
    return (typeof win.sgsc === 'number' && win.sgsc > 0) ? win.sgsc : 1.157142857;
  }

  /* ========================================================================
   *  1. LOCAL HELPERS  (camera zoom via gsc, boost via setAcceleration)
   * ====================================================================== */
  var zoomIv = null;
  function applyZoom() {
    var active = state.on && state.zoom !== 1;
    if (active) {
      if (!zoomIv) {
        zoomIv = win.setInterval(function () {
          if (!state.on || state.zoom === 1) return;
          try { win.gsc = state.zoom * naturalScale(); } catch (e) { }
        }, 8);
      }
      try { win.gsc = state.zoom * naturalScale(); } catch (e1) { }
    } else {
      if (zoomIv) { win.clearInterval(zoomIv); zoomIv = null; }
      // Hand the scale straight back to the game's natural value for your
      // current size (the game drifts gsc back only 0.0002 per frame).
      try { win.gsc = naturalScale(); } catch (e2) { }
    }
  }

  function syncBoost() {
    var sl = getSnake();
    var want = !!(state.on && state.boost && sl);
    try {
      if (typeof win.setAcceleration === 'function') win.setAcceleration(want ? 1 : 0);
    } catch (e) { }
    if (!sl && state.boost) { state.boost = false; }
  }

  function toggleBoost() {
    if (!state.on) { toast('Turn the Local Helper on first.', 'warn', 2200); return; }
    if (!getSnake()) { toast('Enter a match first (Play -> your snake is on screen).', 'warn', 2400); return; }
    state.boost = !state.boost;
    syncBoost();
    var sl = getSnake();
    toast(state.boost ? 'Boost held on - it burns mass like normal boost.' : 'Boost released.', state.boost ? 'ok' : 'warn', 2200);
    if (!sl && state.boost) state.boost = false;
  }

  function reloadPage() {
    toast('Reloading slither.io...', 'ok', 1500);
    win.setTimeout(function () { try { location.reload(); } catch (e) { } }, 400);
  }

  function applyAll() {
    applyZoom();
    syncBoost();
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
    '    <div class="glc-title"><span class="glc-dot"></span>' + CFG.gameName + ' <span class="glc-sub">local helper</span></div>',
    '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
    '  </div>',
    '  <div class="glc-body">',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Local Helper</div>',
    '      <div class="glc-row"><span class="glc-row-label">Helper Mode<small>local camera zoom &amp; boost macro (server decides mass/death)</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Camera Zoom <span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.8">local view only</span></div>',
    '      <div class="glc-row"><span class="glc-row-label">View zoom</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Extras</div>',
    '      <button type="button" class="glc-btn glc-primary" id="glc-boost">Boost: OFF (toggle)</button>',
    '      <button type="button" class="glc-btn" id="glc-reload">Reload Page (re-paste menu)</button>',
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
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn'); ui.boost = q('glc-boost');
    ui.god.checked = !!state.on; ui.speed.value = String(state.zoom);
    ui.god.addEventListener('change', function () {
      state.on = !!ui.god.checked; saveSettings(); applyAll(); ui.god.blur();
      if (state.on) toast('Local Helper ON.', 'ok', 2000);
      else { state.boost = false; syncBoost(); toast('Local Helper OFF - local helpers released.', 'warn', 2200); }
    });
    ui.speed.addEventListener('input', function () { setZoom(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setZoom(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    ui.boost.addEventListener('click', function (e) { toggleBoost(); e.currentTarget.blur(); });
    q('glc-reload').addEventListener('click', function (e) { reloadPage(); e.currentTarget.blur(); });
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

  function setZoom(v) {
    if (!(v >= 0.25 && v <= 3)) return;
    state.zoom = Math.round(v * 100) / 100; saveSettings(); applyAll();
  }

  function gameStatus() {
    if (!state.on) return { text: 'Off - local helpers released (vanilla view & boost).', cls: '' };
    var sl = getSnake();
    if (!sl) return { text: 'Armed - open the page menu and press Play to enter a match.', cls: 'glc-ok' };
    return { text: 'ACTIVE - local camera zoom & boost macro only (server decides mass and death).', cls: 'glc-ok' };
  }

  function refreshUI() {
    if (!ui.root) return;
    var st = { text: '', cls: '' };
    try { st = gameStatus(); } catch (e) { st = { text: 'status error: ' + ((e && e.message) || e), cls: 'glc-bad' }; }
    var sv = state.zoom.toFixed(2) + '\u00d7';
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (doc.activeElement !== ui.god) ui.god.checked = !!state.on;
    if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
    if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.zoom) ui.speed.value = String(state.zoom);
    var sl = getSnake();
    var boostOn = !!(sl && sl.md);
    var bt = 'Boost: ' + (boostOn ? 'ON' : 'OFF') + ' (toggle)';
    if (ui.boost.textContent !== bt) ui.boost.textContent = bt;
    var extra = 'local only \u00b7 boost ' + (boostOn ? 'on' : 'off') + (sl ? ' \u00b7 in match' : ' \u00b7 menu');
    var foot = 'zoom ' + sv + ' \u00b7 ' + extra + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }

  function tick() {
    try { if (!state.on) state.boost = false; syncBoost(); if (state.on && state.zoom !== 1 && !zoomIv) applyZoom(); } catch (e) { }
    refreshUI();
  }

  win.__GLC = state;
  state._diag = {
    applyAll: applyAll, tick: tick, toast: toast, getSnake: getSnake, naturalScale: naturalScale,
    toggleBoost: toggleBoost, setZoom: setZoom, reloadPage: reloadPage, realNow: nowReal
  };

  try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
  applyAll();
  win.setInterval(tick, 100);
  refreshUI();
})();
