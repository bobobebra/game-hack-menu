/*
 * ============================================================================
 *  COOKIE CLICKER — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://orteil.dashnet.org/cookieclicker/  (official Orteil / DashNet
 *  browser game, v2.058, top-level page, no game iframe; HTML5 + Canvas)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open https://orteil.dashnet.org/cookieclicker/.
 *       - If the Google "Funding Choices" consent layer is covering the game,
 *         click its button (or its bottom area - it is an overlay, not part of
 *         the game).
 *       - If a language list is shown, pick English (the game reloads once).
 *       - Wait until the big cookie and the left cookie counter are visible.
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *       (If Chrome asks before letting you paste, type `allow pasting` first.)
 *    3. The panel appears in the top-right corner. F5 reloads the page =
 *       vanilla (the menu is not persisted; only its settings + backup key
 *       stay in localStorage so a re-paste remembers them).
 *
 *  CHEATS
 *    - Auto Golden Cookies (main switch): while ON, any golden cookie on screen
 *      is claimed after ~0.3 s, and a fresh golden cookie is spawned every 8 s
 *      (the game's own shimmer/pop path, so buffs, cookies, achievements and
 *      "golden cookie clicks" count normally). OFF stops spawning/claiming;
 *      natural golden cookies then wait for your click like vanilla.
 *    - Time Warp: 0.25x - 3x game speed via the game's own tick. Faster speeds
 *      run extra Game.Logic ticks per frame (income, Game.T, golden-cookie
 *      timers and buff timers all live in Logic), so they scale together;
 *      slower speeds skip frames. Presets 0.5x / 1x / 2x / 3x.
 *    - Add Cookies: +1 Million, +1 Billion or a custom amount through
 *      Game.Earn (counts as cookies earned, unlocks achievements normally).
 *    - CpS Boost x1 / x10 / x100: multiplies cookies-per-second income
 *      (stacks with buffs; shown in the game's HUD). x1 = normal.
 *    - Mega Click x100: each click on the big cookie earns 100x its normal
 *      click value (still one click, particles and counters included).
 *    - Spawn Golden Cookie: creates one golden cookie right now.
 *    - Save Backup / Restore Backup: Backup flushes the game's real save
 *      (Game.WriteSave -> localStorage[Game.SaveTo]) and stores those exact
 *      bytes under a separate localStorage key. Restore feeds them back to
 *      Game.ImportSaveCode and writes the identical bytes to the game's save
 *      key, so the original progress is back byte-for-byte (survives reload).
 *      The backup key survives F5, so it can still be restored after a reload
 *      once the menu is pasted again.
 *    - Unlock Everything (RuinTheFun): calls the game's own Game.RuinTheFun()
 *      (all upgrades, all achievements, 1e30 cookies, max specials, dragon /
 *      santa levels). Takes an automatic backup first if none exists and keeps
 *      the existing backup, so Restore Backup reverts.
 *    - Reload Page: plain location.reload() - comes back vanilla.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: tested against official Cookie Clicker v2.058
 *  (main.js?v=13h, SaveTo = "CookieClickerGame"). If the site updates the
 *  game, hook points may change.
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://orteil.dashnet.org/cookieclicker/';
  var CFG = {
    gameName: 'Cookie Clicker',
    pageRe: /^https?:\/\/(?:orteil\.dashnet\.org\/cookieclicker|[^?#]*cookieclicker)/i,
    wrongPageMsg: 'Cookie Clicker cheat menu:\n\nOpen ' + GAME_URL + ' first (wait for the big cookie), then paste this snippet in the page console.',
    loadingMsg: 'Cookie Clicker cheat menu:\n\nThe game is still loading. Wait until the big cookie is visible, then paste this snippet again.',
    storageKey: '__glc_cc_settings_v1',
    backupKey: '__glc_cc_backup_v1'
  };
  var GOLDEN_INTERVAL_MS = 8000;
  var GOLDEN_CLAIM_DELAY_MS = 300;
  var MEGA_MULT = 100;
  var win = window, doc = document;

  // Already installed? Just bring the panel back.
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] Cookie Clicker cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  function looksLikeGame() {
    try {
      return !!(win.Game && typeof win.Game === 'object' && win.Game.ready &&
        typeof win.Game.Loop === 'function' && typeof win.Game.Logic === 'function' &&
        typeof win.Game.WriteSave === 'function' && typeof win.Game.ImportSaveCode === 'function' &&
        typeof win.Game.ClickCookie === 'function' && typeof win.Game.SaveTo === 'string' &&
        win.Game.Objects && doc.getElementById('bigCookie'));
    } catch (e) { return false; }
  }
  if (!looksLikeGame()) {
    var rightUrl = CFG.pageRe.test(location.href);
    try { alert(rightUrl ? CFG.loadingMsg : CFG.wrongPageMsg); } catch (e1) { }
    console.warn('[GLC] Cookie Clicker: ' + (rightUrl ? 'game not ready yet - wait for the big cookie and paste again.' : 'open ' + GAME_URL + ' first.'));
    return;
  }

  var G = win.Game;
  try { console.log('[GLC] Cookie Clicker runtime active (v' + G.version + ', save key "' + G.SaveTo + '")'); } catch (eLog) { }

  var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var state = {
    god: true, speed: 1, cpsMult: 1, megaClick: false, installed: false,
    warpAcc: 0, warpExtras: 0, warpSkips: 0, warpErr: '',
    goldenClaimed: 0, goldenSpawned: 0, lastGoldenSpawn: 0, goldenErr: '',
    megaClicks: 0, megaClickErr: '',
    restoreNote: '', toast: '', toastType: '', toastUntil: 0
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.25 && saved.speed <= 3) state.speed = Math.round(saved.speed * 100) / 100;
    if (saved.cpsMult === 1 || saved.cpsMult === 10 || saved.cpsMult === 100) state.cpsMult = saved.cpsMult;
    if (typeof saved.megaClick === 'boolean') state.megaClick = saved.megaClick;
  } catch (e2) { }
  function saveSettings() {
    try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed, cpsMult: state.cpsMult, megaClick: state.megaClick })); } catch (e3) { }
  }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3200); refreshUI(); }
  function errMsg(e) { return String((e && e.message) || e); }
  function fmtNum(n) {
    n = Number(n);
    if (!isFinite(n)) return String(n);
    if (Math.abs(n) >= 1e12) return n.toExponential(2).replace('e+', 'e');
    return Math.round(n).toLocaleString('en-US');
  }
  function clockStr(t) {
    var d = new Date(t);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  /* ========================================================================
   *  1. GAME HOOKS
   *     - Game.CalculateGains wrapper: CpS Boost multiplier
   *     - Game.Loop wrapper: Time Warp (extra Logic/shimmers/buffs ticks)
   *     - capture click listener: Mega Click on #bigCookie
   *     - tick(): Auto Golden Cookies
   * ====================================================================== */
  function installHooks() {
    if (win.__GLC_CC_HOOKS__) return;
    win.__GLC_CC_HOOKS__ = true;

    // --- CpS Boost: multiply the recalculated cookies-per-second ---
    var origCalc = G.CalculateGains;
    G.CalculateGains = function () {
      var r = origCalc.apply(this, arguments);
      try { if (state.cpsMult && state.cpsMult !== 1) G.cookiesPs *= state.cpsMult; } catch (eC) { }
      return r;
    };

    // --- Time Warp: pace the game's own Loop, never touching vanilla at 1x ---
    var origLoop = G.Loop;
    G.Loop = function () {
      var sp = state.speed;
      if (!(sp > 0) || Math.abs(sp - 1) < 0.001 || G.timedout) { state.warpAcc = 0; return origLoop.apply(G, arguments); }
      var base = 1000 / G.fps;
      if (sp < 1) {
        // Slower: run only a fraction of frames (and pin Game.time so the
        // loop's own latency catch-up does not undo the slow-down).
        state.warpAcc += sp;
        if (state.warpAcc < 1 - 1e-9) { state.warpSkips++; win.setTimeout(G.Loop, base); return; }
        state.warpAcc -= 1;
        G.time = Date.now() - base;
        return origLoop.apply(G, arguments);
      }
      // Faster: pin Game.time so the original loop runs exactly one Logic,
      // then run the remaining Logic ticks ourselves. Game.Logic already ends
      // with updateShimmers(), updateBuffs(), UpdateTicker(), Game.T++ and
      // realT, so one extra Logic() is one complete extra game tick.
      G.time = Date.now() - base;
      var r = origLoop.apply(G, arguments);
      state.warpAcc += (sp - 1);
      var extra = Math.floor(state.warpAcc + 1e-9);
      state.warpAcc -= extra;
      for (var i = 0; i < extra; i++) {
        try { G.Logic(); state.warpExtras++; }
        catch (eW) { state.warpErr = errMsg(eW); }
      }
      return r;
    };

    // --- Mega Click: intercept big-cookie clicks before the game's own handler ---
    doc.addEventListener('click', function (e) {
      if (!state.megaClick) return;
      var t = e.target;
      if (!t || !t.closest || !t.closest('#bigCookie')) return;
      try {
        e.preventDefault();
        e.stopPropagation();
        var baseVal = (typeof G.computedMouseCps === 'number' && G.computedMouseCps > 0) ? G.computedMouseCps : 1;
        G.lastActivity = G.time;
        G.ClickCookie(e, baseVal * MEGA_MULT);
        state.megaClicks++;
        state.megaClickErr = '';
      } catch (eM) { state.megaClickErr = errMsg(eM); }
    }, true);

    // Apply a remembered multiplier immediately.
    if (state.cpsMult !== 1) {
      try { G.recalculateGains = 1; G.CalculateGains(); } catch (eR) { }
    }
  }

  // --- Auto Golden Cookies (runs from the 100 ms panel tick) ---
  function goldenTick() {
    if (!state.god) return;
    var now = nowReal();
    try {
      var list = (G.shimmers || []).slice();
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (!s || s.type !== 'golden' || s.popped) continue;
        if (typeof s.__glcSeen !== 'number') s.__glcSeen = now;
        if (now - s.__glcSeen >= GOLDEN_CLAIM_DELAY_MS) {
          try {
            s.pop();
            state.goldenClaimed++;
            if (s.__glcAuto) state.goldenSpawned++;
          } catch (eP) { }
        }
      }
      if (now - state.lastGoldenSpawn >= GOLDEN_INTERVAL_MS) {
        var hasGolden = false;
        for (var j = 0; j < G.shimmers.length; j++) {
          var x = G.shimmers[j];
          if (x && x.type === 'golden' && !x.popped) { hasGolden = true; break; }
        }
        if (!hasGolden) {
          var ns = new G.shimmer('golden');
          ns.spawnLead = 1;
          ns.__glcAuto = true;
          ns.__glcSeen = now - (GOLDEN_CLAIM_DELAY_MS - 150); // claim on the next tick
          state.lastGoldenSpawn = now;
          state.goldenErr = '';
        }
      }
    } catch (eG) { state.goldenErr = errMsg(eG); }
  }

  function spawnGolden() {
    try {
      var s = new G.shimmer('golden');
      s.spawnLead = 1;
      toast('Golden cookie spawned' + (state.god ? ' - Auto Golden Cookies will claim it.' : ' - click it before it fades.'), 'ok', 3000);
      return s;
    } catch (e) { toast('Spawn failed: ' + errMsg(e), 'bad', 4000); return null; }
  }

  function addCookies(n, label) {
    n = Number(n);
    if (!isFinite(n) || n <= 0) { toast('Enter a positive number of cookies.', 'warn', 3000); return false; }
    try {
      G.Earn(n);
      toast('Added ' + (label || fmtNum(n)) + ' cookies (also counts toward cookies earned).', 'ok', 2800);
      return true;
    } catch (e) { toast('Add cookies failed: ' + errMsg(e), 'bad', 4000); return false; }
  }

  function setCpsMult(m) {
    if (m !== 1 && m !== 10 && m !== 100) return;
    state.cpsMult = m;
    saveSettings();
    try { G.recalculateGains = 1; G.CalculateGains(); } catch (e) { toast('CpS recalc failed: ' + errMsg(e), 'bad', 4000); }
    refreshUI();
    if (m === 1) toast('CpS boost off - normal income.', 'warn', 2400);
    else toast('CpS boost x' + m + ' - income and HUD CpS are ' + m + 'x normal.', 'ok', 3000);
  }

  function setSpeed(v) {
    if (!(v >= 0.25 && v <= 3)) return;
    var nv = Math.round(v * 100) / 100;
    if (nv === state.speed) { refreshUI(); return; }
    state.speed = nv;
    state.warpAcc = 0;
    saveSettings();
    refreshUI();
  }

  /* ---------------- backup / restore / unlock ---------------- */
  function readBackup() {
    try {
      var raw = win.localStorage.getItem(CFG.backupKey);
      if (!raw) return null;
      var b = JSON.parse(raw);
      if (!b || typeof b.save !== 'string' || b.save.length < 10) return null;
      return b;
    } catch (e) { return null; }
  }
  function countBoughtUpgrades() {
    try { var n = 0, U = G.Upgrades; for (var k in U) { if (U[k] && U[k].bought) n++; } return n; } catch (e) { return -1; }
  }
  function snapshotInfo() {
    return { cookies: G.cookies, cookiesEarned: G.cookiesEarned, ach: G.AchievementsOwned, upg: countBoughtUpgrades(), bld: G.BuildingsOwned, name: G.bakeryName, goldenClicks: G.goldenClicks };
  }

  // Flush the game's real save to localStorage[Game.SaveTo], then copy those
  // exact bytes into our own localStorage key.
  function takeBackup(auto) {
    G.WriteSave();
    var bk = win.localStorage.getItem(G.SaveTo);
    if (!bk || bk.length < 10) throw new Error('could not read the game save from localStorage.');
    var meta = { at: Date.now(), len: bk.length, auto: !!auto, verified: win.localStorage.getItem(G.SaveTo) === bk, info: snapshotInfo(), save: bk };
    win.localStorage.setItem(CFG.backupKey, JSON.stringify(meta));
    return meta;
  }

  function restoreBackup() {
    var b = readBackup();
    if (!b) { toast('No backup found - click Save Backup first.', 'warn', 3200); return false; }
    var ok = false;
    try { ok = G.ImportSaveCode(b.save); }
    catch (e) { toast('Restore failed: ' + errMsg(e), 'bad', 4500); return false; }
    if (!ok) { toast('Restore failed - the game rejected the backup save.', 'bad', 4500); return false; }
    var wrote = false;
    try { win.localStorage.setItem(G.SaveTo, b.save); wrote = true; } catch (e2) { }
    // CpS boost is a live menu multiplier, not part of the save: return it to x1
    // so the restored save behaves exactly as it did when it was backed up.
    if (state.cpsMult !== 1) {
      state.cpsMult = 1;
      saveSettings();
      try { G.recalculateGains = 1; G.CalculateGains(); } catch (e3) { }
    }
    state.lastGoldenSpawn = nowReal();
    state.goldenClaimed = 0;
    state.goldenSpawned = 0;
    var eq = false;
    try { eq = win.localStorage.getItem(G.SaveTo) === b.save; } catch (e4) { }
    state.restoreNote = (wrote && eq) ? 'Restored ' + clockStr(Date.now()) + ': localStorage save is byte-identical to the backup.' : 'Restored, but the localStorage check failed!';
    toast(eq ? 'Backup restored - original progress is back.' : 'Restore wrote the save, but the byte check failed.', eq ? 'ok' : 'warn', 3800);
    refreshUI();
    return eq;
  }

  function unlockEverything() {
    var auto = false;
    try {
      if (!readBackup()) { takeBackup(true); auto = true; }
      G.RuinTheFun();
      state.restoreNote = '';
      var info = snapshotInfo();
      toast('RuinTheFun applied: all upgrades + achievements, 1e30 cookies, max specials (' + info.upg + ' upgrades, ' + info.ach + ' achievements). ' + (auto ? 'Auto-backup taken first - ' : 'Existing backup kept - ') + 'Restore Backup to revert.', 'ok', 5200);
      refreshUI();
      return true;
    } catch (e) { toast('Unlock Everything failed: ' + errMsg(e), 'bad', 4500); return false; }
  }

  /* ========================================================================
   *  2. UI  (same panel ids/UX as the other Game Hack Menu panels)
   * ====================================================================== */
  var ui = {};
  function q(id) { return doc.getElementById(id); }

  var CSS = [
    '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
    '#glc-root *{box-sizing:border-box}',
    '#glc-panel{position:absolute;pointer-events:auto;top:42px;right:14px;width:304px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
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
    '.glc-body{padding:10px 11px 11px;display:flex;flex-direction:column;gap:9px;max-height:calc(100vh - 66px);overflow-y:auto}',
    '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(140,255,58,.12);border-radius:11px;padding:9px 10px 10px;display:flex;flex-direction:column;gap:8px}',
    '.glc-sec-title{font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#96b89c;display:flex;justify-content:space-between;align-items:center}',
    '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.glc-row2{display:flex;gap:6px}',
    '.glc-row2 .glc-btn{flex:1;min-width:0}',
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
    '.glc-chips button.glc-on{background:rgba(140,255,58,.24);border-color:rgba(140,255,58,.65);color:#eaffd8}',
    '.glc-btn{width:100%;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:9px;padding:8px 10px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
    '.glc-btn:hover{background:rgba(255,255,255,.12)}',
    '.glc-btn:disabled{opacity:.5;cursor:default}',
    '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(140,255,58,.26),rgba(127,231,255,.20));border-color:rgba(140,255,58,.5)}',
    '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(140,255,58,.38),rgba(127,231,255,.3))}',
    '.glc-input{flex:1;min-width:0;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.16);border-radius:8px;color:#eef6ff;padding:7px 8px;font-size:12px;font-family:inherit;outline:none}',
    '.glc-input:focus{border-color:rgba(140,255,58,.6)}',
    '.glc-input::placeholder{color:#7d94a8}',
    '.glc-btn.glc-compact{padding:7px 8px}',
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
    '      <div class="glc-sec-title">Golden Cookies</div>',
    '      <div class="glc-row"><span class="glc-row-label">Auto Golden Cookies<small>claim any golden cookie + spawn one every 8 s</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '      <button type="button" class="glc-btn" id="glc-golden">Spawn Golden Cookie</button>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp <span style="font-weight:600;letter-spacing:0;text-transform:none;opacity:.8">game ticks</span></div>',
    '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips" id="glc-speed-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Cookies <span class="glc-val" id="glc-cps-val">&times;1 CpS</span></div>',
    '      <div class="glc-row2"><button type="button" class="glc-btn glc-compact" id="glc-add-1m">+1 Million</button><button type="button" class="glc-btn glc-compact" id="glc-add-1b">+1 Billion</button></div>',
    '      <div class="glc-row2"><input type="text" class="glc-input" id="glc-add-custom-val" inputmode="decimal" placeholder="custom amount" autocomplete="off" spellcheck="false"><button type="button" class="glc-btn glc-compact" id="glc-add-custom" style="flex:0 0 70px">Add</button></div>',
    '      <div class="glc-chips" id="glc-cps-chips"><button type="button" data-cps="1">&times;1 normal</button><button type="button" data-cps="10">&times;10 CpS</button><button type="button" data-cps="100">&times;100 CpS</button></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Click Power</div>',
    '      <div class="glc-row"><span class="glc-row-label">Mega Click &times;100<small>each big-cookie click earns 100&times; its value</small></span><input type="checkbox" class="glc-switch" id="glc-click"></div>',
    '      <div class="glc-status" id="glc-click-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Save &amp; Progress</div>',
    '      <div class="glc-row2"><button type="button" class="glc-btn glc-primary glc-compact" id="glc-backup">Save Backup</button><button type="button" class="glc-btn glc-compact" id="glc-restore">Restore Backup</button></div>',
    '      <button type="button" class="glc-btn" id="glc-unlock">Unlock Everything (RuinTheFun)</button>',
    '      <div class="glc-status" id="glc-save-status"></div>',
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
    ui.root = root;
    ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val');
    ui.click = q('glc-click'); ui.clickStatus = q('glc-click-status');
    ui.saveStatus = q('glc-save-status');
    ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn');

    ui.god.checked = !!state.god;
    ui.speed.value = String(state.speed);
    ui.click.checked = !!state.megaClick;

    ui.god.addEventListener('change', function () {
      state.god = !!ui.god.checked;
      if (state.god) state.lastGoldenSpawn = 0; // spawn promptly when switched on
      saveSettings(); refreshUI(); ui.god.blur();
      if (state.god) toast('Auto Golden Cookies ON - claiming goldens and spawning one every 8 s.', 'ok', 2800);
      else toast('Auto Golden Cookies OFF - golden cookies now wait for your click.', 'warn', 2800);
    });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('#glc-speed-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    Array.prototype.forEach.call(root.querySelectorAll('#glc-cps-chips button'), function (b) {
      b.addEventListener('click', function () { setCpsMult(parseInt(b.getAttribute('data-cps'), 10)); b.blur(); });
    });
    ui.click.addEventListener('change', function () {
      state.megaClick = !!ui.click.checked;
      state.megaClickErr = '';
      saveSettings(); refreshUI(); ui.click.blur();
      if (state.megaClick) toast('Mega Click ON - each big-cookie click earns ' + MEGA_MULT + 'x (' + fmtNum((G.computedMouseCps || 1) * MEGA_MULT) + ' per click).', 'ok', 2800);
      else toast('Mega Click OFF - normal clicks.', 'warn', 2400);
    });
    q('glc-golden').addEventListener('click', function (e) { spawnGolden(); e.currentTarget.blur(); });
    q('glc-add-1m').addEventListener('click', function (e) { addCookies(1e6, '1,000,000'); e.currentTarget.blur(); });
    q('glc-add-1b').addEventListener('click', function (e) { addCookies(1e9, '1,000,000,000'); e.currentTarget.blur(); });
    function addCustom() {
      var raw = String(q('glc-add-custom-val').value || '').replace(/[,_\s]/g, '');
      var n = Number(raw);
      if (!raw || !isFinite(n) || n <= 0) { toast('Type a positive number first (e.g. 5000000000).', 'warn', 3000); return; }
      if (addCookies(n, fmtNum(n))) q('glc-add-custom-val').value = '';
    }
    q('glc-add-custom').addEventListener('click', function (e) { addCustom(); e.currentTarget.blur(); });
    q('glc-add-custom-val').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addCustom(); e.currentTarget.blur(); } });
    q('glc-backup').addEventListener('click', function (e) {
      e.currentTarget.blur();
      try {
        var m = takeBackup(false);
        state.restoreNote = '';
        toast('Backup saved: ' + fmtNum(m.len) + ' save chars, ' + fmtNum(m.info.cookies) + ' cookies, ' + m.info.upg + ' upgrades, ' + m.info.ach + ' achievements.', 'ok', 3400);
        refreshUI();
      } catch (eB) { toast('Backup failed: ' + errMsg(eB), 'bad', 4500); }
    });
    q('glc-restore').addEventListener('click', function (e) { restoreBackup(); e.currentTarget.blur(); });
    q('glc-unlock').addEventListener('click', function (e) { unlockEverything(); e.currentTarget.blur(); });
    q('glc-reload').addEventListener('click', function (e) {
      e.currentTarget.blur();
      toast('Reloading page - F5 comes back vanilla.', 'ok', 1500);
      win.setTimeout(function () { try { win.location.reload(); } catch (eR) { win.location.href = win.location.href; } }, 120);
    });
    ui.minbtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var m = ui.panel.classList.toggle('glc-min');
      ui.minbtn.innerHTML = m ? '+' : '&#8211;';
      ui.minbtn.blur();
    });
    ['keydown', 'keyup', 'keypress'].forEach(function (t) {
      root.addEventListener(t, function (e) { if (e.target && e.target.id === 'glc-speed') return; e.stopPropagation(); }, true);
    });
    // drag by header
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
      x = Math.max(-drag.w + 80, Math.min(maxX, x));
      y = Math.max(0, Math.min(maxY, y));
      ui.panel.style.left = x + 'px'; ui.panel.style.top = y + 'px'; ui.panel.style.right = 'auto';
    });
    function endDrag() { drag = null; }
    head.addEventListener('pointerup', endDrag);
    head.addEventListener('pointercancel', endDrag);
  }

  /* ---------------- status + refresh ---------------- */
  function goldenStatus() {
    if (!state.god) return { text: 'Off - golden cookies stay on screen until you click them.', cls: '' };
    var t = 'ACTIVE - claims golden cookies and spawns one every 8 s (claimed ' + state.goldenClaimed + ', auto-spawned ' + state.goldenSpawned + ').';
    if (state.goldenErr) { t += ' Last error: ' + state.goldenErr; return { text: t, cls: 'glc-bad' }; }
    return { text: t, cls: 'glc-ok' };
  }
  function clickStatus() {
    var per = fmtNum((typeof G.computedMouseCps === 'number' ? G.computedMouseCps : 1) * (state.megaClick ? MEGA_MULT : 1));
    if (state.megaClickErr) return { text: 'Error while boosting a click: ' + state.megaClickErr, cls: 'glc-bad' };
    if (!state.megaClick) return { text: 'Off - normal clicks (' + per + ' per click).', cls: '' };
    return { text: 'ACTIVE - each click earns ' + per + ' cookies (x' + MEGA_MULT + '). Clicks boosted: ' + state.megaClicks + '.', cls: 'glc-ok' };
  }
  function saveStatus() {
    var b = readBackup();
    var s;
    if (!b) s = 'No backup yet - Save Backup snapshots your real save before cheats.';
    else {
      var info = b.info || {};
      s = (b.auto ? 'Auto-backup ' : 'Backup ') + clockStr(b.at) + ' - ' + fmtNum(b.len) + ' chars, ' + fmtNum(info.cookies) + ' cookies, ' + (info.upg != null ? info.upg : '?') + ' upgrades, ' + (info.ach != null ? info.ach : '?') + ' achievements.';
      if (state.restoreNote) s = state.restoreNote + ' ' + s;
    }
    return s;
  }
  function refreshUI() {
    if (!ui.root) return;
    var st = { text: '', cls: '' };
    try { st = goldenStatus(); } catch (e) { st = { text: 'status error: ' + errMsg(e), cls: 'glc-bad' }; }
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (doc.activeElement !== ui.god) ui.god.checked = !!state.god;

    var sv = state.speed.toFixed(2) + '\u00d7';
    if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
    if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
    Array.prototype.forEach.call(ui.root.querySelectorAll('#glc-speed-chips button'), function (b) {
      var on = Math.abs(parseFloat(b.getAttribute('data-speed')) - state.speed) < 0.001;
      if (b.classList.contains('glc-on') !== on) b.classList.toggle('glc-on', on);
    });
    var cpsLabel = '\u00d7' + state.cpsMult + ' CpS';
    var cpsVal = q('glc-cps-val'); if (cpsVal && cpsVal.textContent !== cpsLabel) cpsVal.textContent = cpsLabel;
    Array.prototype.forEach.call(ui.root.querySelectorAll('#glc-cps-chips button'), function (b) {
      var on = parseInt(b.getAttribute('data-cps'), 10) === state.cpsMult;
      if (b.classList.contains('glc-on') !== on) b.classList.toggle('glc-on', on);
    });

    if (doc.activeElement !== ui.click) ui.click.checked = !!state.megaClick;
    var cst = { text: '', cls: '' };
    try { cst = clickStatus(); } catch (eC) { cst = { text: 'status error: ' + errMsg(eC), cls: 'glc-bad' }; }
    if (ui.clickStatus.textContent !== cst.text) ui.clickStatus.textContent = cst.text;
    var ccls = 'glc-status ' + (cst.cls || '');
    if (ui.clickStatus.className !== ccls) ui.clickStatus.className = ccls;

    var sst = '';
    try { sst = saveStatus(); } catch (eS) { sst = 'save status error: ' + errMsg(eS); }
    if (ui.saveStatus.textContent !== sst) ui.saveStatus.textContent = sst;

    var boostNote = state.cpsMult !== 1 ? ' (x' + state.cpsMult + ' boost)' : '';
    var foot = 'speed ' + sv + ' \u00b7 ' + fmtNum(G.cookies) + ' cookies \u00b7 ' + fmtNum(G.cookiesPs) + ' CpS' + boostNote + ' \u00b7 F5 = vanilla';
    if (ui.foot.textContent !== foot) ui.foot.textContent = foot;

    if (state.toast && nowReal() > state.toastUntil) state.toast = '';
    var tm = state.toast || '';
    if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
    var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
    if (ui.toast.className !== tcls) ui.toast.className = tcls;
  }

  function tick() {
    try { goldenTick(); } catch (e) { }
    refreshUI();
  }

  win.__GLC = state;
  state._diag = {
    tick: tick, refreshUI: refreshUI, toast: toast, goldenTick: goldenTick, spawnGolden: spawnGolden,
    addCookies: addCookies, setCpsMult: setCpsMult, setSpeed: setSpeed, takeBackup: takeBackup,
    restoreBackup: restoreBackup, unlockEverything: unlockEverything, readBackup: readBackup,
    CFG: CFG, realNow: nowReal
  };

  try { installHooks(); state.installed = true; } catch (e7) { console.error('[GLC] hook install failed', e7); }
  try { buildUI(); } catch (e8) { console.error('[GLC] panel build failed', e8); }
  refreshUI();
  win.setInterval(tick, 100);
  tick();
})();
