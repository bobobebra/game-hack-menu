/*
 * ============================================================================
 *  MOTO X3M — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://poki.com/en/g/moto-x3m  (Phaser 2.6.4 + Nape HTML5 build 1.5.6p)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open https://poki.com/en/g/moto-x3m, dismiss the privacy dialog (AGREE),
 *       click the Play button and press Space on the level map so a level is
 *       running.
 *    2. The game runs in a CROSS-ORIGIN iframe (5dd264d4-...gdn.poki.com), so a
 *       snippet pasted on the poki.com page cannot reach it. In Chrome DevTools:
 *       Console tab -> click the context dropdown (top-left, shows "top") and
 *       pick the frame that runs index.html on *.gdn.poki.com. Paste this whole
 *       file there, press Enter. (If you paste it on the top page, the snippet
 *       just shows an alert explaining this and changes nothing.)
 *    3. The panel appears in the top-right corner of the game. F5 on the poki.com
 *       page (or reloading the game frame) loads the original game = vanilla.
 *
 *  CHEATS
 *    - God Mode (No Crash Deaths): while ON, the bike's crash handlers
 *      (processDriverGround / processDriverSpikes / explode) are replaced on the
 *      live bike, so hitting ground, spikes or saws no longer kills or wrecks you.
 *      A watchdog auto-respawns you at the last checkpoint (or restarts the
 *      level) if the bike dies anyway (e.g. falling into water) and re-arms the
 *      hooks on every new bike/level. OFF restores the original functions.
 *    - Time Warp: 0.25x - 3.00x game speed. The game runs fixed 1/30 s logic
 *      steps from Date.now(); the menu feeds it a virtual clock and lifts the
 *      per-frame clamp (MAX_FRAME_TIME) while faster than 1x.
 *    - Timer Freeze: stops the level timer (the clock used for best times).
 *    - Skip to Next Level: loads the next level immediately.
 *    - Unlock All Levels / Restore Original Save: edits the hashed local save
 *      (mx3m_poki + mx3m_pokih) and reloads the game frame; the menu must be
 *      pasted again after that reload.
 *    - Restart Level: the game's own hard restart, keeps the panel and cheats.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: Poki Moto X3M 1.5.6p (motox3m.min.js?3178cbfd2cb550d3920a,
 *  leaf 55d9475f-c88a-4900-b4e6-886cdd3c425e). If the game updates, hook points
 *  may change; the status line says so instead of faking success.
 * ============================================================================
 */
