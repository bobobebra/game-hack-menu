/*
 * ============================================================================
 *  TUNNEL RUSH — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://poki.com/en/g/tunnel-rush  (Tunnel Rush by Deer Cat Games,
 *  MarketJS/Babylon.js HTML5 build, leaf *.gdn.poki.com frame)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open https://poki.com/en/g/tunnel-rush and dismiss the privacy dialog
 *       (AGREE) if it appears.
 *    2. The game runs in a CROSS-ORIGIN iframe (*.gdn.poki.com/.../index.html).
 *       In Chrome DevTools: Console tab -> click the context dropdown
 *       (top-left, shows "top") and pick the *.gdn.poki.com index.html frame.
 *       Paste this whole file there and press Enter. (If you paste it on the
 *       top page, the snippet just alerts with these instructions.)
 *    3. The loader navigates the game frame to a self-contained copy of the
 *       same game (same origin, built from the frame's own HTML/main.js with a
 *       tiny game-instance hook, the menu runtime and a no-ad Poki SDK stub)
 *       and puts the cheat panel in the top-right corner. F5 on the poki.com
 *       page loads the original game = vanilla.
 *
 *  CHEATS
 *    - God Mode (No Crashes): obstacles no longer crash you. The live player
 *      object's OnCrashed handler is replaced while ON, so hitting a wall or
 *      block does nothing (you ride straight through it) and the hit counter
 *      goes up. OFF restores the original handler: crashes end the run again.
 *    - Time Warp: 0.25x - 3.00x game speed, live. The menu's wrapper runs the
 *      game's own frame update 0..N times per rendered frame (1x = exactly
 *      the original single call), so speed is exact at any frame rate.
 *    - Unlock All Levels + Restore Original Save: writes the game's own
 *      SaveData (highest level 100, 3 stars on every level) through the
 *      game's setters, with an automatic backup; Restore puts the original
 *      save back.
 *    - Skip to Next Level: the game's own MoveToNextLevel (in a run).
 *    - Restart Level: the game's own start-game reset; keeps the panel and
 *      your settings.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: Poki Tunnel Rush (main.js 1,154,444 B, Babylon.js 4.0.3,
 *  Howler audio, save key "SaveData"). A different build is reported as not
 *  recognised instead of faking success.
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://poki.com/en/g/tunnel-rush';
  var LEAF_RE = /\.gdn\.poki\.com\/.+\/index\.html/i;
  var WRONG_PAGE_MSG = 'Tunnel Rush cheat menu:\n\n' +
    'The game runs in a cross-origin frame, so paste this snippet INSIDE the game frame.\n\n' +
    'On poki.com/en/g/tunnel-rush: dismiss the privacy dialog (AGREE), open DevTools -> Console, ' +
    'click the context dropdown (top-left, usually says "top") and choose the frame on *.gdn.poki.com ' +
    '(it runs index.html). Paste the snippet again there.\n\n' +
    'Nothing was changed on this page. F5 loads vanilla.';

  var win = window, doc = document;

  // Already installed in this window? Just bring the panel back.
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel');
      if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] Tunnel Rush cheat menu already installed.');
      return;
    }
  } catch (e0) { }

  if (!LEAF_RE.test(location.href)) {
    try { alert(WRONG_PAGE_MSG); } catch (e) { }
    return;
  }
  if (win.__GLC_TR_BOOTING__) return;
  win.__GLC_TR_BOOTING__ = true;

  // --------------------------------------------------------------------------
  //  Runtime: this function's source is injected into the rewritten game
  //  frame (before main.js runs). It must be completely self-contained.
  // --------------------------------------------------------------------------
  function glcRuntime() {
    'use strict';
    var CFG = {
      gameName: 'TUNNEL RUSH',
      storageKey: '__glc_tr_settings_v1',
      backupKey: '__glc_tr_backup_v1',
      saveKey: 'SaveData'
    };
    var win = window, doc = document;
    if (win.__GLC && win.__GLC._diag) return;
    try { console.log('[GLC] Tunnel Rush runtime active'); } catch (eLog) { }

    var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
    var state = {
      god: true, speed: 1, hits: 0, installed: false, toast: '', toastType: '', toastUntil: 0
    };
    try {
      var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
      if (typeof saved.god === 'boolean') state.god = saved.god;
      if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
    } catch (e1) { }
    function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { } }
    function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3500); refreshUI(); }

    function getGame() {
      var g = win.__TR_GAME__;
      return (g && typeof g === 'object' && g.player1 && g.levelManager) ? g : null;
    }

    /* ======================================================================
     *  1. PER-GAME HOOKS  (God Mode, Time Warp, Restart, Skip, Save editor)
     * ==================================================================== */

    // God Mode: replace the live players' OnCrashed handlers with a no-op so
    // the raycast hit never sets crashed / never triggers GameOver.
    function applyGod() {
      var g = getGame(); if (!g) return;
      var players = [g.player1, g.player2];
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        if (!p || typeof p.OnCrashed !== 'function') continue;
        if (state.god) {
          if (!p.__glcGod) {
            p.__glcOrigOnCrashed = p.OnCrashed;
            p.OnCrashed = function () { state.hits++; };
            p.__glcGod = true;
          }
          // Safety net: if a crash slipped through while Playing, revive in place.
          try {
            if (p.crashed && g.state === 1) { p.Revive(); state.hits++; }
          } catch (e) { }
        } else if (p.__glcGod) {
          p.OnCrashed = p.__glcOrigOnCrashed;
          p.__glcGod = false;
        }
      }
    }

    // Time Warp: wrap the game's own Update so the multiplier is exact:
    // each rendered frame advances the simulation floor(acc + speed) times.
    function applyUpdateHook() {
      var g = getGame(); if (!g) return;
      if (g.__glcUpdateHooked) {
        if (state.speed === 1) g.__glcUpdateAcc = 0;
        return;
      }
      var orig = g.Update;
      if (typeof orig !== 'function') return;
      var bound = orig.bind(g);
      g.__glcOrigUpdate = bound;
      g.__glcUpdateAcc = 0;
      g.Update = function () {
        var s = state.speed;
        if (!(s >= 0.1 && s <= 5)) s = 1;
        g.__glcUpdateAcc += s;
        var n = Math.floor(g.__glcUpdateAcc + 1e-6);
        g.__glcUpdateAcc -= n;
        if (g.__glcUpdateAcc < 0) g.__glcUpdateAcc = 0;
        if (n < 1) return;
        for (var i = 0; i < n; i++) {
          try { bound(); } catch (e) { console.error('[GLC] game update failed', e); break; }
        }
      };
      g.__glcUpdateHooked = true;
    }

    function hookTick() {
      var g = getGame(); if (!g) return;
      applyUpdateHook();
      applyGod();
    }

    function restartLevel() {
      var g = getGame();
      if (!g) { toast('Tunnel Rush is still loading...', 'warn', 2500); return; }
      try {
        g.OnStartGamePressed();
        toast('Level restarted.', 'ok', 2500);
      } catch (e) { toast('Restart failed: ' + ((e && e.message) || e), 'bad', 4000); }
    }

    function skipLevel() {
      var g = getGame();
      if (!g) { toast('Tunnel Rush is still loading...', 'warn', 2500); return; }
      if (g.state !== 1) { toast('Skip works during a run - start Classic Mode first.', 'warn', 3000); return; }
      try {
        g.MoveToNextLevel();
        toast('Skipped to level ' + g.currentLevel + '.', 'ok', 2500);
      } catch (e) { toast('Skip failed: ' + ((e && e.message) || e), 'bad', 4000); }
    }

    // Save editor: uses the game's own HighestLevel/SetHighestLevel/GetScore/
    // SetScore/SaveProgress so the save stays in the game's own format.
    function unlockAll() {
      var g = getGame();
      if (!g || !g.saveData) { toast('Tunnel Rush is still loading...', 'warn', 2500); return; }
      try {
        if (!win.localStorage.getItem(CFG.backupKey)) {
          var raw = win.localStorage.getItem(CFG.saveKey);
          win.localStorage.setItem(CFG.backupKey, JSON.stringify({ save: raw, savedAt: Date.now() }));
        }
        g.SetHighestLevel(100);
        for (var lv = 1; lv <= 100; lv++) { if (g.GetScore(lv) < 3) g.SetScore(lv, 3); }
        if (g.state !== 1) g.currentLevel = g.HighestLevel();
        toast('All 100 levels unlocked (3 stars each) - open LEVELS to pick any level.', 'ok', 4500);
      } catch (e) { toast('Unlock failed: ' + ((e && e.message) || e), 'bad', 4000); }
    }

    function saveStatus() {
      var g = getGame();
      if (!g || !g.saveData) return 'Save: waiting for game...';
      var best = g.HighestLevel ? g.HighestLevel() : g.saveData.maxLevel;
      var stars = 0; try { for (var lv = 1; lv <= 100; lv++) { if (g.GetScore(lv) > 0) stars++; } } catch (e) { }
      return 'Save: highest level ' + best + ' \u00b7 ' + stars + '/100 levels with stars' + (win.localStorage.getItem(CFG.backupKey) ? ' \u00b7 backup stored' : '');
    }

    function restoreSave() {
      var g = getGame();
      var bk = null;
      try { bk = JSON.parse(win.localStorage.getItem(CFG.backupKey) || 'null'); } catch (e) { }
      if (!bk) { toast('No backup yet - use Unlock All Levels first.', 'warn', 3000); return; }
      try {
        if (bk.save === null || typeof bk.save === 'undefined') win.localStorage.removeItem(CFG.saveKey);
        else win.localStorage.setItem(CFG.saveKey, bk.save);
        if (g && g.saveData) {
          var obj = bk.save ? JSON.parse(bk.save) : { maxLevel: 1, audioEnable: true, difficulty: 1, scores: [] };
          g.saveData.maxLevel = typeof obj.maxLevel === 'number' ? obj.maxLevel : 1;
          g.saveData.audioEnable = typeof obj.audioEnable === 'boolean' ? obj.audioEnable : true;
          g.saveData.difficulty = typeof obj.difficulty === 'number' ? obj.difficulty : 1;
          g.saveData.scores = obj.scores || [];
          if (g.state !== 1) g.currentLevel = g.saveData.maxLevel;
        }
        toast('Original save restored.', 'ok', 3000);
      } catch (e) { toast('Restore failed: ' + ((e && e.message) || e), 'bad', 4000); }
    }

    function applyAll() {
      try { hookTick(); } catch (e) { }
      refreshUI();
    }

    /* ======================================================================
     *  2. UI  (panel, same ids/UX as the other Game Hack Menu panels)
     * ==================================================================== */
    var ui = {};
    function q(id) { return doc.getElementById(id); }

    var CSS = [
      '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
      '#glc-root *{box-sizing:border-box}',
      '#glc-panel{position:absolute;pointer-events:auto;top:12px;right:12px;width:300px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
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
      '.glc-body{padding:10px 11px 11px;display:flex;flex-direction:column;gap:9px;max-height:calc(100vh - 76px);overflow-y:auto}',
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
      '      <div class="glc-row"><span class="glc-row-label">God Mode<small>obstacles cannot crash you</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
      '      <div class="glc-status" id="glc-god-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Time Warp</div>',
      '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
      '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
      '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Save Editor</div>',
      '      <button type="button" class="glc-btn glc-primary" id="glc-unlock">Unlock All Levels (3 Stars Each)</button>',
      '      <button type="button" class="glc-btn" id="glc-restore">Restore Original Save</button>',
      '      <div class="glc-status" id="glc-save-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Extras</div>',
      '      <button type="button" class="glc-btn" id="glc-skip">Skip to Next Level</button>',
      '      <button type="button" class="glc-btn" id="glc-reload">Restart Level (keep cheats)</button>',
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
      ui.saveStatus = q('glc-save-status'); ui.unlock = q('glc-unlock'); ui.restore = q('glc-restore'); ui.skip = q('glc-skip'); ui.reload = q('glc-reload');
      ui.god.checked = !!state.god; ui.speed.value = String(state.speed);
      ui.god.addEventListener('change', function () {
        state.god = !!ui.god.checked; saveSettings(); applyAll(); ui.god.blur();
        if (state.god) toast('God Mode ON - obstacles cannot crash you.', 'ok', 2200);
        else toast('God Mode OFF - crashes are back.', 'warn', 2200);
      });
      ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
      ui.speed.addEventListener('change', function () { ui.speed.blur(); });
      Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
        b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
      });
      ui.unlock.addEventListener('click', function () { unlockAll(); ui.unlock.blur(); });
      ui.restore.addEventListener('click', function () { restoreSave(); ui.restore.blur(); });
      ui.skip.addEventListener('click', function () { skipLevel(); ui.skip.blur(); });
      ui.reload.addEventListener('click', function () { restartLevel(); ui.reload.blur(); });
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

    function gameStatus() {
      var g = getGame();
      if (!g) return { text: 'Starting Tunnel Rush...', cls: '' };
      if (!state.god) return { text: 'Off - obstacles crash you like normal.', cls: '' };
      if (g.state === 0) return { text: 'Armed - waiting for a run... (press Classic Mode)', cls: 'glc-ok' };
      return { text: 'ACTIVE - obstacles cannot crash you. Hits absorbed: ' + state.hits + '.', cls: 'glc-ok' };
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
      var ss = ''; try { ss = saveStatus(); } catch (e2) { }
      if (ui.saveStatus && ui.saveStatus.textContent !== ss) ui.saveStatus.textContent = ss;
      var g = getGame();
      var extra = 'level ' + (g ? g.currentLevel : '-') + ' \u00b7 hits ' + state.hits;
      var foot = 'clock ' + sv + ' \u00b7 ' + extra + ' \u00b7 F5 = vanilla';
      if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
      if (state.toast && nowReal() > state.toastUntil) state.toast = '';
      var tm = state.toast || '';
      if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
      var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
      if (ui.toast.className !== tcls) ui.toast.className = tcls;
    }

    function tick() { try { hookTick(); } catch (e) { } refreshUI(); }

    win.__GLC = state;
    state._diag = {
      applyAll: applyAll, tick: tick, toast: toast, getGame: getGame,
      restartLevel: restartLevel, skipLevel: skipLevel, unlockAll: unlockAll, restoreSave: restoreSave,
      saveStatus: saveStatus
    };

    try { buildUI(); } catch (e9) { console.error('[GLC] panel build failed', e9); }

    // Wait for the rewritten game to expose its instance (set at the end of main.js).
    var waitIv = win.setInterval(function () {
      var g = getGame();
      if (!g) return;
      win.clearInterval(waitIv);
      try { hookTick(); } catch (e) { }
      state.installed = true;
      refreshUI();
    }, 60);
    win.setInterval(tick, 100);
    refreshUI();
  }

  // --------------------------------------------------------------------------
  //  Loader: fetch this frame's HTML + main.js, patch in the game-instance
  //  hook + runtime, stop the old loop/audio and rewrite the frame.
  // --------------------------------------------------------------------------
  var mainSrc = null;
  for (var i = 0; i < doc.scripts.length; i++) {
    var sc = doc.scripts[i];
    if (sc.src && /\/main\.js(\?|$)/.test(sc.src)) mainSrc = sc.src;
  }
  if (!mainSrc) {
    win.__GLC_TR_BOOTING__ = false;
    try { alert('Tunnel Rush cheat menu:\n\nCould not find the game script (main.js) on this frame. Open ' + GAME_URL + ' and paste inside the game frame.'); } catch (e) { }
    return;
  }

  Promise.all([
    fetch(location.href, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('page fetch ' + r.status); return r.text(); }),
    fetch(mainSrc, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('main.js fetch ' + r.status); return r.text(); })
  ]).then(function (res) {
    var html = res[0], mainTxt = res[1];
    if (mainTxt.indexOf('Ua=new Ba;') === -1) throw new Error('unrecognised Tunnel Rush build (game instance hook not found in main.js)');
    if (mainTxt.indexOf('</scr' + 'ipt') !== -1) throw new Error('unexpected script terminator in main.js');
    var patched = mainTxt.replace('Ua=new Ba;', 'Ua=new Ba;window.__TR_GAME__=Ua;');
    var base = new URL('.', location.href).href;

    // Same-origin self-contained copy: <base> keeps textures/audio working,
    // the Poki SDK is replaced by a tiny no-ad stub, main.js is inlined with
    // the one-line instance hook, and the menu runtime runs just before it.
    var out = html.replace('<head>', function () { return '<head><base href="' + base + '">'; });
    if (out === html) out = '<base href="' + base + '">' + html;
    var stub = '<script>(function(){window.PokiSDK={init:function(){return Promise.resolve();},setDebug:function(){},gameLoadingStart:function(){},gameLoadingProgress:function(){},gameLoadingFinished:function(){},gameplayStart:function(){},gameplayStop:function(){},commercialBreak:function(){return Promise.resolve();},rewardedBreak:function(){return Promise.resolve(true);},displayAd:function(){},destroyAd:function(){},happyTime:function(){}};})();<\/script>';
    out = out.replace(/<script[^>]*src="[^"]*poki-sdk[^"]*"[^>]*><\/script>/gi, function () { return stub; });
    var runtimeSrc = '(' + glcRuntime.toString() + ')();';
    var inject = '<script>' + runtimeSrc.replace(/<\/script/gi, '<\\/script') + '<\/script><script>' + patched + '<\/script>';
    var scriptTag = '<script src="main.js"><\/script>';
    if (out.indexOf(scriptTag) !== -1) out = out.replace(scriptTag, function () { return inject; });
    else if (out.indexOf('src="main.js"') !== -1) out = out.replace('src="main.js"', 'data-glc-main="1"').replace('</body>', function () { return inject + '</body>'; });
    else throw new Error('could not find main.js script tag in this build');

    var blobUrl = URL.createObjectURL(new Blob([out], { type: 'text/html' }));
    // Navigate the game frame to the self-contained copy. This tears down the
    // original page's SDK, audio, loop and listeners for good.
    location.replace(blobUrl);
  }).catch(function (err) {
    win.__GLC_TR_BOOTING__ = false;
    console.error('[GLC] Tunnel Rush loader failed', err);
    try { alert('Tunnel Rush cheat menu could not start: ' + ((err && err.message) || err) + '\n\nThe game was left untouched. F5 loads vanilla.'); } catch (e) { }
  });
})();
