/*
 * ============================================================================
 *  STICKMAN HOOK — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://poki.com/en/g/stickman-hook  (Poki build, bundle.js 1.81 MB)
 * ----------------------------------------------------------------------------
 *  Single-player browser game (Poki HTML5 build, pixi.js 5.3 + React UI).
 *  Everything here runs locally in your browser tab and changes only local
 *  client-side game state/save data.
 *
 *  HOW TO USE (console snippet)
 *    1. Open https://poki.com/en/g/stickman-hook and let the game load.
 *    2. Press F12 -> Console. In the Console context dropdown pick the game
 *       frame ending in gdn.poki.com (the game is embedded in a Poki page).
 *    3. Paste this whole file (or the one-line loader command) and press Enter.
 *    4. The loader rebuilds the game frame as a self-contained copy of the
 *       same game with two tiny hooks in bundle.js and the panel attached.
 *       The panel appears top-right. "Reload Page" or F5 on the Poki page
 *       returns to vanilla.
 *
 *  CHEATS
 *    - God Mode (main switch): auto-rescue. When you would fall out of the
 *      level, the nearest hook catches you instead of a respawn/levelFailed.
 *    - Time Warp 0.5x - 3x: scales the game's simulation step (physics/time).
 *    - Level Select: jump to any Classic level number (1 = first level).
 *    - Complete Level: runs the game's own level-complete routine (victory,
 *      progress saved).
 *    - Unlock All Skins: unlocks every skin in the shop (saved to the game's
 *      own STICKMANHOOK_unlockedSkins save key).
 *    - Reload Page: returns to the original vanilla game page.
 *
 *  Build-specific: the loader looks for two anchors in bundle.js
 *  ("Pw=Dw;function Iw(t)" and "return i}var sB=0,hB=0;"). If the build does
 *  not match, it alerts and leaves the page untouched.
 * ============================================================================
 */
