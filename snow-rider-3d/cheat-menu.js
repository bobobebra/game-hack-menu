/*
 * ============================================================================
 *  SNOW RIDER 3D — CHEAT MENU  (single-file paste-in console snippet)
 *  For https://snowrider3d.com/  (game build snow-rider-3d_gd_v5_0_6_6)
 * ----------------------------------------------------------------------------
 *  HOW TO USE (console snippet)
 *    1. Snow Rider 3D runs in a cross-origin GameDistribution frame, so open
 *       the playable game frame as its own tab:
 *       https://html5.gamedistribution.com/rvvASMiM/3b79a8537ebc414fb4f9672a9b8c68c8/index.html
 *    2. Press F12 -> Console, paste this whole file, press Enter.
 *       (Or, after clicking Play on snowrider3d.com, choose the
 *       html5.gamedistribution.com frame in the DevTools console context menu.)
 *    3. The frame reloads into a clean standalone game window with the cheat
 *       panel in the top-right corner. F5 reloads the original page = vanilla.
 *    Easier: install snow-rider-3d-cheat.user.js in Tampermonkey — it runs this
 *    same loader automatically inside the game frame when you press Play.
 *
 *  CHEATS
 *    - God Mode (No Death): blocks GameControl.OnEnd + every crash trigger at
 *      the wasm level, and auto-rescues the sled if it falls off the course.
 *    - Time Warp: 0.25x - 3.00x game speed (Unity virtual clock), live.
 *    - Save Editor: 9,999,999 gifts, top best scores and 6 sleighs unlocked
 *      (the other 5 are buyable with the gifts). Automatic backup;
 *      Restore Original Save puts the original save back.
 *    - Free rewarded ads: the GameDistribution SDK is stubbed, so reward ads
 *      (revive / double gifts / free gifts) resolve as success instantly and
 *      no ad breaks interrupt the game.
 *    - Reload Game: restarts the rewritten game with cheats + settings kept.
 *
 *  Everything runs locally in your browser. No data leaves the page.
 *  Build-specific: Snow Rider 3D v5.0.6.6 (Unity 6000.4.5f1, wasm etag
 *  866894756fcd02a40b52fa625ba906b2-2). A different build needs fresh offsets.
 * ============================================================================
 */
