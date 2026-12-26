/*
 * ============================================================================
 *  OVO — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://html5.gamedistribution.com/rvvASMiM/1377b99c10284c229423118a941af3b1/index.html
 *  (OvO by Dedra Games, v1.4.4, Construct 2 HTML5 build — runs top-level, no iframe)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open the OvO page above (it loads straight into the game menu; press PLAY
 *       to start Level 1). Works from the menu as well as during a level.
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *       (If Chrome asks before letting you paste, type `allow pasting` first.)
 *    3. The panel appears in the top-right corner. Panel settings live in
 *       localStorage; F5 reloads the original page = vanilla.
 *
 *  CHEATS
 *    - God Mode: hazards (spikes, saws, enemies...) can no longer kill you.
 *      The hook swallows the game's own "Gameplay > Death" function call while
 *      ON. Pits are left as a normal fail: if you fall out of the level the
 *      death is let through and the level restarts like in vanilla. OFF removes
 *      the wrapper entirely, so deaths restart the level like normal.
 *    - Time Warp: 0.25x - 3.00x game speed, live, via the engine's own
 *      timescale (rt.timescale). A paused game (timescale 0) is never touched.
 *    - Save Editor:
 *        * Unlock All Levels + Skins: calls the game's own unlockAllLevels
 *          function (Levels = 52, all 100 skins, achievements, +10 gold, and
 *          the in-game "You unlocked every level!" alert). The original save is
 *          deep-copied first (in memory + localStorage backup).
 *        * Restore Original Save: writes the backup back into the live save
 *          store and saves it through the game's own Save hook.
 *        The save lives in the game's SyncStorage store ("DedraOvO"), persisted
 *        in IndexedDB via localforage — all edits go through the game's own
 *        objects and save function, never through raw IndexedDB pokes.
 *    - Restart Level: the engine's own Restart Layout action (keeps the panel,
 *      God Mode and your speed setting). On the main menu it simply restarts
 *      the menu.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: GameDistribution OvO v1.4.4 (c2runtime.js 1,568,531 B,
 *  data.js 2,483,523 B, last modified 2022-08-23). Object ids (t0 Function,
 *  t12 SyncStorage, t42 Player) are from that build; if the build is not
 *  recognised the panel says "waiting"/"not found" instead of faking success.
 * ============================================================================
 */
