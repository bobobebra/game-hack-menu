/*
 * ============================================================================
 *  BASKETBALL STARS — LOCAL HELPER MENU
 *  Single-file paste-in console snippet for the Poki browser build
 *  (game file title: "Basketball Legends", Phaser 2.6 + Nape, build 1.3.1p).
 *
 *  Host: https://poki.com/en/g/basketball-stars
 *  The game runs in a CROSS-ORIGIN frame:
 *    https://poki.com/en/g/basketball-stars                      (portal)
 *      -> https://games.poki.com/458768/basketballstars          (wrapper)
 *        -> https://<id>.gdn.poki.com/<game>/index.html          (game frame)
 *
 *  HOW TO USE:
 *    1. Open https://poki.com/en/g/basketball-stars and let the game load.
 *    2. DevTools -> Console -> context dropdown -> choose the frame whose URL
 *       ends in gdn.poki.com (index.html, title "Basketball Legends").
 *    3. Paste this whole file there and press Enter.
 *    4. The loader fetches the page + game bundle, exposes the game's
 *       MainGameCore / Inventory singletons, rewrites this frame in place
 *       (same URL/origin, no navigation) and puts the panel top-right.
 *       "Reload Game (vanilla)" (or F5 on the Poki page) returns to the
 *       original game; paste again to reinstall.
 *
 *  LOCAL-ONLY HELPER (the Poki browser build is local 1v1 vs CPU / local 2P,
 *  not online multiplayer; this menu only edits the current match in memory):
 *    - Helper Mode: main ON/OFF switch. OFF stops overriding game speed and
 *      releases the clock freeze immediately (normal game behaviour).
 *    - Game speed 0.5x-3x: local simulation speed via the game's own
 *      core.timeScale (the multiplier its slow-motion effect uses: physics,
 *      AI and animations). The countdown clock keeps real time; 1x = normal.
 *    - Freeze clock: holds the match countdown clock at its current value;
 *      turning it off (or Helper Mode off) lets time run again.
 *    - Score buttons: add +1/+2/+3 to Player 1 or Player 2 of the current
 *      local match and refresh the in-game scoreboard; reset score sets 0-0.
 *    - Save Data: backup / restore the game's own localStorage save keys
 *      (bb_poki, bb_pokih, bb_sfx_sv, bb_sfx_svh ...). Restore applies on reload.
 *    - Reload Game: returns the frame to the original gdn.poki.com game (vanilla).
 *
 *  Nothing is sent anywhere; no online scores, accounts or store are touched.
 *  Status: see BUILD.md / evidence/report.json next to this file for live
 *  verification results and caveats.
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_URL = 'https://poki.com/en/g/basketball-stars';
  var FRAME_RE = /^(?:https:\/\/[a-z0-9-]+\.gdn\.poki\.com\/[^?#]*\/index\.html|blob:https:\/\/[a-z0-9-]+\.gdn\.poki\.com\/)/i;
  var WRONG_MSG = 'Basketball Stars local helper:\n\n' +
    'The game runs in a CROSS-ORIGIN frame from this page.\n\n' +
    '1. Open ' + GAME_URL + ' and let the game load.\n' +
    '2. Open DevTools -> Console, click the context dropdown (top-left, usually "top") and pick the frame ending in gdn.poki.com (Basketball Legends, index.html).\n' +
    '3. Paste this snippet again INSIDE that game frame.\n\n' +
    'The wrapper is games.poki.com/458768/basketballstars (also cross-origin). Nothing was changed on this page. F5 loads vanilla.';

  var win = window, doc = document;

  // Wrong-page guard: only operate inside the gdn.poki.com game frame (or the
  // blob frame this loader creates from it).
  if (!FRAME_RE.test(win.location.href)) {
    try { alert(WRONG_MSG); } catch (eA) { }
    try { console.warn('[GLC] Basketball Stars: paste inside the gdn.poki.com game frame (index.html).'); } catch (eW) { }
    return;
  }

  // Already installed? Just bring the panel back.
  try {
    if (win.__GLC && win.__GLC._diag) {
      var p0 = doc.getElementById('glc-panel');
      if (p0) p0.classList.remove('glc-min');
      if (typeof win.__GLC._diag.toast === 'function') win.__GLC._diag.toast('Local helper already installed.', 'ok', 2000);
      console.log('[GLC] Basketball Stars local helper already installed.');
      return;
    }
  } catch (e0) { }

  if (win.__GLC_BS_BOOTING__) {
    try { console.log('[GLC] Basketball Stars helper loader is already running...'); } catch (eL0) { }
    return;
  }
  win.__GLC_BS_BOOTING__ = true;
  function setLoading(v) { try { win.__GLC_BS_BOOTING__ = v; } catch (e) { } }

  /* ========================================================================
   *  RUNTIME  (stringified and re-installed inside the rebuilt game frame)
   * ====================================================================== */
  function glcRuntime() {
    'use strict';
    var win = window, doc = document;

    if (win.__GLC && win.__GLC._diag) return;
    win.__GLC_BS_BOOTING__ = false;
    try { console.log('[GLC] Basketball Stars local helper runtime active'); } catch (eLog) { }

    var CFG = {
      gameName: 'BASKETBALL STARS',
      storageKey: '__glc_bs_settings_v1',
      backupKey: '__glc_bs_save_backup_v1',
      originKey: '__glc_bs_origin_v1'
    };
    var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;

    var state = {
      on: true, speed: 1, freezeClock: false,
      installed: false, toast: '', toastType: '', toastUntil: 0
    };
    try {
      var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
      if (typeof saved.on === 'boolean') state.on = saved.on;
      if (typeof saved.speed === 'number' && saved.speed >= 0.5 && saved.speed <= 3) state.speed = Math.round(saved.speed * 100) / 100;
      if (typeof saved.freezeClock === 'boolean') state.freezeClock = saved.freezeClock;
    } catch (e1) { }
    function saveSettings() {
      try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ on: state.on, speed: state.speed, freezeClock: state.freezeClock })); } catch (e) { }
    }
    function toast(msg, type, ms) {
      state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3000);
      refreshUI();
    }

    /* ----------------------------------------------------------------------
     *  1. GAME ACCESSORS (loader patched the bundle to expose the hooks)
     * -------------------------------------------------------------------- */
    function getHooks() { try { return win.__GLC_BS_HOOKS || null; } catch (e0) { return null; } }
    function getGame() {
      try {
        var gs = win.Phaser && win.Phaser.GAMES;
        if (!gs) return null;
        for (var i = gs.length - 1; i >= 0; i--) { if (gs[i] && gs[i].state) return gs[i]; }
        return null;
      } catch (e1) { return null; }
    }
    function getCore() {
      var h = getHooks();
      try { return (h && h.MainGameCore) ? h.MainGameCore.instance : null; } catch (e2) { return null; }
    }
    function getInv() {
      var h = getHooks();
      try { return (h && h.Inventory) ? h.Inventory.instance : null; } catch (e3) { return null; }
    }
    function stateKey() {
      var g = getGame();
      try { return (g && g.state) ? g.state.current : null; } catch (e4) { return null; }
    }
    function inMatch() { return stateKey() === 'gameplay'; }
    function getMatchScore() {
      var inv = getInv();
      try {
        var d = inv && inv.matchData;
        if (d && d.matchScore && d.matchScore.length >= 2) return d.matchScore;
      } catch (e5) { }
      return null;
    }

    /* ----------------------------------------------------------------------
     *  2. LOCAL HELPERS: game speed (core.timeScale), clock freeze, score
     * -------------------------------------------------------------------- */
    var speedHeld = false;
    function applySpeed() {
      var core = getCore();
      if (!core) { speedHeld = false; return; }
      if (state.on && state.speed !== 1) {
        if (core.timeScale !== state.speed) {
          try { core.timeScale = state.speed; } catch (eS) { }
        }
        speedHeld = true;
      } else if (speedHeld) {
        try { core.timeScale = 1; } catch (eS2) { }
        speedHeld = false;
      }
    }

    // Wrap the core's update once so a "frozen" clock stays exact: the game
    // still runs its normal step (AI, physics, HUD) but matchTime is restored
    // right after the step, so the countdown clock stays put. When the freeze
    // is off (or Helper Mode is off) the wrapper just forwards the call.
    var wrappedCore = null, origUpdate = null, frozenTime = null;
    function ensureFreezeHook() {
      var core = getCore();
      if (!core || wrappedCore === core) return;
      wrappedCore = core; origUpdate = core.update; frozenTime = null;
      if (typeof origUpdate !== 'function') return;
      try {
        core.update = function (dt) {
          var canFreeze = false;
          try {
            canFreeze = !!(state.on && state.freezeClock && inMatch() && this.isPlaying && !this.isPaused && !this.isLearning());
          } catch (eF) { }
          if (canFreeze) {
            var cur = this.matchTime;
            if (frozenTime === null) frozenTime = cur;
            origUpdate.call(this, dt);
            try { this.matchTime = frozenTime; } catch (eF2) { }
          } else {
            frozenTime = null;
            origUpdate.call(this, dt);
          }
        };
      } catch (eW) { }
    }

    function addScore(side, pts) {
      if (!state.on) return;
      if (!inMatch()) { toast('Start a match first to edit the score.', 'warn', 1800); return; }
      var core = getCore(), score = getMatchScore();
      if (!score || !core) return;
      var i = side ? 1 : 0;
      score[i] = Math.max(0, (Number(score[i]) || 0) + pts);
      try { if (core.infoPanel && typeof core.infoPanel.updateScore === 'function') core.infoPanel.updateScore(score[0], score[1]); } catch (eI) { }
      toast('Score: ' + score[0] + ' - ' + score[1] + ' (local match)', 'ok', 1800);
      refreshUI();
    }
    function resetScore() {
      if (!state.on) return;
      if (!inMatch()) { toast('Start a match first to reset the score.', 'warn', 1800); return; }
      var core = getCore(), score = getMatchScore();
      if (!score || !core) return;
      score[0] = 0; score[1] = 0;
      try { if (core.infoPanel && typeof core.infoPanel.updateScore === 'function') core.infoPanel.updateScore(0, 0); } catch (eR) { }
      toast('Score reset to 0 - 0 (local match).', 'ok', 1800);
      refreshUI();
    }

    /* ----------------------------------------------------------------------
     *  3. SAVE BACKUP / RESTORE  (the game's own bb_* localStorage keys)
     * -------------------------------------------------------------------- */
    function saveKeys() {
      var keys = [];
      try {
        for (var i = 0; i < win.localStorage.length; i++) {
          var k = win.localStorage.key(i);
          if (k && /^bb_/.test(k)) keys.push(k);
        }
      } catch (eK) { }
      keys.sort();
      return keys;
    }
    function backupSave() {
      try {
        var keys = saveKeys(), data = { t: Date.now(), keys: {} };
        for (var i = 0; i < keys.length; i++) data.keys[keys[i]] = win.localStorage.getItem(keys[i]);
        if (!keys.length) { toast('No bb_* save keys found yet.', 'warn', 2000); return; }
        win.localStorage.setItem(CFG.backupKey, JSON.stringify(data));
        toast('Save backup stored (' + keys.length + ' keys).', 'ok', 2200);
      } catch (eB) { toast('Backup failed: ' + ((eB && eB.message) || eB), 'bad', 2600); }
      refreshUI();
    }
    function restoreSave() {
      try {
        var raw = win.localStorage.getItem(CFG.backupKey);
        if (!raw) { toast('No save backup found yet.', 'warn', 2000); return; }
        var data = JSON.parse(raw);
        if (!data || !data.keys || !Object.keys(data.keys).length) { toast('Save backup is empty.', 'warn', 2000); return; }
        var have = saveKeys();
        for (var i = 0; i < have.length; i++) if (!(have[i] in data.keys)) win.localStorage.removeItem(have[i]);
        var n = 0;
        for (var k in data.keys) if (Object.prototype.hasOwnProperty.call(data.keys, k) && /^bb_/.test(k)) {
          win.localStorage.setItem(k, data.keys[k]); n++;
        }
        toast('Save restored (' + n + ' keys). Reload Game to apply.', 'ok', 2800);
      } catch (eR) { toast('Restore failed: ' + ((eR && eR.message) || eR), 'bad', 2600); }
      refreshUI();
    }
    function reloadVanilla() {
      toast('Reloading the vanilla game frame...', 'ok', 1400);
      // The rewrite happens in place, so location.reload() fetches the original
      // gdn.poki.com page again (the frame URL never changed).
      win.setTimeout(function () { try { win.location.reload(); } catch (eL) { } }, 280);
    }

    function applyAll() {
      try { ensureFreezeHook(); } catch (e0) { }
      try { applySpeed(); } catch (e1) { }
    }

    /* ----------------------------------------------------------------------
     *  4. UI (standard Game Hack Menu panel IDs + compact layout)
     * -------------------------------------------------------------------- */
    var ui = {};
    function q(id) { return doc.getElementById(id); }

    var CSS = [
      '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:12.5px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
      '#glc-root *{box-sizing:border-box}',
      '#glc-panel{position:absolute;pointer-events:auto;top:10px;right:10px;width:300px;background:linear-gradient(180deg,rgba(26,17,7,.97),rgba(13,8,3,.98));border:1px solid rgba(255,170,60,.30);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
      '#glc-panel.glc-min{width:auto;min-width:236px}',
      '#glc-panel.glc-min .glc-body{display:none}',
      '#glc-panel.glc-min .glc-head{border-bottom:0}',
      '.glc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 9px 6px 11px;cursor:grab;background:linear-gradient(90deg,rgba(255,170,60,.26),rgba(127,231,255,.10) 60%,rgba(255,255,255,0) 100%);border-bottom:1px solid rgba(255,255,255,.08)}',
      '.glc-head:active{cursor:grabbing}',
      '.glc-title{display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.7px;font-size:12px;text-transform:uppercase;white-space:nowrap}',
      '.glc-dot{width:9px;height:9px;border-radius:50%;background:#ffb13c;box-shadow:0 0 10px #ffb13c;flex:none}',
      '.glc-sub{font-weight:600;color:#d8b98f;font-size:10px;letter-spacing:.5px}',
      '.glc-minbtn{border:0;background:rgba(255,255,255,.09);color:#dfeefc;width:23px;height:23px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex:none}',
      '.glc-minbtn:hover{background:rgba(255,255,255,.18)}',
      '.glc-body{padding:6px 8px 7px;display:flex;flex-direction:column;gap:5px;max-height:calc(100vh - 50px);overflow-y:auto}',
      '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(255,170,60,.14);border-radius:9px;padding:5px 8px 6px;display:flex;flex-direction:column;gap:4px}',
      '.glc-sec-title{font-size:9.5px;font-weight:800;letter-spacing:1.1px;text-transform:uppercase;color:#d5b083;display:flex;justify-content:space-between;align-items:center;gap:8px}',
      '.glc-hint{font-weight:600;letter-spacing:0;text-transform:none;opacity:.85;white-space:nowrap}',
      '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.glc-row-label{font-weight:600;font-size:12px;color:#eef6ff;line-height:1.3}',
      '.glc-row-label small{display:block;font-weight:500;font-size:9.5px;line-height:1.25;color:#b7a48c;margin-top:0}',
      '.glc-switch{appearance:none;-webkit-appearance:none;width:42px;height:24px;border-radius:999px;background:#3a3327;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
      '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#e8dcc8;transition:left .15s,background .15s}',
      '.glc-switch:checked{background:#c9771f;border-color:rgba(255,177,60,.7)}',
      '.glc-switch:checked::after{left:20px;background:#ffe0a8}',
      '.glc-switch:disabled{opacity:.45;cursor:default}',
      '.glc-status{font-size:10.5px;line-height:1.3;color:#a9b6c8;min-height:14px;overflow-wrap:anywhere}',
      '.glc-status.glc-ok{color:#9cff6b}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
      '.glc-val{font-weight:800;font-size:11.5px;color:#7fe7ff;font-variant-numeric:tabular-nums;letter-spacing:0}',
      '.glc-range{width:100%;height:16px;margin:0;accent-color:#ffb13c;cursor:pointer}',
      '.glc-range:disabled{opacity:.45;cursor:default}',
      '.glc-chips{display:flex;gap:5px}',
      '.glc-chips button{flex:1;border:1px solid rgba(127,231,255,.16);background:rgba(127,231,255,.07);color:#dff4ff;border-radius:7px;padding:4px 0;font-size:10.5px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.glc-chips button:hover{background:rgba(127,231,255,.2);border-color:rgba(127,231,255,.5)}',
      '.glc-chips button:disabled{opacity:.45;cursor:default}',
      '.glc-score-row{display:flex;align-items:center;gap:6px}',
      '.glc-score-side{font-weight:800;font-size:10.5px;color:#ffd08a;width:20px;flex:none}',
      '.glc-score-val{font-weight:800;font-size:13px;color:#7fe7ff;width:26px;text-align:center;font-variant-numeric:tabular-nums;flex:none}',
      '.glc-score-btns{display:flex;gap:4px;flex:1;justify-content:flex-end}',
      '.glc-sbtn{border:1px solid rgba(255,170,60,.25);background:rgba(255,170,60,.09);color:#ffe3bd;border-radius:6px;padding:2px 0;font-size:10px;font-weight:800;cursor:pointer;font-family:inherit;width:38px}',
      '.glc-sbtn:hover{background:rgba(255,170,60,.22)}',
      '.glc-sbtn:disabled{opacity:.4;cursor:default}',
      '.glc-tiny{border:0;background:rgba(255,255,255,.08);color:#cfe4f5;border-radius:5px;padding:1px 6px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;letter-spacing:0;text-transform:none}',
      '.glc-tiny:hover{background:rgba(255,255,255,.16)}',
      '.glc-tiny:disabled{opacity:.4;cursor:default}',
      '.glc-actions{display:flex;gap:5px}',
      '.glc-btn{width:100%;min-width:0;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:8px;padding:6px 8px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
      '.glc-btn:hover{background:rgba(255,255,255,.12)}',
      '.glc-btn:disabled{opacity:.5;cursor:default}',
      '.glc-actions .glc-btn{flex:1;padding:5px 4px;font-size:10.5px}',
      '.glc-save-status{font-size:9.5px;line-height:1.25;color:#b7a48c;text-align:center}',
      '.glc-save-status:empty{display:none}',
      '.glc-foot{font-size:10px;line-height:1.3;color:#a8947b;text-align:center;min-height:13px}',
      '.glc-toast{font-size:10.5px;line-height:1.3;font-weight:600;text-align:center;min-height:0;color:#7fe7ff}',
      '.glc-toast:empty{display:none}',
      '.glc-toast.glc-ok{color:#9cff6b}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}'
    ].join('\n');

    var PANEL_HTML = [
      '<div id="glc-panel">',
      '  <div class="glc-head" id="glc-drag">',
      '    <div class="glc-title"><span class="glc-dot"></span>BASKETBALL STARS <span class="glc-sub">local helper</span></div>',
      '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
      '  </div>',
      '  <div class="glc-body">',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Local Helper <span class="glc-hint">local only</span></div>',
      '      <div class="glc-row"><span class="glc-row-label">Helper Mode<small>speed, clock &amp; score · this match only</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
      '      <div class="glc-status" id="glc-god-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Game Speed <span class="glc-hint">local speed <span class="glc-val" id="glc-speed-val">1.00&times;</span></span></div>',
      '      <input type="range" class="glc-range" id="glc-speed" min="0.5" max="3" step="0.05" value="1">',
      '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Match Tools <span class="glc-hint"><button type="button" class="glc-tiny" id="glc-score-reset" title="Reset match score to 0 - 0">reset score</button></span></div>',
      '      <div class="glc-row"><span class="glc-row-label">Freeze clock<small>holds the countdown timer</small></span><input type="checkbox" class="glc-switch" id="glc-clock"></div>',
      '      <div class="glc-score-row"><span class="glc-score-side">P1</span><span class="glc-score-val" id="glc-score-p1">&ndash;</span><span class="glc-score-btns"><button type="button" class="glc-sbtn" data-side="0" data-points="1">+1</button><button type="button" class="glc-sbtn" data-side="0" data-points="2">+2</button><button type="button" class="glc-sbtn" data-side="0" data-points="3">+3</button></span></div>',
      '      <div class="glc-score-row"><span class="glc-score-side">P2</span><span class="glc-score-val" id="glc-score-p2">&ndash;</span><span class="glc-score-btns"><button type="button" class="glc-sbtn" data-side="1" data-points="1">+1</button><button type="button" class="glc-sbtn" data-side="1" data-points="2">+2</button><button type="button" class="glc-sbtn" data-side="1" data-points="3">+3</button></span></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Save Data <span class="glc-hint">bb_* localStorage</span></div>',
      '      <div class="glc-actions">',
      '        <button type="button" class="glc-btn" id="glc-backup" title="Copy the game save keys (bb_*) to a local backup">Backup</button>',
      '        <button type="button" class="glc-btn" id="glc-restore" title="Write the backed-up save keys back">Restore</button>',
      '        <button type="button" class="glc-btn" id="glc-reload" title="Reload the vanilla game frame (original page; re-paste the menu afterwards)">Reload Game</button>',
      '      </div>',
      '      <div class="glc-save-status" id="glc-save-status"></div>',
      '    </div>',
      '    <div class="glc-toast" id="glc-toast"></div>',
      '    <div class="glc-foot" id="glc-foot">initialising...</div>',
      '  </div>',
      '</div>'
    ].join('\n');

    function pad2(n) { return (n < 10 ? '0' : '') + n; }
    function syncDisabled() {
      if (!ui.root) return;
      var off = !state.on;
      ui.speed.disabled = off;
      ui.clock.disabled = off;
      ui.resetScore.disabled = off || !inMatch();
      Array.prototype.forEach.call(ui.root.querySelectorAll('.glc-chips button'), function (b) { b.disabled = off; });
      Array.prototype.forEach.call(ui.root.querySelectorAll('.glc-sbtn'), function (b) { b.disabled = off || !inMatch(); });
    }

    function buildUI() {
      if (q('glc-root')) return;
      var style = doc.createElement('style'); style.id = 'glc-style'; style.textContent = CSS;
      (doc.head || doc.documentElement).appendChild(style);
      var root = doc.createElement('div'); root.id = 'glc-root'; root.innerHTML = PANEL_HTML;
      (doc.body || doc.documentElement).appendChild(root);
      ui.root = root; ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
      ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.clock = q('glc-clock');
      ui.p1 = q('glc-score-p1'); ui.p2 = q('glc-score-p2'); ui.resetScore = q('glc-score-reset');
      ui.backup = q('glc-backup'); ui.restore = q('glc-restore'); ui.saveStatus = q('glc-save-status');
      ui.reload = q('glc-reload'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn');

      ui.god.checked = !!state.on;
      ui.clock.checked = !!state.freezeClock;
      ui.speed.value = String(state.speed);

      ui.god.addEventListener('change', function () {
        state.on = !!ui.god.checked;
        saveSettings(); applyAll(); syncDisabled(); refreshUI(); ui.god.blur();
        if (state.on) toast('Local Helper ON - speed and clock helper enabled.', 'ok', 2200);
        else toast('Local Helper OFF - normal game speed and clock restored.', 'warn', 2400);
      });
      ui.speed.addEventListener('input', function () {
        if (!state.on) return;
        var v = parseFloat(ui.speed.value);
        if (!(v >= 0.5 && v <= 3)) return;
        state.speed = Math.round(v * 100) / 100;
        saveSettings(); applyAll(); refreshUI();
      });
      ui.speed.addEventListener('change', function () { ui.speed.blur(); });
      Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
        b.addEventListener('click', function () {
          if (!state.on) return;
          state.speed = parseFloat(b.getAttribute('data-speed'));
          saveSettings(); applyAll(); refreshUI(); b.blur();
          toast('Game speed ' + state.speed.toFixed(2) + 'x (local match).', 'ok', 1600);
        });
      });
      ui.clock.addEventListener('change', function () {
        state.freezeClock = !!ui.clock.checked;
        frozenTime = null;
        saveSettings(); applyAll(); refreshUI(); ui.clock.blur();
        if (!state.on) return;
        toast(state.freezeClock ? 'Match clock frozen.' : 'Match clock running again.', state.freezeClock ? 'ok' : 'warn', 1800);
      });
      Array.prototype.forEach.call(root.querySelectorAll('.glc-sbtn'), function (b) {
        b.addEventListener('click', function () {
          addScore(b.getAttribute('data-side') === '1', parseInt(b.getAttribute('data-points'), 10) || 0);
          b.blur();
        });
      });
      ui.resetScore.addEventListener('click', function () { resetScore(); ui.resetScore.blur(); });
      ui.backup.addEventListener('click', function () { backupSave(); ui.backup.blur(); });
      ui.restore.addEventListener('click', function () { restoreSave(); ui.restore.blur(); });
      ui.reload.addEventListener('click', function () { reloadVanilla(); ui.reload.blur(); });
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
      if (!state.on) return { text: 'Off - normal game speed and clock restored.', cls: '' };
      if (!getGame()) return { text: 'Waiting for Basketball Stars to load...', cls: '' };
      if (!getCore() || !getInv()) return { text: 'Hooks not ready - if this stays, the build may have changed.', cls: 'glc-warn' };
      if (inMatch()) return { text: 'ACTIVE - local match helper only.', cls: 'glc-ok' };
      return { text: 'Armed - start a match to use the helper.', cls: 'glc-ok' };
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
        if (doc.activeElement !== ui.clock && ui.clock.checked !== !!state.freezeClock) ui.clock.checked = !!state.freezeClock;

        var sv = state.speed.toFixed(2) + '\u00d7';
        if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
        if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);

        var score = inMatch() ? getMatchScore() : null;
        var s1 = score ? String(score[0]) : '\u2013', s2 = score ? String(score[1]) : '\u2013';
        if (ui.p1.textContent !== s1) ui.p1.textContent = s1;
        if (ui.p2.textContent !== s2) ui.p2.textContent = s2;

        syncDisabled();

        var clockWord = (state.on && state.freezeClock) ? 'clock frozen' : 'clock normal';
        var foot = 'speed ' + sv + ' \u00b7 ' + clockWord + ' \u00b7 F5 = vanilla';
        if (ui.foot.textContent !== foot) ui.foot.textContent = foot;

        var btxt = '';
        try {
          var raw = win.localStorage.getItem(CFG.backupKey);
          if (raw) {
            var bd = JSON.parse(raw);
            var bn = bd && bd.keys ? Object.keys(bd.keys).length : 0;
            if (bn > 0) {
              var dt = new Date(bd.t || 0);
              btxt = 'Backup: ' + bn + ' save keys' + (bd.t ? ' @ ' + pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()) + ':' + pad2(dt.getSeconds()) : '');
            }
          }
        } catch (eBk) { }
        if (ui.saveStatus.textContent !== btxt) ui.saveStatus.textContent = btxt;

        if (state.toast && nowReal() > state.toastUntil) state.toast = '';
        var tm = state.toast || '';
        if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
        var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
        if (ui.toast.className !== tcls) ui.toast.className = tcls;

        if (getCore() && getInv()) state.installed = true;
      } catch (eR) { }
    }

    function tick() {
      try { applyAll(); } catch (e0) { }
      refreshUI();
    }

    win.__GLC = state;
    state._diag = {
      applyAll: applyAll, tick: tick, refreshUI: refreshUI, toast: toast, reloadVanilla: reloadVanilla,
      getGame: getGame, getCore: getCore, getInv: getInv, getHooks: getHooks, inMatch: inMatch,
      getMatchScore: getMatchScore, addScore: addScore, resetScore: resetScore,
      backupSave: backupSave, restoreSave: restoreSave, saveKeys: saveKeys
    };

    function init() {
      try { buildUI(); } catch (eB) { console.error('[GLC] Basketball Stars panel build failed', eB); }
      applyAll();
      refreshUI();
      win.setInterval(tick, 50);
    }
    if (doc.body) init();
    else if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
  }

  /* ========================================================================
   *  LOADER  (fetch page + game bundle, patch hooks, rewrite frame in place)
   *
   *  The game frame is sandboxed/CSP-guarded inside Poki, so navigating it to
   *  a blob: URL is blocked ("Unsafe attempt to initiate navigation..."). The
   *  frame is instead rewritten IN PLACE with document.open/write/close on the
   *  same URL: the already-loaded engine libs (Phaser, nape, jQuery, ...) stay
   *  on window, the old game is destroyed, and only the patched game bundle +
   *  the runtime are re-executed.
   * ====================================================================== */
  (function boot() {
    var bundleSrc = null, i, sc;
    for (i = 0; i < doc.scripts.length; i++) {
      sc = doc.scripts[i];
      if (sc.src && /\/basketball_legends_2019\.min\.js(?:\?|$)/.test(sc.src)) { bundleSrc = sc.src; break; }
    }
    if (!bundleSrc) {
      setLoading(false);
      try { alert('Basketball Stars helper loader: game bundle script not found on this frame.\n\nPaste inside the gdn.poki.com game frame (after the game has loaded). Nothing was changed.'); } catch (eN) { }
      return;
    }

    var A_CORE = 'e.MainGameCore=v}';
    var A_INV = 'e.Inventory=l}';

    Promise.all([
      fetch(location.href, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('page HTTP ' + r.status);
        return r.text();
      }),
      fetch(bundleSrc, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('bundle HTTP ' + r.status);
        return r.text();
      })
    ]).then(function (res) {
      var html = res[0], bundleTxt = res[1];
      if (bundleTxt.split(A_CORE).length !== 2 || bundleTxt.split(A_INV).length !== 2) {
        throw new Error('unrecognised Basketball Stars build (game hooks not found exactly once in bundle).');
      }
      if (/<\/script/i.test(bundleTxt)) throw new Error('unexpected script terminator in game bundle.');
      var patched = bundleTxt
        .replace(A_CORE, 'e.MainGameCore=v;window.__GLC_BS_HOOKS.MainGameCore=v}')
        .replace(A_INV, 'e.Inventory=l;window.__GLC_BS_HOOKS.Inventory=l}');
      patched = 'window.__GLC_BS_HOOKS=window.__GLC_BS_HOOKS||{};' + patched;

      // Remove every original script tag: libs are already on window, and the
      // patched bundle + runtime are injected together at the end of <body>.
      var scriptRe = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
      var scriptCount = (html.match(scriptRe) || []).length;
      if (!scriptCount) throw new Error('no script tags found in the game page.');
      html = html.replace(scriptRe, '');

      // Tiny Poki SDK stub: keeps the game's boot/ad calls working without
      // ads/consent flows (commercialBreak must return a Promise).
      var stub = '<script>(function(){var noop=function(){};window.PokiSDK={init:function(){return Promise.resolve();},setDebug:noop,gameLoadingStart:noop,gameLoadingProgress:noop,gameLoadingFinished:noop,gameplayStart:noop,gameplayStop:noop,commercialBreak:function(){return Promise.resolve();},rewardedBreak:function(){return Promise.resolve(true);},displayAd:function(){return Promise.resolve();},destroyAd:noop,happyTime:noop,measure:noop,getURLParam:function(){return null;}};})();<\/script>';
      var runtimeSrc = '(' + glcRuntime.toString() + ')();';
      runtimeSrc = runtimeSrc.replace(/<\/script/gi, '<\\/script');
      // stub is already a complete <script>...</script> element.
      var inject = stub + '\n<script>' + patched.replace(/<\/script/gi, '<\\/script') + '<\/script>\n<script>' + runtimeSrc + '<\/script>';
      if (!/<\/body>/i.test(html)) throw new Error('game page </body> not found.');
      html = html.replace(/<\/body>/i, function () { return inject + '\n</body>'; });

      // Let the console paste call return before the document is replaced.
      // If the old game is still preloading assets, let Phaser's loader finish
      // first (up to ~5 s): destroying it mid-load leaves queued audio callbacks
      // that fire later with a null game ("...reading 'noAudio'/'decodedSound'").
      win.setTimeout(function () {
        var waitTries = 0;
        function stillLoading() {
          try {
            var gs0 = (win.Phaser && win.Phaser.GAMES) ? win.Phaser.GAMES : [];
            for (var q = 0; q < gs0.length; q++) {
              var gg = gs0[q];
              if (gg && gg.load && gg.load.isLoading) return true;
            }
          } catch (eLd) { }
          return false;
        }
        function rewrite() {
          if (stillLoading() && waitTries < 30) { waitTries++; win.setTimeout(rewrite, 170); return; }
          try {
            // Detach the old Phaser game(s) WITHOUT calling destroy(): queued
            // audio decode callbacks from the old loader can fire after the
            // rewrite and crash on a destroyed game ("...reading 'noAudio' /
            // 'decodedSound'"). We stop its rAF loop, silence audio and remove
            // its window input listeners, keep the object alive for any late
            // callbacks, and clear Phaser.GAMES so the new game boots as id 0.
            var gs = (win.Phaser && win.Phaser.GAMES) ? win.Phaser.GAMES : [];
            try { win.__GLC_BS_OLD_GAMES = (win.__GLC_BS_OLD_GAMES || []).concat(gs.filter(function (x) { return !!x; })); } catch (eOld) { }
            for (var j = 0; j < gs.length; j++) {
              var g = gs[j]; if (!g) continue;
              try { if (g.raf && typeof g.raf.stop === 'function') g.raf.stop(); } catch (eR) { }
              try { if (g.sound && typeof g.sound.stopAll === 'function') g.sound.stopAll(); } catch (eS) { }
              try { if (g.sound) g.sound.mute = true; } catch (eM2) { }
              try { if (g.input && typeof g.input.destroy === 'function') g.input.destroy(); } catch (eI) { }
              try { if (g.load && g.load.isLoading === false) { /* loaded */ } } catch (eL2) { }
            }
            if (win.Phaser && win.Phaser.GAMES) win.Phaser.GAMES.length = 0;
            var media = doc.querySelectorAll('audio,video');
            for (var m = 0; m < media.length; m++) { try { media[m].pause(); } catch (eM) { } }
            doc.open();
            doc.write(html);
            doc.close();
          } catch (eW) {
            setLoading(false);
            try { alert('Basketball Stars helper loader could not rewrite the game frame: ' + ((eW && eW.message) || eW) + '\nF5 reloads vanilla.'); } catch (eA) { }
          }
        }
        rewrite();
      }, 40);
    }).catch(function (err) {
      setLoading(false);
      var msg = 'Basketball Stars helper loader failed: ' + ((err && err.message) || err) +
        '\n\nThe game was left untouched. Reload (F5) and try again.';
      try { console.warn('[GLC] ' + msg, err); } catch (eC) { }
      try { alert(msg); } catch (eA2) { }
    });
  })();
})();
