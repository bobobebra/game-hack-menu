/*
 * ============================================================================
 *  LITTLE ALCHEMY 2 — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://littlealchemy2.com/  (official browser game, Vue 2 SPA)
 * ----------------------------------------------------------------------------
 *  Single-player puzzle game. Everything here runs locally in your browser
 *  tab and edits only local client-side game state / save data.
 *
 *  HOW TO USE (console snippet)
 *    1. Open https://littlealchemy2.com/ (top-level page - no game iframe).
 *    2. Press F12 -> Console, paste this whole file (or the one-line loader
 *       command) and press Enter.
 *    3. The panel appears top-right immediately (no page reload needed).
 *       Press F5 or "Reload Page" to return to vanilla.
 *
 *  CHEATS
 *    - Unlock All Elements (main switch): IN THE GAME'S ENCYCLOPEDIA/LIBRARY,
 *      unlocks all 719 discoverable elements by adding one valid recipe for
 *      every element to the game's own combination history. Turning the switch
 *      OFF restores the discovery history you had before unlocking.
 *    - Time Warp 0.5x - 3x: changes the playback rate of the page's CSS
 *      animations / transitions (mix and popup animations).
 *    - Recipe Lookup: type an element name to see how to make it (uses the
 *      game's own recipe data; read-only hint).
 *    - Reload Page: reloads the page (vanilla).
 *
 *  Build-specific: reads the Vuex store from `document.querySelector('#app')
 *  .__vue__.$store` (getters.elements / history / progress and actions
 *  historySet / progressCalculate). If the store or element data is missing,
 *  the status line reports waiting instead of pretending success.
 * ============================================================================
 */