(function () {
  'use strict';

  /* ========================================================================
   *  1. PER-GAME CONFIG + HOOKS  (the only part that changes between games)
   * ====================================================================== */
  var CFG = {
    gameName: 'MOTO X3M',
    pageRe: /\.gdn\.poki\.com\/.+\/index\.html/i,   // leaf frame that runs the game
    wrongPageMsg: 'Moto X3M cheat menu:\n\n' +
      'The game runs in a cross-origin frame, so this snippet must be pasted INSIDE the game frame.\n\n' +
      'In Chrome DevTools: Console tab -> click the context dropdown (top-left, usually says "top") -> ' +
      'choose the frame whose URL is on *.gdn.poki.com (it runs index.html). Paste the snippet again there.\n\n' +
      'Nothing was changed on this page. F5 still loads vanilla.',
    scanFrames: true,
    frameTest: function (w, d) { try { return !!(w.Phaser && w.Phaser.GAMES && w.Phaser.GAMES.length); } catch (e) { return false; } },
    storageKey: '__glc_game_settings_v1',
    clock: 'perf'                        // game logic reads Date.now(); 'perf' wraps performance.now + Date.now
  };

  var SAVE_KEY = 'mx3m_poki', HASH_KEY = 'mx3m_pokih', BACKUP_KEY = '__glc_mx3m_backup_v1';
  var INTRO_LEVELS = 10, MAIN_LEVELS = 40;   // RacesData.MAP_INTRO_COUNT / (MAP_COUNT - MAP_INTRO_COUNT) in build 1.5.6p

  // Same non-cryptographic hash the game uses (modules/m15.js). A mismatch makes the game reset the save.
  function glcSaveHash(t) {
    var e = 0, i, n, s;
    if (t.length === 0) return e.toString();
    for (i = 0, n = t.length; i < n; i++) { s = t.charCodeAt(i); e = (e << 5) - e + s; e |= 0; }
    return e.toString();
  }

  var Game = {
    win: null,
    hooked: [],          // [{ car, origPDG, origPDS, origExplode, water }]
    hits: 0, rescues: 0, lastRescueAt: 0, lastRescueWhy: '',
    timerCore: null, timerVal: 0,
    hookError: '',

    install: function (win) { this.win = win; },

    game: function () {
      try { var P = win.Phaser; if (P && P.GAMES && P.GAMES.length) return P.GAMES[0]; } catch (e) { }
      return null;
    },
    stateInfo: function () {
      var g = this.game(); if (!g) return null;
      var name = '', cur = null;
      try { name = g.state.current; cur = g.state.getCurrentState(); } catch (e) { }
      return { g: g, name: name, cur: cur };
    },
    hookedFor: function (car) {
      for (var i = 0; i < this.hooked.length; i++) if (this.hooked[i].car === car) return this.hooked[i];
      return null;
    },

    // Nape bodies with fluid-enabled shapes = water. Used only as a safety net: while God Mode
    // is ON the crash handlers are no-ops, so water would otherwise let the bike sink forever.
    waterBoxes: function (core, car) {
      var out = [];
      try {
        // MaxPhysics has no public space field in 1.5.6p; any live Nape body knows its space.
        var space = (core && core.physics && core.physics.space) || (car && car.frame && car.frame.body && car.frame.body.space);
        if (!space && car) {
          var bl0 = car.compound && car.compound.bodies;
          if (bl0 && typeof bl0.at === 'function' && bl0.length) { var b0 = bl0.at(0); space = b0 && b0.space; }
        }
        var bl = space && space.bodies; if (!bl || typeof bl.at !== 'function') return out;
        for (var i = 0; i < bl.length; i++) {
          var b = bl.at(i); if (!b || !b.shapes) continue;
          var isFluid = false;
          for (var k = 0; k < b.shapes.length; k++) { var sh = b.shapes.at(k); if (sh && sh.fluidEnabled) { isFluid = true; break; } }
          if (isFluid && b.bounds) out.push({ minx: b.bounds.minx, maxx: b.bounds.maxx, miny: b.bounds.miny, maxy: b.bounds.maxy });
        }
      } catch (e) { /* water scan is best-effort */ }
      return out;
    },

    hookCar: function (car, core) {
      if (!car || this.hookedFor(car)) return;
      if (typeof car.processDriverGround !== 'function' || typeof car.explode !== 'function') return;
      var rec = {
        car: car,
        origPDG: car.processDriverGround,     // saved so OFF restores the exact original functions
        origPDS: car.processDriverSpikes,
        origExplode: car.explode,
        water: null                           // scanned lazily from the Nape space (needs the live body)
      };
      var self = this;
      car.processDriverGround = function () { self.hits++; };   // crash on ground/spikes/saw/water: no dead flag, no death hint
      car.processDriverSpikes = function () { self.hits++; };   // rider spike pose skipped
      car.explode = function () { };                             // no wheel explosion / hidden bike
      this.hooked.push(rec);
    },
    unhookAll: function () {
      for (var i = 0; i < this.hooked.length; i++) {
        var h = this.hooked[i];
        try {
          h.car.processDriverGround = h.origPDG;
          h.car.processDriverSpikes = h.origPDS;
          h.car.explode = h.origExplode;
        } catch (e) { }
      }
      this.hooked = [];
    },

    rescue: function (core, car, cur, why) {
      var t = nowReal(); if (t - this.lastRescueAt < 900) return;   // cooldown: never loop on one crash
      this.lastRescueAt = t; this.rescues++; this.lastRescueWhy = why;
      try {
        if (car.dead) {
          // The game's own "press SPACE after death": checkpoint respawn, or hard restart if none.
          if (cur && typeof cur.onSpace === 'function') cur.onSpace();
          else if (cur && typeof cur.hardRestart === 'function') cur.hardRestart();
        } else if (why === 'water') {
          if (typeof car.review === 'function') car.review();
          if (car.safeId >= 0 && typeof core.restartFromSafePoint === 'function') core.restartFromSafePoint(car.safeId);
          else if (cur && typeof cur.hardRestart === 'function') cur.hardRestart();
        }
      } catch (e) { this.hookError = 'rescue: ' + ((e && e.message) || e); }
    },

    watch: function (core, car, cur, rec) {
      if (car.dead) { this.rescue(core, car, cur, 'crash'); return; }
      // onDriverSpikes freezes the rider body (allowMovement=false) even though the guard skipped the death;
      // re-enable it so the bike+rider keep moving.
      try {
        var bl = car.compound && car.compound.bodies;
        if (bl && typeof bl.at === 'function') for (var i = 0; i < bl.length; i++) {
          var b = bl.at(i);
          if (b && (b.allowMovement === false || b.allowRotation === false)) { b.allowMovement = true; b.allowRotation = true; }
        }
      } catch (e) { }
      // water / fluid: the guard swallowed the death, so respawn manually instead of sinking.
      if (!rec.water) rec.water = this.waterBoxes(core, car);
      if (rec.water.length) {
        var p = car.frame && car.frame.body && car.frame.body.position;
        if (p) for (var k = 0; k < rec.water.length; k++) {
          var w = rec.water[k];
          if (p.x > w.minx && p.x < w.maxx && p.y > w.miny && p.y < w.maxy) { this.rescue(core, car, cur, 'water'); return; }
        }
      }
    },

    // Speed: the gameplay state runs fixed 1/30 s steps from Date.now() and clamps each frame's
    // delta to its class constant MAX_FRAME_TIME (0.1 s). Raise the clamp to 0.35*speed while
    // faster than 1x so low-FPS machines still get the speed-up (at 60 fps the frame delta is
    // ~0.017*speed s, well under the clamp either way); restore the original value at 1x.
    applySpeedCap: function (info) {
      try {
        var g = info && info.g, st = g && g.state && g.state.states && g.state.states.gameplay;
        var cls = st && st.constructor; if (!cls) return;
        if (typeof cls.__glcOrigMax !== 'number') cls.__glcOrigMax = (typeof cls.MAX_FRAME_TIME === 'number') ? cls.MAX_FRAME_TIME : 0.1;
        var want = state.speed > 1.0001 ? Math.max(cls.__glcOrigMax, 0.35 * state.speed) : cls.__glcOrigMax;
        if (cls.MAX_FRAME_TIME !== want) cls.MAX_FRAME_TIME = want;
      } catch (e) { }
    },

    // Timer Freeze: accessor on core.timer; while win.__glcFreeze the setter ignores the game's
    // `this.timer += dt`. OFF puts the plain data property back with the current value.
    freezeOn: function (core) {
      var self = this;
      if (this.timerCore === core) {
        var d = null; try { d = Object.getOwnPropertyDescriptor(core, 'timer'); } catch (e) { }
        if (d && d.get) { win.__glcFreeze = true; return; }
      }
      this.freezeOff(this.timerCore);
      this.timerCore = core; this.timerVal = Number(core.timer) || 0;
      try {
        Object.defineProperty(core, 'timer', {
          configurable: true, enumerable: true,
          get: function () { return self.timerVal; },
          set: function (v) { if (win.__glcFreeze) return; self.timerVal = Number(v) || 0; }
        });
        win.__glcFreeze = true;
      } catch (e) { this.hookError = 'timer freeze: ' + ((e && e.message) || e); this.timerCore = null; }
    },
    freezeOff: function (core) {
      win.__glcFreeze = false;
      if (!core || this.timerCore !== core) return;
      try { Object.defineProperty(core, 'timer', { value: this.timerVal, writable: true, enumerable: true, configurable: true }); } catch (e) { }
      this.timerCore = null;
    },

    // Called every toggle + each watchdog tick. Idempotent.
    apply: function () {
      var info = this.stateInfo();
      this.applySpeedCap(info);
      var core = (info && info.name === 'gameplay' && info.cur && info.cur.gameCore) ? info.cur.gameCore : null;
      var car = core && core.car;
      if (state.god) {
        if (car) {
          if (!this.hookedFor(car)) this.hookCar(car, core);
          var rec = this.hookedFor(car);
          if (rec) this.watch(core, car, info.cur, rec);
        }
      } else if (this.hooked.length) {
        this.unhookAll();
      }
      if (core) { if (state.freeze) this.freezeOn(core); else this.freezeOff(this.timerCore); }
      else this.freezeOff(this.timerCore);
      state.patched = this.hooked.length > 0;
      state.hits = this.hits; state.rescues = this.rescues; state.hooked = this.hooked.length;
    },

    status: function () {
      if (this.hookError) return { text: 'Hook error: ' + this.hookError, cls: 'glc-bad' };
      var info = this.stateInfo();
      if (!info) return { text: 'Game not found in this frame - paste inside the *.gdn.poki.com frame.', cls: 'glc-bad' };
      if (!state.god) return { text: 'Off - you crash and die like normal.', cls: '' };
      if (info.name !== 'gameplay' || !info.cur || !info.cur.gameCore) return { text: 'Armed - waiting for a level to start (' + (info.name || 'loading') + ').', cls: '' };
      var car = info.cur.gameCore.car;
      if (!car) return { text: 'Armed - level loading...', cls: '' };
      if (!this.hookedFor(car)) return { text: 'Armed - waiting for the bike...', cls: 'glc-warn' };
      return { text: 'ACTIVE - crashes cannot kill you. Crash hits absorbed: ' + this.hits + ' \u00b7 rescues: ' + this.rescues + '.', cls: 'glc-ok' };
    },

    freezeStatus: function () {
      if (!state.freeze) return { text: 'Off - the level clock runs normally.', cls: '' };
      if (this.timerCore) return { text: 'ACTIVE - level clock frozen at ' + (Number(this.timerVal) || 0).toFixed(1) + ' s.', cls: 'glc-ok' };
      return { text: 'Armed - the clock freeze applies when a level starts.', cls: '' };
    },

    extra: function () {
      try {
        var info = this.stateInfo(); if (!info) return 'game not found';
        if (info.name === 'gameplay' && info.cur && info.cur.gameCore) {
          var lvl = '?';
          try { lvl = (info.g.state.states.choose_zone.constructor.LevelNum | 0) + 1; } catch (e) { }
          return 'level ' + lvl + ' \u00b7 timer ' + (Number(info.cur.gameCore.timer) || 0).toFixed(1) + 's';
        }
        return info.name || 'loading';
      } catch (e) { return ''; }
    },

    // Extra buttons: only features verified live in this build.
    buttons: [
      {
        id: 'glc-skip', label: 'Skip to Next Level',
        onClick: function () {
          var info = Game.stateInfo();
          if (!info || info.name !== 'gameplay' || !info.cur || typeof info.cur.onPlayNextLevel !== 'function') { toast('Start a level first (Play, then Space), then skip.', 'warn', 4500); return; }
          info.cur.onPlayNextLevel();
          toast('Loading the next level...', 'ok');
        }
      },
      {
        id: 'glc-unlock', label: 'Unlock All Levels (save edit, reloads game)', cls: 'glc-primary',
        onClick: function () {
          var raw;
          try { raw = win.localStorage.getItem(SAVE_KEY); } catch (e) { }
          if (raw == null) { toast('No save found yet - reach the menu once, then try again.', 'warn', 5000); return; }
          var d;
          try { d = JSON.parse(raw); } catch (e) { toast('Save is not valid JSON; nothing changed.', 'bad', 5000); return; }
          if (!d || typeof d !== 'object') { toast('Unexpected save format; nothing changed.', 'bad', 5000); return; }
          var inv = d.invsav || (d.invsav = {});
          if (win.localStorage.getItem(BACKUP_KEY) == null) {
            // one-time original backup, used by "Restore Original Save"
            try { win.localStorage.setItem(BACKUP_KEY, JSON.stringify({ a: raw, b: win.localStorage.getItem(HASH_KEY) })); } catch (e) { }
          }
          var n, k, changed = 0;
          for (n = 1; n <= INTRO_LEVELS; n++) { k = 'ri_' + n + '_r'; if (!(Number(inv[k]) >= 2)) { inv[k] = 2; changed++; } }
          for (n = 1; n <= MAIN_LEVELS; n++) { k = 'r_' + n + '_r'; if (!(Number(inv[k]) >= 2)) { inv[k] = 2; changed++; } }
          var s = JSON.stringify(d);
          try {
            win.localStorage.setItem(SAVE_KEY, s);
            win.localStorage.setItem(HASH_KEY, glcSaveHash(s));
          } catch (e) { toast('Could not write the save: ' + ((e && e.message) || e), 'bad', 5000); return; }
          toast('All ' + (INTRO_LEVELS + MAIN_LEVELS) + ' levels unlocked (' + changed + ' changed) - reloading the game frame; paste the menu again after it loads.', 'ok', 6000);
          setTimeout(function () { try { win.location.reload(); } catch (e) { } }, 350);
        }
      },
      {
        id: 'glc-restore', label: 'Restore Original Save (reloads game)',
        onClick: function () {
          var bk = null;
          try { bk = win.localStorage.getItem(BACKUP_KEY); } catch (e) { }
          if (!bk) { toast('No backup stored yet - the first Unlock All / Restore press saves one.', 'warn', 5000); return; }
          var b; try { b = JSON.parse(bk); } catch (e) { toast('Backup is corrupt.', 'bad', 5000); return; }
          try {
            if (b.a == null) win.localStorage.removeItem(SAVE_KEY); else win.localStorage.setItem(SAVE_KEY, b.a);
            if (b.b == null) win.localStorage.removeItem(HASH_KEY); else win.localStorage.setItem(HASH_KEY, b.b);
          } catch (e) { toast('Could not write the save: ' + ((e && e.message) || e), 'bad', 5000); return; }
          toast('Original save restored - reloading the game frame; paste the menu again after it loads.', 'ok', 6000);
          setTimeout(function () { try { win.location.reload(); } catch (e) { } }, 350);
        }
      },
      {
        id: 'glc-reload', label: 'Restart Level (keeps cheats)',
        onClick: function () {
          var info = Game.stateInfo();
          if (!info || info.name !== 'gameplay' || !info.cur || !info.cur.gameCore || typeof info.cur.hardRestart !== 'function') { toast('No level running yet - click Play, then press Space.', 'warn', 4500); return; }
          var core = info.cur.gameCore, wasFrozen = !!state.freeze;
          if (wasFrozen) Game.freezeOff(Game.timerCore);      // let the restart reset the clock to 0
          info.cur.hardRestart();
          if (wasFrozen) Game.freezeOn(core);
          toast('Level restarted (game hard restart).', 'ok');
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
        try {
          if (CFG.pageRe.test(fw.location.href)) return fw;
          if (CFG.frameTest(fw, fw.document)) return fw;
          queue.push(fw);
        } catch (e2) { /* cross-origin child frame: not reachable from here */ }
      }
    }
    return null;
  }
  var target = findGameWindow();
  if (!target) {
    try { alert(CFG.wrongPageMsg); } catch (e) { }
    console.warn('[GLC] ' + CFG.gameName + ' game frame not found from this context (cross-origin iframe: select the *.gdn.poki.com frame in the console context menu).');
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
    god: true, speed: 1, freeze: false, installed: false, toast: '', toastType: '', toastUntil: 0,
    patched: false, hooked: 0, hits: 0, rescues: 0,
    patchGlobals: [{ name: 'car.processDriverGround', label: 'crash guard', toggle: 'god' }]
  };
  try {
    var saved = JSON.parse(win.localStorage.getItem(CFG.storageKey) || '{}');
    if (typeof saved.god === 'boolean') state.god = saved.god;
    if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
    if (typeof saved.freeze === 'boolean') state.freeze = saved.freeze;
  } catch (e4) { }
  function saveSettings() { try { win.localStorage.setItem(CFG.storageKey, JSON.stringify({ god: state.god, speed: state.speed, freeze: state.freeze })); } catch (e) { } }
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
    '      <div class="glc-row"><span class="glc-row-label">God Mode<small>Crash hits no longer kill or wreck the bike; auto-respawn if one gets through</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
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
    '      <div class="glc-row"><span class="glc-row-label">Timer Freeze<small>Stops the level clock used for best times</small></span><input type="checkbox" class="glc-switch" id="glc-freeze"></div>',
    '      <div class="glc-status" id="glc-freeze-status"></div>',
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
    ui.freeze = q('glc-freeze'); ui.freezeStatus = q('glc-freeze-status');
    ui.god.checked = !!state.god; ui.speed.value = String(state.speed); ui.freeze.checked = !!state.freeze;
    ui.god.addEventListener('change', function () { state.god = !!ui.god.checked; saveSettings(); applyAll(); refreshUI(); ui.god.blur(); });
    ui.freeze.addEventListener('change', function () { state.freeze = !!ui.freeze.checked; saveSettings(); applyAll(); refreshUI(); ui.freeze.blur(); });
    ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
    ui.speed.addEventListener('change', function () { ui.speed.blur(); });
    Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
      b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
    });
    // extra buttons from Game.buttons
    var wrap = q('glc-extra-btns'), sec = q('glc-extra-sec');
    sec.style.display = '';
    (Game.buttons || []).forEach(function (def) {
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'glc-btn' + (def.cls ? ' ' + def.cls : ''); b.id = def.id; b.textContent = def.label;
      b.style.marginBottom = '6px';
      b.addEventListener('click', function () { try { def.onClick(b); } catch (e) { toast('Action failed: ' + ((e && e.message) || e), 'bad', 5000); } b.blur(); });
      wrap.appendChild(b);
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
    var fs = { text: '', cls: '' };
    try { fs = Game.freezeStatus() || fs; } catch (e1) { fs = { text: 'freeze status error', cls: 'glc-bad' }; }
    var sv = state.speed.toFixed(2) + '\u00d7';
    if (ui.godStatus.textContent !== st.text) ui.godStatus.textContent = st.text;
    var scls = 'glc-status ' + (st.cls || '');
    if (ui.godStatus.className !== scls) ui.godStatus.className = scls;
    if (ui.freezeStatus) {
      if (ui.freezeStatus.textContent !== fs.text) ui.freezeStatus.textContent = fs.text;
      var fcls = 'glc-status ' + (fs.cls || '');
      if (ui.freezeStatus.className !== fcls) ui.freezeStatus.className = fcls;
    }
    if (doc.activeElement !== ui.god) ui.god.checked = !!state.god;
    if (ui.freeze && doc.activeElement !== ui.freeze) ui.freeze.checked = !!state.freeze;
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
