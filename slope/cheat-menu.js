/*
 * ============================================================================
 *  SLOPE — CHEAT MENU  (single-file paste-in console snippet)
 *  For the official Y8 Unity WebGL build:
 *    https://storage.y8.com/y8-studio/unity_webgl/Gani/slope_2026_v2/
 *    (build output.loader.js / output.data.gz / output.framework.js.gz /
 *     output.wasm.gz — Unity 2022.3.62f3, IL2CPP wasm, 65,685 functions)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Open the game page directly:
 *       https://storage.y8.com/y8-studio/unity_webgl/Gani/slope_2026_v2/
 *       (On y8.com the game runs in a cross-origin storage.y8.com frame, so a
 *       snippet pasted on the y8.com page cannot reach it. You can also click
 *       Play on y8.com, then pick the storage.y8.com frame in the DevTools
 *       console context menu and paste this file there.)
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *    3. The page reloads into a clean standalone game window with the cheat
 *       panel in the top-right corner. F5 loads the original page = vanilla.
 *
 *  CHEATS
 *    - God Mode (No Death): a wasm-level guard on PlayMaker's Fsm.Event
 *      swallows the "collide death" event, so obstacles bounce you instead
 *      of ending the run. If you roll off the track, the normal fall and
 *      game-over play out; the menu then presses Again for you (replays the
 *      game's own resetPressed call) as soon as the game-over screen is
 *      ready, so the run restarts from the start line with the game's own,
 *      complete reset flow (the run score restarts from 0). A low-frame-rate
 *      safety net (player pressing keys, no game event for 8 s) replays the
 *      global Reset Game broadcast if the ball ever leaves the playfield
 *      without triggering the fall zone.
 *    - Time Warp: 0.25x - 3.00x game speed (Unity virtual clock), live.
 *    - High Score editor: sets the local HighScoreSlope record to 999,999
 *      (IndexedDB PlayerPrefs, automatic backup; Restore Original Save).
 *    - Reload Game: restarts the rewritten game with cheats + settings kept.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: Slope v1.3 (Unity 2022.3.62f3, Y8 build
 *  "slope_2026_v2", wasm 26,569,607 B). A different build needs fresh
 *  function indices (see README / info panel).
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_BASE = 'https://storage.y8.com/y8-studio/unity_webgl/Gani/slope_2026_v2/';
  var GAME_PATH_RE = /^\/y8-studio\/unity_webgl\/Gani\/slope_2026_v2(\/|$)/;
  var GAME_BUILD = {
    loaderUrl: 'Build/output.loader.js',
    dataUrl: 'Build/output.data.gz',
    frameworkUrl: 'Build/output.framework.js.gz',
    codeUrl: 'Build/output.wasm.gz',
    productVersion: '1.3'
  };

  /* ------------------------------------------------------------------------
   *  PATCH TABLE (WebAssembly indices for the Y8 slope_2026_v2 build)
   *  - func 1361  = HutongGames.PlayMaker.Fsm.Event(FsmEventTarget, FsmEvent,
   *                 MethodInfo*) — every "send event to an FSM" call lands here.
   *                 Its prologue gets three observer calls (so the menu can
   *                 read each event's name and remember the game's own
   *                 resetPressed call) and a guard: while global __glc_g0 != 0,
   *                 events named "collide death" or "fall death" return
   *                 immediately, i.e. the EventManager never hears about them.
   *                 The prologue uses scratch local 4 of Fsm.Event (this build
   *                 declares three i32 locals), reads the .NET string length at
   *                 [name+8] and UTF-16 chars at [name+12], and compares the
   *                 full event name before returning.
   *  - import 62  = a.ia (_JS_Video_Destroy, i32->void)          observer p0
   *    import 77  = a.xa (_JS_MobileKeyboard_Hide, i32->void)    observer p1
   *    import 146 = a.Mb (_JS_Video_Pause, i32->void)            observer p2
   *    All three are (i32)->void Unity video/keyboard imports the game never
   *    calls; they are replaced by our own JS observers inside the instantiate
   *    hooks.
   *  - exported globals/functions added by the patcher:
   *      __glc_g0      mutable i32 flag (1 = God Mode guard armed)
   *      __glc_fsmEvent  re-export of func 1361 (used to replay a recorded
   *                      resetPressed call for the fall auto-rewind)
   * ---------------------------------------------------------------------- */
  var PATCH = {
    funcEvent: 1361,
    impP0: 62,
    impP1: 77,
    impP2: 146,
    deathEvents: ['collide death'],
    flagName: '__glc_g0',
    funcExportName: '__glc_fsmEvent'
  };

  /* ========================================================================
   *  1. WASM BINARY PATCHER  (serialised into the game frame)
   * ====================================================================== */
  function glcWasmFactory() {
    'use strict';
    function rdU(b, st) { var r = 0, s = 0, x; do { x = b[st.i++]; r |= (x & 127) << s; s += 7; } while (x & 128); return r >>> 0; }
    function lebU(v) { var o = []; v >>>= 0; do { var x = v & 127; v >>>= 7; if (v) x |= 128; o.push(x); } while (v); return o; }
    function sleb(v) { var o = []; v |= 0; while (true) { var b = v & 127; v >>= 7; if ((v === 0 && !(b & 64)) || (v === -1 && (b & 64))) { o.push(b); break; } o.push(b | 128); } return o; }
    function parseSections(b) {
      if (b[0] !== 0 || b[1] !== 0x61 || b[2] !== 0x73 || b[3] !== 0x6d) throw new Error('not a wasm module');
      var secs = [], p = 8;
      while (p < b.length) {
        var id = b[p]; var st = { i: p + 1 }; var size = rdU(b, st); var ps = st.i;
        if (ps + size > b.length) throw new Error('wasm section overrun');
        secs.push({ id: id, idOff: p, payloadStart: ps, payloadEnd: ps + size, end: ps + size });
        p = ps + size;
      }
      return secs;
    }
    function countImports(b, sec) {
      var st = { i: sec.payloadStart }; var n = rdU(b, st), funcs = 0, globals = 0;
      for (var k = 0; k < n; k++) {
        var ml = rdU(b, st); st.i += ml; var nl = rdU(b, st); st.i += nl; var kind = b[st.i++];
        if (kind === 0) { rdU(b, st); funcs++; }
        else if (kind === 1) { st.i++; var fl = rdU(b, st); rdU(b, st); if (fl & 1) rdU(b, st); }
        else if (kind === 2) { var f2 = rdU(b, st); rdU(b, st); if (f2 & 1) rdU(b, st); }
        else if (kind === 3) { st.i += 2; globals++; }
        else throw new Error('unsupported import kind ' + kind);
      }
      return { funcs: funcs, globals: globals };
    }
    function parseCode(b, sec) {
      var st = { i: sec.payloadStart }; var n = rdU(b, st); var out = [];
      for (var k = 0; k < n; k++) {
        var size = rdU(b, st); var start = st.i, end = start + size;
        var lst = { i: st.i }; var cnt = rdU(b, lst);
        for (var g = 0; g < cnt; g++) { rdU(b, lst); lst.i++; }
        out.push({ start: start, localsEnd: lst.i, bodyEnd: end, size: size });
        st.i = end;
      }
      if (st.i !== sec.payloadEnd) throw new Error('code section length mismatch');
      return out;
    }
    // if (name.length == nm.length && every UTF-16 chunk equals nm) return;
    // operand: local 4 = pointer to the .NET string object.
    function strGuard(nm) {
      var cu = []; for (var i = 0; i < nm.length; i++) cu.push(nm.charCodeAt(i));
      var tests = [{ i32: true, off: 8, val: nm.length }];
      var off = 12, ci = 0;
      while (ci + 1 < cu.length) { tests.push({ i32: true, off: off, val: (cu[ci] | (cu[ci + 1] << 16)) >>> 0 }); off += 4; ci += 2; }
      if (ci < cu.length) tests.push({ i32: false, off: off, val: cu[ci] });
      var inner = [0x0f]; // return
      for (var k = tests.length - 1; k >= 0; k--) {
        var t = tests[k];
        var cond = [0x20, 4, t.i32 ? 0x28 : 0x2f, t.i32 ? 0x02 : 0x01].concat(lebU(t.off), [0x41], sleb(t.val), [0x46, 0x04, 0x40]);
        inner = cond.concat(inner, [0x0b]);
      }
      return inner;
    }
    // Fsm.Event(FsmEventTarget eventTarget, FsmEvent fsmEvent, MethodInfo* method)
    // -> locals: p0=this (Fsm*), p1=eventTarget, p2=fsmEvent, p3=methodInfo; l4 free.
    function buildPrologue(opts, flagGlobal) {
      var b = [];
      // observers (run before the guard so the menu always sees every event)
      b = b.concat([0x20, 0x00, 0x10], lebU(opts.impP0), [0x20, 0x01, 0x10], lebU(opts.impP1), [0x20, 0x02, 0x10], lebU(opts.impP2));
      // if (flag) { if (fsmEvent) { namePtr = fsmEvent->name; if (namePtr) { ...checks...; return; } } }
      b = b.concat([0x23], lebU(flagGlobal), [0x04, 0x40, 0x20, 0x02, 0x04, 0x40, 0x20, 0x02, 0x28, 0x02, 0x08, 0x22, 0x04, 0x04, 0x40]);
      opts.deathEvents.forEach(function (nm) { b = b.concat(strGuard(nm)); });
      b = b.concat([0x0b, 0x0b, 0x0b]);
      return b;
    }
    function patch(bytes, imports, opts, cbs) {
      var b = bytes;
      if (!(b[0] === 0 && b[1] === 0x61 && b[2] === 0x73 && b[3] === 0x6d)) throw new Error('not a wasm module');
      var secs = parseSections(b);
      function one(id) { for (var i = 0; i < secs.length; i++) if (secs[i].id === id) return secs[i]; return null; }
      var codeSec = one(10), globSec = one(6), expSec = one(7), impSec = one(2);
      if (!codeSec || !globSec || !expSec || !impSec) throw new Error('wasm is missing a required section');
      var imp = countImports(b, impSec), nImp = imp.funcs, nImpGlobals = imp.globals;
      var code = parseCode(b, codeSec);
      var gst = { i: globSec.payloadStart }; var nDefGlobals = rdU(b, gst);
      var flagGlobal = nImpGlobals + nDefGlobals;
      var d = opts.funcEvent - nImp;
      if (d < 0 || d >= code.length) throw new Error('Fsm.Event function index ' + opts.funcEvent + ' is outside the defined functions');
      var extra = buildPrologue(opts, flagGlobal);
      // rebuild code section with the prologue inserted after Fsm.Event's local declarations
      var total = lebU(code.length).length;
      for (var k = 0; k < code.length; k++) { var add = k === d ? extra.length : 0; total += lebU(code[k].size + add).length + code[k].size + add; }
      var cp = new Uint8Array(total), op = 0, c0 = lebU(code.length); cp.set(c0, op); op += c0.length;
      for (var k2 = 0; k2 < code.length; k2++) {
        var c = code[k2], sz = lebU(c.size + (k2 === d ? extra.length : 0)); cp.set(sz, op); op += sz.length;
        cp.set(b.subarray(c.start, c.localsEnd), op); op += c.localsEnd - c.start;
        if (k2 === d) { cp.set(extra, op); op += extra.length; }
        cp.set(b.subarray(c.localsEnd, c.bodyEnd), op); op += c.bodyEnd - c.localsEnd;
      }
      // global section: append mutable i32 (init 0) for the guard flag
      var gOld = b.subarray(globSec.payloadStart, globSec.payloadEnd);
      var gRel = gst.i - globSec.payloadStart;
      var gnew = lebU(nDefGlobals + 1); for (var j = gRel; j < gOld.length; j++) gnew.push(gOld[j]);
      gnew = gnew.concat([0x7f, 0x01, 0x41, 0x00, 0x0b]);
      // export section: append the flag global + the Fsm.Event function re-export
      var eOld = b.subarray(expSec.payloadStart, expSec.payloadEnd); var est = { i: 0 }; var ecnt = rdU(eOld, est);
      var enew = lebU(ecnt + 2); for (var j2 = est.i; j2 < eOld.length; j2++) enew.push(eOld[j2]);
      function addExport(nm, kind, idx) { enew = enew.concat(lebU(nm.length)); for (var q = 0; q < nm.length; q++) enew.push(nm.charCodeAt(q)); enew.push(kind); enew = enew.concat(lebU(idx)); }
      addExport(opts.flagName, 0x03, flagGlobal);
      addExport(opts.funcExportName, 0x00, opts.funcEvent);
      // assemble the new module
      var parts = [b.subarray(0, 8)], last = 8;
      secs.forEach(function (sc) {
        parts.push(b.subarray(last, sc.idOff));
        if (sc.id === 10) parts.push(new Uint8Array([10].concat(lebU(cp.length), Array.prototype.slice.call(cp))));
        else if (sc.id === 6) parts.push(new Uint8Array([6].concat(lebU(gnew.length), gnew)));
        else if (sc.id === 7) parts.push(new Uint8Array([7].concat(lebU(enew.length), enew)));
        else parts.push(b.subarray(sc.idOff, sc.end));
        last = sc.end;
      });
      parts.push(b.subarray(last));
      var len = 0; parts.forEach(function (p) { len += p.length; });
      var out = new Uint8Array(len), o = 0; parts.forEach(function (p) { out.set(p, o); o += p.length; });
      if (imports && imports.a) { imports.a.ia = cbs.p0; imports.a.xa = cbs.p1; imports.a.Mb = cbs.p2; }
      else throw new Error('wasm imports object has no "a" namespace');
      return out;
    }
    return { patch: patch, buildPrologue: buildPrologue, parseSections: parseSections, parseCode: parseCode };
  }

  /* ========================================================================
   *  2. GAME BOOT + CHEAT LOGIC + PANEL  (runs inside the rewritten page)
   * ====================================================================== */
  function glcBoot(cfg) {
    'use strict';
    var win = window, doc = document;
    var STORE_KEY = '__glc_settings_v1', BACKUP_KEY = '__glc_prefs_backup_v1';
    // window survives document.open(), so keep the true natives once; otherwise a
    // reloaded boot would wrap its own virtual clock / timers again.
    var nativeClock = win.__glcNativeClocks || (win.__glcNativeClocks = { perf: performance.now.bind(performance), date: Date.now.bind(Date) });
    var realPerf = nativeClock.perf, realDate = nativeClock.date;
    var state = {
      god: true, speed: 1,
      patched: false, patchError: '', ready: false, loadingPct: 0, loadStartedAt: realPerf(),
      absorbed: 0, rescues: 0, passes: 0, resetSeen: false, resetCall: null,
      calls: {}, deathSettledAt: 0,
      pendingRewind: false, pendingRewindAt: 0, lastRewindAt: -1e9,
      awaitResumeAt: 0, awaitKind: '', rewindTries: 0, rewindRetries: 0, voidRescues: 0,
      lastPlayAt: realPerf(), lastInputAt: 0, lastVoidRescueAt: -1e9,
      bootAt: realPerf(), recent: [],
      saveBusy: false, toast: '', toastType: '', toastUntil: 0,
      gi: null, exp: null, _pendingPrefs: null
    };
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      if (typeof saved.god === 'boolean') state.god = saved.god;
      if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
    } catch (e) { }
    function saveSettings() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { }
    }
    function toast(msg, type, ms) { state.toast = msg; state.toastType = type || ''; state.toastUntil = realPerf() + (ms || 4500); refreshUI(); }
    win.__GLC = state;

    /* ---------------- virtual clock (Time Warp) ---------------- */
    (function installClock() {
      var pV = realPerf(), pR = pV, dV = realDate(), dR = dV;
      function virtualPerf() { var r = realPerf(); pV += (r - pR) * state.speed; pR = r; return pV; }
      function virtualDate() { var r = realDate(); dV += (r - dR) * state.speed; dR = r; return Math.floor(dV); }
      try { Object.defineProperty(performance, 'now', { configurable: true, writable: true, value: virtualPerf }); }
      catch (e) { try { performance.now = virtualPerf; } catch (e2) { } }
      try { Date.now = virtualDate; } catch (e3) { }
      state.virtualNow = virtualPerf;
    })();

    /* ---------------- tracked timers + audio contexts (Reload Game) ---------------- */
    var originals = win.__glcOrigFns || (win.__glcOrigFns = {
      setTimeout: win.setTimeout, setInterval: win.setInterval, requestAnimationFrame: win.requestAnimationFrame,
      clearTimeout: win.clearTimeout, clearInterval: win.clearInterval, cancelAnimationFrame: win.cancelAnimationFrame,
      AudioContext: win.AudioContext || win.webkitAudioContext || null,
      appendChild: Node.prototype.appendChild
    });
    var timerTable = win.__glcTimers = { t: {}, i: {}, r: {} };
    try {
      win.setTimeout = function () { var id = originals.setTimeout.apply(win, arguments); if (id != null) timerTable.t[id] = 1; return id; };
      win.setInterval = function () { var id = originals.setInterval.apply(win, arguments); if (id != null) timerTable.i[id] = 1; return id; };
      if (originals.requestAnimationFrame) {
        win.requestAnimationFrame = function (cb) { var id = originals.requestAnimationFrame.call(win, cb); if (id != null) timerTable.r[id] = 1; return id; };
      }
    } catch (eT) { }
    win.__glcStopPage = function () {
      var T = win.__glcTimers, k;
      if (T) {
        for (k in T.t) { try { originals.clearTimeout.call(win, +k); } catch (e) { } }
        for (k in T.i) { try { originals.clearInterval.call(win, +k); } catch (e2) { } }
        if (originals.cancelAnimationFrame) for (k in T.r) { try { originals.cancelAnimationFrame.call(win, +k); } catch (e3) { } }
        T.t = {}; T.i = {}; T.r = {};
      }
      var cs = win.__glcAudioCtxs || [];
      for (var j = 0; j < cs.length; j++) { try { if (cs[j] && cs[j].state !== 'closed') cs[j].close(); } catch (e4) { } }
      win.__glcAudioCtxs = [];
    };
    // AudioContext wrapper: capture contexts so Reload Game can close them
    (function () {
      var AC = originals.AudioContext;
      if (!AC || AC.__glcWrapped) return;
      var Wrapped = function (opts) {
        var ctx = new AC(opts);
        (win.__glcAudioCtxs = win.__glcAudioCtxs || []).push(ctx);
        try { win._unityAudioCtx = ctx; } catch (e) { }
        return ctx;
      };
      Wrapped.prototype = AC.prototype;
      try { Wrapped.__glcWrapped = true; } catch (e) { }
      try { win.AudioContext = Wrapped; win.webkitAudioContext = Wrapped; } catch (e2) { }
    })();

    /* ---------------- wasm patch hooks + event observation ---------------- */
    var wasmMem = null, wasmExp = null;
    var evNameCache = {}, curArgs = [0, 0, 0];
    // WebAssembly survives document.open() with the rest of window: keep the true native
    // instantiate functions once so a Reload Game boot wraps the natives again instead of
    // chaining onto the previous boot's wrappers (which would patch the wasm twice).
    var nativeWasm = win.__glcWasmNatives || (win.__glcWasmNatives = {
      instantiate: WebAssembly.instantiate.bind(WebAssembly),
      instantiateStreaming: WebAssembly.instantiateStreaming ? WebAssembly.instantiateStreaming.bind(WebAssembly) : null
    });
    var realInstantiate = nativeWasm.instantiate;
    var realInstantiateStreaming = nativeWasm.instantiateStreaming;

    function views() { if (!wasmMem) return null; var buf = wasmMem.buffer; return { u8: new Uint8Array(buf), u32: new Uint32Array(buf) }; }
    function readDotNetString(ptr) {
      if (!ptr) return null;
      var v = views(); if (!v) return null;
      ptr = ptr >>> 0;
      if (ptr + 12 > v.u8.length) return null;
      var len = v.u32[(ptr + 8) >> 2];
      if (!(len > 0 && len <= 64) || ptr + 12 + len * 2 > v.u8.length) return null;
      var s = '';
      for (var i = 0; i < len; i++) {
        var ch = v.u8[ptr + 12 + i * 2] | (v.u8[ptr + 13 + i * 2] << 8);
        if (ch < 32 || ch > 126) return null;
        s += String.fromCharCode(ch);
      }
      return s;
    }
    // FsmEvent layout (IL2CPP): +8 = name (System.String*); String: +8 length, +12 UTF-16 chars.
    function eventName(evPtr) {
      if (!evPtr) return null;
      var cached = evNameCache[evPtr]; if (cached !== undefined) return cached;
      var v = views(); if (!v) return null;
      var e = evPtr >>> 0; if (e + 12 > v.u8.length) return null;
      var n = readDotNetString(v.u32[(e + 8) >> 2]);
      if (n) evNameCache[evPtr] = n;
      return n;
    }
    function onP0(v) { curArgs[0] = v | 0; }
    function onP1(v) { curArgs[1] = v | 0; }
    function onP2(v) {
      curArgs[2] = v | 0;
      var nm = eventName(curArgs[2]);
      if (!nm) return;
      // Remember the last Fsm.Event call for each event name (sender FSM, event target,
      // FsmEvent pointer). The menu replays one of these calls for the fall auto-rewind.
      state.calls[nm] = [curArgs[0], curArgs[1], curArgs[2]];
      // tiny diagnostic ring (last event names + relative ms) exposed on window.__GLC
      state.recent.push([Math.round(realPerf() - state.bootAt), nm]);
      if (state.recent.length > 200) state.recent.shift();
      var nowEv = realPerf();
      // activity bookkeeping: input events (LeftBegan/LeftEnded/RightBegan/RightEnded) only
      // prove the player is pressing keys; every other observed event proves the world is live.
      if (nm === 'LeftBegan' || nm === 'LeftEnded' || nm === 'RightBegan' || nm === 'RightEnded') state.lastInputAt = nowEv;
      else state.lastPlayAt = nowEv;
      if (state.awaitResumeAt && (nm === 'TRIGGER ENTER' || nm === 'Pass' || nm === 'killPlayer' || nm === 'entered' || nm === 'collide death' || nm === 'SpeedUp' || nm === 'SpeedUpNoSpawn')) {
        // the world answered after a replay: the run is live again
        state.awaitResumeAt = 0; state.rewindTries = 0; state.awaitKind = '';
      }
      if (nm === 'Pass') { state.passes++; return; }
      if (nm === 'resetPressed') {
        // the game's own Play / Again button call: EventManager sends itself resetPressed
        state.resetCall = [curArgs[0], curArgs[1], curArgs[2]];
        state.resetSeen = true;
        return;
      }
      if (nm === 'collide death') { if (state.god) { state.absorbed++; } return; }
      if (nm === 'fall death') {
        if (!state.god) return;
        // "fall death" is NOT swallowed: the game plays its normal fall / game-over
        // sequence. The menu then auto-presses Again for you (replays the recorded
        // resetPressed call) so the run restarts from the start line with the game's
        // own, complete reset flow.
        state.absorbed++;
        if (!state.pendingRewind && !state.awaitResumeAt) { state.pendingRewind = true; state.pendingRewindAt = realPerf(); state.deathSettledAt = 0; }
        return;
      }
      // Signals that the EventManager has finished the death handling and sits in its
      // game-over state (CompareHighScore / score screen), i.e. it will accept resetPressed.
      if (state.pendingRewind && (nm === 'DonotHasKey' || nm === 'HasKey' || nm === 'NotBestScore' || nm === 'BestScore' || nm === 'NewBestScore' || nm === 'death complete')) {
        if (!state.deathSettledAt) state.deathSettledAt = realPerf();
      }
    }
    function wireExports(res) {
      var ex = res && res.instance && res.instance.exports;
      if (ex) {
        wasmExp = ex; wasmMem = (ex.yh && ex.yh.buffer) ? ex.yh : null;
        evNameCache = {}; curArgs = [0, 0, 0]; state.calls = {}; state.resetCall = null; state.resetSeen = false; state.pendingRewind = false; state.deathSettledAt = 0; state.awaitResumeAt = 0; state.awaitKind = ''; state.rewindTries = 0; state.lastPlayAt = realPerf(); state.lastInputAt = 0;
        if (ex[cfg.patch.flagName] && typeof ex[cfg.patch.funcExportName] === 'function') {
          state.patched = true; state.patchError = '';
          state.patchGlobals = [{ name: cfg.patch.flagName, label: 'Fsm.Event collide-death guard', toggle: 'god' }];
          state.exp = ex;
          ex[cfg.patch.flagName].value = state.god ? 1 : 0;
        } else if (!state.patchError) {
          state.patchError = 'patched module is missing its guard exports';
        }
      }
      return res;
    }
    function patchAndInstantiate(bytes, imports, useStreamingFallback) {
      var out = null;
      try {
        out = GLCW.patch(bytes, imports, cfg.patch, { p0: onP0, p1: onP1, p2: onP2 });
      } catch (e) {
        state.patchError = 'wasm patch failed: ' + ((e && e.message) || e);
        try { console.error('[GLC] wasm patch failed', e); } catch (e2) { }
        out = null;
      }
      return realInstantiate(out || bytes, imports).then(wireExports);
    }
    WebAssembly.instantiate = function (source, imports) {
      try {
        if (source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
          var u = source instanceof ArrayBuffer ? new Uint8Array(source) : new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
          if (u.length > 8 && u[0] === 0 && u[1] === 0x61 && u[2] === 0x73 && u[3] === 0x6d) return patchAndInstantiate(u, imports, false);
        }
      } catch (e) { state.patchError = 'wasm hook error: ' + ((e && e.message) || e); }
      return realInstantiate(source, imports).then(wireExports);
    };
    if (realInstantiateStreaming) {
      WebAssembly.instantiateStreaming = function (source, imports) {
        return Promise.resolve(source).then(function (resp) { return resp.arrayBuffer(); }).then(function (buf) {
          var u = new Uint8Array(buf);
          if (u.length > 8 && u[0] === 0 && u[1] === 0x61 && u[2] === 0x73 && u[3] === 0x6d) return patchAndInstantiate(u, imports, true);
          return realInstantiate(buf, imports).then(wireExports);
        });
      };
    }

    function applyFlags() {
      try { if (wasmExp && wasmExp[cfg.patch.flagName]) wasmExp[cfg.patch.flagName].value = state.god ? 1 : 0; } catch (e) { }
    }

    /* ---------------- PlayerPrefs (IndexedDB /idbfs) save editor ---------------- */
    // Format verified on this build (Unity 2022.3 WebGL, typed PlayerPrefs):
    //   0x00..0x0F  header: "UnityPrf" + 8 opaque bytes (copied verbatim)
    //   entries sorted by key bytes: u8 keyLen | key | u8 tag:
    //     0xFE -> int32 LE (4 bytes)    0xFD -> float32 LE (4 bytes)
    //     any other byte N -> string of N bytes (N is the length, max 252)
    // A fresh profile has no /idbfs records until the first run ends; the
    // High Score button therefore creates the record itself when missing.
    var PREFS_DB = '/idbfs', PREFS_STORE = 'FILE_DATA';
    var DEFAULT_PREFS_KEY = '/idbfs/9bfbcc31404176a11c82976637bff1fa/PlayerPrefs';
    var PREFS_HEADER = [0x55, 0x6e, 0x69, 0x74, 0x79, 0x50, 0x72, 0x66, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x10, 0x00];
    function b64FromBytes(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] & 255); return btoa(s); }
    function bytesFromB64(b64) { var s = atob(b64); var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
    function bytesEqual(a, b) { if (!a || !b || a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
    function parsePrefs(bytes) {
      var b = bytes;
      if (!b || b.length < 16) throw new Error('PlayerPrefs record too short');
      var magic = String.fromCharCode(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]);
      if (magic !== 'UnityPrf') throw new Error('unexpected PlayerPrefs magic "' + magic + '"');
      var p = 16, entries = [];
      while (p < b.length) {
        var kl = b[p++]; if (!kl || p + kl > b.length) throw new Error('bad key length in PlayerPrefs');
        var key = ''; for (var i = 0; i < kl; i++) key += String.fromCharCode(b[p + i]); p += kl;
        if (p >= b.length) throw new Error('missing value type for key "' + key + '"');
        var tag = b[p++];
        if (tag === 0xFE) {
          if (p + 4 > b.length) throw new Error('truncated int for "' + key + '"');
          var v = (b[p] | (b[p + 1] << 8) | (b[p + 2] << 16) | (b[p + 3] << 24));
          entries.push({ key: key, type: 'int', value: v }); p += 4;
        } else if (tag === 0xFD) {
          if (p + 4 > b.length) throw new Error('truncated float for "' + key + '"');
          var fv = new DataView(b.buffer, b.byteOffset + p, 4).getFloat32(0, true);
          entries.push({ key: key, type: 'float', value: fv }); p += 4;
        } else {
          if (p + tag > b.length) throw new Error('truncated string for "' + key + '"');
          var str = ''; for (var j = 0; j < tag; j++) str += String.fromCharCode(b[p + j]);
          entries.push({ key: key, type: 'string', value: str }); p += tag;
        }
      }
      return { header: Array.prototype.slice.call(b.subarray(0, 16)), entries: entries };
    }
    function serializePrefs(pr) {
      var out = pr.header.slice();
      function pushStr(s) { for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 255); }
      function pushI32(v) { out.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255); }
      var entries = pr.entries.slice().sort(function (a, b) { return a.key < b.key ? -1 : (a.key > b.key ? 1 : 0); });
      entries.forEach(function (e) {
        if (e.key.length > 255) throw new Error('key too long');
        out.push(e.key.length); pushStr(e.key);
        if (e.type === 'int') { out.push(0xFE); pushI32(e.value | 0); }
        else if (e.type === 'float') { out.push(0xFD); var dv = new DataView(new ArrayBuffer(4)); dv.setFloat32(0, e.value, true); out.push(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)); }
        else { var sv = String(e.value); if (sv.length > 252) throw new Error('string value too long for this PlayerPrefs format'); out.push(sv.length); pushStr(sv); }
      });
      return new Uint8Array(out);
    }
    function highScoreTransform(cur) {
      var pr = cur ? parsePrefs(new Uint8Array(cur)) : { header: PREFS_HEADER.slice(), entries: [] };
      var hit = null; pr.entries.forEach(function (e) { if (e.key === 'HighScoreSlope') hit = e; });
      if (hit) { hit.type = 'int'; hit.value = cfg.maxHighScore || 999999; }
      else pr.entries.push({ key: 'HighScoreSlope', type: 'int', value: cfg.maxHighScore || 999999 });
      return serializePrefs(pr);
    }
    function idbReq(req) { return new Promise(function (res, rej) { req.onsuccess = function () { res(req.result); }; req.onerror = function () { rej(req.error || new Error('IndexedDB request failed')); }; }); }
    function idbOpen() {
      // open the game's own /idbfs DB; if this profile has never saved, create it with
      // the same version/schema the Unity build uses (v21, FILE_DATA + timestamp index).
      return Promise.resolve().then(function () {
        if (!indexedDB.databases) return undefined;
        return indexedDB.databases().then(function (list) { var found = null; (list || []).forEach(function (d) { if (d.name === PREFS_DB) found = d; }); return found; }).catch(function () { return undefined; });
      }).then(function (info) {
        return new Promise(function (resolve, reject) {
          var req = (info === null) ? indexedDB.open(PREFS_DB, 21) : indexedDB.open(PREFS_DB);
          req.onupgradeneeded = function () {
            var db = req.result;
            if (!db.objectStoreNames.contains(PREFS_STORE)) { var st = db.createObjectStore(PREFS_STORE); try { st.createIndex('timestamp', 'timestamp', { unique: false }); } catch (e) { } }
          };
          req.onerror = function () { reject(req.error || new Error('IndexedDB open failed')); };
          req.onsuccess = function () { resolve(req.result); };
        });
      });
    }
    function withDb(fn) {
      return idbOpen().then(function (db) {
        return Promise.resolve().then(function () { return fn(db); }).then(function (r) { try { db.close(); } catch (e) { } return r; },
          function (e) { try { db.close(); } catch (e2) { } throw e; });
      });
    }
    function readPrefsRecord() {
      return withDb(function (db) {
        var tx = db.transaction(PREFS_STORE, 'readonly'), store = tx.objectStore(PREFS_STORE);
        return idbReq(store.getAllKeys()).then(function (keys) {
          var k = null; (keys || []).forEach(function (kk) { if (/\/PlayerPrefs$/.test(String(kk))) k = kk; });
          if (k == null) return null;
          return idbReq(store.get(k)).then(function (rec) { return rec ? { key: k, rec: rec, bytes: new Uint8Array(rec.contents) } : null; });
        });
      });
    }
    function putRecord(key, rec) {
      return withDb(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(PREFS_STORE, 'readwrite');
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { reject(tx.error || new Error('transaction error')); };
          tx.onabort = function () { reject(tx.error || new Error('transaction aborted')); };
          tx.objectStore(PREFS_STORE).put(rec, key);
        });
      });
    }
    function deleteRecord(key) {
      return withDb(function (db) {
        return new Promise(function (resolve, reject) {
          var tx = db.transaction(PREFS_STORE, 'readwrite');
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { reject(tx.error || new Error('transaction error')); };
          tx.onabort = function () { reject(tx.error || new Error('transaction aborted')); };
          tx.objectStore(PREFS_STORE).delete(key);
        });
      });
    }
    // bytes === null deletes the PlayerPrefs record (restoring a profile that had no save yet)
    function writePrefsBytes(bytes) {
      return readPrefsRecord().then(function (cur) {
        if (bytes === null) {
          if (!cur) return true;
          var dirKey = String(cur.key).replace(/\/PlayerPrefs$/, '');
          return withDb(function (db) {
            var tx = db.transaction(PREFS_STORE, 'readonly'), store = tx.objectStore(PREFS_STORE);
            return idbReq(store.getAllKeys()).then(function (keys) {
              return { others: (keys || []).filter(function (k) { return k !== cur.key && k !== dirKey; }), hasDir: (keys || []).some(function (k) { return k === dirKey; }) };
            });
          }).then(function (info) {
            return deleteRecord(cur.key).then(function () {
              // only drop the /idbfs/<hash> directory record if nothing else lives there
              if (info.hasDir && info.others.length === 0) return deleteRecord(dirKey).catch(function () { return true; });
              return true;
            });
          });
        }
        if (cur) {
          var rec = cur.rec, out = {};
          for (var k in rec) out[k] = rec[k];
          out.contents = bytes;
          return putRecord(cur.key, out);
        }
        var key = DEFAULT_PREFS_KEY, dirKey2 = key.replace(/\/PlayerPrefs$/, '');
        return deleteRecord(dirKey2).catch(function () { return true; }).then(function () {
          return putRecord(dirKey2, { timestamp: new Date(), mode: 16877 });
        }).then(function () {
          return putRecord(key, { timestamp: new Date(), mode: 33206, contents: bytes });
        });
      });
    }
    function delayReal(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
    function setPending(obj) {
      try { if (obj) localStorage.setItem('__glc_prefs_pending_v1', JSON.stringify(obj)); else localStorage.removeItem('__glc_prefs_pending_v1'); } catch (e) { }
    }
    function getPending() { try { var raw = localStorage.getItem('__glc_prefs_pending_v1'); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
    // Runs in the NEW document before the game boots: make sure the edited record is on
    // disk, wait, read it back and retry until the bytes match (the game must start with it).
    function applyPendingPrefs() {
      var pend = getPending();
      if (!pend) return Promise.resolve(false);
      var want = pend.op === 'delete' ? null : bytesFromB64(pend.b64);
      var tries = 0;
      function attempt() {
        tries++;
        return writePrefsBytes(want).then(function () { return delayReal(350); }).then(function () { return readPrefsRecord(); }).then(function (cur) {
          var ok = want === null ? !cur : (cur && bytesEqual(cur.bytes, want));
          if (ok) { setPending(null); return true; }
          if (tries < 6) return delayReal(200).then(attempt);
          return false;
        });
      }
      return attempt().catch(function (e) { console.warn('[GLC] pending prefs write failed', e); return false; });
    }
    function setHighScore() {
      if (state.saveBusy) return;
      state.saveBusy = true; refreshUI();
      readPrefsRecord().then(function (cur) {
        var next = highScoreTransform(cur ? cur.bytes : null);
        if (!localStorage.getItem(BACKUP_KEY)) {
          try { localStorage.setItem(BACKUP_KEY, JSON.stringify(cur ? { existed: true, b64: b64FromBytes(cur.bytes) } : { existed: false })); } catch (e) { }
        }
        return writePrefsBytes(next).then(function () { setPending({ op: 'put', b64: b64FromBytes(next) }); });
      }).then(function () {
        toast('High score written. Reloading game...', 'ok', 4000);
        return delayReal(250);
      }).then(function () { reloadSelf(); })
        .catch(function (err) { state.saveBusy = false; toast('High score edit failed: ' + ((err && err.message) || err), 'bad', 7000); refreshUI(); });
    }
    function restoreSave() {
      if (state.saveBusy) return;
      var raw = null; try { raw = localStorage.getItem(BACKUP_KEY); } catch (e) { }
      if (!raw) { toast('No backup stored yet - use Set High Score first.', 'warn', 4500); return; }
      var backup; try { backup = JSON.parse(raw); } catch (e2) { backup = { existed: true, b64: raw }; }
      state.saveBusy = true; refreshUI();
      var want = backup.existed ? bytesFromB64(backup.b64) : null;
      writePrefsBytes(want).then(function () {
        setPending(want === null ? { op: 'delete' } : { op: 'put', b64: backup.b64 });
        try { localStorage.removeItem(BACKUP_KEY); } catch (e3) { }
        toast('Original save restored. Reloading game...', 'ok', 4000);
        return delayReal(250);
      }).then(function () { reloadSelf(); })
        .catch(function (err) { state.saveBusy = false; toast('Restore failed: ' + ((err && err.message) || err), 'bad', 7000); refreshUI(); });
    }

    /* ---------------- Reload Game ---------------- */
    var reloading = false;
    function reloadSelf() {
      if (reloading) return; reloading = true; state.reloading = true;
      try { win.__glcStopPage(); } catch (e) { }
      function rewrite() {
        try {
          if (!win.__glcHtml) { win.location.reload(); return; }
          doc.open(); doc.write(win.__glcHtml); doc.close();
        } catch (e) { try { win.location.reload(); } catch (e2) { } }
      }
      setTimeout(rewrite, 150);
    }

    /* ---------------- boot the game ---------------- */
    function loadScript(src, onload, onerror) {
      var s = doc.createElement('script'); s.src = src; s.async = false;
      s.onload = onload; s.onerror = onerror; doc.head.appendChild(s);
    }
    function bootGame() {
      applyPendingPrefs().then(function () {
        loadScript(cfg.loaderUrl, function () {
          if (typeof win.createUnityInstance !== 'function') { state.patchError = 'loader did not define createUnityInstance'; toast(state.patchError, 'bad', 9000); return; }
          var canvas = doc.getElementById('unity-canvas');
          var config = {
            dataUrl: cfg.dataUrl, frameworkUrl: cfg.frameworkUrl, codeUrl: cfg.codeUrl,
            streamingAssetsUrl: cfg.streamingAssetsUrl || 'StreamingAssets',
            companyName: 'Y8', productName: 'Slope', productVersion: cfg.productVersion || '1.3',
            errorHandler: function (message, filename, lineno) { try { console.error('[GLC][unity]', message, filename, lineno); } catch (e) { } return true; },
            showBanner: function (msg, type) { if (type === 'error') console.error('[GLC][unity banner]', msg); }
          };
          win.createUnityInstance(canvas, config, function (p) {
            state.loadingPct = Math.max(0, Math.min(100, Math.round((p || 0) * 100)));
            var el = doc.getElementById('glc-loadpct'); if (el) el.textContent = state.loadingPct + '%';
          }).then(function (gi) {
            state.gi = gi; win.gameInstance = gi; win.unityInstance = gi;
            state.ready = true; applyFlags(); refreshUI();
          }).catch(function (err) {
            state.patchError = 'Game failed to start: ' + ((err && err.message) || err);
            toast(state.patchError, 'bad', 10000); refreshUI();
          });
        }, function () { state.patchError = 'Could not load ' + cfg.loaderUrl; toast(state.patchError, 'bad', 10000); refreshUI(); });
      });
    }

    /* ---------------- UI ---------------- */
    var CSS = [
      '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
      '#glc-root *{box-sizing:border-box}',
      '#glc-panel{position:absolute;pointer-events:auto;top:74px;right:14px;width:304px;background:linear-gradient(180deg,rgba(10,24,16,.97),rgba(4,12,8,.98));border:1px solid rgba(140,255,58,.26);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
      '#glc-panel.glc-min{width:auto;min-width:236px}',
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
      '.glc-sec-note{font-weight:600;letter-spacing:.2px;text-transform:none;color:#6f8f76;font-size:10px}',
      '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.glc-row-label{font-weight:600;font-size:13px;color:#eef6ff}',
      '.glc-row-label small{display:block;font-weight:500;font-size:10.5px;color:#93af98;margin-top:1px}',
      '.glc-switch{appearance:none;-webkit-appearance:none;width:44px;height:25px;border-radius:999px;background:#26364d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
      '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#cfdcec;transition:left .15s,background .15s}',
      '.glc-switch:checked{background:#259c5a;border-color:rgba(140,255,58,.65)}',
      '.glc-switch:checked::after{left:21px;background:#b6ff5c}',
      '.glc-status{font-size:11px;color:#9fb6d1;min-height:14px}',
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
      '.glc-toast.glc-ok{color:#8cff3a}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}',
      '#glc-loading{position:fixed;inset:0;pointer-events:auto;background:radial-gradient(1200px 600px at 50% 0%,#10321c 0%,#06140c 55%,#020805 100%);display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;z-index:5;color:#dfefff;font-family:"Segoe UI",system-ui,sans-serif;font-weight:700;letter-spacing:.5px}',
      '#glc-loading .glc-logo-big{font-size:28px;font-weight:900;letter-spacing:2.5px;background:linear-gradient(90deg,#8cff3a,#7fe7ff);-webkit-background-clip:text;background-clip:text;color:transparent}',
      '#glc-loading small{font-weight:500;color:#93af98;letter-spacing:.2px}',
      '#glc-loading.hidden{display:none}'
    ].join('\n');

    var PANEL_HTML = [
      '<div id="glc-loading"><div class="glc-logo-big">SLOPE</div><small>cheat loader &middot; loading game build <span id="glc-loadpct">0%</span></small></div>',
      '<div id="glc-panel">',
      '  <div class="glc-head" id="glc-drag">',
      '    <div class="glc-title"><span class="glc-dot"></span>Slope <span class="glc-sub">cheat menu</span></div>',
      '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
      '  </div>',
      '  <div class="glc-body">',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Player</div>',
      '      <div class="glc-row"><span class="glc-row-label">God Mode<small>no death &middot; falls restart at start line</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
      '      <div class="glc-status" id="glc-god-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Time Warp</div>',
      '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
      '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
      '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">High Score <span class="glc-sec-note">local save &middot; backup automatic</span></div>',
      '      <button type="button" class="glc-btn glc-primary" id="glc-unlock">Set High Score to 999,999</button>',
      '      <button type="button" class="glc-btn" id="glc-restore">Restore Original Save</button>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <button type="button" class="glc-btn" id="glc-reload">Reload Game (keep cheats)</button>',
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
      ui.speed = q('glc-speed'); ui.speedVal = q('glc-speed-val'); ui.toast = q('glc-toast'); ui.foot = q('glc-foot');
      ui.loading = q('glc-loading'); ui.unlock = q('glc-unlock'); ui.restore = q('glc-restore'); ui.reload = q('glc-reload'); ui.minbtn = q('glc-minbtn');
      ui.god.checked = !!state.god;
      ui.speed.value = String(state.speed);

      ui.god.addEventListener('change', function () { state.god = !!ui.god.checked; saveSettings(); applyFlags(); refreshUI(); ui.god.blur(); });
      ui.speed.addEventListener('input', function () { setSpeed(parseFloat(ui.speed.value)); });
      ui.speed.addEventListener('change', function () { ui.speed.blur(); });
      Array.prototype.forEach.call(root.querySelectorAll('.glc-chips button'), function (b) {
        b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-speed'))); b.blur(); });
      });
      ui.unlock.addEventListener('click', function () { setHighScore(); ui.unlock.blur(); });
      ui.restore.addEventListener('click', function () { restoreSave(); ui.restore.blur(); });
      ui.reload.addEventListener('click', function () { reloadSelf(); });
      ui.minbtn.addEventListener('click', function (e) {
        e.stopPropagation(); var m = ui.panel.classList.toggle('glc-min');
        ui.minbtn.innerHTML = m ? '+' : '&#8211;'; ui.minbtn.blur();
      });
      ['keydown', 'keyup', 'keypress'].forEach(function (t) {
        root.addEventListener(t, function (e) { if (e.target && e.target.id === 'glc-speed') return; e.stopPropagation(); }, true);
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
      head.addEventListener('pointerup', endDrag); head.addEventListener('pointercancel', endDrag);
    }
    function setSpeed(v) {
      if (!(v >= 0.1 && v <= 5)) return;
      state.speed = Math.round(v * 100) / 100;
      saveSettings(); refreshUI();
    }
    function refreshUI() {
      if (!ui.root) return;
      if (ui.loading && state.ready) ui.loading.classList.add('hidden');
      var st = '', cls = '';
      if (state.patchError) { st = 'Patch error: ' + state.patchError; cls = 'glc-bad'; }
      else if (!state.patched) { st = state.ready ? 'Game loaded, but the wasm guard did not bind.' : 'Loading build...'; cls = state.ready ? 'glc-bad' : ''; }
      else if (!state.ready) { st = 'Armed - waiting for the game to finish loading...'; }
      else if (state.god) {
        st = 'ACTIVE - obstacles cannot kill you';
        st += state.rescues ? ('; falls restarted ' + state.rescues + ' time' + (state.rescues === 1 ? '' : 's') + '.') : '; falls auto-restart at the start line.';
        if (state.absorbed) st += ' Survived ' + state.absorbed + '.';
        cls = 'glc-ok';
      } else { st = 'Off - you crash & fall like normal.'; }
      if (ui.godStatus.textContent !== st) ui.godStatus.textContent = st;
      if (ui.godStatus.className !== 'glc-status ' + cls) ui.godStatus.className = 'glc-status ' + cls;
      if (document.activeElement !== ui.god) ui.god.checked = !!state.god;
      var sv = state.speed.toFixed(2) + '\u00d7';
      if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
      if (document.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
      if (ui.unlock.disabled !== !!state.saveBusy) ui.unlock.disabled = !!state.saveBusy;
      if (ui.restore.disabled !== !!state.saveBusy) ui.restore.disabled = !!state.saveBusy;
      var foot;
      if (state.patchError) foot = 'wasm guard: error \u00b7 clock ' + sv;
      else if (!state.patched) foot = 'wasm guard: waiting for build...';
      else if (!state.ready) foot = 'guard ready \u00b7 waiting for game module...';
      else if (!state.god) foot = 'guard ready (God OFF) \u00b7 survived ' + state.absorbed + ' \u00b7 restarts ' + (state.rescues + state.voidRescues) + ' \u00b7 clock ' + sv;
      else foot = 'guard armed \u00b7 survived ' + state.absorbed + ' \u00b7 restarts ' + (state.rescues + state.voidRescues) + ' \u00b7 clock ' + sv;
      if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
      if (state.toast && realPerf() > state.toastUntil) state.toast = '';
      var tm = state.toast || '';
      if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
      var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
      if (ui.toast.className !== tcls) ui.toast.className = tcls;
    }

    /* ---------------- watchdog: flags, fall auto-rewind, UI ---------------- */
    function replayCall(call) {
      try {
        if (wasmExp && typeof wasmExp[cfg.patch.funcExportName] === 'function' && call) {
          wasmExp[cfg.patch.funcExportName](call[0], call[1], call[2], 0);
          return true;
        }
      } catch (e2) { state.lastRewindError = String((e2 && e2.message) || e2); }
      return false;
    }
    function replayResetEvent() {
      // the game's own Play / Again button call: EventManager receives resetPressed and runs its
      // complete reset flow (ball, spawner, pooled tiles, camera, UI, sound).
      return replayCall(state.calls['resetPressed'] || state.resetCall) || replayCall(state.calls['Reset Game']);
    }
    function replayGlobalReset() {
      // the global "Reset Game" event the Play/Again flow broadcasts to every FSM; used only
      // as a fallback when the ball got stranded without a fall (e.g. tunnelled out of the
      // fall zone at very low frame rates) and the EventManager is not in a reset-ready state.
      return replayCall(state.calls['Reset Game']);
    }
    function tick() {
      // drive the guard flag from the toggle (also re-asserts after reloads)
      if (wasmExp && wasmExp[cfg.patch.flagName]) {
        var want = state.god ? 1 : 0;
        try { if (wasmExp[cfg.patch.flagName].value !== want) wasmExp[cfg.patch.flagName].value = want; } catch (e) { }
      }
      // fall auto-rewind: the fall death played out normally, so the EventManager is in its
      // game-over state. Press Again for the player: replay the recorded resetPressed call once
      // the death handling has settled (or after 1.2 s at the latest), which restarts the run.
      var nowT = realPerf();
      if (state.pendingRewind) {
        var settled = state.deathSettledAt && nowT - state.deathSettledAt > 180;
        var waited = nowT - state.pendingRewindAt > 500;
        if (nowT - state.pendingRewindAt > 6000) { state.pendingRewind = false; }
        else if ((settled || waited) && nowT - state.lastRewindAt > 600) {
          state.pendingRewind = false; state.lastRewindAt = nowT;
          if (replayResetEvent()) {
            state.rescues++; state.rewindTries = 1; state.awaitResumeAt = nowT; state.awaitKind = 'again';
            toast('Fell off - restarted from the start line.', 'ok', 2200);
          }
        }
      } else if (state.awaitResumeAt) {
        var waitRetry = state.awaitKind === 'void' ? 1500 : 700, maxTries = state.awaitKind === 'void' ? 3 : 12;
        if (nowT - state.awaitResumeAt > waitRetry) {
          // Again only works once the EventManager has reached its game-over screen, so the
          // menu presses Again repeatedly (every 700 ms, up to 12 tries) until the world
          // answers (TRIGGER ENTER / score point / collision). If it never answers, the game
          // simply stays on its normal Game Over screen. The 'void' fallback retries the
          // global Reset Game a couple of times instead.
          if (state.rewindTries < maxTries && nowT - state.lastRewindAt > 600) {
            state.lastRewindAt = nowT; state.rewindTries++;
            var okR = state.awaitKind === 'void' ? replayGlobalReset() : replayResetEvent();
            if (okR) { state.rewindRetries++; state.awaitResumeAt = nowT; }
            else { state.awaitResumeAt = 0; state.rewindTries = 0; state.awaitKind = ''; }
          } else { state.awaitResumeAt = 0; state.rewindTries = 0; state.awaitKind = ''; }
        }
      } else if (state.god && state.ready && state.patched) {
        // Void watchdog: with God Mode on, a ball that somehow leaves the playfield without
        // triggering the fall zone would otherwise hang in empty space forever. If the player
        // is actively pressing keys but the world produced no event at all for 8 s, replay the
        // global Reset Game broadcast to put the run back on the start line.
        if (state.lastInputAt && nowT - state.lastInputAt < 2500 && nowT - state.lastPlayAt > 8000 && nowT - state.lastVoidRescueAt > 9000) {
          state.lastVoidRescueAt = nowT;
          if (replayGlobalReset()) {
            state.voidRescues++; state.awaitResumeAt = nowT; state.awaitKind = 'void'; state.rewindTries = 1; state.lastRewindAt = nowT;
            toast('Ball got lost - restarted from the start line.', 'warn', 2200);
          }
        }
      }
      // never let the loading overlay block the game forever
      if (!state.ready && realPerf() - state.loadStartedAt > 45000) {
        state.ready = true; state.patchError = state.patchError || 'game did not report ready in 45s';
        if (ui.loading) ui.loading.classList.add('hidden');
      }
      refreshUI();
    }

    state._diag = {
      realNow: realPerf, applyFlags: applyFlags, tick: tick,
      readPrefsRecord: readPrefsRecord, writePrefsBytes: writePrefsBytes, parsePrefs: parsePrefs, serializePrefs: serializePrefs,
      highScoreTransform: highScoreTransform, setHighScore: setHighScore, restoreSave: restoreSave, reloadSelf: reloadSelf,
      eventName: eventName, callFsmEvent: function (a, b, c) { return wasmExp[cfg.patch.funcExportName](a | 0, b | 0, c | 0, 0); }
    };

    function fitCanvas() {
      var canvas = doc.getElementById('unity-canvas'); if (!canvas) return;
      var w = Math.max(1, win.innerWidth | 0), h = Math.max(1, win.innerHeight | 0);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
    // The game injects the Y8 min-SDK (cdn.y8.com/minimal-sdk/2-0/y8.min.js) at start-up;
    // that SDK adds the consent pop-up, the "More Games" badge and interstitial ad
    // overlays on top of the canvas. Skip that one script so the page stays clean and
    // clicks on Play/Again always reach the game (same trick as stubbing the ad SDK).
    (function blockY8SdkScripts() {
      if (win.__glcSdkBlocked) return; win.__glcSdkBlocked = true;
      try {
        var origAppend = Node.prototype.appendChild;
        Node.prototype.appendChild = function (n) {
          try { if (n && n.tagName === 'SCRIPT' && /cdn\.y8\.com\/minimal-sdk/.test(String(n.src || ''))) return n; } catch (e) { }
          return origAppend.call(this, n);
        };
      } catch (e) { }
    })();
    function init() {
      fitCanvas();
      win.addEventListener('resize', fitCanvas);
      buildUI(); refreshUI(); bootGame();
      try { win.setInterval(tick, 80); } catch (e) { }
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
  }

  /* ========================================================================
   *  3. LAUNCHER  (runs in whatever console context you pasted into)
   * ====================================================================== */
  function isGameWindow(w) {
    try {
      var p = w.location.pathname || '';
      if (GAME_PATH_RE.test(p) && p.indexOf('slope_2026_v2') >= 0) return true;
      if (w.__GLC_OUTER) return true;
      var d = w.document;
      if (d && d.getElementById('unity-canvas') && /slope_2026_v2/.test(String((d.documentElement && d.documentElement.innerHTML) || '').slice(0, 4000))) return true;
    } catch (e) { }
    return false;
  }
  var gameWin = null;
  if (isGameWindow(window)) gameWin = window;
  else {
    var queue = [window], guard = 0;
    while (queue.length && guard++ < 60) {
      var w = queue.shift(), fs;
      try { fs = w.frames; } catch (e) { continue; }
      for (var i = 0; i < fs.length; i++) {
        var fw = fs[i];
        try { if (isGameWindow(fw)) { gameWin = fw; break; } queue.push(fw); } catch (e2) { /* cross-origin frame */ }
      }
      if (gameWin) break;
    }
  }
  if (!gameWin) {
    var msg = 'Slope cheat menu:\n\nThe game frame is not reachable from this console context.\n' +
      'On y8.com, Slope runs inside a cross-origin storage.y8.com frame, so JavaScript pasted on the y8.com page cannot reach it.\n\n' +
      'Open the game page directly and paste this snippet there:\n' + GAME_BASE + '\n\n' +
      '(Or, after pressing Play on y8.com, pick the storage.y8.com frame in the DevTools console context menu.)';
    try { alert(msg); } catch (e3) { }
    console.warn('[GLC] Slope game frame not found from this context. Open ' + GAME_BASE + ' and paste there.');
    return;
  }
  try {
    if (gameWin.__GLC && gameWin.__GLC._diag) {
      var pr = gameWin.document.getElementById('glc-panel'); if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] cheat menu already installed.');
      return;
    }
  } catch (e4) { }

  var loc = gameWin.location, path = loc.pathname || '';
  var base = loc.origin + (path.charAt(path.length - 1) === '/' ? path : path + '/');
  function abs(p) { return base + p; }
  var bootCfg = {
    loaderUrl: abs(GAME_BUILD.loaderUrl),
    dataUrl: abs(GAME_BUILD.dataUrl),
    frameworkUrl: abs(GAME_BUILD.frameworkUrl),
    codeUrl: abs(GAME_BUILD.codeUrl),
    streamingAssetsUrl: abs('StreamingAssets/'),
    productVersion: GAME_BUILD.productVersion,
    patch: PATCH,
    maxHighScore: 999999
  };
  var bootSrc = 'var GLCW = (' + glcWasmFactory.toString() + ')();\n(' +
    glcBoot.toString() + ')(' + JSON.stringify(bootCfg) + ');';
  function clearLegacyPageActivity(w) {
    try { if (typeof w.__glcStopPage === 'function') w.__glcStopPage(); } catch (e) { }
    try {
      var i;
      for (i = 1; i <= 200000; i++) { try { w.clearTimeout(i); } catch (e2) { } try { w.clearInterval(i); } catch (e3) { } }
      if (typeof w.cancelAnimationFrame === 'function') for (i = 1; i <= 200000; i++) { try { w.cancelAnimationFrame(i); } catch (e4) { } }
    } catch (e5) { }
    try {
      var cs = w.__glcAudioCtxs || [];
      for (var j = 0; j < cs.length; j++) { try { if (cs[j] && cs[j].state !== 'closed') cs[j].close(); } catch (e6) { } }
      w.__glcAudioCtxs = [];
    } catch (e7) { }
  }
  function escAttr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  var html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Slope</title>' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden}#unity-canvas{display:block;width:100vw;height:100vh;outline:none;background:#000;touch-action:none}</style>' +
    '</head><body><canvas id="unity-canvas" width="1280" height="800" tabindex="-1"></canvas>' +
    '<script>' + bootSrc.replace(/<\/script/gi, '<\\/script') + '<\/script>' +
    '</body></html>';
  try { gameWin.__glcHtml = html; gameWin.__GLC_OUTER = { guards: 1, funcEvent: PATCH.funcEvent, build: 'slope_2026_v2' }; } catch (e8) { }
  console.log('[GLC] injecting Slope cheat loader into ' + gameWin.location.href);
  var rewriteDelay = 150;
  try { if (gameWin.document.readyState === 'loading') rewriteDelay = 40; } catch (e9) { }
  clearLegacyPageActivity(gameWin);
  setTimeout(function () {
    try {
      gameWin.document.open();
      gameWin.document.write(html);
      gameWin.document.close();
    } catch (e10) { console.error('[GLC] could not rewrite game document', e10); }
  }, rewriteDelay);
})();