(function () {
  'use strict';

  var CFG = {
    gameName: 'LITTLE ALCHEMY 2',
    pageRe: /^https?:\/\/(?:www\.)?littlealchemy2\.com\/(?!encyclopedia)/i,
    gameUrl: 'https://littlealchemy2.com/',
    wrongPageMsg: 'Little Alchemy 2 cheat menu:\n\nOpen https://littlealchemy2.com/ (the top-level game page, not the encyclopedia frame) and paste this snippet there.',
    storageKey: '__glc_littlealchemy2_settings_v1',
    backupKey: '__glc_la_history_backup_v1'
  };
  var win = window, doc = document;

  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.info('[GLC] Little Alchemy 2 cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!CFG.pageRe.test(location.href)) {
    try { alert(CFG.wrongPageMsg); } catch (eW) { }
    console.warn('[GLC] Little Alchemy 2: open ' + CFG.gameUrl + ' and paste there.');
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

  /* ------------------------------------------------------------------------
   *  Game access (Vue 2 + Vuex store on the #app root element)
   * ---------------------------------------------------------------------- */
  function getStore() {
    try {
      var el = doc.querySelector('#app');
      if (el && el.__vue__ && el.__vue__.$store) return el.__vue__.$store;
    } catch (e) { }
    return null;
  }
  function getElements() {
    try {
      var st = getStore();
      var els = st && st.getters && st.getters.elements;
      return (els && typeof els === 'object') ? els : null;
    } catch (e) { return null; }
  }
  function gameReady() {
    try {
      var st = getStore();
      if (!st || !st.getters) return false;
      var els = st.getters.elements;
      if (!els || typeof els !== 'object') return false;
      var n = 0; for (var k in els) { if (els.hasOwnProperty(k)) n++; }
      return n > 100;
    } catch (e) { return false; }
  }
  function getHistory() {
    try {
      var st = getStore();
      var h = st && st.getters && st.getters.history;
      return Array.isArray(h) ? h : [];
    } catch (e) { return []; }
  }
  function historyToStored(list) {
    return list.map(function (h) { return [h.father, h.mother, h.timestamp]; });
  }
  function getProgressCount() {
    try {
      var st = getStore();
      var t = st && st.getters && st.getters.total;
      return Array.isArray(t) ? t.length : 0;
    } catch (e) { return 0; }
  }
  function saveGame() {
    try {
      var h = getHistory();
      try { win.localStorage.setItem('history', JSON.stringify(historyToStored(h))); } catch (e1) { }
      // Ask the game's own persistence layer (UNLOAD on pagehide) to save all entries.
      try { win.dispatchEvent(new Event('pagehide')); } catch (e2) { }
      return true;
    } catch (e) { return false; }
  }
  function applyHistory(list) {
    var st = getStore();
    if (!st) return false;
    try {
      var objs = list.map(function (h) { return { father: String(h.father), mother: String(h.mother), timestamp: Number(h.timestamp) || Date.now() }; });
      st.dispatch('historySet', objs);
      st.dispatch('progressCalculate');
      return true;
    } catch (e) { return false; }
  }
  function buildAllHistory() {
    var els = getElements();
    if (!els) return [];
    var out = [];
    var t = Date.now();
    for (var id in els) {
      if (!els.hasOwnProperty(id)) continue;
      var el = els[id];
      if (!el || !Array.isArray(el.parents) || !el.parents.length) continue;
      var pair = el.parents[0];
      if (!pair || pair.length < 2) continue;
      out.push({ father: String(pair[0]), mother: String(pair[1]), timestamp: t++ });
    }
    return out;
  }
  function readBackup() {
    try {
      var raw = win.localStorage.getItem(CFG.backupKey);
      if (raw === null) return null;
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : null;
    } catch (e) { return null; }
  }
  function writeBackup(list) {
    try { win.localStorage.setItem(CFG.backupKey, JSON.stringify(list.map(function (h) { return { father: String(h.father), mother: String(h.mother), timestamp: Number(h.timestamp) || Date.now() }; }))); } catch (e) { }
  }
  function removeBackup() { try { win.localStorage.removeItem(CFG.backupKey); } catch (e) { } }

  function unlockAll(silent) {
    if (!gameReady()) return false;
    var all = buildAllHistory();
    if (!all.length) return false;
    var cur = getHistory();
    var backup = readBackup();
    if (backup === null && cur.length < all.length) writeBackup(cur);
    if (!applyHistory(all)) return false;
    saveGame();
    if (!silent) toast('Unlocked all elements - ' + getProgressCount() + ' discovered. Turn OFF to restore your own progress.', 'ok', 3200);
    return true;
  }
  function lockElements(silent) {
    if (!gameReady()) return false;
    var backup = readBackup();
    if (backup === null) backup = [];
    if (!applyHistory(backup)) return false;
    removeBackup();
    saveGame();
    if (!silent) toast('Unlock All Elements OFF - your own discovery progress restored.', 'warn', 2800);
    return true;
  }
  function setUnlock(on, silent) {
    state.on = !!on;
    saveSettings();
    if (state.on) unlockAll(silent);
    else lockElements(silent);
    refreshUI();
  }

  /* ------------------------------------------------------------------------
   *  Time Warp: CSS animation / transition playback rate
   * ---------------------------------------------------------------------- */
  function applyAnimRates() {
    if (typeof doc.getAnimations !== 'function') return 0;
    var n = 0;
    try {
      var list = doc.getAnimations();
      for (var i = 0; i < list.length; i++) {
        try {
          var a = list[i];
          var sp = state.speed;
          if (a.playbackRate !== sp) a.playbackRate = sp;
          n++;
        } catch (eA) { }
      }
    } catch (e) { }
    return n;
  }
  var animRaf = null;
  function animLoop() {
    animRaf = null;
    applyAnimRates();
    if (state.speed !== 1) {
      try { animRaf = win.requestAnimationFrame(animLoop); } catch (e) { animRaf = null; }
    }
  }
  function ensureAnimLoop() {
    if (state.speed === 1) {
      applyAnimRates();
      return;
    }
    if (animRaf == null) {
      try { animRaf = win.requestAnimationFrame(animLoop); } catch (e) { animLoop(); }
    }
  }
  function setSpeed(v) {
    if (!(typeof v === 'number' && isFinite(v))) return;
    if (v < 0.5) v = 0.5;
    if (v > 3) v = 3;
    state.speed = Math.round(v * 100) / 100;
    saveSettings();
    ensureAnimLoop();
    refreshUI();
  }

  /* ------------------------------------------------------------------------
   *  Recipe lookup (read-only hint from the game's own element data)
   * ---------------------------------------------------------------------- */
  function lookupRecipe(value) {
    var q = String(value == null ? '' : value).trim();
    if (!q) { toast('Type an element name first.', 'warn', 2200); setRecipeOut('Type an element name to look up its recipe.'); return false; }
    var els = getElements();
    if (!els) { toast('Game data is not ready yet.', 'warn', 2200); setRecipeOut('Waiting for the game to load...'); return false; }
    var ql = q.toLowerCase();
    var found = null, partial = null;
    for (var id in els) {
      if (!els.hasOwnProperty(id)) continue;
      var el = els[id];
      if (!el || !el.name) continue;
      var nm = String(el.name).toLowerCase();
      if (nm === ql) { found = el; break; }
      if (!partial && nm.indexOf(ql) === 0) partial = el;
    }
    if (!found) found = partial;
    if (!found) {
      setRecipeOut('No element named "' + q + '".');
      toast('Element not found: ' + q, 'warn', 2200);
      return false;
    }
    var name = String(found.name);
    var parents = Array.isArray(found.parents) ? found.parents : [];
    var out;
    if (!parents.length || !parents[0] || parents[0].length < 2) {
      out = name + ': starting/base element (no recipe).';
    } else {
      var p = parents[0];
      var a = (els[p[0]] && els[p[0]].name) || ('#' + p[0]);
      var b = (els[p[1]] && els[p[1]].name) || ('#' + p[1]);
      out = name + ' = ' + a + ' + ' + b + (parents.length > 1 ? ' (1 of ' + parents.length + ' recipes)' : '');
    }
    setRecipeOut(out);
    toast('Recipe: ' + out, 'ok', 3000);
    return true;
  }
  function setRecipeOut(text) {
    if (ui.recipeOut) ui.recipeOut.textContent = text || '';
  }

  function reloadPage() {
    toast('Reloading Little Alchemy 2 (vanilla)...', 'ok', 1400);
    win.setTimeout(function () { try { location.reload(); } catch (e) { } }, 350);
  }

  /* ========================================================================
   *  UI  (same panel ids/UX as the other Game Hack Menu panels)
   * ==================================================================== */
  var ui = {};
  function q(id) { return doc.getElementById(id); }

  var CSS = [
    '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#f7f0ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
    '#glc-root *{box-sizing:border-box}',
    '#glc-panel{position:absolute;pointer-events:auto;top:14px;right:14px;width:304px;background:linear-gradient(180deg,rgba(30,12,36,.97),rgba(18,7,24,.98));border:1px solid rgba(255,190,92,.30);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
    '#glc-panel.glc-min{width:auto;min-width:236px}',
    '#glc-panel.glc-min .glc-body{display:none}',
    '#glc-panel.glc-min .glc-head{border-bottom:0}',
    '.glc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 11px 10px 13px;cursor:grab;background:linear-gradient(90deg,rgba(255,190,92,.24),rgba(160,110,255,.12) 60%,rgba(255,255,255,0) 100%);border-bottom:1px solid rgba(255,255,255,.08)}',
    '.glc-head:active{cursor:grabbing}',
    '.glc-title{display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.7px;font-size:12.5px;text-transform:uppercase;white-space:nowrap}',
    '.glc-dot{width:9px;height:9px;border-radius:50%;background:#ffbe5c;box-shadow:0 0 10px #ffbe5c;flex:none}',
    '.glc-sub{font-weight:600;color:#bfa9d9;font-size:10px;letter-spacing:.5px}',
    '.glc-minbtn{border:0;background:rgba(255,255,255,.09);color:#f0e6ff;width:25px;height:25px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex:none}',
    '.glc-minbtn:hover{background:rgba(255,255,255,.18)}',
    '.glc-body{padding:9px 10px 10px;display:flex;flex-direction:column;gap:8px;max-height:calc(100vh - 92px);overflow-y:auto}',
    '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(255,190,92,.14);border-radius:11px;padding:8px 10px 9px;display:flex;flex-direction:column;gap:7px}',
    '.glc-sec-title{font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#c9b3dd;display:flex;justify-content:space-between;align-items:center}',
    '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.glc-row-label{font-weight:600;font-size:13px;color:#f7f0ff}',
    '.glc-row-label small{display:block;font-weight:500;font-size:10.5px;color:#b7a3ca;margin-top:1px}',
    '.glc-switch{appearance:none;-webkit-appearance:none;width:44px;height:25px;border-radius:999px;background:#3a2a4d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
    '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#e6d9f5;transition:left .15s,background .15s}',
    '.glc-switch:checked{background:#b87316;border-color:rgba(255,190,92,.75)}',
    '.glc-switch:checked::after{left:21px;background:#ffe0a6}',
    '.glc-status{font-size:11px;color:#cbb9de;min-height:14px;overflow-wrap:anywhere}',
    '.glc-status.glc-ok{color:#ffce7a}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
    '.glc-val{font-weight:800;font-size:13px;color:#ffbe5c;font-variant-numeric:tabular-nums}',
    '.glc-range{width:100%;height:20px;margin:0;accent-color:#ffbe5c;cursor:pointer}',
    '.glc-chips{display:flex;gap:5px}',
    '.glc-chips button{flex:1;border:1px solid rgba(255,190,92,.20);background:rgba(255,190,92,.08);color:#fff3dd;border-radius:7px;padding:5px 0;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.glc-chips button:hover{background:rgba(255,190,92,.24);border-color:rgba(255,190,92,.6)}',
    '.glc-btn{width:100%;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#f7f0ff;border-radius:9px;padding:8px 10px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
    '.glc-btn:hover{background:rgba(255,255,255,.12)}',
    '.glc-btn:disabled{opacity:.5;cursor:default}',
    '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(255,190,92,.24),rgba(160,110,255,.20));border-color:rgba(255,190,92,.5)}',
    '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(255,190,92,.36),rgba(160,110,255,.30))}',
    '.glc-inputrow{display:flex;gap:6px;align-items:center}',
    '.glc-input{flex:1;width:100%;min-width:0;border:1px solid rgba(255,190,92,.24);background:rgba(0,0,0,.32);color:#f7f0ff;border-radius:8px;padding:7px 8px;font-size:12.5px;font-weight:700;font-family:inherit;outline:none}',
    '.glc-input:focus{border-color:rgba(255,190,92,.75)}',
    '.glc-smallbtn{flex:none;width:auto;padding:7px 12px}',
    '.glc-info{font-size:10.5px;color:#b9a5cc}',
    '.glc-out{font-size:11px;color:#ffe0a6;min-height:14px;overflow-wrap:anywhere;word-break:break-word}',
    '.glc-foot{font-size:10.5px;color:#b09cc4;text-align:center;min-height:14px}',
    '.glc-toast{font-size:11px;font-weight:600;text-align:center;min-height:0;color:#ffbe5c}',
    '.glc-toast.glc-ok{color:#ffce7a}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}'
  ].join('\n');

  var PANEL_HTML = [
    '<div id="glc-panel">',
    '  <div class="glc-head" id="glc-drag">',
    '    <div class="glc-title"><span class="glc-dot"></span>' + CFG.gameName + ' <span class="glc-sub">cheat menu</span></div>',
    '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
    '  </div>',
    '  <div class="glc-body">',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Encyclopedia</div>',
    '      <div class="glc-row"><span class="glc-row-label">Unlock All Elements<small>fills the game\'s own discovery history (OFF restores yours)</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp <span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.8">animation speed</span></div>',
    '      <div class="glc-row"><span class="glc-row-label">Animation speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.5" max="3" step="0.25" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Recipe Lookup <span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.8">hint only</span></div>',
    '      <div class="glc-inputrow"><input type="text" class="glc-input" id="glc-recipe-input" maxlength="40" placeholder="Element name (e.g. steam)" aria-label="Element name"><button type="button" class="glc-btn glc-primary glc-smallbtn" id="glc-recipe-btn">Find</button></div>',
    '      <div class="glc-out" id="glc-recipe-out"></div>',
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
    ui.minbtn = q('glc-minbtn'); ui.info = q('glc-info'); ui.recipeInput = q('glc-recipe-input');
    ui.recipeBtn = q('glc-recipe-btn'); ui.recipeOut = q('glc-recipe-out');
    ui.god.checked = !!state.on; ui.speed.value = String(state.speed);
    ui.god.addEventListener('change', function () { setUnlock(!!ui.god.checked, false); ui.god.blur(); });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    ui.recipeBtn.addEventListener('click', function (e) { lookupRecipe(ui.recipeInput.value); e.currentTarget.blur(); });
    ui.recipeInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); lookupRecipe(ui.recipeInput.value); ui.recipeInput.blur(); }
    });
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
    if (!gameReady()) return { text: 'Waiting for Little Alchemy 2 to start (click PLAY).', cls: '' };
    if (!state.on) return { text: 'Off - your own discovery progress (all-elements unlock removed).', cls: '' };
    return { text: 'ACTIVE - all elements unlocked (' + getProgressCount() + ' discovered). Turn OFF to restore your own progress.', cls: 'glc-ok' };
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
    var els = getElements();
    var totalEl = 0; if (els) { for (var k in els) { if (els.hasOwnProperty(k)) totalEl++; } }
    var info = 'Discovered: ' + (els ? getProgressCount() : '-') + ' / ' + (els ? totalEl : '-') + ' \u00b7 history entries: ' + (els ? getHistory().length : '-');
    if (ui.info && ui.info.textContent !== info) ui.info.textContent = info;
    var foot = 'unlock ' + (state.on ? 'on' : 'off') + ' \u00b7 speed ' + sv + ' \u00b7 discovered ' + (els ? getProgressCount() : '-') + '/' + (els ? totalEl : '-') + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }

  function tick() {
    try { refreshUI(); } catch (e) { }
  }

  win.__GLC = state;
  state._diag = {
    getStore: getStore, getElements: getElements, gameReady: gameReady, getHistory: getHistory,
    getProgressCount: getProgressCount, buildAllHistory: buildAllHistory, unlockAll: unlockAll, lockElements: lockElements,
    setUnlock: setUnlock, setSpeed: setSpeed, applyAnimRates: applyAnimRates, lookupRecipe: lookupRecipe,
    saveGame: saveGame, reloadPage: reloadPage, toast: toast, refreshUI: refreshUI, realNow: nowReal,
    getState: function () { return { on: state.on, speed: state.speed, installed: state.installed }; }
  };

  try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
  win.setInterval(tick, 150);
  ensureAnimLoop();
  refreshUI();

  // Wait for the Vuex store + element data, then attach.
  var tries = 0;
  function waitForGame() {
    tries++;
    if (gameReady()) {
      try {
        state.installed = true;
        if (state.on) unlockAll(true);
        realLog('[GLC] Little Alchemy 2 runtime attached');
        refreshUI();
      } catch (eA) { console.error('[GLC] attach failed', eA); }
      return true;
    }
    if (tries > 1200) { console.warn('[GLC] Little Alchemy 2 game data did not appear.'); return true; }
    return false;
  }
  if (!waitForGame()) {
    var waitTimer = win.setInterval(function () {
      if (waitForGame()) win.clearInterval(waitTimer);
    }, 150);
  }
})();