(function () {
  'use strict';

  /* ========================================================================
   *  1. PER-GAME CONFIG + HOOKS  (the only part that changes between games)
   * ====================================================================== */
  var CFG = {
    gameName: 'OVO',
    gameUrl: 'https://html5.gamedistribution.com/rvvASMiM/1377b99c10284c229423118a941af3b1/index.html',
    pageRe: /rvvASMiM\/1377b99c10284c229423118a941af3b1\/index\.html/i,   // the real OvO leaf (top-level on this URL)
    wrongPageMsg: 'OvO cheat menu:\n\n' +
      'Open the game page first, then paste this snippet there:\n' +
      'https://html5.gamedistribution.com/rvvASMiM/1377b99c10284c229423118a941af3b1/index.html\n\n' +
      '(On Y8 or another portal the game runs inside an iframe: either open the direct URL above, ' +
      'or pick the game frame in the DevTools console context and paste again.)\n\n' +
      'Nothing was changed on this page.',
    scanFrames: false,                   // OvO leaf is opened top-level; no frame hunting
    frameTest: function () { return false; },
    storageKey: '__glc_ovo_settings_v1',
    backupKey: '__glc_ovo_backup_v1',    // localStorage: deep copy of the SyncStorage save before the first edit
    clock: 'none'                        // speed is applied with the engine's own rt.timescale, not a clock wrapper
  };

  var win = window, doc = document;
  if (!CFG.pageRe.test(location.href)) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] OVO: open ' + CFG.gameUrl + ' and paste the snippet there.');
    return;
  }
  // already installed? just bring the panel back
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel'); if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] OvO cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var state = {
    god: true, speed: 1, hits: 0, pitFails: 0, installed: false, patched: false, patchedError: '',
    patchGlobals: [{ name: 'rt.trigger', label: 'Gameplay > Death hook', toggle: 'god' }],
    backup: null, unlocked: false, speedActive: true,
    toast: '', toastType: '', toastUntil: 0
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.25 && saved.speed <= 3) state.speed = saved.speed;
  } catch (e4) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { } }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3500); refreshUI(); }

  /* ========================================================================
   *  OVO GAME ADAPTER (Construct 2 runtime: rt = cr_getC2Runtime())
   * ====================================================================== */
  var Game = {
    _win: null,
    install: function (w) { this._win = w; },      // nothing to patch at install time; apply() hooks the live runtime
    // Live Construct 2 runtime (null until the game has loaded its project).
    rt: function () {
      try {
        var w = this._win || win;
        var rt = w.cr_getC2Runtime ? w.cr_getC2Runtime() : w.c2runtime;
        if (rt && rt.running_layout && rt.types && typeof rt.trigger === 'function') return rt;
      } catch (e) { }
      return null;
    },
    // Live player logic object: type t42. OvO's player group (including the "fell out of the layout"
    // check) only runs for t42 instances whose instance_vars[16] is 0; the t42 instance with
    // instance_vars[16] === 1 is the auto-running demo/ghost (replay follower) that walks the level
    // ahead of you. Fallback when no such instance exists: the oldest t42 instance.
    playerOf: function (rt) {
      try {
        var t = rt.types['t42'], ps = (t && t.instances) || [], live = null, i, iv;
        for (i = 0; i < ps.length; i++) { iv = ps[i].instance_vars || []; if (iv[16]) continue; if (!live || ps[i].uid > live.uid) live = ps[i]; }
        if (!live) { for (i = 0; i < ps.length; i++) { if (!live || ps[i].uid < live.uid) live = ps[i]; } }
        return live;
      } catch (e) { return null; }
    },
    inLevel: function (rt) { try { return !!(rt && rt.running_layout && /^Level \d/.test(rt.running_layout.name)); } catch (e) { return false; } },
    // SyncStorage instance (t12): the whole save is store.data; persisted by SyncStorage.SaveData().
    storeOf: function (rt) {
      try { var t = rt.types['t12']; var s = t && t.instances && t.instances[0]; return (s && s.data && typeof s.data === 'object') ? s : null; } catch (e) { return null; }
    },
    // Call a game event-sheet function through the Construct 2 Function plugin bridge.
    callFn: function (name, params) {
      if (typeof win.c2_callFunction !== 'function') throw new Error('game function bridge (c2_callFunction) not ready');
      return win.c2_callFunction(name, params || []);
    },
    armed: function () { var rt = this.rt(); return !!(rt && rt.__glcGod && rt.trigger === rt.__glcGod.wrapper); },
    // Called on every toggle + each watchdog tick. Idempotent.
    apply: function () {
      var rt = this.rt();
      state.patchedError = '';
      if (!rt) { state.patched = false; return; }
      // --- God Mode: install the rt.trigger wrapper while ON, remove it completely while OFF.
      if (state.god) {
        if (!rt.__glcGod) installGod(rt);
        state.patched = !!(rt.__glcGod && rt.trigger === rt.__glcGod.wrapper);
      } else if (rt.__glcGod) {
        removeGod(rt);
        state.patched = false;
      }
      // --- Time Warp: the engine's own timescale. Never overwrite 0 (game paused).
      try {
        if (rt.timescale !== 0 && rt.timescale !== state.speed) rt.timescale = state.speed;
        state.speedActive = (rt.timescale === state.speed);
      } catch (e) { }
    },
    status: function () {
      var rt = this.rt();
      if (!rt) return { text: 'Waiting for OvO to load...', cls: '' };
      if (!state.god) return { text: 'Off - hazards and pits kill you like normal. ' + (this.inLevel(rt) ? 'Run is live.' : 'Press PLAY to start a level.'), cls: '' };
      if (!rt.__glcGod) return { text: 'God hook not installed yet - waiting for the game runtime...', cls: 'glc-warn' };
      if (!this.inLevel(rt)) return { text: 'Armed - waiting for a level (press PLAY). Hits absorbed: ' + (state.hits || 0) + '.', cls: 'glc-ok' };
      return { text: 'ACTIVE - hazards cannot kill you. Hits absorbed: ' + (state.hits || 0) + ' \u00b7 pit falls: ' + (state.pitFails || 0) + ' (pits restart the level).', cls: 'glc-ok' };
    },
    extra: function () {
      var rt = this.rt(); if (!rt) return 'game not loaded';
      var name = rt.running_layout ? String(rt.running_layout.name) : '?';
      if (name.length > 13) name = name.slice(0, 12) + '\u2026';
      var s = name + ' \u00b7 hits ' + (state.hits || 0) + ' \u00b7 ' + (rt.timescale === 0 ? 'game paused' : 'timescale ' + (+rt.timescale).toFixed(2));
      if (state.backup) s += ' \u00b7 backup';
      return s;
    },
    buttons: [
      { id: 'glc-reload', label: 'Restart Level (keeps cheats)', cls: '', onClick: function () { restartCurrent(); } }
    ]
  };

  /* ---------------- God Mode: wrap rt.trigger, the single death dispatch point ---------------- */
  // Both death sites in OvO's event sheets (spike/hazard overlap in Gameplay, IsOutsideLayout in Player)
  // call CallFunction("Gameplay > Death"); the Function plugin then calls
  // rt.trigger(cr.plugins_.Function.prototype.cnds.OnFunction, inst, "gameplay > death").
  // While God Mode is ON the wrapper drops that call if the player is still inside the layout.
  // A fall (player below/outside the layout) is passed through, so pits remain a normal fail.
  function installGod(rt) {
    if (rt.__glcGod) return;
    var ONFUNC = cr.plugins_.Function.prototype.cnds.OnFunction;
    var orig = rt.trigger;
    var hadOwn = Object.prototype.hasOwnProperty.call(rt, 'trigger');
    var wrapper = function (method, inst, value) {
      if (state.god && method === ONFUNC && typeof value === 'string' && value.toLowerCase() === 'gameplay > death') {
        var pit = false;
        try {
          var lay = rt.running_layout, p = Game.playerOf(rt);
          if (!lay || !p) pit = true;
          else if (p.y > lay.height + 8 || p.x < -40 || p.x > lay.width + 40) pit = true;
        } catch (e) { pit = false; }
        if (!pit) { state.hits = (state.hits || 0) + 1; return false; }
        state.pitFails = (state.pitFails || 0) + 1;
      }
      return orig.apply(this, arguments);
    };
    rt.__glcGod = { orig: orig, wrapper: wrapper, hadOwn: hadOwn };
    rt.trigger = wrapper;
  }
  function removeGod(rt) {
    if (!rt || !rt.__glcGod) return;
    var rec = rt.__glcGod;
    try { if (rt.trigger === rec.wrapper) { if (rec.hadOwn) rt.trigger = rec.orig; else delete rt.trigger; } } catch (e) { try { rt.trigger = rec.orig; } catch (e2) { } }
    try { delete rt.__glcGod; } catch (e3) { }
  }

  /* ---------------- Save Editor: SyncStorage store + game's own functions ---------------- */
  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') { var ks = Object.keys(v).sort(); return '{' + ks.map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}'; }
    return JSON.stringify(v);
  }
  function sameSave(a, b) { try { return canon(a) === canon(b); } catch (e) { return false; } }
  function skinCount(d) { var n = 0; for (var k in d) { if (/^Skin\d+$/.test(k) && d[k]) n++; } return n; }
  function getBackup() {
    if (state.backup) return state.backup;
    try { var raw = win.localStorage.getItem(CFG.backupKey); if (raw) { var o = JSON.parse(raw); if (o && o.data && typeof o.data === 'object') { state.backup = o.data; return state.backup; } } } catch (e) { }
    return null;
  }
  function takeBackup(st) {
    var snap = deepCopy(st.data);
    state.backup = snap;
    try { win.localStorage.setItem(CFG.backupKey, JSON.stringify({ at: Date.now(), index: st.storageIndex || '', data: snap })); } catch (e) { }
    return snap;
  }
  function writeStoreInPlace(st, data) {   // keep the live store object, replace its contents
    var k;
    for (k in st.data) { if (Object.prototype.hasOwnProperty.call(st.data, k) && !Object.prototype.hasOwnProperty.call(data, k)) delete st.data[k]; }
    for (k in data) { if (Object.prototype.hasOwnProperty.call(data, k)) st.data[k] = deepCopy(data[k]); }
  }
  function unlockAll() {
    var rt = Game.rt(), st = rt && Game.storeOf(rt);
    if (!rt || !st) { toast('OvO save store not found yet - wait for the game to finish loading.', 'warn', 4000); return; }
    if (typeof win.c2_callFunction !== 'function') { toast('OvO function bridge is not ready yet - try again in a second.', 'warn', 4000); return; }
    var first = !getBackup();
    if (first) takeBackup(st);            // deep-copy backup BEFORE the first edit
    try {
      Game.callFn('unlockAllLevels');     // the game's own unlock-all (Credits easter egg): Levels, skins, achievements, saves
      Game.callFn('Save > Save');
    } catch (e) { toast('Unlock failed: ' + ((e && e.message) || e), 'bad', 5000); return; }
    var lv = st.data.Levels, sk = skinCount(st.data);
    if (!(lv >= 52 && sk >= 100)) { toast('Game unlock hook ran, but the save looks short (Levels=' + lv + ', skins=' + sk + '). Backup is stored; Restore is available.', 'warn', 6500); return; }
    state.unlocked = true;
    toast('Game unlock-all applied: Levels ' + lv + ', ' + sk + ' skins, achievements, +10 gold. Open LEVELS (or reload) to see it - Restore puts the original save back.', 'ok', 6500);
  }
  function restoreSave() {
    var rt = Game.rt(), st = rt && Game.storeOf(rt);
    if (!rt || !st) { toast('OvO save store not found yet - wait for the game to finish loading.', 'warn', 4000); return; }
    var bk = getBackup();
    if (!bk) { toast('No backup stored yet - it is taken automatically on the first "Unlock All Levels + Skins".', 'warn', 5000); return; }
    try {
      writeStoreInPlace(st, bk);
      Game.callFn('Save > Save');
    } catch (e) { toast('Restore failed: ' + ((e && e.message) || e), 'bad', 5000); return; }
    if (!sameSave(st.data, bk)) { toast('Backup was written but the live store does not match it - see the console.', 'warn', 6500); return; }
    state.unlocked = false;
    toast('Original save restored and saved (Levels=' + bk.Levels + ', Gold=' + bk.Gold + ', ' + Object.keys(bk).length + ' keys). Reload the page to confirm it persisted.', 'ok', 5000);
  }
  function saveStatus() {
    var rt = Game.rt(); if (!rt) return '';
    var st = Game.storeOf(rt);
    if (!st) return 'Save store not found yet.';
    var d = st.data, lv = d.Levels, gold = d.Gold, sk = skinCount(d);
    var s = 'Save: Levels ' + lv + '/52 \u00b7 Gold ' + gold + ' \u00b7 ' + sk + '/100 skins' + (getBackup() ? ' \u00b7 backup stored' : '');
    return s;
  }

  /* ---------------- Restart Level: the engine's own Restart Layout action ---------------- */
  function restartCurrent() {
    var rt = Game.rt();
    if (!rt) { toast('OvO is not loaded yet.', 'warn', 3000); return; }
    if (rt.changelayout) { toast('OvO is already changing screens - try again in a second.', 'warn', 2500); return; }
    try {
      // cr.system_object.prototype.acts.RestartLayout is the engine action behind the game's own
      // Replay/Quit handlers; it must run with the system object as `this` (it reads this.runtime).
      var sys = (rt.system && rt.system.runtime) ? rt.system : { runtime: rt };
      cr.system_object.prototype.acts.RestartLayout.call(sys);
      toast('Restarting this screen with the game\'s own Restart Layout - panel and cheats stay on.', 'ok', 3000);
    } catch (e) { toast('Restart failed: ' + ((e && e.message) || e), 'bad', 4500); }
  }

  /* ========================================================================
   *  2. GENERIC ENGINE  (panel + watchdog — from the shared template)
   * ====================================================================== */
  /* ---------------- UI ---------------- */
  var CSS = [
    '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
    '#glc-root *{box-sizing:border-box}',
    '#glc-panel{position:absolute;pointer-events:auto;top:100px;right:14px;width:300px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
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
    '.glc-body{padding:10px 11px 11px;display:flex;flex-direction:column;gap:9px;max-height:calc(100vh - 118px);overflow-y:auto}',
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
    '      <div class="glc-row"><span class="glc-row-label">God Mode<small>hazards cannot kill you; pits still restart the level</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp</div>',
    '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec" id="glc-save-sec">',
    '      <div class="glc-sec-title">Save Editor</div>',
    '      <button type="button" class="glc-btn glc-primary" id="glc-unlock">Unlock All Levels + Skins (game unlock-all)</button>',
    '      <button type="button" class="glc-btn" id="glc-restore">Restore Original Save</button>',
    '      <div class="glc-status" id="glc-save-status"></div>',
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

  var ui = {};
  function q(id) { return doc.getElementById(id); }
  function buildUI() {
    if (q('glc-root')) return;
    var style = doc.createElement('style'); style.id = 'glc-style'; style.textContent = CSS; (doc.head || doc.documentElement).appendChild(style);
    var root = doc.createElement('div'); root.id = 'glc-root'; root.innerHTML = PANEL_HTML;
    (doc.body || doc.documentElement).appendChild(root);
    ui.root = root; ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn');
    ui.unlock = q('glc-unlock'); ui.restore = q('glc-restore'); ui.saveStatus = q('glc-save-status');
    ui.god.checked = !!state.god; ui.speed.value = String(state.speed);
    ui.god.addEventListener('change', function () {
      state.god = !!ui.god.checked; saveSettings(); applyAll(); refreshUI(); ui.god.blur();
      if (state.god) toast('God Mode ON - hazards cannot kill you. Pits still restart the level.', 'ok', 2600);
      else toast('God Mode OFF - deaths restart the level like normal.', 'warn', 2600);
    });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    ui.unlock.addEventListener('click', function () { unlockAll(); ui.unlock.blur(); });
    ui.restore.addEventListener('click', function () { restoreSave(); ui.restore.blur(); });
    // extra buttons from Game.buttons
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
    if (!(v >= 0.25 && v <= 3)) return;
    state.speed = Math.round(v * 100) / 100; saveSettings(); applyAll(); refreshUI();
  }
  function applyAll() {
    try { Game.apply(); } catch (e) { state.patchedError = (e && e.message) || String(e); }
    try { removeStaleRuntimeHooks(); } catch (e2) { }
  }
  // If the page ever ends up with a different runtime object, make sure an old one is not left wrapped.
  var lastRt = null;
  function removeStaleRuntimeHooks() {
    var rt = Game.rt() || lastRt;
    if (lastRt && rt && lastRt !== rt && lastRt.__glcGod) removeGod(lastRt);
    lastRt = Game.rt();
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
    var ss = ''; try { ss = saveStatus(); } catch (e3) { ss = ''; }
    if (ui.saveStatus && ui.saveStatus.textContent !== ss) ui.saveStatus.textContent = ss;
    var extra = ''; try { extra = Game.extra() || ''; } catch (e2) { }
    var foot = 'clock ' + sv + (extra ? ' \u00b7 ' + extra : '') + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }
  function tick() { applyAll(); refreshUI(); }

  win.__GLC = state;
  state._diag = {
    applyAll: applyAll, tick: tick, Game: Game, CFG: CFG, toast: toast,
    unlockAll: unlockAll, restoreSave: restoreSave, restartCurrent: restartCurrent, saveStatus: saveStatus,
    getBackup: getBackup, removeGod: removeGod, installGod: installGod
  };
  try { Game.install(win); state.installed = true; } catch (e7) { console.error('[GLC] hook install failed', e7); toast('Hook install failed: ' + ((e7 && e7.message) || e7), 'bad', 8000); }
  function init() { buildUI(); applyAll(); refreshUI(); win.setInterval(tick, 100); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