(function () {
  'use strict';

  var CFG = {
    gameName: 'STICKMAN HOOK',
    pageRe: /^https?:\/\/[a-z0-9-]+\.gdn\.poki\.com\//i,
    gameUrl: 'https://poki.com/en/g/stickman-hook',
    wrongPageMsg: 'Stickman Hook cheat menu:\n\nOpen ' + 'https://poki.com/en/g/stickman-hook' + ' and paste this in the game frame.\n\nIn the DevTools Console context dropdown pick the frame ending in gdn.poki.com (or open that game frame URL directly), then paste again.',
    storageKey: '__glc_stickmanhook_settings_v1',
    originKey: '__glc_stickmanhook_origin_url',
    anchorSkins: 'Pw=Dw;function Iw(t)',
    anchorApp: 'return i}var sB=0,hB=0;'
  };
  var win = window, doc = document;

  /* ==========================================================================
   *  RUNTIME  (stringified and injected into the rewritten game frame)
   * ======================================================================== */
  function glcRuntime() {
    'use strict';
    var win = window, doc = document;
    var realLog = (console && console.log) ? console.log.bind(console) : function () { };
    var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
    var RCFG = {
      gameName: 'STICKMAN HOOK',
      storageKey: '__glc_stickmanhook_settings_v1',
      originKey: '__glc_stickmanhook_origin_url'
    };

    var state = {
      on: true, speed: 1, rescues: 0, installed: false, toast: '', toastType: '', toastUntil: 0
    };
    try {
      var saved = JSON.parse(win.localStorage.getItem(RCFG.storageKey) || '{}');
      if (typeof saved.on === 'boolean') state.on = saved.on;
      if (typeof saved.speed === 'number' && saved.speed >= 0.5 && saved.speed <= 3) state.speed = saved.speed;
    } catch (e1) { }
    function saveSettings() {
      try { win.localStorage.setItem(RCFG.storageKey, JSON.stringify({ on: state.on, speed: state.speed })); } catch (e) { }
    }
    function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 2400); refreshUI(); }

    var app = null;
    var origStep = null;
    var lastStepT = 0;

    function getApp() { try { return app || win.__GLC_SH || null; } catch (e) { return app; } }
    function getScene() { var a = getApp(); return a && a.scene ? a.scene : null; }
    function getSkins() { try { return Array.isArray(win.__GLC_SH_SKINS) ? win.__GLC_SH_SKINS : []; } catch (e) { return []; } }
    function isLevelScene(sc) { return !!(sc && sc.sceneName === 'level' && sc.stickman); }
    function levelIndex() { var a = getApp(); return (a && typeof a.level === 'number' && isFinite(a.level)) ? a.level : null; }
    function unlockedCount() {
      var a = getApp();
      var list = (a && a.playerInfos && Array.isArray(a.playerInfos.unlockedSkins)) ? a.playerInfos.unlockedSkins : [];
      var skins = getSkins();
      var have = {};
      for (var i = 0; i < list.length; i++) have[list[i]] = true;
      var n = 0;
      for (var j = 0; j < skins.length; j++) { if (skins[j] && have[skins[j].id]) n++; }
      return { unlocked: n, total: skins.length };
    }

    /* ----------------------------------------------------------------------
     *  God Mode: auto-rescue hook
     *  The game's own level.step() calls onDead() when the stickman falls
     *  below the screen (y > 1.15) with no hook attached and is falling.
     *  Before each simulation step, if that is about to happen, attach the
     *  stickman to the nearest hook with the game's own hookTo().
     * -------------------------------------------------------------------- */
    function tryRescue(dt) {
      if (!state.on) return false;
      var sc = getScene();
      if (!isLevelScene(sc) || sc.completed || sc.dead || sc.isloading) return false;
      if (!sc.hooks || !sc.hooks.length) return false;
      var s = sc.stickman;
      if (!s || s.hook || !s.position || !s.speed) return false;
      var v = s.speed;
      if (!(v.y > 0)) return false;
      var d = (typeof dt === 'number' && dt > 0) ? dt : 0.025;
      var nextY = s.position.y + v.y * d;
      if (!(nextY > 1.1 || s.position.x < -0.001)) return false;
      var h = null;
      try { h = (typeof sc.findClosestHook === 'function') ? sc.findClosestHook() : null; } catch (e) { h = null; }
      if (!h || typeof s.hookTo !== 'function') return false;
      try {
        s.hookTo(h);
        if (typeof h.isActive === 'function') h.isActive(true);
        sc.closestHook = h;
        state.rescues++;
        return true;
      } catch (e2) { return false; }
    }

    function doStep(dt) {
      var sc = getScene();
      if (!sc || typeof sc.step !== 'function') return;
      if (state.on) { try { tryRescue(dt); } catch (e) { } }
      if (getScene() === sc) sc.step(dt);
    }

    // Replaces the game's own per-frame step, called by the pixi ticker.
    function patchedStep() {
      var t = Date.now();
      var dt = Math.min((t - lastStepT) / 1000, 0.025);
      lastStepT = t;
      if (app) app.lastFrame = t;
      var sc = getScene();
      if (!sc || typeof sc.step !== 'function') return;
      var sp = Math.round(state.speed * 100) / 100;
      if (sp === 1) {
        doStep(dt);
      } else if (sp < 1) {
        doStep(dt * sp);
      } else {
        var whole = Math.floor(sp);
        var frac = sp - whole;
        for (var i = 0; i < whole; i++) {
          doStep(dt);
          if (getScene() !== sc) return;
        }
        if (frac > 0.0001) doStep(dt * frac);
      }
    }

    function attach(a) {
      if (!a) return;
      if (a.__glcMenuHooked) { app = a; return; }
      app = a;
      a.__glcMenuHooked = true;
      origStep = a.step;
      lastStepT = (typeof a.lastFrame === 'number' && a.lastFrame > 0 && a.lastFrame <= Date.now() + 1000) ? a.lastFrame : Date.now();
      var hookedTicker = false;
      try {
        if (a.ticker && typeof a.ticker.remove === 'function' && typeof a.ticker.add === 'function' && typeof origStep === 'function') {
          a.ticker.remove(origStep);
          a.ticker.add(patchedStep);
          hookedTicker = true;
        }
      } catch (eT) { hookedTicker = false; }
      if (!hookedTicker) {
        // Fallback: replace the property (works if the ticker reads it per frame).
        try { a.step = patchedStep; } catch (eS) { }
      }
      state.installed = true;
      realLog('[GLC] Stickman Hook runtime attached (ticker hooked: ' + hookedTicker + ')');
      refreshUI();
    }

    /* ----------------------------------------------------------------------
     *  Actions
     * -------------------------------------------------------------------- */
    function setSpeed(v) {
      if (!(typeof v === 'number' && isFinite(v))) return;
      if (v < 0.5) v = 0.5;
      if (v > 3) v = 3;
      state.speed = Math.round(v * 100) / 100;
      saveSettings();
      refreshUI();
    }

    function goLevel(value) {
      var a = getApp();
      if (!a || typeof a.gotoLevel !== 'function') { toast('Game is not ready yet.', 'warn', 2200); return false; }
      var n = parseInt(value, 10);
      if (!isFinite(n) || n < 1) { toast('Enter a whole level number (1 or higher).', 'warn', 2600); return false; }
      if (n > 100000) n = 100000;
      var idx = n - 1;
      a.level = idx;
      try { if (a.playerInfos) a.playerInfos.level = idx; } catch (e) { }
      try { win.localStorage.setItem('STICKMANHOOK_currentLevel', JSON.stringify(idx)); } catch (e2) { }
      try {
        var pr = a.gotoLevel(idx);
        if (pr && typeof pr.then === 'function') {
          pr.then(function () { refreshUI(); }, function (err) { toast('Level load failed: ' + ((err && err.message) || err), 'bad', 3200); });
        }
      } catch (err2) {
        toast('Level load failed: ' + ((err2 && err2.message) || err2), 'bad', 3200);
        return false;
      }
      toast('Loading level ' + n + '...', 'ok', 2200);
      refreshUI();
      return true;
    }

    function completeLevel() {
      var a = getApp();
      var sc = getScene();
      if (!a || !isLevelScene(sc) || sc.isloading) { toast('Start a level first.', 'warn', 2200); return false; }
      if (sc.completed) { toast('This level is already complete.', 'warn', 2200); return false; }
      if (typeof sc.onComplete !== 'function') { toast('Complete is not available in this scene.', 'warn', 2400); return false; }
      try {
        var pr = sc.onComplete();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(function (err) { toast('Complete failed: ' + ((err && err.message) || err), 'bad', 3200); });
        }
      } catch (err2) {
        toast('Complete failed: ' + ((err2 && err2.message) || err2), 'bad', 3200);
        return false;
      }
      toast('Level complete - victory screen incoming...', 'ok', 2600);
      refreshUI();
      return true;
    }

    function unlockAllSkins() {
      var a = getApp();
      var skins = getSkins();
      if (!a || !skins.length) { toast('Skin list is not available yet.', 'warn', 2400); return false; }
      if (!a.playerInfos) a.playerInfos = {};
      if (!Array.isArray(a.playerInfos.unlockedSkins)) a.playerInfos.unlockedSkins = [];
      var list = a.playerInfos.unlockedSkins;
      var added = 0;
      for (var i = 0; i < skins.length; i++) {
        var id = skins[i] && skins[i].id;
        if (id && list.indexOf(id) === -1) { list.push(id); added++; }
      }
      try { win.localStorage.setItem('STICKMANHOOK_unlockedSkins', JSON.stringify(list)); } catch (e) { }
      toast(added > 0
        ? ('Unlocked ' + added + ' skins (' + unlockedCount().unlocked + '/' + skins.length + '). Open the Shop to equip them.')
        : ('All ' + skins.length + ' skins are already unlocked.'), 'ok', 3400);
      refreshUI();
      return true;
    }

    function reloadVanilla() {
      var target = '';
      try { target = win.sessionStorage.getItem(RCFG.originKey) || ''; } catch (e) { }
      toast('Reloading the original game page (vanilla)...', 'ok', 1500);
      win.setTimeout(function () {
        try {
          if (target && !/^blob:/i.test(target)) location.href = target;
          else location.reload();
        } catch (e2) { try { location.reload(); } catch (e3) { } }
      }, 350);
    }

    /* ======================================================================
     *  UI  (same panel ids/UX as the other Game Hack Menu panels)
     * ==================================================================== */
    var ui = {};
    function q(id) { return doc.getElementById(id); }

    var CSS = [
      '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
      '#glc-root *{box-sizing:border-box}',
      '#glc-panel{position:absolute;pointer-events:auto;top:14px;right:14px;width:308px;background:linear-gradient(180deg,rgba(8,22,34,.97),rgba(4,11,18,.98));border:1px solid rgba(127,231,255,.28);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
      '#glc-panel.glc-min{width:auto;min-width:226px}',
      '#glc-panel.glc-min .glc-body{display:none}',
      '#glc-panel.glc-min .glc-head{border-bottom:0}',
      '.glc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 11px 10px 13px;cursor:grab;background:linear-gradient(90deg,rgba(127,231,255,.22),rgba(127,231,255,.06) 60%,rgba(255,255,255,0) 100%);border-bottom:1px solid rgba(255,255,255,.08)}',
      '.glc-head:active{cursor:grabbing}',
      '.glc-title{display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.7px;font-size:12.5px;text-transform:uppercase;white-space:nowrap}',
      '.glc-dot{width:9px;height:9px;border-radius:50%;background:#7fe7ff;box-shadow:0 0 10px #7fe7ff;flex:none}',
      '.glc-sub{font-weight:600;color:#94b6c8;font-size:10px;letter-spacing:.5px}',
      '.glc-minbtn{border:0;background:rgba(255,255,255,.09);color:#dfeefc;width:25px;height:25px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex:none}',
      '.glc-minbtn:hover{background:rgba(255,255,255,.18)}',
      '.glc-body{padding:10px 11px 11px;display:flex;flex-direction:column;gap:9px;max-height:calc(100vh - 92px);overflow-y:auto}',
      '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(127,231,255,.13);border-radius:11px;padding:9px 10px 10px;display:flex;flex-direction:column;gap:8px}',
      '.glc-sec-title{font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#93b8ca;display:flex;justify-content:space-between;align-items:center}',
      '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.glc-row-label{font-weight:600;font-size:13px;color:#eef6ff}',
      '.glc-row-label small{display:block;font-weight:500;font-size:10.5px;color:#90aebd;margin-top:1px}',
      '.glc-switch{appearance:none;-webkit-appearance:none;width:44px;height:25px;border-radius:999px;background:#26364d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
      '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#cfdcec;transition:left .15s,background .15s}',
      '.glc-switch:checked{background:#1b8fb5;border-color:rgba(127,231,255,.65)}',
      '.glc-switch:checked::after{left:21px;background:#b8f3ff}',
      '.glc-status{font-size:11px;color:#9fb6d1;min-height:14px;overflow-wrap:anywhere}',
      '.glc-status.glc-ok{color:#7fe7ff}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
      '.glc-val{font-weight:800;font-size:13px;color:#7fe7ff;font-variant-numeric:tabular-nums}',
      '.glc-range{width:100%;height:20px;margin:0;accent-color:#7fe7ff;cursor:pointer}',
      '.glc-chips{display:flex;gap:5px}',
      '.glc-chips button{flex:1;border:1px solid rgba(127,231,255,.16);background:rgba(127,231,255,.07);color:#dff4ff;border-radius:7px;padding:5px 0;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.glc-chips button:hover{background:rgba(127,231,255,.2);border-color:rgba(127,231,255,.5)}',
      '.glc-btn{width:100%;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:9px;padding:8px 10px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
      '.glc-btn:hover{background:rgba(255,255,255,.12)}',
      '.glc-btn:disabled{opacity:.5;cursor:default}',
      '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(127,231,255,.24),rgba(255,93,93,.16));border-color:rgba(127,231,255,.45)}',
      '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(127,231,255,.36),rgba(255,93,93,.24))}',
      '.glc-levelrow{display:flex;gap:6px;align-items:center}',
      '.glc-input{flex:1;width:100%;min-width:0;border:1px solid rgba(127,231,255,.22);background:rgba(0,0,0,.32);color:#eef6ff;border-radius:8px;padding:7px 8px;font-size:12.5px;font-weight:700;font-family:inherit;outline:none}',
      '.glc-input:focus{border-color:rgba(127,231,255,.65)}',
      '.glc-go{flex:none;width:auto;padding:7px 14px}',
      '.glc-info{font-size:10.5px;color:#8fb0bf}',
      '.glc-foot{font-size:10.5px;color:#84a3b3;text-align:center;min-height:14px}',
      '.glc-toast{font-size:11px;font-weight:600;text-align:center;min-height:0;color:#7fe7ff}',
      '.glc-toast.glc-ok{color:#7fe7ff}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}'
    ].join('\n');

    var PANEL_HTML = [
      '<div id="glc-panel">',
      '  <div class="glc-head" id="glc-drag">',
      '    <div class="glc-title"><span class="glc-dot"></span>' + RCFG.gameName + ' <span class="glc-sub">cheat menu</span></div>',
      '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
      '  </div>',
      '  <div class="glc-body">',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">God Mode</div>',
      '      <div class="glc-row"><span class="glc-row-label">God Mode<small>auto-rescue: nearest hook catches you when you fall</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
      '      <div class="glc-status" id="glc-god-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Time Warp <span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.8">game speed</span></div>',
      '      <div class="glc-row"><span class="glc-row-label">Simulation speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
      '      <input type="range" class="glc-range" id="glc-speed" min="0.5" max="3" step="0.25" value="1">',
      '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Level &amp; Skins</div>',
      '      <div class="glc-levelrow"><input type="number" class="glc-input" id="glc-level-input" min="1" max="100000" step="1" placeholder="Level number" aria-label="Level number"><button type="button" class="glc-btn glc-primary glc-go" id="glc-level-go">Go</button></div>',
      '      <button type="button" class="glc-btn" id="glc-complete">Complete Level</button>',
      '      <button type="button" class="glc-btn" id="glc-unlock-skins">Unlock All Skins</button>',
      '      <div class="glc-info" id="glc-info"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Extras</div>',
      '      <button type="button" class="glc-btn" id="glc-reload">Reload Page (vanilla)</button>',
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
      ui.minbtn = q('glc-minbtn'); ui.level = q('glc-level-input'); ui.levelGo = q('glc-level-go');
      ui.complete = q('glc-complete'); ui.unlock = q('glc-unlock-skins'); ui.info = q('glc-info');
      ui.god.checked = !!state.on; ui.speed.value = String(state.speed);
      ui.god.addEventListener('change', function () {
        state.on = !!ui.god.checked; saveSettings();
        if (state.on) toast('God Mode ON - the nearest hook saves you if you fall.', 'ok', 2600);
        else toast('God Mode OFF - normal falls respawn at the start.', 'warn', 2600);
        refreshUI(); ui.god.blur();
      });
      ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
      ui.speed.addEventListener('change', function () { ui.speed.blur(); });
      Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
        b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
      });
      ui.levelGo.addEventListener('click', function (e) { goLevel(ui.level.value); e.currentTarget.blur(); });
      ui.level.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); goLevel(ui.level.value); ui.level.blur(); }
      });
      ui.complete.addEventListener('click', function (e) { completeLevel(); e.currentTarget.blur(); });
      ui.unlock.addEventListener('click', function (e) { unlockAllSkins(); e.currentTarget.blur(); });
      q('glc-reload').addEventListener('click', function (e) { reloadVanilla(); e.currentTarget.blur(); });
      ui.minbtn.addEventListener('click', function (e) {
        e.stopPropagation(); var m = ui.panel.classList.toggle('glc-min'); ui.minbtn.innerHTML = m ? '+' : '&#8211;'; ui.minbtn.blur();
      });
      // Keep the game's document/window keyboard handlers from firing while
      // typing in the panel (bubble phase lets the input itself receive keys).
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
      var a = getApp();
      var sc = getScene();
      if (!state.on) return { text: 'Off - normal falls respawn at the start of the level.', cls: '' };
      if (!a) return { text: 'Waiting for the game to boot...', cls: '' };
      if (!isLevelScene(sc)) return { text: 'Armed - start a level; the nearest hook will catch you if you fall.', cls: 'glc-ok' };
      if (sc.completed) return { text: 'Level complete - waiting for the victory screen.', cls: 'glc-ok' };
      return { text: 'ACTIVE - nearest hook saves you when you fall (rescues: ' + state.rescues + ').', cls: 'glc-ok' };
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
      var lvl = levelIndex();
      var uc = unlockedCount();
      var info = 'Level ' + (lvl !== null ? (lvl + 1) : '-') + ' \u00b7 Skins unlocked: ' + uc.unlocked + ' / ' + uc.total;
      if (ui.info && ui.info.textContent !== info) ui.info.textContent = info;
      if (ui.level && doc.activeElement !== ui.level) {
        var want = String(lvl !== null ? lvl + 1 : 1);
        if (ui.level.value !== want) ui.level.value = want;
      }
      var foot = 'god ' + (state.on ? 'on' : 'off') + ' \u00b7 speed ' + sv + ' \u00b7 level ' + (lvl !== null ? (lvl + 1) : '-') + ' \u00b7 skins ' + uc.unlocked + '/' + uc.total + ' \u00b7 F5 = vanilla';
      if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
      if (state.toast && nowReal() > state.toastUntil) state.toast = '';
      var tm = state.toast || '';
      if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
      var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
      if (ui.toast.className !== tcls) ui.toast.className = tcls;
    }

    function tick() { try { refreshUI(); } catch (e) { } }

    win.__GLC = state;
    state._diag = {
      getApp: getApp, getScene: getScene, getSkins: getSkins, tryRescue: tryRescue, attach: attach,
      setSpeed: setSpeed, goLevel: goLevel, completeLevel: completeLevel, unlockAllSkins: unlockAllSkins,
      reloadVanilla: reloadVanilla, toast: toast, refreshUI: refreshUI, realNow: nowReal,
      getState: function () { return { on: state.on, speed: state.speed, rescues: state.rescues, installed: state.installed }; }
    };

    try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
    win.setInterval(tick, 100);
    refreshUI();

    // Wait for the patched bundle to finish booting and expose the app instance.
    var tries = 0;
    function waitForApp() {
      tries++;
      var a = null;
      try { a = win.__GLC_SH; } catch (e) { }
      if (a) {
        try { attach(a); } catch (eA) { console.error('[GLC] attach failed', eA); }
        return true;
      }
      if (tries > 400) { console.warn('[GLC] Stickman Hook app instance did not appear.'); return true; }
      return false;
    }
    if (!waitForApp()) {
      var waitTimer = win.setInterval(function () {
        if (waitForApp()) win.clearInterval(waitTimer);
      }, 100);
    }
  }

  /* ==========================================================================
   *  LOADER
   * ======================================================================== */
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.info('[GLC] Stickman Hook cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!CFG.pageRe.test(location.href)) {
    try { alert(CFG.wrongPageMsg); } catch (eW) { }
    console.warn('[GLC] Stickman Hook: open ' + CFG.gameUrl + ' and paste in the gdn.poki.com game frame.');
    return;
  }

  var bundleSrc = null;
  for (var i = 0; i < doc.scripts.length; i++) {
    var sc = doc.scripts[i];
    if (sc.src && /\/bundle\.js(\?|$)/.test(sc.src)) bundleSrc = sc.src;
  }
  if (!bundleSrc) {
    try { alert(CFG.wrongPageMsg); } catch (e2) { }
    console.warn('[GLC] Stickman Hook: bundle.js script not found on this frame.');
    return;
  }
  if (win.__GLCSH_BOOTING) { console.info('[GLC] Stickman Hook loader already running.'); return; }
  win.__GLCSH_BOOTING = true;

  Promise.all([
    fetch(location.href, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('page fetch ' + r.status); return r.text(); }),
    fetch(bundleSrc, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('bundle.js fetch ' + r.status); return r.text(); })
  ]).then(function (res) {
    var html = res[0], bundleTxt = res[1];
    if (bundleTxt.indexOf(CFG.anchorSkins) === -1 || bundleTxt.indexOf(CFG.anchorApp) === -1) {
      throw new Error('unrecognised Stickman Hook build (game hooks not found in bundle.js)');
    }
    if (bundleTxt.indexOf('</scr' + 'ipt') !== -1) throw new Error('unexpected script terminator in bundle.js');
    var patched = bundleTxt
      .replace(CFG.anchorSkins, 'Pw=Dw;window.__GLC_SH_SKINS=Pw;function Iw(t)')
      .replace(CFG.anchorApp, 'window.__GLC_SH=i;return i}var sB=0,hB=0;');

    var base = new URL('.', location.href).href;
    var out = html;
    if (/<head[^>]*>/i.test(out)) out = out.replace(/<head[^>]*>/i, function (m) { return m + '<base href="' + base + '">'; });
    else out = '<head><base href="' + base + '"></head>' + out;

    // Tiny Poki SDK stub (same pattern as the other Poki menus): keeps the
    // game's boot calls and feature flags working without ads/consent flows.
    var stub = '<script>(function(){var noop=function(){};window.PokiSDK={init:function(){return Promise.resolve();},setDebug:noop,gameLoadingStart:noop,gameLoadingProgress:noop,gameLoadingFinished:noop,gameplayStart:noop,gameplayStop:noop,commercialBreak:function(){return Promise.resolve();},rewardedBreak:function(){return Promise.resolve(true);},displayAd:noop,destroyAd:noop,happyTime:noop,measure:noop,getURLParam:function(){return null;}};})();<\/script>';
    out = out.replace(/<script[^>]*src=["'][^"']*poki-sdk[^"']*["'][^>]*>\s*<\/script>/gi, function () { return stub; });

    var runtimeSrc = '(' + glcRuntime.toString() + ')();';
    var inject = '<script>' + runtimeSrc.replace(/<\/script/gi, '<\\/script') + '<\/script><script>' + patched.replace(/<\/script/gi, '<\\/script') + '<\/script>';
    var replaced = false;
    out = out.replace(/<script[^>]*src=["'](?:[^"']*\/)?bundle\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>/i, function () { replaced = true; return inject; });
    if (!replaced) throw new Error('could not find the bundle.js script tag in this build');

    try { sessionStorage.setItem(CFG.originKey, location.href); } catch (eSt) { }
    var blobUrl = URL.createObjectURL(new Blob([out], { type: 'text/html' }));
    location.replace(blobUrl);
  }).catch(function (err) {
    win.__GLCSH_BOOTING = false;
    console.error('[GLC] Stickman Hook loader failed', err);
    try { alert('Stickman Hook cheat menu could not start: ' + ((err && err.message) || err) + '\n\nThe game was left untouched. F5 loads vanilla.'); } catch (e3) { }
  });
})();
