/*
 * ============================================================================
 *  DRIFT BOSS — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://storage.y8.com/y8-studio/html5/common/drift_boss_v3/?key=8465263&value=238115
 *  (genuine MarketJS Drift Boss v1.0.1-dailyreward, Y8-hosted HTML5 leaf)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open the URL above directly (top-level page, no iframe chain). Wait for
 *       the menu to finish loading (10-25 s). If a Y8 privacy dialog appears,
 *       click "Consent" first. Click Play (triangle) and get into a run through
 *       the tutorial/booster screens until the car is driving on the track.
 *       Shortcut used in verification: paste at the Tutorial, run
 *       ig.game.goToLevel('Gameplay') in the console, then click SKIP ANIMATION
 *       at the bottom of the screen.
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *       (If Chrome asks before letting you paste, type `allow pasting` first.)
 *    3. The panel appears in the top-right corner. In the menu/Tutorial the status
 *       says "Armed"; it switches to "ACTIVE" once a run is live. F5 = vanilla.
 *       Panel clicks are filtered out of the game's focus/pause handler, so using
 *       the menu does not freeze the game loop.
 *
 *  CHEATS
 *    - God Mode: falls that would trigger Game Over are rescued back onto the
 *      nearest safe platform; the run and the score are preserved. Toggle OFF
 *      restores the game's own goToLevel() and normal Game Over returns.
 *    - Time Warp: 0.25x - 3.00x live. Scales the car's physics speed and the
 *      Impact engine clock (ig.Timer.timeScale); OFF restores exact originals.
 *    - Set Score to 100000: writes ig.game.lastScore live after the START line.
 *    - Restart Run: calls the game's own goToLevel('Gameplay'); panel and cheats stay.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: Y8 leaf, game.js 5,106,553 B, save key
 *  y8-drift-boss-game-advanced-v1.0.1-dailyreward. If the game updates, hooks may change.
 * ============================================================================
 */
