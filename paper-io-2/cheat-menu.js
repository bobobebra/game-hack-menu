/*
 * ============================================================================
 *  PAPER.IO 2 — LOCAL HELPER MENU
 *  Single-file paste-in console snippet for the CrazyGames browser build.
 *
 *  Host: https://www.crazygames.com/game/paper-io-2
 *  The game itself runs in a CROSS-ORIGIN frame:
 *    https://games.crazygames.com/en_US/paper-io-2/index.html   (game frame wrapper)
 *      -> https://paper-io-2.game-files.crazygames.com/paper-io-2/10/index.html
 *
 *  HOW TO USE:
 *    1. Open https://www.crazygames.com/game/paper-io-2 and start the game once.
 *    2. DevTools -> Console -> context dropdown -> choose the frame on
 *       paper-io-2.game-files.crazygames.com (index.html).
 *    3. Paste this whole file there and press Enter.
 *    4. The loader fetches this frame's HTML + ./index.js, exposes the game
 *       app/camera through the patched module, rewrites this frame in place,
 *       and puts the panel in its top-right corner. Reload the page/frame (F5)
 *       for vanilla; paste again after reloading.
 *
 *  LOCAL-ONLY HELPER (online .io game):
 *    Paper.io 2 is an online .io game; this menu changes only your local view
 *    in this tab/frame. It does NOT edit territory, bots, scores, progression or
 *    anything sent to a server, and it does not claim gameplay/god-mode cheats.
 *
 *    - Local Helper Mode: main ON/OFF switch. OFF restores the game's natural
 *      camera FOV and removes the menu's HUD-hiding CSS.
 *    - Camera Zoom (local FOV): 0.5x - 3x view zoom mapped onto the game's own
 *      camera.initFov (native FOV is captured when first overridden and restored
 *      at 1x/OFF). This is a view change only; the simulation is untouched.
 *    - Hide HUD: locally hides ranking, progress/kill stats, coins, bonus timer
 *      and banners via visibility:hidden CSS; the game still runs normally.
 *    - Reset View / Reload Game (vanilla; re-paste menu).
 *
 *  STATUS: live-verified in Playwright against the CrazyGames build 10 on
 *  2026-12-28 (panel, camera FOV zoom/restore, Hide HUD, helper OFF/ON,
 *  Reload Game, F5, wrong-page alert, clean console). Evidence and caveats:
 *  see BUILD.md / evidence/report.json next to this file.
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://www.crazygames.com/game/paper-io-2';
  var WRAPPER_URL = 'https://games.crazygames.com/en_US/paper-io-2/index.html';
  var GAME_FRAME_RE = /^https:\/\/paper-io-2\.game-files\.crazygames\.com\/paper-io-2\/[^/]+\/(?:index\.html)?(?:[?#]|$)/i;
  var WRONG_MSG = 'Paper.io 2 local helper:\n\n' +
    'The game runs in a CROSS-ORIGIN frame from this page.\n\n' +
    '1. Open ' + GAME_URL + ' and click Play / start the game.\n' +
    '2. Open DevTools -> Console, click the context dropdown (top-left, usually "top") and pick the frame on ' +
    'paper-io-2.game-files.crazygames.com (it runs index.html).\n' +
    '3. Paste this snippet again INSIDE that game frame.\n\n' +
    'The wrapper is ' + WRAPPER_URL + ' (also cross-origin). Nothing was changed on this page. F5 loads vanilla.';

  var win = window, doc = document;

  // Wrong-page guard: only operate inside the game file frame (or the same game
  // file opened directly as a top-level page); never try to cross the frame boundary.
  if (!GAME_FRAME_RE.test(win.location.href)) {
    try { alert(WRONG_MSG); } catch (eA) { }
    try { console.warn('[GLC] Paper.io 2: paste inside the game file frame (paper-io-2.game-files.crazygames.com/.../index.html).'); } catch (eW) { }
    return;
  }

  // Already installed? Just bring the panel back.
  try {
    if (win.__GLC && win.__GLC._diag) {
      var p0 = doc.getElementById('glc-panel');
      if (p0) p0.classList.remove('glc-min');
      if (typeof win.__GLC._diag.toast === 'function') win.__GLC._diag.toast('Local helper already installed.', 'ok', 2000);
      console.log('[GLC] Paper.io 2 local helper already installed.');
      return;
    }
  } catch (e0) { }

  if (win.__GLC_P2_BOOTING__) {
    try { console.log('[GLC] Paper.io 2 helper loader is already running...'); } catch (eL0) { }
    return;
  }
  win.__GLC_P2_BOOTING__ = true;
  function setLoading(v) { try { win.__GLC_P2_BOOTING__ = v; } catch (e) { } }

  /* ========================================================================
   *  RUNTIME  (stringified and re-installed inside the rewritten game frame)
   * ====================================================================== */
  function glcRuntime() {
    'use strict';
    var win = window, doc = document;

    if (win.__GLC && win.__GLC._diag) return;
    win.__GLC_P2_BOOTING__ = false;
    try { console.log('[GLC] Paper.io 2 local helper runtime active'); } catch (eLog) { }

    var CFG = {
      gameName: 'PAPER.IO 2',
      storageKey: '__glc_paper2_settings_v1'
    };
    var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;

    var state = {
      on: true, zoom: 1, hideHud: false,
      installed: false, toast: '', toastType: '', toastUntil: 0
    };
    try {
      var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
      if (typeof saved.on === 'boolean') state.on = saved.on;
      if (typeof saved.zoom === 'number' && saved.zoom >= 0.5 && saved.zoom <= 3) state.zoom = Math.round(saved.zoom * 100) / 100;
      if (typeof saved.hideHud === 'boolean') state.hideHud = saved.hideHud;
    } catch (e1) { }
    function saveSettings() {
      try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ on: state.on, zoom: state.zoom, hideHud: state.hideHud })); } catch (e) { }
    }
    function toast(msg, type, ms) {
      state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3000);
      refreshUI();
    }

    /* ----------------------------------------------------------------------
     *  1. GAME ACCESSORS (the loader patched index.js to expose this hook)
     * -------------------------------------------------------------------- */
    function getHook() {
      try {
        var h = win.__GLC_PAPER2;
        return (h && h.app && h.engine) ? h : null;
      } catch (e0) { return null; }
    }
    function getApp() {
      var h = getHook();
      try { return h ? h.app : null; } catch (e1) { return null; }
    }
    function getCamera() {
      var h = getHook();
      try {
        var c = h && h.engine ? h.engine.camera : null;
        return (c && typeof c.initFov === 'number' && isFinite(c.initFov) && c.initFov >= 10 && c.initFov <= 120) ? c : null;
      } catch (e2) { return null; }
    }
    function inGame() {
      var app = getApp();
      try { return !!(app && (app.inGame === true || app.currentViewID === 'Game')); } catch (e3) { return false; }
    }

    /* ----------------------------------------------------------------------
     *  2. LOCAL-ONLY HELPERS: camera FOV zoom + HUD visibility
     * -------------------------------------------------------------------- */
    var fovCam = null, fovBase = null, fovActive = false;
    function applyCamera() {
      var cam = getCamera();
      if (!cam) return;
      if (cam !== fovCam) { fovCam = cam; fovBase = null; fovActive = false; }

      var wantZoom = (state.on && state.zoom !== 1) ? state.zoom : 1;
      if (wantZoom !== 1) {
        if (!fovActive) {
          fovBase = cam.initFov;
          fovActive = true;
        }
        if (fovBase == null || !isFinite(fovBase) || fovBase < 10 || fovBase > 120) return;
        var target = Math.max(10, Math.min(120, fovBase / wantZoom));
        try {
          cam.initFov = target;
          if (cam.fov !== target) cam.fov = target;
        } catch (eC) { }
      } else if (fovActive) {
        try {
          if (fovBase != null) { cam.initFov = fovBase; cam.fov = fovBase; }
        } catch (eR) { }
        fovActive = false;
        fovBase = null;
      }
    }

    // Whole HUD wrappers from the build 10 DOM, plus the individual
    // data-element nodes so partial/renamed wrappers still lose their values.
    // .header = coin icon/count, .user-stats = progress + best + kill count,
    // .ranking = leaderboard rows, .bonus-timer = timer, .banners = popups.
    var HUD_SELECTORS = [
      '.header',
      '.header__coins',
      '[data-element="HeaderCoins"]',
      '[data-element="Spritesheets"]',
      '.user-stats',
      '[data-element="Progress"]',
      '[data-element="PercentCovered"]',
      '[data-element="KillCount"]',
      '[data-element="BestStatsPercentCovered"]',
      '[data-element="BestStatsProgress"]',
      '.ranking',
      '[data-element="RankingRanks"]',
      '[data-element="RankingPlaces"]',
      '[data-element="RankingPercents"]',
      '[data-element="RankingNames"]',
      '[data-element="RankingPic"]',
      '.bonus-timer',
      '[data-element="BonusTimer"]',
      '[data-element="BonusTimerCircle"]',
      '.banners',
      '[data-element="Banners"]',
      '[data-element="BannerTemplate"]'
    ];
    var HUD_CSS = HUD_SELECTORS.join(',') + '{visibility:hidden!important;opacity:0!important}';

    function applyHud() {
      var want = !!(state.on && state.hideHud);
      var el = doc.getElementById('glc-paper2-hud');
      if (want) {
        if (!el) {
          el = doc.createElement('style');
          el.id = 'glc-paper2-hud';
          el.textContent = HUD_CSS;
          (doc.head || doc.documentElement).appendChild(el);
        }
      } else if (el && el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }

    function applyAll() {
      try { applyCamera(); } catch (e0) { }
      try { applyHud(); } catch (e1) { }
    }

    function setZoom(v) {
      if (!(v >= 0.5 && v <= 3)) return;
      state.zoom = Math.round(v * 100) / 100;
      saveSettings();
      applyAll();
      refreshUI();
    }
    function setHud(v) {
      state.hideHud = !!v;
      saveSettings();
      applyAll();
      refreshUI();
    }
    function reloadPage() {
      toast('Reloading the vanilla game frame/page...', 'ok', 1400);
      win.setTimeout(function () { try { win.location.reload(); } catch (e) { } }, 280);
    }

    /* ----------------------------------------------------------------------
     *  3. UI (same panel IDs/UX as the other Game Hack Menu panels)
     * -------------------------------------------------------------------- */
    var ui = {};
    function q(id) { return doc.getElementById(id); }

    var CSS = [
      '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:12.5px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
      '#glc-root *{box-sizing:border-box}',
      '#glc-panel{position:absolute;pointer-events:auto;top:10px;right:10px;width:300px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
      '#glc-panel.glc-min{width:auto;min-width:236px}',
      '#glc-panel.glc-min .glc-body{display:none}',
      '#glc-panel.glc-min .glc-head{border-bottom:0}',
      '.glc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 9px 7px 11px;cursor:grab;background:linear-gradient(90deg,rgba(140,255,58,.24),rgba(127,231,255,.10) 60%,rgba(255,255,255,0) 100%);border-bottom:1px solid rgba(255,255,255,.08)}',
      '.glc-head:active{cursor:grabbing}',
      '.glc-title{display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.7px;font-size:12px;text-transform:uppercase;white-space:nowrap}',
      '.glc-dot{width:9px;height:9px;border-radius:50%;background:#8cff3a;box-shadow:0 0 10px #8cff3a;flex:none}',
      '.glc-sub{font-weight:600;color:#9dbfa4;font-size:10px;letter-spacing:.5px}',
      '.glc-minbtn{border:0;background:rgba(255,255,255,.09);color:#dfeefc;width:23px;height:23px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex:none}',
      '.glc-minbtn:hover{background:rgba(255,255,255,.18)}',
      // The CrazyGames game frame is often only ~420px tall in the portal, so
      // the panel is compact: all controls fit without scrolling at 420px and
      // the body becomes scrollable on even shorter frames.
      '.glc-body{padding:7px 8px 8px;display:flex;flex-direction:column;gap:6px;max-height:calc(100vh - 52px);overflow-y:auto}',
      '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(140,255,58,.12);border-radius:9px;padding:6px 8px 7px;display:flex;flex-direction:column;gap:5px}',
      '.glc-sec-title{font-size:9.5px;font-weight:800;letter-spacing:1.1px;text-transform:uppercase;color:#96b89c;display:flex;justify-content:space-between;align-items:center;gap:8px}',
      '.glc-hint{font-weight:600;letter-spacing:0;text-transform:none;opacity:.8;white-space:nowrap}',
      '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.glc-row-label{font-weight:600;font-size:12px;color:#eef6ff;line-height:1.3}',
      '.glc-row-label small{display:block;font-weight:500;font-size:9.5px;line-height:1.25;color:#93af98;margin-top:0}',
      '.glc-switch{appearance:none;-webkit-appearance:none;width:42px;height:24px;border-radius:999px;background:#26364d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
      '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#cfdcec;transition:left .15s,background .15s}',
      '.glc-switch:checked{background:#259c5a;border-color:rgba(140,255,58,.65)}',
      '.glc-switch:checked::after{left:20px;background:#b6ff5c}',
      '.glc-switch:disabled{opacity:.45;cursor:default}',
      '.glc-status{font-size:10.5px;line-height:1.3;color:#9fb6d1;min-height:14px;overflow-wrap:anywhere}',
      '.glc-status.glc-ok{color:#8cff3a}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
      '.glc-val{font-weight:800;font-size:12.5px;color:#7fe7ff;font-variant-numeric:tabular-nums}',
      '.glc-range{width:100%;height:16px;margin:0;accent-color:#8cff3a;cursor:pointer}',
      '.glc-range:disabled{opacity:.45;cursor:default}',
      '.glc-chips{display:flex;gap:5px}',
      '.glc-chips button{flex:1;border:1px solid rgba(127,231,255,.16);background:rgba(127,231,255,.07);color:#dff4ff;border-radius:7px;padding:4px 0;font-size:10.5px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.glc-chips button:hover{background:rgba(127,231,255,.2);border-color:rgba(127,231,255,.5)}',
      '.glc-chips button:disabled{opacity:.45;cursor:default}',
      '.glc-actions{display:flex;gap:5px}',
      '.glc-btn{width:100%;min-width:0;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
      '.glc-btn:hover{background:rgba(255,255,255,.12)}',
      '.glc-btn:disabled{opacity:.5;cursor:default}',
      '.glc-actions .glc-btn{flex:1}',
      '.glc-actions .glc-btn:first-child{flex:1.2}',
      '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(140,255,58,.26),rgba(127,231,255,.20));border-color:rgba(140,255,58,.5)}',
      '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(140,255,58,.38),rgba(127,231,255,.3))}',
      '.glc-foot{font-size:10px;line-height:1.3;color:#86a38c;text-align:center;min-height:13px}',
      '.glc-toast{font-size:10.5px;line-height:1.3;font-weight:600;text-align:center;min-height:0;color:#7fe7ff}',
      '.glc-toast:empty{display:none}',
      '.glc-toast.glc-ok{color:#8cff3a}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}'
    ].join('\n');

    var PANEL_HTML = [
      '<div id="glc-panel">',
      '  <div class="glc-head" id="glc-drag">',
      '    <div class="glc-title"><span class="glc-dot"></span>PAPER.IO 2 <span class="glc-sub">local helper</span></div>',
      '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
      '  </div>',
      '  <div class="glc-body">',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Local Helper <span class="glc-hint">view only</span></div>',
      '      <div class="glc-row"><span class="glc-row-label">Helper Mode<small>camera &amp; HUD only; no gameplay/server edits</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
      '      <div class="glc-status" id="glc-god-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Camera Zoom <span class="glc-hint">local FOV view; 1&times; = natural</span></div>',
      '      <div class="glc-row"><span class="glc-row-label">View zoom</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
      '      <input type="range" class="glc-range" id="glc-speed" min="0.5" max="3" step="0.05" value="1">',
      '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Visuals <span class="glc-hint">local CSS hide</span></div>',
      '      <div class="glc-row"><span class="glc-row-label">Hide HUD<small>coins, stats, ranking, timer, banners</small></span><input type="checkbox" class="glc-switch" id="glc-hud"></div>',
      '      <div class="glc-actions">',
      '        <button type="button" class="glc-btn" id="glc-reset-view">Reset View (1&times;)</button>',
      '        <button type="button" class="glc-btn" id="glc-reload" title="Reloads the vanilla game frame; re-paste the menu afterwards">Reload Game</button>',
      '      </div>',
      '    </div>',
      '    <div class="glc-toast" id="glc-toast"></div>',
      '    <div class="glc-foot" id="glc-foot">initialising...</div>',
      '  </div>',
      '</div>'
    ].join('\n');

    function syncDisabled() {
      if (!ui.root) return;
      var off = !state.on;
      ui.speed.disabled = off;
      ui.hud.disabled = off;
      ui.resetView.disabled = off;
      Array.prototype.forEach.call(ui.root.querySelectorAll('.glc-chips button'), function (b) { b.disabled = off; });
    }

    function buildUI() {
      if (q('glc-root')) return;
      var style = doc.createElement('style'); style.id = 'glc-style'; style.textContent = CSS;
      (doc.head || doc.documentElement).appendChild(style);
      var root = doc.createElement('div'); root.id = 'glc-root'; root.innerHTML = PANEL_HTML;
      (doc.body || doc.documentElement).appendChild(root);
      ui.root = root; ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
      ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.hud = q('glc-hud'); ui.resetView = q('glc-reset-view');
      ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn'); ui.reload = q('glc-reload');

      ui.god.checked = !!state.on;
      ui.hud.checked = !!state.hideHud;
      ui.speed.value = String(state.zoom);

      ui.god.addEventListener('change', function () {
        state.on = !!ui.god.checked;
        saveSettings(); applyAll(); syncDisabled(); refreshUI(); ui.god.blur();
        if (state.on) toast('Local Helper ON - view/HUD helpers enabled.', 'ok', 2200);
        else toast('Local Helper OFF - natural camera FOV and HUD restored.', 'warn', 2400);
      });
      ui.speed.addEventListener('input', function () { setZoom(parseFloat(ui.speed.value)); });
      ui.speed.addEventListener('change', function () { ui.speed.blur(); });
      Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
        b.addEventListener('click', function () { if (!state.on) return; setZoom(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
      });
      ui.hud.addEventListener('change', function () {
        setHud(!!ui.hud.checked);
        ui.hud.blur();
        toast(state.hideHud ? 'HUD hidden locally (gameplay unchanged).' : 'HUD visible again.', state.hideHud ? 'ok' : 'warn', 2200);
      });
      ui.resetView.addEventListener('click', function () {
        setZoom(1);
        ui.resetView.blur();
        toast('Camera view reset to 1.00x (restores natural FOV).', 'ok', 2200);
      });
      ui.reload.addEventListener('click', function () { reloadPage(); ui.reload.blur(); });
      ui.minbtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var m = ui.panel.classList.toggle('glc-min');
        ui.minbtn.innerHTML = m ? '+' : '&#8211;';
        ui.minbtn.blur();
      });

      // Stop key events after the panel target has handled them, before they
      // bubble to the game's window-level keyboard handlers.
      ['keydown', 'keyup', 'keypress'].forEach(function (t) {
        root.addEventListener(t, function (e) { e.stopPropagation(); }, false);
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
      head.addEventListener('lostpointercapture', endDrag);
    }

    function gameStatus() {
      if (!state.on) return { text: 'Off - natural camera FOV and HUD restored.', cls: '' };
      if (!getHook()) return { text: 'Waiting for the Paper.io 2 engine hook... (if this stays, the build may have changed).', cls: 'glc-warn' };
      if (!getCamera()) return { text: 'Booting Paper.io 2... waiting for the engine camera.', cls: '' };
      if (!inGame()) return { text: 'Armed - start a match (Play) to use the helpers.', cls: 'glc-ok' };
      return { text: 'ACTIVE - local view helper only; no gameplay/server edits.', cls: 'glc-ok' };
    }

    function refreshUI() {
      if (!ui.root) return;
      try {
        var st = { text: '', cls: '' };
        try { st = gameStatus(); } catch (eG) { st = { text: 'status error: ' + ((eG && eG.message) || eG), cls: 'glc-bad' }; }
        if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
        var gcls = 'glc-status ' + (st.cls || '');
        if (ui.godStatus.className !== gcls) ui.godStatus.className = gcls;

        if (doc.activeElement !== ui.god && ui.god.checked !== !!state.on) ui.god.checked = !!state.on;
        if (doc.activeElement !== ui.hud && ui.hud.checked !== !!state.hideHud) ui.hud.checked = !!state.hideHud;

        var sv = state.zoom.toFixed(2) + '\u00d7';
        if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
        if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.zoom) ui.speed.value = String(state.zoom);
        syncDisabled();

        var where = !getHook() ? 'booting' : (inGame() ? 'in game' : 'menus');
        var foot = 'zoom ' + sv + ' \u00b7 local only' + (state.hideHud ? ' \u00b7 HUD hidden' : '') + ' \u00b7 ' + where + ' \u00b7 F5 = vanilla';
        if (ui.foot.textContent !== foot) ui.foot.textContent = foot;

        if (state.toast && nowReal() > state.toastUntil) state.toast = '';
        var tm = state.toast || '';
        if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
        var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
        if (ui.toast.className !== tcls) ui.toast.className = tcls;

        if (getCamera()) state.installed = true;
      } catch (eR) { }
    }

    function tick() {
      try { applyAll(); } catch (e0) { }
      refreshUI();
    }

    win.__GLC = state;
    state._diag = {
      applyAll: applyAll, tick: tick, setZoom: setZoom, setHud: setHud, toast: toast, refreshUI: refreshUI,
      reloadPage: reloadPage, getHook: getHook, getCamera: getCamera, getApp: getApp, inGame: inGame
    };

    function init() {
      try { buildUI(); } catch (eB) { console.error('[GLC] Paper.io 2 panel build failed', eB); }
      applyAll();
      refreshUI();
      win.setInterval(tick, 80);
    }
    if (doc.body) init();
    else if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
  }

  /* ========================================================================
   *  LOADER  (fetch this frame's HTML + index.js, patch the hook, rewrite frame)
   * ====================================================================== */
  (function boot() {
    var realRAF = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : null;
    var rafGen = 0;
    if (realRAF) {
      win.requestAnimationFrame = function (cb) {
        var g = rafGen;
        return realRAF(function (ts) { if (g !== rafGen) return; return cb(ts); });
      };
    }

    var anchor = 'const r2=new d2;var q=r2;';
    var pageUrl = win.location.href;
    var jsUrl;
    try { jsUrl = new URL('./index.js', pageUrl).href; }
    catch (eU) { jsUrl = pageUrl.replace(/[?#].*$/, '').replace(/[^/]*$/, '') + 'index.js'; }

    Promise.all([
      fetch(pageUrl, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('page HTTP ' + r.status);
        return r.text();
      }),
      fetch(jsUrl, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('index.js HTTP ' + r.status);
        return r.text();
      })
    ]).then(function (res) {
      var html = res[0], js = res[1];
      var at = js.indexOf(anchor);
      if (at === -1 || js.indexOf(anchor, at + anchor.length) !== -1) {
        throw new Error('unrecognised Paper.io 2 build (index.js hook point not found exactly once).');
      }
      var patched = js.replace(anchor, function () {
        return anchor + 'window.__GLC_PAPER2={app:q,engine:XV,exposedAt:Date.now()};';
      });
      var blobUrl = URL.createObjectURL(new Blob([patched], { type: 'text/javascript' }));

      var scriptRe = /<script\b[^>]*\bsrc\s*=\s*["'][^"']*index\.js(?:[?#][^"']*)?["'][^>]*>\s*<\/script>/i;
      if (!scriptRe.test(html)) throw new Error('Game page script tag for ./index.js was not found.');
      html = html.replace(scriptRe, function () {
        return '<script type="module" src="' + blobUrl + '"><\/script>';
      });

      // document.open()/write() reuses this window's global lexical environment.
      // fbinstant.7.0.mock.js declares a top-level `const MockConfig`, so re-running
      // it in the same realm throws "Identifier 'MockConfig' has already been
      // declared". The mock (window.FBInstant + MockConfig) is already loaded in
      // this window before the loader runs; skip re-injecting that script tag.
      var fbRe = /<script\b[^>]*\bsrc\s*=\s*["'][^"']*fbinstant[^"']*\.js(?:[?#][^"']*)?["'][^>]*>\s*<\/script>/i;
      if (win.FBInstant && fbRe.test(html)) {
        html = html.replace(fbRe, function () {
          return '<!-- fbInstant mock already loaded in this window realm; script tag skipped on rewrite to avoid const MockConfig re-declaration -->';
        });
      }

      var runtimeSrc = '(' + glcRuntime.toString() + ')();';
      runtimeSrc = runtimeSrc.replace(/<\/script/gi, '<\\/script');
      if (!/<\/body>/i.test(html)) throw new Error('Game page </body> was not found.');
      html = html.replace(/<\/body>/i, function () {
        return '<script>' + runtimeSrc + '</script>\n</body>';
      });

      // Stop the old copy in this frame before replacing its document. The page
      // is rewritten in place so location.href/origin stay unchanged for the
      // game's router and the H5SDK / CrazyGames SDK.
      try { if (win.Howler && typeof win.Howler.stop === 'function') win.Howler.stop(); } catch (eH1) { }
      try { if (win.Howler && typeof win.Howler.unload === 'function') win.Howler.unload(); } catch (eH2) { }
      try {
        if (win.Howler && win.Howler.ctx && win.Howler.ctx.state !== 'closed' && typeof win.Howler.ctx.close === 'function') win.Howler.ctx.close();
      } catch (eH3) { }
      try {
        var media = doc.querySelectorAll('audio,video');
        for (var i = 0; i < media.length; i++) { try { media[i].pause(); } catch (eM) { } }
      } catch (eQ) { }
      rafGen++;
      try { delete win.__GLC_PAPER2; } catch (eDel) { win.__GLC_PAPER2 = null; }

      // Let the console paste call return before the document is replaced.
      win.setTimeout(function () {
        try {
          doc.open();
          doc.write(html);
          doc.close();
        } catch (eW) {
          setLoading(false);
          try { alert('Paper.io 2 helper loader could not rewrite the game frame: ' + ((eW && eW.message) || eW) + '\nF5 reloads vanilla.'); } catch (eA) { }
        }
      }, 40);
    }).catch(function (err) {
      setLoading(false);
      var msg = 'Paper.io 2 helper loader failed: ' + ((err && err.message) || err) +
        '\n\nNothing was changed. Reload the game frame (F5) and try again.';
      try { console.warn('[GLC] ' + msg, err); } catch (eC) { }
      try { alert(msg); } catch (eA2) { }
    });
  })();
})();
