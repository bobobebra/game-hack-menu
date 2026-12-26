/*
 * ============================================================================
 *  AGAR.IO — LOCAL-ONLY HELPER MENU  (single-file paste-in console snippet)
 *  For https://agar.io/  (top-level page, no game iframe; Miniclip web build)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open https://agar.io/ in a normal desktop browser. Dismiss the privacy
 *       dialog(s) with real clicks (Do not consent, then Disagree if shown),
 *       optionally type a nickname and click Play to join an FFA arena.
 *       (Automated/headless browsers: CloudFront rejects the default headless
 *       User-Agent with a 403 — use a normal desktop Chrome UA.)
 *    2. Press F12 -> Console (context must be "top"), paste this whole file,
 *       press Enter. There is NO game iframe to switch to.
 *    3. The panel appears in the top-right corner. F5 (or the Reload button)
 *       loads the untouched page again = vanilla.
 *
 *  WHAT IT IS (and is not)
 *    Agar.io runs on a remote arena server. Your mass, size, eating, XP and
 *    leaderboard are decided there. This menu is a LOCAL CAMERA & INPUT HELPER:
 *    it does not change your mass, size, XP, coins, or anything on the server.
 *
 *  CONTROLS
 *    - Local Helper Mode (the main switch): while ON, wraps the game's own
 *      window.core methods used below (saving the originals). While OFF, it
 *      neutralises the helper's zoom/visual changes and restores the exact
 *      original core functions.
 *    - Camera Zoom: slider + 0.5x/1x/2x/3x chips + Zoom In / Zoom Out / Reset.
 *      All call core.playerZoom(delta), the same function the game's mouse
 *      wheel uses (wheel notch = +/-1). Menu deltas are chunked and kept
 *      within +/-30 per call. The displayed N.NNx is a NOMINAL factor mapped
 *      as 2x => playerZoom(-30) (measured ~2x zoom-in in the real game).
 *    - Input macros: Split calls core.split() (Space key), Eject calls
 *      core.eject() (W key). The server still decides whether a split/eject
 *      is legal.
 *    - Display toggles: only options visually confirmed before/after in the
 *      real game in this build are listed (dark theme, show mass, greyscale
 *      colours, hide minimap — see BUILD.md). They call core.setDarkTheme/
 *      setShowMass/setColors/setMinimap only.
 *    - Reload Page: window.location.reload() — removes the menu and wrappers,
 *      returns to the start page/menu.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: tested 2026-12-26 on agar.io (config v15/10939, client log
 *  "3.07.02-RC-B2BF", agario.core.wasm 312,697 bytes). If Miniclip ships a new
 *  build, the status line says which core methods are missing instead of faking.
 * ============================================================================
 */