(function () {
  'use strict';

  var GAME_BUILD = {
    loaderUrl: 'Build/snow-rider-3d_gd_v5_0_6_6.loader.js',
    dataUrl: 'Build/snow-rider-3d_gd_v5_0_6_6.data.unityweb',
    frameworkUrl: 'Build/snow-rider-3d_gd_v5_0_6_6.framework.js.unityweb',
    codeUrl: 'Build/snow-rider-3d_gd_v5_0_6_6.wasm.unityweb',
    productVersion: '4.9'
  };
  var LEAF_URL = 'https://html5.gamedistribution.com/rvvASMiM/3b79a8537ebc414fb4f9672a9b8c68c8/index.html';
  var LEAF_PATH_RE = /\/rvvASMiM\/3b79a8537ebc414fb4f9672a9b8c68c8\/(index\.html)?$/;

  /* ------------------------------------------------------------------------
   *  PATCH TABLE  (WebAssembly function indices for snow-rider-3d_gd_v5_0_6_6)
   *  - func 1553  = UnityEngine.Events.UnityEvent.Invoke
   *                 conditional guard: skip Invoke() only when `this` is the
   *                 GameControl.OnEnd UnityEvent -> every fail path is silent.
   *  - func 30218 = PlayerControl.Collision        (obstacle crash)
   *  - func 30383 = PlayerControl.FellIn           (cracked-ice fall)
   *  - func 30856 = FlipMechanic.CrashLanding      (bad flip landing)
   *  - func 66082 = EnemyAI.OnCollisionEnter       (enemy/online collision)
   *  All four triggers return immediately while the same God flag is 1.
   *  - func 30447 = PlayerControl.ResetSledAfterAd, exported as __glc_rescue;
   *                 called by the watchdog when the player falls out of bounds.
   * ---------------------------------------------------------------------- */
  var GUARDS = [
    { funcIndex: 1553, flagGlobal: 2, evGlobal: 3, label: 'UnityEvent.Invoke [GameControl.OnEnd]' },
    { funcIndex: 30218, flagGlobal: 2, returnType: 'void', label: 'PlayerControl.Collision' },
    { funcIndex: 30383, flagGlobal: 2, returnType: 'void', label: 'PlayerControl.FellIn' },
    { funcIndex: 30856, flagGlobal: 2, returnType: 'void', label: 'FlipMechanic.CrashLanding' },
    { funcIndex: 66082, flagGlobal: 2, returnType: 'void', label: 'EnemyAI.OnCollisionEnter' }
  ];
  var FLAG_GLOBAL = 2, EV_GLOBAL = 3, RESCUE_FUNC = 30447;
  var ADDRS = {
    gameControlClassSlot: 6240772,   // i32.const slot for GameControl class handle
    playerControlClassSlot: 6243228, // i32.const slot for PlayerControl class handle
    staticFieldsOffset: 92,          // Il2CppClass.static_fields
    onEndOffset: 64,                 // GameControl static field 16 (UnityEvent OnEnd)
    hasDiedOffset: 52,               // PlayerControl.hasDied (byte)
    crashLatchOffset: 144            // PlayerControl crash latch set by fail triggers (byte)
  };
  // The save's AllUnlockedSleighKeys string must stay <=127 characters; longer
  // values make this build reject PlayerPrefs. These 6 ids total 122 chars; the
  // remaining sleds are bought with the 9,999,999 gifts in the Sleds shop.
  var SLEIGH_IDS = [
    'sleigh_ancient_sleigh', 'sleigh_chroma_sleigh', 'sleigh_eskimo_sleigh',
    'sleigh_evil_sleigh', 'sleigh_metal_sleigh', 'sleigh_santa_sleigh'
  ];

  /* ========================================================================
   *  1. WASM BINARY PATCHER  (serialised into the game frame)
   * ====================================================================== */
  function glcWasmFactory() {
    'use strict';
    function readU32(b, st) {
      var r = 0, s = 0, x, n = 0;
      do {
        if (st.i >= b.length) throw new Error('leb eof');
        x = b[st.i++];
        r = (r | ((x & 127) << s)) >>> 0;
        s += 7; n++;
      } while ((x & 128) !== 0 && n < 6);
      return r >>> 0;
    }
    function lebU(v) {
      var out = []; v = v >>> 0;
      do { var x = v & 127; v >>>= 7; if (v) x |= 128; out.push(x); } while (v);
      return out;
    }
    function strBytes(s) {
      var out = [];
      for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c >= 128) throw new Error('non-ascii export name');
        out.push(c);
      }
      return out;
    }
    function pushAll(dst, src) { for (var i = 0; i < src.length; i++) dst.push(src[i]); }
    function parseSections(b) {
      if (b[0] !== 0 || b[1] !== 0x61 || b[2] !== 0x73 || b[3] !== 0x6d) throw new Error('not a wasm module');
      var secs = [], p = 8;
      while (p < b.length) {
        var id = b[p], st = { i: p + 1 }, size = readU32(b, st), ps = st.i;
        if (ps + size > b.length) throw new Error('section overrun ' + id);
        secs.push({ id: id, idOff: p, payloadStart: ps, payloadEnd: ps + size, end: ps + size, size: size });
        p = ps + size;
      }
      return secs;
    }
    function parseImports(b, sec) {
      var res = { funcTypes: [], globals: 0 };
      if (!sec) return res;
      var st = { i: sec.payloadStart }, n = readU32(b, st);
      function skipLimits() { var fl = readU32(b, st); readU32(b, st); if (fl & 1) readU32(b, st); }
      for (var k = 0; k < n; k++) {
        var ml = readU32(b, st); st.i += ml;
        var nl = readU32(b, st); st.i += nl;
        var kind = b[st.i++];
        if (kind === 0) res.funcTypes.push(readU32(b, st));
        else if (kind === 1) { st.i++; skipLimits(); }
        else if (kind === 2) skipLimits();
        else if (kind === 3) { st.i += 2; res.globals++; }
        else throw new Error('bad import kind ' + kind);
      }
      return res;
    }
    function parseCode(b, sec) {
      var st = { i: sec.payloadStart }, n = readU32(b, st), out = [];
      for (var k = 0; k < n; k++) {
        var size = readU32(b, st), start = st.i, end = start + size;
        if (end > sec.payloadEnd) throw new Error('code entry overrun');
        var cnt = readU32(b, st);
        for (var g = 0; g < cnt; g++) { readU32(b, st); st.i++; }
        out.push({ start: start, localsEnd: st.i, bodyEnd: end, size: size });
        st.i = end;
      }
      if (st.i !== sec.payloadEnd) throw new Error('code section length mismatch');
      return out;
    }
    // if (global.flag) { if (this == global.ev) return; }
    function eventGuardBytes(flagGlobal, evGlobal) {
      return [0x23].concat(lebU(flagGlobal),
        [0x04, 0x40, 0x20, 0x00, 0x23], lebU(evGlobal),
        [0x46, 0x04, 0x40, 0x0f, 0x0b, 0x0b]);
    }
    // if (global.flag) { return <zero>; }
    function returnGuardBytes(flagGlobal, returnType) {
      var body = [0x23].concat(lebU(flagGlobal), [0x04, 0x40]);
      switch (returnType || 'void') {
        case 'void': break;
        case 'i32': body.push(0x41, 0x00); break;
        case 'i64': body.push(0x42, 0x00); break;
        case 'f32': body.push(0x43, 0, 0, 0, 0); break;
        case 'f64': body.push(0x44, 0, 0, 0, 0, 0, 0, 0, 0); break;
        default: throw new Error('unknown returnType ' + returnType);
      }
      body.push(0x0f, 0x0b);
      return body;
    }
    /*
     * opts = {
     *   guards: [{ funcIndex, flagGlobal, evGlobal?, returnType? }],
     *   newGlobals: [{ name, index }],       // appended mutable i32 globals (value 0)
     *   newFuncExports: [{ name, funcIndex }] // extra exports of existing functions
     * }
     */
    function patchWasm(input, opts) {
      var b = input instanceof Uint8Array ? input : new Uint8Array(input);
      var guards = opts.guards || [], newGlobals = opts.newGlobals || [], newFuncExports = opts.newFuncExports || [];
      var secs = parseSections(b), byId = {};
      secs.forEach(function (s) { (byId[s.id] = byId[s.id] || []).push(s); });
      var importSec = byId[2] && byId[2][0], codeSec = byId[10] && byId[10][0],
        globalSec = byId[6] && byId[6][0], exportSec = byId[7] && byId[7][0];
      if (!codeSec || !exportSec) throw new Error('missing code/export section');
      var imports = parseImports(b, importSec), nImpFunc = imports.funcTypes.length;
      var code = parseCode(b, codeSec), guardsFor = {};
      for (var i = 0; i < guards.length; i++) {
        var g = guards[i], d = g.funcIndex - nImpFunc;
        if (d < 0 || d >= code.length) throw new Error('funcIndex ' + g.funcIndex + ' outside defined functions');
        var bytes = (g.evGlobal != null)
          ? eventGuardBytes(g.flagGlobal, g.evGlobal)
          : returnGuardBytes(g.flagGlobal, g.returnType);
        (guardsFor[d] = guardsFor[d] || []).push(bytes);
      }
      // rebuild code section payload
      var totalCode = lebU(code.length).length;
      for (var j = 0; j < code.length; j++) {
        var ex = 0, gs = guardsFor[j];
        if (gs) for (var q = 0; q < gs.length; q++) ex += gs[q].length;
        totalCode += lebU(code[j].size + ex).length + code[j].size + ex;
      }
      var cp = new Uint8Array(totalCode), pos = 0, nbc = lebU(code.length);
      cp.set(nbc, pos); pos += nbc.length;
      for (var k = 0; k < code.length; k++) {
        var c = code[k], gs2 = guardsFor[k], add = 0;
        if (gs2) for (var q2 = 0; q2 < gs2.length; q2++) add += gs2[q2].length;
        var nb = lebU(c.size + add); cp.set(nb, pos); pos += nb.length;
        if (gs2) {
          cp.set(b.subarray(c.start, c.localsEnd), pos); pos += c.localsEnd - c.start;
          for (var q3 = 0; q3 < gs2.length; q3++) { cp.set(gs2[q3], pos); pos += gs2[q3].length; }
          cp.set(b.subarray(c.localsEnd, c.bodyEnd), pos); pos += c.bodyEnd - c.localsEnd;
        } else {
          cp.set(b.subarray(c.start, c.bodyEnd), pos); pos += c.size;
        }
      }
      if (pos !== totalCode) throw new Error('internal code payload mismatch');
      // rebuild global section (append mutable i32 globals, init 0)
      var gp = [];
      if (globalSec) {
        var oldP = b.subarray(globalSec.payloadStart, globalSec.payloadEnd), gst = { i: 0 }, oldCount = readU32(oldP, gst);
        pushAll(gp, lebU(oldCount + newGlobals.length));
        for (var z = gst.i; z < oldP.length; z++) gp.push(oldP[z]);
      } else {
        pushAll(gp, lebU(newGlobals.length));
      }
      for (var ng = 0; ng < newGlobals.length; ng++) pushAll(gp, [0x7f, 0x01, 0x41, 0x00, 0x0b]);
      // rebuild export section
      var ep = [], expOrig = b.subarray(exportSec.payloadStart, exportSec.payloadEnd), est = { i: 0 };
      var expCount = readU32(expOrig, est);
      pushAll(ep, lebU(expCount + newGlobals.length + newFuncExports.length));
      for (var e = est.i; e < expOrig.length; e++) ep.push(expOrig[e]);
      for (var ng2 = 0; ng2 < newGlobals.length; ng2++) {
        var nm = strBytes(newGlobals[ng2].name);
        pushAll(ep, lebU(nm.length)); pushAll(ep, nm); ep.push(0x03); pushAll(ep, lebU(newGlobals[ng2].index));
      }
      for (var nf = 0; nf < newFuncExports.length; nf++) {
        var nmf = strBytes(newFuncExports[nf].name);
        pushAll(ep, lebU(nmf.length)); pushAll(ep, nmf); ep.push(0x00); pushAll(ep, lebU(newFuncExports[nf].funcIndex));
      }
      // assemble module
      var outLen = 8;
      secs.forEach(function (sc) {
        if (sc.id === 10) outLen += 1 + lebU(cp.length).length + cp.length;
        else if (sc.id === 6) outLen += 1 + lebU(gp.length).length + gp.length;
        else if (sc.id === 7) outLen += 1 + lebU(ep.length).length + ep.length;
        else outLen += sc.end - sc.idOff;
      });
      var out = new Uint8Array(outLen), op = 0;
      for (var h = 0; h < 8; h++) out[op++] = b[h];
      function putSec(id, payload) {
        out[op++] = id;
        var lb = lebU(payload.length);
        for (var x = 0; x < lb.length; x++) out[op++] = lb[x];
        out.set(payload, op); op += payload.length;
      }
      for (var s = 0; s < secs.length; s++) {
        var sc = secs[s];
        if (sc.id === 10) putSec(10, cp);
        else if (sc.id === 6) putSec(6, new Uint8Array(gp));
        else if (sc.id === 7) putSec(7, new Uint8Array(ep));
        else { out.set(b.subarray(sc.idOff, sc.end), op); op += sc.end - sc.idOff; }
      }
      if (op !== outLen) throw new Error('internal assemble size mismatch');
      return { bytes: out };
    }
    return { patchWasm: patchWasm };
  }

  /* ========================================================================
   *  2. BOOT  (runs inside the game window after the frame document rewrite)
   * ====================================================================== */
  function glcBoot(cfg) {
    'use strict';
    var win = window, doc = document;
    var STORE_KEY = '__glc_settings_v1', BACKUP_KEY = '__glc_prefs_backup_v1', PENDING_KEY = '__glc_prefs_pending_v1';
    // window survives document.open(), so keep the true natives once; otherwise a
    // reloaded boot would wrap its own virtual clock / timer / wasm hooks again.
    var nativeClock = win.__glcNativeClocks || (win.__glcNativeClocks = {
      perf: performance.now.bind(performance), date: Date.now.bind(Date)
    });
    var realPerf = nativeClock.perf;
    var realDate = nativeClock.date;
    var startedAt = realPerf();
    var state = {
      god: true, speed: 1,
      patched: false, patchError: '', patchCount: 0,
      patchGlobals: [], gi: null, ready: false, loadingPct: 0,
      rescues: 0, adsBypassed: 0, saveBusy: false, evPtr: 0,
      toast: '', toastType: '', toastUntil: 0,
      lastRescueAtReal: -1e9, _pendingBytes: null
    };
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      if (typeof saved.god === 'boolean') state.god = saved.god;
      if (typeof saved.speed === 'number' && saved.speed >= 0.1 && saved.speed <= 5) state.speed = saved.speed;
    } catch (e) { }
    function saveSettings() {
      try { localStorage.setItem(STORE_KEY, JSON.stringify({ god: state.god, speed: state.speed })); } catch (e) { }
    }
    win.__GLC = state;
    function toast(msg, type, ms) {
      state.toast = msg; state.toastType = type || ''; state.toastUntil = realPerf() + (ms || 4500); refreshUI();
    }

    /* ---------------- virtual clock (Time Warp) ---------------- */
    (function installClock() {
      var pV = realPerf(), pR = pV, dV = realDate(), dR = dV;
      function virtualPerf() { var r = realPerf(); pV += (r - pR) * state.speed; pR = r; return pV; }
      function virtualDate() { var r = realDate(); dV += (r - dR) * state.speed; dR = r; return Math.floor(dV); }
      try { Object.defineProperty(performance, 'now', { configurable: true, writable: true, value: virtualPerf }); }
      catch (e) { try { performance.now = virtualPerf; } catch (e2) { } }
      try { Date.now = virtualDate; } catch (e3) { }
    })();

    /* ---------------- tracked timers + audio contexts ---------------- */
    // document.open() keeps the same Window object, so old timers / AudioContexts
    // would otherwise survive Reload Game. Track everything created after boot.
    var originals = win.__glcOrigFns || (win.__glcOrigFns = {
      setTimeout: win.setTimeout, setInterval: win.setInterval, requestAnimationFrame: win.requestAnimationFrame,
      clearTimeout: win.clearTimeout, clearInterval: win.clearInterval, cancelAnimationFrame: win.cancelAnimationFrame,
      AudioContext: win.AudioContext || win.webkitAudioContext || null,
      appendChild: Node.prototype.appendChild, insertBefore: Node.prototype.insertBefore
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
      try {
        var cs = win.__glcAudioCtxs || [];
        for (var i = 0; i < cs.length; i++) { try { if (cs[i] && cs[i].state !== 'closed') cs[i].close(); } catch (e4) { } }
        win.__glcAudioCtxs = [];
      } catch (e5) { }
    };
    if (originals.AudioContext) {
      try {
        win.__glcAudioCtxs = [];
        var GlcAudioContext = function (opts) {
          var ctx = opts ? new originals.AudioContext(opts) : new originals.AudioContext();
          win.__glcAudioCtxs.push(ctx); win._unityAudioCtx = ctx; return ctx;
        };
        GlcAudioContext.prototype = originals.AudioContext.prototype;
        win.AudioContext = GlcAudioContext;
        if (win.webkitAudioContext) win.webkitAudioContext = GlcAudioContext;
      } catch (eAC) { }
    }

    /* ---------------- page / SDK shims for the standalone game ---------------- */
    try {
      win.GetFullScreen = function () { try { return doc.fullscreenElement ? 1 : 0; } catch (e) { return 0; } };
      win.SetFullScreen = function (v) {
        try {
          if (v) { var el = doc.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen || function () { }).call(el); }
          else if (doc.fullscreenElement) doc.exitFullscreen();
        } catch (e) { }
        return 1;
      };
      win.GetOrientation = function () { return 0; };
      win.SetOrientation = function () { return 1; };
    } catch (e) { }
    var adStub = {
      AdType: { Interstitial: 'interstitial', Rewarded: 'rewarded' },
      preloadAd: function () { return Promise.resolve(); },
      showAd: function () { state.adsBypassed++; return Promise.resolve(); },
      cancelAd: function () { return Promise.resolve(); },
      sendEvent: function () { return Promise.resolve(); },
      openConsole: function () { },
      getSession: function () { return Promise.resolve({}); },
      isPaymentsAvailable: function () { return Promise.resolve(false); },
      leaderboard: {}
    };
    try { win.gdsdk = adStub; } catch (e) { }
    // Stop the Unity GameDistribution jslib from injecting the real SDK script.
    try {
      function skipSdkScript(n) {
        try {
          return n && n.tagName === 'SCRIPT' && (n.id === 'gamedistribution-jssdk' ||
            /html5\.api\.gamedistribution\.com\/main\.min\.js/.test(n.src || ''));
        } catch (e) { return false; }
      }
      Node.prototype.appendChild = function (n) { if (skipSdkScript(n)) return n; return originals.appendChild.call(this, n); };
      Node.prototype.insertBefore = function (n, r) { if (skipSdkScript(n)) return n; return originals.insertBefore.call(this, n, r); };
    } catch (e) { }

    /* ---------------- WebAssembly hooks ---------------- */
    var wasmTool = GLCCustom;
    var patchState = { done: false, failed: false };
    function patchBytes(bytes) {
      if (patchState.done) return bytes;
      patchState.done = true;
      try {
        var view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
        var res = wasmTool.patchWasm(view, {
          guards: cfg.guards,
          newGlobals: [{ name: cfg.flagName, index: cfg.flagGlobal }, { name: cfg.evName, index: cfg.evGlobal }],
          newFuncExports: [{ name: cfg.rescueName, funcIndex: cfg.rescueFuncIndex }]
        });
        state.patchGlobals = [
          { name: cfg.flagName, label: 'God Mode (' + cfg.guards.length + ' guards)', toggle: 'god' },
          { name: cfg.evName, label: 'GameControl.OnEnd event pointer', binding: 'event' },
          { name: cfg.rescueName, label: 'Auto-rescue (PlayerControl.ResetSledAfterAd)', binding: 'function' }
        ];
        state.patchCount = cfg.guards.length;
        state.patched = true;
        console.log('[GLC] wasm patched: ' + cfg.guards.length + ' god guards + auto-rescue export');
        return res.bytes;
      } catch (e) {
        patchState.failed = true;
        state.patchError = String((e && e.message) || e);
        console.error('[GLC] wasm patch failed:', e);
        return bytes;
      }
    }
    var wasmNatives = win.__glcWasmNatives || (win.__glcWasmNatives = {
      instantiate: WebAssembly.instantiate.bind(WebAssembly),
      instantiateStreaming: typeof WebAssembly.instantiateStreaming === 'function' ? WebAssembly.instantiateStreaming.bind(WebAssembly) : null
    });
    WebAssembly.instantiate = function (source, imports) {
      try {
        if (source && typeof source === 'object' && typeof source.byteLength === 'number') source = patchBytes(source);
      } catch (e) { console.error('[GLC]', e); }
      return wasmNatives.instantiate(source, imports);
    };
    if (wasmNatives.instantiateStreaming) {
      WebAssembly.instantiateStreaming = function (source, imports) {
        return Promise.resolve(source).then(function (resp) { return resp.arrayBuffer(); })
          .then(function (buf) { return WebAssembly.instantiate(patchBytes(buf), imports); });
      };
    }

    /* ---------------- event pointer + flags ---------------- */
    function computeOnEndPtr(M) {
      var U32 = new Uint32Array(M.HEAPU8.buffer);
      var klass = U32[cfg.addrs.gameControlClassSlot >> 2] || 0; if (!klass) return 0;
      var sf = U32[(klass + cfg.addrs.staticFieldsOffset) >> 2] || 0; if (!sf) return 0;
      return (U32[(sf + cfg.addrs.onEndOffset) >> 2] || 0) >>> 0;
    }
    function getPlayerInstance(M, U32) {
      var klass = U32[cfg.addrs.playerControlClassSlot >> 2] || 0; if (!klass) return 0;
      var sf = U32[(klass + cfg.addrs.staticFieldsOffset) >> 2] || 0; if (!sf) return 0;
      return (U32[sf >> 2] || 0) >>> 0;
    }
    function applyFlags() {
      var gi = state.gi || win.gameInstance;
      var M = gi && gi.Module, a = M && M.asm;
      if (!a) return false;
      var flagObj = a[cfg.flagName], evObj = a[cfg.evName];
      if (!flagObj || !evObj) { if (state.patched && !state.patchError) state.patchError = 'patched exports not found in module'; return false; }
      var ev = 0;
      try { ev = computeOnEndPtr(M); } catch (e) { }
      if (!ev) return false; // GameControl class not initialised yet
      if (evObj.value !== ev) evObj.value = ev;
      var want = state.god ? 1 : 0;
      if (flagObj.value !== want) flagObj.value = want;
      state.evPtr = ev;
      if (!state.ready) { state.ready = true; refreshUI(); }
      return true;
    }
    function checkRescue() {
      var gi = state.gi, M = gi && gi.Module, a = M && M.asm;
      if (!a) return;
      var fn = a[cfg.rescueName];
      if (typeof fn !== 'function') return;
      var U32 = new Uint32Array(M.HEAPU8.buffer), h = M.HEAPU8;
      var pc = getPlayerInstance(M, U32);
      if (!pc) return;
      var hd = cfg.addrs.hasDiedOffset, cl = cfg.addrs.crashLatchOffset;
      if (!h[pc + hd] && !h[pc + cl]) return;
      var t = realPerf();
      if (t - state.lastRescueAtReal < 350) return;
      state.lastRescueAtReal = t;
      state.rescues++;
      try { fn(pc, 0); } catch (e) { console.warn('[GLC] auto-rescue call failed', e); }
      try { h[pc + cl] = 0; h[pc + hd] = 0; } catch (e2) { }
      refreshUI();
    }
    setInterval(function () {
      if (state.gi) {
        applyFlags();
        if (state.ready && state.god && state.patched) checkRescue();
      }
      if (!state.ready && state.gi && (patchState.failed || realPerf() - startedAt > 30000)) {
        if (!state.patchError) state.patchError = 'GameControl.OnEnd hook did not bind (build changed?)';
        state.ready = true;
      }
      refreshUI();
    }, 100);

    /* ---------------- save data (/idbfs PlayerPrefs, Unity 6 format) ---------------- */
    function b64FromBytes(bytes) {
      var s = '';
      for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(s);
    }
    function bytesFromB64(b64) {
      var s = atob(b64), out = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
      return out;
    }
    function prefsParse(b) {
      if (b.length < 16) throw new Error('unexpected PlayerPrefs format (too short)');
      var sig = '';
      for (var z = 0; z < 8; z++) sig += String.fromCharCode(b[z]);
      if (sig !== 'UnityPrf') throw new Error('unexpected PlayerPrefs format');
      var header = b.slice(0, 16), entries = [], p = 16;
      while (p < b.length) {
        var kl = b[p++];
        if (p + kl > b.length) throw new Error('PlayerPrefs corrupt (key)');
        var key = '';
        for (var k = 0; k < kl; k++) key += String.fromCharCode(b[p++]);
        if (p >= b.length) throw new Error('PlayerPrefs corrupt (tag)');
        var tag = b[p++], e = { key: key, tag: tag };
        if (tag === 0xFE || tag === 0xFD) {
          if (p + 4 > b.length) throw new Error('PlayerPrefs corrupt (number)');
          e.tag = tag; e.raw = b.slice(p, p + 4); p += 4;
        } else {
          var len = tag;
          if (p + len > b.length) throw new Error('PlayerPrefs corrupt (string)');
          e.tag = 0; e.raw = b.slice(p, p + len); p += len;
        }
        entries.push(e);
      }
      return { header: header, entries: entries };
    }
    function prefsSerialize(pr) {
      var size = 16, i, e;
      for (i = 0; i < pr.entries.length; i++) {
        e = pr.entries[i];
        size += 1 + e.key.length + 1 + e.raw.length;
      }
      var out = new Uint8Array(size), p = 16;
      out.set(pr.header, 0);
      for (i = 0; i < pr.entries.length; i++) {
        e = pr.entries[i];
        if (e.key.length > 255) throw new Error('PlayerPrefs key too long');
        if (e.tag !== 0xFE && e.tag !== 0xFD && e.raw.length > 252) throw new Error('PlayerPrefs string too long');
        out[p++] = e.key.length;
        for (var k = 0; k < e.key.length; k++) out[p++] = e.key.charCodeAt(k);
        out[p++] = e.tag === 0xFE || e.tag === 0xFD ? e.tag : e.raw.length;
        out.set(e.raw, p); p += e.raw.length;
      }
      return out;
    }
    function i32le(v) { return new Uint8Array([v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255]); }
    function setInt(pr, key, val) {
      var raw = i32le(val);
      for (var i = 0; i < pr.entries.length; i++) if (pr.entries[i].key === key) { pr.entries[i].tag = 0xFE; pr.entries[i].raw = raw; return; }
      pr.entries.push({ key: key, tag: 0xFE, raw: raw });
    }
    function setString(pr, key, str) {
      var raw = new Uint8Array(str.length);
      for (var i = 0; i < str.length; i++) raw[i] = str.charCodeAt(i) & 255;
      for (var j = 0; j < pr.entries.length; j++) if (pr.entries[j].key === key) { pr.entries[j].tag = 0; pr.entries[j].raw = raw; return; }
      pr.entries.push({ key: key, tag: 0, raw: raw });
    }
    function getInt(pr, key, def) {
      for (var i = 0; i < pr.entries.length; i++) if (pr.entries[i].key === key && pr.entries[i].tag === 0xFE) {
        var r = pr.entries[i].raw;
        return (r[0] | (r[1] << 8) | (r[2] << 16) | (r[3] << 24));
      }
      return def;
    }
    function getString(pr, key, def) {
      for (var i = 0; i < pr.entries.length; i++) if (pr.entries[i].key === key && pr.entries[i].tag === 0) {
        var s = ''; for (var k = 0; k < pr.entries[i].raw.length; k++) s += String.fromCharCode(pr.entries[i].raw[k]);
        return s;
      }
      return def;
    }
    function transformUnlock(contents) {
      var pr = prefsParse(contents);
      setInt(pr, 'Gifts', 9999999);
      setInt(pr, 'BestScore_NewVersion_Normal', 999999);
      setInt(pr, 'BestScore_NewVersion_Hard', 999999);
      setInt(pr, 'BestScore_NewVersion_Insane', 999999);
      setInt(pr, 'BestScore_OldVersion_Normal', 999999);
      setInt(pr, 'BestScore_OldVersion_Hard', 999999);
      setInt(pr, 'BestScore_OldVersion_Insane', 999999);
      setString(pr, 'AllUnlockedSleighKeys', cfg.sleighIds.join(','));
      // Unity 6's PlayerPrefs file keeps entries sorted by key; preserve that.
      pr.entries.sort(function (a, b) { return a.key < b.key ? -1 : (a.key > b.key ? 1 : 0); });
      return prefsSerialize(pr);
    }
    function withPrefs(mutator) {
      return new Promise(function (resolve, reject) {
        var req;
        try { req = indexedDB.open('/idbfs'); } catch (e) { reject(e); return; }
        req.onerror = function () { reject(req.error || new Error('indexedDB open failed')); };
        req.onsuccess = function () {
          var db = req.result;
          try {
            var tx = db.transaction('FILE_DATA', 'readwrite'), store = tx.objectStore('FILE_DATA');
            var keysReq = store.getAllKeys();
            keysReq.onerror = function () { reject(keysReq.error); };
            keysReq.onsuccess = function () {
              var keys = keysReq.result || [], pk = null, i;
              for (i = 0; i < keys.length; i++) if (typeof keys[i] === 'string' && /\/PlayerPrefs$/.test(keys[i])) { pk = keys[i]; break; }
              if (!pk) { try { db.close(); } catch (e) { } reject(new Error('PlayerPrefs not found in /idbfs (play one run first)')); return; }
              var getReq = store.get(pk);
              getReq.onerror = function () { reject(getReq.error); };
              getReq.onsuccess = function () {
                var rec = getReq.result;
                if (!rec || !rec.contents) { try { db.close(); } catch (e) { } reject(new Error('PlayerPrefs record is empty')); return; }
                var cur = rec.contents instanceof Uint8Array ? rec.contents : new Uint8Array(rec.contents);
                var next;
                try { next = mutator(cur, pk); } catch (e) { try { db.close(); } catch (e2) { } reject(e); return; }
                if (next) { rec.contents = next; var putReq = store.put(rec, pk); putReq.onerror = function () { reject(putReq.error); }; }
              };
            };
            tx.oncomplete = function () { try { db.close(); } catch (e) { } resolve(true); };
            tx.onerror = function () { try { db.close(); } catch (e) { } reject(tx.error || new Error('transaction error')); };
            tx.onabort = function () { try { db.close(); } catch (e) { } reject(tx.error || new Error('transaction aborted')); };
          } catch (e) { try { db.close(); } catch (e2) { } reject(e); }
        };
      });
    }
    function readPrefsBytes() {
      return new Promise(function (resolve, reject) {
        var req;
        try { req = indexedDB.open('/idbfs'); } catch (e) { reject(e); return; }
        req.onerror = function () { reject(req.error || new Error('indexedDB open failed')); };
        req.onsuccess = function () {
          var db = req.result;
          try {
            var tx = db.transaction('FILE_DATA', 'readonly'), store = tx.objectStore('FILE_DATA'), kr = store.getAllKeys();
            kr.onerror = function () { try { db.close(); } catch (e) { } reject(kr.error); };
            kr.onsuccess = function () {
              var keys = kr.result || [], pk = null, i;
              for (i = 0; i < keys.length; i++) if (typeof keys[i] === 'string' && /\/PlayerPrefs$/.test(keys[i])) { pk = keys[i]; break; }
              if (!pk) { try { db.close(); } catch (e) { } resolve(null); return; }
              var gr = store.get(pk);
              gr.onerror = function () { try { db.close(); } catch (e) { } reject(gr.error); };
              gr.onsuccess = function () {
                var rec = gr.result; try { db.close(); } catch (e) { }
                if (!rec || !rec.contents) { resolve(null); return; }
                resolve(rec.contents instanceof Uint8Array ? rec.contents : new Uint8Array(rec.contents));
              };
            };
          } catch (e2) { try { db.close(); } catch (e3) { } reject(e2); }
        };
      });
    }
    function bytesEqual(a, b) {
      if (!a || !b || a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
      return true;
    }
    function delayReal(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
    // Runs in the new document before the game instantiates. The old Unity
    // instance has just stopped; write the pending save, wait, read it back and
    // rewrite if an in-flight old save landed after us. Only start the game once
    // the edited bytes are confirmed in IndexedDB.
    function applyPendingPrefs() {
      var pending = null;
      try { pending = localStorage.getItem(PENDING_KEY); } catch (e) { }
      if (!pending) return Promise.resolve(false);
      var bytes;
      try { bytes = bytesFromB64(pending); } catch (e3) { try { localStorage.removeItem(PENDING_KEY); } catch (e4) { } return Promise.resolve(false); }
      var attempt = 0;
      function tryWrite() {
        attempt++;
        return withPrefs(function () { return bytes; }).then(function () {
          return delayReal(450);
        }).then(function () {
          return readPrefsBytes().catch(function () { return null; });
        }).then(function (cur) {
          if (cur && bytesEqual(cur, bytes)) {
            try { localStorage.removeItem(PENDING_KEY); } catch (e5) { }
            console.log('[GLC] pending save applied and verified (attempt ' + attempt + ')');
            return true;
          }
          if (attempt < 5) return tryWrite();
          try { localStorage.removeItem(PENDING_KEY); } catch (e6) { }
          console.warn('[GLC] pending save did not stick after retries');
          return false;
        });
      }
      return tryWrite().catch(function (e) { console.warn('[GLC] pending prefs write failed', e); return false; });
    }
    function queueSaveAndReload(newPrefsBytes, note) {
      try {
        localStorage.setItem(PENDING_KEY, b64FromBytes(newPrefsBytes));
        toast(note || 'Save queued - reloading...', 'ok', 1600);
      } catch (e) { toast('Could not queue save: ' + e, 'bad'); return; }
      setTimeout(reloadSelf, 200);
    }
    function unlockEverything() {
      if (state.saveBusy) return;
      state.saveBusy = true; refreshUI();
      withPrefs(function (cur) {
        try { if (!localStorage.getItem(BACKUP_KEY)) localStorage.setItem(BACKUP_KEY, b64FromBytes(cur)); } catch (e) { }
        state._pendingBytes = transformUnlock(cur);
        return null; // do not write yet: the new document writes it right before the game starts
      }).then(function () {
        state.saveBusy = false;
        if (!state._pendingBytes) throw new Error('no save produced');
        queueSaveAndReload(state._pendingBytes, 'Save hacked: 9,999,999 gifts, top scores, 6 sleds unlocked. Reloading...');
      }).catch(function (e) {
        state.saveBusy = false; refreshUI();
        toast('Save edit failed: ' + ((e && e.message) || e), 'bad', 6500);
      });
    }
    function restoreSave() {
      if (state.saveBusy) return;
      var b64 = null;
      try { b64 = localStorage.getItem(BACKUP_KEY); } catch (e) { }
      if (!b64) { toast('No backup stored yet - nothing to restore.', 'warn'); return; }
      var bytes;
      try { bytes = bytesFromB64(b64); } catch (e2) { toast('Backup is unreadable.', 'bad'); return; }
      queueSaveAndReload(bytes, 'Original save restored. Reloading...');
    }

    /* ---------------- game bootstrap ---------------- */
    var SELF_HTML = win.__glcHtml || '';
    function reloadSelf() {
      var html = win.__glcHtml || SELF_HTML;
      if (!html) { win.location.href = win.location.href; return; }
      function rewrite() {
        try { doc.open(); doc.write(html); doc.close(); }
        catch (e) { console.error('[GLC] self reload failed', e); win.location.href = win.location.href; }
      }
      // Freeze the old Unity loop/audio first and give in-flight IndexedDB
      // writes a moment to land before the new document starts booting.
      try { if (typeof win.__glcStopPage === 'function') { win.__glcStopPage(); setTimeout(rewrite, 150); return; } } catch (e0) { }
      rewrite();
    }
    function loadScript(src, onload, onerror) {
      var s = doc.createElement('script'); s.src = src; s.async = false;
      s.onload = onload; s.onerror = onerror; doc.head.appendChild(s);
    }
    function bootGame() {
      applyPendingPrefs().then(function () {
        loadScript(cfg.loaderUrl, function () {
          if (typeof win.createUnityInstance !== 'function') { toast('Loader did not define createUnityInstance', 'bad', 9000); return; }
          var canvas = doc.getElementById('unity-canvas');
          var config = {
            dataUrl: cfg.dataUrl,
            frameworkUrl: cfg.frameworkUrl,
            codeUrl: cfg.codeUrl,
            streamingAssetsUrl: 'StreamingAssets',
            companyName: 'Snow Rider 3d',
            productName: 'Snow Rider 3d',
            productVersion: cfg.productVersion || '4.9',
            errorHandler: function (message, filename, lineno) {
              try { console.error('[GLC][unity]', message, filename, lineno); } catch (e) { }
              return true;
            },
            showBanner: function (msg, type) { if (type === 'error') console.error('[GLC][unity banner]', msg); }
          };
          win.createUnityInstance(canvas, config, function (p) {
            state.loadingPct = Math.max(0, Math.min(100, Math.round((p || 0) * 100)));
            var el = doc.getElementById('glc-loadpct'); if (el) el.textContent = state.loadingPct + '%';
          }).then(function (gi) {
            state.gi = gi; win.gameInstance = gi; win.unityInstance = gi;
            applyFlags(); refreshUI();
          }).catch(function (err) {
            state.patchError = 'Game failed to start: ' + ((err && err.message) || err);
            toast(state.patchError, 'bad', 10000); refreshUI();
          });
        }, function () { toast('Could not load ' + cfg.loaderUrl, 'bad', 10000); });
      });
    }

    /* ---------------- UI ---------------- */
    var CSS = [
      '#glc-root{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font-family:"Segoe UI",system-ui,-apple-system,Roboto,sans-serif;color:#eef6ff;font-size:13px;line-height:1.35;-webkit-font-smoothing:antialiased;text-align:left}',
      '#glc-root *{box-sizing:border-box}',
      '#glc-panel{position:absolute;pointer-events:auto;top:74px;right:14px;width:304px;background:linear-gradient(180deg,rgba(17,28,46,.97),rgba(8,14,26,.98));border:1px solid rgba(127,231,255,.22);border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.65),0 0 0 1px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;user-select:none;backdrop-filter:blur(8px)}',
      '#glc-panel.glc-min{width:auto;min-width:236px}',
      '#glc-panel.glc-min .glc-body{display:none}',
      '#glc-panel.glc-min .glc-head{border-bottom:0}',
      '.glc-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 11px 10px 13px;cursor:grab;background:linear-gradient(90deg,rgba(127,231,255,.22),rgba(140,255,58,.10) 60%,rgba(255,255,255,0) 100%);border-bottom:1px solid rgba(255,255,255,.08)}',
      '.glc-head:active{cursor:grabbing}',
      '.glc-title{display:flex;align-items:center;gap:8px;font-weight:800;letter-spacing:.7px;font-size:12.5px;text-transform:uppercase;white-space:nowrap}',
      '.glc-dot{width:9px;height:9px;border-radius:50%;background:#7fe7ff;box-shadow:0 0 10px #7fe7ff;flex:none}',
      '.glc-sub{font-weight:600;color:#93b3d1;font-size:10px;letter-spacing:.5px}',
      '.glc-minbtn{border:0;background:rgba(255,255,255,.09);color:#dfeefc;width:25px;height:25px;border-radius:7px;cursor:pointer;font-size:15px;line-height:1;display:flex;align-items:center;justify-content:center;padding:0;flex:none}',
      '.glc-minbtn:hover{background:rgba(255,255,255,.18)}',
      '.glc-body{padding:10px 11px 11px;display:flex;flex-direction:column;gap:9px;max-height:calc(100vh - 92px);overflow-y:auto}',
      '.glc-sec{background:rgba(255,255,255,.045);border:1px solid rgba(127,231,255,.10);border-radius:11px;padding:9px 10px 10px;display:flex;flex-direction:column;gap:8px}',
      '.glc-sec-title{font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#8fb3d4;display:flex;justify-content:space-between;align-items:center}',
      '.glc-sec-note{font-weight:600;letter-spacing:.2px;text-transform:none;color:#6485a6;font-size:10px}',
      '.glc-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.glc-row-label{font-weight:600;font-size:13px;color:#eef6ff}',
      '.glc-row-label small{display:block;font-weight:500;font-size:10.5px;color:#8faac8;margin-top:1px}',
      '.glc-switch{appearance:none;-webkit-appearance:none;width:44px;height:25px;border-radius:999px;background:#26364d;position:relative;cursor:pointer;outline:none;border:1px solid rgba(255,255,255,.14);transition:background .15s;margin:0;flex:none}',
      '.glc-switch::after{content:"";position:absolute;top:2px;left:2px;width:19px;height:19px;border-radius:50%;background:#cfdcec;transition:left .15s,background .15s}',
      '.glc-switch:checked{background:#259c5a;border-color:rgba(140,255,58,.65)}',
      '.glc-switch:checked::after{left:21px;background:#b6ff5c}',
      '.glc-status{font-size:11px;color:#9fb6d1;min-height:14px}',
      '.glc-status.glc-ok{color:#8cff3a}.glc-status.glc-warn{color:#ffcf5c}.glc-status.glc-bad{color:#ff8a8a}',
      '.glc-val{font-weight:800;font-size:13px;color:#7fe7ff;font-variant-numeric:tabular-nums}',
      '.glc-range{width:100%;height:20px;margin:0;accent-color:#7fe7ff;cursor:pointer}',
      '.glc-chips{display:flex;gap:5px}',
      '.glc-chips button{flex:1;border:1px solid rgba(127,231,255,.16);background:rgba(127,231,255,.07);color:#dff4ff;border-radius:7px;padding:5px 0;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.glc-chips button:hover{background:rgba(127,231,255,.2);border-color:rgba(127,231,255,.5)}',
      '.glc-btn{width:100%;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.065);color:#eef6ff;border-radius:9px;padding:8px 10px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;text-align:center;transition:background .12s,border-color .12s}',
      '.glc-btn:hover{background:rgba(255,255,255,.12)}',
      '.glc-btn:disabled{opacity:.5;cursor:default}',
      '.glc-btn.glc-primary{background:linear-gradient(90deg,rgba(127,231,255,.26),rgba(140,255,58,.22));border-color:rgba(127,231,255,.5)}',
      '.glc-btn.glc-primary:hover{background:linear-gradient(90deg,rgba(127,231,255,.38),rgba(140,255,58,.32))}',
      '.glc-foot{font-size:10.5px;color:#7f9ab8;text-align:center;min-height:14px}',
      '.glc-toast{font-size:11px;font-weight:600;text-align:center;min-height:0;color:#7fe7ff}',
      '.glc-toast.glc-ok{color:#8cff3a}.glc-toast.glc-warn{color:#ffcf5c}.glc-toast.glc-bad{color:#ff8a8a}',
      '#glc-loading{position:fixed;inset:0;pointer-events:auto;background:radial-gradient(1200px 600px at 50% 0%,#143052 0%,#081120 55%,#040912 100%);display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;z-index:5;color:#dfefff;font-family:"Segoe UI",system-ui,sans-serif;font-weight:700;letter-spacing:.5px}',
      '#glc-loading .glc-logo-big{font-size:28px;font-weight:900;letter-spacing:2.5px;background:linear-gradient(90deg,#7fe7ff,#b6ff5c);-webkit-background-clip:text;background-clip:text;color:transparent}',
      '#glc-loading small{font-weight:500;color:#8faac8;letter-spacing:.2px}',
      '#glc-loading.hidden{display:none}'
    ].join('\n');

    var PANEL_HTML = [
      '<div id="glc-loading"><div class="glc-logo-big">SNOW RIDER 3D</div><small>cheat loader &middot; loading game build <span id="glc-loadpct">0%</span></small></div>',
      '<div id="glc-panel">',
      '  <div class="glc-head" id="glc-drag">',
      '    <div class="glc-title"><span class="glc-dot"></span>Snow Rider 3D <span class="glc-sub">cheat menu</span></div>',
      '    <button type="button" class="glc-minbtn" id="glc-minbtn" title="Minimize">&#8211;</button>',
      '  </div>',
      '  <div class="glc-body">',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Player</div>',
      '      <div class="glc-row"><span class="glc-row-label">God Mode<small>no death &middot; auto-rescue if you fall</small></span><input type="checkbox" class="glc-switch" id="glc-god"></div>',
      '      <div class="glc-status" id="glc-god-status"></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Time Warp</div>',
      '      <div class="glc-row"><span class="glc-row-label">Game speed</span><span class="glc-val" id="glc-speed-val">1.00&times;</span></div>',
      '      <input type="range" class="glc-range" id="glc-speed" min="0.25" max="3" step="0.05" value="1">',
      '      <div class="glc-chips"><button type="button" data-speed="0.5">0.5&times;</button><button type="button" data-speed="1">1&times;</button><button type="button" data-speed="2">2&times;</button><button type="button" data-speed="3">3&times;</button></div>',
      '    </div>',
      '    <div class="glc-sec">',
      '      <div class="glc-sec-title">Save Editor <span class="glc-sec-note">backup automatic</span></div>',
      '      <button type="button" class="glc-btn glc-primary" id="glc-unlock">Max Gifts + 6 Sleds + Scores</button>',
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
      ui.unlock.addEventListener('click', function () { unlockEverything(); ui.unlock.blur(); });
      ui.restore.addEventListener('click', function () { restoreSave(); ui.restore.blur(); });
      ui.reload.addEventListener('click', function () { reloadSelf(); });
      ui.minbtn.addEventListener('click', function (e) {
        e.stopPropagation(); var m = ui.panel.classList.toggle('glc-min');
        ui.minbtn.innerHTML = m ? '+' : '&#8211;'; ui.minbtn.blur();
      });
      // block game keyboard handlers while using the panel; let the slider keep arrows
      ['keydown', 'keyup', 'keypress'].forEach(function (t) {
        root.addEventListener(t, function (e) { if (e.target && e.target.id === 'glc-speed') return; e.stopPropagation(); }, true);
      });
      // dragging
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
    var lastStatusKey = '';
    function refreshUI() {
      if (!ui.root) return;
      if (ui.loading && state.ready) ui.loading.classList.add('hidden');
      // god status
      var st = '', cls = '';
      if (state.patchError) { st = 'Patch error: ' + state.patchError; cls = 'glc-bad'; }
      else if (!state.patched) { st = state.ready ? 'Game loaded, but wasm was not patched.' : 'Loading build...'; cls = state.ready ? 'glc-bad' : ''; }
      else if (!state.ready) { st = 'Armed - waiting for game module...'; }
      else if (state.god) {
        st = state.rescues ? ('ACTIVE - no death; auto-rescued ' + state.rescues + ' time' + (state.rescues === 1 ? '' : 's') + '.')
          : 'ACTIVE - crashes ignored, auto-rescue armed.';
        cls = 'glc-ok';
      } else { st = 'Off - you crash & fall like normal.'; }
      if (ui.godStatus.textContent !== st) ui.godStatus.textContent = st;
      if (ui.godStatus.className !== 'glc-status ' + cls) ui.godStatus.className = 'glc-status ' + cls;
      if (document.activeElement !== ui.god) ui.god.checked = !!state.god;
      // speed
      var sv = state.speed.toFixed(2) + '\u00d7';
      if (ui.speedVal.textContent !== sv) ui.speedVal.textContent = sv;
      if (document.activeElement !== ui.speed && parseFloat(ui.speed.value) !== state.speed) ui.speed.value = String(state.speed);
      // buttons
      if (ui.unlock.disabled !== !!state.saveBusy) ui.unlock.disabled = !!state.saveBusy;
      if (ui.restore.disabled !== !!state.saveBusy) ui.restore.disabled = !!state.saveBusy;
      // footer
      var foot;
      if (!state.patched) foot = state.ready ? 'god guards: 0 (patch failed)' : 'wasm patch: waiting for build...';
      else if (!state.ready) foot = 'god guards: ' + cfg.guards.length + ' ready \u00b7 waiting for OnEnd event...';
      else if (!state.god) foot = 'god guards: ' + cfg.guards.length + ' \u00b7 God OFF \u00b7 clock ' + sv;
      else foot = 'guard ' + cfg.guards.length + ' armed \u00b7 rescues ' + state.rescues + ' \u00b7 clock ' + sv;
      if (ui.foot.textContent !== foot) ui.foot.textContent = foot;
      // toast
      if (state.toast && realPerf() > state.toastUntil) { state.toast = ''; }
      var tm = state.toast || '';
      if (ui.toast.textContent !== tm) ui.toast.textContent = tm;
      var tcls = 'glc-toast ' + (state.toastType ? 'glc-' + state.toastType : '');
      if (ui.toast.className !== tcls) ui.toast.className = tcls;
    }

    state._diag = {
      realNow: realPerf, computeOnEndPtr: computeOnEndPtr, applyFlags: applyFlags, checkRescue: checkRescue,
      withPrefs: withPrefs, prefsParse: prefsParse, prefsSerialize: prefsSerialize, transformUnlock: transformUnlock,
      getInt: getInt, getString: getString, unlockEverything: unlockEverything, restoreSave: restoreSave, reloadSelf: reloadSelf
    };

    function fitCanvas() {
      var canvas = doc.getElementById('unity-canvas');
      if (!canvas) return;
      var w = Math.max(1, win.innerWidth | 0), h = Math.max(1, win.innerHeight | 0);
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
    function init() {
      fitCanvas();
      win.addEventListener('resize', fitCanvas);
      buildUI();
      refreshUI();
      bootGame();
    }
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
  }

  /* ========================================================================
   *  3. LAUNCHER  (runs in whatever console context you pasted into)
   * ====================================================================== */
  function isGameWindow(w) {
    try {
      var p = w.location.pathname || '';
      if (LEAF_PATH_RE.test(p)) return true;
      if (w.__GLC_OUTER) return true;
      var ub = w.UNITY_BUILD;
      if (ub && /snow-rider-3d_gd_v5_0_6_6/.test(String(ub.codeUrl || ''))) return true;
      var d = w.document;
      if (d && d.getElementById('unity-canvas') && d.documentElement && /snow-rider-3d_gd_v5_0_6_6/.test(String(d.documentElement.innerHTML || ''))) return true;
    } catch (e) { }
    return false;
  }
  var gameWin = null;
  if (isGameWindow(window)) gameWin = window;
  else {
    var queue = [window], guard = 0;
    while (queue.length && guard++ < 80) {
      var w = queue.shift(), fs;
      try { fs = w.frames; } catch (e) { continue; }
      for (var i = 0; i < fs.length; i++) {
        var fw = fs[i];
        try {
          if (isGameWindow(fw)) { gameWin = fw; break; }
          queue.push(fw);
        } catch (e) { /* cross-origin frame */ }
      }
      if (gameWin) break;
    }
  }
  if (!gameWin) {
    try {
      alert('Snow Rider 3D cheat menu:\n\nGame frame not found from this console context.\n' +
        'Snow Rider 3D runs in a cross-origin GameDistribution frame, so JavaScript pasted on snowrider3d.com cannot reach it.\n\n' +
        'Use the Tampermonkey userscript (snow-rider-3d-cheat.user.js), or open the game frame directly:\n' + LEAF_URL +
        '\nand paste this snippet there (or pick the html5.gamedistribution.com frame in the DevTools console context menu).');
    } catch (e) { }
    console.warn('[GLC] Snow Rider 3D game frame not found from this context. Open ' + LEAF_URL + ' or use the userscript.');
    return;
  }
  // already installed? just bring the panel back
  try {
    if (gameWin.__GLC && gameWin.__GLC._diag) {
      var pr = gameWin.document.getElementById('glc-panel'); if (pr) pr.classList.remove('glc-min');
      console.log('[GLC] cheat menu already installed.');
      return;
    }
  } catch (e) { }

  var base;
  try { base = new URL('./', gameWin.location.href).href; } catch (e2) { base = 'https://html5.gamedistribution.com/rvvASMiM/3b79a8537ebc414fb4f9672a9b8c68c8/'; }
  var ub2 = null;
  try { ub2 = gameWin.UNITY_BUILD; } catch (e3) { ub2 = null; }
  function resolved(path, fallback) {
    try { return new URL((ub2 && ub2[path]) || fallback, base).href; } catch (e) { return base + fallback; }
  }
  var bootCfg = {
    loaderUrl: resolved('loaderUrl', GAME_BUILD.loaderUrl),
    dataUrl: resolved('dataUrl', GAME_BUILD.dataUrl),
    frameworkUrl: resolved('frameworkUrl', GAME_BUILD.frameworkUrl),
    codeUrl: resolved('codeUrl', GAME_BUILD.codeUrl),
    streamingAssetsUrl: new URL('StreamingAssets', base).href,
    productVersion: (ub2 && ub2.productVersion) || GAME_BUILD.productVersion,
    guards: GUARDS,
    flagGlobal: FLAG_GLOBAL,
    evGlobal: EV_GLOBAL,
    flagName: '__glc_g0',
    evName: '__glc_ev',
    rescueName: '__glc_rescue',
    rescueFuncIndex: RESCUE_FUNC,
    addrs: ADDRS,
    sleighIds: SLEIGH_IDS
  };
  var bootSrc = 'var GLCCustom = (' + glcWasmFactory.toString() + ')();\n(' +
    glcBoot.toString() + ')(' + JSON.stringify(bootCfg) + ');';
  function clearLegacyPageActivity(w) {
    // First rewrite from the stock page: the original Unity loop was not created
    // through our wrappers. Stop its timers/rAF (and any tracked audio) before
    // replacing the document, otherwise the old game keeps simulating/saving.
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
  var html = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Snow Rider 3D</title>' +
    '<base href="' + escAttr(base) + '">' +
    '<style>html,body{margin:0;padding:0;width:100%;height:100%;background:#071226;overflow:hidden}#unity-canvas{display:block;width:100vw;height:100vh;outline:none;background:#071226;touch-action:none}</style>' +
    '</head><body><canvas id="unity-canvas" width="1280" height="800" tabindex="-1"></canvas>' +
    '<script>' + bootSrc.replace(/<\/script/gi, '<\\/script') + '<\/script>' +
    '</body></html>';
  try { gameWin.__glcHtml = html; gameWin.__GLC_OUTER = { guards: GUARDS, build: 'snow-rider-3d_gd_v5_0_6_6' }; } catch (e4) { }
  console.log('[GLC] injecting Snow Rider 3D cheat loader into ' + gameWin.location.href);
  var rewriteDelay = 150;
  try { if (gameWin.document.readyState === 'loading') rewriteDelay = 40; } catch (e6) { }
  clearLegacyPageActivity(gameWin);
  setTimeout(function () {
    try {
      gameWin.document.open();
      gameWin.document.write(html);
      gameWin.document.close();
    } catch (e5) {
      console.error('[GLC] could not rewrite game document', e5);
    }
  }, rewriteDelay);
})();