(function () {
  'use strict';

  /* ========================================================================
   *  1. PER-GAME CONFIG + HOOKS  (the only part that changes between games)
   * ====================================================================== */
  var CFG = {
    gameName: 'DRIFT BOSS',
    pageRe: /^https:\/\/storage\.y8\.com\/y8-studio\/html5\/common\/drift_boss_v3\//,
    wrongPageMsg: 'Drift Boss cheat menu:\n\nOpen the game leaf directly first:\nhttps://storage.y8.com/y8-studio/html5/common/drift_boss_v3/?key=8465263&value=238115\n\nWait for the menu (click Consent if asked), then paste this snippet there.',
    scanFrames: false,
    frameTest: function (w, d) { return !!(w.ig && w.ig.game); },
    storageKey: '__glc_driftboss_settings_v1',
    clock: 'none'                        // Time Warp uses the game's own clock (ig.Timer.timeScale) + car physics speed
  };

  var Game = {
    win: null,
    gameRef: null,                       // ig.game object the wrapper is installed on
    wrapper: null,                       // our goToLevel wrapper (identity-checked on restore)
    origGoToLevel: null,                 // original goToLevel function
    hadOwnGoToLevel: false,              // was goToLevel an own property of ig.game? (it is on MyGame.prototype)
    wrapped: false,
    speedRec: null,                      // exact originals captured while Time Warp is active
    hookError: '',
    rescues: 0,

    g: function () { try { return win.ig && win.ig.game; } catch (e) { return null; } },

    // True only while EntityGameplayController is the live controller AND still in ig.game.entities.
    inGameplay: function () {
      try {
        var ig = win.ig, g = ig && ig.game;
        if (!g || !ig.gameScene || !ig.gameScene.carSkeleton) return false;
        if (typeof win.EntityGameplayController !== 'function') return false;
        if (!(ig.currentGame instanceof win.EntityGameplayController)) return false;
        var ents = g.entities || [];
        for (var i = 0; i < ents.length; i++) if (ents[i] instanceof win.EntityGameplayController) return true;
        return false;
      } catch (e) { return false; }
    },

    // Drift Boss's visibilityHandler pauses the Impact run loop on any document focusout/blur. Clicking
    // a button inside this panel moves DOM focus and fires focusout -> the game would freeze ("Game Paused")
    // and never resume. Filter focus events that involve the panel so the panel is input-transparent to
    // the game's pause logic (real window blur / tab hide still pauses as normal).
    ensureFocusFilter: function () {
      try {
        var vh = win.ig && win.ig.visibilityHandler;
        if (!vh || typeof vh.startDelayedEventHandler !== 'function' || vh.__glcBossFocusFilter) return;
        var origStart = vh.startDelayedEventHandler;
        vh.startDelayedEventHandler = function (ev) {
          try {
            var t = ev && ev.target, r = ev && ev.relatedTarget;
            var inPanel = !!(t && t.closest && t.closest('#glc-root')) || !!(r && r.closest && r.closest('#glc-root'));
            if (inPanel && ev && /^(blur|focusout|focus|focusin)$/.test(ev.type || '')) return;
          } catch (e) { }
          return origStart.apply(this, arguments);
        };
        vh.__glcBossFocusFilter = true;
        this.focusFilterOn = true;
      } catch (e) { /* non-fatal: cheats still work, only the panel may pause the game */ }
    },

    // Install the Game Over interceptor on ig.game (wraps goToLevel). Called once at install and
    // every watchdog tick while God is ON, so a re-created ig.game object is re-hooked.
    ensureHook: function () {
      var g = this.g();
      if (!g || typeof g.goToLevel !== 'function') return false;
      if (this.wrapped && this.gameRef === g) return true;
      this.gameRef = g;
      this.hadOwnGoToLevel = Object.prototype.hasOwnProperty.call(g, 'goToLevel');
      this.origGoToLevel = g.goToLevel;
      var self = this;
      this.wrapper = function (name) {
        if (name === 'GameOver' && state.god && self.canRescue()) {
          try {
            if (self.rescue()) return;             // swallow the Game Over transition, keep the run alive
          } catch (e) {
            self.hookError = 'rescue: ' + ((e && e.message) || e);   // fall through to normal Game Over
          }
        }
        return self.origGoToLevel.apply(this, arguments);
      };
      g.goToLevel = this.wrapper;
      this.wrapped = true;
      this.hookError = '';
      return true;
    },

    // Put the exact original goToLevel back (prototype-owned here -> delete the own override).
    restoreHook: function () {
      var g = this.gameRef;
      if (g && this.wrapped && g.goToLevel === this.wrapper) {
        try {
          if (this.hadOwnGoToLevel) g.goToLevel = this.origGoToLevel;
          else delete g.goToLevel;
        } catch (e) { this.hookError = 'restore: ' + ((e && e.message) || e); }
      }
      this.wrapped = false;
      this.wrapper = null;
    },

    canRescue: function () {
      try {
        var ig = win.ig, g = ig && ig.game, s = ig && ig.gameScene, ctrl = ig && ig.currentGame;
        if (!g || !s || !ctrl || !s.carSkeleton || typeof s.moveCarToSafePlatform !== 'function') return false;
        if (typeof win.EntityGameplayController === 'function' && !(ctrl instanceof win.EntityGameplayController)) return false;
        return true;
      } catch (e) { return false; }
    },

    // The game's own fail trigger is EntityGameplayController.update() calling ig.game.goToLevel('GameOver')
    // once the chassis falls below latestPlatform.y - 20 for ~1 s. Intercepting that call and using the
    // game's car-insurance rescue primitives keeps the run and score alive.
    rescue: function () {
      var ig = win.ig, scene = ig.gameScene, ctrl = ig.currentGame, cs = scene.carSkeleton;
      ctrl.isGameOver = false;
      ctrl.gameOverTimer = 1;
      ctrl.isAllowInput = true;
      ctrl.isEngineRunning = true;
      if (typeof cs.defaultSpeed === 'number') { cs.speed = cs.defaultSpeed; cs.maxSpeed = cs.defaultSpeed; }
      scene.moveCarToSafePlatform();      // sets ig.safeCarPosition* and calls carSkeleton.resetPosition(...)
      this.rescues++;
      return true;
    },

    // Time Warp: scale the car's velocity (CarSkeleton.updateThrust copies cs.speed into linear velocity)
    // and the Impact engine clock (ig.Timer.timeScale/maxStep -> ig.system.tick for steering, score gain
    // and countdowns). Only active during a live Gameplay run; OFF restores exact captured originals.
    restoreSpeed: function () {
      var rec = this.speedRec;
      if (!rec) return;
      try { if (rec.cs) { rec.cs.speed = rec.origSpeed; rec.cs.maxSpeed = rec.origMaxSpeed; } } catch (e) { }
      try {
        if (rec.timer) {
          if (typeof rec.origTimeScale !== 'undefined') rec.timer.timeScale = rec.origTimeScale;
          if (typeof rec.origMaxStep !== 'undefined') rec.timer.maxStep = rec.origMaxStep;
        }
      } catch (e2) { }
      this.speedRec = null;
    },

    applySpeed: function () {
      var ig = win.ig;
      if (!this.inGameplay() || state.speed === 1) { this.restoreSpeed(); return; }
      var cs = ig.gameScene.carSkeleton, timer = ig.Timer || null;
      var rec = this.speedRec;
      if (rec && (rec.cs !== cs || rec.timer !== timer)) { this.restoreSpeed(); rec = null; }
      if (!rec) {
        rec = this.speedRec = {
          cs: cs, timer: timer,
          origSpeed: (typeof cs.speed === 'number') ? cs.speed : -30,
          origMaxSpeed: (typeof cs.maxSpeed === 'number') ? cs.maxSpeed : -30,
          origTimeScale: timer ? timer.timeScale : undefined,
          origMaxStep: timer ? timer.maxStep : undefined
        };
      }
      var target = rec.origSpeed * state.speed;
      cs.speed = target;
      cs.maxSpeed = target;
      if (rec.timer) {
        rec.timer.timeScale = (typeof rec.origTimeScale === 'number' ? rec.origTimeScale : 1) * state.speed;
        rec.timer.maxStep = (typeof rec.origMaxStep === 'number' ? rec.origMaxStep : 0.05) * Math.max(1, state.speed);
      }
    },

    install: function (w) {
      this.win = w;
      this.rescues = 0;
      this.ensureFocusFilter();
      this.ensureHook();                 // armed immediately if ig.game already exists; watchdog retries otherwise
    },

    // Called every toggle + each watchdog tick. Idempotent.
    apply: function () {
      this.ensureFocusFilter();
      if (state.god) this.ensureHook(); else if (this.wrapped) this.restoreHook();
      this.applySpeed();
      state.patched = !!this.wrapped;    // true = Game Over interceptor installed on current ig.game
      state.hooked = this.wrapped ? 1 : 0;
      state.focusFilter = !!this.focusFilterOn;
      state.rescues = this.rescues;
      state.hookError = this.hookError || '';
      if (this.speedRec) {
        state.speedApplied = {
          carSpeed: this.speedRec.cs ? this.speedRec.cs.speed : null,
          timerTimeScale: this.speedRec.timer ? this.speedRec.timer.timeScale : null,
          timerMaxStep: this.speedRec.timer ? this.speedRec.timer.maxStep : null
        };
      } else state.speedApplied = null;
    },

    status: function () {
      if (this.hookError) return { text: 'Hook error: ' + this.hookError, cls: 'glc-bad' };
      var g = this.g();
      if (!g) return { text: 'Waiting for the game to load...', cls: '' };
      var live = this.inGameplay();
      if (!state.god) return { text: 'Off - normal falls end the run.' + (live ? '' : ' (waiting for a run)'), cls: '' };
      if (!this.wrapped) return { text: 'Armed - waiting for ig.game.goToLevel to hook...', cls: 'glc-warn' };
      if (!live) return { text: 'Armed - waiting for a run to start (menu/tutorial).', cls: '' };
      return { text: 'ACTIVE - falls are rescued to the nearest platform. Rescues: ' + this.rescues + '.', cls: 'glc-ok' };
    },

    extra: function () {
      try {
        if (!this.inGameplay()) return '';
        var s = this.g().lastScore;
        return (typeof s === 'number') ? ('score ' + Math.floor(s)) : '';
      } catch (e) { return ''; }
    },

    // Extra buttons: only features verified live in this build.
    buttons: [
      {
        id: 'glc-score', label: 'Set Score to 100000', cls: '',
        onClick: function () {
          var ig = win.ig, g = Game.g();
          if (!g || !Game.inGameplay()) { toast('Start a run first - the score only exists during gameplay.', 'warn', 4500); return; }
          if (typeof g.lastScore !== 'number') { toast('ig.game.lastScore not found.', 'bad', 4500); return; }
          var s = ig.gameScene, cs = s && s.carSkeleton, z = s && s.zero;
          if (cs && cs.chassis && z && cs.chassis.position.z >= z.z) { toast('Cross the START line first - score resets to 0 before it.', 'warn', 5000); return; }
          g.lastScore = 100000;
          try { if (ig.currentGame && ig.currentGame.scoreDisplay) ig.currentGame.scoreDisplay.textString = '' + g.lastScore.toFixed(); } catch (e) { }
          toast('Score set to 100000.', 'ok', 3500);
        }
      },
      {
        id: 'glc-reload', label: 'Restart Run (in-game restart)', cls: 'glc-primary',
        onClick: function () {
          var g = Game.g();
          if (!g || !Game.inGameplay()) { toast('No run active - start a run first.', 'warn', 4500); return; }
          try {
            g.goToLevel('Gameplay');     // game's own level transition; panel + hooks live outside the level
            toast('Restarting run via the game\'s own Gameplay level...', 'ok', 4000);
          } catch (e) { toast('Restart failed: ' + ((e && e.message) || e), 'bad', 5000); }
        }
      }
    ]
  };

  /* ========================================================================
   *  2. GENERIC ENGINE  (panel, clock, watchdog — usually unchanged)
   * ====================================================================== */
  function findGameWindow() {
    if (CFG.pageRe.test(location.href)) return window;
    if (!CFG.scanFrames) return null;
    var queue = [window], guard = 0;
    while (queue.length && guard++ < 40) {
      var w = queue.shift(), fs;
      try { fs = w.frames; } catch (e) { continue; }
      for (var i = 0; i < fs.length; i++) {
        var fw = fs[i];
        try { if (CFG.pageRe.test(fw.location.href)) return fw; if (CFG.frameTest(fw, fw.document)) return fw; queue.push(fw); } catch (e2) { }
      }
    }
    return null;
  }
  var target = findGameWindow();
  if (!target) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] ' + CFG.gameName + ' game frame not found from this context.');
    return;
  }
  var win = target, doc = win.document;
  // already installed? just bring the panel back
  try {
    if (win.__GLC && win.__GLC._diag) {
      var pr = doc.getElementById('glc-panel'); if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] cheat menu already installed.');
      return;
    }
  } catch (e3) { }

  var nowReal = (win.performance && win.performance.now) ? win.performance.now.bind(win.performance) : Date.now;
  var state = {
    god: true, speed: 1, installed: false, toast: '', toastType: '', toastUntil: 0
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
  } catch (e4) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { } }
  function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = nowReal() + (ms || 3500); refreshUI(); }

  /* ---------------- virtual clock (Time Warp) ---------------- */
  function installClock() {
    if (CFG.clock === 'none') return;
    if (win.__GLC_CLOCK__) return;                      // re-install safety: never double-wrap
    var realPerf = nowReal;
    var realDate = Date.now.bind(Date);
    var realRAF = win.requestAnimationFrame ? win.requestAnimationFrame.bind(win) : null;
    var c = { speed: 1, perfV: realPerf(), perfR: realPerf(), dateV: realDate(), dateR: realDate() };
    c.nowMs = function () { var r = realPerf(); c.perfV += (r - c.perfR) * c.speed; c.perfR = r; return c.perfV; };
    c.dateMs = function () { var r = realDate(); c.dateV += (r - c.dateR) * c.speed; c.dateR = r; return Math.floor(c.dateV); };
    if (CFG.clock === 'raf' && realRAF) {
      // plain canvas games usually compute dt from the rAF callback timestamp -> hand them a virtual timestamp
      win.requestAnimationFrame = function (cb) { return realRAF(function () { return cb(c.nowMs()); }); };
    }
    try { Object.defineProperty(win.performance, 'now', { configurable: true, writable: true, value: c.nowMs }); }
    catch (e) { try { win.performance.now = c.nowMs; } catch (e2) { } }
    try { win.Date.now = function () { return c.dateMs(); }; } catch (e5) { }
    win.__GLC_CLOCK__ = c;
  }

  /* ---------------- UI ---------------- */
  var CSS = [
    '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
    '#glc-root *{box-sizing:border-box}',
    '#glc-panel{position:absolute;pointer-events:auto;top:74px;right:14px;width:300px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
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
    '    <div class="glc-title"><span class="glc-dot"></span>' + CFG.gameName + ' <span class="glc-sub">cheat menu</span></div>',
    '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
    '  </div>',
    '  <div class="glc-body">',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Player</div>',
    '      <div class="glc-row"><span class="glc-row-label">God Mode<small>Falls become rescues; the run and score survive.</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
    '      <div class="glc-status" id="glc-god-status"></div>',
    '    </div>',
    '    <div class="glc-sec">',
    '      <div class="glc-sec-title">Time Warp</div>',
    '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
    '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
    '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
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
    var style = doc.createElement('style'); style.id = 'glc-style'; style.textContent = CSS; doc.head.appendChild(style);
    var root = doc.createElement('div'); root.id = 'glc-root'; root.innerHTML = PANEL_HTML;
    doc.body.appendChild(root);
    ui.root = root; ui.panel = q('glc-panel'); ui.god = q('glc-god'); ui.godStatus = q('glc-god-status');
    ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot'); ui.minbtn = q('glc-minbtn');
    ui.god.checked = !!state.god; ui.speed.value = String(state.speed);
    ui.god.addEventListener('change', function () { state.god = !!ui.god.checked; saveSettings(); applyAll(); refreshUI(); ui.god.blur(); });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    // extra buttons from Game.buttons
    var wrap = q('glc-extra-btns'), sec = q('glc-extra-sec');
    if (Game.buttons && Game.buttons.length) {
      sec.style.display = '';
      Game.buttons.forEach(function (def) {
        var b = doc.createElement('button'); b.type = 'button'; b.className = 'glc-btn' + (def.cls ? ' ' + def.cls : ''); b.id = def.id; b.textContent = def.label;
        b.style.marginBottom = '6px';
        b.addEventListener('click', function () { try { def.onClick(b); } catch (e) { toast('Action failed: ' + ((e && e.message) || e), 'bad', 5000); } b.blur(); });
        if (def.id === 'glc-reload') { /* keep id for automation */ }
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
    if (!(v >= 0.1 && v <= 5)) return;
    state.speed = Math.round(v * 100) / 100; saveSettings(); applyAll(); refreshUI();
  }
  function applyAll() {
    if (win.__GLC_CLOCK__) win.__GLC_CLOCK__.speed = state.speed;
    try { Game.apply(); } catch (e) { }
  }
  function refreshUI() {
    if (!ui.root) return;
    var st = { text: '', cls: '' };
    try { st = Game.status() || st; } catch (e) { st = { text: 'status error: ' + ((e && e.message) || e), cls: 'glc-bad' }; }
    var sv = state.speed.toFixed(2) + '\u00d7';
    if (ui.foot.textContent) { /* footer set below */ }
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (doc.activeElement !== ui.god) ui.god.checked = !!state.god;
    if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
    if (doc.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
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
  state._diag = { applyAll: applyAll, tick: tick, Game: Game, CFG: CFG, toast: toast };
  try { installClock(); } catch (e6) { console.warn('[GLC] clock setup failed', e6); }
  try { Game.install(win); state.installed = true; } catch (e7) { console.error('[GLC] hook install failed', e7); toast('Hook install failed: ' + ((e7 && e7.message) || e7), 'bad', 8000); }
  function init() { buildUI(); applyAll(); refreshUI(); win.setInterval(tick, 100); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