(function () {
  'use strict';

  /* ========================================================================
   *  1. PER-GAME CONFIG + HOOKS  (the only part that changes between games)
   * ====================================================================== */
  var CFG = {
    gameName: 'AGAR.IO',
    pageRe: /^https:\/\/(www\.)?agar\.io\//i,     // top-level game page only (no game iframe)
    wrongPageMsg: 'Agar.io local-only helper:\n\n' +
      'Open https://agar.io/ (the top-level game page, no iframe) and paste this snippet in the DevTools Console there.\n\n' +
      'Current page: ' + location.href + '\n\n' +
      'If you ARE on agar.io but see a CloudFront "403 ERROR / Request blocked" page in an automated or headless browser, ' +
      'set a normal desktop Chrome User-Agent. If the page is still loading, wait for the guest nickname/Play menu and paste again.\n\n' +
      'Nothing was changed on this page. F5 loads vanilla.',
    scanFrames: false,
    frameTest: function (w, d) { try { return !!(d.getElementById('canvas') && w.core); } catch (e) { return false; } },
    storageKey: '__glc_agar_settings_v1',
    clock: 'none'                                  // no time wrappers: camera & input helpers only
  };

  // Zoom mapping: one wheel notch = 1 unit passed to core.playerZoom. In live testing
  // playerZoom(-30) zoomed in about 2x, so nominal factor f maps to round(-30*log2(f)).
  var ZOOM_UNIT = 30, ZOOM_MIN = 0.25, ZOOM_MAX = 3, ZOOM_BUTTON_STEP = 10, ZOOM_CHUNK = 30;

  // Display toggles included ONLY after a live before/after visual check (see BUILD.md).
  // onVal is passed to core[core] when the toggle is ON; offVal restores the neutral default.
  var VIS = [
    { key: 'dark',        id: 'glc-dark',     label: 'Dark theme',        sub: 'Black background - core.setDarkTheme', core: 'setDarkTheme', onVal: true,  offVal: false },
    { key: 'showMass',    id: 'glc-showmass', label: 'Show mass',         sub: 'Mass number - core.setShowMass', core: 'setShowMass', onVal: true,  offVal: false },
    { key: 'noColors',    id: 'glc-colors',   label: 'Greyscale colours', sub: 'Grey/white - core.setColors(false)', core: 'setColors', onVal: false, offVal: true },
    { key: 'hideMinimap', id: 'glc-minimap',  label: 'Hide minimap',      sub: 'core.setMinimap(false)', core: 'setMinimap', onVal: false, offVal: true }
  ];

  function zoomOffsetFor(factor) {
    var f = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Number(factor) || 1));
    return Math.max(-60, Math.min(60, Math.round(-ZOOM_UNIT * Math.log(f) / Math.LN2)));
  }

  var Game = {
    win: null,
    orig: { core: null, methods: {} },   // saved original core methods (also exposed as window.__GLC_ORIG)
    wrapped: [],                          // names of core methods currently replaced by our wrappers
    applied: {},                          // visual toggles currently applied by this menu
    inSendZoom: false,
    callLog: [],
    lastError: '',

    install: function (win) { this.win = win; win.__GLC_ORIG = this.orig; },

    core: function () {
      try { var c = win.core; return (c && (typeof c === 'object' || typeof c === 'function')) ? c : null; } catch (e) { return null; }
    },
    needed: function () {
      var n = ['playerZoom', 'split', 'eject'];
      for (var i = 0; i < VIS.length; i++) if (n.indexOf(VIS[i].core) < 0) n.push(VIS[i].core);
      return n;
    },
    noteCall: function (name, arg) {
      state.calls[name] = (state.calls[name] || 0) + 1;
      if (name === 'playerZoom') {
        var d = Number(arg) || 0;
        state.zoomCalls.push(d); if (state.zoomCalls.length > 40) state.zoomCalls.shift();
        state.lastZoomCall = d;
      }
      if (name === 'split' || name === 'eject') state.macroCalls[name] = (state.macroCalls[name] || 0) + 1;
      this.callLog.push({ name: name, arg: (typeof arg === 'number' ? arg : undefined) });
      if (this.callLog.length > 60) this.callLog.shift();
    },

    // Replace core methods with pass-through wrappers that count/log calls; originals are saved.
    // Safe to call repeatedly: already-wrapped methods are skipped and missing ones are reported.
    wrapCore: function () {
      var c = this.core(); if (!c) return 0;
      if (this.orig.core !== c) { this.orig.core = c; this.orig.methods = {}; this.wrapped = []; this.applied = {}; }
      var self = this, need = this.needed();
      for (var i = 0; i < need.length; i++) {
        var name = need[i];
        if (typeof c[name] !== 'function' || c[name].__glcWrap === name) continue;
        var orig = c[name];
        var wrapper = (function (methodName, original) {
          var fn = function () {
            if (methodName === 'playerZoom' && !self.inSendZoom) {
              // Track zoom the user changes directly with the mouse wheel too (best effort).
              state.zoomOffset += Math.round(Number(arguments[0]) || 0);
            }
            self.noteCall(methodName, arguments.length ? arguments[0] : undefined);
            return original.apply(c, arguments);
          };
          fn.__glcWrap = methodName;
          return fn;
        })(name, orig);
        try {
          c[name] = wrapper;
          if (c[name] === wrapper) this.orig.methods[name] = orig;
          else this.lastError = 'core.' + name + ' is not writable';
        } catch (e) { this.lastError = 'wrap core.' + name + ': ' + ((e && e.message) || e); }
      }
      this.wrapped = need.filter(function (n) { return typeof c[n] === 'function' && c[n].__glcWrap === n; });
      state.wrapped = this.wrapped.slice();
      state.patched = this.wrapped.length > 0;
      if (this.wrapped.length) state.patchError = '';
      else if (this.lastError) state.patchError = this.lastError;
      return this.wrapped.length;
    },

    // Put the exact saved original functions back (only where our wrapper is still installed).
    restoreCore: function () {
      var c = this.core();
      if (c) {
        for (var name in this.orig.methods) {
          if (!Object.prototype.hasOwnProperty.call(this.orig.methods, name)) continue;
          try { if (c[name] && c[name].__glcWrap === name) c[name] = this.orig.methods[name]; }
          catch (e) { this.lastError = 'restore core.' + name + ': ' + ((e && e.message) || e); }
        }
      }
      this.wrapped = []; state.wrapped = []; state.patched = false;
    },

    // Send a zoom change as chunks no larger than +/-30 units, via the game's own core.playerZoom.
    sendZoomDelta: function (delta) {
      delta = Math.round(Number(delta) || 0);
      if (!delta) return true;
      var c = this.core(); if (!c || typeof c.playerZoom !== 'function') return false;
      var guard = 0; this.inSendZoom = true;
      try {
        while (delta !== 0 && guard++ < 20) {
          var step = Math.abs(delta) > ZOOM_CHUNK ? (delta > 0 ? ZOOM_CHUNK : -ZOOM_CHUNK) : delta;
          c.playerZoom(step);
          state.zoomOffset += step;
          delta -= step;
        }
      } catch (e) { this.lastError = 'playerZoom: ' + ((e && e.message) || e); this.inSendZoom = false; return false; }
      this.inSendZoom = false;
      return true;
    },
    targetOffset: function () { return zoomOffsetFor(state.speed); },
    applyZoom: function () {
      if (!state.god || !this.wrapped.length) return;
      var d = this.targetOffset() - state.zoomOffset;
      if (d) this.sendZoomDelta(d);
    },

    setVisual: function (key, on) {
      var v = null; for (var i = 0; i < VIS.length; i++) if (VIS[i].key === key) v = VIS[i];
      var c = this.core();
      if (!v || !c || typeof c[v.core] !== 'function') return false;
      try {
        c[v.core](on ? v.onVal : v.offVal);
        this.applied[v.key] = !!on;
        return true;
      } catch (e) { this.lastError = v.core + ': ' + ((e && e.message) || e); state.patchError = this.lastError; return false; }
    },
    applyVisuals: function () {
      var c = this.core(); if (!c) return;
      for (var i = 0; i < VIS.length; i++) {
        var v = VIS[i];
        if (state[v.key] && !this.applied[v.key] && typeof c[v.core] === 'function') {
          try { c[v.core](v.onVal); this.applied[v.key] = true; }
          catch (e) { this.lastError = v.core + ': ' + ((e && e.message) || e); }
        }
      }
    },
    revertApplied: function () {
      var c = this.core(); if (!c) { this.applied = {}; return; }
      for (var i = 0; i < VIS.length; i++) {
        var v = VIS[i];
        if (this.applied[v.key]) {
          try { if (typeof c[v.core] === 'function') c[v.core](v.offVal); }
          catch (e) { this.lastError = 'revert ' + v.core + ': ' + ((e && e.message) || e); }
          this.applied[v.key] = false;
        }
      }
    },

    // Neutralise helper zoom + visuals through the still-wrapped functions, then restore originals.
    deactivate: function () {
      var c = this.core();
      if (c) {
        if (state.zoomOffset) this.sendZoomDelta(-state.zoomOffset);
        this.revertApplied();
      }
      state.zoomOffset = 0;
      this.restoreCore();
    },

    // Called on install, every toggle and each 100 ms watchdog tick. Idempotent.
    apply: function () {
      var c = this.core(); state.hasCore = !!c;
      if (!state.god) {
        var stillWrapped = c ? this.needed().filter(function (n) { return c[n] && c[n].__glcWrap === n; }) : [];
        if (stillWrapped.length) { this.wrapped = stillWrapped; this.deactivate(); }
        else { this.wrapped = []; state.wrapped = []; state.patched = false; }
        if (state.zoomOffset !== 0) state.zoomOffset = 0;
        return;
      }
      if (!c) { this.wrapped = []; state.wrapped = []; state.patched = false; return; }
      if (this.orig.core !== c || !this.wrapped.length) {
        if (this.orig.core !== c) { this.orig.core = c; this.orig.methods = {}; this.applied = {}; this.wrapped = []; state.zoomOffset = 0; }
        var before = this.wrapped.length;           // >0 only if a partial wrap was lost; treat as fresh whenever nothing is wrapped
        this.wrapCore();
        if (before === 0 && this.wrapped.length) {
          // Fresh activation on this core: apply the stored nominal zoom and enabled display toggles.
          var target = this.targetOffset();
          if (target !== state.zoomOffset) this.sendZoomDelta(target - state.zoomOffset);
          this.applyVisuals();
        }
      } else {
        this.wrapCore(); // keeps counters current if the game replaced a single method; skips wrapped ones
      }
    },

    status: function () {
      if (state.patchError && state.god) return { text: 'Hook error: ' + state.patchError, cls: 'glc-bad' };
      var c = this.core();
      if (!state.god) return { text: 'Off - helpers paused; original core functions restored.', cls: '' };
      if (!c) return { text: 'Armed - waiting for window.core (let the arena / guest menu finish loading).', cls: 'glc-warn' };
      if (!this.wrapped.length) return { text: 'Armed - window.core found, but no helper methods are available yet.', cls: 'glc-warn' };
      var missing = this.needed().filter(function (n) { return this.wrapped.indexOf(n) < 0; }, this);
      if (missing.length) return { text: 'Partial - wrapped ' + this.wrapped.length + '/' + this.needed().length + ' core methods (missing: ' + missing.join(', ') + ').', cls: 'glc-warn' };
      return { text: 'ACTIVE - helper ON, ' + this.wrapped.length + '/' + this.needed().length + ' core methods wrapped. Camera/display/inputs only; server stats unchanged.', cls: 'glc-ok' };
    },

    extra: function () {
      if (!state.god) return 'zoom neutral (target ' + state.speed.toFixed(2) + '\u00d7)';
      var sm = 'core waiting';
      if (this.core()) { try { sm = (win.MC && win.MC._inGame) ? 'in match' : 'menu/results'; } catch (e) { sm = 'core ready'; } }
      return sm;
    }
  };

  /* ========================================================================
   *  2. GENERIC ENGINE  (panel, controls, watchdog)
   * ====================================================================== */
  var target = CFG.pageRe.test(location.href) ? window : null;
  if (!target) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] ' + CFG.gameName + ' local helper: open https://agar.io/ (top-level page) and paste there.');
    return;
  }
  var win = target, doc = win.document;
  // already installed? just bring the panel back
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel'); if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] Agar.io local helper already installed.');
      return;
    }
  } catch (e3) { }

  var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var state = {
    god: true, speed: 1, zoomOffset: 0, zoomCalls: [], lastZoomCall: null,
    macroCalls: { split: 0, eject: 0 }, calls: {},
    installed: false, ready: false, patched: false, wrapped: [], hasCore: false,
    patchError: '', patchGlobals: [{ name: 'core.* wrappers', label: 'local helper wrappers', toggle: 'god' }],
    toast: '', toastType: '', toastUntil: 0
  };
  for (var vi = 0; vi < VIS.length; vi++) state[VIS[vi].key] = false;
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= ZOOM_MIN && saved.speed <= ZOOM_MAX) state.speed = Math.round(saved.speed * 100) / 100;
    for (var vj = 0; vj < VIS.length; vj++) if (typeof saved[VIS[vj].key] === 'boolean') state[VIS[vj].key] = saved[VIS[vj].key];
  } catch (e4) { }
  function saveSettings() {
    try {
      var o = { god: state.god, speed: state.speed };
      for (var i = 0; i < VIS.length; i++) o[VIS[i].key] = !!state[VIS[i].key];
      win.localStorage.setItem(CFG.storageKey, JSON.stringify(o));
    } catch (e) { }
  }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3500); refreshUI(); }
  function canAct() { return !!(state.god && Game.core()); }

  /* ---------------- UI ---------------- */
  var CSS = [
    '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
    '#glc-root *{box-sizing:border-box}',
    '#glc-panel{position:absolute;pointer-events:auto;top:12px;right:14px;width:300px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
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
    '.glc-body{padding:8px 10px 9px;display:flex;flex-direction:column;gap:7px;max-height:calc(100vh - 70px);overflow-y:auto}',
    '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(140,255,58,.12);border-radius:11px;padding:7px 9px 8px;display:flex;flex-direction:column;gap:6px}',
    '.glc-sec-title{font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#96b89c;display:flex;justify-content:space-between;align-items:center}',
    '.glc-sec-title span{font-weight:600;letter-spacing:.3px;text-transform:none;color:#7f9c85;font-size:10px}',
    '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.glc-row-label{font-weight:600;font-size:13px;color:#eef6ff}',
    '.glc-row-label small{display:block;font-weight:500;font-size:10px;color:#93af98;margin-top:0}',
    '.glc-switch{appearance:none;-webkit-appearance:none;width:44px;height:25px;border-radius:999px;background:#26364d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
    '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#cfdcec;transition:left .15s,background .15s}',
    '.glc-switch:checked{background:#259c5a;border-color:rgba(140,255,58,.65)}',
    '.glc-switch:checked::after{left:21px;background:#b6ff5c}',
    '.glc-switch:disabled{opacity:.45;cursor:default}',
    '.glc-status{font-size:11px;color:#9fb6d1;min-height:14px;overflow-wrap:anywhere}',
    '.glc-status.glc-ok{color:#8cff3a}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
    '.glc-val{font-weight:800;font-size:13px;color:#7fe7ff;font-variant-numeric:tabular-nums}',
    '.glc-range{width:100%;height:20px;margin:0;accent-color:#8cff3a;cursor:pointer}',
    '.glc-range:disabled{opacity:.45;cursor:default}',
    '.glc-chips{display:flex;gap:5px}',
    '.glc-chips button{flex:1;border:1px solid rgba(127,231,255,.16);background:rgba(127,231,255,.07);color:#dff4ff;border-radius:7px;padding:5px 0;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}',
    '.glc-chips button:hover{background:rgba(127,231,255,.2);border-color:rgba(127,231,255,.5)}',
    '.glc-chips button:disabled{opacity:.4;cursor:default}',
    '.glc-btn{width:100%;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:9px;padding:6px 8px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
    '.glc-btn:hover{background:rgba(255,255,255,.12)}',
    '.glc-btn:disabled{opacity:.42;cursor:default}',
    '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(140,255,58,.26),rgba(127,231,255,.20));border-color:rgba(140,255,58,.5)}',
    '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(140,255,58,.38),rgba(127,231,255,.3))}',
    '.glc-trio{display:flex;gap:5px}',
    '.glc-trio .glc-btn{flex:1;padding:5px 4px;font-size:11px;border-radius:8px}',
    '.glc-note{font-size:10px;line-height:1.3;color:#9dbfa4;background:rgba(127,231,255,.06);border:1px solid rgba(127,231,255,.14);border-radius:9px;padding:5px 7px}',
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
    '    <div class="glc-note"><b>Local only</b> - camera, display &amp; input helpers. Does <b>not</b> change your mass, XP or server stats.</div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Local Helper <span>wraps / restores core.*</span></div>',
    '      <div class="glc-row"><span class="glc-row-label">Local Helper Mode<small>Camera/display/input helpers; wraps core calls</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Camera Zoom <span>nominal, via core.playerZoom</span></div>',
    '      <div class="glc-row"><span class="glc-row-label">Zoom level<small>2&times; = playerZoom(-30); 1&times; = neutral</small></span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.01" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '      <div class="glc-trio"><button type="button" class="glc-btn" id="glc-zoom-in">Zoom In</button><button type="button" class="glc-btn" id="glc-zoom-out">Zoom Out</button><button type="button" class="glc-btn" id="glc-zoom-reset">Reset Zoom</button></div>',
    '    </div>',
    '    <div class="glc-sec" id="glc-extra-sec">',
    '      <div class="glc-sec-title">Extras <span>display &amp; macros</span></div>',
    '      <div id="glc-vis-rows"></div>',
    '      <div class="glc-sec-title" style="margin-top:2px">Input Macros <span>Space / W; server decides</span></div>',
    '      <div class="glc-trio"><button type="button" class="glc-btn" id="glc-split">Split (Space)</button><button type="button" class="glc-btn" id="glc-eject">Eject (W)</button></div>',
    '      <button type="button" class="glc-btn" id="glc-reload">Reload Page (vanilla, back to menu)</button>',
    '    </div>',
    '    <div class="glc-toast" id="glc-toast"></div>',
    '    <div class="glc-foot" id="glc-foot">initialising...</div>',
    '  </div>',
    '</div>'
  ].join('\n');

  var ui = { vis: {}, chips: [] };
  function q(id) { return doc.getElementById(id); }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function buildVisRows() {
    var host = q('glc-vis-rows'); if (!host) return;
    var html = '';
    for (var i = 0; i < VIS.length; i++) {
      var v = VIS[i];
      html += '<div class="glc-row" style="margin-bottom:3px"><span class="glc-row-label">' + escHtml(v.label) + '<small>' + escHtml(v.sub) + '</small></span><input type="checkbox" class="glc-switch" id="' + v.id + '"></div>';
    }
    host.innerHTML = html;
  }
  function bindVisual(v) {
    var cb = q(v.id); if (!cb) return;
    ui.vis[v.key] = cb; cb.checked = !!state[v.key];
    cb.addEventListener('change', function () {
      if (!canAct() || !Game.wrapped.length) { cb.checked = !!state[v.key]; toast('Turn Local Helper Mode on and wait for the game core first.', 'warn'); cb.blur(); return; }
      var want = !!cb.checked, prev = !!state[v.key];
      state[v.key] = want;
      var ok = Game.setVisual(v.key, want);
      if (!ok) { state[v.key] = prev; cb.checked = prev; toast('core.' + v.core + ' failed - see status line.', 'bad', 4500); }
      else saveSettings();
      refreshUI(); cb.blur();
    });
  }

  function buildUI() {
    if (q('glc-root')) return;
    var style = doc.createElement('style'); style.id = 'glc-style'; style.textContent = CSS; (doc.head || doc.documentElement).appendChild(style);
    var root = doc.createElement('div'); root.id = 'glc-root'; root.innerHTML = PANEL_HTML;
    (doc.body || doc.documentElement).appendChild(root);
    buildVisRows();
    ui.root = root; ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.zoomIn = q('glc-zoom-in'); ui.zoomOut = q('glc-zoom-out'); ui.zoomReset = q('glc-zoom-reset');
    ui.split = q('glc-split'); ui.eject = q('glc-eject'); ui.reload = q('glc-reload');
    ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn');
    ui.god.checked = !!state.god; ui.speed.value = String(state.speed);
    for (var i = 0; i < VIS.length; i++) bindVisual(VIS[i]);
    ui.chips = Array.prototype.slice.call(root.querySelectorAll('.glc-chips button'));

    ui.god.addEventListener('change', function () {
      state.god = !!ui.god.checked; saveSettings(); applyAll(); refreshUI(); ui.god.blur();
    });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    ui.chips.forEach(function (b) {
      b.addEventListener('click', function () { if (!canAct()) return; setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    ui.zoomIn.addEventListener('click', function () { zoomNudge(1); ui.zoomIn.blur(); });
    ui.zoomOut.addEventListener('click', function () { zoomNudge(-1); ui.zoomOut.blur(); });
    ui.zoomReset.addEventListener('click', function () { resetZoom(); ui.zoomReset.blur(); });
    ui.split.addEventListener('click', function () {
      if (!canAct()) return;
      try { Game.core().split(); toast('Split sent via core.split() - the server decides if it is legal.', 'ok', 2600); }
      catch (e) { toast('Split failed: ' + ((e && e.message) || e), 'bad', 4500); }
      ui.split.blur();
    });
    ui.eject.addEventListener('click', function () {
      if (!canAct()) return;
      try { Game.core().eject(); toast('Eject sent via core.eject() - the server decides if it is legal.', 'ok', 2600); }
      catch (e) { toast('Eject failed: ' + ((e && e.message) || e), 'bad', 4500); }
      ui.eject.blur();
    });
    ui.reload.addEventListener('click', function () {
      toast('Reloading page - vanilla, back to the start...', 'ok', 2500);
      setTimeout(function () { try { win.location.reload(); } catch (e) { toast('Reload failed: ' + ((e && e.message) || e), 'bad', 5000); } }, 150);
      ui.reload.blur();
    });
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
    if (!(v >= ZOOM_MIN && v <= ZOOM_MAX)) return;
    state.speed = Math.round(v * 100) / 100; saveSettings();
    if (state.god) Game.applyZoom();
    refreshUI();
  }
  function zoomNudge(dir) {
    if (!canAct()) return;
    var factor = state.speed * Math.pow(2, dir * ZOOM_BUTTON_STEP / ZOOM_UNIT); // dir +1 = zoom in (higher nominal x, negative playerZoom)
    factor = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, factor));
    setSpeed(factor);
    toast('Zoom ' + state.speed.toFixed(2) + '\u00d7 nominal (playerZoom \u0394' + (state.zoomOffset > 0 ? '+' : '') + state.zoomOffset + ').', 'ok', 1800);
  }
  function resetZoom() {
    if (!canAct()) return;
    state.speed = 1; saveSettings(); Game.applyZoom();
    toast('Zoom reset to 1.00\u00d7 nominal (neutral).', 'ok', 2000);
    refreshUI();
  }
  function applyAll() {
    try { Game.apply(); } catch (e) { state.patchError = (e && e.message) || String(e); }
  }
  function setDisabled(el, dis) { if (el && el.disabled !== !!dis) el.disabled = !!dis; }

  function refreshUI() {
    if (!ui.root) return;
    var st = { text: '', cls: '' };
    try { st = Game.status() || st; } catch (e) { st = { text: 'status error: ' + ((e && e.message) || e), cls: 'glc-bad' }; }
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (doc.activeElement !== ui.god && ui.god.checked !== !!state.god) ui.god.checked = !!state.god;
    var sv = state.speed.toFixed(2) + '\u00d7';
    if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
    if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
    var act = canAct();
    if (ui.speed.disabled === act) ui.speed.disabled = !act;
    for (var c = 0; c < ui.chips.length; c++) setDisabled(ui.chips[c], !act);
    setDisabled(ui.zoomIn, !act); setDisabled(ui.zoomOut, !act); setDisabled(ui.zoomReset, !act);
    setDisabled(ui.split, !act); setDisabled(ui.eject, !act);
    for (var v = 0; v < VIS.length; v++) {
      var key = VIS[v].key, cb = ui.vis[key];
      if (cb) { if (doc.activeElement !== cb && cb.checked !== !!state[key]) cb.checked = !!state[key]; setDisabled(cb, !act); }
    }
    var extra = ''; try { extra = Game.extra() || ''; } catch (e2) { }
    var foot = 'helper ' + (state.god ? 'ON' : 'OFF') + ' \u00b7 local only \u00b7 zoom ' + sv + ' (\u0394' + (state.zoomOffset > 0 ? '+' : '') + state.zoomOffset + ')' + (extra ? ' \u00b7 ' + extra : '') + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    state.ready = true;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }
  function tick() { applyAll(); refreshUI(); }

  win.__GLC = state;
  state._diag = { applyAll: applyAll, tick: tick, Game: Game, CFG: CFG, toast: toast, setSpeed: setSpeed, resetZoom: resetZoom, sendZoomDelta: function (d) { return Game.sendZoomDelta(d); } };
  try { Game.install(win); state.installed = true; } catch (e7) { state.patchError = (e7 && e7.message) || String(e7); console.error('[GLC] install failed', e7); toast('Install failed: ' + state.patchError, 'bad', 8000); }
  function init() { buildUI(); applyAll(); refreshUI(); win.setInterval(tick, 100); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
