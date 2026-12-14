// RevTile Worker 1.3.0: wrangler's bundle of worker/ (built by cli/scripts/build-worker.ts). Do not edit.
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../../../.bun/install/global/node_modules/unenv/dist/runtime/_internal/utils.mjs
// @__NO_SIDE_EFFECTS__
function createNotImplementedError(name) {
  return new Error(`[unenv] ${name} is not implemented yet!`);
}
var init_utils = __esm({
  "../../../.bun/install/global/node_modules/unenv/dist/runtime/_internal/utils.mjs"() {
    init_performance2();
    __name(createNotImplementedError, "createNotImplementedError");
  }
});

// ../../../.bun/install/global/node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs
var _timeOrigin, _performanceNow, nodeTiming, PerformanceEntry, PerformanceMark, PerformanceMeasure, PerformanceResourceTiming, PerformanceObserverEntryList, Performance, PerformanceObserver, performance;
var init_performance = __esm({
  "../../../.bun/install/global/node_modules/unenv/dist/runtime/node/internal/perf_hooks/performance.mjs"() {
    init_performance2();
    init_utils();
    _timeOrigin = globalThis.performance?.timeOrigin ?? Date.now();
    _performanceNow = globalThis.performance?.now ? globalThis.performance.now.bind(globalThis.performance) : () => Date.now() - _timeOrigin;
    nodeTiming = {
      name: "node",
      entryType: "node",
      startTime: 0,
      duration: 0,
      nodeStart: 0,
      v8Start: 0,
      bootstrapComplete: 0,
      environment: 0,
      loopStart: 0,
      loopExit: 0,
      idleTime: 0,
      uvMetricsInfo: {
        loopCount: 0,
        events: 0,
        eventsWaiting: 0
      },
      detail: void 0,
      toJSON() {
        return this;
      }
    };
    PerformanceEntry = class {
      static {
        __name(this, "PerformanceEntry");
      }
      __unenv__ = true;
      detail;
      entryType = "event";
      name;
      startTime;
      constructor(name, options) {
        this.name = name;
        this.startTime = options?.startTime || _performanceNow();
        this.detail = options?.detail;
      }
      get duration() {
        return _performanceNow() - this.startTime;
      }
      toJSON() {
        return {
          name: this.name,
          entryType: this.entryType,
          startTime: this.startTime,
          duration: this.duration,
          detail: this.detail
        };
      }
    };
    PerformanceMark = class PerformanceMark2 extends PerformanceEntry {
      static {
        __name(this, "PerformanceMark");
      }
      entryType = "mark";
      constructor() {
        super(...arguments);
      }
      get duration() {
        return 0;
      }
    };
    PerformanceMeasure = class extends PerformanceEntry {
      static {
        __name(this, "PerformanceMeasure");
      }
      entryType = "measure";
    };
    PerformanceResourceTiming = class extends PerformanceEntry {
      static {
        __name(this, "PerformanceResourceTiming");
      }
      entryType = "resource";
      serverTiming = [];
      connectEnd = 0;
      connectStart = 0;
      decodedBodySize = 0;
      domainLookupEnd = 0;
      domainLookupStart = 0;
      encodedBodySize = 0;
      fetchStart = 0;
      initiatorType = "";
      name = "";
      nextHopProtocol = "";
      redirectEnd = 0;
      redirectStart = 0;
      requestStart = 0;
      responseEnd = 0;
      responseStart = 0;
      secureConnectionStart = 0;
      startTime = 0;
      transferSize = 0;
      workerStart = 0;
      responseStatus = 0;
    };
    PerformanceObserverEntryList = class {
      static {
        __name(this, "PerformanceObserverEntryList");
      }
      __unenv__ = true;
      getEntries() {
        return [];
      }
      getEntriesByName(_name, _type) {
        return [];
      }
      getEntriesByType(type) {
        return [];
      }
    };
    Performance = class {
      static {
        __name(this, "Performance");
      }
      __unenv__ = true;
      timeOrigin = _timeOrigin;
      eventCounts = /* @__PURE__ */ new Map();
      _entries = [];
      _resourceTimingBufferSize = 0;
      navigation = void 0;
      timing = void 0;
      timerify(_fn, _options) {
        throw createNotImplementedError("Performance.timerify");
      }
      get nodeTiming() {
        return nodeTiming;
      }
      eventLoopUtilization() {
        return {};
      }
      markResourceTiming() {
        return new PerformanceResourceTiming("");
      }
      onresourcetimingbufferfull = null;
      now() {
        if (this.timeOrigin === _timeOrigin) {
          return _performanceNow();
        }
        return Date.now() - this.timeOrigin;
      }
      clearMarks(markName) {
        this._entries = markName ? this._entries.filter((e) => e.name !== markName) : this._entries.filter((e) => e.entryType !== "mark");
      }
      clearMeasures(measureName) {
        this._entries = measureName ? this._entries.filter((e) => e.name !== measureName) : this._entries.filter((e) => e.entryType !== "measure");
      }
      clearResourceTimings() {
        this._entries = this._entries.filter((e) => e.entryType !== "resource" || e.entryType !== "navigation");
      }
      getEntries() {
        return this._entries;
      }
      getEntriesByName(name, type) {
        return this._entries.filter((e) => e.name === name && (!type || e.entryType === type));
      }
      getEntriesByType(type) {
        return this._entries.filter((e) => e.entryType === type);
      }
      mark(name, options) {
        const entry = new PerformanceMark(name, options);
        this._entries.push(entry);
        return entry;
      }
      measure(measureName, startOrMeasureOptions, endMark) {
        let start;
        let end;
        if (typeof startOrMeasureOptions === "string") {
          start = this.getEntriesByName(startOrMeasureOptions, "mark")[0]?.startTime;
          end = this.getEntriesByName(endMark, "mark")[0]?.startTime;
        } else {
          start = Number.parseFloat(startOrMeasureOptions?.start) || this.now();
          end = Number.parseFloat(startOrMeasureOptions?.end) || this.now();
        }
        const entry = new PerformanceMeasure(measureName, {
          startTime: start,
          detail: {
            start,
            end
          }
        });
        this._entries.push(entry);
        return entry;
      }
      setResourceTimingBufferSize(maxSize) {
        this._resourceTimingBufferSize = maxSize;
      }
      addEventListener(type, listener, options) {
        throw createNotImplementedError("Performance.addEventListener");
      }
      removeEventListener(type, listener, options) {
        throw createNotImplementedError("Performance.removeEventListener");
      }
      dispatchEvent(event) {
        throw createNotImplementedError("Performance.dispatchEvent");
      }
      toJSON() {
        return this;
      }
    };
    PerformanceObserver = class {
      static {
        __name(this, "PerformanceObserver");
      }
      __unenv__ = true;
      static supportedEntryTypes = [];
      _callback = null;
      constructor(callback) {
        this._callback = callback;
      }
      takeRecords() {
        return [];
      }
      disconnect() {
        throw createNotImplementedError("PerformanceObserver.disconnect");
      }
      observe(options) {
        throw createNotImplementedError("PerformanceObserver.observe");
      }
      bind(fn) {
        return fn;
      }
      runInAsyncScope(fn, thisArg, ...args) {
        return fn.call(thisArg, ...args);
      }
      asyncId() {
        return 0;
      }
      triggerAsyncId() {
        return 0;
      }
      emitDestroy() {
        return this;
      }
    };
    performance = globalThis.performance && "addEventListener" in globalThis.performance ? globalThis.performance : new Performance();
  }
});

// ../../../.bun/install/global/node_modules/unenv/dist/runtime/node/perf_hooks.mjs
var init_perf_hooks = __esm({
  "../../../.bun/install/global/node_modules/unenv/dist/runtime/node/perf_hooks.mjs"() {
    init_performance2();
    init_performance();
  }
});

// ../../../.bun/install/global/node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs
var init_performance2 = __esm({
  "../../../.bun/install/global/node_modules/@cloudflare/unenv-preset/dist/runtime/polyfill/performance.mjs"() {
    init_perf_hooks();
    if (!("__unenv__" in performance)) {
      const proto = Performance.prototype;
      for (const key of Object.getOwnPropertyNames(proto)) {
        if (key !== "constructor" && !(key in performance)) {
          const desc = Object.getOwnPropertyDescriptor(proto, key);
          if (desc) {
            Object.defineProperty(performance, key, desc);
          }
        }
      }
    }
    globalThis.performance = performance;
    globalThis.Performance = Performance;
    globalThis.PerformanceEntry = PerformanceEntry;
    globalThis.PerformanceMark = PerformanceMark;
    globalThis.PerformanceMeasure = PerformanceMeasure;
    globalThis.PerformanceObserver = PerformanceObserver;
    globalThis.PerformanceObserverEntryList = PerformanceObserverEntryList;
    globalThis.PerformanceResourceTiming = PerformanceResourceTiming;
  }
});

// ../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/type.js
var require_type = __commonJS({
  "../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/type.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = TypeError;
  }
});

// (disabled):../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/util.inspect
var require_util = __commonJS({
  "(disabled):../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/util.inspect"() {
    init_performance2();
  }
});

// ../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/stringWidthRanges.js
var require_stringWidthRanges = __commonJS({
  "../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/stringWidthRanges.js"(exports, module) {
    init_performance2();
    var $join = Array.prototype.join;
    module.exports = $join.call([
      "00.v,02n.w,0gw.33,07n.6,07b.18,01.0,01.1,01.1,01.0,01k.5,0a.a,01.0,01a.k,0g.0,02t.7,01.5,02.1,01.3,",
      "0x.0,01.0,0u.q,02j.a,01m.8,09.0,0o.3,01.8,01.2,01.4,017.2,01g.1,05.8,016.1k,01j.0,01.0,04.7,04.0,",
      "03.6,0a.1,0t.0,01m.0,04.3,08.0,0k.1,0q.0,02.1,01l.0,04.1,04.1,02.2,03.0,0u.1,03.0,0b.1,01l.0,04.4,",
      "01.1,04.0,0k.1,0m.5,01.0,01m.0,02.0,01.3,08.0,07.1,0b.1,0u.0,01p.0,0c.0,01e.0,03.0,01j.0,01.2,05.2,",
      "01.3,07.1,0b.1,0t.0,01m.0,02.0,06.0,05.1,0k.1,0s.1,01l.1,04.3,08.0,0k.1,0t.0,020.0,07.2,01.0,02i.0,",
      "02.6,0c.7,02q.0,02.8,0b.6,021.1,0r.0,01.0,01.0,01j.d,01.4,01.1,05.a,01.z,09.0,02u.3,01.5,01.1,02.1,",
      "0p.1,04.2,0g.3,0d.0,02.1,06.0,0f.0,22q.2n,0e5.2,0qa.2,0t.1,0u.1,0u.1,01s.1,01.6,08.0,02.a,09.0,",
      "019.4,039.1,0y.0,03a.2,04.1,09.0,06.2,063.1,02.0,01m.0,01.6,01.0,01.0,02.7,06.9,02.0,01c.19,02.b,",
      "0k.3,01c.0,01.4,01.0,05.0,014.8,0c.1,0w.3,02.1,01.2,01k.0,01.1,03.0,01.2,01m.7,02.1,048.2,01.c,01.6,",
      "04.0,06.0,03.1,05i.1r,0ej.4,0q.4,01d.4,01.9,02o.w,2fd.1,2d.1,25a.3,23.0,22.0,2eh.1,2l.1,2q.7,2g.b,",
      "217.0,2a.5,23.0,2d.0,28.1,2h.1,25.1,28.0,25.0,2l.0,27.1,21.0,24.0,22.0,27.0,24.1,2s.0,2z.0,21.0,",
      "24.2,21.0,21p.2,2o.0,2e.0,2nv.1,21f.0,24.0,0bd.2,03x.0,02o.v,23k.p,21.2g,2c.5x,2q.26,22.2d,22.2u,",
      "25.16,21.2l,21.2d,29.1b,21.13,28.mkc,23.1i,0bs.3,01.9,0w.1,028.1,07k.0,03.0,04.0,0p.1,05.0,047.1,",
      "0q.h,0d.0,012.7,0p.a,2e.s,03.2,01c.0,02.3,02.1,013.0,01v.5,02.1,02.1,0c.0,08.0,01b.0,01f.0,01.2,",
      "02.1,05.1,01.0,016.1,08.0,06m.0,02.0,04.0,2i.8mb,26l8.e7,0u.0,0kh.f,20.9,06.f,20.y,21.i,21.3,043.0,",
      "21.2n,23j.6,0i.2,0e9.0,06a.0,045.4,01ae.2,01.1,05.3,014.2,04.0,04l.1,0fx.3,01t.4,08t.1,025.5,01y.a,",
      "01d.3,03f.0,01i.e,015.0,02.1,0a.2,01d.3,02.1,02.0,04.0,0a.0,01e.2,010.4,01.7,01q.0,0c.1,01g.8,0a.3,",
      "02.0,02n.2,02.0,01.1,06.0,02.0,04d.0,03.7,0l.1,01l.1,03.0,011.6,03.4,01y.5,0d.0,01.0,01.0,0e.1,",
      "02d.7,02.2,01.0,0n.0,02c.5,01.0,04.1,01.1,06m.3,06.1,01.1,0r.1,02d.7,02.0,01.1,02y.0,01.0,02.5,01.0,",
      "02t.0,01.0,02.3,01.4,077.8,01.1,074.1,01.0,04.0,040.3,02.1,04.0,0w.9,014.5,02.3,08.0,09.5,02.2,",
      "01a.c,01.1,05i.0,01.2,01.0,05l.6,01.5,01.0,02a.l,02.6,01.1,01.1,03e.5,03.0,01.1,01.6,01.0,020.1,",
      "03.0,01.0,09n.1,0b.1,01g.4,05.0,01.0,0n.0,0445.g,06.e,08ug.b,03.2,01xc.4,01n.6,0t4.0,01r.3,225.4,",
      "2b.6,29.5p1,215.v,22p.36,26pp.3,21.6,21.1,21.82,2f.0,2t.2,22.0,2e.3,28.az,01wh.1,01.3,03mk.19,02.m,",
      "2ev.1,30.4,02.2,09.f,02.6,0u.3,2d.1,30.3,03l.2,257.2e,29.m,01ah.1i,04.1d,08.0,0e.0,0m.4,01.e,011s.6,",
      "01.g,02.6,01.1,01.4,02s.0,04g.6,0af.0,01p.3,0e4.3,072.1,06r.0,02.0,07.1,05.0,0d6.6,031.6,21bt.0,",
      "25m.0,25a.0,22.9,223.s,2d.17,24.8,27.1,2e.5,24a.w,2c.8,21.1x,21.l,2c.16,24.4,2c.g,23.0,23.1y,21.0,",
      "21.56,22.1q,2d.3,21.n,2i.0,2q.1,2d.0,22e.2c,21c.1x,26.0,23.2,22.3,23.3,2b.1,27.8,26b.b,24.0,27v.1a,",
      "21.9,21.54,234.c,23.a,23.1k,21.0,24.f,22.b,24.9,2zr.1ekd,22.1ekd,0e1oj.0,0u.2n,03k.6n"
    ], "");
  }
});

// ../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/stringWidth.js
var require_stringWidth = __commonJS({
  "../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/stringWidth.js"(exports, module) {
    init_performance2();
    var $charCodeAt = String.prototype.charCodeAt;
    var $indexOf = String.prototype.indexOf;
    var $normalize = String.prototype.normalize;
    var $slice = String.prototype.slice;
    var $split = String.prototype.split;
    var $floor = Math.floor;
    var $parseInt = parseInt;
    var ranges = require_stringWidthRanges();
    var starts = [];
    var ends = [];
    var widths = [];
    var tokens = $split.call(ranges, ",");
    var previousEnd = -1;
    for (t = 0; t < tokens.length; t++) {
      dot = $indexOf.call(tokens[t], ".");
      starts[t] = previousEnd + 1 + $parseInt($slice.call(tokens[t], 1, dot), 36);
      previousEnd = starts[t] + $parseInt($slice.call(tokens[t], dot + 1), 36);
      ends[t] = previousEnd;
      widths[t] = Number($slice.call(tokens[t], 0, 1));
    }
    var dot;
    var t;
    function codePointWidth(code) {
      var low = 0;
      var high = starts.length - 1;
      while (low <= high) {
        var mid = $floor((low + high) / 2);
        if (code < starts[mid]) {
          high = mid - 1;
        } else if (code > ends[mid]) {
          low = mid + 1;
        } else {
          return widths[mid];
        }
      }
      return 1;
    }
    __name(codePointWidth, "codePointWidth");
    function unicodeWidth(str2) {
      var width = 0;
      for (var i = 0; i < str2.length; i++) {
        var code = $charCodeAt.call(str2, i);
        if (code >= 55296 && code <= 56319 && i + 1 < str2.length) {
          var next = $charCodeAt.call(str2, i + 1);
          if (next >= 56320 && next <= 57343) {
            code = (code - 55296) * 1024 + (next - 56320) + 65536;
            i += 1;
          }
        }
        width += codePointWidth(code);
      }
      return width;
    }
    __name(unicodeWidth, "unicodeWidth");
    module.exports = /* @__PURE__ */ __name(function getStringWidth(str2) {
      var width = 0;
      for (var i = 0; i < str2.length; i++) {
        var code = $charCodeAt.call(str2, i);
        if (code >= 127) {
          var rest = $slice.call(str2, i);
          return width + unicodeWidth($normalize ? $normalize.call(rest, "NFC") : rest);
        }
        width += code >= 32 ? 1 : 0;
      }
      return width;
    }, "getStringWidth");
  }
});

// ../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/index.js
var require_object_inspect = __commonJS({
  "../node_modules/.bun/object-inspect@1.14.0/node_modules/object-inspect/index.js"(exports, module) {
    init_performance2();
    var hasMap = typeof Map === "function" && Map.prototype;
    var mapSizeDescriptor = Object.getOwnPropertyDescriptor && hasMap ? Object.getOwnPropertyDescriptor(Map.prototype, "size") : null;
    var mapSize = hasMap && mapSizeDescriptor && typeof mapSizeDescriptor.get === "function" ? mapSizeDescriptor.get : null;
    var mapForEach = hasMap && Map.prototype.forEach;
    var mapEntries = hasMap && Map.prototype.entries;
    var hasSet = typeof Set === "function" && Set.prototype;
    var setSizeDescriptor = Object.getOwnPropertyDescriptor && hasSet ? Object.getOwnPropertyDescriptor(Set.prototype, "size") : null;
    var setSize = hasSet && setSizeDescriptor && typeof setSizeDescriptor.get === "function" ? setSizeDescriptor.get : null;
    var setForEach = hasSet && Set.prototype.forEach;
    var setValues = hasSet && Set.prototype.values;
    var hasWeakMap = typeof WeakMap === "function" && WeakMap.prototype;
    var weakMapHas = hasWeakMap ? WeakMap.prototype.has : null;
    var hasWeakSet = typeof WeakSet === "function" && WeakSet.prototype;
    var weakSetHas = hasWeakSet ? WeakSet.prototype.has : null;
    var hasWeakRef = typeof WeakRef === "function" && WeakRef.prototype;
    var weakRefDeref = hasWeakRef ? WeakRef.prototype.deref : null;
    var booleanValueOf = Boolean.prototype.valueOf;
    var objectToString = Object.prototype.toString;
    var functionToString = Function.prototype.toString;
    var $match = String.prototype.match;
    var $slice = String.prototype.slice;
    var $replace = String.prototype.replace;
    var $toUpperCase = String.prototype.toUpperCase;
    var $toLowerCase = String.prototype.toLowerCase;
    var $test = RegExp.prototype.test;
    var $concat = Array.prototype.concat;
    var $join = Array.prototype.join;
    var $arrSlice = Array.prototype.slice;
    var $floor = Math.floor;
    var $max = Math.max;
    var $min = Math.min;
    var $round = Math.round;
    var $sqrt = Math.sqrt;
    var bigIntValueOf = typeof BigInt === "function" ? BigInt.prototype.valueOf : null;
    var gOPS = Object.getOwnPropertySymbols;
    var symToString = typeof Symbol === "function" && typeof Symbol.iterator === "symbol" ? Symbol.prototype.toString : null;
    var hasShammedSymbols = typeof Symbol === "function" && typeof Symbol.iterator === "object";
    var toStringTag = typeof Symbol === "function" && Symbol.toStringTag && (hasShammedSymbols ? typeof Symbol.toStringTag === "object" : typeof Symbol.toStringTag === "symbol") ? Symbol.toStringTag : null;
    var isEnumerable = Object.prototype.propertyIsEnumerable;
    var gPO = (typeof Reflect === "function" ? Reflect.getPrototypeOf : Object.getPrototypeOf) || ([].__proto__ === Array.prototype ? function(O) {
      return O.__proto__;
    } : null);
    var mapIteratorNext = mapEntries && gPO ? gPO(mapEntries.call(/* @__PURE__ */ new Map())).next : null;
    var setIteratorNext = setValues && gPO ? gPO(setValues.call(/* @__PURE__ */ new Set())).next : null;
    var typedArrayProto = typeof Uint8Array === "function" && gPO ? gPO(Uint8Array.prototype) : null;
    var typedArrayTag = typedArrayProto && toStringTag ? getterOf(typedArrayProto, toStringTag) : null;
    var typedArrayLength = typedArrayProto ? getterOf(typedArrayProto, "length") : null;
    var typedArrayToString = /^\[object (?:Int8|Uint8|Uint8Clamped|Int16|Uint16|Int32|Uint32|Float16|Float32|Float64|BigInt64|BigUint64)Array\]$/;
    var typedArrayLengths = { __proto__: null };
    if (!typedArrayLength) {
      TypedArrays = [
        typeof Int8Array === "function" && Int8Array,
        typeof Uint8Array === "function" && Uint8Array,
        typeof Uint8ClampedArray === "function" && Uint8ClampedArray,
        typeof Int16Array === "function" && Int16Array,
        typeof Uint16Array === "function" && Uint16Array,
        typeof Int32Array === "function" && Int32Array,
        typeof Uint32Array === "function" && Uint32Array,
        typeof Float32Array === "function" && Float32Array,
        typeof Float64Array === "function" && Float64Array
      ];
      for (ta = 0; ta < TypedArrays.length; ta++) {
        TypedArray = TypedArrays[ta];
        lengthGetter = TypedArray && getterOf(TypedArray.prototype, "length");
        if (lengthGetter) {
          typedArrayLengths[toStr(new TypedArray(0))] = lengthGetter;
        }
      }
    }
    var TypedArrays;
    var TypedArray;
    var lengthGetter;
    var ta;
    function addNumericSeparator(num2, str2) {
      if (num2 === Infinity || num2 === -Infinity || num2 !== num2 || num2 && num2 > -1e3 && num2 < 1e3 || $test.call(/e/, str2)) {
        return str2;
      }
      var sepRegex = /[0-9](?=(?:[0-9]{3})+(?![0-9]))/g;
      if (typeof num2 === "number") {
        var int = num2 < 0 ? -$floor(-num2) : $floor(num2);
        if (int !== num2) {
          var intStr = String(int);
          var dec = $slice.call(str2, intStr.length + 1);
          return $replace.call(intStr, sepRegex, "$&_") + "." + $replace.call($replace.call(dec, /([0-9]{3})/g, "$&_"), /_$/, "");
        }
      }
      return $replace.call(str2, sepRegex, "$&_");
    }
    __name(addNumericSeparator, "addNumericSeparator");
    var utilInspect = require_util();
    var getStringWidth = require_stringWidth();
    var inspectCustom = utilInspect.custom;
    var inspectSymbol = isSymbol(inspectCustom) ? inspectCustom : null;
    var quotes = {
      __proto__: null,
      "double": '"',
      single: "'"
    };
    var quoteREs = {
      __proto__: null,
      "double": /(["\\])/g,
      single: /(['\\])/g
    };
    module.exports = /* @__PURE__ */ __name(function inspect_(obj, options, depth, seen, breakState) {
      var opts = options || {};
      if (has(opts, "quoteStyle") && !has(quotes, opts.quoteStyle)) {
        throw new TypeError('option "quoteStyle" must be "single" or "double"');
      }
      if (has(opts, "maxStringLength") && (typeof opts.maxStringLength === "number" ? opts.maxStringLength < 0 && opts.maxStringLength !== Infinity : opts.maxStringLength !== null)) {
        throw new TypeError('option "maxStringLength", if provided, must be a non-negative integer, Infinity, or `null`');
      }
      if (has(opts, "maxCollectionLength") && opts.maxCollectionLength !== null && opts.maxCollectionLength !== Infinity && !(typeof opts.maxCollectionLength === "number" && opts.maxCollectionLength >= 0 && $floor(opts.maxCollectionLength) === opts.maxCollectionLength)) {
        throw new TypeError('option "maxCollectionLength", if provided, must be a non-negative integer, Infinity, or `null`');
      }
      var maxCollectionLength = typeof opts.maxCollectionLength === "number" ? opts.maxCollectionLength : Infinity;
      var customInspect = has(opts, "customInspect") ? opts.customInspect : true;
      if (typeof customInspect !== "boolean" && customInspect !== "symbol") {
        throw new TypeError("option \"customInspect\", if provided, must be `true`, `false`, or `'symbol'`");
      }
      if (has(opts, "indent") && opts.indent !== null && opts.indent !== "	" && !(parseInt(opts.indent, 10) === opts.indent && opts.indent > 0)) {
        throw new TypeError('option "indent" must be "\\t", an integer > 0, or `null`');
      }
      if (has(opts, "numericSeparator") && typeof opts.numericSeparator !== "boolean") {
        throw new TypeError('option "numericSeparator", if provided, must be `true` or `false`');
      }
      var numericSeparator = opts.numericSeparator;
      if (has(opts, "multilineStrings") && typeof opts.multilineStrings !== "boolean") {
        throw new TypeError('option "multilineStrings", if provided, must be `true` or `false`');
      }
      var hasBreakLength = has(opts, "breakLength");
      if (hasBreakLength && opts.breakLength !== Infinity && (typeof opts.breakLength !== "number" || opts.breakLength < 0 || parseInt(opts.breakLength, 10) !== opts.breakLength)) {
        throw new TypeError('option "breakLength", if provided, must be a non-negative integer or `Infinity`');
      }
      if (typeof obj === "undefined") {
        return "undefined";
      }
      if (obj === null) {
        return "null";
      }
      if (typeof obj === "boolean") {
        return obj ? "true" : "false";
      }
      if (typeof obj === "string") {
        return inspectString(obj, opts);
      }
      if (typeof obj === "number") {
        if (obj === 0) {
          return Infinity / obj > 0 ? "0" : "-0";
        }
        var str2 = String(obj);
        return numericSeparator ? addNumericSeparator(obj, str2) : str2;
      }
      if (typeof obj === "bigint") {
        var bigIntStr = String(obj) + "n";
        return numericSeparator ? addNumericSeparator(obj, bigIntStr) : bigIntStr;
      }
      var maxDepth = typeof opts.depth === "undefined" ? 5 : opts.depth;
      if (typeof depth === "undefined") {
        depth = 0;
      }
      if (depth >= maxDepth && maxDepth > 0 && typeof obj === "object") {
        return isArray(obj) ? "[Array]" : "[Object]";
      }
      var indent = getIndent(hasBreakLength && (typeof opts.indent === "undefined" || opts.indent === null) ? { indent: 2 } : opts, depth);
      var layout = hasBreakLength ? {
        breakLength: opts.breakLength,
        depth,
        indent,
        maxCollectionLength,
        state: breakState || { currentDepth: depth }
      } : null;
      if (typeof seen === "undefined") {
        seen = [];
      } else if (indexOf(seen, obj) >= 0) {
        return "[Circular]";
      }
      function inspect(value, from, noIndent) {
        var nextSeen = seen;
        if (from) {
          nextSeen = $arrSlice.call(seen);
          nextSeen.push(from);
        }
        if (noIndent && !layout) {
          var newOpts = {
            depth: opts.depth
          };
          if (has(opts, "quoteStyle")) {
            newOpts.quoteStyle = opts.quoteStyle;
          }
          if (has(opts, "maxCollectionLength")) {
            newOpts.maxCollectionLength = opts.maxCollectionLength;
          }
          return inspect_(value, newOpts, depth + 1, nextSeen);
        }
        return inspect_(value, opts, depth + 1, nextSeen, layout ? layout.state : breakState);
      }
      __name(inspect, "inspect");
      function enter() {
        if (layout) {
          var previousDepth = layout.state.currentDepth;
          layout.state.currentDepth = depth;
          return previousDepth;
        }
        return null;
      }
      __name(enter, "enter");
      function leaveIfEmpty(entries, previousDepth) {
        if (layout && entries.length === 0) {
          layout.state.currentDepth = previousDepth;
        }
      }
      __name(leaveIfEmpty, "leaveIfEmpty");
      if (typeof obj === "function" && !isRegExp(obj)) {
        var name = nameOf(obj);
        var fnDepth = enter();
        var keys = arrObjKeys(obj, inspect);
        leaveIfEmpty(keys, fnDepth);
        if (layout && keys.length > 0) {
          return breakLines(keys, bracesOf("{", "}", "[Function" + (name ? ": " + name : " (anonymous)") + "]", " "), layout);
        }
        return "[Function" + (name ? ": " + name : " (anonymous)") + "]" + (keys.length > 0 ? " { " + $join.call(keys, ", ") + " }" : "");
      }
      if (isSymbol(obj)) {
        var symString = hasShammedSymbols ? $replace.call(String(obj), /^(Symbol\(.*\))_[^)]*$/, "$1") : symToString.call(obj);
        return typeof obj === "object" && !hasShammedSymbols ? markBoxed(symString) : symString;
      }
      if (isElement(obj)) {
        var s = "<" + $toLowerCase.call(String(obj.nodeName));
        var attrs = obj.attributes || [];
        for (var i = 0; i < attrs.length; i++) {
          s += " " + attrs[i].name + "=" + wrapQuotes(quote(attrs[i].value), "double", opts);
        }
        s += ">";
        if (obj.childNodes && obj.childNodes.length) {
          s += "...";
        }
        s += "</" + $toLowerCase.call(String(obj.nodeName)) + ">";
        return s;
      }
      if (isArray(obj)) {
        if (obj.length === 0) {
          return "[]";
        }
        enter();
        var xs = arrObjKeys(obj, inspect, maxCollectionLength);
        if (layout) {
          return breakLines(xs, bracesOf("[", "]", "", " "), layout, obj);
        }
        if (indent && !singleLineValues(xs)) {
          return "[" + indentedJoin(xs, indent) + "]";
        }
        return "[ " + $join.call(xs, ", ") + " ]";
      }
      if (isError(obj)) {
        var errorDepth = enter();
        var parts = arrObjKeys(obj, inspect);
        if (!("cause" in Error.prototype) && "cause" in obj && !isEnumerable.call(obj, "cause")) {
          parts = $concat.call(["[cause]: " + inspect(obj.cause)], parts);
        }
        leaveIfEmpty(parts, errorDepth);
        if (parts.length === 0) {
          return "[" + String(obj) + "]";
        }
        if (layout) {
          return breakLines(parts, bracesOf("{ [" + String(obj) + "]", "}", "", " "), layout);
        }
        return "{ [" + String(obj) + "] " + $join.call(parts, ", ") + " }";
      }
      if (typeof obj === "object" && customInspect) {
        if (inspectSymbol && typeof obj[inspectSymbol] === "function" && utilInspect) {
          return utilInspect(obj, { depth: maxDepth - depth });
        } else if (customInspect !== "symbol" && typeof obj.inspect === "function") {
          return obj.inspect();
        }
      }
      if (isMap(obj)) {
        var mapParts = [];
        var mapDepth = enter();
        if (mapIteratorNext && maxCollectionLength < mapSize.call(obj)) {
          var mapIterator = mapEntries.call(obj);
          var mapStep;
          while (mapParts.length < maxCollectionLength && !(mapStep = mapIteratorNext.call(mapIterator)).done) {
            mapParts.push(inspect(mapStep.value[0], obj, true) + " => " + inspect(mapStep.value[1], obj));
          }
        } else if (mapForEach) {
          mapForEach.call(obj, function(value, key) {
            if (mapParts.length < maxCollectionLength) {
              mapParts.push(inspect(key, obj, true) + " => " + inspect(value, obj));
            }
          });
        }
        var mapLength = mapSize.call(obj);
        if (maxCollectionLength !== Infinity && mapLength > mapParts.length) {
          mapParts.push(moreItems(mapLength - mapParts.length));
        }
        leaveIfEmpty(mapParts, mapDepth);
        if (layout) {
          return breakLines(mapParts, bracesOf("Map (" + mapLength + ") {", "}", "", ""), layout);
        }
        return collectionOf("Map", mapLength, mapParts, indent);
      }
      if (isSet(obj)) {
        var setParts = [];
        var setDepth = enter();
        if (setIteratorNext && maxCollectionLength < setSize.call(obj)) {
          var setIterator = setValues.call(obj);
          var setStep;
          while (setParts.length < maxCollectionLength && !(setStep = setIteratorNext.call(setIterator)).done) {
            setParts.push(inspect(setStep.value, obj));
          }
        } else if (setForEach) {
          setForEach.call(obj, function(value) {
            if (setParts.length < maxCollectionLength) {
              setParts.push(inspect(value, obj));
            }
          });
        }
        var setLength = setSize.call(obj);
        if (maxCollectionLength !== Infinity && setLength > setParts.length) {
          setParts.push(moreItems(setLength - setParts.length));
        }
        leaveIfEmpty(setParts, setDepth);
        if (layout) {
          return breakLines(setParts, bracesOf("Set (" + setLength + ") {", "}", "", ""), layout);
        }
        return collectionOf("Set", setLength, setParts, indent);
      }
      if (isWeakMap(obj)) {
        return weakCollectionOf("WeakMap");
      }
      if (isWeakSet(obj)) {
        return weakCollectionOf("WeakSet");
      }
      if (isWeakRef(obj)) {
        return weakCollectionOf("WeakRef");
      }
      if (isNumber(obj)) {
        return markBoxed(inspect(Number(obj)));
      }
      if (isBigInt(obj)) {
        return markBoxed(inspect(bigIntValueOf.call(obj)));
      }
      if (isBoolean(obj)) {
        return markBoxed(booleanValueOf.call(obj));
      }
      if (isString(obj)) {
        return markBoxed(inspect(String(obj)));
      }
      if (typeof window !== "undefined" && obj === window) {
        return "{ [object Window] }";
      }
      if (typeof globalThis !== "undefined" && obj === globalThis || typeof global !== "undefined" && obj === global) {
        return "{ [object globalThis] }";
      }
      if (!isDate(obj) && !isRegExp(obj)) {
        var objectDepth = enter();
        var ys = arrObjKeys(obj, inspect, maxCollectionLength);
        leaveIfEmpty(ys, objectDepth);
        var isPlainObject = gPO ? gPO(obj) === Object.prototype : obj instanceof Object || obj.constructor === Object;
        var protoTag = (gPO ? gPO(obj) === null : !(obj instanceof Object)) ? "null prototype" : "";
        var stringTag = !isPlainObject && toStringTag && Object(obj) === obj && toStringTag in obj ? $slice.call(toStr(obj), 8, -1) : protoTag ? "Object" : "";
        var constructorTag = isPlainObject || typeof obj.constructor !== "function" ? "" : obj.constructor.name ? obj.constructor.name + " " : "";
        var tag = constructorTag + (stringTag || protoTag ? "[" + $join.call($concat.call([], stringTag || [], protoTag || []), ": ") + "] " : "");
        if (ys.length === 0) {
          return tag + "{}";
        }
        if (layout) {
          return breakLines(ys, bracesOf(tag + "{", "}", "", " "), layout);
        }
        if (indent) {
          return tag + "{" + indentedJoin(ys, indent) + "}";
        }
        return tag + "{ " + $join.call(ys, ", ") + " }";
      }
      return String(obj);
    }, "inspect_");
    function wrapQuotes(s, defaultStyle, opts) {
      var style = opts.quoteStyle || defaultStyle;
      var quoteChar = quotes[style];
      return quoteChar + s + quoteChar;
    }
    __name(wrapQuotes, "wrapQuotes");
    function quote(s) {
      return $replace.call(String(s), /"/g, "&quot;");
    }
    __name(quote, "quote");
    function canTrustToString(obj) {
      return !toStringTag || !(typeof obj === "object" && (toStringTag in obj || typeof obj[toStringTag] !== "undefined"));
    }
    __name(canTrustToString, "canTrustToString");
    function isArray(obj) {
      return toStr(obj) === "[object Array]" && canTrustToString(obj);
    }
    __name(isArray, "isArray");
    function isDate(obj) {
      return toStr(obj) === "[object Date]" && canTrustToString(obj);
    }
    __name(isDate, "isDate");
    function isRegExp(obj) {
      return toStr(obj) === "[object RegExp]" && canTrustToString(obj);
    }
    __name(isRegExp, "isRegExp");
    function isError(obj) {
      return toStr(obj) === "[object Error]" && canTrustToString(obj);
    }
    __name(isError, "isError");
    function isString(obj) {
      return toStr(obj) === "[object String]" && canTrustToString(obj);
    }
    __name(isString, "isString");
    function isNumber(obj) {
      return toStr(obj) === "[object Number]" && canTrustToString(obj);
    }
    __name(isNumber, "isNumber");
    function isBoolean(obj) {
      return toStr(obj) === "[object Boolean]" && canTrustToString(obj);
    }
    __name(isBoolean, "isBoolean");
    function isSymbol(obj) {
      if (hasShammedSymbols) {
        return obj && typeof obj === "object" && obj instanceof Symbol;
      }
      if (typeof obj === "symbol") {
        return true;
      }
      if (!obj || typeof obj !== "object" || !symToString) {
        return false;
      }
      try {
        symToString.call(obj);
        return true;
      } catch (e) {
      }
      return false;
    }
    __name(isSymbol, "isSymbol");
    function isBigInt(obj) {
      if (!obj || typeof obj !== "object" || !bigIntValueOf) {
        return false;
      }
      try {
        bigIntValueOf.call(obj);
        return true;
      } catch (e) {
      }
      return false;
    }
    __name(isBigInt, "isBigInt");
    var hasOwn = Object.prototype.hasOwnProperty || function(key) {
      return key in this;
    };
    function has(obj, key) {
      return hasOwn.call(obj, key);
    }
    __name(has, "has");
    function toStr(obj) {
      return objectToString.call(obj);
    }
    __name(toStr, "toStr");
    function isTypedArray(obj) {
      if (typedArrayTag) {
        return !!typedArrayTag.call(obj);
      }
      return !toStringTag && $test.call(typedArrayToString, toStr(obj));
    }
    __name(isTypedArray, "isTypedArray");
    function getTypedArrayLength(obj) {
      if (typedArrayLength) {
        return typedArrayLength.call(obj);
      }
      var getter = typedArrayLengths[toStr(obj)];
      return getter ? getter.call(obj) : obj.length;
    }
    __name(getTypedArrayLength, "getTypedArrayLength");
    function getterOf(obj, key) {
      var descriptor = Object.getOwnPropertyDescriptor ? Object.getOwnPropertyDescriptor(obj, key) : null;
      return descriptor && typeof descriptor.get === "function" ? descriptor.get : null;
    }
    __name(getterOf, "getterOf");
    function moreItems(count) {
      return "... " + count + " more item" + (count > 1 ? "s" : "");
    }
    __name(moreItems, "moreItems");
    function nameOf(f) {
      if (f.name) {
        return f.name;
      }
      var m = $match.call(functionToString.call(f), /^function\s*([\w$]+)/);
      if (m) {
        return m[1];
      }
      return null;
    }
    __name(nameOf, "nameOf");
    function indexOf(xs, x) {
      if (xs.indexOf) {
        return xs.indexOf(x);
      }
      for (var i = 0, l = xs.length; i < l; i++) {
        if (xs[i] === x) {
          return i;
        }
      }
      return -1;
    }
    __name(indexOf, "indexOf");
    function isMap(x) {
      if (!mapSize || !x || typeof x !== "object") {
        return false;
      }
      try {
        mapSize.call(x);
        try {
          setSize.call(x);
        } catch (s) {
          return true;
        }
        return x instanceof Map;
      } catch (e) {
      }
      return false;
    }
    __name(isMap, "isMap");
    function isWeakMap(x) {
      if (!weakMapHas || !x || typeof x !== "object") {
        return false;
      }
      try {
        weakMapHas.call(x, weakMapHas);
        try {
          weakSetHas.call(x, weakSetHas);
        } catch (s) {
          return true;
        }
        return x instanceof WeakMap;
      } catch (e) {
      }
      return false;
    }
    __name(isWeakMap, "isWeakMap");
    function isWeakRef(x) {
      if (!weakRefDeref || !x || typeof x !== "object") {
        return false;
      }
      try {
        weakRefDeref.call(x);
        return true;
      } catch (e) {
      }
      return false;
    }
    __name(isWeakRef, "isWeakRef");
    function isSet(x) {
      if (!setSize || !x || typeof x !== "object") {
        return false;
      }
      try {
        setSize.call(x);
        try {
          mapSize.call(x);
        } catch (m) {
          return true;
        }
        return x instanceof Set;
      } catch (e) {
      }
      return false;
    }
    __name(isSet, "isSet");
    function isWeakSet(x) {
      if (!weakSetHas || !x || typeof x !== "object") {
        return false;
      }
      try {
        weakSetHas.call(x, weakSetHas);
        try {
          weakMapHas.call(x, weakMapHas);
        } catch (s) {
          return true;
        }
        return x instanceof WeakSet;
      } catch (e) {
      }
      return false;
    }
    __name(isWeakSet, "isWeakSet");
    function isElement(x) {
      if (!x || typeof x !== "object") {
        return false;
      }
      if (typeof HTMLElement !== "undefined" && x instanceof HTMLElement) {
        return true;
      }
      return typeof x.nodeName === "string" && typeof x.getAttribute === "function";
    }
    __name(isElement, "isElement");
    function inspectString(str2, opts) {
      if (str2.length > opts.maxStringLength) {
        var remaining = str2.length - opts.maxStringLength;
        var trailer = "... " + remaining + " more character" + (remaining > 1 ? "s" : "");
        return inspectString($slice.call(str2, 0, opts.maxStringLength), opts) + trailer;
      }
      var quoteRE = quoteREs[opts.quoteStyle || "single"];
      quoteRE.lastIndex = 0;
      var s = $replace.call($replace.call(str2, quoteRE, "\\$1"), opts.multilineStrings ? /[\x00-\x09\x0b-\x1f]/g : /[\x00-\x1f]/g, lowbyte);
      return wrapQuotes(s, "single", opts);
    }
    __name(inspectString, "inspectString");
    function lowbyte(c) {
      var n = c.charCodeAt(0);
      var x = {
        8: "b",
        9: "t",
        10: "n",
        12: "f",
        13: "r"
      }[n];
      if (x) {
        return "\\" + x;
      }
      return "\\x" + (n < 16 ? "0" : "") + $toUpperCase.call(n.toString(16));
    }
    __name(lowbyte, "lowbyte");
    function markBoxed(str2) {
      return "Object(" + str2 + ")";
    }
    __name(markBoxed, "markBoxed");
    function weakCollectionOf(type) {
      return type + " { ? }";
    }
    __name(weakCollectionOf, "weakCollectionOf");
    function collectionOf(type, size, entries, indent) {
      var joinedEntries = indent ? indentedJoin(entries, indent) : $join.call(entries, ", ");
      return type + " (" + size + ") {" + joinedEntries + "}";
    }
    __name(collectionOf, "collectionOf");
    function isBelowBreakLength(entries, start, breakLength) {
      if (breakLength === Infinity) {
        return singleLineValues(entries);
      }
      var totalLength = entries.length + start;
      if (totalLength + entries.length > breakLength) {
        return false;
      }
      for (var i = 0; i < entries.length; i++) {
        totalLength += entries[i].length;
        if (totalLength > breakLength) {
          return false;
        }
      }
      return true;
    }
    __name(isBelowBreakLength, "isBelowBreakLength");
    function padTo(str2, width, atStart) {
      var fill = width > str2.length ? $join.call(Array(width - str2.length + 1), " ") : "";
      return atStart ? fill + str2 : str2 + fill;
    }
    __name(padTo, "padTo");
    function groupArrayElements(entries, layout, value) {
      var separatorSpace = 2;
      var totalLength = 0;
      var maxLength = 0;
      var outputLength = entries.length;
      if (layout.maxCollectionLength < entries.length) {
        outputLength -= 1;
      }
      var dataLen = [];
      for (var i = 0; i < outputLength; i++) {
        dataLen[i] = getStringWidth(entries[i]);
        totalLength += dataLen[i] + separatorSpace;
        if (maxLength < dataLen[i]) {
          maxLength = dataLen[i];
        }
      }
      var actualMax = maxLength + separatorSpace;
      var indentationLvl = layout.indent.prev.length;
      if (actualMax * 3 + indentationLvl >= layout.breakLength || totalLength / actualMax <= 5 && maxLength > 6) {
        return entries;
      }
      var averageBias = $sqrt(actualMax - totalLength / entries.length);
      var biasedMax = $max(actualMax - 3 - averageBias, 1);
      var columns = $min(
        $round($sqrt(2.5 * biasedMax * outputLength) / biasedMax),
        $floor((layout.breakLength - indentationLvl) / actualMax),
        12,
        // `compact` * 4
        15
      );
      if (columns <= 1) {
        return entries;
      }
      var maxLineLength = [];
      for (var c = 0; c < columns; c++) {
        var lineMaxLength = 0;
        for (var j = c; j < entries.length; j += columns) {
          if (dataLen[j] > lineMaxLength) {
            lineMaxLength = dataLen[j];
          }
        }
        maxLineLength[c] = lineMaxLength + separatorSpace;
      }
      var numeric = true;
      for (var k = 0; k < entries.length && numeric; k++) {
        numeric = typeof value[k] === "number" || typeof value[k] === "bigint";
      }
      var grouped = [];
      for (var row = 0; row < outputLength; row += columns) {
        var max = $min(row + columns, outputLength);
        var str2 = "";
        var col = row;
        for (; col < max - 1; col++) {
          str2 += padTo(entries[col] + ", ", maxLineLength[col - row] + (entries[col].length - dataLen[col]), numeric);
        }
        var lastPadding = maxLineLength[col - row] + (entries[col].length - dataLen[col]) - separatorSpace;
        str2 += numeric ? padTo(entries[col], lastPadding, true) : entries[col];
        grouped.push(str2);
      }
      if (outputLength < entries.length) {
        grouped.push(entries[outputLength]);
      }
      return grouped;
    }
    __name(groupArrayElements, "groupArrayElements");
    function bracesOf(opening, closing, base, padding) {
      return [
        opening,
        closing,
        base,
        padding
      ];
    }
    __name(bracesOf, "bracesOf");
    function breakLines(entries, braces, layout, arrayValue) {
      var output = arrayValue && entries.length > 6 ? groupArrayElements(entries, layout, arrayValue) : entries;
      var base = braces[2] ? braces[2] + " " : "";
      if (layout.state.currentDepth - layout.depth < 3 && output.length === entries.length) {
        var start = output.length + layout.indent.prev.length + braces[0].length + braces[2].length + 10;
        if (isBelowBreakLength(output, start, layout.breakLength)) {
          var joined = $join.call(output, ", ");
          if (indexOf(joined, "\n") < 0) {
            return base + braces[0] + braces[3] + joined + braces[3] + braces[1];
          }
        }
      }
      return base + braces[0] + indentedJoin(output, layout.indent) + braces[1];
    }
    __name(breakLines, "breakLines");
    function singleLineValues(xs) {
      for (var i = 0; i < xs.length; i++) {
        if (indexOf(xs[i], "\n") >= 0) {
          return false;
        }
      }
      return true;
    }
    __name(singleLineValues, "singleLineValues");
    function getIndent(opts, depth) {
      var baseIndent;
      if (opts.indent === "	") {
        baseIndent = "	";
      } else if (typeof opts.indent === "number" && opts.indent > 0) {
        baseIndent = $join.call(Array(opts.indent + 1), " ");
      } else {
        return null;
      }
      return {
        base: baseIndent,
        prev: $join.call(Array(depth + 1), baseIndent)
      };
    }
    __name(getIndent, "getIndent");
    function indentedJoin(xs, indent) {
      if (xs.length === 0) {
        return "";
      }
      var lineJoiner = "\n" + indent.prev + indent.base;
      return lineJoiner + $join.call(xs, "," + lineJoiner) + "\n" + indent.prev;
    }
    __name(indentedJoin, "indentedJoin");
    function arrObjKeys(obj, inspect, maxLength) {
      var isArr = isArray(obj);
      var limit = typeof maxLength === "number" ? maxLength : Infinity;
      var typedLength = !isArr && limit !== Infinity && isTypedArray(obj) ? getTypedArrayLength(obj) : null;
      if (typeof typedLength !== "number" || typedLength <= limit) {
        typedLength = null;
      }
      var xs = [];
      if (isArr) {
        xs.length = obj.length < limit ? obj.length : limit;
        for (var i = 0; i < obj.length && i < limit; i++) {
          xs[i] = has(obj, i) ? inspect(obj[i], obj) : "";
        }
        if (obj.length > limit) {
          xs.push(moreItems(obj.length - limit));
        }
      } else if (typedLength !== null) {
        for (var t = 0; t < limit; t++) {
          xs.push(t + ": " + inspect(obj[t], obj));
        }
        xs.push(moreItems(typedLength - limit));
      }
      var syms = typeof gOPS === "function" ? gOPS(obj) : [];
      var symMap;
      if (hasShammedSymbols) {
        symMap = {};
        for (var k = 0; k < syms.length; k++) {
          symMap["$" + syms[k]] = syms[k];
        }
      }
      for (var key in obj) {
        if (!has(obj, key)) {
          continue;
        }
        if (isArr && String(Number(key)) === key && key < obj.length) {
          continue;
        }
        if (typedLength !== null && String(Number(key)) === key && key < typedLength) {
          continue;
        }
        if (hasShammedSymbols && symMap["$" + key] instanceof Symbol) {
          continue;
        } else if ($test.call(/[^\w$]/, key)) {
          xs.push(inspect(key, obj) + ": " + inspect(obj[key], obj));
        } else {
          xs.push(key + ": " + inspect(obj[key], obj));
        }
      }
      if (typeof gOPS === "function") {
        for (var j = 0; j < syms.length; j++) {
          if (isEnumerable.call(obj, syms[j])) {
            xs.push("[" + inspect(syms[j]) + "]: " + inspect(obj[syms[j]], obj));
          }
        }
      }
      return xs;
    }
    __name(arrObjKeys, "arrObjKeys");
  }
});

// ../node_modules/.bun/side-channel-list@1.0.1/node_modules/side-channel-list/index.js
var require_side_channel_list = __commonJS({
  "../node_modules/.bun/side-channel-list@1.0.1/node_modules/side-channel-list/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var inspect = require_object_inspect();
    var $TypeError = require_type();
    var listGetNode = /* @__PURE__ */ __name(function(list, key, isDelete) {
      var prev = list;
      var curr;
      for (; (curr = prev.next) != null; prev = curr) {
        if (curr.key === key) {
          prev.next = curr.next;
          if (!isDelete) {
            curr.next = /** @type {NonNullable<typeof list.next>} */
            list.next;
            list.next = curr;
          }
          return curr;
        }
      }
    }, "listGetNode");
    var listGet = /* @__PURE__ */ __name(function(objects, key) {
      if (!objects) {
        return void 0;
      }
      var node = listGetNode(objects, key);
      return node && node.value;
    }, "listGet");
    var listSet = /* @__PURE__ */ __name(function(objects, key, value) {
      var node = listGetNode(objects, key);
      if (node) {
        node.value = value;
      } else {
        objects.next = /** @type {import('./list.d.ts').ListNode<typeof value, typeof key>} */
        {
          // eslint-disable-line no-param-reassign, no-extra-parens
          key,
          next: objects.next,
          value
        };
      }
    }, "listSet");
    var listHas = /* @__PURE__ */ __name(function(objects, key) {
      if (!objects) {
        return false;
      }
      return !!listGetNode(objects, key);
    }, "listHas");
    var listDelete = /* @__PURE__ */ __name(function(objects, key) {
      if (objects) {
        return listGetNode(objects, key, true);
      }
    }, "listDelete");
    module.exports = /* @__PURE__ */ __name(function getSideChannelList() {
      var $o;
      var channel = {
        assert: /* @__PURE__ */ __name(function(key) {
          if (!channel.has(key)) {
            throw new $TypeError("Side channel does not contain " + inspect(key));
          }
        }, "assert"),
        "delete": /* @__PURE__ */ __name(function(key) {
          var deletedNode = listDelete($o, key);
          if (deletedNode && $o && !$o.next) {
            $o = void 0;
          }
          return !!deletedNode;
        }, "delete"),
        get: /* @__PURE__ */ __name(function(key) {
          return listGet($o, key);
        }, "get"),
        has: /* @__PURE__ */ __name(function(key) {
          return listHas($o, key);
        }, "has"),
        set: /* @__PURE__ */ __name(function(key, value) {
          if (!$o) {
            $o = {
              next: void 0
            };
          }
          listSet(
            /** @type {NonNullable<typeof $o>} */
            $o,
            key,
            value
          );
        }, "set")
      };
      return channel;
    }, "getSideChannelList");
  }
});

// ../node_modules/.bun/es-object-atoms@1.1.2/node_modules/es-object-atoms/index.js
var require_es_object_atoms = __commonJS({
  "../node_modules/.bun/es-object-atoms@1.1.2/node_modules/es-object-atoms/index.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Object;
  }
});

// ../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/index.js
var require_es_errors = __commonJS({
  "../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/index.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Error;
  }
});

// ../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/eval.js
var require_eval = __commonJS({
  "../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/eval.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = EvalError;
  }
});

// ../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/range.js
var require_range = __commonJS({
  "../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/range.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = RangeError;
  }
});

// ../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/ref.js
var require_ref = __commonJS({
  "../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/ref.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = ReferenceError;
  }
});

// ../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/syntax.js
var require_syntax = __commonJS({
  "../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/syntax.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = SyntaxError;
  }
});

// ../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/uri.js
var require_uri = __commonJS({
  "../node_modules/.bun/es-errors@1.3.0/node_modules/es-errors/uri.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = URIError;
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/abs.js
var require_abs = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/abs.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Math.abs;
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/floor.js
var require_floor = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/floor.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Math.floor;
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/max.js
var require_max = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/max.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Math.max;
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/min.js
var require_min = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/min.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Math.min;
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/pow.js
var require_pow = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/pow.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Math.pow;
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/round.js
var require_round = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/round.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Math.round;
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/isNaN.js
var require_isNaN = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/isNaN.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Number.isNaN || /* @__PURE__ */ __name(function isNaN2(a) {
      return a !== a;
    }, "isNaN");
  }
});

// ../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/sign.js
var require_sign = __commonJS({
  "../node_modules/.bun/math-intrinsics@1.1.0/node_modules/math-intrinsics/sign.js"(exports, module) {
    "use strict";
    init_performance2();
    var $isNaN = require_isNaN();
    module.exports = /* @__PURE__ */ __name(function sign(number) {
      if ($isNaN(number) || number === 0) {
        return number;
      }
      return number < 0 ? -1 : 1;
    }, "sign");
  }
});

// ../node_modules/.bun/gopd@1.2.0/node_modules/gopd/gOPD.js
var require_gOPD = __commonJS({
  "../node_modules/.bun/gopd@1.2.0/node_modules/gopd/gOPD.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Object.getOwnPropertyDescriptor;
  }
});

// ../node_modules/.bun/gopd@1.2.0/node_modules/gopd/index.js
var require_gopd = __commonJS({
  "../node_modules/.bun/gopd@1.2.0/node_modules/gopd/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var $gOPD = require_gOPD();
    if ($gOPD) {
      try {
        $gOPD([], "length");
      } catch (e) {
        $gOPD = null;
      }
    }
    module.exports = $gOPD;
  }
});

// ../node_modules/.bun/es-define-property@1.0.1/node_modules/es-define-property/index.js
var require_es_define_property = __commonJS({
  "../node_modules/.bun/es-define-property@1.0.1/node_modules/es-define-property/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var $defineProperty = Object.defineProperty || false;
    if ($defineProperty) {
      try {
        $defineProperty({}, "a", { value: 1 });
      } catch (e) {
        $defineProperty = false;
      }
    }
    module.exports = $defineProperty;
  }
});

// ../node_modules/.bun/has-symbols@1.1.0/node_modules/has-symbols/shams.js
var require_shams = __commonJS({
  "../node_modules/.bun/has-symbols@1.1.0/node_modules/has-symbols/shams.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = /* @__PURE__ */ __name(function hasSymbols() {
      if (typeof Symbol !== "function" || typeof Object.getOwnPropertySymbols !== "function") {
        return false;
      }
      if (typeof Symbol.iterator === "symbol") {
        return true;
      }
      var obj = {};
      var sym = /* @__PURE__ */ Symbol("test");
      var symObj = Object(sym);
      if (typeof sym === "string") {
        return false;
      }
      if (Object.prototype.toString.call(sym) !== "[object Symbol]") {
        return false;
      }
      if (Object.prototype.toString.call(symObj) !== "[object Symbol]") {
        return false;
      }
      var symVal = 42;
      obj[sym] = symVal;
      for (var _ in obj) {
        return false;
      }
      if (typeof Object.keys === "function" && Object.keys(obj).length !== 0) {
        return false;
      }
      if (typeof Object.getOwnPropertyNames === "function" && Object.getOwnPropertyNames(obj).length !== 0) {
        return false;
      }
      var syms = Object.getOwnPropertySymbols(obj);
      if (syms.length !== 1 || syms[0] !== sym) {
        return false;
      }
      if (!Object.prototype.propertyIsEnumerable.call(obj, sym)) {
        return false;
      }
      if (typeof Object.getOwnPropertyDescriptor === "function") {
        var descriptor = (
          /** @type {PropertyDescriptor} */
          Object.getOwnPropertyDescriptor(obj, sym)
        );
        if (descriptor.value !== symVal || descriptor.enumerable !== true) {
          return false;
        }
      }
      return true;
    }, "hasSymbols");
  }
});

// ../node_modules/.bun/has-symbols@1.1.0/node_modules/has-symbols/index.js
var require_has_symbols = __commonJS({
  "../node_modules/.bun/has-symbols@1.1.0/node_modules/has-symbols/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var origSymbol = typeof Symbol !== "undefined" && Symbol;
    var hasSymbolSham = require_shams();
    module.exports = /* @__PURE__ */ __name(function hasNativeSymbols() {
      if (typeof origSymbol !== "function") {
        return false;
      }
      if (typeof Symbol !== "function") {
        return false;
      }
      if (typeof origSymbol("foo") !== "symbol") {
        return false;
      }
      if (typeof /* @__PURE__ */ Symbol("bar") !== "symbol") {
        return false;
      }
      return hasSymbolSham();
    }, "hasNativeSymbols");
  }
});

// ../node_modules/.bun/get-proto@1.0.1/node_modules/get-proto/Reflect.getPrototypeOf.js
var require_Reflect_getPrototypeOf = __commonJS({
  "../node_modules/.bun/get-proto@1.0.1/node_modules/get-proto/Reflect.getPrototypeOf.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = typeof Reflect !== "undefined" && Reflect.getPrototypeOf || null;
  }
});

// ../node_modules/.bun/get-proto@1.0.1/node_modules/get-proto/Object.getPrototypeOf.js
var require_Object_getPrototypeOf = __commonJS({
  "../node_modules/.bun/get-proto@1.0.1/node_modules/get-proto/Object.getPrototypeOf.js"(exports, module) {
    "use strict";
    init_performance2();
    var $Object = require_es_object_atoms();
    module.exports = $Object.getPrototypeOf || null;
  }
});

// ../node_modules/.bun/function-bind@1.1.2/node_modules/function-bind/implementation.js
var require_implementation = __commonJS({
  "../node_modules/.bun/function-bind@1.1.2/node_modules/function-bind/implementation.js"(exports, module) {
    "use strict";
    init_performance2();
    var ERROR_MESSAGE = "Function.prototype.bind called on incompatible ";
    var toStr = Object.prototype.toString;
    var max = Math.max;
    var funcType = "[object Function]";
    var concatty = /* @__PURE__ */ __name(function concatty2(a, b) {
      var arr = [];
      for (var i = 0; i < a.length; i += 1) {
        arr[i] = a[i];
      }
      for (var j = 0; j < b.length; j += 1) {
        arr[j + a.length] = b[j];
      }
      return arr;
    }, "concatty");
    var slicy = /* @__PURE__ */ __name(function slicy2(arrLike, offset) {
      var arr = [];
      for (var i = offset || 0, j = 0; i < arrLike.length; i += 1, j += 1) {
        arr[j] = arrLike[i];
      }
      return arr;
    }, "slicy");
    var joiny = /* @__PURE__ */ __name(function(arr, joiner) {
      var str2 = "";
      for (var i = 0; i < arr.length; i += 1) {
        str2 += arr[i];
        if (i + 1 < arr.length) {
          str2 += joiner;
        }
      }
      return str2;
    }, "joiny");
    module.exports = /* @__PURE__ */ __name(function bind(that) {
      var target = this;
      if (typeof target !== "function" || toStr.apply(target) !== funcType) {
        throw new TypeError(ERROR_MESSAGE + target);
      }
      var args = slicy(arguments, 1);
      var bound;
      var binder = /* @__PURE__ */ __name(function() {
        if (this instanceof bound) {
          var result = target.apply(
            this,
            concatty(args, arguments)
          );
          if (Object(result) === result) {
            return result;
          }
          return this;
        }
        return target.apply(
          that,
          concatty(args, arguments)
        );
      }, "binder");
      var boundLength = max(0, target.length - args.length);
      var boundArgs = [];
      for (var i = 0; i < boundLength; i++) {
        boundArgs[i] = "$" + i;
      }
      bound = Function("binder", "return function (" + joiny(boundArgs, ",") + "){ return binder.apply(this,arguments); }")(binder);
      if (target.prototype) {
        var Empty = /* @__PURE__ */ __name(function Empty2() {
        }, "Empty");
        Empty.prototype = target.prototype;
        bound.prototype = new Empty();
        Empty.prototype = null;
      }
      return bound;
    }, "bind");
  }
});

// ../node_modules/.bun/function-bind@1.1.2/node_modules/function-bind/index.js
var require_function_bind = __commonJS({
  "../node_modules/.bun/function-bind@1.1.2/node_modules/function-bind/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var implementation = require_implementation();
    module.exports = Function.prototype.bind || implementation;
  }
});

// ../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/functionCall.js
var require_functionCall = __commonJS({
  "../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/functionCall.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Function.prototype.call;
  }
});

// ../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/functionApply.js
var require_functionApply = __commonJS({
  "../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/functionApply.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = Function.prototype.apply;
  }
});

// ../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/reflectApply.js
var require_reflectApply = __commonJS({
  "../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/reflectApply.js"(exports, module) {
    "use strict";
    init_performance2();
    module.exports = typeof Reflect !== "undefined" && Reflect && Reflect.apply;
  }
});

// ../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/actualApply.js
var require_actualApply = __commonJS({
  "../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/actualApply.js"(exports, module) {
    "use strict";
    init_performance2();
    var bind = require_function_bind();
    var $apply = require_functionApply();
    var $call = require_functionCall();
    var $reflectApply = require_reflectApply();
    module.exports = $reflectApply || bind.call($call, $apply);
  }
});

// ../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/index.js
var require_call_bind_apply_helpers = __commonJS({
  "../node_modules/.bun/call-bind-apply-helpers@1.0.2/node_modules/call-bind-apply-helpers/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var bind = require_function_bind();
    var $TypeError = require_type();
    var $call = require_functionCall();
    var $actualApply = require_actualApply();
    module.exports = /* @__PURE__ */ __name(function callBindBasic(args) {
      if (args.length < 1 || typeof args[0] !== "function") {
        throw new $TypeError("a function is required");
      }
      return $actualApply(bind, $call, args);
    }, "callBindBasic");
  }
});

// ../node_modules/.bun/dunder-proto@1.0.1/node_modules/dunder-proto/get.js
var require_get = __commonJS({
  "../node_modules/.bun/dunder-proto@1.0.1/node_modules/dunder-proto/get.js"(exports, module) {
    "use strict";
    init_performance2();
    var callBind = require_call_bind_apply_helpers();
    var gOPD = require_gopd();
    var hasProtoAccessor;
    try {
      hasProtoAccessor = /** @type {{ __proto__?: typeof Array.prototype }} */
      [].__proto__ === Array.prototype;
    } catch (e) {
      if (!e || typeof e !== "object" || !("code" in e) || e.code !== "ERR_PROTO_ACCESS") {
        throw e;
      }
    }
    var desc = !!hasProtoAccessor && gOPD && gOPD(
      Object.prototype,
      /** @type {keyof typeof Object.prototype} */
      "__proto__"
    );
    var $Object = Object;
    var $getPrototypeOf = $Object.getPrototypeOf;
    module.exports = desc && typeof desc.get === "function" ? callBind([desc.get]) : typeof $getPrototypeOf === "function" ? (
      /** @type {import('./get')} */
      /* @__PURE__ */ __name(function getDunder(value) {
        return $getPrototypeOf(value == null ? value : $Object(value));
      }, "getDunder")
    ) : false;
  }
});

// ../node_modules/.bun/get-proto@1.0.1/node_modules/get-proto/index.js
var require_get_proto = __commonJS({
  "../node_modules/.bun/get-proto@1.0.1/node_modules/get-proto/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var reflectGetProto = require_Reflect_getPrototypeOf();
    var originalGetProto = require_Object_getPrototypeOf();
    var getDunderProto = require_get();
    module.exports = reflectGetProto ? /* @__PURE__ */ __name(function getProto(O) {
      return reflectGetProto(O);
    }, "getProto") : originalGetProto ? /* @__PURE__ */ __name(function getProto(O) {
      if (!O || typeof O !== "object" && typeof O !== "function") {
        throw new TypeError("getProto: not an object");
      }
      return originalGetProto(O);
    }, "getProto") : getDunderProto ? /* @__PURE__ */ __name(function getProto(O) {
      return getDunderProto(O);
    }, "getProto") : null;
  }
});

// ../node_modules/.bun/hasown@2.0.4/node_modules/hasown/index.js
var require_hasown = __commonJS({
  "../node_modules/.bun/hasown@2.0.4/node_modules/hasown/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var call2 = Function.prototype.call;
    var $hasOwn = Object.prototype.hasOwnProperty;
    var bind = require_function_bind();
    module.exports = bind.call(call2, $hasOwn);
  }
});

// ../node_modules/.bun/get-intrinsic@1.3.0/node_modules/get-intrinsic/index.js
var require_get_intrinsic = __commonJS({
  "../node_modules/.bun/get-intrinsic@1.3.0/node_modules/get-intrinsic/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var undefined2;
    var $Object = require_es_object_atoms();
    var $Error = require_es_errors();
    var $EvalError = require_eval();
    var $RangeError = require_range();
    var $ReferenceError = require_ref();
    var $SyntaxError = require_syntax();
    var $TypeError = require_type();
    var $URIError = require_uri();
    var abs = require_abs();
    var floor = require_floor();
    var max = require_max();
    var min = require_min();
    var pow = require_pow();
    var round = require_round();
    var sign = require_sign();
    var $Function = Function;
    var getEvalledConstructor = /* @__PURE__ */ __name(function(expressionSyntax) {
      try {
        return $Function('"use strict"; return (' + expressionSyntax + ").constructor;")();
      } catch (e) {
      }
    }, "getEvalledConstructor");
    var $gOPD = require_gopd();
    var $defineProperty = require_es_define_property();
    var throwTypeError = /* @__PURE__ */ __name(function() {
      throw new $TypeError();
    }, "throwTypeError");
    var ThrowTypeError = $gOPD ? (function() {
      try {
        arguments.callee;
        return throwTypeError;
      } catch (calleeThrows) {
        try {
          return $gOPD(arguments, "callee").get;
        } catch (gOPDthrows) {
          return throwTypeError;
        }
      }
    })() : throwTypeError;
    var hasSymbols = require_has_symbols()();
    var getProto = require_get_proto();
    var $ObjectGPO = require_Object_getPrototypeOf();
    var $ReflectGPO = require_Reflect_getPrototypeOf();
    var $apply = require_functionApply();
    var $call = require_functionCall();
    var needsEval = {};
    var TypedArray = typeof Uint8Array === "undefined" || !getProto ? undefined2 : getProto(Uint8Array);
    var INTRINSICS = {
      __proto__: null,
      "%AggregateError%": typeof AggregateError === "undefined" ? undefined2 : AggregateError,
      "%Array%": Array,
      "%ArrayBuffer%": typeof ArrayBuffer === "undefined" ? undefined2 : ArrayBuffer,
      "%ArrayIteratorPrototype%": hasSymbols && getProto ? getProto([][Symbol.iterator]()) : undefined2,
      "%AsyncFromSyncIteratorPrototype%": undefined2,
      "%AsyncFunction%": needsEval,
      "%AsyncGenerator%": needsEval,
      "%AsyncGeneratorFunction%": needsEval,
      "%AsyncIteratorPrototype%": needsEval,
      "%Atomics%": typeof Atomics === "undefined" ? undefined2 : Atomics,
      "%BigInt%": typeof BigInt === "undefined" ? undefined2 : BigInt,
      "%BigInt64Array%": typeof BigInt64Array === "undefined" ? undefined2 : BigInt64Array,
      "%BigUint64Array%": typeof BigUint64Array === "undefined" ? undefined2 : BigUint64Array,
      "%Boolean%": Boolean,
      "%DataView%": typeof DataView === "undefined" ? undefined2 : DataView,
      "%Date%": Date,
      "%decodeURI%": decodeURI,
      "%decodeURIComponent%": decodeURIComponent,
      "%encodeURI%": encodeURI,
      "%encodeURIComponent%": encodeURIComponent,
      "%Error%": $Error,
      "%eval%": eval,
      // eslint-disable-line no-eval
      "%EvalError%": $EvalError,
      "%Float16Array%": typeof Float16Array === "undefined" ? undefined2 : Float16Array,
      "%Float32Array%": typeof Float32Array === "undefined" ? undefined2 : Float32Array,
      "%Float64Array%": typeof Float64Array === "undefined" ? undefined2 : Float64Array,
      "%FinalizationRegistry%": typeof FinalizationRegistry === "undefined" ? undefined2 : FinalizationRegistry,
      "%Function%": $Function,
      "%GeneratorFunction%": needsEval,
      "%Int8Array%": typeof Int8Array === "undefined" ? undefined2 : Int8Array,
      "%Int16Array%": typeof Int16Array === "undefined" ? undefined2 : Int16Array,
      "%Int32Array%": typeof Int32Array === "undefined" ? undefined2 : Int32Array,
      "%isFinite%": isFinite,
      "%isNaN%": isNaN,
      "%IteratorPrototype%": hasSymbols && getProto ? getProto(getProto([][Symbol.iterator]())) : undefined2,
      "%JSON%": typeof JSON === "object" ? JSON : undefined2,
      "%Map%": typeof Map === "undefined" ? undefined2 : Map,
      "%MapIteratorPrototype%": typeof Map === "undefined" || !hasSymbols || !getProto ? undefined2 : getProto((/* @__PURE__ */ new Map())[Symbol.iterator]()),
      "%Math%": Math,
      "%Number%": Number,
      "%Object%": $Object,
      "%Object.getOwnPropertyDescriptor%": $gOPD,
      "%parseFloat%": parseFloat,
      "%parseInt%": parseInt,
      "%Promise%": typeof Promise === "undefined" ? undefined2 : Promise,
      "%Proxy%": typeof Proxy === "undefined" ? undefined2 : Proxy,
      "%RangeError%": $RangeError,
      "%ReferenceError%": $ReferenceError,
      "%Reflect%": typeof Reflect === "undefined" ? undefined2 : Reflect,
      "%RegExp%": RegExp,
      "%Set%": typeof Set === "undefined" ? undefined2 : Set,
      "%SetIteratorPrototype%": typeof Set === "undefined" || !hasSymbols || !getProto ? undefined2 : getProto((/* @__PURE__ */ new Set())[Symbol.iterator]()),
      "%SharedArrayBuffer%": typeof SharedArrayBuffer === "undefined" ? undefined2 : SharedArrayBuffer,
      "%String%": String,
      "%StringIteratorPrototype%": hasSymbols && getProto ? getProto(""[Symbol.iterator]()) : undefined2,
      "%Symbol%": hasSymbols ? Symbol : undefined2,
      "%SyntaxError%": $SyntaxError,
      "%ThrowTypeError%": ThrowTypeError,
      "%TypedArray%": TypedArray,
      "%TypeError%": $TypeError,
      "%Uint8Array%": typeof Uint8Array === "undefined" ? undefined2 : Uint8Array,
      "%Uint8ClampedArray%": typeof Uint8ClampedArray === "undefined" ? undefined2 : Uint8ClampedArray,
      "%Uint16Array%": typeof Uint16Array === "undefined" ? undefined2 : Uint16Array,
      "%Uint32Array%": typeof Uint32Array === "undefined" ? undefined2 : Uint32Array,
      "%URIError%": $URIError,
      "%WeakMap%": typeof WeakMap === "undefined" ? undefined2 : WeakMap,
      "%WeakRef%": typeof WeakRef === "undefined" ? undefined2 : WeakRef,
      "%WeakSet%": typeof WeakSet === "undefined" ? undefined2 : WeakSet,
      "%Function.prototype.call%": $call,
      "%Function.prototype.apply%": $apply,
      "%Object.defineProperty%": $defineProperty,
      "%Object.getPrototypeOf%": $ObjectGPO,
      "%Math.abs%": abs,
      "%Math.floor%": floor,
      "%Math.max%": max,
      "%Math.min%": min,
      "%Math.pow%": pow,
      "%Math.round%": round,
      "%Math.sign%": sign,
      "%Reflect.getPrototypeOf%": $ReflectGPO
    };
    if (getProto) {
      try {
        null.error;
      } catch (e) {
        errorProto = getProto(getProto(e));
        INTRINSICS["%Error.prototype%"] = errorProto;
      }
    }
    var errorProto;
    var doEval = /* @__PURE__ */ __name(function doEval2(name) {
      var value;
      if (name === "%AsyncFunction%") {
        value = getEvalledConstructor("async function () {}");
      } else if (name === "%GeneratorFunction%") {
        value = getEvalledConstructor("function* () {}");
      } else if (name === "%AsyncGeneratorFunction%") {
        value = getEvalledConstructor("async function* () {}");
      } else if (name === "%AsyncGenerator%") {
        var fn = doEval2("%AsyncGeneratorFunction%");
        if (fn) {
          value = fn.prototype;
        }
      } else if (name === "%AsyncIteratorPrototype%") {
        var gen = doEval2("%AsyncGenerator%");
        if (gen && getProto) {
          value = getProto(gen.prototype);
        }
      }
      INTRINSICS[name] = value;
      return value;
    }, "doEval");
    var LEGACY_ALIASES = {
      __proto__: null,
      "%ArrayBufferPrototype%": ["ArrayBuffer", "prototype"],
      "%ArrayPrototype%": ["Array", "prototype"],
      "%ArrayProto_entries%": ["Array", "prototype", "entries"],
      "%ArrayProto_forEach%": ["Array", "prototype", "forEach"],
      "%ArrayProto_keys%": ["Array", "prototype", "keys"],
      "%ArrayProto_values%": ["Array", "prototype", "values"],
      "%AsyncFunctionPrototype%": ["AsyncFunction", "prototype"],
      "%AsyncGenerator%": ["AsyncGeneratorFunction", "prototype"],
      "%AsyncGeneratorPrototype%": ["AsyncGeneratorFunction", "prototype", "prototype"],
      "%BooleanPrototype%": ["Boolean", "prototype"],
      "%DataViewPrototype%": ["DataView", "prototype"],
      "%DatePrototype%": ["Date", "prototype"],
      "%ErrorPrototype%": ["Error", "prototype"],
      "%EvalErrorPrototype%": ["EvalError", "prototype"],
      "%Float32ArrayPrototype%": ["Float32Array", "prototype"],
      "%Float64ArrayPrototype%": ["Float64Array", "prototype"],
      "%FunctionPrototype%": ["Function", "prototype"],
      "%Generator%": ["GeneratorFunction", "prototype"],
      "%GeneratorPrototype%": ["GeneratorFunction", "prototype", "prototype"],
      "%Int8ArrayPrototype%": ["Int8Array", "prototype"],
      "%Int16ArrayPrototype%": ["Int16Array", "prototype"],
      "%Int32ArrayPrototype%": ["Int32Array", "prototype"],
      "%JSONParse%": ["JSON", "parse"],
      "%JSONStringify%": ["JSON", "stringify"],
      "%MapPrototype%": ["Map", "prototype"],
      "%NumberPrototype%": ["Number", "prototype"],
      "%ObjectPrototype%": ["Object", "prototype"],
      "%ObjProto_toString%": ["Object", "prototype", "toString"],
      "%ObjProto_valueOf%": ["Object", "prototype", "valueOf"],
      "%PromisePrototype%": ["Promise", "prototype"],
      "%PromiseProto_then%": ["Promise", "prototype", "then"],
      "%Promise_all%": ["Promise", "all"],
      "%Promise_reject%": ["Promise", "reject"],
      "%Promise_resolve%": ["Promise", "resolve"],
      "%RangeErrorPrototype%": ["RangeError", "prototype"],
      "%ReferenceErrorPrototype%": ["ReferenceError", "prototype"],
      "%RegExpPrototype%": ["RegExp", "prototype"],
      "%SetPrototype%": ["Set", "prototype"],
      "%SharedArrayBufferPrototype%": ["SharedArrayBuffer", "prototype"],
      "%StringPrototype%": ["String", "prototype"],
      "%SymbolPrototype%": ["Symbol", "prototype"],
      "%SyntaxErrorPrototype%": ["SyntaxError", "prototype"],
      "%TypedArrayPrototype%": ["TypedArray", "prototype"],
      "%TypeErrorPrototype%": ["TypeError", "prototype"],
      "%Uint8ArrayPrototype%": ["Uint8Array", "prototype"],
      "%Uint8ClampedArrayPrototype%": ["Uint8ClampedArray", "prototype"],
      "%Uint16ArrayPrototype%": ["Uint16Array", "prototype"],
      "%Uint32ArrayPrototype%": ["Uint32Array", "prototype"],
      "%URIErrorPrototype%": ["URIError", "prototype"],
      "%WeakMapPrototype%": ["WeakMap", "prototype"],
      "%WeakSetPrototype%": ["WeakSet", "prototype"]
    };
    var bind = require_function_bind();
    var hasOwn = require_hasown();
    var $concat = bind.call($call, Array.prototype.concat);
    var $spliceApply = bind.call($apply, Array.prototype.splice);
    var $replace = bind.call($call, String.prototype.replace);
    var $strSlice = bind.call($call, String.prototype.slice);
    var $exec = bind.call($call, RegExp.prototype.exec);
    var rePropName = /[^%.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|%$))/g;
    var reEscapeChar = /\\(\\)?/g;
    var stringToPath = /* @__PURE__ */ __name(function stringToPath2(string) {
      var first = $strSlice(string, 0, 1);
      var last = $strSlice(string, -1);
      if (first === "%" && last !== "%") {
        throw new $SyntaxError("invalid intrinsic syntax, expected closing `%`");
      } else if (last === "%" && first !== "%") {
        throw new $SyntaxError("invalid intrinsic syntax, expected opening `%`");
      }
      var result = [];
      $replace(string, rePropName, function(match2, number, quote, subString) {
        result[result.length] = quote ? $replace(subString, reEscapeChar, "$1") : number || match2;
      });
      return result;
    }, "stringToPath");
    var getBaseIntrinsic = /* @__PURE__ */ __name(function getBaseIntrinsic2(name, allowMissing) {
      var intrinsicName = name;
      var alias;
      if (hasOwn(LEGACY_ALIASES, intrinsicName)) {
        alias = LEGACY_ALIASES[intrinsicName];
        intrinsicName = "%" + alias[0] + "%";
      }
      if (hasOwn(INTRINSICS, intrinsicName)) {
        var value = INTRINSICS[intrinsicName];
        if (value === needsEval) {
          value = doEval(intrinsicName);
        }
        if (typeof value === "undefined" && !allowMissing) {
          throw new $TypeError("intrinsic " + name + " exists, but is not available. Please file an issue!");
        }
        return {
          alias,
          name: intrinsicName,
          value
        };
      }
      throw new $SyntaxError("intrinsic " + name + " does not exist!");
    }, "getBaseIntrinsic");
    module.exports = /* @__PURE__ */ __name(function GetIntrinsic(name, allowMissing) {
      if (typeof name !== "string" || name.length === 0) {
        throw new $TypeError("intrinsic name must be a non-empty string");
      }
      if (arguments.length > 1 && typeof allowMissing !== "boolean") {
        throw new $TypeError('"allowMissing" argument must be a boolean');
      }
      if ($exec(/^%?[^%]*%?$/, name) === null) {
        throw new $SyntaxError("`%` may not be present anywhere but at the beginning and end of the intrinsic name");
      }
      var parts = stringToPath(name);
      var intrinsicBaseName = parts.length > 0 ? parts[0] : "";
      var intrinsic = getBaseIntrinsic("%" + intrinsicBaseName + "%", allowMissing);
      var intrinsicRealName = intrinsic.name;
      var value = intrinsic.value;
      var skipFurtherCaching = false;
      var alias = intrinsic.alias;
      if (alias) {
        intrinsicBaseName = alias[0];
        $spliceApply(parts, $concat([0, 1], alias));
      }
      for (var i = 1, isOwn = true; i < parts.length; i += 1) {
        var part = parts[i];
        var first = $strSlice(part, 0, 1);
        var last = $strSlice(part, -1);
        if ((first === '"' || first === "'" || first === "`" || (last === '"' || last === "'" || last === "`")) && first !== last) {
          throw new $SyntaxError("property names with quotes must have matching quotes");
        }
        if (part === "constructor" || !isOwn) {
          skipFurtherCaching = true;
        }
        intrinsicBaseName += "." + part;
        intrinsicRealName = "%" + intrinsicBaseName + "%";
        if (hasOwn(INTRINSICS, intrinsicRealName)) {
          value = INTRINSICS[intrinsicRealName];
        } else if (value != null) {
          if (!(part in value)) {
            if (!allowMissing) {
              throw new $TypeError("base intrinsic for " + name + " exists, but the property is not available.");
            }
            return void undefined2;
          }
          if ($gOPD && i + 1 >= parts.length) {
            var desc = $gOPD(value, part);
            isOwn = !!desc;
            if (isOwn && "get" in desc && !("originalValue" in desc.get)) {
              value = desc.get;
            } else {
              value = value[part];
            }
          } else {
            isOwn = hasOwn(value, part);
            value = value[part];
          }
          if (isOwn && !skipFurtherCaching) {
            INTRINSICS[intrinsicRealName] = value;
          }
        }
      }
      return value;
    }, "GetIntrinsic");
  }
});

// ../node_modules/.bun/call-bound@1.0.4/node_modules/call-bound/index.js
var require_call_bound = __commonJS({
  "../node_modules/.bun/call-bound@1.0.4/node_modules/call-bound/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var GetIntrinsic = require_get_intrinsic();
    var callBindBasic = require_call_bind_apply_helpers();
    var $indexOf = callBindBasic([GetIntrinsic("%String.prototype.indexOf%")]);
    module.exports = /* @__PURE__ */ __name(function callBoundIntrinsic(name, allowMissing) {
      var intrinsic = (
        /** @type {(this: unknown, ...args: unknown[]) => unknown} */
        GetIntrinsic(name, !!allowMissing)
      );
      if (typeof intrinsic === "function" && $indexOf(name, ".prototype.") > -1) {
        return callBindBasic(
          /** @type {const} */
          [intrinsic]
        );
      }
      return intrinsic;
    }, "callBoundIntrinsic");
  }
});

// ../node_modules/.bun/side-channel-map@1.0.1/node_modules/side-channel-map/index.js
var require_side_channel_map = __commonJS({
  "../node_modules/.bun/side-channel-map@1.0.1/node_modules/side-channel-map/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var GetIntrinsic = require_get_intrinsic();
    var callBound = require_call_bound();
    var inspect = require_object_inspect();
    var $TypeError = require_type();
    var $Map = GetIntrinsic("%Map%", true);
    var $mapGet = callBound("Map.prototype.get", true);
    var $mapSet = callBound("Map.prototype.set", true);
    var $mapHas = callBound("Map.prototype.has", true);
    var $mapDelete = callBound("Map.prototype.delete", true);
    var $mapSize = callBound("Map.prototype.size", true);
    module.exports = !!$Map && /** @type {Exclude<import('.'), false>} */
    /* @__PURE__ */ __name(function getSideChannelMap() {
      var $m;
      var channel = {
        assert: /* @__PURE__ */ __name(function(key) {
          if (!channel.has(key)) {
            throw new $TypeError("Side channel does not contain " + inspect(key));
          }
        }, "assert"),
        "delete": /* @__PURE__ */ __name(function(key) {
          if ($m) {
            var result = $mapDelete($m, key);
            if ($mapSize($m) === 0) {
              $m = void 0;
            }
            return result;
          }
          return false;
        }, "delete"),
        get: /* @__PURE__ */ __name(function(key) {
          if ($m) {
            return $mapGet($m, key);
          }
        }, "get"),
        has: /* @__PURE__ */ __name(function(key) {
          if ($m) {
            return $mapHas($m, key);
          }
          return false;
        }, "has"),
        set: /* @__PURE__ */ __name(function(key, value) {
          if (!$m) {
            $m = new $Map();
          }
          $mapSet($m, key, value);
        }, "set")
      };
      return channel;
    }, "getSideChannelMap");
  }
});

// ../node_modules/.bun/side-channel-weakmap@1.0.2/node_modules/side-channel-weakmap/index.js
var require_side_channel_weakmap = __commonJS({
  "../node_modules/.bun/side-channel-weakmap@1.0.2/node_modules/side-channel-weakmap/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var GetIntrinsic = require_get_intrinsic();
    var callBound = require_call_bound();
    var inspect = require_object_inspect();
    var getSideChannelMap = require_side_channel_map();
    var $TypeError = require_type();
    var $WeakMap = GetIntrinsic("%WeakMap%", true);
    var $weakMapGet = callBound("WeakMap.prototype.get", true);
    var $weakMapSet = callBound("WeakMap.prototype.set", true);
    var $weakMapHas = callBound("WeakMap.prototype.has", true);
    var $weakMapDelete = callBound("WeakMap.prototype.delete", true);
    module.exports = $WeakMap ? (
      /** @type {Exclude<import('.'), false>} */
      /* @__PURE__ */ __name(function getSideChannelWeakMap() {
        var $wm;
        var $m;
        var channel = {
          assert: /* @__PURE__ */ __name(function(key) {
            if (!channel.has(key)) {
              throw new $TypeError("Side channel does not contain " + inspect(key));
            }
          }, "assert"),
          "delete": /* @__PURE__ */ __name(function(key) {
            if ($WeakMap && key && (typeof key === "object" || typeof key === "function")) {
              if ($wm) {
                return $weakMapDelete($wm, key);
              }
            } else if (getSideChannelMap) {
              if ($m) {
                return $m["delete"](key);
              }
            }
            return false;
          }, "delete"),
          get: /* @__PURE__ */ __name(function(key) {
            if ($WeakMap && key && (typeof key === "object" || typeof key === "function")) {
              if ($wm) {
                return $weakMapGet($wm, key);
              }
            }
            return $m && $m.get(key);
          }, "get"),
          has: /* @__PURE__ */ __name(function(key) {
            if ($WeakMap && key && (typeof key === "object" || typeof key === "function")) {
              if ($wm) {
                return $weakMapHas($wm, key);
              }
            }
            return !!$m && $m.has(key);
          }, "has"),
          set: /* @__PURE__ */ __name(function(key, value) {
            if ($WeakMap && key && (typeof key === "object" || typeof key === "function")) {
              if (!$wm) {
                $wm = new $WeakMap();
              }
              $weakMapSet($wm, key, value);
            } else if (getSideChannelMap) {
              if (!$m) {
                $m = getSideChannelMap();
              }
              $m.set(key, value);
            }
          }, "set")
        };
        return channel;
      }, "getSideChannelWeakMap")
    ) : getSideChannelMap;
  }
});

// ../node_modules/.bun/side-channel@1.1.1/node_modules/side-channel/index.js
var require_side_channel = __commonJS({
  "../node_modules/.bun/side-channel@1.1.1/node_modules/side-channel/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var $TypeError = require_type();
    var inspect = require_object_inspect();
    var getSideChannelList = require_side_channel_list();
    var getSideChannelMap = require_side_channel_map();
    var getSideChannelWeakMap = require_side_channel_weakmap();
    var makeChannel = getSideChannelWeakMap || getSideChannelMap || getSideChannelList;
    module.exports = /* @__PURE__ */ __name(function getSideChannel() {
      var $channelData;
      var channel = {
        assert: /* @__PURE__ */ __name(function(key) {
          if (!channel.has(key)) {
            var keyDesc = key && Object(key) === key ? "the given object key" : inspect(key);
            throw new $TypeError("Side channel does not contain " + keyDesc);
          }
        }, "assert"),
        "delete": /* @__PURE__ */ __name(function(key) {
          return !!$channelData && $channelData["delete"](key);
        }, "delete"),
        get: /* @__PURE__ */ __name(function(key) {
          return $channelData && $channelData.get(key);
        }, "get"),
        has: /* @__PURE__ */ __name(function(key) {
          return !!$channelData && $channelData.has(key);
        }, "has"),
        set: /* @__PURE__ */ __name(function(key, value) {
          if (!$channelData) {
            $channelData = makeChannel();
          }
          $channelData.set(key, value);
        }, "set")
      };
      return channel;
    }, "getSideChannel");
  }
});

// ../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/formats.js
var require_formats = __commonJS({
  "../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/formats.js"(exports, module) {
    "use strict";
    init_performance2();
    var replace = String.prototype.replace;
    var percentTwenties = /%20/g;
    var Format = {
      RFC1738: "RFC1738",
      RFC3986: "RFC3986",
      WHATWG: "WHATWG"
    };
    module.exports = {
      "default": Format.RFC3986,
      formatters: {
        RFC1738: /* @__PURE__ */ __name(function(value) {
          return replace.call(value, percentTwenties, "+");
        }, "RFC1738"),
        RFC3986: /* @__PURE__ */ __name(function(value) {
          return String(value);
        }, "RFC3986"),
        WHATWG: /* @__PURE__ */ __name(function(value) {
          return replace.call(value, percentTwenties, "+");
        }, "WHATWG")
      },
      RFC1738: Format.RFC1738,
      RFC3986: Format.RFC3986,
      WHATWG: Format.WHATWG
    };
  }
});

// ../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/utils.js
var require_utils = __commonJS({
  "../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/utils.js"(exports, module) {
    "use strict";
    init_performance2();
    var formats = require_formats();
    var getSideChannel = require_side_channel();
    var defineProperty = require_es_define_property();
    var has = Object.prototype.hasOwnProperty;
    var isArray = Array.isArray;
    var objectToString = Object.prototype.toString;
    var overflowChannel = getSideChannel();
    var markOverflow = /* @__PURE__ */ __name(function markOverflow2(obj, maxIndex) {
      overflowChannel.set(obj, maxIndex);
      return obj;
    }, "markOverflow");
    var isOverflow = /* @__PURE__ */ __name(function isOverflow2(obj) {
      return overflowChannel.has(obj);
    }, "isOverflow");
    var getMaxIndex = /* @__PURE__ */ __name(function getMaxIndex2(obj) {
      return overflowChannel.get(obj);
    }, "getMaxIndex");
    var setMaxIndex = /* @__PURE__ */ __name(function setMaxIndex2(obj, maxIndex) {
      overflowChannel.set(obj, maxIndex);
    }, "setMaxIndex");
    var conflictChannel = getSideChannel();
    var markConflict = /* @__PURE__ */ __name(function markConflict2(obj, maxIndex) {
      conflictChannel.set(obj, maxIndex);
      return obj;
    }, "markConflict");
    var isConflict = /* @__PURE__ */ __name(function isConflict2(obj) {
      return conflictChannel.has(obj);
    }, "isConflict");
    var getConflictIndex = /* @__PURE__ */ __name(function getConflictIndex2(obj) {
      return conflictChannel.get(obj);
    }, "getConflictIndex");
    var namedOverflowChannel = getSideChannel();
    var markNamedOverflow = /* @__PURE__ */ __name(function markNamedOverflow2(obj) {
      namedOverflowChannel.set(obj, true);
    }, "markNamedOverflow");
    var isIndexKey = /* @__PURE__ */ __name(function isIndexKey2(key) {
      var index = parseInt(key, 10);
      return String(index) === key && index >= 0;
    }, "isIndexKey");
    var hexTable = (function() {
      var array = [];
      for (var i = 0; i < 256; ++i) {
        array[array.length] = "%" + ((i < 16 ? "0" : "") + i.toString(16)).toUpperCase();
      }
      return array;
    })();
    var arrayIndices = /* @__PURE__ */ __name(function arrayIndices2(arr) {
      var keys = Object.keys(arr);
      var indices = [];
      for (var i = 0; i < keys.length; ++i) {
        var index = parseInt(keys[i], 10);
        if (String(index) === keys[i] && index >= 0 && index < arr.length) {
          indices[indices.length] = index;
        }
      }
      return indices;
    }, "arrayIndices");
    var compactQueue = /* @__PURE__ */ __name(function compactQueue2(queue) {
      while (queue.length > 1) {
        var item = queue.pop();
        var obj = item.obj[item.prop];
        if (isArray(obj)) {
          var compacted = [];
          var indices = arrayIndices(obj);
          for (var j = 0; j < indices.length; ++j) {
            if (typeof obj[indices[j]] !== "undefined") {
              compacted[compacted.length] = obj[indices[j]];
            }
          }
          item.obj[item.prop] = compacted;
        }
      }
    }, "compactQueue");
    var arrayToObject = /* @__PURE__ */ __name(function arrayToObject2(source, options) {
      var obj = options && options.plainObjects ? { __proto__: null } : {};
      var indices = arrayIndices(source);
      for (var i = 0; i < indices.length; ++i) {
        if (typeof source[indices[i]] !== "undefined") {
          obj[indices[i]] = source[indices[i]];
        }
      }
      return obj;
    }, "arrayToObject");
    var setProperty = /* @__PURE__ */ __name(function setProperty2(obj, key, value) {
      if (key === "__proto__" && defineProperty) {
        defineProperty(obj, key, {
          configurable: true,
          enumerable: true,
          value,
          writable: true
        });
      } else {
        obj[key] = value;
      }
    }, "setProperty");
    var maxNumericIndex = /* @__PURE__ */ __name(function maxNumericIndex2(obj, min) {
      var max = min;
      var keys = Object.keys(obj);
      for (var i = 0; i < keys.length; ++i) {
        var num2 = parseInt(keys[i], 10);
        if (String(num2) === keys[i] && num2 > max) {
          max = num2;
        }
      }
      return max;
    }, "maxNumericIndex");
    var countElements = /* @__PURE__ */ __name(function countElements2(arr) {
      var count = 0;
      for (var i = 0; i < arr.length; ++i) {
        if (has.call(arr, i)) {
          count += 1;
        }
      }
      return count;
    }, "countElements");
    var limitedPair = /* @__PURE__ */ __name(function limitedPair2(first, second, options) {
      var pair = [first, second];
      if (options && typeof options.arrayLimit === "number" && pair.length > options.arrayLimit) {
        if (options.throwOnLimitExceeded) {
          throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
        }
        return markOverflow(arrayToObject(pair, options), 1);
      }
      return pair;
    }, "limitedPair");
    var isOpaqueObject = /* @__PURE__ */ __name(function isOpaqueObject2(value) {
      return !!value && typeof value === "object" && !isArray(value) && objectToString.call(value) !== "[object Object]";
    }, "isOpaqueObject");
    var mergeIntoOverflow = /* @__PURE__ */ __name(function mergeIntoOverflow2(merge3, target, source, options, merging) {
      var keys = Object.keys(source);
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        var item = source[key];
        if (has.call(target, key)) {
          var targetItem = target[key];
          if (targetItem && typeof targetItem === "object" && item && typeof item === "object") {
            setProperty(target, key, merge3(targetItem, item, options, merging));
          } else {
            var next = getMaxIndex(target) + 1;
            target[next] = item;
            setMaxIndex(target, next);
          }
        } else {
          setProperty(target, key, item);
          if (!isIndexKey(key)) {
            markNamedOverflow(target);
          } else if (parseInt(key, 10) > getMaxIndex(target)) {
            setMaxIndex(target, parseInt(key, 10));
          }
        }
      }
      return target;
    }, "mergeIntoOverflow");
    var arrayLikeOverflowTarget = /* @__PURE__ */ __name(function arrayLikeOverflowTarget2(target, source, options) {
      if (!isArray(source)) {
        if (!isOverflow(source) || isConflict(target)) {
          return void 0;
        }
        if (isArray(target)) {
          return markOverflow(arrayToObject(target, options), target.length - 1);
        }
      }
      return isOverflow(target) && !namedOverflowChannel.has(target) ? target : void 0;
    }, "arrayLikeOverflowTarget");
    var mergeOnce = /* @__PURE__ */ __name(function mergeOnce2(merge3, target, source, options, merging) {
      var inProgress = merging.get(target) || [];
      for (var i = 0; i < inProgress.length; i++) {
        if (inProgress[i] === source) {
          return target;
        }
      }
      inProgress[inProgress.length] = source;
      merging.set(target, inProgress);
      var merged = merge3(target, source, options, merging, true);
      inProgress.length -= 1;
      return merged;
    }, "mergeOnce");
    var merge2 = /* @__PURE__ */ __name(function merge3(target, source, options, merging, entered) {
      if (typeof source === "undefined") {
        return target;
      }
      if (source === null || typeof source !== "object" && typeof source !== "function" || isOpaqueObject(source)) {
        if (isArray(target)) {
          var nextIndex = target.length;
          if (options && typeof options.arrayLimit === "number" && target.length >= options.arrayLimit && countElements(target) >= options.arrayLimit) {
            if (options.throwOnLimitExceeded) {
              throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
            }
            return markOverflow(arrayToObject(target.concat(source), options), nextIndex);
          }
          target[nextIndex] = source;
        } else if (target && typeof target === "object" && !isOpaqueObject(target)) {
          if (isOverflow(target)) {
            var newIndex = getMaxIndex(target) + 1;
            target[newIndex] = source;
            setMaxIndex(target, newIndex);
          } else if (options && options.strictMerge && isConflict(target)) {
            var nextConflict = getConflictIndex(target) + 1;
            if (options.throwOnLimitExceeded && typeof options.arrayLimit === "number" && nextConflict >= options.arrayLimit) {
              throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
            }
            target[nextConflict] = source;
            markConflict(target, nextConflict);
          } else if (options && options.strictMerge) {
            var conflict = limitedPair(target, source, options);
            return isArray(conflict) ? markConflict(conflict, 1) : conflict;
          } else if (isOpaqueObject(source)) {
            return limitedPair(target, source, options);
          } else if (source !== null && source !== "" && (options && (options.plainObjects || options.allowPrototypes) || !has.call(Object.prototype, source))) {
            target[source] = true;
          }
        } else {
          return limitedPair(target, source, options);
        }
        return target;
      }
      if (!target || typeof target !== "object" || isOpaqueObject(target)) {
        if (isOverflow(source)) {
          var shift = has.call(source, 0) ? 1 : 0;
          var sourceKeys = Object.keys(source);
          var result = options && options.plainObjects ? { __proto__: null, 0: target } : { 0: target };
          for (var m = 0; m < sourceKeys.length; m++) {
            var oldKey = parseInt(sourceKeys[m], 10);
            result[oldKey + shift] = source[sourceKeys[m]];
          }
          return markOverflow(result, getMaxIndex(source) + shift);
        }
        var combined = [target].concat(source);
        if (options && typeof options.arrayLimit === "number" && countElements(combined) > options.arrayLimit) {
          if (options.throwOnLimitExceeded) {
            throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
          }
          return markOverflow(arrayToObject(combined, options), combined.length - 1);
        }
        if (options && options.strictMerge && !isArray(source)) {
          markConflict(combined, combined.length - 1);
        }
        return combined;
      }
      if (merging && !entered) {
        return mergeOnce(merge3, target, source, options, merging);
      }
      var overflowTarget = arrayLikeOverflowTarget(target, source, options);
      if (overflowTarget) {
        return mergeIntoOverflow(merge3, overflowTarget, source, options, merging);
      }
      var mergeTarget = isArray(target) && !isArray(source) ? arrayToObject(target, options) : target;
      if (mergeTarget !== target && isConflict(target)) {
        markConflict(mergeTarget, target.length - 1);
      }
      if (isArray(target) && isArray(source)) {
        Object.keys(source).forEach(function(i) {
          var item = source[i];
          if (has.call(target, i)) {
            var targetItem = target[i];
            if (targetItem && typeof targetItem === "object" && item && typeof item === "object") {
              target[i] = merge3(targetItem, item, options, merging);
            } else {
              target[target.length] = item;
            }
          } else {
            target[i] = item;
          }
        });
        if (options && typeof options.arrayLimit === "number" && target.length > options.arrayLimit && countElements(target) > options.arrayLimit) {
          if (options.throwOnLimitExceeded) {
            throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
          }
          return markOverflow(arrayToObject(target, options), target.length - 1);
        }
        return target;
      }
      return Object.keys(source).reduce(function(acc, key) {
        var value = source[key];
        if (has.call(acc, key)) {
          setProperty(acc, key, merge3(acc[key], value, options, merging));
        } else {
          setProperty(acc, key, value);
        }
        if (isOverflow(source) && !isOverflow(acc)) {
          markOverflow(acc, maxNumericIndex(acc, getMaxIndex(source)));
        }
        if (isOverflow(acc)) {
          markNamedOverflow(acc);
          if (isIndexKey(key) && parseInt(key, 10) > getMaxIndex(acc)) {
            setMaxIndex(acc, parseInt(key, 10));
          }
        }
        if (isConflict(acc)) {
          var conflictKey = parseInt(key, 10);
          if (String(conflictKey) === key && conflictKey > getConflictIndex(acc)) {
            markConflict(acc, conflictKey);
          }
        }
        return acc;
      }, mergeTarget);
    }, "merge");
    var assign = /* @__PURE__ */ __name(function assignSingleSource(target, source) {
      return Object.keys(source).reduce(function(acc, key) {
        setProperty(acc, key, source[key]);
        return acc;
      }, target);
    }, "assignSingleSource");
    var decode = /* @__PURE__ */ __name(function(str2, defaultDecoder, charset) {
      if (typeof str2 === "string" && str2.indexOf("%") === -1) {
        return str2.indexOf("+") === -1 ? str2 : str2.replace(/\+/g, " ");
      }
      var strWithoutPlus = str2.replace(/\+/g, " ");
      if (charset === "iso-8859-1") {
        return strWithoutPlus.replace(/%[0-9a-f]{2}/gi, unescape);
      }
      try {
        return decodeURIComponent(strWithoutPlus);
      } catch (e) {
        return strWithoutPlus;
      }
    }, "decode");
    var hasToPrimitive = typeof Symbol === "function" && typeof Symbol.toPrimitive === "symbol";
    var arrayJoin = Array.prototype.join;
    var arrayToString = Array.prototype.toString;
    var toCoercible = /* @__PURE__ */ __name(function toCoercible2(value, joining) {
      if (typeof value === "symbol") {
        return Symbol.prototype.toString.call(value);
      }
      if (!value || typeof value !== "object" && typeof value !== "function") {
        return value;
      }
      if (hasToPrimitive && value[Symbol.toPrimitive] != null) {
        return value;
      }
      if (isArray(value) && value.toString === arrayToString && value.join === arrayJoin) {
        var ancestors = joining || getSideChannel();
        if (ancestors.has(value)) {
          return "";
        }
        ancestors.set(value, true);
        var copy;
        for (var i = 0; i < value.length; i += 1) {
          var item = value[i];
          var coerced = toCoercible2(item, ancestors);
          if (!copy && coerced !== item) {
            copy = [];
            for (var j = 0; j < i; j += 1) {
              copy[j] = value[j];
            }
          }
          if (copy) {
            copy[i] = coerced;
          }
        }
        ancestors["delete"](value);
        return copy || value;
      }
      if (typeof value.toString === "function") {
        return value;
      }
      var valueOf = value.valueOf;
      if (typeof valueOf === "function") {
        var primitive = valueOf.call(value);
        if (!primitive || typeof primitive !== "object" && typeof primitive !== "function") {
          return String(primitive);
        }
      }
      return objectToString.call(value);
    }, "toCoercible");
    var limit = 1024;
    var reservedChar = /[^\w.-]/;
    var isUnreserved = /* @__PURE__ */ __name(function isUnreserved2(c) {
      return c >= 97 && c <= 122 || c >= 65 && c <= 90 || c >= 48 && c <= 57 || c === 45 || c === 46 || c === 95;
    }, "isUnreserved");
    var encode = /* @__PURE__ */ __name(function encode2(str2, defaultEncoder, charset, kind, format) {
      if (str2.length === 0 && (typeof str2 === "string" || isArray(str2))) {
        return str2;
      }
      var string = str2;
      if (typeof str2 === "symbol") {
        string = Symbol.prototype.toString.call(str2);
      } else if (typeof str2 !== "string") {
        string = String(toCoercible(str2));
      }
      if (charset === "iso-8859-1") {
        return escape(string).replace(/%u(D[89AB][0-9A-F]{2})%u(D[C-F][0-9A-F]{2})|%u([0-9A-F]{4})/gi, function($0, high, low, unit) {
          var codePoint;
          if (high) {
            codePoint = 65536 + (parseInt(high, 16) - 55296 << 10) + (parseInt(low, 16) - 56320);
          } else {
            codePoint = parseInt(unit, 16);
            if (codePoint >= 55296 && codePoint <= 57343) {
              codePoint = 65533;
            }
          }
          return "%26%23" + codePoint + "%3B";
        }).replace(/\+/g, "%2B");
      }
      var start = 0;
      if (string.length > 16) {
        start = string.search(reservedChar);
        if (start === -1) {
          start = string.length;
        }
      } else {
        while (start < string.length && isUnreserved(string.charCodeAt(start))) {
          start += 1;
        }
      }
      if (start === string.length) {
        return string;
      }
      var out = string.slice(0, start);
      for (var j = start; j < string.length; j += limit) {
        var segment = string.slice(j, j + limit);
        if (j + limit < string.length) {
          var last = segment.charCodeAt(segment.length - 1);
          if (last >= 55296 && last <= 56319) {
            segment = segment.slice(0, -1);
            j -= 1;
          }
        }
        var arr = string.length >= limit ? [] : null;
        for (var i = 0; i < segment.length; ++i) {
          var c = segment.charCodeAt(i);
          var piece;
          if (c === 45 || c === 46 || c === 95 || c === 126 && format !== formats.WHATWG || c >= 48 && c <= 57 || c >= 65 && c <= 90 || c >= 97 && c <= 122 || format === formats.RFC1738 && (c === 40 || c === 41) || format === formats.WHATWG && c === 42) {
            piece = segment.charAt(i);
          } else if (c < 128) {
            piece = hexTable[c];
          } else if (c < 2048) {
            piece = hexTable[192 | c >> 6] + hexTable[128 | c & 63];
          } else if (c < 55296 || c >= 57344) {
            piece = hexTable[224 | c >> 12] + hexTable[128 | c >> 6 & 63] + hexTable[128 | c & 63];
          } else {
            var next = segment.charCodeAt(i + 1);
            if (c <= 56319 && next >= 56320 && next <= 57343) {
              i += 1;
              c = 65536 + ((c & 1023) << 10 | next & 1023);
              piece = hexTable[240 | c >> 18] + hexTable[128 | c >> 12 & 63] + hexTable[128 | c >> 6 & 63] + hexTable[128 | c & 63];
            } else {
              piece = "%EF%BF%BD";
            }
          }
          if (arr) {
            arr[arr.length] = piece;
          } else {
            out += piece;
          }
        }
        if (arr) {
          out += arr.join("");
        }
      }
      return out;
    }, "encode");
    var compact = /* @__PURE__ */ __name(function compact2(value) {
      var queue = [{ obj: { o: value }, prop: "o" }];
      var refs = getSideChannel();
      for (var i = 0; i < queue.length; ++i) {
        var item = queue[i];
        var obj = item.obj[item.prop];
        var keys = Object.keys(obj);
        for (var j = 0; j < keys.length; ++j) {
          var key = keys[j];
          var val = obj[key];
          if (typeof val === "object" && val !== null && !refs.has(val)) {
            queue[queue.length] = { obj, prop: key };
            refs.set(val, true);
          }
        }
      }
      compactQueue(queue);
      return value;
    }, "compact");
    var isRegExp = /* @__PURE__ */ __name(function isRegExp2(obj) {
      return Object.prototype.toString.call(obj) === "[object RegExp]";
    }, "isRegExp");
    var isBuffer = /* @__PURE__ */ __name(function isBuffer2(obj) {
      if (!obj || typeof obj !== "object") {
        return false;
      }
      return !!(obj.constructor && typeof obj.constructor.isBuffer === "function" && obj.constructor.isBuffer(obj));
    }, "isBuffer");
    var isPrimitive = /* @__PURE__ */ __name(function isPrimitive2(value) {
      return value === null || typeof value !== "object" && typeof value !== "function";
    }, "isPrimitive");
    var appendOverflow = /* @__PURE__ */ __name(function appendOverflow2(target, offset, source) {
      var keys = Object.keys(source);
      for (var i = 0; i < keys.length; ++i) {
        target[offset + parseInt(keys[i], 10)] = source[keys[i]];
      }
      return markOverflow(target, offset + getMaxIndex(source));
    }, "appendOverflow");
    var combine = /* @__PURE__ */ __name(function combine2(a, b, arrayLimit, plainObjects, throwOnLimitExceeded) {
      if (isOverflow(a)) {
        if (throwOnLimitExceeded) {
          throw new RangeError("Array limit exceeded. Only " + arrayLimit + " element" + (arrayLimit === 1 ? "" : "s") + " allowed in an array.");
        }
        if (isOverflow(b)) {
          return appendOverflow(a, getMaxIndex(a) + 1, b);
        }
        var bValues = isArray(b) ? b : [b];
        var newIndex = getMaxIndex(a);
        for (var i = 0; i < bValues.length; ++i) {
          newIndex += 1;
          a[newIndex] = bValues[i];
        }
        setMaxIndex(a, newIndex);
        return a;
      }
      if (isOverflow(b)) {
        var head = [].concat(a);
        return appendOverflow(arrayToObject(head, { plainObjects }), head.length, b);
      }
      var result = isPrimitive(a) && isPrimitive(b) ? [a, b] : [].concat(a, b);
      if (result.length > arrayLimit) {
        if (throwOnLimitExceeded) {
          throw new RangeError("Array limit exceeded. Only " + arrayLimit + " element" + (arrayLimit === 1 ? "" : "s") + " allowed in an array.");
        }
        return markOverflow(arrayToObject(result, { plainObjects }), result.length - 1);
      }
      return result;
    }, "combine");
    var maybeMap = /* @__PURE__ */ __name(function maybeMap2(val, fn) {
      if (isArray(val)) {
        var mapped = [];
        for (var i = 0; i < val.length; i += 1) {
          mapped[mapped.length] = fn(val[i]);
        }
        return mapped;
      }
      return fn(val);
    }, "maybeMap");
    module.exports = {
      arrayToObject,
      assign,
      combine,
      compact,
      decode,
      encode,
      isBuffer,
      isOverflow,
      isPrimitive,
      isRegExp,
      markOverflow,
      maybeMap,
      merge: merge2,
      setProperty,
      toCoercible
    };
  }
});

// ../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/stringify.js
var require_stringify = __commonJS({
  "../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/stringify.js"(exports, module) {
    "use strict";
    init_performance2();
    var getSideChannel = require_side_channel();
    var utils = require_utils();
    var formats = require_formats();
    var has = Object.prototype.hasOwnProperty;
    var arrayPrefixGenerators = {
      brackets: /* @__PURE__ */ __name(function brackets(prefix) {
        return prefix + "[]";
      }, "brackets"),
      comma: "comma",
      indices: /* @__PURE__ */ __name(function indices(prefix, key) {
        return prefix + "[" + key + "]";
      }, "indices"),
      repeat: /* @__PURE__ */ __name(function repeat(prefix) {
        return prefix;
      }, "repeat")
    };
    var isArray = Array.isArray;
    var push = Array.prototype.push;
    var pushToArray = /* @__PURE__ */ __name(function(arr, valueOrArray) {
      push.apply(arr, isArray(valueOrArray) ? valueOrArray : [valueOrArray]);
    }, "pushToArray");
    var toISO = Date.prototype.toISOString;
    var arrayJoin = Array.prototype.join;
    var arrayToString = Array.prototype.toString;
    var serializeJoinedDates = /* @__PURE__ */ __name(function serializeJoinedDates2(value, serializeDate, ancestors) {
      if (value instanceof Date) {
        return serializeDate(value);
      }
      if (!isArray(value) || value.toString !== arrayToString || value.join !== arrayJoin) {
        return value;
      }
      var joining = ancestors || getSideChannel();
      if (joining.has(value)) {
        return "";
      }
      joining.set(value, true);
      var copy;
      for (var i = 0; i < value.length; i += 1) {
        var serialized = serializeJoinedDates2(value[i], serializeDate, joining);
        if (!copy && serialized !== value[i]) {
          copy = [];
          for (var j = 0; j < i; j += 1) {
            copy[j] = value[j];
          }
        }
        if (copy) {
          copy[i] = serialized;
        }
      }
      joining["delete"](value);
      return copy || value;
    }, "serializeJoinedDates");
    var defaultFormat = formats["default"];
    var defaults = {
      addQueryPrefix: false,
      allowDots: false,
      allowEmptyArrays: false,
      arrayFormat: "indices",
      charset: "utf-8",
      charsetSentinel: false,
      commaRoundTrip: false,
      delimiter: "&",
      depth: Infinity,
      encode: true,
      encodeDotInKeys: false,
      encoder: utils.encode,
      encodeValuesOnly: false,
      filter: void 0,
      format: defaultFormat,
      formatter: formats.formatters[defaultFormat],
      // deprecated
      indices: false,
      serializeDate: /* @__PURE__ */ __name(function serializeDate(date) {
        return toISO.call(date);
      }, "serializeDate"),
      skipNulls: false,
      strictNullHandling: false
    };
    var isNonNullishPrimitive = /* @__PURE__ */ __name(function isNonNullishPrimitive2(v) {
      return typeof v === "string" || typeof v === "number" || typeof v === "boolean" || typeof v === "symbol" || typeof v === "bigint";
    }, "isNonNullishPrimitive");
    var cannotCycle = /* @__PURE__ */ __name(function cannotCycle2(value, filter) {
      return typeof filter !== "function" && (!value || typeof value !== "object" && typeof value !== "function");
    }, "cannotCycle");
    var encodeKeysOnly = /* @__PURE__ */ __name(function encodeKeysOnly2(encoder, encodedValue) {
      return function(str2, defaultEncoder, charset, type, format) {
        return type === "value" && str2 === encodedValue ? str2 : encoder(str2, defaultEncoder, charset, type, format);
      };
    }, "encodeKeysOnly");
    var stringify2 = /* @__PURE__ */ __name(function stringify3(object, prefix, generateArrayPrefix, commaRoundTrip, allowEmptyArrays, strictNullHandling, skipNulls, encodeDotInKeys, encoder, filter, sort, allowDots, serializeDate, format, formatter, encodeValuesOnly, charset, sideChannel, depth, currentDepth) {
      var obj = object;
      if (currentDepth > depth) {
        throw new RangeError("Input depth exceeded depth option of " + depth);
      }
      var ancestor = cannotCycle(object, filter) ? void 0 : sideChannel.get(object);
      var step = 0;
      if (ancestor && ancestor.depth > 0) {
        step = currentDepth - ancestor.depth;
        if (ancestor.step === step) {
          throw new RangeError("Cyclic object value");
        }
      }
      obj = typeof filter === "function" ? filter(prefix, obj) : obj;
      if (obj instanceof Date) {
        obj = serializeDate(obj);
      } else if (generateArrayPrefix === "comma" && isArray(obj)) {
        obj = utils.maybeMap(obj, function(value2) {
          return serializeJoinedDates(value2, serializeDate);
        });
      }
      if (obj === null) {
        if (strictNullHandling) {
          return formatter(encoder && !encodeValuesOnly ? encoder(prefix, defaults.encoder, charset, "key", format) : prefix);
        }
        obj = "";
      }
      if (isNonNullishPrimitive(obj) || utils.isBuffer(obj)) {
        if (encoder) {
          var keyValue = encodeValuesOnly ? prefix : encoder(prefix, defaults.encoder, charset, "key", format);
          return [formatter(keyValue) + "=" + formatter(encoder(obj, defaults.encoder, charset, "value", format))];
        }
        return [formatter(prefix) + "=" + formatter(String(obj))];
      }
      var values = [];
      if (typeof obj === "undefined") {
        return values;
      }
      var objKeys;
      if (generateArrayPrefix === "comma" && isArray(obj)) {
        if (encoder) {
          obj = utils.maybeMap(obj, function(v) {
            return v == null ? v : encoder(v, defaults.encoder, charset, "value", format);
          });
        }
        objKeys = [{ value: obj.length > 0 ? obj.length === 1 && obj[0] == null ? null : utils.toCoercible(obj).join(",") : void 0 }];
      } else if (isArray(filter)) {
        objKeys = filter;
      } else {
        var keys = Object.keys(obj);
        objKeys = sort ? keys.sort(sort) : keys;
      }
      var encodedPrefix = String(prefix);
      var adjustedPrefix = commaRoundTrip && isArray(obj) && obj.length === 1 ? encodedPrefix + "[]" : encodedPrefix;
      if (allowEmptyArrays && isArray(obj) && obj.length === 0 && Object.keys(obj).length === 0) {
        return formatter(encoder && !encodeValuesOnly ? encoder(adjustedPrefix, defaults.encoder, charset, "key", format) : adjustedPrefix) + "[]";
      }
      sideChannel.set(object, { depth: currentDepth, step });
      for (var j = 0; j < objKeys.length; ++j) {
        var key = objKeys[j];
        var value = typeof key === "object" && key && typeof key.value !== "undefined" ? key.value : obj[key];
        if (key == null || skipNulls && value === null) {
          continue;
        }
        var encodedKey = allowDots && encodeDotInKeys ? String(key).replace(/\./g, "%2E") : String(key);
        var keyPrefix = isArray(obj) ? typeof generateArrayPrefix === "function" ? generateArrayPrefix(adjustedPrefix, encodedKey) : adjustedPrefix : adjustedPrefix + (allowDots ? "." + encodedKey : "[" + encodedKey + "]");
        pushToArray(values, stringify3(
          value,
          keyPrefix,
          generateArrayPrefix,
          commaRoundTrip,
          allowEmptyArrays,
          strictNullHandling,
          skipNulls,
          encodeDotInKeys,
          generateArrayPrefix === "comma" && encoder && isArray(obj) ? !encodeValuesOnly && encodeKeysOnly(encoder, value) || null : encoder,
          filter,
          sort,
          allowDots,
          serializeDate,
          format,
          formatter,
          encodeValuesOnly,
          charset,
          sideChannel,
          depth,
          currentDepth + 1
        ));
      }
      if (ancestor) {
        sideChannel.set(object, ancestor);
      } else {
        sideChannel["delete"](object);
      }
      return values;
    }, "stringify");
    var normalizeStringifyOptions = /* @__PURE__ */ __name(function normalizeStringifyOptions2(opts) {
      if (!opts) {
        return defaults;
      }
      if (typeof opts.allowEmptyArrays !== "undefined" && typeof opts.allowEmptyArrays !== "boolean") {
        throw new TypeError("`allowEmptyArrays` option can only be `true` or `false`, when provided");
      }
      if (typeof opts.encodeDotInKeys !== "undefined" && typeof opts.encodeDotInKeys !== "boolean") {
        throw new TypeError("`encodeDotInKeys` option can only be `true` or `false`, when provided");
      }
      if (opts.encoder !== null && typeof opts.encoder !== "undefined" && typeof opts.encoder !== "function") {
        throw new TypeError("Encoder has to be a function.");
      }
      var charset = opts.charset || defaults.charset;
      if (typeof opts.charset !== "undefined" && opts.charset !== "utf-8" && opts.charset !== "iso-8859-1") {
        throw new TypeError("The charset option must be either utf-8, iso-8859-1, or undefined");
      }
      var format = formats["default"];
      if (typeof opts.format !== "undefined") {
        if (!has.call(formats.formatters, opts.format)) {
          throw new TypeError("Unknown format option provided.");
        }
        format = opts.format;
      }
      var formatter = formats.formatters[format];
      var filter = defaults.filter;
      if (typeof opts.filter === "function" || isArray(opts.filter)) {
        filter = opts.filter;
      }
      var arrayFormat;
      if (has.call(arrayPrefixGenerators, opts.arrayFormat)) {
        arrayFormat = opts.arrayFormat;
      } else if ("indices" in opts) {
        arrayFormat = opts.indices ? "indices" : "repeat";
      } else {
        arrayFormat = defaults.arrayFormat;
      }
      if (typeof opts.commaRoundTrip !== "undefined" && typeof opts.commaRoundTrip !== "boolean") {
        throw new TypeError("`commaRoundTrip` must be a boolean, or absent");
      }
      var allowDots = typeof opts.allowDots === "undefined" ? opts.encodeDotInKeys === true ? true : defaults.allowDots : !!opts.allowDots;
      return {
        addQueryPrefix: typeof opts.addQueryPrefix === "boolean" ? opts.addQueryPrefix : defaults.addQueryPrefix,
        allowDots,
        allowEmptyArrays: typeof opts.allowEmptyArrays === "boolean" ? !!opts.allowEmptyArrays : defaults.allowEmptyArrays,
        arrayFormat,
        charset,
        charsetSentinel: typeof opts.charsetSentinel === "boolean" ? opts.charsetSentinel : defaults.charsetSentinel,
        commaRoundTrip: !!opts.commaRoundTrip,
        delimiter: typeof opts.delimiter === "undefined" ? defaults.delimiter : opts.delimiter,
        depth: typeof opts.depth === "number" ? opts.depth : defaults.depth,
        encode: typeof opts.encode === "boolean" ? opts.encode : defaults.encode,
        encodeDotInKeys: typeof opts.encodeDotInKeys === "boolean" ? opts.encodeDotInKeys : defaults.encodeDotInKeys,
        encoder: typeof opts.encoder === "function" ? opts.encoder : defaults.encoder,
        encodeValuesOnly: typeof opts.encodeValuesOnly === "boolean" ? opts.encodeValuesOnly : defaults.encodeValuesOnly,
        filter,
        format,
        formatter,
        serializeDate: typeof opts.serializeDate === "function" ? opts.serializeDate : defaults.serializeDate,
        skipNulls: typeof opts.skipNulls === "boolean" ? opts.skipNulls : defaults.skipNulls,
        sort: typeof opts.sort === "function" ? opts.sort : null,
        strictNullHandling: typeof opts.strictNullHandling === "boolean" ? opts.strictNullHandling : defaults.strictNullHandling
      };
    }, "normalizeStringifyOptions");
    module.exports = function(object, opts) {
      var obj = object;
      var options = normalizeStringifyOptions(opts);
      var objKeys;
      var filter;
      if (typeof options.filter === "function") {
        filter = options.filter;
        obj = filter("", obj);
      } else if (isArray(options.filter)) {
        filter = options.filter.slice();
        objKeys = filter;
      }
      var keys = [];
      if (typeof obj !== "object" || obj === null) {
        return "";
      }
      var generateArrayPrefix = arrayPrefixGenerators[options.arrayFormat];
      var commaRoundTrip = generateArrayPrefix === "comma" && options.commaRoundTrip;
      if (!objKeys) {
        objKeys = Object.keys(obj);
      }
      if (options.sort) {
        objKeys.sort(options.sort);
      }
      var sideChannel = getSideChannel();
      for (var i = 0; i < objKeys.length; ++i) {
        var key = objKeys[i];
        if (typeof key === "undefined" || key === null) {
          continue;
        }
        var value = obj[key];
        if (options.skipNulls && value === null) {
          continue;
        }
        var encodedKey = options.encodeDotInKeys ? String(key).replace(/\./g, "%2E") : String(key);
        pushToArray(keys, stringify2(
          value,
          encodedKey,
          generateArrayPrefix,
          commaRoundTrip,
          options.allowEmptyArrays,
          options.strictNullHandling,
          options.skipNulls,
          options.encodeDotInKeys,
          options.encode ? options.encoder : null,
          filter,
          options.sort,
          options.allowDots,
          options.serializeDate,
          options.format,
          options.formatter,
          options.encodeValuesOnly,
          options.charset,
          sideChannel,
          options.depth,
          0
        ));
      }
      var joined = keys.join(options.delimiter);
      var prefix = options.addQueryPrefix === true ? "?" : "";
      if (options.charsetSentinel) {
        if (options.charset === "iso-8859-1") {
          prefix += "utf8=%26%2310003%3B" + options.delimiter;
        } else {
          prefix += "utf8=%E2%9C%93" + options.delimiter;
        }
      }
      return joined.length > 0 ? prefix + joined : "";
    };
  }
});

// ../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/parse.js
var require_parse = __commonJS({
  "../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/parse.js"(exports, module) {
    "use strict";
    init_performance2();
    var getSideChannel = require_side_channel();
    var utils = require_utils();
    var has = Object.prototype.hasOwnProperty;
    var isArray = Array.isArray;
    var getPrototypeOf = Object.getPrototypeOf;
    var fromCharCode = String.fromCharCode;
    var isPlainContainer = /* @__PURE__ */ __name(function isPlainContainer2(value) {
      if (!value || typeof value !== "object") {
        return false;
      }
      if (isArray(value)) {
        return true;
      }
      var proto = getPrototypeOf(value);
      return proto === Object.prototype || proto === null;
    }, "isPlainContainer");
    var emptyCopyOf = /* @__PURE__ */ __name(function emptyCopyOf2(value, options) {
      if (isArray(value)) {
        var arr = [];
        arr.length = value.length;
        return arr;
      }
      return options.plainObjects || getPrototypeOf(value) === null ? { __proto__: null } : {};
    }, "emptyCopyOf");
    var copyInput = /* @__PURE__ */ __name(function copyInput2(input, options) {
      var copies = getSideChannel();
      var result = {};
      var queue = [{ source: input, target: result }];
      for (var i = 0; i < queue.length; ++i) {
        var source = queue[i].source;
        var target = queue[i].target;
        var keys = Object.keys(source);
        for (var j = 0; j < keys.length; ++j) {
          var value = source[keys[j]];
          if (isPlainContainer(value)) {
            if (!copies.has(value)) {
              var copy = emptyCopyOf(value, options);
              copies.set(value, copy);
              queue[queue.length] = { source: value, target: copy };
            }
            utils.setProperty(target, keys[j], copies.get(value));
          } else {
            utils.setProperty(target, keys[j], value);
          }
        }
      }
      return result;
    }, "copyInput");
    var defaults = {
      allowDots: false,
      allowEmptyArrays: false,
      allowPrototypes: false,
      allowSparse: false,
      arrayLimit: 20,
      charset: "utf-8",
      charsetSentinel: false,
      comma: false,
      decodeDotInKeys: false,
      decoder: utils.decode,
      delimiter: "&",
      depth: 5,
      duplicates: "combine",
      ignoreQueryPrefix: false,
      interpretNumericEntities: false,
      parameterLimit: 1e3,
      parseArrays: true,
      plainObjects: false,
      strictDepth: false,
      strictMerge: true,
      strictNullHandling: false,
      throwOnLimitExceeded: false
    };
    var interpretNumericEntities = /* @__PURE__ */ __name(function(str2) {
      var skipLowSurrogate = false;
      return str2.replace(/&#(\d+);(?=(?:&#(\d+);)?)/g, function($0, numberStr, nextStr) {
        if (skipLowSurrogate) {
          skipLowSurrogate = false;
          return "";
        }
        var c = parseInt(numberStr, 10);
        if (c > 1114111) {
          return "\uFFFD";
        }
        if (c > 65535) {
          c -= 65536;
          return fromCharCode(55296 | c >> 10, 56320 | c & 1023);
        }
        if (c >= 55296 && c <= 57343) {
          var next = nextStr ? parseInt(nextStr, 10) : 0;
          if (c <= 56319 && next >= 56320 && next <= 57343) {
            skipLowSurrogate = true;
            return fromCharCode(c, next);
          }
          return "\uFFFD";
        }
        return fromCharCode(c);
      });
    }, "interpretNumericEntities");
    var parseArrayValue = /* @__PURE__ */ __name(function(val, options, currentArrayLength) {
      if (val && typeof val === "string" && options.comma && val.indexOf(",") > -1) {
        if (options.throwOnLimitExceeded) {
          var commaCount = 0;
          var commaIndex = val.indexOf(",");
          while (commaIndex > -1) {
            commaCount += 1;
            if (commaCount >= options.arrayLimit) {
              throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
            }
            commaIndex = val.indexOf(",", commaIndex + 1);
          }
        }
        return val.split(",");
      }
      if (options.throwOnLimitExceeded && currentArrayLength >= options.arrayLimit && currentArrayLength > 0) {
        throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
      }
      return val;
    }, "parseArrayValue");
    var combineDuplicate = /* @__PURE__ */ __name(function combineDuplicate2(existing, val, own, options) {
      var values = isArray(val) ? val : [val];
      if (own && isArray(existing) && !utils.isOverflow(val) && existing.length + values.length <= options.arrayLimit) {
        var offset = existing.length;
        for (var i = 0; i < values.length; ++i) {
          if (has.call(values, i)) {
            existing[offset + i] = values[i];
          }
        }
        existing.length = offset + values.length;
        return existing;
      }
      return utils.combine(existing, val, options.arrayLimit, options.plainObjects, options.throwOnLimitExceeded);
    }, "combineDuplicate");
    var isoSentinel = "utf8=%26%2310003%3b";
    var charsetSentinel = "utf8=%e2%9c%93";
    var topLevelDotsToBrackets = /* @__PURE__ */ __name(function topLevelDotsToBrackets2(key) {
      var result = "";
      var depth = 0;
      for (var i = 0; i < key.length; i += 1) {
        var cu = key.charCodeAt(i);
        if (cu === 91) {
          depth += 1;
          result += "[";
        } else if (cu === 93) {
          if (depth > 0) {
            depth -= 1;
          }
          result += "]";
        } else if (cu === 46 && depth === 0 && i + 1 < key.length && key.charCodeAt(i + 1) !== 46 && key.charCodeAt(i + 1) !== 91) {
          var start = i + 1;
          var j = start;
          while (j < key.length && key.charCodeAt(j) !== 46 && key.charCodeAt(j) !== 91) {
            j += 1;
          }
          result += "[" + key.slice(start, j) + "]";
          i = j - 1;
        } else {
          result += key.charAt(i);
        }
      }
      return result;
    }, "topLevelDotsToBrackets");
    var parseValues = /* @__PURE__ */ __name(function parseQueryStringValues(str2, options) {
      var obj = { __proto__: null };
      var combined = { __proto__: null };
      var cleanStr = options.ignoreQueryPrefix ? str2.replace(/^\?/, "") : str2;
      var rawStr = cleanStr;
      cleanStr = cleanStr.replace(/%5B/gi, "[").replace(/%5D/gi, "]");
      var limit = options.parameterLimit === Infinity ? void 0 : options.parameterLimit;
      var splitLimit = options.throwOnLimitExceeded && typeof limit !== "undefined" ? limit + 1 : limit;
      var parts = cleanStr.split(options.delimiter, splitLimit);
      var rawParts;
      var hasLiteralBracketEquals = /* @__PURE__ */ __name(function(index) {
        if (!rawParts) {
          rawParts = rawStr.split(options.delimiter, splitLimit);
        }
        return rawParts.length !== parts.length || rawParts[index].indexOf("]=") !== -1;
      }, "hasLiteralBracketEquals");
      if (options.throwOnLimitExceeded && typeof limit !== "undefined" && parts.length > limit) {
        throw new RangeError("Parameter limit exceeded. Only " + limit + " parameter" + (limit === 1 ? "" : "s") + " allowed.");
      }
      var skipIndex = -1;
      var i;
      var charset = options.charset;
      if (options.charsetSentinel) {
        for (i = 0; i < parts.length; ++i) {
          if (parts[i].indexOf("utf8=") === 0) {
            var sentinel = parts[i].toLowerCase();
            if (sentinel === charsetSentinel) {
              charset = "utf-8";
            } else if (sentinel === isoSentinel) {
              charset = "iso-8859-1";
            }
            skipIndex = i;
            i = parts.length;
          }
        }
      }
      for (i = 0; i < parts.length; ++i) {
        if (i === skipIndex) {
          continue;
        }
        var part = parts[i];
        var equalsPos = part.indexOf("=");
        var bracketEqualsPos = part.indexOf("]=");
        var pos = bracketEqualsPos === -1 || bracketEqualsPos + 1 === equalsPos || part.lastIndexOf("[", equalsPos) === -1 && !hasLiteralBracketEquals(i) ? equalsPos : bracketEqualsPos + 1;
        var keyEnd = pos === -1 ? part.length : pos;
        var isEmptyBracketKey = keyEnd > 1 && part.slice(keyEnd - 2, keyEnd) === "[]";
        var key;
        var val;
        if (pos === -1) {
          key = options.decoder(part, defaults.decoder, charset, "key");
          if (key === null) {
            continue;
          }
          val = options.strictNullHandling ? null : "";
        } else {
          key = options.decoder(part.slice(0, pos), defaults.decoder, charset, "key");
          if (key === null) {
            continue;
          }
        }
        if (typeof key === "string" && options.decodeDotInKeys) {
          key = key.replace(/%2e/g, "%2E");
        }
        if (pos !== -1) {
          val = utils.maybeMap(
            parseArrayValue(
              part.slice(pos + 1),
              options,
              isArray(obj[key]) && (options.duplicates === "combine" || isEmptyBracketKey) ? obj[key].length : 0
            ),
            function(encodedVal) {
              return options.decoder(encodedVal, defaults.decoder, charset, "value");
            }
          );
        }
        if (val && options.interpretNumericEntities && charset === "iso-8859-1") {
          val = utils.maybeMap(val, function(value) {
            return value ? interpretNumericEntities(String(value)) : value;
          });
        }
        if (isEmptyBracketKey) {
          val = isArray(val) ? [val] : val;
        }
        if (options.comma && isArray(val) && val.length > options.arrayLimit) {
          val = utils.combine([], val, options.arrayLimit, options.plainObjects, options.throwOnLimitExceeded);
        }
        var existing = has.call(obj, key);
        if (existing && (options.duplicates === "combine" || isEmptyBracketKey)) {
          obj[key] = combineDuplicate(obj[key], val, obj[key] === combined[key], options);
          combined[key] = obj[key];
        } else if (!existing || options.duplicates === "last") {
          obj[key] = val;
        }
      }
      return obj;
    }, "parseQueryStringValues");
    var stripWrappingBrackets = /* @__PURE__ */ __name(function stripWrappingBrackets2(key) {
      return key.charAt(0) === "[" && key.charAt(key.length - 1) === "]" ? key.slice(1, -1) : key;
    }, "stripWrappingBrackets");
    var parseObject = /* @__PURE__ */ __name(function(chain, val, options, valuesParsed) {
      var currentArrayLength = 0;
      if (chain.length > 0 && chain[chain.length - 1] === "[]") {
        var parentKey = chain.slice(0, -1).join("");
        currentArrayLength = Array.isArray(val) && val[parentKey] ? val[parentKey].length : 0;
      }
      var leaf = valuesParsed ? val : parseArrayValue(val, options, currentArrayLength);
      if (leaf !== val && isArray(leaf) && leaf.length > options.arrayLimit) {
        leaf = utils.combine([], leaf, options.arrayLimit, options.plainObjects, options.throwOnLimitExceeded);
      }
      for (var i = chain.length - 1; i >= 0; --i) {
        var obj;
        var root = chain[i];
        if (root === "[]" && options.parseArrays) {
          if (utils.isOverflow(leaf)) {
            obj = leaf;
          } else {
            obj = options.allowEmptyArrays && (leaf === "" || options.strictNullHandling && leaf === null) ? [] : utils.isPrimitive(leaf) && options.arrayLimit >= 1 ? [leaf] : utils.combine(
              [],
              leaf,
              options.arrayLimit,
              options.plainObjects,
              options.throwOnLimitExceeded
            );
          }
        } else {
          obj = options.plainObjects ? { __proto__: null } : {};
          var cleanRoot = stripWrappingBrackets(root);
          var decodedRoot = options.decodeDotInKeys ? cleanRoot.replace(/%2E/gi, ".") : cleanRoot;
          var index = parseInt(decodedRoot, 10);
          var isValidArrayIndex = !isNaN(index) && root !== decodedRoot && String(index) === decodedRoot && index >= 0 && options.parseArrays;
          if (!options.parseArrays && decodedRoot === "") {
            obj[0] = leaf;
          } else if (isValidArrayIndex && index < options.arrayLimit) {
            obj = [];
            obj[index] = leaf;
          } else if (isValidArrayIndex && options.throwOnLimitExceeded) {
            throw new RangeError("Array limit exceeded. Only " + options.arrayLimit + " element" + (options.arrayLimit === 1 ? "" : "s") + " allowed in an array.");
          } else if (isValidArrayIndex) {
            obj[index] = leaf;
            utils.markOverflow(obj, index);
          } else if (decodedRoot !== "__proto__") {
            obj[decodedRoot] = leaf;
          }
        }
        leaf = obj;
      }
      return leaf;
    }, "parseObject");
    var splitKeyIntoSegments = /* @__PURE__ */ __name(function splitKeyIntoSegments2(originalKey, options) {
      var key = options.allowDots ? topLevelDotsToBrackets(originalKey) : originalKey;
      if (options.depth <= 0) {
        if (!options.plainObjects && has.call(Object.prototype, stripWrappingBrackets(key))) {
          if (!options.allowPrototypes) {
            return;
          }
        }
        return [key];
      }
      var segments = [];
      var first = key.indexOf("[");
      var parent = first >= 0 ? key.slice(0, first) : key;
      if (parent) {
        if (!options.plainObjects && has.call(Object.prototype, parent)) {
          if (!options.allowPrototypes) {
            return;
          }
        }
        segments[segments.length] = parent;
      }
      var n = key.length;
      var open2 = first;
      var collected = 0;
      while (open2 >= 0 && collected < options.depth) {
        var level = 1;
        var i = open2 + 1;
        var close = -1;
        while (i < n && close < 0) {
          var cu = key.charCodeAt(i);
          if (cu === 91) {
            level += 1;
          } else if (cu === 93) {
            level -= 1;
            if (level === 0) {
              close = i;
            }
          }
          i += 1;
        }
        if (close < 0) {
          segments[segments.length] = "[" + key.slice(open2) + "]";
          return segments;
        }
        var seg = key.slice(open2, close + 1);
        var content = seg.slice(1, -1);
        if (!options.plainObjects && has.call(Object.prototype, content) && !options.allowPrototypes) {
          return;
        }
        segments[segments.length] = seg;
        collected += 1;
        open2 = key.indexOf("[", close + 1);
      }
      if (open2 >= 0) {
        if (options.strictDepth === true) {
          throw new RangeError("Input depth exceeded depth option of " + options.depth + " and strictDepth is true");
        }
        segments[segments.length] = "[" + key.slice(open2) + "]";
      }
      return segments;
    }, "splitKeyIntoSegments");
    var isFlatKey = /* @__PURE__ */ __name(function isFlatKey2(key, options) {
      return key !== "" && key !== "__proto__" && key.indexOf("[") === -1 && (!options.allowDots || key.indexOf(".") === -1) && (!options.decodeDotInKeys || key.indexOf("%") === -1) && (options.plainObjects || options.allowPrototypes || !has.call(Object.prototype, key));
    }, "isFlatKey");
    var parseKeys = /* @__PURE__ */ __name(function parseQueryStringKeys(givenKey, val, options, valuesParsed) {
      if (!givenKey) {
        return;
      }
      var keys = splitKeyIntoSegments(givenKey, options);
      if (!keys) {
        return;
      }
      return parseObject(keys, val, options, valuesParsed);
    }, "parseQueryStringKeys");
    var normalizeParseOptions = /* @__PURE__ */ __name(function normalizeParseOptions2(opts) {
      if (!opts) {
        return defaults;
      }
      if (typeof opts.allowEmptyArrays !== "undefined" && typeof opts.allowEmptyArrays !== "boolean") {
        throw new TypeError("`allowEmptyArrays` option can only be `true` or `false`, when provided");
      }
      if (typeof opts.decodeDotInKeys !== "undefined" && typeof opts.decodeDotInKeys !== "boolean") {
        throw new TypeError("`decodeDotInKeys` option can only be `true` or `false`, when provided");
      }
      if (opts.decoder !== null && typeof opts.decoder !== "undefined" && typeof opts.decoder !== "function") {
        throw new TypeError("Decoder has to be a function.");
      }
      if (typeof opts.charset !== "undefined" && opts.charset !== "utf-8" && opts.charset !== "iso-8859-1") {
        throw new TypeError("The charset option must be either utf-8, iso-8859-1, or undefined");
      }
      if (typeof opts.throwOnLimitExceeded !== "undefined" && typeof opts.throwOnLimitExceeded !== "boolean") {
        throw new TypeError("`throwOnLimitExceeded` option must be a boolean");
      }
      var charset = typeof opts.charset === "undefined" ? defaults.charset : opts.charset;
      var duplicates = typeof opts.duplicates === "undefined" ? defaults.duplicates : opts.duplicates;
      if (duplicates !== "combine" && duplicates !== "first" && duplicates !== "last") {
        throw new TypeError("The duplicates option must be either combine, first, or last");
      }
      var allowDots = typeof opts.allowDots === "undefined" ? opts.decodeDotInKeys === true ? true : defaults.allowDots : !!opts.allowDots;
      return {
        allowDots,
        allowEmptyArrays: typeof opts.allowEmptyArrays === "boolean" ? !!opts.allowEmptyArrays : defaults.allowEmptyArrays,
        allowPrototypes: typeof opts.allowPrototypes === "boolean" ? opts.allowPrototypes : defaults.allowPrototypes,
        allowSparse: typeof opts.allowSparse === "boolean" ? opts.allowSparse : defaults.allowSparse,
        arrayLimit: typeof opts.arrayLimit === "number" ? opts.arrayLimit : defaults.arrayLimit,
        charset,
        charsetSentinel: typeof opts.charsetSentinel === "boolean" ? opts.charsetSentinel : defaults.charsetSentinel,
        comma: typeof opts.comma === "boolean" ? opts.comma : defaults.comma,
        decodeDotInKeys: typeof opts.decodeDotInKeys === "boolean" ? opts.decodeDotInKeys : defaults.decodeDotInKeys,
        decoder: typeof opts.decoder === "function" ? opts.decoder : defaults.decoder,
        delimiter: typeof opts.delimiter === "string" || utils.isRegExp(opts.delimiter) ? opts.delimiter : defaults.delimiter,
        // eslint-disable-next-line no-implicit-coercion, no-extra-parens
        depth: typeof opts.depth === "number" || opts.depth === false ? +opts.depth : defaults.depth,
        duplicates,
        ignoreQueryPrefix: opts.ignoreQueryPrefix === true,
        interpretNumericEntities: typeof opts.interpretNumericEntities === "boolean" ? opts.interpretNumericEntities : defaults.interpretNumericEntities,
        parameterLimit: typeof opts.parameterLimit === "number" ? opts.parameterLimit : defaults.parameterLimit,
        parseArrays: opts.parseArrays !== false,
        plainObjects: typeof opts.plainObjects === "boolean" ? opts.plainObjects : defaults.plainObjects,
        strictDepth: typeof opts.strictDepth === "boolean" ? !!opts.strictDepth : defaults.strictDepth,
        strictMerge: typeof opts.strictMerge === "boolean" ? !!opts.strictMerge : defaults.strictMerge,
        strictNullHandling: typeof opts.strictNullHandling === "boolean" ? opts.strictNullHandling : defaults.strictNullHandling,
        throwOnLimitExceeded: typeof opts.throwOnLimitExceeded === "boolean" ? opts.throwOnLimitExceeded : false
      };
    }, "normalizeParseOptions");
    module.exports = function(str2, opts) {
      var options = normalizeParseOptions(opts);
      if (str2 === "" || str2 === null || typeof str2 === "undefined") {
        return options.plainObjects ? { __proto__: null } : {};
      }
      var isString = typeof str2 === "string";
      var tempObj = isString ? parseValues(str2, options) : copyInput(str2, options);
      var obj = options.plainObjects ? { __proto__: null } : {};
      var merging = isString ? null : getSideChannel();
      var keys = Object.keys(tempObj);
      for (var i = 0; i < keys.length; ++i) {
        var key = keys[i];
        if (isString && isFlatKey(key, options)) {
          obj[key] = has.call(obj, key) ? utils.merge(obj[key], tempObj[key], options) : tempObj[key];
        } else {
          obj = utils.merge(obj, parseKeys(key, tempObj[key], options, isString), options, merging);
        }
      }
      if (options.allowSparse === true) {
        return obj;
      }
      return utils.compact(obj);
    };
  }
});

// ../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/index.js
var require_lib = __commonJS({
  "../node_modules/.bun/qs@6.17.2/node_modules/qs/lib/index.js"(exports, module) {
    "use strict";
    init_performance2();
    var stringify2 = require_stringify();
    var parse = require_parse();
    var formats = require_formats();
    module.exports = {
      formats,
      parse,
      stringify: stringify2
    };
  }
});

// src/entry.ts
init_performance2();

// src/index.ts
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/index.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/context.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/request.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/http-exception.js
init_performance2();
var HTTPException = class extends Error {
  static {
    __name(this, "HTTPException");
  }
  res;
  status;
  /**
  * Creates an instance of `HTTPException`.
  * @param status - HTTP status code for the exception. Defaults to 500.
  * @param options - Additional options for the exception.
  */
  constructor(status = 500, options) {
    super(options?.message, { cause: options?.cause });
    this.res = options?.res;
    this.status = status;
  }
  /**
  * Returns the response object associated with the exception.
  * If a response object is not provided, a new response is created with the error message and status code.
  * @returns The response object.
  */
  getResponse() {
    if (this.res) return new Response(this.res.body, {
      status: this.status,
      headers: this.res.headers
    });
    return new Response(this.message, { status: this.status });
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/request/constants.js
init_performance2();
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/body.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/buffer.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/crypto.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/buffer.js
var bufferToFormData = /* @__PURE__ */ __name((arrayBuffer, contentType) => {
  return new Response(arrayBuffer, { headers: { "Content-Type": contentType.replace(/^[^;]+/, (mediaType) => mediaType.toLowerCase()) } }).formData();
}, "bufferToFormData");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/body.js
var MAX_NESTED_OBJECTS = 1e4;
var isRawRequest = /* @__PURE__ */ __name((request) => "headers" in request, "isRawRequest");
var parseBody = /* @__PURE__ */ __name(async (request, options = /* @__PURE__ */ Object.create(null)) => {
  const { all = false, dot = false } = options;
  const mediaType = (isRawRequest(request) ? request.headers : request.raw.headers).get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType === "multipart/form-data" || mediaType === "application/x-www-form-urlencoded") return parseFormData(request, {
    all,
    dot
  });
  return {};
}, "parseBody");
async function parseFormData(request, options) {
  if (!isRawRequest(request) && request.bodyCache.formData) return convertFormDataToBodyData(await request.bodyCache.formData, options);
  const headers = isRawRequest(request) ? request.headers : request.raw.headers;
  const arrayBuffer = await request.arrayBuffer();
  const formDataPromise = bufferToFormData(arrayBuffer, headers.get("Content-Type") || "");
  if (!isRawRequest(request)) request.bodyCache.formData = formDataPromise;
  const formData = await formDataPromise;
  if (formData) return convertFormDataToBodyData(formData, options);
  return {};
}
__name(parseFormData, "parseFormData");
function convertFormDataToBodyData(formData, options) {
  const form2 = /* @__PURE__ */ Object.create(null);
  const nestingState = { count: 0 };
  formData.forEach((value, key) => {
    if (!(options.all || key.endsWith("[]"))) form2[key] = value;
    else handleParsingAllValues(form2, key, value);
  });
  if (options.dot) Object.entries(form2).forEach(([key, value]) => {
    if (key.includes(".")) {
      handleParsingNestedValues(form2, key, value, nestingState);
      delete form2[key];
    }
  });
  return form2;
}
__name(convertFormDataToBodyData, "convertFormDataToBodyData");
var handleParsingAllValues = /* @__PURE__ */ __name((form2, key, value) => {
  if (form2[key] !== void 0) {
    if (Array.isArray(form2[key])) form2[key].push(value);
    else form2[key] = [form2[key], value];
  } else if (!key.endsWith("[]")) form2[key] = value;
  else form2[key] = [value];
}, "handleParsingAllValues");
var handleParsingNestedValues = /* @__PURE__ */ __name((form2, key, value, state) => {
  if (/(?:^|\.)(?:__proto__|constructor\.prototype)\./.test(key)) return;
  let nestedForm = form2;
  const keys = key.split(".", 34);
  if (keys.length > 33) throwNestingLimitExceeded();
  keys.forEach((key2, index) => {
    if (index === keys.length - 1) nestedForm[key2] = value;
    else {
      if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
        if (state.count++ >= MAX_NESTED_OBJECTS) throwNestingLimitExceeded();
        nestedForm[key2] = /* @__PURE__ */ Object.create(null);
      }
      nestedForm = nestedForm[key2];
    }
  });
}, "handleParsingNestedValues");
var throwNestingLimitExceeded = /* @__PURE__ */ __name(() => {
  throw new Error("Nesting limit exceeded");
}, "throwNestingLimitExceeded");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/url.js
init_performance2();
var splitPath = /* @__PURE__ */ __name((path) => {
  const paths = path.split("/");
  if (paths[0] === "") paths.shift();
  return paths;
}, "splitPath");
var splitRoutingPath = /* @__PURE__ */ __name((routePath2) => {
  const { groups, path } = extractGroupsFromPath(routePath2);
  const paths = splitPath(path);
  return replaceGroupMarks(paths, groups);
}, "splitRoutingPath");
var extractGroupsFromPath = /* @__PURE__ */ __name((path) => {
  const groups = [];
  path = path.replace(/\{[^}]+\}/g, (match2, index) => {
    const mark = `@${index}`;
    groups.push([mark, match2]);
    return mark;
  });
  return {
    groups,
    path
  };
}, "extractGroupsFromPath");
var replaceGroupMarks = /* @__PURE__ */ __name((paths, groups) => {
  for (let i = groups.length - 1; i >= 0; i--) {
    const [mark] = groups[i];
    for (let j = paths.length - 1; j >= 0; j--) if (paths[j].includes(mark)) {
      paths[j] = paths[j].replace(mark, groups[i][1]);
      break;
    }
  }
  return paths;
}, "replaceGroupMarks");
var patternCache = {};
var getPattern = /* @__PURE__ */ __name((label, next) => {
  if (label === "*") return "*";
  const match2 = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
  if (match2) {
    const cacheKey = `${label}#${next}`;
    if (!patternCache[cacheKey]) {
      if (match2[2]) patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
        cacheKey,
        match2[1],
        new RegExp(`^(?:${match2[2]})(?=/${next})`)
      ] : [
        label,
        match2[1],
        new RegExp(`^(?:${match2[2]})$`)
      ];
      else patternCache[cacheKey] = [
        label,
        match2[1],
        true
      ];
    }
    return patternCache[cacheKey];
  }
  return null;
}, "getPattern");
var tryDecode = /* @__PURE__ */ __name((str2, decoder) => {
  try {
    return decoder(str2);
  } catch {
    return str2.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
      try {
        return decoder(match2);
      } catch {
        return match2;
      }
    });
  }
}, "tryDecode");
var decodeURIWithPreservedPercent = /* @__PURE__ */ __name((value) => decodeURI(value.includes("%25") ? value.replace(/%25/g, "%2525") : value), "decodeURIWithPreservedPercent");
var getPath = /* @__PURE__ */ __name((request) => {
  const url = request.url;
  const start = url.charCodeAt(0) === 47 ? 0 : url.indexOf("/", url.indexOf(":") + 4);
  let i = start;
  for (; i < url.length; i++) {
    const charCode = url.charCodeAt(i);
    if (charCode === 37) {
      const queryIndex = url.indexOf("?", i);
      const hashIndex = url.indexOf("#", i);
      const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
      const path = url.slice(start, end);
      const decoded = tryDecode(path, decodeURIWithPreservedPercent);
      if (/%(?![0-9A-Fa-f]{2})/.test(path)) {
        const rewritten = new URL("http://localhost");
        rewritten.pathname = decoded.replace(/[\\\t\n\r]/g, encodeURIComponent);
        if (tryDecode(rewritten.pathname, decodeURIWithPreservedPercent) !== decoded) return tryDecode(path.replace(/%(?![0-9A-Fa-f]{2})/g, "%25"), decodeURIWithPreservedPercent);
      }
      return decoded;
    } else if (charCode === 63 || charCode === 35) break;
  }
  return url.slice(start, i);
}, "getPath");
var getPathNoStrict = /* @__PURE__ */ __name((request) => {
  const result = getPath(request);
  return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
}, "getPathNoStrict");
var mergePath = /* @__PURE__ */ __name((base, sub, ...rest) => {
  if (rest.length) sub = mergePath(sub, ...rest);
  return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
}, "mergePath");
var checkOptionalParameter = /* @__PURE__ */ __name((path) => {
  if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) return null;
  const segments = path.split("/");
  const results = [];
  let basePath = "";
  segments.forEach((segment) => {
    if (segment !== "" && !/\:/.test(segment)) basePath += "/" + segment;
    else if (/\:/.test(segment)) {
      if (segment.charCodeAt(segment.length - 1) === 63) {
        if (results.length === 0 && basePath === "") results.push("/");
        else results.push(basePath);
        const optionalSegment = segment.slice(0, -1);
        basePath += "/" + optionalSegment;
        results.push(basePath);
      } else basePath += "/" + segment;
    }
  });
  return results.filter((v, i, a) => a.indexOf(v) === i);
}, "checkOptionalParameter");
var tryDecodeURIComponent = /* @__PURE__ */ __name((str2) => str2.indexOf("%") !== -1 ? tryDecode(str2, decodeURIComponent_) : str2, "tryDecodeURIComponent");
var _decodeURI = /* @__PURE__ */ __name((value) => {
  if (value.indexOf("+") !== -1) value = value.replace(/\+/g, " ");
  return tryDecodeURIComponent(value);
}, "_decodeURI");
var _getQueryParam = /* @__PURE__ */ __name((url, key, multiple) => {
  const hashIndex = url.indexOf("#", 8);
  if (hashIndex !== -1) url = url.slice(0, hashIndex);
  let encoded;
  if (!multiple && key && !/[%+&=]/.test(key)) {
    const queryIndex = url.indexOf("?", 8);
    let keyIndex2 = queryIndex;
    if (keyIndex2 === -1) return;
    if (!url.startsWith(key, keyIndex2 + 1)) keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    while (keyIndex2 !== -1) {
      const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
      if (trailingKeyCode === 61 || trailingKeyCode === 38 || isNaN(trailingKeyCode)) {
        if (keyIndex2 > queryIndex && /(?:^|&)[^=&]*[%+]/.test(url.slice(queryIndex + 1, keyIndex2))) break;
        if (trailingKeyCode === 61) {
          const valueIndex = keyIndex2 + key.length + 2;
          const endIndex = url.indexOf("&", valueIndex);
          return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
        }
        return "";
      }
      keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
    }
    encoded = /[%+]/.test(url);
    if (!encoded) return;
  }
  const results = /* @__PURE__ */ Object.create(null);
  encoded ??= /[%+]/.test(url);
  let keyIndex = url.indexOf("?", 8);
  while (keyIndex !== -1) {
    const nextKeyIndex = url.indexOf("&", keyIndex + 1);
    let valueIndex = url.indexOf("=", keyIndex);
    if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) valueIndex = -1;
    let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
    if (encoded) name = _decodeURI(name);
    keyIndex = nextKeyIndex;
    if (name === "") continue;
    let value;
    if (valueIndex === -1) value = "";
    else {
      value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
      if (encoded) value = _decodeURI(value);
    }
    if (multiple) {
      if (!(results[name] && Array.isArray(results[name]))) results[name] = [];
      results[name].push(value);
    } else results[name] ??= value;
  }
  return key ? results[key] : results;
}, "_getQueryParam");
var getQueryParam = _getQueryParam;
var getQueryParams = /* @__PURE__ */ __name((url, key) => {
  return _getQueryParam(url, key, true);
}, "getQueryParams");
var decodeURIComponent_ = decodeURIComponent;

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/request.js
var HonoRequest = class {
  static {
    __name(this, "HonoRequest");
  }
  /**
  * `.raw` can get the raw Request object.
  *
  * @see {@link https://hono.dev/docs/api/request#raw}
  *
  * @example
  * ```ts
  * // For Cloudflare Workers
  * app.post('/', async (c) => {
  *   const metadata = c.req.raw.cf?.hostMetadata?
  *   ...
  * })
  * ```
  */
  raw;
  #validatedData;
  #matchResult;
  routeIndex = 0;
  /**
  * `.path` can get the pathname of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#path}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const pathname = c.req.path // `/about/me`
  * })
  * ```
  */
  path;
  bodyCache = {};
  constructor(request, path = "/", matchResult = [[]]) {
    this.raw = request;
    this.path = path;
    this.#matchResult = matchResult;
  }
  param(key) {
    return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
  }
  #getDecodedParam(key) {
    const paramKey = this.#matchResult[0][this.routeIndex]?.[1][key];
    const param = this.#getParamValue(paramKey);
    return param && tryDecodeURIComponent(param);
  }
  #getAllDecodedParams() {
    const decoded = {};
    const keys = Object.keys(this.#matchResult[0][this.routeIndex]?.[1] ?? {});
    for (const key of keys) {
      const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
      if (value !== void 0) decoded[key] = tryDecodeURIComponent(value);
    }
    return decoded;
  }
  #getParamValue(paramKey) {
    return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
  }
  query(key) {
    return getQueryParam(this.url, key);
  }
  queries(key) {
    return getQueryParams(this.url, key);
  }
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headerData = /* @__PURE__ */ Object.create(null);
    this.raw.headers.forEach((value, key) => {
      headerData[key] = value;
    });
    return headerData;
  }
  async parseBody(options) {
    return parseBody(this, options);
  }
  #cachedBody = /* @__PURE__ */ __name((key) => {
    const { bodyCache, raw: raw2 } = this;
    const cachedBody = bodyCache[key];
    if (cachedBody) return cachedBody;
    for (const anyCachedKey in bodyCache) return bodyCache[anyCachedKey].then((body) => {
      if (anyCachedKey === "json") body = JSON.stringify(body);
      const contentType = anyCachedKey === "formData" ? void 0 : raw2.headers.get("content-type");
      return new Response(body, { headers: contentType ? { "Content-Type": contentType } : void 0 })[key]();
    });
    return bodyCache[key] = raw2[key]();
  }, "#cachedBody");
  /**
  * `.json()` can parse Request body of type `application/json`
  *
  * @see {@link https://hono.dev/docs/api/request#json}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.json()
  * })
  * ```
  */
  json() {
    return this.#cachedBody("text").then((text2) => JSON.parse(text2));
  }
  /**
  * `.text()` can parse Request body of type `text/plain`
  *
  * @see {@link https://hono.dev/docs/api/request#text}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.text()
  * })
  * ```
  */
  text() {
    return this.#cachedBody("text");
  }
  /**
  * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
  *
  * @see {@link https://hono.dev/docs/api/request#arraybuffer}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.arrayBuffer()
  * })
  * ```
  */
  arrayBuffer() {
    return this.#cachedBody("arrayBuffer");
  }
  /**
  * `.bytes()` parses the request body as a `Uint8Array`.
  *
  * @see {@link https://hono.dev/docs/api/request#bytes}
  *
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.bytes()
  * })
  * ```
  */
  bytes() {
    return this.#cachedBody("arrayBuffer").then((buffer) => new Uint8Array(buffer));
  }
  /**
  * Parses the request body as a `Blob`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.blob();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#blob
  */
  blob() {
    return this.#cachedBody("blob");
  }
  /**
  * Parses the request body as `FormData`.
  * @example
  * ```ts
  * app.post('/entry', async (c) => {
  *   const body = await c.req.formData();
  * });
  * ```
  * @see https://hono.dev/docs/api/request#formdata
  */
  formData() {
    return this.#cachedBody("formData");
  }
  /**
  * Adds validated data to the request.
  *
  * @param target - The target of the validation.
  * @param data - The validated data to add.
  */
  addValidatedData(target, data) {
    (this.#validatedData ??= {})[target] = data;
  }
  valid(target) {
    return this.#validatedData?.[target];
  }
  /**
  * `.url` can get the request url strings.
  *
  * @see {@link https://hono.dev/docs/api/request#url}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const url = c.req.url // `http://localhost:8787/about/me`
  *   ...
  * })
  * ```
  */
  get url() {
    return this.raw.url;
  }
  /**
  * `.method` can get the method name of the request.
  *
  * @see {@link https://hono.dev/docs/api/request#method}
  *
  * @example
  * ```ts
  * app.get('/about/me', (c) => {
  *   const method = c.req.method // `GET`
  * })
  * ```
  */
  get method() {
    return this.raw.method;
  }
  get [GET_MATCH_RESULT]() {
    return this.#matchResult;
  }
  /**
  * `.matchedRoutes` can return a matched route in the handler
  *
  * @deprecated
  *
  * Use matchedRoutes helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#matchedroutes}
  *
  * @example
  * ```ts
  * app.use('*', async function logger(c, next) {
  *   await next()
  *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
  *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
  *     console.log(
  *       method,
  *       ' ',
  *       path,
  *       ' '.repeat(Math.max(10 - path.length, 0)),
  *       name,
  *       i === c.req.routeIndex ? '<- respond from here' : ''
  *     )
  *   })
  * })
  * ```
  */
  get matchedRoutes() {
    return this.#matchResult[0].map(([[, route]]) => route);
  }
  /**
  * `.routePath` can retrieve the path registered within the handler
  *
  * @deprecated
  *
  * Use routePath helper defined in "hono/route" instead.
  *
  * @see {@link https://hono.dev/docs/api/request#routepath}
  *
  * @example
  * ```ts
  * app.get('/posts/:id', (c) => {
  *   return c.json({ path: c.req.routePath })
  * })
  * ```
  */
  get routePath() {
    return this.#matchResult[0].map(([[, route]]) => route)[this.routeIndex].path;
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/html.js
init_performance2();
var HtmlEscapedCallbackPhase = {
  Stringify: 1,
  BeforeStream: 2,
  Stream: 3
};
var raw = /* @__PURE__ */ __name((value, callbacks) => {
  const escapedString = new String(value);
  escapedString.isEscaped = true;
  escapedString.callbacks = callbacks;
  return escapedString;
}, "raw");
var resolveCallback = /* @__PURE__ */ __name(async (str2, phase, preserveCallbacks, context, buffer) => {
  if (typeof str2 === "object" && !(str2 instanceof String)) {
    if (!(str2 instanceof Promise)) str2 = str2.toString();
    if (str2 instanceof Promise) str2 = await str2;
  }
  const callbacks = str2.callbacks;
  if (!callbacks?.length) return Promise.resolve(str2);
  if (buffer) buffer[0] += str2;
  else buffer = [str2];
  const resStr = Promise.all(callbacks.map((c) => c({
    phase,
    buffer,
    context
  }))).then((res) => Promise.all(res.filter(Boolean).map((str3) => resolveCallback(str3, phase, false, context, buffer))).then(() => buffer[0]));
  if (preserveCallbacks) return raw(await resStr, callbacks);
  else return resStr;
}, "resolveCallback");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/context.js
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = /* @__PURE__ */ __name((contentType, headers) => {
  return {
    "Content-Type": contentType,
    ...headers
  };
}, "setDefaultContentType");
var createResponseInstance = /* @__PURE__ */ __name((body, init) => new Response(body, init), "createResponseInstance");
var Context = class {
  static {
    __name(this, "Context");
  }
  #rawRequest;
  #req;
  /**
  * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
  *
  * @see {@link https://hono.dev/docs/api/context#env}
  *
  * @example
  * ```ts
  * // Environment object for Cloudflare Workers
  * app.get('*', async c => {
  *   const counter = c.env.COUNTER
  * })
  * ```
  */
  env = {};
  #var;
  finalized = false;
  /**
  * `.error` can get the error object from the middleware if the Handler throws an error.
  *
  * @see {@link https://hono.dev/docs/api/context#error}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   await next()
  *   if (c.error) {
  *     // do something...
  *   }
  * })
  * ```
  */
  error;
  #status;
  #executionCtx;
  #res;
  #layout;
  #renderer;
  #notFoundHandler;
  #preparedHeaders;
  #matchResult;
  #path;
  /**
  * Creates an instance of the Context class.
  *
  * @param req - The Request object.
  * @param options - Optional configuration options for the context.
  */
  constructor(req, options) {
    this.#rawRequest = req;
    if (options) {
      this.#executionCtx = options.executionCtx;
      this.env = options.env;
      this.#notFoundHandler = options.notFoundHandler;
      this.#path = options.path;
      this.#matchResult = options.matchResult;
    }
  }
  /**
  * `.req` is the instance of {@link HonoRequest}.
  */
  get req() {
    this.#req ??= new HonoRequest(this.#rawRequest, this.#path, this.#matchResult);
    return this.#req;
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#event}
  * The FetchEvent associated with the current request.
  *
  * @throws Will throw an error if the context does not have a FetchEvent.
  */
  get event() {
    if (this.#executionCtx && "respondWith" in this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no FetchEvent");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#executionctx}
  * The ExecutionContext associated with the current request.
  *
  * @throws Will throw an error if the context does not have an ExecutionContext.
  */
  get executionCtx() {
    if (this.#executionCtx) return this.#executionCtx;
    else throw Error("This context has no ExecutionContext");
  }
  /**
  * @see {@link https://hono.dev/docs/api/context#res}
  * The Response object for the current request.
  */
  get res() {
    return this.#res ||= createResponseInstance(null, { headers: this.#preparedHeaders ??= new Headers() });
  }
  /**
  * Sets the Response object for the current request.
  *
  * @param _res - The Response object to set.
  */
  set res(_res) {
    if (this.#res && _res) {
      _res = createResponseInstance(_res.body, _res);
      for (const [k, v] of this.#res.headers.entries()) {
        if (k === "content-type") continue;
        if (k === "set-cookie") {
          const cookies = this.#res.headers.getSetCookie();
          _res.headers.delete("set-cookie");
          for (const cookie of cookies) _res.headers.append("set-cookie", cookie);
        } else _res.headers.set(k, v);
      }
    }
    this.#res = _res;
    this.finalized = true;
  }
  /**
  * `.render()` can create a response within a layout.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   return c.render('Hello!')
  * })
  * ```
  */
  render = /* @__PURE__ */ __name((...args) => {
    this.#renderer ??= (content) => this.html(content);
    return this.#renderer(...args);
  }, "render");
  /**
  * Sets the layout for the response.
  *
  * @param layout - The layout to set.
  * @returns The layout function.
  */
  setLayout = /* @__PURE__ */ __name((layout) => this.#layout = layout, "setLayout");
  /**
  * Gets the current layout for the response.
  *
  * @returns The current layout function.
  */
  getLayout = /* @__PURE__ */ __name(() => this.#layout, "getLayout");
  /**
  * `.setRenderer()` can set the layout in the custom middleware.
  *
  * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
  *
  * @example
  * ```tsx
  * app.use('*', async (c, next) => {
  *   c.setRenderer((content) => {
  *     return c.html(
  *       <html>
  *         <body>
  *           <p>{content}</p>
  *         </body>
  *       </html>
  *     )
  *   })
  *   await next()
  * })
  * ```
  */
  setRenderer = /* @__PURE__ */ __name((renderer) => {
    this.#renderer = renderer;
  }, "setRenderer");
  /**
  * `.header()` can set headers.
  *
  * @see {@link https://hono.dev/docs/api/context#header}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *
  *   // Append multiple headers using the append option (e.g. Vary)
  *   c.header('Vary', 'Accept-Encoding', { append: true })
  *   c.header('Vary', 'User-Agent', { append: true })
  *
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  header = /* @__PURE__ */ __name((name, value, options) => {
    if (this.finalized && !this.#res.bodyUsed) this.#res = createResponseInstance(this.#res.body, this.#res);
    const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
    if (value === void 0) headers.delete(name);
    else if (options?.append) headers.append(name, value);
    else headers.set(name, value);
  }, "header");
  status = /* @__PURE__ */ __name((status) => {
    this.#status = status;
  }, "status");
  /**
  * `.set()` can set the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.use('*', async (c, next) => {
  *   c.set('message', 'Hono is hot!!')
  *   await next()
  * })
  * ```
  */
  set = /* @__PURE__ */ __name((key, value) => {
    this.#var ??= /* @__PURE__ */ new Map();
    this.#var.set(key, value);
  }, "set");
  /**
  * `.get()` can use the value specified by the key.
  *
  * @see {@link https://hono.dev/docs/api/context#set-get}
  *
  * @example
  * ```ts
  * app.get('/', (c) => {
  *   const message = c.get('message')
  *   return c.text(`The message is "${message}"`)
  * })
  * ```
  */
  get = /* @__PURE__ */ __name((key) => {
    return this.#var ? this.#var.get(key) : void 0;
  }, "get");
  /**
  * `.var` can access the value of a variable.
  *
  * @see {@link https://hono.dev/docs/api/context#var}
  *
  * @example
  * ```ts
  * const result = c.var.client.oneMethod()
  * ```
  */
  get var() {
    if (!this.#var) return {};
    return Object.fromEntries(this.#var);
  }
  #newResponse(data, arg, headers) {
    let responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders;
    if (typeof arg === "object" && arg.headers) {
      responseHeaders ??= new Headers();
      for (const [key, value] of new Headers(arg.headers)) if (key === "set-cookie") responseHeaders.append(key, value);
      else responseHeaders.set(key, value);
    }
    if (headers) {
      if (!responseHeaders) {
        let count = 0;
        for (const k in headers) if (++count > 1 || typeof headers[k] !== "string") {
          responseHeaders = new Headers();
          break;
        }
      }
      if (responseHeaders) for (const k in headers) {
        const v = headers[k];
        if (typeof v === "string") responseHeaders.set(k, v);
        else {
          responseHeaders.delete(k);
          for (const v2 of v) responseHeaders.append(k, v2);
        }
      }
    }
    const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
    return createResponseInstance(data, {
      status,
      headers: responseHeaders ?? headers
    });
  }
  newResponse = /* @__PURE__ */ __name((...args) => this.#newResponse(...args), "newResponse");
  /**
  * `.body()` can return the HTTP response.
  * You can set headers with `.header()` and set HTTP status code with `.status`.
  * This can also be set in `.text()`, `.json()` and so on.
  *
  * @see {@link https://hono.dev/docs/api/context#body}
  *
  * @example
  * ```ts
  * app.get('/welcome', (c) => {
  *   // Set headers
  *   c.header('X-Message', 'Hello!')
  *   c.header('Content-Type', 'text/plain')
  *   // Set HTTP status code
  *   c.status(201)
  *
  *   // Return the response body
  *   return c.body('Thank you for coming')
  * })
  * ```
  */
  body = /* @__PURE__ */ __name((data, arg, headers) => this.#newResponse(data, arg, headers), "body");
  /**
  * `.text()` can render text as `Content-Type:text/plain`.
  *
  * @see {@link https://hono.dev/docs/api/context#text}
  *
  * @example
  * ```ts
  * app.get('/say', (c) => {
  *   return c.text('Hello!')
  * })
  * ```
  */
  text = /* @__PURE__ */ __name((text2, arg, headers) => {
    return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text2) : this.#newResponse(text2, arg, setDefaultContentType(TEXT_PLAIN, headers));
  }, "text");
  /**
  * `.json()` can render JSON as `Content-Type:application/json`.
  *
  * @see {@link https://hono.dev/docs/api/context#json}
  *
  * @example
  * ```ts
  * app.get('/api', (c) => {
  *   return c.json({ message: 'Hello!' })
  * })
  * ```
  */
  json = /* @__PURE__ */ __name((object, arg, headers) => {
    return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
  }, "json");
  html = /* @__PURE__ */ __name((html, arg, headers) => {
    const res = /* @__PURE__ */ __name((html2) => this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers)), "res");
    return typeof html === "object" ? resolveCallback(html, HtmlEscapedCallbackPhase.Stringify, false, {}).then(res) : res(html);
  }, "html");
  /**
  * `.redirect()` can Redirect, default status code is 302.
  *
  * @see {@link https://hono.dev/docs/api/context#redirect}
  *
  * @example
  * ```ts
  * app.get('/redirect', (c) => {
  *   return c.redirect('/')
  * })
  * app.get('/redirect-permanently', (c) => {
  *   return c.redirect('/', 301)
  * })
  * ```
  */
  redirect = /* @__PURE__ */ __name((location, status) => {
    const locationString = String(location);
    this.header("Location", !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
    return this.newResponse(null, status ?? 302);
  }, "redirect");
  /**
  * `.notFound()` can return the Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/context#notfound}
  *
  * @example
  * ```ts
  * app.get('/notfound', (c) => {
  *   return c.notFound()
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name(() => {
    this.#notFoundHandler ??= () => createResponseInstance();
    return this.#notFoundHandler(this);
  }, "notFound");
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/hono.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/hono-base.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/compose.js
init_performance2();
var compose = /* @__PURE__ */ __name((middleware, onError, onNotFound) => {
  return (context, next) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i) {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      let res;
      let isError = false;
      let handler;
      if (middleware[i]) {
        handler = middleware[i][0][0];
        context.req.routeIndex = i;
      } else handler = i === middleware.length && next || void 0;
      if (handler) try {
        res = await handler(context, () => dispatch(i + 1));
      } catch (err) {
        if (err instanceof Error && onError) {
          context.error = err;
          res = await onError(err, context);
          isError = true;
        } else throw err;
      }
      else if (context.finalized === false && onNotFound) res = await onNotFound(context);
      if (res && (context.finalized === false || isError)) context.res = res;
      return context;
    }
    __name(dispatch, "dispatch");
  };
}, "compose");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/helper/route/index.js
init_performance2();
var matchedRoutes = /* @__PURE__ */ __name((c) => c.req[GET_MATCH_RESULT][0].map(([[, route]]) => route), "matchedRoutes");
var routePath = /* @__PURE__ */ __name((c, index) => matchedRoutes(c).at(index ?? c.req.routeIndex)?.path ?? "", "routePath");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router.js
init_performance2();
var METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "options",
  "patch",
  "query"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
  static {
    __name(this, "UnsupportedPathError");
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/constants.js
init_performance2();
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/utils/mount.js
init_performance2();
var countTrailingSlashes = /* @__PURE__ */ __name((path) => {
  let index = path.length;
  while (index > 0 && path.charCodeAt(index - 1) === 47) index--;
  return path.length - index;
}, "countTrailingSlashes");
var getPathPrefixLength = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (!/[:*]/.test(pathPrefix)) return pathPrefix.length;
  const path = c.req.path;
  const matchResult = c.req[GET_MATCH_RESULT];
  const paramNames = /* @__PURE__ */ new Set();
  let length = 0;
  for (const part of splitRoutingPath(pathPrefix)) {
    if (part[0] === ":" && part.endsWith("}?")) throw new Error(`mount(): Optional regular expression parameters are not supported in "${routePath2}".`);
    const pattern = getPattern(part);
    if (pattern && pattern !== "*") {
      const name = pattern[1];
      if (paramNames.has(name)) throw new Error(`mount(): Duplicate path parameter "${name}" in "${routePath2}".`);
      paramNames.add(name);
    }
    if (pattern && pattern !== "*" && pattern[2] !== true) {
      const value = matchResult.length === 2 ? matchResult[1][matchResult[0][c.req.routeIndex][1][pattern[1]]] : matchResult[0][c.req.routeIndex][1][pattern[1]];
      length += value.length + 1;
    } else if (pattern || part.endsWith("*")) {
      const end = path.indexOf("/", length + 1);
      length = end === -1 ? path.length : end;
    } else length += part.length + 1;
  }
  return length;
}, "getPathPrefixLength");
var createMountedRequest = /* @__PURE__ */ __name((c, pathPrefix, routePath2) => {
  if (/[^/]\*$/.test(routePath2)) throw new Error(`mount(): Wildcard must follow "/" in "${routePath2}".`);
  const prefixLength = getPathPrefixLength(c, pathPrefix, routePath2);
  const path = c.req.path.slice(prefixLength) || "/";
  if (prefixLength > c.req.path.length || path[0] !== "/" || /\/(?:\.|%2e){1,2}(?:\/|$)/i.test(path)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawUrl = c.req.raw.url;
  if (/^[^/?#]*\/\/[^/?#\\]*[?#\\]/.test(rawUrl)) throw new HTTPException(400, { message: "Invalid mounted path" });
  const rawPathEnd = rawUrl.search(/[?#]/);
  const rawTrailingSlashes = countTrailingSlashes(rawPathEnd === -1 ? rawUrl : rawUrl.slice(0, rawPathEnd));
  if (rawTrailingSlashes > 1 && countTrailingSlashes(c.req.path) === rawTrailingSlashes - 1) throw new HTTPException(400, { message: "Invalid mounted path" });
  const url = new URL(rawUrl);
  url.pathname = path.replace(/[\\\t\n\r]/g, encodeURIComponent);
  if (path.includes("%")) {
    let decoded;
    try {
      decoded = decodeURI(path);
    } catch {
    }
    if (decoded === void 0) {
      if (tryDecode(url.pathname, (value) => decodeURI(value.replace(/%25/g, "%2525"))) !== path) throw new HTTPException(400, { message: "Invalid mounted path" });
    }
  }
  return new Request(url, c.req.raw);
}, "createMountedRequest");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/hono-base.js
var notFoundHandler = /* @__PURE__ */ __name((c) => {
  return c.text("404 Not Found", 404);
}, "notFoundHandler");
var errorHandler = /* @__PURE__ */ __name((err, c) => {
  if ("getResponse" in err) {
    const res = err.getResponse();
    return c.newResponse(res.body, res);
  }
  console.error(err);
  return c.text("Internal Server Error", 500);
}, "errorHandler");
var Hono = class Hono2 {
  static {
    __name(this, "Hono");
  }
  get;
  post;
  put;
  delete;
  options;
  patch;
  query;
  all;
  on;
  use;
  router;
  getPath;
  _basePath = "/";
  #path = "/";
  routes = [];
  constructor(options = {}) {
    [...METHODS, "all"].forEach((method) => {
      this[method] = (args1, ...args) => {
        const methodName = method.toUpperCase();
        if (typeof args1 === "string") this.#path = args1;
        else this.#addRoute(methodName, this.#path, args1);
        args.forEach((handler) => {
          this.#addRoute(methodName, this.#path, handler);
        });
        return this;
      };
    });
    this.on = (method, path, ...handlers) => {
      for (const p of [path].flat()) {
        this.#path = p;
        for (const m of [method].flat()) {
          const methodName = m.toUpperCase();
          for (const handler of handlers) this.#addRoute(methodName, this.#path, handler);
        }
      }
      return this;
    };
    this.use = (arg1, ...handlers) => {
      if (typeof arg1 === "string") this.#path = arg1;
      else {
        this.#path = "*";
        handlers.unshift(arg1);
      }
      handlers.forEach((handler) => {
        this.#addRoute("ALL", this.#path, handler);
      });
      return this;
    };
    const { strict, ...optionsWithoutStrict } = options;
    Object.assign(this, optionsWithoutStrict);
    this.getPath = strict ?? true ? options.getPath ?? getPath : getPathNoStrict;
  }
  #clone() {
    const clone = new Hono2({
      router: this.router,
      getPath: this.getPath
    });
    clone.errorHandler = this.errorHandler;
    clone.#notFoundHandler = this.#notFoundHandler;
    clone.routes = this.routes;
    return clone;
  }
  #notFoundHandler = notFoundHandler;
  errorHandler = errorHandler;
  /**
  * `.route()` allows grouping other Hono instance in routes.
  *
  * @see {@link https://hono.dev/docs/api/routing#grouping}
  *
  * @param {string} path - base Path
  * @param {Hono} app - other Hono instance
  * @returns {Hono} routed Hono instance
  *
  * @example
  * ```ts
  * const app = new Hono()
  * const app2 = new Hono()
  *
  * app2.get("/user", (c) => c.text("user"))
  * app.route("/api", app2) // GET /api/user
  * ```
  */
  route(path, app2) {
    const subApp = this.basePath(path);
    app2.routes.map((r) => {
      let handler;
      if (app2.errorHandler === errorHandler) handler = r.handler;
      else {
        handler = /* @__PURE__ */ __name(async (c, next) => (await compose([], app2.errorHandler)(c, () => r.handler(c, next))).res, "handler");
        handler[COMPOSED_HANDLER] = r.handler;
      }
      subApp.#addRoute(r.method, r.path, handler, r.basePath);
    });
    return this;
  }
  /**
  * `.basePath()` allows base paths to be specified.
  *
  * @see {@link https://hono.dev/docs/api/routing#base-path}
  *
  * @param {string} path - base Path
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * const api = new Hono().basePath('/api')
  * ```
  */
  basePath(path) {
    const subApp = this.#clone();
    subApp._basePath = mergePath(this._basePath, path);
    return subApp;
  }
  /**
  * `.onError()` handles an error and returns a customized Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#error-handling}
  *
  * @param {ErrorHandler} handler - request Handler for error
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.onError((err, c) => {
  *   console.error(`${err}`)
  *   return c.text('Custom Error Message', 500)
  * })
  * ```
  */
  onError = /* @__PURE__ */ __name((handler) => {
    this.errorHandler = handler;
    return this;
  }, "onError");
  /**
  * `.notFound()` allows you to customize a Not Found Response.
  *
  * @see {@link https://hono.dev/docs/api/hono#not-found}
  *
  * @param {NotFoundHandler} handler - request handler for not-found
  * @returns {Hono} changed Hono instance
  *
  * @example
  * ```ts
  * app.notFound((c) => {
  *   return c.text('Custom 404 Message', 404)
  * })
  * ```
  */
  notFound = /* @__PURE__ */ __name((handler) => {
    this.#notFoundHandler = handler;
    return this;
  }, "notFound");
  /**
  * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
  *
  * @deprecated Use `mount()` from `hono/mount` instead. `.mount()` will be removed in v5.
  *
  * @see {@link https://hono.dev/docs/api/hono#mount}
  *
  * @param {string} path - base Path
  * @param {Function} applicationHandler - other Request Handler
  * @param {MountOptions} [options] - options of `.mount()`
  * @returns {Hono} mounted Hono instance
  * @throws {Error} If automatic request rewriting encounters duplicate path parameter names or an optional regular expression parameter.
  * @throws {HTTPException} With status 400 if automatic request rewriting cannot safely preserve the routed path.
  *
  * @example
  * ```ts
  * import { Router as IttyRouter } from 'itty-router'
  * import { Hono } from 'hono'
  * // Create itty-router application
  * const ittyRouter = IttyRouter()
  * // GET /itty-router/hello
  * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
  *
  * const app = new Hono()
  * app.mount('/itty-router', ittyRouter.handle)
  * ```
  *
  * @example
  * ```ts
  * const app = new Hono()
  * // Send the request to another application without modification.
  * app.mount('/app', anotherApp, {
  *   replaceRequest: (req) => req,
  * })
  * ```
  */
  mount(path, applicationHandler, options) {
    let replaceRequest;
    let optionHandler;
    if (options) {
      if (typeof options === "function") optionHandler = options;
      else {
        optionHandler = options.optionHandler;
        if (options.replaceRequest === false) replaceRequest = /* @__PURE__ */ __name((request) => request, "replaceRequest");
        else replaceRequest = options.replaceRequest;
      }
    }
    const getOptions = optionHandler ? (c) => {
      const options2 = optionHandler(c);
      return Array.isArray(options2) ? options2 : [options2];
    } : (c) => {
      let executionContext = void 0;
      try {
        executionContext = c.executionCtx;
      } catch {
      }
      return [c.env, executionContext];
    };
    const defaultReplaceRequest = /* @__PURE__ */ __name((c) => {
      const mountedRoutePath = routePath(c);
      return createMountedRequest(c, mountedRoutePath.replace(/\/?\*$/, ""), mountedRoutePath);
    }, "defaultReplaceRequest");
    const handler = /* @__PURE__ */ __name(async (c, next) => {
      const res = await applicationHandler(replaceRequest ? replaceRequest(c.req.raw) : defaultReplaceRequest(c), ...getOptions(c));
      if (res) return res;
      await next();
    }, "handler");
    this.#addRoute("ALL", mergePath(path, "*"), handler);
    return this;
  }
  #addRoute(method, path, handler, baseRoutePath) {
    path = mergePath(this._basePath, path);
    const r = {
      basePath: baseRoutePath !== void 0 ? mergePath(this._basePath, baseRoutePath) : this._basePath,
      path,
      method,
      handler
    };
    this.router.add(method, path, [handler, r]);
    this.routes.push(r);
  }
  #handleError(err, c) {
    if (err instanceof Error) return this.errorHandler(err, c);
    throw err;
  }
  #dispatch(request, executionCtx, env, method) {
    if (method === "HEAD") return (async () => new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
    const path = this.getPath(request, { env });
    const matchResult = this.router.match(method, path);
    const c = new Context(request, {
      path,
      matchResult,
      env,
      executionCtx,
      notFoundHandler: this.#notFoundHandler
    });
    if (matchResult[0].length === 1) {
      let res;
      try {
        res = matchResult[0][0][0][0](c, async () => {
          c.res = await this.#notFoundHandler(c);
        });
      } catch (err) {
        return this.#handleError(err, c);
      }
      return res instanceof Promise ? res.then((resolved) => resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err) => this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
    }
    const composed = compose(matchResult[0], this.errorHandler, this.#notFoundHandler);
    return (async () => {
      try {
        const context = await composed(c);
        if (!context.finalized) throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
        return context.res;
      } catch (err) {
        return this.#handleError(err, c);
      }
    })();
  }
  /**
  * `.fetch()` will be entry point of your app.
  *
  * @see {@link https://hono.dev/docs/api/hono#fetch}
  *
  * @param {Request} request - request Object of request
  * @param {Env} env - env Object
  * @param {ExecutionContext} executionCtx - context of execution
  * @returns {Response | Promise<Response>} response of request
  *
  */
  fetch = /* @__PURE__ */ __name((request, ...rest) => {
    return this.#dispatch(request, rest[1], rest[0], request.method);
  }, "fetch");
  /**
  * `.request()` is a useful method for testing.
  * You can pass a URL or pathname to send a GET request.
  * app will return a Response object.
  * ```ts
  * test('GET /hello is ok', async () => {
  *   const res = await app.request('/hello')
  *   expect(res.status).toBe(200)
  * })
  * ```
  * @see https://hono.dev/docs/api/hono#request
  */
  request = /* @__PURE__ */ __name((input, requestInit, Env, executionCtx) => {
    if (input instanceof Request) return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
    input = input.toString();
    return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${mergePath("/", input)}`, requestInit), Env, executionCtx);
  }, "request");
  /**
  * `.fire()` automatically adds a global fetch event listener.
  * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
  * @deprecated
  * Use `fire` from `hono/service-worker` instead.
  * ```ts
  * import { Hono } from 'hono'
  * import { fire } from 'hono/service-worker'
  *
  * const app = new Hono()
  * // ...
  * fire(app)
  * ```
  * @see https://hono.dev/docs/api/hono#fire
  * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
  */
  fire = /* @__PURE__ */ __name(() => {
    addEventListener("fetch", (event) => {
      event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
    });
  }, "fire");
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/reg-exp-router/router.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/utils.js
init_performance2();
var createNullObject = /* @__PURE__ */ __name(() => /* @__PURE__ */ Object.create(null), "createNullObject");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/reg-exp-router/matcher.js
init_performance2();
var emptyParam = [];
function match(method, path) {
  const matchers = this.buildAllMatchers();
  const match2 = /* @__PURE__ */ __name(((method2, path2) => {
    const matcher = matchers[method2] || matchers["ALL"];
    const staticMatch = matcher[2][path2];
    if (staticMatch) return staticMatch;
    const match3 = path2.match(matcher[0]);
    if (!match3) return [[], emptyParam];
    const index = match3.indexOf("", 1);
    return [matcher[1][index], match3];
  }), "match");
  this.match = match2;
  return match2(method, path);
}
__name(match, "match");

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/reg-exp-router/node.js
init_performance2();
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = "[^]*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/[^]*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = /* @__PURE__ */ new Set(".\\+*[^]$()");
function compareKey(a, b) {
  if (a.length === 1) return b.length === 1 ? a < b ? -1 : 1 : -1;
  if (b.length === 1) return 1;
  if (a === "[^]*" || a === "(?:|/[^]*)") return b === "[^]*" ? -1 : 1;
  else if (b === "[^]*" || b === "(?:|/[^]*)") return -1;
  if (a === "[^/]+") return 1;
  else if (b === "[^/]+") return -1;
  return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
__name(compareKey, "compareKey");
var Node = class Node2 {
  static {
    __name(this, "Node");
  }
  #index;
  #varIndex;
  #children = createNullObject();
  insert(tokens, index, paramMap, context, keys) {
    let node = this;
    for (let i = 0, len = tokens.length; i < len; i++) {
      const token = tokens[i];
      const pattern = token.length === 1 ? token === "*" ? i === len - 1 ? [
        "",
        "",
        ONLY_WILDCARD_REG_EXP_STR
      ] : [
        "",
        "",
        LABEL_REG_EXP_STR
      ] : null : token === "/*" ? [
        "",
        "",
        TAIL_WILDCARD_REG_EXP_STR
      ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
      let nextNode;
      if (pattern) {
        const name = pattern[1];
        let regexpStr = pattern[2] || "[^/]+";
        if (name && pattern[2]) {
          if (new RegExp(regexpStr).test("")) throw PATH_ERROR;
          regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
          if (/\((?!\?:)/.test(regexpStr)) throw PATH_ERROR;
          if (regexpStr.length === 1 && regExpMetaChars.has(regexpStr)) throw PATH_ERROR;
        }
        keys.push(regexpStr);
        nextNode = node.#children[regexpStr];
        if (!nextNode) {
          if (regexpStr !== "[^]*" && regexpStr !== "(?:|/[^]*)") {
            for (const k in node.#children) if ((regexpStr.length > 1 || k.length > 1) && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          }
          nextNode = node.#children[regexpStr] = new Node2();
        }
        if (name !== "") {
          nextNode.#varIndex ??= context.varIndex++;
          paramMap.push([name, nextNode.#varIndex]);
        }
      } else {
        keys.push(token);
        nextNode = node.#children[token];
        if (!nextNode) {
          for (const k in node.#children) if (k.length > 1 && k !== "[^]*" && k !== "(?:|/[^]*)") throw PATH_ERROR;
          nextNode = node.#children[token] = new Node2();
        }
      }
      node = nextNode;
    }
    if (node.#index !== void 0) throw PATH_ERROR;
    node.#index = index;
  }
  buildRegExpStr() {
    const strList = Object.keys(this.#children).sort(compareKey).map((k) => {
      const c = this.#children[k];
      const childStr = c.buildRegExpStr();
      return childStr === "" ? "" : (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + childStr;
    }).filter(Boolean);
    if (typeof this.#index === "number" && this.#index !== -1) strList.unshift(`#${this.#index}`);
    if (strList.length === 0) return "";
    if (strList.length === 1) return strList[0];
    return "(?:" + strList.join("|") + ")";
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/reg-exp-router/trie.js
init_performance2();
var Trie = class {
  static {
    __name(this, "Trie");
  }
  #context = { varIndex: 0 };
  #root = new Node();
  #index = 0;
  paths = createNullObject();
  insert(path, isStatic) {
    const keys = [];
    if (isStatic) {
      this.#root.insert(path.split(""), -1, [], this.#context, keys);
      this.paths[path] = [
        -1,
        [],
        keys
      ];
      return;
    }
    const paramAssoc = [];
    const groups = [];
    let markedPath = path;
    for (let i = 0; ; ) {
      let replaced = false;
      markedPath = markedPath.replace(/\{(?:\{[\d,]+\}|[^}])+\}/g, (m) => {
        const mark = `@\\${i}`;
        groups[i] = [mark, m];
        i++;
        replaced = true;
        return mark;
      });
      if (!replaced) break;
    }
    const tokens = markedPath.match(/(?::[^\/]+)|(?:\/\*$)|./gs) || [];
    for (let i = groups.length - 1; i >= 0; i--) {
      const [mark] = groups[i];
      for (let j = tokens.length - 1; j >= 0; j--) if (tokens[j].indexOf(mark) !== -1) {
        tokens[j] = tokens[j].replace(mark, groups[i][1]);
        break;
      }
    }
    this.#root.insert(tokens, this.#index, paramAssoc, this.#context, keys);
    this.paths[path] = [
      this.#index++,
      paramAssoc,
      keys
    ];
  }
  buildRegExp() {
    let regexp = this.#root.buildRegExpStr();
    if (regexp === "") return [
      /^$/,
      [],
      []
    ];
    let captureIndex = 0;
    const indexReplacementMap = [];
    const paramReplacementMap = [];
    regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex) => {
      if (handlerIndex !== void 0) {
        indexReplacementMap[++captureIndex] = Number(handlerIndex);
        return "$()";
      }
      if (paramIndex !== void 0) {
        paramReplacementMap[Number(paramIndex)] = ++captureIndex;
        return "";
      }
      return "";
    });
    return [
      new RegExp(`^${regexp}`),
      indexReplacementMap,
      paramReplacementMap
    ];
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/reg-exp-router/router.js
function endsWithWildcard(keys) {
  const tail = keys[keys.length - 1];
  return tail === "[^]*" || tail === "(?:|/[^]*)";
}
__name(endsWithWildcard, "endsWithWildcard");
function covers(wildcard, target) {
  const last = wildcard.length - 1;
  for (let i = 0; i < last; i++) if (wildcard[i] !== target[i]) return false;
  return wildcard[last] === "[^]*" || target.length === last || target[last] === "/";
}
__name(covers, "covers");
var RegExpRouter = class {
  static {
    __name(this, "RegExpRouter");
  }
  name = "RegExpRouter";
  #handlers;
  #tries;
  constructor() {
    this.#handlers = { ["ALL"]: [] };
    this.#tries = { ["ALL"]: new Trie() };
  }
  #insertPath(method, path) {
    try {
      this.#tries[method].insert(path, !/\*|\/:/.test(path));
    } catch (e) {
      throw e === PATH_ERROR ? new UnsupportedPathError(path) : e;
    }
  }
  add(method, path, handler) {
    const handlers = this.#handlers;
    if (!handlers) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    const tries = this.#tries;
    if (!handlers[method]) {
      tries[method] = new Trie();
      handlers[method] = [...handlers["ALL"]];
      for (const p in tries["ALL"].paths) this.#insertPath(method, p);
    }
    if (path === "/*") path = "*";
    const methods = method === "ALL" ? Object.keys(handlers) : [method];
    const paths = checkOptionalParameter(path) || [path];
    for (const path2 of paths) for (const m of methods) {
      if (!tries[m].paths[path2]) this.#insertPath(m, path2);
      handlers[m].push([handler, path2]);
    }
  }
  match = match;
  buildAllMatchers() {
    const matchers = createNullObject();
    for (const method of Object.keys(this.#handlers)) matchers[method] = this.#buildMatcher(method);
    this.#handlers = this.#tries = void 0;
    return matchers;
  }
  #buildMatcher(method) {
    const handlers = this.#handlers[method];
    const trie = this.#tries[method];
    const staticMap = createNullObject();
    const handlerData = [];
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    const own = createNullObject();
    const entries = handlers.map(([h, p], i) => {
      (own[p] ??= []).push(i);
      return [h, trie.paths[p][1].reduceRight((map, [key, varIndex]) => {
        map[key] = paramReplacementMap[varIndex];
        return map;
      }, createNullObject())];
    });
    const wildcards = Object.keys(own).filter((p) => endsWithWildcard(trie.paths[p][2]));
    for (const path in trie.paths) {
      const [index, , keys] = trie.paths[path];
      const indexes = [...own[path]];
      for (const p of wildcards) if (p !== path && covers(trie.paths[p][2], keys)) indexes.push(...own[p]);
      const data = indexes.sort((a, b) => a - b).map((i) => entries[i]);
      if (index === -1) {
        const last = Math.max(-1, ...data.flatMap(([, map]) => Object.values(map)));
        staticMap[path] = [data, last === -1 ? emptyParam : path.match(regexp).slice(0, last + 1)];
      } else handlerData[index] = data;
    }
    return [
      regexp,
      indexReplacementMap.map((i) => handlerData[i]),
      staticMap
    ];
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/smart-router/router.js
init_performance2();
var SmartRouter = class {
  static {
    __name(this, "SmartRouter");
  }
  name = "SmartRouter";
  #routers = [];
  #routes = [];
  constructor(init) {
    this.#routers = init.routers;
  }
  add(method, path, handler) {
    if (!this.#routes) throw new Error(MESSAGE_MATCHER_IS_ALREADY_BUILT);
    this.#routes.push([
      method,
      path,
      handler
    ]);
  }
  match(method, path) {
    if (!this.#routes) throw new Error("Fatal error");
    const routers = this.#routers;
    const routes = this.#routes;
    const len = routers.length;
    let i = 0;
    let res;
    for (; i < len; i++) {
      const router = routers[i];
      try {
        for (let i2 = 0, len2 = routes.length; i2 < len2; i2++) router.add(...routes[i2]);
        res = router.match(method, path);
      } catch (e) {
        if (e instanceof UnsupportedPathError) continue;
        throw e;
      }
      this.match = router.match.bind(router);
      this.#routers = [router];
      this.#routes = void 0;
      break;
    }
    if (i === len) throw new Error("Fatal error");
    this.name = `SmartRouter + ${this.activeRouter.name}`;
    return res;
  }
  get activeRouter() {
    if (this.#routes || this.#routers.length !== 1) throw new Error("No active router has been determined yet.");
    return this.#routers[0];
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/trie-router/router.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/trie-router/node.js
init_performance2();
var emptyParams = createNullObject();
var order = 0;
var Node3 = class Node4 {
  static {
    __name(this, "Node");
  }
  #methods = [];
  #children = createNullObject();
  #patterns = [];
  #pattern;
  #params = emptyParams;
  insert(method, path, handler) {
    let curNode = this;
    const parts = splitRoutingPath(path);
    const possibleKeys = /* @__PURE__ */ new Set();
    let i = 0;
    for (const p of parts) {
      const nextP = parts[++i];
      const pattern = getPattern(p, nextP) || (nextP === void 0 && p && p.indexOf("*") === p.length - 1 ? p : null);
      const isParam = Array.isArray(pattern);
      const key = isParam ? pattern[0] : pattern || p;
      const child = curNode.#children[key] ||= new Node4();
      if (pattern && !child.#pattern) {
        child.#pattern = pattern;
        curNode.#patterns.push(child);
      }
      curNode = child;
      if (isParam) possibleKeys.add(pattern[1]);
    }
    const methodMap = createNullObject();
    methodMap[method] = {
      handler,
      possibleKeys: [...possibleKeys],
      score: ++order
    };
    curNode.#methods.push(methodMap);
  }
  #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
    for (let i = 0, len = node.#methods.length; i < len; i++) {
      const m = node.#methods[i];
      const handlerSet = m[method] || m["ALL"];
      if (handlerSet) {
        handlerSet.params = createNullObject();
        handlerSets.push(handlerSet);
        for (let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++) {
          const key = handlerSet.possibleKeys[i2];
          handlerSet.params[key] = params?.[key] && !i2 ? params[key] : nodeParams[key] ?? params?.[key];
        }
      }
    }
  }
  search(method, path) {
    const handlerSets = [];
    this.#params = emptyParams;
    let curNodes = [this];
    const parts = splitPath(path);
    const curNodesQueue = [];
    const len = parts.length;
    let partOffsets = null;
    for (let i = 0; i < len; i++) {
      const part = parts[i];
      const isLast = i === len - 1;
      const tempNodes = [];
      for (let j = 0, len2 = curNodes.length; j < len2; j++) {
        const node = curNodes[j];
        const nextNode = node.#children[part];
        if (nextNode) {
          nextNode.#params = node.#params;
          if (isLast) {
            if (nextNode.#children["*"]) this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
            this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
          } else tempNodes.push(nextNode);
        }
        for (const child of node.#patterns) {
          const pattern = child.#pattern;
          const params = node.#params === emptyParams ? {} : { ...node.#params };
          if (typeof pattern === "string") {
            if (pattern === "*" || part.startsWith(pattern.slice(0, -1))) {
              this.#pushHandlerSets(handlerSets, child, method, node.#params);
              if (pattern === "*") {
                child.#params = params;
                tempNodes.push(child);
              }
            }
            continue;
          }
          const [, name, matcher] = pattern;
          if (!part && matcher === true) continue;
          if (matcher !== true) {
            if (!partOffsets) {
              partOffsets = [];
              let offset = path[0] === "/" ? 1 : 0;
              for (let p = 0; p < len; p++) {
                partOffsets[p] = offset;
                offset += parts[p].length + 1;
              }
            }
            const restPathString = path.slice(partOffsets[i]);
            const m = matcher.exec(restPathString);
            if (m) {
              if (!Object.hasOwn(params, name)) params[name] = m[0];
              this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
              if (m[0].length === restPathString.length && child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, node.#params, params);
              for (const _ in child.#children) {
                child.#params = params;
                const componentCount = m[0].match(/\//g)?.length ?? 0;
                (curNodesQueue[componentCount] ||= []).push(child);
                break;
              }
              continue;
            }
          }
          if (matcher === true || matcher.test(part)) {
            if (!Object.hasOwn(params, name)) params[name] = part;
            if (isLast) {
              this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
              if (child.#children["*"]) this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
            } else {
              child.#params = params;
              tempNodes.push(child);
            }
          }
        }
      }
      const shifted = curNodesQueue.shift();
      curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
    }
    if (handlerSets[1]) handlerSets.sort((a, b) => {
      return a.score - b.score;
    });
    return [handlerSets.map(({ handler, params }) => [handler, params])];
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/trie-router/router.js
var TrieRouter = class {
  static {
    __name(this, "TrieRouter");
  }
  name = "TrieRouter";
  #node = new Node3();
  add(method, path, handler) {
    for (const result of checkOptionalParameter(path) || [path]) this.#node.insert(method, result, handler);
  }
  match(method, path) {
    return this.#node.search(method, path);
  }
};

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/router/trie-router/index.js
init_performance2();

// ../node_modules/.bun/hono@4.13.26/node_modules/hono/dist/hono.js
var Hono3 = class extends Hono {
  static {
    __name(this, "Hono");
  }
  /**
  * Creates an instance of the Hono class.
  *
  * @param options - Optional configuration options for the Hono instance.
  */
  constructor(options = {}) {
    super(options);
    this.router = options.router ?? new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] });
  }
};

// src/admin.ts
init_performance2();

// src/datasets-sql.json
var datasets_sql_default = {
  $comment: "The SQL of the egg's RevTile datasets, the one copy: the Worker's admin API (/admin/status, /admin/datasets/:id) runs it against D1, for the egg, the CLI and the phone. Every query only reads and counts production only.",
  datasets: {
    live: "WITH nw AS (SELECT strftime('%Y-%m-%dT%H:%M:%SZ', 'now') AS now, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-5 hours') AS h5, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-12 hours') AS h12, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-24 hours') AS h24, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-48 hours') AS h48, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-28 days') AS d28, strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '+7 days') AS d7, strftime('%Y-%m-%dT00:00:00Z', 'now') AS today), k AS (SELECT id, store, user_id, COALESCE('u:' || user_id, 's:' || id) AS who, status, auto_renew, max(COALESCE(period_end, ''), COALESCE(grace_until, '')) AS ends FROM subscriptions WHERE environment = 'production'), ev AS (SELECT e.subscription_id AS sid, e.type AS type, e.occurred_at AS occurred_at, k.store AS store, k.who AS who FROM events e JOIN k ON k.id = e.subscription_id), fp AS (SELECT who, store, occurred_at FROM (SELECT who, store, occurred_at, ROW_NUMBER() OVER (PARTITION BY who ORDER BY occurred_at, sid) AS rn FROM ev WHERE type IN ('started', 'converted')) WHERE rn = 1), pay AS (SELECT who, store, user_id, status, auto_renew FROM (SELECT k.who AS who, k.store AS store, k.user_id AS user_id, k.status AS status, k.auto_renew AS auto_renew, ROW_NUMBER() OVER (PARTITION BY k.who ORDER BY k.ends DESC) AS rn FROM k, nw WHERE k.status IN ('active', 'grace') AND k.ends > nw.now) WHERE rn = 1), gone AS (SELECT t.who AS who FROM ev t, nw WHERE t.type IN ('expired', 'refunded') AND t.occurred_at >= nw.d28 AND EXISTS (SELECT 1 FROM ev p WHERE p.sid = t.sid AND p.type IN ('started', 'converted', 'renewed', 'recovered') AND p.occurred_at <= t.occurred_at) UNION SELECT k.who FROM k, nw WHERE k.status IN ('active', 'grace') AND k.ends >= nw.d28 AND k.ends <= nw.now), tex AS (SELECT t.sid AS sid FROM ev t, nw WHERE t.type IN ('expired', 'refunded') AND t.occurred_at >= nw.d28 AND EXISTS (SELECT 1 FROM ev q WHERE q.sid = t.sid AND q.type = 'trial_started') AND NOT EXISTS (SELECT 1 FROM ev p WHERE p.sid = t.sid AND p.type IN ('started', 'converted', 'renewed', 'recovered') AND p.occurred_at <= t.occurred_at) UNION SELECT k.id FROM k, nw WHERE k.status = 'trialing' AND k.ends >= nw.d28 AND k.ends <= nw.now) SELECT nw.now AS now_utc, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h5) AS new_5h, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h5 AND fp.store = 'apple') AS new_5h_apple, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h5 AND fp.store = 'google_play') AS new_5h_play, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h5 AND fp.store = 'stripe') AS new_5h_stripe, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h12) AS new_12h, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h12 AND fp.store = 'apple') AS new_12h_apple, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h12 AND fp.store = 'google_play') AS new_12h_play, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h12 AND fp.store = 'stripe') AS new_12h_stripe, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h24) AS new_24h, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h24 AND fp.store = 'apple') AS new_24h_apple, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h24 AND fp.store = 'google_play') AS new_24h_play, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h24 AND fp.store = 'stripe') AS new_24h_stripe, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h48 AND fp.occurred_at < nw.h24) AS new_prev_24h, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h48 AND fp.occurred_at < nw.h24 AND fp.store = 'apple') AS new_prev_24h_apple, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h48 AND fp.occurred_at < nw.h24 AND fp.store = 'google_play') AS new_prev_24h_play, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.h48 AND fp.occurred_at < nw.h24 AND fp.store = 'stripe') AS new_prev_24h_stripe, (SELECT count(*) FROM pay) AS paying, (SELECT count(*) FROM pay WHERE pay.store = 'apple') AS paying_apple, (SELECT count(*) FROM pay WHERE pay.store = 'google_play') AS paying_play, (SELECT count(*) FROM pay WHERE pay.store = 'stripe') AS paying_stripe, (SELECT count(*) FROM pay WHERE pay.user_id IS NULL) AS unattributed, (SELECT count(*) FROM pay WHERE pay.auto_renew = 0) AS wont_renew, (SELECT count(*) FROM pay WHERE pay.status = 'grace') AS grace, (SELECT count(DISTINCT k.who) FROM k WHERE k.status = 'past_due' AND k.who NOT IN (SELECT who FROM pay)) AS past_due, (SELECT count(*) FROM fp WHERE fp.occurred_at >= nw.d28) AS new_28d, (SELECT count(*) FROM gone WHERE gone.who NOT IN (SELECT who FROM pay)) AS ended_28d, (SELECT count(*) FROM k WHERE k.status = 'trialing' AND k.ends > nw.now) AS trials_active, (SELECT count(*) FROM ev WHERE ev.type = 'trial_started' AND ev.occurred_at >= nw.today) AS trials_started_today, (SELECT count(*) FROM k WHERE k.status = 'trialing' AND k.ends > nw.now AND k.ends <= nw.d7) AS trials_end_7d, (SELECT count(*) FROM k WHERE k.status = 'trialing' AND k.ends > nw.now AND k.auto_renew = 0) AS trials_wont_renew, (SELECT count(*) FROM ev WHERE ev.type = 'converted' AND ev.occurred_at >= nw.d28) AS trials_converted_28d, (SELECT count(*) FROM ev WHERE ev.type = 'converted' AND ev.occurred_at >= nw.d28) + (SELECT count(*) FROM tex) AS trials_ended_28d FROM nw",
    subscriptions: "SELECT id, user_id, store, product_id, status, period_start, period_end, grace_until, auto_renew, price_micros, currency, environment, created_at, updated_at FROM subscriptions WHERE environment = 'production' AND (updated_at >= strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-181 days') OR max(COALESCE(period_end, ''), COALESCE(grace_until, '')) >= strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-181 days')) ORDER BY updated_at DESC LIMIT 5000",
    events: "SELECT e.subscription_id AS subscription_id, e.store AS store, e.type AS type, e.occurred_at AS occurred_at, e.price_micros AS price_micros, e.currency AS currency, s.user_id AS user_id, s.product_id AS product_id, s.environment AS environment FROM events e JOIN subscriptions s ON s.id = e.subscription_id WHERE s.environment = 'production' AND e.occurred_at >= strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-181 days') ORDER BY e.occurred_at DESC LIMIT 5000"
  }
};

// src/apple/routes.ts
init_performance2();

// src/accounts.ts
init_performance2();

// src/entitlement.ts
init_performance2();
var LIVE = /* @__PURE__ */ new Set(["active", "trialing", "grace"]);
var HOUR_MS = 36e5;
var DEFAULT_RENEWAL_LAG_HOURS = 24;
function renewalLagHours(raw2) {
  if (raw2 === void 0 || raw2.trim() === "") return DEFAULT_RENEWAL_LAG_HOURS;
  const hours = Number(raw2);
  return Number.isFinite(hours) && hours >= 0 ? hours : DEFAULT_RENEWAL_LAG_HOURS;
}
__name(renewalLagHours, "renewalLagHours");
function isPaying(sub, nowMs, renewalLag = DEFAULT_RENEWAL_LAG_HOURS) {
  return sub.environment === "production" && hasAccess(sub, nowMs, renewalLag);
}
__name(isPaying, "isPaying");
function hasAccess(sub, nowMs, renewalLag = DEFAULT_RENEWAL_LAG_HOURS) {
  if (!LIVE.has(sub.status)) return false;
  const lagMs = sub.autoRenew ? renewalLag * HOUR_MS : 0;
  return endOf(sub) + lagMs > nowMs;
}
__name(hasAccess, "hasAccess");
function endOf(sub) {
  const ends = [sub.periodEnd, sub.graceUntil].filter((v) => v !== null).map((v) => Date.parse(v));
  return ends.length ? Math.max(...ends) : Number.NEGATIVE_INFINITY;
}
__name(endOf, "endOf");
function entitlementFor(subs, nowMs, renewalLag = DEFAULT_RENEWAL_LAG_HOURS) {
  const latest = /* @__PURE__ */ __name((keep) => {
    let best2 = null;
    for (const s of subs) if (keep(s) && (!best2 || endOf(s) > endOf(best2))) best2 = s;
    return best2;
  }, "latest");
  const best = latest((s) => isPaying(s, nowMs, renewalLag)) ?? latest((s) => hasAccess(s, nowMs, renewalLag));
  if (!best) return { paying: false, access: false, store: null, productId: null, until: null, environment: null };
  const until = [best.periodEnd, best.graceUntil].filter((v) => v !== null).sort().pop() ?? null;
  return { paying: isPaying(best, nowMs, renewalLag), access: true, store: best.store, productId: best.productId, until, environment: best.environment };
}
__name(entitlementFor, "entitlementFor");
function tokensMatch(given, expected) {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0 && expected.length > 0;
}
__name(tokensMatch, "tokensMatch");

// src/types.ts
init_performance2();
var STORE_IDS = ["apple", "google_play", "stripe"];
function isoUtc(input) {
  const d = input instanceof Date ? input : new Date(input);
  return d.toISOString().replace(/\.\d{3}Z$/, "Z");
}
__name(isoUtc, "isoUtc");

// src/accounts.ts
async function tokenFor(db, userId, now) {
  await db.prepare("INSERT OR IGNORE INTO account_tokens (user_id, token, created_at) VALUES (?, ?, ?)").bind(userId, crypto.randomUUID().toLowerCase(), isoUtc(now)).run();
  const row = await db.prepare("SELECT token FROM account_tokens WHERE user_id = ?").bind(userId).first();
  if (!row) throw new Error("account token was not stored");
  return row.token;
}
__name(tokenFor, "tokenFor");
async function ownerOfToken(db, token) {
  const row = await db.prepare("SELECT user_id FROM account_tokens WHERE token = ?").bind(token.toLowerCase()).first();
  return row?.user_id ?? null;
}
__name(ownerOfToken, "ownerOfToken");
async function mayBind(db, accountToken, userId) {
  if (!accountToken) return true;
  const owner = await ownerOfToken(db, accountToken);
  return owner !== null ? owner === userId : accountToken.toLowerCase() === userId.toLowerCase();
}
__name(mayBind, "mayBind");
function callerOf(c) {
  const header = c.req.header("Authorization");
  if (!header) return "device";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  return tokensMatch(token, c.env.ENTITLEMENT_TOKEN ?? "") ? "server" : "refused";
}
__name(callerOf, "callerOf");

// src/milestones.ts
init_performance2();
var WRITE_EVERY_MS = 36e5;
var written = /* @__PURE__ */ new Map();
function noteMilestone(db, name, nowMs) {
  const last = written.get(name);
  if (last !== void 0 && nowMs - last < WRITE_EVERY_MS) return Promise.resolve();
  written.set(name, nowMs);
  const at = isoUtc(nowMs);
  return db.prepare("INSERT INTO milestones (name, first_at, last_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET last_at = excluded.last_at").bind(name, at, at).run().then(() => void 0, (err) => {
    written.delete(name);
    console.warn(`revtile: could not note ${name}`, err);
  });
}
__name(noteMilestone, "noteMilestone");
function later(c, p) {
  try {
    c.executionCtx.waitUntil(p);
    return Promise.resolve();
  } catch {
    return p;
  }
}
__name(later, "later");
async function readMilestones(db) {
  const { results } = await db.prepare("SELECT name, first_at, last_at FROM milestones").all();
  return new Map(results.map((r) => [r.name, { firstAt: r.first_at, lastAt: r.last_at }]));
}
__name(readMilestones, "readMilestones");

// src/record.ts
init_performance2();

// src/posthog.ts
init_performance2();
async function mirrorToPosthog(env, change, fetcher = fetch) {
  const key = env.POSTHOG_PROJECT_API_KEY;
  if (!key) return;
  const { subscription: s, event: e } = change;
  const host = (env.POSTHOG_HOST ?? "https://us.i.posthog.com").replace(/\/$/, "");
  const body = {
    api_key: key,
    event: `revtile.subscription.${e.type}`,
    distinct_id: s.userId ?? `revtile:${s.store}:${s.storeRef}`,
    timestamp: e.occurredAt,
    properties: {
      store: s.store,
      product_id: s.productId,
      status: s.status,
      price: e.priceMicros === null ? null : e.priceMicros / 1e6,
      currency: e.currency,
      environment: s.environment,
      store_type: e.storeType,
      $insert_id: e.payloadHash
    }
  };
  try {
    const res = await fetcher(`${host}/capture/`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) console.warn(`revtile: PostHog capture answered ${res.status}`);
  } catch (err) {
    console.warn("revtile: PostHog capture failed", err);
  }
}
__name(mirrorToPosthog, "mirrorToPosthog");

// src/push.ts
init_performance2();

// src/copy.ts
init_performance2();
var STORE_NAMES = { apple: "App Store", google_play: "Play", stripe: "Stripe" };
var LABELS = {
  started: "New subscriber",
  trial_started: "Trial started",
  converted: "Trial converted",
  renewed: "Renewal",
  canceled: "Auto-renew off",
  uncanceled: "Auto-renew back on",
  billing_issue: "Billing problem",
  recovered: "Billing recovered",
  expired: "Expired",
  refunded: "Refund"
};
function formatPrice(micros2, currency) {
  const amount = micros2 / 1e6;
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}
__name(formatPrice, "formatPrice");
function notificationFor(e) {
  const p = e.productName;
  const s = STORE_NAMES[e.store];
  const price = e.priceMicros !== null && e.currency ? formatPrice(e.priceMicros, e.currency) : null;
  const forPrice = price ? ` for ${price}` : "";
  const bodies = {
    started: `Someone just started ${p} (${s})${forPrice}.`,
    trial_started: `Someone just started a ${p} trial (${s}).`,
    converted: `A trial just turned into ${p} (${s})${forPrice}.`,
    renewed: `${p} (${s}) just renewed${forPrice}.`,
    canceled: `Someone turned off auto-renew on ${p} (${s}).`,
    uncanceled: `Someone turned auto-renew back on for ${p} (${s}).`,
    billing_issue: `A ${p} payment failed (${s}).`,
    recovered: `A failed ${p} payment went through (${s}).`,
    expired: `A ${p} subscription ended (${s}).`,
    refunded: price ? `${s} refunded ${price} of ${p}.` : `${s} refunded a ${p} payment.`
  };
  const sandbox = e.environment === "sandbox" ? "[Sandbox] " : "";
  return { title: `${sandbox}${LABELS[e.type]} \u{1F996}`, body: bodies[e.type] };
}
__name(notificationFor, "notificationFor");

// src/devices.ts
init_performance2();

// src/store.ts
init_performance2();
function fromRow(r) {
  return {
    id: r.id,
    userId: r.user_id,
    store: r.store,
    storeRef: r.store_ref,
    productId: r.product_id,
    status: r.status,
    periodStart: r.period_start,
    periodEnd: r.period_end,
    graceUntil: r.grace_until,
    autoRenew: r.auto_renew === 1,
    priceMicros: r.price_micros,
    currency: r.currency,
    environment: r.environment,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}
__name(fromRow, "fromRow");
async function sha256Hex(text2) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text2));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
__name(sha256Hex, "sha256Hex");
var TERMINAL = /* @__PURE__ */ new Set(["expired", "refunded"]);
function merge(existing, input, eventType2) {
  if (!existing) return input;
  const userId = existing.userId ?? input.userId;
  const stale = existing.periodEnd !== null && input.periodEnd !== null && input.periodEnd < existing.periodEnd;
  if (stale) return { ...existing, userId };
  const newer = input.periodEnd !== null && (existing.periodEnd === null || input.periodEnd > existing.periodEnd);
  const resurrects = TERMINAL.has(existing.status) && !TERMINAL.has(input.status) && !newer && eventType2 !== "recovered";
  const ending = resurrects ? { status: existing.status, graceUntil: existing.graceUntil, autoRenew: existing.autoRenew } : {};
  return {
    ...input,
    ...ending,
    userId,
    productId: input.productId || existing.productId,
    priceMicros: input.priceMicros ?? existing.priceMicros,
    currency: input.currency ?? existing.currency,
    periodStart: input.periodStart ?? existing.periodStart,
    periodEnd: input.periodEnd ?? existing.periodEnd
  };
}
__name(merge, "merge");
var SELECT = "SELECT * FROM subscriptions";
function d1Store(db) {
  async function bySubscriptionRef(store, storeRef) {
    const row = await db.prepare(`${SELECT} WHERE store = ? AND store_ref = ?`).bind(store, storeRef).first();
    return row ? fromRow(row) : null;
  }
  __name(bySubscriptionRef, "bySubscriptionRef");
  async function attachUser(store, storeRef, userId) {
    await db.prepare("UPDATE subscriptions SET user_id = ?, updated_at = ? WHERE store = ? AND store_ref = ? AND user_id IS NULL").bind(userId, isoUtc(Date.now()), store, storeRef).run();
    return bySubscriptionRef(store, storeRef);
  }
  __name(attachUser, "attachUser");
  return {
    bySubscriptionRef,
    attachUser,
    async lastEventType(subscriptionId, types) {
      if (!types.length) return null;
      const marks = types.map(() => "?").join(", ");
      const row = await db.prepare(`SELECT type FROM events WHERE subscription_id = ? AND type IN (${marks}) ORDER BY occurred_at DESC, received_at DESC LIMIT 1`).bind(subscriptionId, ...types).first();
      return row?.type ?? null;
    },
    async applyChange(input, event) {
      const existing = await bySubscriptionRef(input.store, input.storeRef);
      const seen = await db.prepare("SELECT 1 AS hit FROM events WHERE payload_hash = ?").bind(event.payloadHash).first();
      if (seen && existing) {
        const subscription = existing.userId === null && input.userId ? await attachUser(input.store, input.storeRef, input.userId) ?? existing : existing;
        return { subscription, duplicate: true };
      }
      const now = isoUtc(Date.now());
      const m = merge(existing, input, event.type);
      const id = existing?.id ?? crypto.randomUUID();
      await db.batch([
        db.prepare(
          `INSERT INTO subscriptions (id, user_id, store, store_ref, product_id, status, period_start, period_end, grace_until, auto_renew, price_micros, currency, environment, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (store, store_ref) DO UPDATE SET
             user_id = COALESCE(subscriptions.user_id, excluded.user_id),
             product_id = excluded.product_id, status = excluded.status, period_start = excluded.period_start,
             period_end = excluded.period_end, grace_until = excluded.grace_until, auto_renew = excluded.auto_renew,
             price_micros = excluded.price_micros, currency = excluded.currency, environment = excluded.environment,
             updated_at = excluded.updated_at`
        ).bind(id, m.userId, m.store, m.storeRef, m.productId, m.status, m.periodStart, m.periodEnd, m.graceUntil, m.autoRenew ? 1 : 0, m.priceMicros, m.currency, m.environment, existing?.createdAt ?? now, now),
        db.prepare(
          `INSERT INTO events (id, subscription_id, store, type, store_type, occurred_at, price_micros, currency, received_at, payload_hash)
           SELECT ?, id, ?, ?, ?, ?, ?, ?, ?, ? FROM subscriptions WHERE store = ? AND store_ref = ?
           ON CONFLICT (payload_hash) DO NOTHING`
        ).bind(crypto.randomUUID(), event.store, event.type, event.storeType, event.occurredAt, event.priceMicros, event.currency, now, event.payloadHash, input.store, input.storeRef)
      ]);
      const saved = await bySubscriptionRef(input.store, input.storeRef);
      if (!saved) throw new Error(`subscription ${input.store}:${input.storeRef} missing after write`);
      return { subscription: saved, duplicate: Boolean(seen) };
    },
    async forUser(userId) {
      const { results } = await db.prepare(`${SELECT} WHERE user_id = ? OR user_id = (SELECT token FROM account_tokens WHERE user_id = ?) ORDER BY created_at`).bind(userId, userId).all();
      return results.map(fromRow);
    },
    async staleActive(nowIso, allowanceHours) {
      const nowMs = Date.parse(nowIso);
      const cutoff = /* @__PURE__ */ __name((store) => isoUtc(nowMs - allowanceHours[store] * 36e5), "cutoff");
      const { results } = await db.prepare(
        `${SELECT} WHERE status IN ('active', 'trialing', 'grace') AND period_end IS NOT NULL
           AND ((store = 'apple' AND max(period_end, COALESCE(grace_until, period_end)) < ?)
             OR (store = 'google_play' AND max(period_end, COALESCE(grace_until, period_end)) < ?)
             OR (store = 'stripe' AND max(period_end, COALESCE(grace_until, period_end)) < ?))
           ORDER BY period_end`
      ).bind(cutoff("apple"), cutoff("google_play"), cutoff("stripe")).all();
      return results.map(fromRow);
    },
    async markPipeSeen(store, kind, atIso) {
      await db.prepare(
        `INSERT INTO pipe_seen (store, last_seen_at, last_kind) VALUES (?, ?, ?)
           ON CONFLICT (store) DO UPDATE SET last_seen_at = excluded.last_seen_at, last_kind = excluded.last_kind`
      ).bind(store, atIso, kind).run();
    }
  };
}
__name(d1Store, "d1Store");

// src/devices.ts
var EVENT_TYPES = [
  "started",
  "trial_started",
  "converted",
  "renewed",
  "canceled",
  "uncanceled",
  "billing_issue",
  "recovered",
  "expired",
  "refunded"
];
var DEFAULT_NOTIFY_TYPES = ["started", "trial_started", "converted", "renewed", "refunded"];
var COLUMNS = "id, name, push_token, notify_types, include_sandbox, demo, created_at, last_seen_at, last_push_at, last_push_error";
function isEventType(v) {
  return typeof v === "string" && EVENT_TYPES.includes(v);
}
__name(isEventType, "isEventType");
function typesOf(json) {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter(isEventType) : [];
  } catch {
    return [];
  }
}
__name(typesOf, "typesOf");
function deviceOf(r) {
  return {
    id: r.id,
    name: r.name,
    pushToken: r.push_token,
    notifyTypes: typesOf(r.notify_types),
    includeSandbox: r.include_sandbox === 1,
    demo: r.demo === 1,
    createdAt: r.created_at,
    lastSeenAt: r.last_seen_at,
    lastPushAt: r.last_push_at,
    lastPushError: r.last_push_error
  };
}
__name(deviceOf, "deviceOf");
function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(newToken, "newToken");
async function createDevice(db, input, now) {
  const id = crypto.randomUUID();
  const token = newToken();
  await db.prepare(`INSERT INTO devices (id, name, token_hash, notify_types, include_sandbox, demo, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`).bind(id, input.name, await sha256Hex(token), JSON.stringify(DEFAULT_NOTIFY_TYPES), input.includeSandbox ? 1 : 0, input.demo ? 1 : 0, isoUtc(now)).run();
  return { id, token };
}
__name(createDevice, "createDevice");
async function deviceForToken(db, token, now) {
  if (!token) return null;
  const hash = await sha256Hex(token);
  const row = await db.prepare(`SELECT ${COLUMNS} FROM devices WHERE token_hash = ?`).bind(hash).first();
  if (!row) return null;
  const seen = isoUtc(now);
  await db.prepare("UPDATE devices SET last_seen_at = ? WHERE id = ?").bind(seen, row.id).run();
  return deviceOf({ ...row, last_seen_at: seen });
}
__name(deviceForToken, "deviceForToken");
async function getDevice(db, id) {
  const row = await db.prepare(`SELECT ${COLUMNS} FROM devices WHERE id = ?`).bind(id).first();
  return row ? deviceOf(row) : null;
}
__name(getDevice, "getDevice");
async function listDevices(db) {
  const { results } = await db.prepare(`SELECT ${COLUMNS} FROM devices ORDER BY created_at, id`).all();
  return results.map(deviceOf);
}
__name(listDevices, "listDevices");
async function deleteDevice(db, id) {
  const r = await db.prepare("DELETE FROM devices WHERE id = ?").bind(id).run();
  return (r.meta.changes ?? 0) > 0;
}
__name(deleteDevice, "deleteDevice");
async function setPush(db, id, p) {
  await db.prepare("UPDATE devices SET push_token = ?, notify_types = ?, include_sandbox = ? WHERE id = ?").bind(p.pushToken, JSON.stringify(p.notifyTypes.filter(isEventType)), p.includeSandbox ? 1 : 0, id).run();
}
__name(setPush, "setPush");
async function pushTargets(db, type, environment) {
  const sandbox = environment === "sandbox" ? " AND include_sandbox = 1" : "";
  const { results } = await db.prepare(`SELECT ${COLUMNS} FROM devices WHERE push_token IS NOT NULL AND push_token != ''${sandbox} ORDER BY created_at, id`).all();
  return results.map(deviceOf).filter((d) => d.notifyTypes.includes(type));
}
__name(pushTargets, "pushTargets");
async function recordPushResult(db, id, r) {
  if (r.error === null) {
    await db.prepare("UPDATE devices SET last_push_at = ?, last_push_error = NULL WHERE id = ?").bind(isoUtc(r.at), id).run();
    return;
  }
  const clear = r.clearToken ? ", push_token = NULL" : "";
  await db.prepare(`UPDATE devices SET last_push_error = ?${clear} WHERE id = ?`).bind(r.error, id).run();
}
__name(recordPushResult, "recordPushResult");

// src/products.ts
init_performance2();

// src/google/auth.ts
init_performance2();
var ANDROID_PUBLISHER_SCOPE = "https://www.googleapis.com/auth/androidpublisher";
var PUBSUB_SCOPE = "https://www.googleapis.com/auth/pubsub";
var DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";
function parseServiceAccount(json) {
  const parsed = JSON.parse(json);
  if (typeof parsed !== "object" || parsed === null) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON is not a JSON object");
  const o = parsed;
  if (typeof o.client_email !== "string" || typeof o.private_key !== "string") {
    throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON lacks client_email or private_key");
  }
  return {
    client_email: o.client_email,
    private_key: o.private_key,
    token_uri: typeof o.token_uri === "string" ? o.token_uri : void 0,
    project_id: typeof o.project_id === "string" ? o.project_id : void 0
  };
}
__name(parseServiceAccount, "parseServiceAccount");
function base64url(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input instanceof Uint8Array ? input : new Uint8Array(input);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(base64url, "base64url");
function base64urlDecode(input) {
  const b642 = input.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(b642 + "=".repeat((4 - b642.length % 4) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
__name(base64urlDecode, "base64urlDecode");
function pemToPkcs8(pem) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----/g, "").replace(/\\n|\s+/g, "");
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}
__name(pemToPkcs8, "pemToPkcs8");
async function signAssertion(key, scope, nowMs) {
  const now = Math.floor(nowMs / 1e3);
  const header = { alg: "RS256", typ: "JWT" };
  const claims = { iss: key.client_email, scope, aud: key.token_uri ?? DEFAULT_TOKEN_URI, iat: now, exp: now + 3600 };
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;
  const cryptoKey = await crypto.subtle.importKey("pkcs8", pemToPkcs8(key.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", cryptoKey, new TextEncoder().encode(signingInput));
  return `${signingInput}.${base64url(signature)}`;
}
__name(signAssertion, "signAssertion");
var tokenCache = /* @__PURE__ */ new Map();
async function googleAccessToken(serviceAccountJson, scope = ANDROID_PUBLISHER_SCOPE, fetcher = fetch, nowMs = Date.now()) {
  const key = parseServiceAccount(serviceAccountJson);
  const cacheKey = `${key.client_email} ${scope}`;
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expiresAtMs > nowMs) return cached.token;
  const assertion = await signAssertion(key, scope, nowMs);
  const res = await fetcher(key.token_uri ?? DEFAULT_TOKEN_URI, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${assertion}`
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  if (!data.access_token) throw new Error("Google token exchange answered without an access_token");
  const lifetimeS = typeof data.expires_in === "number" ? data.expires_in : 3600;
  tokenCache.set(cacheKey, { token: data.access_token, expiresAtMs: nowMs + Math.max(0, lifetimeS - 60) * 1e3 });
  return data.access_token;
}
__name(googleAccessToken, "googleAccessToken");

// src/stripe/client.ts
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/stripe.esm.worker.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/platform/WebPlatformFunctions.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/platform/PlatformFunctions.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/net/FetchHttpClient.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/net/HttpClient.js
init_performance2();
var HttpClient = class _HttpClient {
  static {
    __name(this, "HttpClient");
  }
  /** The client name used for diagnostics. */
  getClientName() {
    throw new Error("getClientName not implemented.");
  }
  makeRequest(host, port, path, method, headers, requestData, protocol, timeout) {
    throw new Error("makeRequest not implemented.");
  }
  /** Helper to make a consistent timeout error across implementations. */
  static makeTimeoutError() {
    const timeoutErr = new TypeError(_HttpClient.TIMEOUT_ERROR_CODE);
    timeoutErr.code = _HttpClient.TIMEOUT_ERROR_CODE;
    return timeoutErr;
  }
};
HttpClient.CONNECTION_CLOSED_ERROR_CODES = ["ECONNRESET", "EPIPE"];
HttpClient.TIMEOUT_ERROR_CODE = "ETIMEDOUT";
var HttpClientResponse = class {
  static {
    __name(this, "HttpClientResponse");
  }
  constructor(statusCode, headers) {
    this._statusCode = statusCode;
    this._headers = headers;
  }
  getStatusCode() {
    return this._statusCode;
  }
  getHeaders() {
    return this._headers;
  }
  getRawResponse() {
    throw new Error("getRawResponse not implemented.");
  }
  toStream(streamCompleteCallback) {
    throw new Error("toStream not implemented.");
  }
  toJSON() {
    throw new Error("toJSON not implemented.");
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/net/FetchHttpClient.js
var FetchHttpClient = class _FetchHttpClient extends HttpClient {
  static {
    __name(this, "FetchHttpClient");
  }
  constructor(fetchFn) {
    super();
    if (!fetchFn) {
      if (!globalThis.fetch) {
        throw new Error("fetch() function not provided and is not defined in the global scope. You must provide a fetch implementation.");
      }
      fetchFn = globalThis.fetch;
    }
    if (globalThis.AbortController) {
      this._fetchFn = _FetchHttpClient.makeFetchWithAbortTimeout(fetchFn);
    } else {
      this._fetchFn = _FetchHttpClient.makeFetchWithRaceTimeout(fetchFn);
    }
  }
  static makeFetchWithRaceTimeout(fetchFn) {
    return (url, init, timeout) => {
      let pendingTimeoutId;
      const timeoutPromise = new Promise((_, reject) => {
        pendingTimeoutId = setTimeout(() => {
          pendingTimeoutId = null;
          reject(HttpClient.makeTimeoutError());
        }, timeout);
      });
      const fetchPromise = fetchFn(url, init);
      return Promise.race([fetchPromise, timeoutPromise]).finally(() => {
        if (pendingTimeoutId) {
          clearTimeout(pendingTimeoutId);
        }
      });
    };
  }
  static makeFetchWithAbortTimeout(fetchFn) {
    return async (url, init, timeout) => {
      const abort = new AbortController();
      let timeoutId = setTimeout(() => {
        timeoutId = null;
        abort.abort(HttpClient.makeTimeoutError());
      }, timeout);
      try {
        return await fetchFn(url, Object.assign(Object.assign({}, init), { signal: abort.signal }));
      } catch (err) {
        if (err.name === "AbortError") {
          throw HttpClient.makeTimeoutError();
        } else {
          throw err;
        }
      } finally {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
      }
    };
  }
  /** @override. */
  getClientName() {
    return "fetch";
  }
  async makeRequest(host, port, path, method, headers, requestData, protocol, timeout) {
    const isInsecureConnection = protocol === "http";
    const url = new URL(path, `${isInsecureConnection ? "http" : "https"}://${host}`);
    url.port = port;
    const methodHasPayload = method == "POST" || method == "PUT" || method == "PATCH";
    const body = requestData || (methodHasPayload ? "" : void 0);
    const res = await this._fetchFn(url.toString(), {
      method,
      // @ts-ignore
      headers,
      // @ts-ignore
      body
    }, timeout);
    return new FetchHttpClientResponse(res);
  }
};
var FetchHttpClientResponse = class _FetchHttpClientResponse extends HttpClientResponse {
  static {
    __name(this, "FetchHttpClientResponse");
  }
  constructor(res) {
    super(res.status, _FetchHttpClientResponse._transformHeadersToObject(res.headers));
    this._res = res;
  }
  getRawResponse() {
    return this._res;
  }
  toStream(streamCompleteCallback) {
    streamCompleteCallback();
    return this._res.body;
  }
  toJSON() {
    return this._res.json();
  }
  static _transformHeadersToObject(headers) {
    const headersObj = {};
    for (const entry of headers) {
      if (!Array.isArray(entry) || entry.length != 2) {
        throw new Error("Response objects produced by the fetch function given to FetchHttpClient do not have an iterable headers map. Response#headers should be an iterable object.");
      }
      headersObj[entry[0]] = entry[1];
    }
    return headersObj;
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/crypto/SubtleCryptoProvider.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/crypto/CryptoProvider.js
init_performance2();
var CryptoProvider = class {
  static {
    __name(this, "CryptoProvider");
  }
  /**
   * Computes a SHA-256 HMAC given a secret and a payload (encoded in UTF-8).
   * The output HMAC should be encoded in hexadecimal.
   *
   * Sample values for implementations:
   * - computeHMACSignature('', 'test_secret') => 'f7f9bd47fb987337b5796fdc1fdb9ba221d0d5396814bfcaf9521f43fd8927fd'
   * - computeHMACSignature('\ud83d\ude00', 'test_secret') => '837da296d05c4fe31f61d5d7ead035099d9585a5bcde87de952012a78f0b0c43
   */
  computeHMACSignature(payload, secret) {
    throw new Error("computeHMACSignature not implemented.");
  }
  /**
   * Asynchronous version of `computeHMACSignature`. Some implementations may
   * only allow support async signature computation.
   *
   * Computes a SHA-256 HMAC given a secret and a payload (encoded in UTF-8).
   * The output HMAC should be encoded in hexadecimal.
   *
   * Sample values for implementations:
   * - computeHMACSignature('', 'test_secret') => 'f7f9bd47fb987337b5796fdc1fdb9ba221d0d5396814bfcaf9521f43fd8927fd'
   * - computeHMACSignature('\ud83d\ude00', 'test_secret') => '837da296d05c4fe31f61d5d7ead035099d9585a5bcde87de952012a78f0b0c43
   */
  computeHMACSignatureAsync(payload, secret) {
    throw new Error("computeHMACSignatureAsync not implemented.");
  }
  /**
   * Computes a SHA-256 hash of the data.
   */
  computeSHA256Async(data) {
    throw new Error("computeSHA256 not implemented.");
  }
};
var CryptoProviderOnlySupportsAsyncError = class extends Error {
  static {
    __name(this, "CryptoProviderOnlySupportsAsyncError");
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/crypto/SubtleCryptoProvider.js
var SubtleCryptoProvider = class extends CryptoProvider {
  static {
    __name(this, "SubtleCryptoProvider");
  }
  constructor(subtleCrypto) {
    super();
    this.subtleCrypto = subtleCrypto || crypto.subtle;
  }
  /** @override */
  computeHMACSignature(payload, secret) {
    throw new CryptoProviderOnlySupportsAsyncError("SubtleCryptoProvider cannot be used in a synchronous context.");
  }
  /** @override */
  async computeHMACSignatureAsync(payload, secret) {
    const encoder = new TextEncoder();
    const key = await this.subtleCrypto.importKey("raw", encoder.encode(secret), {
      name: "HMAC",
      hash: { name: "SHA-256" }
    }, false, ["sign"]);
    const signatureBuffer = await this.subtleCrypto.sign("hmac", key, encoder.encode(payload));
    const signatureBytes = new Uint8Array(signatureBuffer);
    const signatureHexCodes = new Array(signatureBytes.length);
    for (let i = 0; i < signatureBytes.length; i++) {
      signatureHexCodes[i] = byteHexMapping[signatureBytes[i]];
    }
    return signatureHexCodes.join("");
  }
  /** @override */
  async computeSHA256Async(data) {
    return new Uint8Array(await this.subtleCrypto.digest("SHA-256", data));
  }
};
var byteHexMapping = new Array(256);
for (let i = 0; i < byteHexMapping.length; i++) {
  byteHexMapping[i] = i.toString(16).padStart(2, "0");
}

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/platform/PlatformFunctions.js
var PlatformFunctions = class {
  static {
    __name(this, "PlatformFunctions");
  }
  constructor() {
    this._fetchFn = null;
    this._agent = null;
  }
  /**
   * Gets uname with Node's built-in `exec` function, if available.
   */
  getUname() {
    throw new Error("getUname not implemented.");
  }
  /**
   * Generates a v4 UUID. See https://stackoverflow.com/a/2117523
   */
  uuid4() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === "x" ? r : r & 3 | 8;
      return v.toString(16);
    });
  }
  /**
   * Compares strings in constant time.
   */
  secureCompare(a, b) {
    if (a.length !== b.length) {
      return false;
    }
    const len = a.length;
    let result = 0;
    for (let i = 0; i < len; ++i) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return result === 0;
  }
  /**
   * Creates an event emitter.
   */
  createEmitter() {
    throw new Error("createEmitter not implemented.");
  }
  /**
   * Checks if the request data is a stream. If so, read the entire stream
   * to a buffer and return the buffer.
   */
  tryBufferData(data) {
    throw new Error("tryBufferData not implemented.");
  }
  /**
   * Creates an HTTP client which uses the Node `http` and `https` packages
   * to issue requests.
   */
  createNodeHttpClient(agent) {
    throw new Error("createNodeHttpClient not implemented.");
  }
  /**
   * Creates an HTTP client for issuing Stripe API requests which uses the Web
   * Fetch API.
   *
   * A fetch function can optionally be passed in as a parameter. If none is
   * passed, will default to the default `fetch` function in the global scope.
   */
  createFetchHttpClient(fetchFn) {
    return new FetchHttpClient(fetchFn);
  }
  /**
   * Creates an HTTP client using runtime-specific APIs.
   */
  createDefaultHttpClient() {
    throw new Error("createDefaultHttpClient not implemented.");
  }
  /**
   * Creates a CryptoProvider which uses the Node `crypto` package for its computations.
   */
  createNodeCryptoProvider() {
    throw new Error("createNodeCryptoProvider not implemented.");
  }
  /**
   * Creates a CryptoProvider which uses the SubtleCrypto interface of the Web Crypto API.
   */
  createSubtleCryptoProvider(subtleCrypto) {
    return new SubtleCryptoProvider(subtleCrypto);
  }
  createDefaultCryptoProvider() {
    throw new Error("createDefaultCryptoProvider not implemented.");
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/StripeEmitter.js
init_performance2();
var _StripeEvent = class extends Event {
  static {
    __name(this, "_StripeEvent");
  }
  constructor(eventName, data) {
    super(eventName);
    this.data = data;
  }
};
var StripeEmitter = class {
  static {
    __name(this, "StripeEmitter");
  }
  constructor() {
    this.eventTarget = new EventTarget();
    this.listenerMapping = /* @__PURE__ */ new Map();
  }
  on(eventName, listener) {
    const listenerWrapper = /* @__PURE__ */ __name((event) => {
      listener(event.data);
    }, "listenerWrapper");
    this.listenerMapping.set(listener, listenerWrapper);
    return this.eventTarget.addEventListener(eventName, listenerWrapper);
  }
  removeListener(eventName, listener) {
    const listenerWrapper = this.listenerMapping.get(listener);
    this.listenerMapping.delete(listener);
    return this.eventTarget.removeEventListener(eventName, listenerWrapper);
  }
  once(eventName, listener) {
    const listenerWrapper = /* @__PURE__ */ __name((event) => {
      listener(event.data);
    }, "listenerWrapper");
    this.listenerMapping.set(listener, listenerWrapper);
    return this.eventTarget.addEventListener(eventName, listenerWrapper, {
      once: true
    });
  }
  emit(eventName, data) {
    return this.eventTarget.dispatchEvent(new _StripeEvent(eventName, data));
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/platform/WebPlatformFunctions.js
var WebPlatformFunctions = class extends PlatformFunctions {
  static {
    __name(this, "WebPlatformFunctions");
  }
  /** @override */
  getUname() {
    return Promise.resolve(null);
  }
  /** @override */
  createEmitter() {
    return new StripeEmitter();
  }
  /** @override */
  tryBufferData(data) {
    if (data.file.data instanceof ReadableStream) {
      throw new Error("Uploading a file as a stream is not supported in non-Node environments. Please open or upvote an issue at github.com/stripe/stripe-node if you use this, detailing your use-case.");
    }
    return Promise.resolve(data);
  }
  /** @override */
  createNodeHttpClient() {
    throw new Error("Stripe: `createNodeHttpClient()` is not available in non-Node environments. Please use `createFetchHttpClient()` instead.");
  }
  /** @override */
  createDefaultHttpClient() {
    return super.createFetchHttpClient();
  }
  /** @override */
  createNodeCryptoProvider() {
    throw new Error("Stripe: `createNodeCryptoProvider()` is not available in non-Node environments. Please use `createSubtleCryptoProvider()` instead.");
  }
  /** @override */
  createDefaultCryptoProvider() {
    return this.createSubtleCryptoProvider();
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/stripe.core.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/Error.js
var Error_exports = {};
__export(Error_exports, {
  StripeAPIError: () => StripeAPIError,
  StripeAuthenticationError: () => StripeAuthenticationError,
  StripeCardError: () => StripeCardError,
  StripeConnectionError: () => StripeConnectionError,
  StripeError: () => StripeError,
  StripeIdempotencyError: () => StripeIdempotencyError,
  StripeInvalidGrantError: () => StripeInvalidGrantError,
  StripeInvalidRequestError: () => StripeInvalidRequestError,
  StripePermissionError: () => StripePermissionError,
  StripeRateLimitError: () => StripeRateLimitError,
  StripeSignatureVerificationError: () => StripeSignatureVerificationError,
  StripeUnknownError: () => StripeUnknownError,
  TemporarySessionExpiredError: () => TemporarySessionExpiredError,
  generateV1Error: () => generateV1Error,
  generateV2Error: () => generateV2Error
});
init_performance2();
var generateV1Error = /* @__PURE__ */ __name((rawStripeError) => {
  switch (rawStripeError.type) {
    case "card_error":
      return new StripeCardError(rawStripeError);
    case "invalid_request_error":
      return new StripeInvalidRequestError(rawStripeError);
    case "api_error":
      return new StripeAPIError(rawStripeError);
    case "authentication_error":
      return new StripeAuthenticationError(rawStripeError);
    case "rate_limit_error":
      return new StripeRateLimitError(rawStripeError);
    case "idempotency_error":
      return new StripeIdempotencyError(rawStripeError);
    case "invalid_grant":
      return new StripeInvalidGrantError(rawStripeError);
    default:
      return new StripeUnknownError(rawStripeError);
  }
}, "generateV1Error");
var generateV2Error = /* @__PURE__ */ __name((rawStripeError) => {
  switch (rawStripeError.type) {
    // switchCases: The beginning of the section generated from our OpenAPI spec
    case "temporary_session_expired":
      return new TemporarySessionExpiredError(rawStripeError);
  }
  switch (rawStripeError.code) {
    case "invalid_fields":
      return new StripeInvalidRequestError(rawStripeError);
  }
  return generateV1Error(rawStripeError);
}, "generateV2Error");
var StripeError = class extends Error {
  static {
    __name(this, "StripeError");
  }
  constructor(raw2 = {}, type = null) {
    super(raw2.message);
    this.type = type || this.constructor.name;
    this.raw = raw2;
    this.rawType = raw2.type;
    this.code = raw2.code;
    this.doc_url = raw2.doc_url;
    this.param = raw2.param;
    this.detail = raw2.detail;
    this.headers = raw2.headers;
    this.requestId = raw2.requestId;
    this.statusCode = raw2.statusCode;
    this.message = raw2.message;
    this.userMessage = raw2.user_message;
    this.charge = raw2.charge;
    this.decline_code = raw2.decline_code;
    this.payment_intent = raw2.payment_intent;
    this.payment_method = raw2.payment_method;
    this.payment_method_type = raw2.payment_method_type;
    this.setup_intent = raw2.setup_intent;
    this.source = raw2.source;
  }
};
StripeError.generate = generateV1Error;
var StripeCardError = class extends StripeError {
  static {
    __name(this, "StripeCardError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeCardError");
  }
};
var StripeInvalidRequestError = class extends StripeError {
  static {
    __name(this, "StripeInvalidRequestError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeInvalidRequestError");
  }
};
var StripeAPIError = class extends StripeError {
  static {
    __name(this, "StripeAPIError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeAPIError");
  }
};
var StripeAuthenticationError = class extends StripeError {
  static {
    __name(this, "StripeAuthenticationError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeAuthenticationError");
  }
};
var StripePermissionError = class extends StripeError {
  static {
    __name(this, "StripePermissionError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripePermissionError");
  }
};
var StripeRateLimitError = class extends StripeError {
  static {
    __name(this, "StripeRateLimitError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeRateLimitError");
  }
};
var StripeConnectionError = class extends StripeError {
  static {
    __name(this, "StripeConnectionError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeConnectionError");
  }
};
var StripeSignatureVerificationError = class extends StripeError {
  static {
    __name(this, "StripeSignatureVerificationError");
  }
  constructor(header, payload, raw2 = {}) {
    super(raw2, "StripeSignatureVerificationError");
    this.header = header;
    this.payload = payload;
  }
};
var StripeIdempotencyError = class extends StripeError {
  static {
    __name(this, "StripeIdempotencyError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeIdempotencyError");
  }
};
var StripeInvalidGrantError = class extends StripeError {
  static {
    __name(this, "StripeInvalidGrantError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeInvalidGrantError");
  }
};
var StripeUnknownError = class extends StripeError {
  static {
    __name(this, "StripeUnknownError");
  }
  constructor(raw2 = {}) {
    super(raw2, "StripeUnknownError");
  }
};
var TemporarySessionExpiredError = class extends StripeError {
  static {
    __name(this, "TemporarySessionExpiredError");
  }
  constructor(rawStripeError = {}) {
    super(rawStripeError, "TemporarySessionExpiredError");
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/RequestSender.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/utils.js
init_performance2();
var qs = __toESM(require_lib(), 1);
var OPTIONS_KEYS = [
  "apiKey",
  "idempotencyKey",
  "stripeAccount",
  "apiVersion",
  "maxNetworkRetries",
  "timeout",
  "host",
  "authenticator",
  "stripeContext",
  "additionalHeaders"
];
function isOptionsHash(o) {
  return o && typeof o === "object" && OPTIONS_KEYS.some((prop) => Object.prototype.hasOwnProperty.call(o, prop));
}
__name(isOptionsHash, "isOptionsHash");
function queryStringifyRequestData(data, apiMode) {
  return qs.stringify(data, {
    serializeDate: /* @__PURE__ */ __name((d) => Math.floor(d.getTime() / 1e3).toString(), "serializeDate"),
    arrayFormat: apiMode == "v2" ? "repeat" : "indices"
  }).replace(/%5B/g, "[").replace(/%5D/g, "]");
}
__name(queryStringifyRequestData, "queryStringifyRequestData");
var makeURLInterpolator = /* @__PURE__ */ (() => {
  const rc = {
    "\n": "\\n",
    '"': '\\"',
    "\u2028": "\\u2028",
    "\u2029": "\\u2029"
  };
  return (str2) => {
    const cleanString = str2.replace(/["\n\r\u2028\u2029]/g, ($0) => rc[$0]);
    return (outputs) => {
      return cleanString.replace(/\{([\s\S]+?)\}/g, ($0, $1) => (
        // @ts-ignore
        encodeURIComponent(outputs[$1] || "")
      ));
    };
  };
})();
function extractUrlParams(path) {
  const params = path.match(/\{\w+\}/g);
  if (!params) {
    return [];
  }
  return params.map((param) => param.replace(/[{}]/g, ""));
}
__name(extractUrlParams, "extractUrlParams");
function getDataFromArgs(args) {
  if (!Array.isArray(args) || !args[0] || typeof args[0] !== "object") {
    return {};
  }
  if (!isOptionsHash(args[0])) {
    return args.shift();
  }
  const argKeys = Object.keys(args[0]);
  const optionKeysInArgs = argKeys.filter((key) => OPTIONS_KEYS.includes(key));
  if (optionKeysInArgs.length > 0 && optionKeysInArgs.length !== argKeys.length) {
    emitWarning(`Options found in arguments (${optionKeysInArgs.join(", ")}). Did you mean to pass an options object? See https://github.com/stripe/stripe-node/wiki/Passing-Options.`);
  }
  return {};
}
__name(getDataFromArgs, "getDataFromArgs");
function getOptionsFromArgs(args) {
  const opts = {
    host: null,
    headers: {},
    settings: {}
  };
  if (args.length > 0) {
    const arg = args[args.length - 1];
    if (typeof arg === "string") {
      opts.authenticator = createApiKeyAuthenticator(args.pop());
    } else if (isOptionsHash(arg)) {
      const params = Object.assign({}, args.pop());
      const extraKeys = Object.keys(params).filter((key) => !OPTIONS_KEYS.includes(key));
      if (extraKeys.length) {
        emitWarning(`Invalid options found (${extraKeys.join(", ")}); ignoring.`);
      }
      if (params.apiKey) {
        opts.authenticator = createApiKeyAuthenticator(params.apiKey);
      }
      if (params.idempotencyKey) {
        opts.headers["Idempotency-Key"] = params.idempotencyKey;
      }
      if (params.stripeAccount) {
        opts.headers["Stripe-Account"] = params.stripeAccount;
      }
      if (params.stripeContext) {
        if (opts.headers["Stripe-Account"]) {
          throw new Error("Can't specify both stripeAccount and stripeContext.");
        }
        opts.headers["Stripe-Context"] = params.stripeContext;
      }
      if (params.apiVersion) {
        opts.headers["Stripe-Version"] = params.apiVersion;
      }
      if (Number.isInteger(params.maxNetworkRetries)) {
        opts.settings.maxNetworkRetries = params.maxNetworkRetries;
      }
      if (Number.isInteger(params.timeout)) {
        opts.settings.timeout = params.timeout;
      }
      if (params.host) {
        opts.host = params.host;
      }
      if (params.authenticator) {
        if (params.apiKey) {
          throw new Error("Can't specify both apiKey and authenticator.");
        }
        if (typeof params.authenticator !== "function") {
          throw new Error("The authenticator must be a function receiving a request as the first parameter.");
        }
        opts.authenticator = params.authenticator;
      }
      if (params.additionalHeaders) {
        opts.headers = params.additionalHeaders;
      }
    }
  }
  return opts;
}
__name(getOptionsFromArgs, "getOptionsFromArgs");
function protoExtend(sub) {
  const Super = this;
  const Constructor = Object.prototype.hasOwnProperty.call(sub, "constructor") ? sub.constructor : function(...args) {
    Super.apply(this, args);
  };
  Object.assign(Constructor, Super);
  Constructor.prototype = Object.create(Super.prototype);
  Object.assign(Constructor.prototype, sub);
  return Constructor;
}
__name(protoExtend, "protoExtend");
function removeNullish(obj) {
  if (typeof obj !== "object") {
    throw new Error("Argument must be an object");
  }
  return Object.keys(obj).reduce((result, key) => {
    if (obj[key] != null) {
      result[key] = obj[key];
    }
    return result;
  }, {});
}
__name(removeNullish, "removeNullish");
function normalizeHeaders(obj) {
  if (!(obj && typeof obj === "object")) {
    return obj;
  }
  return Object.keys(obj).reduce((result, header) => {
    result[normalizeHeader(header)] = obj[header];
    return result;
  }, {});
}
__name(normalizeHeaders, "normalizeHeaders");
function normalizeHeader(header) {
  return header.split("-").map((text2) => text2.charAt(0).toUpperCase() + text2.substr(1).toLowerCase()).join("-");
}
__name(normalizeHeader, "normalizeHeader");
function callbackifyPromiseWithTimeout(promise, callback) {
  if (callback) {
    return promise.then((res) => {
      setTimeout(() => {
        callback(null, res);
      }, 0);
    }, (err) => {
      setTimeout(() => {
        callback(err, null);
      }, 0);
    });
  }
  return promise;
}
__name(callbackifyPromiseWithTimeout, "callbackifyPromiseWithTimeout");
function pascalToCamelCase(name) {
  if (name === "OAuth") {
    return "oauth";
  } else {
    return name[0].toLowerCase() + name.substring(1);
  }
}
__name(pascalToCamelCase, "pascalToCamelCase");
function emitWarning(warning) {
  if (typeof process.emitWarning !== "function") {
    return console.warn(`Stripe: ${warning}`);
  }
  return process.emitWarning(warning, "Stripe");
}
__name(emitWarning, "emitWarning");
function isObject(obj) {
  const type = typeof obj;
  return (type === "function" || type === "object") && !!obj;
}
__name(isObject, "isObject");
function flattenAndStringify(data) {
  const result = {};
  const step = /* @__PURE__ */ __name((obj, prevKey) => {
    Object.entries(obj).forEach(([key, value]) => {
      const newKey = prevKey ? `${prevKey}[${key}]` : key;
      if (isObject(value)) {
        if (!(value instanceof Uint8Array) && !Object.prototype.hasOwnProperty.call(value, "data")) {
          return step(value, newKey);
        } else {
          result[newKey] = value;
        }
      } else {
        result[newKey] = String(value);
      }
    });
  }, "step");
  step(data, null);
  return result;
}
__name(flattenAndStringify, "flattenAndStringify");
function validateInteger(name, n, defaultVal) {
  if (!Number.isInteger(n)) {
    if (defaultVal !== void 0) {
      return defaultVal;
    } else {
      throw new Error(`${name} must be an integer`);
    }
  }
  return n;
}
__name(validateInteger, "validateInteger");
function determineProcessUserAgentProperties() {
  return typeof process === "undefined" ? {} : {
    lang_version: process.version,
    platform: process.platform
  };
}
__name(determineProcessUserAgentProperties, "determineProcessUserAgentProperties");
function createApiKeyAuthenticator(apiKey) {
  const authenticator = /* @__PURE__ */ __name((request) => {
    request.headers.Authorization = "Bearer " + apiKey;
    return Promise.resolve();
  }, "authenticator");
  authenticator._apiKey = apiKey;
  return authenticator;
}
__name(createApiKeyAuthenticator, "createApiKeyAuthenticator");
function dateTimeReplacer(key, value) {
  if (this[key] instanceof Date) {
    return Math.floor(this[key].getTime() / 1e3).toString();
  }
  return value;
}
__name(dateTimeReplacer, "dateTimeReplacer");
function jsonStringifyRequestData(data) {
  return JSON.stringify(data, dateTimeReplacer);
}
__name(jsonStringifyRequestData, "jsonStringifyRequestData");
function getAPIMode(path) {
  if (!path) {
    return "v1";
  }
  return path.startsWith("/v2") ? "v2" : "v1";
}
__name(getAPIMode, "getAPIMode");

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/RequestSender.js
var MAX_RETRY_AFTER_WAIT = 60;
var RequestSender = class _RequestSender {
  static {
    __name(this, "RequestSender");
  }
  constructor(stripe, maxBufferedRequestMetric) {
    this._stripe = stripe;
    this._maxBufferedRequestMetric = maxBufferedRequestMetric;
  }
  _addHeadersDirectlyToObject(obj, headers) {
    obj.requestId = headers["request-id"];
    obj.stripeAccount = obj.stripeAccount || headers["stripe-account"];
    obj.apiVersion = obj.apiVersion || headers["stripe-version"];
    obj.idempotencyKey = obj.idempotencyKey || headers["idempotency-key"];
  }
  _makeResponseEvent(requestEvent, statusCode, headers) {
    const requestEndTime = Date.now();
    const requestDurationMs = requestEndTime - requestEvent.request_start_time;
    return removeNullish({
      api_version: headers["stripe-version"],
      account: headers["stripe-account"],
      idempotency_key: headers["idempotency-key"],
      method: requestEvent.method,
      path: requestEvent.path,
      status: statusCode,
      request_id: this._getRequestId(headers),
      elapsed: requestDurationMs,
      request_start_time: requestEvent.request_start_time,
      request_end_time: requestEndTime
    });
  }
  _getRequestId(headers) {
    return headers["request-id"];
  }
  /**
   * Used by methods with spec.streaming === true. For these methods, we do not
   * buffer successful responses into memory or do parse them into stripe
   * objects, we delegate that all of that to the user and pass back the raw
   * http.Response object to the callback.
   *
   * (Unsuccessful responses shouldn't make it here, they should
   * still be buffered/parsed and handled by _jsonResponseHandler -- see
   * makeRequest)
   */
  _streamingResponseHandler(requestEvent, usage, callback) {
    return (res) => {
      const headers = res.getHeaders();
      const streamCompleteCallback = /* @__PURE__ */ __name(() => {
        const responseEvent = this._makeResponseEvent(requestEvent, res.getStatusCode(), headers);
        this._stripe._emitter.emit("response", responseEvent);
        this._recordRequestMetrics(this._getRequestId(headers), responseEvent.elapsed, usage);
      }, "streamCompleteCallback");
      const stream = res.toStream(streamCompleteCallback);
      this._addHeadersDirectlyToObject(stream, headers);
      return callback(null, stream);
    };
  }
  /**
   * Default handler for Stripe responses. Buffers the response into memory,
   * parses the JSON and returns it (i.e. passes it to the callback) if there
   * is no "error" field. Otherwise constructs/passes an appropriate Error.
   */
  _jsonResponseHandler(requestEvent, apiMode, usage, callback) {
    return (res) => {
      const headers = res.getHeaders();
      const requestId = this._getRequestId(headers);
      const statusCode = res.getStatusCode();
      const responseEvent = this._makeResponseEvent(requestEvent, statusCode, headers);
      this._stripe._emitter.emit("response", responseEvent);
      res.toJSON().then((jsonResponse) => {
        if (jsonResponse.error) {
          let err;
          if (typeof jsonResponse.error === "string") {
            jsonResponse.error = {
              type: jsonResponse.error,
              message: jsonResponse.error_description
            };
          }
          jsonResponse.error.headers = headers;
          jsonResponse.error.statusCode = statusCode;
          jsonResponse.error.requestId = requestId;
          if (statusCode === 401) {
            err = new StripeAuthenticationError(jsonResponse.error);
          } else if (statusCode === 403) {
            err = new StripePermissionError(jsonResponse.error);
          } else if (statusCode === 429) {
            err = new StripeRateLimitError(jsonResponse.error);
          } else if (apiMode === "v2") {
            err = generateV2Error(jsonResponse.error);
          } else {
            err = generateV1Error(jsonResponse.error);
          }
          throw err;
        }
        return jsonResponse;
      }, (e) => {
        throw new StripeAPIError({
          message: "Invalid JSON received from the Stripe API",
          exception: e,
          requestId: headers["request-id"]
        });
      }).then((jsonResponse) => {
        this._recordRequestMetrics(requestId, responseEvent.elapsed, usage);
        const rawResponse = res.getRawResponse();
        this._addHeadersDirectlyToObject(rawResponse, headers);
        Object.defineProperty(jsonResponse, "lastResponse", {
          enumerable: false,
          writable: false,
          value: rawResponse
        });
        callback(null, jsonResponse);
      }, (e) => callback(e, null));
    };
  }
  static _generateConnectionErrorMessage(requestRetries) {
    return `An error occurred with our connection to Stripe.${requestRetries > 0 ? ` Request was retried ${requestRetries} times.` : ""}`;
  }
  // For more on when and how to retry API requests, see https://stripe.com/docs/error-handling#safely-retrying-requests-with-idempotency
  static _shouldRetry(res, numRetries, maxRetries, error) {
    if (error && numRetries === 0 && HttpClient.CONNECTION_CLOSED_ERROR_CODES.includes(error.code)) {
      return true;
    }
    if (numRetries >= maxRetries) {
      return false;
    }
    if (!res) {
      return true;
    }
    if (res.getHeaders()["stripe-should-retry"] === "false") {
      return false;
    }
    if (res.getHeaders()["stripe-should-retry"] === "true") {
      return true;
    }
    if (res.getStatusCode() === 409) {
      return true;
    }
    if (res.getStatusCode() >= 500) {
      return true;
    }
    return false;
  }
  _getSleepTimeInMS(numRetries, retryAfter = null) {
    const initialNetworkRetryDelay = this._stripe.getInitialNetworkRetryDelay();
    const maxNetworkRetryDelay = this._stripe.getMaxNetworkRetryDelay();
    let sleepSeconds = Math.min(initialNetworkRetryDelay * Math.pow(2, numRetries - 1), maxNetworkRetryDelay);
    sleepSeconds *= 0.5 * (1 + Math.random());
    sleepSeconds = Math.max(initialNetworkRetryDelay, sleepSeconds);
    if (Number.isInteger(retryAfter) && retryAfter <= MAX_RETRY_AFTER_WAIT) {
      sleepSeconds = Math.max(sleepSeconds, retryAfter);
    }
    return sleepSeconds * 1e3;
  }
  // Max retries can be set on a per request basis. Favor those over the global setting
  _getMaxNetworkRetries(settings = {}) {
    return settings.maxNetworkRetries !== void 0 && Number.isInteger(settings.maxNetworkRetries) ? settings.maxNetworkRetries : this._stripe.getMaxNetworkRetries();
  }
  _defaultIdempotencyKey(method, settings, apiMode) {
    const maxRetries = this._getMaxNetworkRetries(settings);
    const genKey = /* @__PURE__ */ __name(() => `stripe-node-retry-${this._stripe._platformFunctions.uuid4()}`, "genKey");
    if (apiMode === "v2") {
      if (method === "POST" || method === "DELETE") {
        return genKey();
      }
    } else if (apiMode === "v1") {
      if (method === "POST" && maxRetries > 0) {
        return genKey();
      }
    }
    return null;
  }
  _makeHeaders({ contentType, contentLength, apiVersion, clientUserAgent, method, userSuppliedHeaders, userSuppliedSettings, stripeAccount, stripeContext, apiMode }) {
    const defaultHeaders = {
      Accept: "application/json",
      "Content-Type": contentType,
      "User-Agent": this._getUserAgentString(apiMode),
      "X-Stripe-Client-User-Agent": clientUserAgent,
      "X-Stripe-Client-Telemetry": this._getTelemetryHeader(),
      "Stripe-Version": apiVersion,
      "Stripe-Account": stripeAccount,
      "Stripe-Context": stripeContext,
      "Idempotency-Key": this._defaultIdempotencyKey(method, userSuppliedSettings, apiMode)
    };
    const methodHasPayload = method == "POST" || method == "PUT" || method == "PATCH";
    if (methodHasPayload || contentLength) {
      if (!methodHasPayload) {
        emitWarning(`${method} method had non-zero contentLength but no payload is expected for this verb`);
      }
      defaultHeaders["Content-Length"] = contentLength;
    }
    return Object.assign(
      removeNullish(defaultHeaders),
      // If the user supplied, say 'idempotency-key', override instead of appending by ensuring caps are the same.
      normalizeHeaders(userSuppliedHeaders)
    );
  }
  _getUserAgentString(apiMode) {
    const packageVersion = this._stripe.getConstant("PACKAGE_VERSION");
    const appInfo = this._stripe._appInfo ? this._stripe.getAppInfoAsString() : "";
    return `Stripe/${apiMode} NodeBindings/${packageVersion} ${appInfo}`.trim();
  }
  _getTelemetryHeader() {
    if (this._stripe.getTelemetryEnabled() && this._stripe._prevRequestMetrics.length > 0) {
      const metrics = this._stripe._prevRequestMetrics.shift();
      return JSON.stringify({
        last_request_metrics: metrics
      });
    }
  }
  _recordRequestMetrics(requestId, requestDurationMs, usage) {
    if (this._stripe.getTelemetryEnabled() && requestId) {
      if (this._stripe._prevRequestMetrics.length > this._maxBufferedRequestMetric) {
        emitWarning("Request metrics buffer is full, dropping telemetry message.");
      } else {
        const m = {
          request_id: requestId,
          request_duration_ms: requestDurationMs
        };
        if (usage && usage.length > 0) {
          m.usage = usage;
        }
        this._stripe._prevRequestMetrics.push(m);
      }
    }
  }
  _rawRequest(method, path, params, options) {
    const requestPromise = new Promise((resolve, reject) => {
      let opts;
      try {
        const requestMethod = method.toUpperCase();
        if (requestMethod !== "POST" && params && Object.keys(params).length !== 0) {
          throw new Error("rawRequest only supports params on POST requests. Please pass null and add your parameters to path.");
        }
        const args = [].slice.call([params, options]);
        const dataFromArgs = getDataFromArgs(args);
        const data = Object.assign({}, dataFromArgs);
        const calculatedOptions = getOptionsFromArgs(args);
        const headers2 = calculatedOptions.headers;
        const authenticator2 = calculatedOptions.authenticator;
        opts = {
          requestMethod,
          requestPath: path,
          bodyData: data,
          queryData: {},
          authenticator: authenticator2,
          headers: headers2,
          host: null,
          streaming: false,
          settings: {},
          usage: ["raw_request"]
        };
      } catch (err) {
        reject(err);
        return;
      }
      function requestCallback(err, response) {
        if (err) {
          reject(err);
        } else {
          resolve(response);
        }
      }
      __name(requestCallback, "requestCallback");
      const { headers, settings } = opts;
      const authenticator = opts.authenticator;
      this._request(opts.requestMethod, opts.host, path, opts.bodyData, authenticator, { headers, settings, streaming: opts.streaming }, opts.usage, requestCallback);
    });
    return requestPromise;
  }
  _request(method, host, path, data, authenticator, options, usage = [], callback, requestDataProcessor = null) {
    var _a;
    let requestData;
    authenticator = (_a = authenticator !== null && authenticator !== void 0 ? authenticator : this._stripe._authenticator) !== null && _a !== void 0 ? _a : null;
    const apiMode = getAPIMode(path);
    const retryRequest = /* @__PURE__ */ __name((requestFn, apiVersion, headers, requestRetries, retryAfter) => {
      return setTimeout(requestFn, this._getSleepTimeInMS(requestRetries, retryAfter), apiVersion, headers, requestRetries + 1);
    }, "retryRequest");
    const makeRequest = /* @__PURE__ */ __name((apiVersion, headers, numRetries) => {
      const timeout = options.settings && options.settings.timeout && Number.isInteger(options.settings.timeout) && options.settings.timeout >= 0 ? options.settings.timeout : this._stripe.getApiField("timeout");
      const request = {
        host: host || this._stripe.getApiField("host"),
        port: this._stripe.getApiField("port"),
        path,
        method,
        headers: Object.assign({}, headers),
        body: requestData,
        protocol: this._stripe.getApiField("protocol")
      };
      authenticator(request).then(() => {
        const req = this._stripe.getApiField("httpClient").makeRequest(request.host, request.port, request.path, request.method, request.headers, request.body, request.protocol, timeout);
        const requestStartTime = Date.now();
        const requestEvent = removeNullish({
          api_version: apiVersion,
          account: headers["Stripe-Account"],
          idempotency_key: headers["Idempotency-Key"],
          method,
          path,
          request_start_time: requestStartTime
        });
        const requestRetries = numRetries || 0;
        const maxRetries = this._getMaxNetworkRetries(options.settings || {});
        this._stripe._emitter.emit("request", requestEvent);
        req.then((res) => {
          if (_RequestSender._shouldRetry(res, requestRetries, maxRetries)) {
            return retryRequest(
              makeRequest,
              apiVersion,
              headers,
              requestRetries,
              // @ts-ignore
              res.getHeaders()["retry-after"]
            );
          } else if (options.streaming && res.getStatusCode() < 400) {
            return this._streamingResponseHandler(requestEvent, usage, callback)(res);
          } else {
            return this._jsonResponseHandler(requestEvent, apiMode, usage, callback)(res);
          }
        }).catch((error) => {
          if (_RequestSender._shouldRetry(null, requestRetries, maxRetries, error)) {
            return retryRequest(makeRequest, apiVersion, headers, requestRetries, null);
          } else {
            const isTimeoutError = error.code && error.code === HttpClient.TIMEOUT_ERROR_CODE;
            return callback(new StripeConnectionError({
              message: isTimeoutError ? `Request aborted due to timeout being reached (${timeout}ms)` : _RequestSender._generateConnectionErrorMessage(requestRetries),
              // @ts-ignore
              detail: error
            }));
          }
        });
      }).catch((e) => {
        throw new StripeError({
          message: "Unable to authenticate the request",
          exception: e
        });
      });
    }, "makeRequest");
    const prepareAndMakeRequest = /* @__PURE__ */ __name((error, data2) => {
      if (error) {
        return callback(error);
      }
      requestData = data2;
      this._stripe.getClientUserAgent((clientUserAgent) => {
        const apiVersion = this._stripe.getApiField("version");
        const headers = this._makeHeaders({
          contentType: apiMode == "v2" ? "application/json" : "application/x-www-form-urlencoded",
          contentLength: requestData.length,
          apiVersion,
          clientUserAgent,
          method,
          userSuppliedHeaders: options.headers,
          userSuppliedSettings: options.settings,
          stripeAccount: apiMode == "v2" ? null : this._stripe.getApiField("stripeAccount"),
          stripeContext: apiMode == "v2" ? this._stripe.getApiField("stripeContext") : null,
          apiMode
        });
        makeRequest(apiVersion, headers, 0);
      });
    }, "prepareAndMakeRequest");
    if (requestDataProcessor) {
      requestDataProcessor(method, data, options.headers, prepareAndMakeRequest);
    } else {
      let stringifiedData;
      if (apiMode == "v2") {
        stringifiedData = data ? jsonStringifyRequestData(data) : "";
      } else {
        stringifiedData = queryStringifyRequestData(data || {}, apiMode);
      }
      prepareAndMakeRequest(null, stringifiedData);
    }
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/StripeResource.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/StripeMethod.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/autoPagination.js
init_performance2();
var V1Iterator = class {
  static {
    __name(this, "V1Iterator");
  }
  constructor(firstPagePromise, requestArgs, spec, stripeResource) {
    this.index = 0;
    this.pagePromise = firstPagePromise;
    this.promiseCache = { currentPromise: null };
    this.requestArgs = requestArgs;
    this.spec = spec;
    this.stripeResource = stripeResource;
  }
  async iterate(pageResult) {
    if (!(pageResult && pageResult.data && typeof pageResult.data.length === "number")) {
      throw Error("Unexpected: Stripe API response does not have a well-formed `data` array.");
    }
    const reverseIteration = isReverseIteration(this.requestArgs);
    if (this.index < pageResult.data.length) {
      const idx = reverseIteration ? pageResult.data.length - 1 - this.index : this.index;
      const value = pageResult.data[idx];
      this.index += 1;
      return { value, done: false };
    } else if (pageResult.has_more) {
      this.index = 0;
      this.pagePromise = this.getNextPage(pageResult);
      const nextPageResult = await this.pagePromise;
      return this.iterate(nextPageResult);
    }
    return { done: true, value: void 0 };
  }
  /** @abstract */
  getNextPage(_pageResult) {
    throw new Error("Unimplemented");
  }
  async _next() {
    return this.iterate(await this.pagePromise);
  }
  next() {
    if (this.promiseCache.currentPromise) {
      return this.promiseCache.currentPromise;
    }
    const nextPromise = (async () => {
      const ret = await this._next();
      this.promiseCache.currentPromise = null;
      return ret;
    })();
    this.promiseCache.currentPromise = nextPromise;
    return nextPromise;
  }
};
var V1ListIterator = class extends V1Iterator {
  static {
    __name(this, "V1ListIterator");
  }
  getNextPage(pageResult) {
    const reverseIteration = isReverseIteration(this.requestArgs);
    const lastId = getLastId(pageResult, reverseIteration);
    return this.stripeResource._makeRequest(this.requestArgs, this.spec, {
      [reverseIteration ? "ending_before" : "starting_after"]: lastId
    });
  }
};
var V1SearchIterator = class extends V1Iterator {
  static {
    __name(this, "V1SearchIterator");
  }
  getNextPage(pageResult) {
    if (!pageResult.next_page) {
      throw Error("Unexpected: Stripe API response does not have a well-formed `next_page` field, but `has_more` was true.");
    }
    return this.stripeResource._makeRequest(this.requestArgs, this.spec, {
      page: pageResult.next_page
    });
  }
};
var V2ListIterator = class {
  static {
    __name(this, "V2ListIterator");
  }
  constructor(firstPagePromise, requestArgs, spec, stripeResource) {
    this.currentPageIterator = (async () => {
      const page2 = await firstPagePromise;
      return page2.data[Symbol.iterator]();
    })();
    this.nextPageUrl = (async () => {
      const page2 = await firstPagePromise;
      return page2.next_page_url || null;
    })();
    this.requestArgs = requestArgs;
    this.spec = spec;
    this.stripeResource = stripeResource;
  }
  async turnPage() {
    const nextPageUrl = await this.nextPageUrl;
    if (!nextPageUrl)
      return null;
    this.spec.fullPath = nextPageUrl;
    const page2 = await this.stripeResource._makeRequest([], this.spec, {});
    this.nextPageUrl = Promise.resolve(page2.next_page_url);
    this.currentPageIterator = Promise.resolve(page2.data[Symbol.iterator]());
    return this.currentPageIterator;
  }
  async next() {
    {
      const result2 = (await this.currentPageIterator).next();
      if (!result2.done)
        return { done: false, value: result2.value };
    }
    const nextPageIterator = await this.turnPage();
    if (!nextPageIterator) {
      return { done: true, value: void 0 };
    }
    const result = nextPageIterator.next();
    if (!result.done)
      return { done: false, value: result.value };
    return { done: true, value: void 0 };
  }
};
var makeAutoPaginationMethods = /* @__PURE__ */ __name((stripeResource, requestArgs, spec, firstPagePromise) => {
  const apiMode = getAPIMode(spec.fullPath || spec.path);
  if (apiMode !== "v2" && spec.methodType === "search") {
    return makeAutoPaginationMethodsFromIterator(new V1SearchIterator(firstPagePromise, requestArgs, spec, stripeResource));
  }
  if (apiMode !== "v2" && spec.methodType === "list") {
    return makeAutoPaginationMethodsFromIterator(new V1ListIterator(firstPagePromise, requestArgs, spec, stripeResource));
  }
  if (apiMode === "v2" && spec.methodType === "list") {
    return makeAutoPaginationMethodsFromIterator(new V2ListIterator(firstPagePromise, requestArgs, spec, stripeResource));
  }
  return null;
}, "makeAutoPaginationMethods");
var makeAutoPaginationMethodsFromIterator = /* @__PURE__ */ __name((iterator) => {
  const autoPagingEach = makeAutoPagingEach((...args) => iterator.next(...args));
  const autoPagingToArray = makeAutoPagingToArray(autoPagingEach);
  const autoPaginationMethods = {
    autoPagingEach,
    autoPagingToArray,
    // Async iterator functions:
    next: /* @__PURE__ */ __name(() => iterator.next(), "next"),
    return: /* @__PURE__ */ __name(() => {
      return {};
    }, "return"),
    [getAsyncIteratorSymbol()]: () => {
      return autoPaginationMethods;
    }
  };
  return autoPaginationMethods;
}, "makeAutoPaginationMethodsFromIterator");
function getAsyncIteratorSymbol() {
  if (typeof Symbol !== "undefined" && Symbol.asyncIterator) {
    return Symbol.asyncIterator;
  }
  return "@@asyncIterator";
}
__name(getAsyncIteratorSymbol, "getAsyncIteratorSymbol");
function getDoneCallback(args) {
  if (args.length < 2) {
    return null;
  }
  const onDone = args[1];
  if (typeof onDone !== "function") {
    throw Error(`The second argument to autoPagingEach, if present, must be a callback function; received ${typeof onDone}`);
  }
  return onDone;
}
__name(getDoneCallback, "getDoneCallback");
function getItemCallback(args) {
  if (args.length === 0) {
    return void 0;
  }
  const onItem = args[0];
  if (typeof onItem !== "function") {
    throw Error(`The first argument to autoPagingEach, if present, must be a callback function; received ${typeof onItem}`);
  }
  if (onItem.length === 2) {
    return onItem;
  }
  if (onItem.length > 2) {
    throw Error(`The \`onItem\` callback function passed to autoPagingEach must accept at most two arguments; got ${onItem}`);
  }
  return /* @__PURE__ */ __name(function _onItem(item, next) {
    const shouldContinue = onItem(item);
    next(shouldContinue);
  }, "_onItem");
}
__name(getItemCallback, "getItemCallback");
function getLastId(listResult, reverseIteration) {
  const lastIdx = reverseIteration ? 0 : listResult.data.length - 1;
  const lastItem = listResult.data[lastIdx];
  const lastId = lastItem && lastItem.id;
  if (!lastId) {
    throw Error("Unexpected: No `id` found on the last item while auto-paging a list.");
  }
  return lastId;
}
__name(getLastId, "getLastId");
function makeAutoPagingEach(asyncIteratorNext) {
  return /* @__PURE__ */ __name(function autoPagingEach() {
    const args = [].slice.call(arguments);
    const onItem = getItemCallback(args);
    const onDone = getDoneCallback(args);
    if (args.length > 2) {
      throw Error(`autoPagingEach takes up to two arguments; received ${args}`);
    }
    const autoPagePromise = wrapAsyncIteratorWithCallback(
      asyncIteratorNext,
      // @ts-ignore we might need a null check
      onItem
    );
    return callbackifyPromiseWithTimeout(autoPagePromise, onDone);
  }, "autoPagingEach");
}
__name(makeAutoPagingEach, "makeAutoPagingEach");
function makeAutoPagingToArray(autoPagingEach) {
  return /* @__PURE__ */ __name(function autoPagingToArray(opts, onDone) {
    const limit = opts && opts.limit;
    if (!limit) {
      throw Error("You must pass a `limit` option to autoPagingToArray, e.g., `autoPagingToArray({limit: 1000});`.");
    }
    if (limit > 1e4) {
      throw Error("You cannot specify a limit of more than 10,000 items to fetch in `autoPagingToArray`; use `autoPagingEach` to iterate through longer lists.");
    }
    const promise = new Promise((resolve, reject) => {
      const items = [];
      autoPagingEach((item) => {
        items.push(item);
        if (items.length >= limit) {
          return false;
        }
      }).then(() => {
        resolve(items);
      }).catch(reject);
    });
    return callbackifyPromiseWithTimeout(promise, onDone);
  }, "autoPagingToArray");
}
__name(makeAutoPagingToArray, "makeAutoPagingToArray");
function wrapAsyncIteratorWithCallback(asyncIteratorNext, onItem) {
  return new Promise((resolve, reject) => {
    function handleIteration(iterResult) {
      if (iterResult.done) {
        resolve();
        return;
      }
      const item = iterResult.value;
      return new Promise((next) => {
        onItem(item, next);
      }).then((shouldContinue) => {
        if (shouldContinue === false) {
          return handleIteration({ done: true, value: void 0 });
        } else {
          return asyncIteratorNext().then(handleIteration);
        }
      });
    }
    __name(handleIteration, "handleIteration");
    asyncIteratorNext().then(handleIteration).catch(reject);
  });
}
__name(wrapAsyncIteratorWithCallback, "wrapAsyncIteratorWithCallback");
function isReverseIteration(requestArgs) {
  const args = [].slice.call(requestArgs);
  const dataFromArgs = getDataFromArgs(args);
  return !!dataFromArgs.ending_before;
}
__name(isReverseIteration, "isReverseIteration");

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/StripeMethod.js
function stripeMethod(spec) {
  if (spec.path !== void 0 && spec.fullPath !== void 0) {
    throw new Error(`Method spec specified both a 'path' (${spec.path}) and a 'fullPath' (${spec.fullPath}).`);
  }
  return function(...args) {
    const callback = typeof args[args.length - 1] == "function" && args.pop();
    spec.urlParams = extractUrlParams(spec.fullPath || this.createResourcePathWithSymbols(spec.path || ""));
    const requestPromise = callbackifyPromiseWithTimeout(this._makeRequest(args, spec, {}), callback);
    Object.assign(requestPromise, makeAutoPaginationMethods(this, args, spec, requestPromise));
    return requestPromise;
  };
}
__name(stripeMethod, "stripeMethod");

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/StripeResource.js
StripeResource.extend = protoExtend;
StripeResource.method = stripeMethod;
StripeResource.MAX_BUFFERED_REQUEST_METRICS = 100;
function StripeResource(stripe, deprecatedUrlData) {
  this._stripe = stripe;
  if (deprecatedUrlData) {
    throw new Error("Support for curried url params was dropped in stripe-node v7.0.0. Instead, pass two ids.");
  }
  this.basePath = makeURLInterpolator(
    // @ts-ignore changing type of basePath
    this.basePath || stripe.getApiField("basePath")
  );
  this.resourcePath = this.path;
  this.path = makeURLInterpolator(this.path);
  this.initialize(...arguments);
}
__name(StripeResource, "StripeResource");
StripeResource.prototype = {
  _stripe: null,
  // @ts-ignore the type of path changes in ctor
  path: "",
  resourcePath: "",
  // Methods that don't use the API's default '/v1' path can override it with this setting.
  basePath: null,
  initialize() {
  },
  // Function to override the default data processor. This allows full control
  // over how a StripeResource's request data will get converted into an HTTP
  // body. This is useful for non-standard HTTP requests. The function should
  // take method name, data, and headers as arguments.
  requestDataProcessor: null,
  // Function to add a validation checks before sending the request, errors should
  // be thrown, and they will be passed to the callback/promise.
  validateRequest: null,
  createFullPath(commandPath, urlData) {
    const urlParts = [this.basePath(urlData), this.path(urlData)];
    if (typeof commandPath === "function") {
      const computedCommandPath = commandPath(urlData);
      if (computedCommandPath) {
        urlParts.push(computedCommandPath);
      }
    } else {
      urlParts.push(commandPath);
    }
    return this._joinUrlParts(urlParts);
  },
  // Creates a relative resource path with symbols left in (unlike
  // createFullPath which takes some data to replace them with). For example it
  // might produce: /invoices/{id}
  createResourcePathWithSymbols(pathWithSymbols) {
    if (pathWithSymbols) {
      return `/${this._joinUrlParts([this.resourcePath, pathWithSymbols])}`;
    } else {
      return `/${this.resourcePath}`;
    }
  },
  _joinUrlParts(parts) {
    return parts.join("/").replace(/\/{2,}/g, "/");
  },
  _getRequestOpts(requestArgs, spec, overrideData) {
    var _a;
    const requestMethod = (spec.method || "GET").toUpperCase();
    const usage = spec.usage || [];
    const urlParams = spec.urlParams || [];
    const encode = spec.encode || ((data2) => data2);
    const isUsingFullPath = !!spec.fullPath;
    const commandPath = makeURLInterpolator(isUsingFullPath ? spec.fullPath : spec.path || "");
    const path = isUsingFullPath ? spec.fullPath : this.createResourcePathWithSymbols(spec.path);
    const args = [].slice.call(requestArgs);
    const urlData = urlParams.reduce((urlData2, param) => {
      const arg = args.shift();
      if (typeof arg !== "string") {
        throw new Error(`Stripe: Argument "${param}" must be a string, but got: ${arg} (on API request to \`${requestMethod} ${path}\`)`);
      }
      urlData2[param] = arg;
      return urlData2;
    }, {});
    const dataFromArgs = getDataFromArgs(args);
    const data = encode(Object.assign({}, dataFromArgs, overrideData));
    const options = getOptionsFromArgs(args);
    const host = options.host || spec.host;
    const streaming = !!spec.streaming;
    if (args.filter((x) => x != null).length) {
      throw new Error(`Stripe: Unknown arguments (${args}). Did you mean to pass an options object? See https://github.com/stripe/stripe-node/wiki/Passing-Options. (on API request to ${requestMethod} \`${path}\`)`);
    }
    const requestPath = isUsingFullPath ? commandPath(urlData) : this.createFullPath(commandPath, urlData);
    const headers = Object.assign(options.headers, spec.headers);
    if (spec.validator) {
      spec.validator(data, { headers });
    }
    const dataInQuery = spec.method === "GET" || spec.method === "DELETE";
    const bodyData = dataInQuery ? null : data;
    const queryData = dataInQuery ? data : {};
    return {
      requestMethod,
      requestPath,
      bodyData,
      queryData,
      authenticator: (_a = options.authenticator) !== null && _a !== void 0 ? _a : null,
      headers,
      host: host !== null && host !== void 0 ? host : null,
      streaming,
      settings: options.settings,
      usage
    };
  },
  _makeRequest(requestArgs, spec, overrideData) {
    return new Promise((resolve, reject) => {
      var _a;
      let opts;
      try {
        opts = this._getRequestOpts(requestArgs, spec, overrideData);
      } catch (err) {
        reject(err);
        return;
      }
      function requestCallback(err, response) {
        if (err) {
          reject(err);
        } else {
          resolve(spec.transformResponseData ? spec.transformResponseData(response) : response);
        }
      }
      __name(requestCallback, "requestCallback");
      const emptyQuery = Object.keys(opts.queryData).length === 0;
      const path = [
        opts.requestPath,
        emptyQuery ? "" : "?",
        queryStringifyRequestData(opts.queryData, getAPIMode(opts.requestPath))
      ].join("");
      const { headers, settings } = opts;
      this._stripe._requestSender._request(opts.requestMethod, opts.host, path, opts.bodyData, opts.authenticator, {
        headers,
        settings,
        streaming: opts.streaming
      }, opts.usage, requestCallback, (_a = this.requestDataProcessor) === null || _a === void 0 ? void 0 : _a.bind(this));
    });
  }
};

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/Webhooks.js
init_performance2();
function createWebhooks(platformFunctions) {
  const Webhook = {
    DEFAULT_TOLERANCE: 300,
    // @ts-ignore
    signature: null,
    constructEvent(payload, header, secret, tolerance, cryptoProvider, receivedAt) {
      try {
        this.signature.verifyHeader(payload, header, secret, tolerance || Webhook.DEFAULT_TOLERANCE, cryptoProvider, receivedAt);
      } catch (e) {
        if (e instanceof CryptoProviderOnlySupportsAsyncError) {
          e.message += "\nUse `await constructEventAsync(...)` instead of `constructEvent(...)`";
        }
        throw e;
      }
      const jsonPayload = payload instanceof Uint8Array ? JSON.parse(new TextDecoder("utf8").decode(payload)) : JSON.parse(payload);
      return jsonPayload;
    },
    async constructEventAsync(payload, header, secret, tolerance, cryptoProvider, receivedAt) {
      await this.signature.verifyHeaderAsync(payload, header, secret, tolerance || Webhook.DEFAULT_TOLERANCE, cryptoProvider, receivedAt);
      const jsonPayload = payload instanceof Uint8Array ? JSON.parse(new TextDecoder("utf8").decode(payload)) : JSON.parse(payload);
      return jsonPayload;
    },
    /**
     * Generates a header to be used for webhook mocking
     *
     * @typedef {object} opts
     * @property {number} timestamp - Timestamp of the header. Defaults to Date.now()
     * @property {string} payload - JSON stringified payload object, containing the 'id' and 'object' parameters
     * @property {string} secret - Stripe webhook secret 'whsec_...'
     * @property {string} scheme - Version of API to hit. Defaults to 'v1'.
     * @property {string} signature - Computed webhook signature
     * @property {CryptoProvider} cryptoProvider - Crypto provider to use for computing the signature if none was provided. Defaults to NodeCryptoProvider.
     */
    generateTestHeaderString: /* @__PURE__ */ __name(function(opts) {
      const preparedOpts = prepareOptions(opts);
      const signature2 = preparedOpts.signature || preparedOpts.cryptoProvider.computeHMACSignature(preparedOpts.payloadString, preparedOpts.secret);
      return preparedOpts.generateHeaderString(signature2);
    }, "generateTestHeaderString"),
    generateTestHeaderStringAsync: /* @__PURE__ */ __name(async function(opts) {
      const preparedOpts = prepareOptions(opts);
      const signature2 = preparedOpts.signature || await preparedOpts.cryptoProvider.computeHMACSignatureAsync(preparedOpts.payloadString, preparedOpts.secret);
      return preparedOpts.generateHeaderString(signature2);
    }, "generateTestHeaderStringAsync")
  };
  const signature = {
    EXPECTED_SCHEME: "v1",
    verifyHeader(encodedPayload, encodedHeader, secret, tolerance, cryptoProvider, receivedAt) {
      const { decodedHeader: header, decodedPayload: payload, details, suspectPayloadType } = parseEventDetails(encodedPayload, encodedHeader, this.EXPECTED_SCHEME);
      const secretContainsWhitespace = /\s/.test(secret);
      cryptoProvider = cryptoProvider || getCryptoProvider();
      const expectedSignature = cryptoProvider.computeHMACSignature(makeHMACContent(payload, details), secret);
      validateComputedSignature(payload, header, details, expectedSignature, tolerance, suspectPayloadType, secretContainsWhitespace, receivedAt);
      return true;
    },
    async verifyHeaderAsync(encodedPayload, encodedHeader, secret, tolerance, cryptoProvider, receivedAt) {
      const { decodedHeader: header, decodedPayload: payload, details, suspectPayloadType } = parseEventDetails(encodedPayload, encodedHeader, this.EXPECTED_SCHEME);
      const secretContainsWhitespace = /\s/.test(secret);
      cryptoProvider = cryptoProvider || getCryptoProvider();
      const expectedSignature = await cryptoProvider.computeHMACSignatureAsync(makeHMACContent(payload, details), secret);
      return validateComputedSignature(payload, header, details, expectedSignature, tolerance, suspectPayloadType, secretContainsWhitespace, receivedAt);
    }
  };
  function makeHMACContent(payload, details) {
    return `${details.timestamp}.${payload}`;
  }
  __name(makeHMACContent, "makeHMACContent");
  function parseEventDetails(encodedPayload, encodedHeader, expectedScheme) {
    if (!encodedPayload) {
      throw new StripeSignatureVerificationError(encodedHeader, encodedPayload, {
        message: "No webhook payload was provided."
      });
    }
    const suspectPayloadType = typeof encodedPayload != "string" && !(encodedPayload instanceof Uint8Array);
    const textDecoder = new TextDecoder("utf8");
    const decodedPayload = encodedPayload instanceof Uint8Array ? textDecoder.decode(encodedPayload) : encodedPayload;
    if (Array.isArray(encodedHeader)) {
      throw new Error("Unexpected: An array was passed as a header, which should not be possible for the stripe-signature header.");
    }
    if (encodedHeader == null || encodedHeader == "") {
      throw new StripeSignatureVerificationError(encodedHeader, encodedPayload, {
        message: "No stripe-signature header value was provided."
      });
    }
    const decodedHeader = encodedHeader instanceof Uint8Array ? textDecoder.decode(encodedHeader) : encodedHeader;
    const details = parseHeader(decodedHeader, expectedScheme);
    if (!details || details.timestamp === -1) {
      throw new StripeSignatureVerificationError(decodedHeader, decodedPayload, {
        message: "Unable to extract timestamp and signatures from header"
      });
    }
    if (!details.signatures.length) {
      throw new StripeSignatureVerificationError(decodedHeader, decodedPayload, {
        message: "No signatures found with expected scheme"
      });
    }
    return {
      decodedPayload,
      decodedHeader,
      details,
      suspectPayloadType
    };
  }
  __name(parseEventDetails, "parseEventDetails");
  function validateComputedSignature(payload, header, details, expectedSignature, tolerance, suspectPayloadType, secretContainsWhitespace, receivedAt) {
    const signatureFound = !!details.signatures.filter(platformFunctions.secureCompare.bind(platformFunctions, expectedSignature)).length;
    const docsLocation = "\nLearn more about webhook signing and explore webhook integration examples for various frameworks at https://docs.stripe.com/webhooks/signature";
    const whitespaceMessage = secretContainsWhitespace ? "\n\nNote: The provided signing secret contains whitespace. This often indicates an extra newline or space is in the value" : "";
    if (!signatureFound) {
      if (suspectPayloadType) {
        throw new StripeSignatureVerificationError(header, payload, {
          message: "Webhook payload must be provided as a string or a Buffer (https://nodejs.org/api/buffer.html) instance representing the _raw_ request body.Payload was provided as a parsed JavaScript object instead. \nSignature verification is impossible without access to the original signed material. \n" + docsLocation + "\n" + whitespaceMessage
        });
      }
      throw new StripeSignatureVerificationError(header, payload, {
        message: "No signatures found matching the expected signature for payload. Are you passing the raw request body you received from Stripe? \n If a webhook request is being forwarded by a third-party tool, ensure that the exact request body, including JSON formatting and new line style, is preserved.\n" + docsLocation + "\n" + whitespaceMessage
      });
    }
    const timestampAge = Math.floor((typeof receivedAt === "number" ? receivedAt : Date.now()) / 1e3) - details.timestamp;
    if (tolerance > 0 && timestampAge > tolerance) {
      throw new StripeSignatureVerificationError(header, payload, {
        message: "Timestamp outside the tolerance zone"
      });
    }
    return true;
  }
  __name(validateComputedSignature, "validateComputedSignature");
  function parseHeader(header, scheme) {
    if (typeof header !== "string") {
      return null;
    }
    return header.split(",").reduce((accum, item) => {
      const kv = item.split("=");
      if (kv[0] === "t") {
        accum.timestamp = parseInt(kv[1], 10);
      }
      if (kv[0] === scheme) {
        accum.signatures.push(kv[1]);
      }
      return accum;
    }, {
      timestamp: -1,
      signatures: []
    });
  }
  __name(parseHeader, "parseHeader");
  let webhooksCryptoProviderInstance = null;
  function getCryptoProvider() {
    if (!webhooksCryptoProviderInstance) {
      webhooksCryptoProviderInstance = platformFunctions.createDefaultCryptoProvider();
    }
    return webhooksCryptoProviderInstance;
  }
  __name(getCryptoProvider, "getCryptoProvider");
  function prepareOptions(opts) {
    if (!opts) {
      throw new StripeError({
        message: "Options are required"
      });
    }
    const timestamp = Math.floor(opts.timestamp) || Math.floor(Date.now() / 1e3);
    const scheme = opts.scheme || signature.EXPECTED_SCHEME;
    const cryptoProvider = opts.cryptoProvider || getCryptoProvider();
    const payloadString = `${timestamp}.${opts.payload}`;
    const generateHeaderString = /* @__PURE__ */ __name((signature2) => {
      return `t=${timestamp},${scheme}=${signature2}`;
    }, "generateHeaderString");
    return Object.assign(Object.assign({}, opts), {
      timestamp,
      scheme,
      cryptoProvider,
      payloadString,
      generateHeaderString
    });
  }
  __name(prepareOptions, "prepareOptions");
  Webhook.signature = signature;
  return Webhook;
}
__name(createWebhooks, "createWebhooks");

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/apiVersion.js
init_performance2();
var ApiVersion = "2025-02-24.acacia";

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources.js
var resources_exports = {};
__export(resources_exports, {
  Account: () => Accounts2,
  AccountLinks: () => AccountLinks,
  AccountSessions: () => AccountSessions,
  Accounts: () => Accounts2,
  ApplePayDomains: () => ApplePayDomains,
  ApplicationFees: () => ApplicationFees,
  Apps: () => Apps,
  Balance: () => Balance,
  BalanceTransactions: () => BalanceTransactions,
  Billing: () => Billing,
  BillingPortal: () => BillingPortal,
  Charges: () => Charges,
  Checkout: () => Checkout,
  Climate: () => Climate,
  ConfirmationTokens: () => ConfirmationTokens2,
  CountrySpecs: () => CountrySpecs,
  Coupons: () => Coupons,
  CreditNotes: () => CreditNotes,
  CustomerSessions: () => CustomerSessions,
  Customers: () => Customers2,
  Disputes: () => Disputes2,
  Entitlements: () => Entitlements,
  EphemeralKeys: () => EphemeralKeys,
  Events: () => Events2,
  ExchangeRates: () => ExchangeRates,
  FileLinks: () => FileLinks,
  Files: () => Files,
  FinancialConnections: () => FinancialConnections,
  Forwarding: () => Forwarding,
  Identity: () => Identity,
  InvoiceItems: () => InvoiceItems,
  InvoiceRenderingTemplates: () => InvoiceRenderingTemplates,
  Invoices: () => Invoices,
  Issuing: () => Issuing,
  Mandates: () => Mandates,
  OAuth: () => OAuth,
  PaymentIntents: () => PaymentIntents,
  PaymentLinks: () => PaymentLinks,
  PaymentMethodConfigurations: () => PaymentMethodConfigurations,
  PaymentMethodDomains: () => PaymentMethodDomains,
  PaymentMethods: () => PaymentMethods,
  Payouts: () => Payouts,
  Plans: () => Plans,
  Prices: () => Prices,
  Products: () => Products2,
  PromotionCodes: () => PromotionCodes,
  Quotes: () => Quotes,
  Radar: () => Radar,
  Refunds: () => Refunds2,
  Reporting: () => Reporting,
  Reviews: () => Reviews,
  SetupAttempts: () => SetupAttempts,
  SetupIntents: () => SetupIntents,
  ShippingRates: () => ShippingRates,
  Sigma: () => Sigma,
  Sources: () => Sources,
  SubscriptionItems: () => SubscriptionItems,
  SubscriptionSchedules: () => SubscriptionSchedules,
  Subscriptions: () => Subscriptions,
  Tax: () => Tax,
  TaxCodes: () => TaxCodes,
  TaxIds: () => TaxIds,
  TaxRates: () => TaxRates,
  Terminal: () => Terminal,
  TestHelpers: () => TestHelpers,
  Tokens: () => Tokens2,
  Topups: () => Topups,
  Transfers: () => Transfers,
  Treasury: () => Treasury,
  V2: () => V2,
  WebhookEndpoints: () => WebhookEndpoints
});
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/ResourceNamespace.js
init_performance2();
function ResourceNamespace(stripe, resources) {
  for (const name in resources) {
    if (!Object.prototype.hasOwnProperty.call(resources, name)) {
      continue;
    }
    const camelCaseName = name[0].toLowerCase() + name.substring(1);
    const resource = new resources[name](stripe);
    this[camelCaseName] = resource;
  }
}
__name(ResourceNamespace, "ResourceNamespace");
function resourceNamespace(namespace, resources) {
  return function(stripe) {
    return new ResourceNamespace(stripe, resources);
  };
}
__name(resourceNamespace, "resourceNamespace");

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/FinancialConnections/Accounts.js
init_performance2();
var stripeMethod2 = StripeResource.method;
var Accounts = StripeResource.extend({
  retrieve: stripeMethod2({
    method: "GET",
    fullPath: "/v1/financial_connections/accounts/{account}"
  }),
  list: stripeMethod2({
    method: "GET",
    fullPath: "/v1/financial_connections/accounts",
    methodType: "list"
  }),
  disconnect: stripeMethod2({
    method: "POST",
    fullPath: "/v1/financial_connections/accounts/{account}/disconnect"
  }),
  listOwners: stripeMethod2({
    method: "GET",
    fullPath: "/v1/financial_connections/accounts/{account}/owners",
    methodType: "list"
  }),
  refresh: stripeMethod2({
    method: "POST",
    fullPath: "/v1/financial_connections/accounts/{account}/refresh"
  }),
  subscribe: stripeMethod2({
    method: "POST",
    fullPath: "/v1/financial_connections/accounts/{account}/subscribe"
  }),
  unsubscribe: stripeMethod2({
    method: "POST",
    fullPath: "/v1/financial_connections/accounts/{account}/unsubscribe"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Entitlements/ActiveEntitlements.js
init_performance2();
var stripeMethod3 = StripeResource.method;
var ActiveEntitlements = StripeResource.extend({
  retrieve: stripeMethod3({
    method: "GET",
    fullPath: "/v1/entitlements/active_entitlements/{id}"
  }),
  list: stripeMethod3({
    method: "GET",
    fullPath: "/v1/entitlements/active_entitlements",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Billing/Alerts.js
init_performance2();
var stripeMethod4 = StripeResource.method;
var Alerts = StripeResource.extend({
  create: stripeMethod4({ method: "POST", fullPath: "/v1/billing/alerts" }),
  retrieve: stripeMethod4({ method: "GET", fullPath: "/v1/billing/alerts/{id}" }),
  list: stripeMethod4({
    method: "GET",
    fullPath: "/v1/billing/alerts",
    methodType: "list"
  }),
  activate: stripeMethod4({
    method: "POST",
    fullPath: "/v1/billing/alerts/{id}/activate"
  }),
  archive: stripeMethod4({
    method: "POST",
    fullPath: "/v1/billing/alerts/{id}/archive"
  }),
  deactivate: stripeMethod4({
    method: "POST",
    fullPath: "/v1/billing/alerts/{id}/deactivate"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Issuing/Authorizations.js
init_performance2();
var stripeMethod5 = StripeResource.method;
var Authorizations = StripeResource.extend({
  create: stripeMethod5({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/authorizations"
  }),
  capture: stripeMethod5({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/authorizations/{authorization}/capture"
  }),
  expire: stripeMethod5({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/authorizations/{authorization}/expire"
  }),
  finalizeAmount: stripeMethod5({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/authorizations/{authorization}/finalize_amount"
  }),
  increment: stripeMethod5({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/authorizations/{authorization}/increment"
  }),
  respond: stripeMethod5({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/authorizations/{authorization}/fraud_challenges/respond"
  }),
  reverse: stripeMethod5({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/authorizations/{authorization}/reverse"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/Authorizations.js
init_performance2();
var stripeMethod6 = StripeResource.method;
var Authorizations2 = StripeResource.extend({
  retrieve: stripeMethod6({
    method: "GET",
    fullPath: "/v1/issuing/authorizations/{authorization}"
  }),
  update: stripeMethod6({
    method: "POST",
    fullPath: "/v1/issuing/authorizations/{authorization}"
  }),
  list: stripeMethod6({
    method: "GET",
    fullPath: "/v1/issuing/authorizations",
    methodType: "list"
  }),
  approve: stripeMethod6({
    method: "POST",
    fullPath: "/v1/issuing/authorizations/{authorization}/approve"
  }),
  decline: stripeMethod6({
    method: "POST",
    fullPath: "/v1/issuing/authorizations/{authorization}/decline"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Tax/Calculations.js
init_performance2();
var stripeMethod7 = StripeResource.method;
var Calculations = StripeResource.extend({
  create: stripeMethod7({ method: "POST", fullPath: "/v1/tax/calculations" }),
  retrieve: stripeMethod7({
    method: "GET",
    fullPath: "/v1/tax/calculations/{calculation}"
  }),
  listLineItems: stripeMethod7({
    method: "GET",
    fullPath: "/v1/tax/calculations/{calculation}/line_items",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/Cardholders.js
init_performance2();
var stripeMethod8 = StripeResource.method;
var Cardholders = StripeResource.extend({
  create: stripeMethod8({ method: "POST", fullPath: "/v1/issuing/cardholders" }),
  retrieve: stripeMethod8({
    method: "GET",
    fullPath: "/v1/issuing/cardholders/{cardholder}"
  }),
  update: stripeMethod8({
    method: "POST",
    fullPath: "/v1/issuing/cardholders/{cardholder}"
  }),
  list: stripeMethod8({
    method: "GET",
    fullPath: "/v1/issuing/cardholders",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Issuing/Cards.js
init_performance2();
var stripeMethod9 = StripeResource.method;
var Cards = StripeResource.extend({
  deliverCard: stripeMethod9({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/cards/{card}/shipping/deliver"
  }),
  failCard: stripeMethod9({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/cards/{card}/shipping/fail"
  }),
  returnCard: stripeMethod9({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/cards/{card}/shipping/return"
  }),
  shipCard: stripeMethod9({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/cards/{card}/shipping/ship"
  }),
  submitCard: stripeMethod9({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/cards/{card}/shipping/submit"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/Cards.js
init_performance2();
var stripeMethod10 = StripeResource.method;
var Cards2 = StripeResource.extend({
  create: stripeMethod10({ method: "POST", fullPath: "/v1/issuing/cards" }),
  retrieve: stripeMethod10({ method: "GET", fullPath: "/v1/issuing/cards/{card}" }),
  update: stripeMethod10({ method: "POST", fullPath: "/v1/issuing/cards/{card}" }),
  list: stripeMethod10({
    method: "GET",
    fullPath: "/v1/issuing/cards",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/BillingPortal/Configurations.js
init_performance2();
var stripeMethod11 = StripeResource.method;
var Configurations = StripeResource.extend({
  create: stripeMethod11({
    method: "POST",
    fullPath: "/v1/billing_portal/configurations"
  }),
  retrieve: stripeMethod11({
    method: "GET",
    fullPath: "/v1/billing_portal/configurations/{configuration}"
  }),
  update: stripeMethod11({
    method: "POST",
    fullPath: "/v1/billing_portal/configurations/{configuration}"
  }),
  list: stripeMethod11({
    method: "GET",
    fullPath: "/v1/billing_portal/configurations",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Terminal/Configurations.js
init_performance2();
var stripeMethod12 = StripeResource.method;
var Configurations2 = StripeResource.extend({
  create: stripeMethod12({
    method: "POST",
    fullPath: "/v1/terminal/configurations"
  }),
  retrieve: stripeMethod12({
    method: "GET",
    fullPath: "/v1/terminal/configurations/{configuration}"
  }),
  update: stripeMethod12({
    method: "POST",
    fullPath: "/v1/terminal/configurations/{configuration}"
  }),
  list: stripeMethod12({
    method: "GET",
    fullPath: "/v1/terminal/configurations",
    methodType: "list"
  }),
  del: stripeMethod12({
    method: "DELETE",
    fullPath: "/v1/terminal/configurations/{configuration}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/ConfirmationTokens.js
init_performance2();
var stripeMethod13 = StripeResource.method;
var ConfirmationTokens = StripeResource.extend({
  create: stripeMethod13({
    method: "POST",
    fullPath: "/v1/test_helpers/confirmation_tokens"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Terminal/ConnectionTokens.js
init_performance2();
var stripeMethod14 = StripeResource.method;
var ConnectionTokens = StripeResource.extend({
  create: stripeMethod14({
    method: "POST",
    fullPath: "/v1/terminal/connection_tokens"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Billing/CreditBalanceSummary.js
init_performance2();
var stripeMethod15 = StripeResource.method;
var CreditBalanceSummary = StripeResource.extend({
  retrieve: stripeMethod15({
    method: "GET",
    fullPath: "/v1/billing/credit_balance_summary"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Billing/CreditBalanceTransactions.js
init_performance2();
var stripeMethod16 = StripeResource.method;
var CreditBalanceTransactions = StripeResource.extend({
  retrieve: stripeMethod16({
    method: "GET",
    fullPath: "/v1/billing/credit_balance_transactions/{id}"
  }),
  list: stripeMethod16({
    method: "GET",
    fullPath: "/v1/billing/credit_balance_transactions",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Billing/CreditGrants.js
init_performance2();
var stripeMethod17 = StripeResource.method;
var CreditGrants = StripeResource.extend({
  create: stripeMethod17({ method: "POST", fullPath: "/v1/billing/credit_grants" }),
  retrieve: stripeMethod17({
    method: "GET",
    fullPath: "/v1/billing/credit_grants/{id}"
  }),
  update: stripeMethod17({
    method: "POST",
    fullPath: "/v1/billing/credit_grants/{id}"
  }),
  list: stripeMethod17({
    method: "GET",
    fullPath: "/v1/billing/credit_grants",
    methodType: "list"
  }),
  expire: stripeMethod17({
    method: "POST",
    fullPath: "/v1/billing/credit_grants/{id}/expire"
  }),
  voidGrant: stripeMethod17({
    method: "POST",
    fullPath: "/v1/billing/credit_grants/{id}/void"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/CreditReversals.js
init_performance2();
var stripeMethod18 = StripeResource.method;
var CreditReversals = StripeResource.extend({
  create: stripeMethod18({
    method: "POST",
    fullPath: "/v1/treasury/credit_reversals"
  }),
  retrieve: stripeMethod18({
    method: "GET",
    fullPath: "/v1/treasury/credit_reversals/{credit_reversal}"
  }),
  list: stripeMethod18({
    method: "GET",
    fullPath: "/v1/treasury/credit_reversals",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Customers.js
init_performance2();
var stripeMethod19 = StripeResource.method;
var Customers = StripeResource.extend({
  fundCashBalance: stripeMethod19({
    method: "POST",
    fullPath: "/v1/test_helpers/customers/{customer}/fund_cash_balance"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/DebitReversals.js
init_performance2();
var stripeMethod20 = StripeResource.method;
var DebitReversals = StripeResource.extend({
  create: stripeMethod20({
    method: "POST",
    fullPath: "/v1/treasury/debit_reversals"
  }),
  retrieve: stripeMethod20({
    method: "GET",
    fullPath: "/v1/treasury/debit_reversals/{debit_reversal}"
  }),
  list: stripeMethod20({
    method: "GET",
    fullPath: "/v1/treasury/debit_reversals",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/Disputes.js
init_performance2();
var stripeMethod21 = StripeResource.method;
var Disputes = StripeResource.extend({
  create: stripeMethod21({ method: "POST", fullPath: "/v1/issuing/disputes" }),
  retrieve: stripeMethod21({
    method: "GET",
    fullPath: "/v1/issuing/disputes/{dispute}"
  }),
  update: stripeMethod21({
    method: "POST",
    fullPath: "/v1/issuing/disputes/{dispute}"
  }),
  list: stripeMethod21({
    method: "GET",
    fullPath: "/v1/issuing/disputes",
    methodType: "list"
  }),
  submit: stripeMethod21({
    method: "POST",
    fullPath: "/v1/issuing/disputes/{dispute}/submit"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Radar/EarlyFraudWarnings.js
init_performance2();
var stripeMethod22 = StripeResource.method;
var EarlyFraudWarnings = StripeResource.extend({
  retrieve: stripeMethod22({
    method: "GET",
    fullPath: "/v1/radar/early_fraud_warnings/{early_fraud_warning}"
  }),
  list: stripeMethod22({
    method: "GET",
    fullPath: "/v1/radar/early_fraud_warnings",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/V2/Core/EventDestinations.js
init_performance2();
var stripeMethod23 = StripeResource.method;
var EventDestinations = StripeResource.extend({
  create: stripeMethod23({
    method: "POST",
    fullPath: "/v2/core/event_destinations"
  }),
  retrieve: stripeMethod23({
    method: "GET",
    fullPath: "/v2/core/event_destinations/{id}"
  }),
  update: stripeMethod23({
    method: "POST",
    fullPath: "/v2/core/event_destinations/{id}"
  }),
  list: stripeMethod23({
    method: "GET",
    fullPath: "/v2/core/event_destinations",
    methodType: "list"
  }),
  del: stripeMethod23({
    method: "DELETE",
    fullPath: "/v2/core/event_destinations/{id}"
  }),
  disable: stripeMethod23({
    method: "POST",
    fullPath: "/v2/core/event_destinations/{id}/disable"
  }),
  enable: stripeMethod23({
    method: "POST",
    fullPath: "/v2/core/event_destinations/{id}/enable"
  }),
  ping: stripeMethod23({
    method: "POST",
    fullPath: "/v2/core/event_destinations/{id}/ping"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/V2/Core/Events.js
init_performance2();
var stripeMethod24 = StripeResource.method;
var Events = StripeResource.extend({
  retrieve(...args) {
    const transformResponseData = /* @__PURE__ */ __name((response) => {
      return this.addFetchRelatedObjectIfNeeded(response);
    }, "transformResponseData");
    return stripeMethod24({
      method: "GET",
      fullPath: "/v2/core/events/{id}",
      transformResponseData
    }).apply(this, args);
  },
  list(...args) {
    const transformResponseData = /* @__PURE__ */ __name((response) => {
      return Object.assign(Object.assign({}, response), { data: response.data.map(this.addFetchRelatedObjectIfNeeded.bind(this)) });
    }, "transformResponseData");
    return stripeMethod24({
      method: "GET",
      fullPath: "/v2/core/events",
      methodType: "list",
      transformResponseData
    }).apply(this, args);
  },
  /**
   * @private
   *
   * For internal use in stripe-node.
   *
   * @param pulledEvent The retrieved event object
   * @returns The retrieved event object with a fetchRelatedObject method,
   * if pulledEvent.related_object is valid (non-null and has a url)
   */
  addFetchRelatedObjectIfNeeded(pulledEvent) {
    if (!pulledEvent.related_object || !pulledEvent.related_object.url) {
      return pulledEvent;
    }
    return Object.assign(Object.assign({}, pulledEvent), { fetchRelatedObject: /* @__PURE__ */ __name(() => (
      // call stripeMethod with 'this' resource to fetch
      // the related object. 'this' is needed to construct
      // and send the request, but the method spec controls
      // the url endpoint and method, so it doesn't matter
      // that 'this' is an Events resource object here
      stripeMethod24({
        method: "GET",
        fullPath: pulledEvent.related_object.url
      }).apply(this, [
        {
          stripeAccount: pulledEvent.context
        }
      ])
    ), "fetchRelatedObject") });
  }
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Entitlements/Features.js
init_performance2();
var stripeMethod25 = StripeResource.method;
var Features = StripeResource.extend({
  create: stripeMethod25({ method: "POST", fullPath: "/v1/entitlements/features" }),
  retrieve: stripeMethod25({
    method: "GET",
    fullPath: "/v1/entitlements/features/{id}"
  }),
  update: stripeMethod25({
    method: "POST",
    fullPath: "/v1/entitlements/features/{id}"
  }),
  list: stripeMethod25({
    method: "GET",
    fullPath: "/v1/entitlements/features",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/FinancialAccounts.js
init_performance2();
var stripeMethod26 = StripeResource.method;
var FinancialAccounts = StripeResource.extend({
  create: stripeMethod26({
    method: "POST",
    fullPath: "/v1/treasury/financial_accounts"
  }),
  retrieve: stripeMethod26({
    method: "GET",
    fullPath: "/v1/treasury/financial_accounts/{financial_account}"
  }),
  update: stripeMethod26({
    method: "POST",
    fullPath: "/v1/treasury/financial_accounts/{financial_account}"
  }),
  list: stripeMethod26({
    method: "GET",
    fullPath: "/v1/treasury/financial_accounts",
    methodType: "list"
  }),
  close: stripeMethod26({
    method: "POST",
    fullPath: "/v1/treasury/financial_accounts/{financial_account}/close"
  }),
  retrieveFeatures: stripeMethod26({
    method: "GET",
    fullPath: "/v1/treasury/financial_accounts/{financial_account}/features"
  }),
  updateFeatures: stripeMethod26({
    method: "POST",
    fullPath: "/v1/treasury/financial_accounts/{financial_account}/features"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Treasury/InboundTransfers.js
init_performance2();
var stripeMethod27 = StripeResource.method;
var InboundTransfers = StripeResource.extend({
  fail: stripeMethod27({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/inbound_transfers/{id}/fail"
  }),
  returnInboundTransfer: stripeMethod27({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/inbound_transfers/{id}/return"
  }),
  succeed: stripeMethod27({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/inbound_transfers/{id}/succeed"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/InboundTransfers.js
init_performance2();
var stripeMethod28 = StripeResource.method;
var InboundTransfers2 = StripeResource.extend({
  create: stripeMethod28({
    method: "POST",
    fullPath: "/v1/treasury/inbound_transfers"
  }),
  retrieve: stripeMethod28({
    method: "GET",
    fullPath: "/v1/treasury/inbound_transfers/{id}"
  }),
  list: stripeMethod28({
    method: "GET",
    fullPath: "/v1/treasury/inbound_transfers",
    methodType: "list"
  }),
  cancel: stripeMethod28({
    method: "POST",
    fullPath: "/v1/treasury/inbound_transfers/{inbound_transfer}/cancel"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Terminal/Locations.js
init_performance2();
var stripeMethod29 = StripeResource.method;
var Locations = StripeResource.extend({
  create: stripeMethod29({ method: "POST", fullPath: "/v1/terminal/locations" }),
  retrieve: stripeMethod29({
    method: "GET",
    fullPath: "/v1/terminal/locations/{location}"
  }),
  update: stripeMethod29({
    method: "POST",
    fullPath: "/v1/terminal/locations/{location}"
  }),
  list: stripeMethod29({
    method: "GET",
    fullPath: "/v1/terminal/locations",
    methodType: "list"
  }),
  del: stripeMethod29({
    method: "DELETE",
    fullPath: "/v1/terminal/locations/{location}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Billing/MeterEventAdjustments.js
init_performance2();
var stripeMethod30 = StripeResource.method;
var MeterEventAdjustments = StripeResource.extend({
  create: stripeMethod30({
    method: "POST",
    fullPath: "/v1/billing/meter_event_adjustments"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/V2/Billing/MeterEventAdjustments.js
init_performance2();
var stripeMethod31 = StripeResource.method;
var MeterEventAdjustments2 = StripeResource.extend({
  create: stripeMethod31({
    method: "POST",
    fullPath: "/v2/billing/meter_event_adjustments"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/V2/Billing/MeterEventSession.js
init_performance2();
var stripeMethod32 = StripeResource.method;
var MeterEventSession = StripeResource.extend({
  create: stripeMethod32({
    method: "POST",
    fullPath: "/v2/billing/meter_event_session"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/V2/Billing/MeterEventStream.js
init_performance2();
var stripeMethod33 = StripeResource.method;
var MeterEventStream = StripeResource.extend({
  create: stripeMethod33({
    method: "POST",
    fullPath: "/v2/billing/meter_event_stream",
    host: "meter-events.stripe.com"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Billing/MeterEvents.js
init_performance2();
var stripeMethod34 = StripeResource.method;
var MeterEvents = StripeResource.extend({
  create: stripeMethod34({ method: "POST", fullPath: "/v1/billing/meter_events" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/V2/Billing/MeterEvents.js
init_performance2();
var stripeMethod35 = StripeResource.method;
var MeterEvents2 = StripeResource.extend({
  create: stripeMethod35({ method: "POST", fullPath: "/v2/billing/meter_events" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Billing/Meters.js
init_performance2();
var stripeMethod36 = StripeResource.method;
var Meters = StripeResource.extend({
  create: stripeMethod36({ method: "POST", fullPath: "/v1/billing/meters" }),
  retrieve: stripeMethod36({ method: "GET", fullPath: "/v1/billing/meters/{id}" }),
  update: stripeMethod36({ method: "POST", fullPath: "/v1/billing/meters/{id}" }),
  list: stripeMethod36({
    method: "GET",
    fullPath: "/v1/billing/meters",
    methodType: "list"
  }),
  deactivate: stripeMethod36({
    method: "POST",
    fullPath: "/v1/billing/meters/{id}/deactivate"
  }),
  listEventSummaries: stripeMethod36({
    method: "GET",
    fullPath: "/v1/billing/meters/{id}/event_summaries",
    methodType: "list"
  }),
  reactivate: stripeMethod36({
    method: "POST",
    fullPath: "/v1/billing/meters/{id}/reactivate"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Climate/Orders.js
init_performance2();
var stripeMethod37 = StripeResource.method;
var Orders = StripeResource.extend({
  create: stripeMethod37({ method: "POST", fullPath: "/v1/climate/orders" }),
  retrieve: stripeMethod37({
    method: "GET",
    fullPath: "/v1/climate/orders/{order}"
  }),
  update: stripeMethod37({
    method: "POST",
    fullPath: "/v1/climate/orders/{order}"
  }),
  list: stripeMethod37({
    method: "GET",
    fullPath: "/v1/climate/orders",
    methodType: "list"
  }),
  cancel: stripeMethod37({
    method: "POST",
    fullPath: "/v1/climate/orders/{order}/cancel"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Treasury/OutboundPayments.js
init_performance2();
var stripeMethod38 = StripeResource.method;
var OutboundPayments = StripeResource.extend({
  update: stripeMethod38({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_payments/{id}"
  }),
  fail: stripeMethod38({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_payments/{id}/fail"
  }),
  post: stripeMethod38({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_payments/{id}/post"
  }),
  returnOutboundPayment: stripeMethod38({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_payments/{id}/return"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/OutboundPayments.js
init_performance2();
var stripeMethod39 = StripeResource.method;
var OutboundPayments2 = StripeResource.extend({
  create: stripeMethod39({
    method: "POST",
    fullPath: "/v1/treasury/outbound_payments"
  }),
  retrieve: stripeMethod39({
    method: "GET",
    fullPath: "/v1/treasury/outbound_payments/{id}"
  }),
  list: stripeMethod39({
    method: "GET",
    fullPath: "/v1/treasury/outbound_payments",
    methodType: "list"
  }),
  cancel: stripeMethod39({
    method: "POST",
    fullPath: "/v1/treasury/outbound_payments/{id}/cancel"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Treasury/OutboundTransfers.js
init_performance2();
var stripeMethod40 = StripeResource.method;
var OutboundTransfers = StripeResource.extend({
  update: stripeMethod40({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_transfers/{outbound_transfer}"
  }),
  fail: stripeMethod40({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_transfers/{outbound_transfer}/fail"
  }),
  post: stripeMethod40({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_transfers/{outbound_transfer}/post"
  }),
  returnOutboundTransfer: stripeMethod40({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/outbound_transfers/{outbound_transfer}/return"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/OutboundTransfers.js
init_performance2();
var stripeMethod41 = StripeResource.method;
var OutboundTransfers2 = StripeResource.extend({
  create: stripeMethod41({
    method: "POST",
    fullPath: "/v1/treasury/outbound_transfers"
  }),
  retrieve: stripeMethod41({
    method: "GET",
    fullPath: "/v1/treasury/outbound_transfers/{outbound_transfer}"
  }),
  list: stripeMethod41({
    method: "GET",
    fullPath: "/v1/treasury/outbound_transfers",
    methodType: "list"
  }),
  cancel: stripeMethod41({
    method: "POST",
    fullPath: "/v1/treasury/outbound_transfers/{outbound_transfer}/cancel"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Issuing/PersonalizationDesigns.js
init_performance2();
var stripeMethod42 = StripeResource.method;
var PersonalizationDesigns = StripeResource.extend({
  activate: stripeMethod42({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/personalization_designs/{personalization_design}/activate"
  }),
  deactivate: stripeMethod42({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/personalization_designs/{personalization_design}/deactivate"
  }),
  reject: stripeMethod42({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/personalization_designs/{personalization_design}/reject"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/PersonalizationDesigns.js
init_performance2();
var stripeMethod43 = StripeResource.method;
var PersonalizationDesigns2 = StripeResource.extend({
  create: stripeMethod43({
    method: "POST",
    fullPath: "/v1/issuing/personalization_designs"
  }),
  retrieve: stripeMethod43({
    method: "GET",
    fullPath: "/v1/issuing/personalization_designs/{personalization_design}"
  }),
  update: stripeMethod43({
    method: "POST",
    fullPath: "/v1/issuing/personalization_designs/{personalization_design}"
  }),
  list: stripeMethod43({
    method: "GET",
    fullPath: "/v1/issuing/personalization_designs",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/PhysicalBundles.js
init_performance2();
var stripeMethod44 = StripeResource.method;
var PhysicalBundles = StripeResource.extend({
  retrieve: stripeMethod44({
    method: "GET",
    fullPath: "/v1/issuing/physical_bundles/{physical_bundle}"
  }),
  list: stripeMethod44({
    method: "GET",
    fullPath: "/v1/issuing/physical_bundles",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Climate/Products.js
init_performance2();
var stripeMethod45 = StripeResource.method;
var Products = StripeResource.extend({
  retrieve: stripeMethod45({
    method: "GET",
    fullPath: "/v1/climate/products/{product}"
  }),
  list: stripeMethod45({
    method: "GET",
    fullPath: "/v1/climate/products",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Terminal/Readers.js
init_performance2();
var stripeMethod46 = StripeResource.method;
var Readers = StripeResource.extend({
  presentPaymentMethod: stripeMethod46({
    method: "POST",
    fullPath: "/v1/test_helpers/terminal/readers/{reader}/present_payment_method"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Terminal/Readers.js
init_performance2();
var stripeMethod47 = StripeResource.method;
var Readers2 = StripeResource.extend({
  create: stripeMethod47({ method: "POST", fullPath: "/v1/terminal/readers" }),
  retrieve: stripeMethod47({
    method: "GET",
    fullPath: "/v1/terminal/readers/{reader}"
  }),
  update: stripeMethod47({
    method: "POST",
    fullPath: "/v1/terminal/readers/{reader}"
  }),
  list: stripeMethod47({
    method: "GET",
    fullPath: "/v1/terminal/readers",
    methodType: "list"
  }),
  del: stripeMethod47({
    method: "DELETE",
    fullPath: "/v1/terminal/readers/{reader}"
  }),
  cancelAction: stripeMethod47({
    method: "POST",
    fullPath: "/v1/terminal/readers/{reader}/cancel_action"
  }),
  processPaymentIntent: stripeMethod47({
    method: "POST",
    fullPath: "/v1/terminal/readers/{reader}/process_payment_intent"
  }),
  processSetupIntent: stripeMethod47({
    method: "POST",
    fullPath: "/v1/terminal/readers/{reader}/process_setup_intent"
  }),
  refundPayment: stripeMethod47({
    method: "POST",
    fullPath: "/v1/terminal/readers/{reader}/refund_payment"
  }),
  setReaderDisplay: stripeMethod47({
    method: "POST",
    fullPath: "/v1/terminal/readers/{reader}/set_reader_display"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Treasury/ReceivedCredits.js
init_performance2();
var stripeMethod48 = StripeResource.method;
var ReceivedCredits = StripeResource.extend({
  create: stripeMethod48({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/received_credits"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/ReceivedCredits.js
init_performance2();
var stripeMethod49 = StripeResource.method;
var ReceivedCredits2 = StripeResource.extend({
  retrieve: stripeMethod49({
    method: "GET",
    fullPath: "/v1/treasury/received_credits/{id}"
  }),
  list: stripeMethod49({
    method: "GET",
    fullPath: "/v1/treasury/received_credits",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Treasury/ReceivedDebits.js
init_performance2();
var stripeMethod50 = StripeResource.method;
var ReceivedDebits = StripeResource.extend({
  create: stripeMethod50({
    method: "POST",
    fullPath: "/v1/test_helpers/treasury/received_debits"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/ReceivedDebits.js
init_performance2();
var stripeMethod51 = StripeResource.method;
var ReceivedDebits2 = StripeResource.extend({
  retrieve: stripeMethod51({
    method: "GET",
    fullPath: "/v1/treasury/received_debits/{id}"
  }),
  list: stripeMethod51({
    method: "GET",
    fullPath: "/v1/treasury/received_debits",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Refunds.js
init_performance2();
var stripeMethod52 = StripeResource.method;
var Refunds = StripeResource.extend({
  expire: stripeMethod52({
    method: "POST",
    fullPath: "/v1/test_helpers/refunds/{refund}/expire"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Tax/Registrations.js
init_performance2();
var stripeMethod53 = StripeResource.method;
var Registrations = StripeResource.extend({
  create: stripeMethod53({ method: "POST", fullPath: "/v1/tax/registrations" }),
  retrieve: stripeMethod53({
    method: "GET",
    fullPath: "/v1/tax/registrations/{id}"
  }),
  update: stripeMethod53({
    method: "POST",
    fullPath: "/v1/tax/registrations/{id}"
  }),
  list: stripeMethod53({
    method: "GET",
    fullPath: "/v1/tax/registrations",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Reporting/ReportRuns.js
init_performance2();
var stripeMethod54 = StripeResource.method;
var ReportRuns = StripeResource.extend({
  create: stripeMethod54({ method: "POST", fullPath: "/v1/reporting/report_runs" }),
  retrieve: stripeMethod54({
    method: "GET",
    fullPath: "/v1/reporting/report_runs/{report_run}"
  }),
  list: stripeMethod54({
    method: "GET",
    fullPath: "/v1/reporting/report_runs",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Reporting/ReportTypes.js
init_performance2();
var stripeMethod55 = StripeResource.method;
var ReportTypes = StripeResource.extend({
  retrieve: stripeMethod55({
    method: "GET",
    fullPath: "/v1/reporting/report_types/{report_type}"
  }),
  list: stripeMethod55({
    method: "GET",
    fullPath: "/v1/reporting/report_types",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Forwarding/Requests.js
init_performance2();
var stripeMethod56 = StripeResource.method;
var Requests = StripeResource.extend({
  create: stripeMethod56({ method: "POST", fullPath: "/v1/forwarding/requests" }),
  retrieve: stripeMethod56({
    method: "GET",
    fullPath: "/v1/forwarding/requests/{id}"
  }),
  list: stripeMethod56({
    method: "GET",
    fullPath: "/v1/forwarding/requests",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Sigma/ScheduledQueryRuns.js
init_performance2();
var stripeMethod57 = StripeResource.method;
var ScheduledQueryRuns = StripeResource.extend({
  retrieve: stripeMethod57({
    method: "GET",
    fullPath: "/v1/sigma/scheduled_query_runs/{scheduled_query_run}"
  }),
  list: stripeMethod57({
    method: "GET",
    fullPath: "/v1/sigma/scheduled_query_runs",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Apps/Secrets.js
init_performance2();
var stripeMethod58 = StripeResource.method;
var Secrets = StripeResource.extend({
  create: stripeMethod58({ method: "POST", fullPath: "/v1/apps/secrets" }),
  list: stripeMethod58({
    method: "GET",
    fullPath: "/v1/apps/secrets",
    methodType: "list"
  }),
  deleteWhere: stripeMethod58({
    method: "POST",
    fullPath: "/v1/apps/secrets/delete"
  }),
  find: stripeMethod58({ method: "GET", fullPath: "/v1/apps/secrets/find" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/BillingPortal/Sessions.js
init_performance2();
var stripeMethod59 = StripeResource.method;
var Sessions = StripeResource.extend({
  create: stripeMethod59({
    method: "POST",
    fullPath: "/v1/billing_portal/sessions"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Checkout/Sessions.js
init_performance2();
var stripeMethod60 = StripeResource.method;
var Sessions2 = StripeResource.extend({
  create: stripeMethod60({ method: "POST", fullPath: "/v1/checkout/sessions" }),
  retrieve: stripeMethod60({
    method: "GET",
    fullPath: "/v1/checkout/sessions/{session}"
  }),
  update: stripeMethod60({
    method: "POST",
    fullPath: "/v1/checkout/sessions/{session}"
  }),
  list: stripeMethod60({
    method: "GET",
    fullPath: "/v1/checkout/sessions",
    methodType: "list"
  }),
  expire: stripeMethod60({
    method: "POST",
    fullPath: "/v1/checkout/sessions/{session}/expire"
  }),
  listLineItems: stripeMethod60({
    method: "GET",
    fullPath: "/v1/checkout/sessions/{session}/line_items",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/FinancialConnections/Sessions.js
init_performance2();
var stripeMethod61 = StripeResource.method;
var Sessions3 = StripeResource.extend({
  create: stripeMethod61({
    method: "POST",
    fullPath: "/v1/financial_connections/sessions"
  }),
  retrieve: stripeMethod61({
    method: "GET",
    fullPath: "/v1/financial_connections/sessions/{session}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Tax/Settings.js
init_performance2();
var stripeMethod62 = StripeResource.method;
var Settings = StripeResource.extend({
  retrieve: stripeMethod62({ method: "GET", fullPath: "/v1/tax/settings" }),
  update: stripeMethod62({ method: "POST", fullPath: "/v1/tax/settings" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Climate/Suppliers.js
init_performance2();
var stripeMethod63 = StripeResource.method;
var Suppliers = StripeResource.extend({
  retrieve: stripeMethod63({
    method: "GET",
    fullPath: "/v1/climate/suppliers/{supplier}"
  }),
  list: stripeMethod63({
    method: "GET",
    fullPath: "/v1/climate/suppliers",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/TestClocks.js
init_performance2();
var stripeMethod64 = StripeResource.method;
var TestClocks = StripeResource.extend({
  create: stripeMethod64({
    method: "POST",
    fullPath: "/v1/test_helpers/test_clocks"
  }),
  retrieve: stripeMethod64({
    method: "GET",
    fullPath: "/v1/test_helpers/test_clocks/{test_clock}"
  }),
  list: stripeMethod64({
    method: "GET",
    fullPath: "/v1/test_helpers/test_clocks",
    methodType: "list"
  }),
  del: stripeMethod64({
    method: "DELETE",
    fullPath: "/v1/test_helpers/test_clocks/{test_clock}"
  }),
  advance: stripeMethod64({
    method: "POST",
    fullPath: "/v1/test_helpers/test_clocks/{test_clock}/advance"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/Tokens.js
init_performance2();
var stripeMethod65 = StripeResource.method;
var Tokens = StripeResource.extend({
  retrieve: stripeMethod65({
    method: "GET",
    fullPath: "/v1/issuing/tokens/{token}"
  }),
  update: stripeMethod65({
    method: "POST",
    fullPath: "/v1/issuing/tokens/{token}"
  }),
  list: stripeMethod65({
    method: "GET",
    fullPath: "/v1/issuing/tokens",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/TransactionEntries.js
init_performance2();
var stripeMethod66 = StripeResource.method;
var TransactionEntries = StripeResource.extend({
  retrieve: stripeMethod66({
    method: "GET",
    fullPath: "/v1/treasury/transaction_entries/{id}"
  }),
  list: stripeMethod66({
    method: "GET",
    fullPath: "/v1/treasury/transaction_entries",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TestHelpers/Issuing/Transactions.js
init_performance2();
var stripeMethod67 = StripeResource.method;
var Transactions = StripeResource.extend({
  createForceCapture: stripeMethod67({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/transactions/create_force_capture"
  }),
  createUnlinkedRefund: stripeMethod67({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/transactions/create_unlinked_refund"
  }),
  refund: stripeMethod67({
    method: "POST",
    fullPath: "/v1/test_helpers/issuing/transactions/{transaction}/refund"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/FinancialConnections/Transactions.js
init_performance2();
var stripeMethod68 = StripeResource.method;
var Transactions2 = StripeResource.extend({
  retrieve: stripeMethod68({
    method: "GET",
    fullPath: "/v1/financial_connections/transactions/{transaction}"
  }),
  list: stripeMethod68({
    method: "GET",
    fullPath: "/v1/financial_connections/transactions",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Issuing/Transactions.js
init_performance2();
var stripeMethod69 = StripeResource.method;
var Transactions3 = StripeResource.extend({
  retrieve: stripeMethod69({
    method: "GET",
    fullPath: "/v1/issuing/transactions/{transaction}"
  }),
  update: stripeMethod69({
    method: "POST",
    fullPath: "/v1/issuing/transactions/{transaction}"
  }),
  list: stripeMethod69({
    method: "GET",
    fullPath: "/v1/issuing/transactions",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Tax/Transactions.js
init_performance2();
var stripeMethod70 = StripeResource.method;
var Transactions4 = StripeResource.extend({
  retrieve: stripeMethod70({
    method: "GET",
    fullPath: "/v1/tax/transactions/{transaction}"
  }),
  createFromCalculation: stripeMethod70({
    method: "POST",
    fullPath: "/v1/tax/transactions/create_from_calculation"
  }),
  createReversal: stripeMethod70({
    method: "POST",
    fullPath: "/v1/tax/transactions/create_reversal"
  }),
  listLineItems: stripeMethod70({
    method: "GET",
    fullPath: "/v1/tax/transactions/{transaction}/line_items",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Treasury/Transactions.js
init_performance2();
var stripeMethod71 = StripeResource.method;
var Transactions5 = StripeResource.extend({
  retrieve: stripeMethod71({
    method: "GET",
    fullPath: "/v1/treasury/transactions/{id}"
  }),
  list: stripeMethod71({
    method: "GET",
    fullPath: "/v1/treasury/transactions",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Radar/ValueListItems.js
init_performance2();
var stripeMethod72 = StripeResource.method;
var ValueListItems = StripeResource.extend({
  create: stripeMethod72({
    method: "POST",
    fullPath: "/v1/radar/value_list_items"
  }),
  retrieve: stripeMethod72({
    method: "GET",
    fullPath: "/v1/radar/value_list_items/{item}"
  }),
  list: stripeMethod72({
    method: "GET",
    fullPath: "/v1/radar/value_list_items",
    methodType: "list"
  }),
  del: stripeMethod72({
    method: "DELETE",
    fullPath: "/v1/radar/value_list_items/{item}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Radar/ValueLists.js
init_performance2();
var stripeMethod73 = StripeResource.method;
var ValueLists = StripeResource.extend({
  create: stripeMethod73({ method: "POST", fullPath: "/v1/radar/value_lists" }),
  retrieve: stripeMethod73({
    method: "GET",
    fullPath: "/v1/radar/value_lists/{value_list}"
  }),
  update: stripeMethod73({
    method: "POST",
    fullPath: "/v1/radar/value_lists/{value_list}"
  }),
  list: stripeMethod73({
    method: "GET",
    fullPath: "/v1/radar/value_lists",
    methodType: "list"
  }),
  del: stripeMethod73({
    method: "DELETE",
    fullPath: "/v1/radar/value_lists/{value_list}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Identity/VerificationReports.js
init_performance2();
var stripeMethod74 = StripeResource.method;
var VerificationReports = StripeResource.extend({
  retrieve: stripeMethod74({
    method: "GET",
    fullPath: "/v1/identity/verification_reports/{report}"
  }),
  list: stripeMethod74({
    method: "GET",
    fullPath: "/v1/identity/verification_reports",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Identity/VerificationSessions.js
init_performance2();
var stripeMethod75 = StripeResource.method;
var VerificationSessions = StripeResource.extend({
  create: stripeMethod75({
    method: "POST",
    fullPath: "/v1/identity/verification_sessions"
  }),
  retrieve: stripeMethod75({
    method: "GET",
    fullPath: "/v1/identity/verification_sessions/{session}"
  }),
  update: stripeMethod75({
    method: "POST",
    fullPath: "/v1/identity/verification_sessions/{session}"
  }),
  list: stripeMethod75({
    method: "GET",
    fullPath: "/v1/identity/verification_sessions",
    methodType: "list"
  }),
  cancel: stripeMethod75({
    method: "POST",
    fullPath: "/v1/identity/verification_sessions/{session}/cancel"
  }),
  redact: stripeMethod75({
    method: "POST",
    fullPath: "/v1/identity/verification_sessions/{session}/redact"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Accounts.js
init_performance2();
var stripeMethod76 = StripeResource.method;
var Accounts2 = StripeResource.extend({
  create: stripeMethod76({ method: "POST", fullPath: "/v1/accounts" }),
  retrieve(id, ...args) {
    if (typeof id === "string") {
      return stripeMethod76({
        method: "GET",
        fullPath: "/v1/accounts/{id}"
      }).apply(this, [id, ...args]);
    } else {
      if (id === null || id === void 0) {
        [].shift.apply([id, ...args]);
      }
      return stripeMethod76({
        method: "GET",
        fullPath: "/v1/account"
      }).apply(this, [id, ...args]);
    }
  },
  update: stripeMethod76({ method: "POST", fullPath: "/v1/accounts/{account}" }),
  list: stripeMethod76({
    method: "GET",
    fullPath: "/v1/accounts",
    methodType: "list"
  }),
  del: stripeMethod76({ method: "DELETE", fullPath: "/v1/accounts/{account}" }),
  createExternalAccount: stripeMethod76({
    method: "POST",
    fullPath: "/v1/accounts/{account}/external_accounts"
  }),
  createLoginLink: stripeMethod76({
    method: "POST",
    fullPath: "/v1/accounts/{account}/login_links"
  }),
  createPerson: stripeMethod76({
    method: "POST",
    fullPath: "/v1/accounts/{account}/persons"
  }),
  deleteExternalAccount: stripeMethod76({
    method: "DELETE",
    fullPath: "/v1/accounts/{account}/external_accounts/{id}"
  }),
  deletePerson: stripeMethod76({
    method: "DELETE",
    fullPath: "/v1/accounts/{account}/persons/{person}"
  }),
  listCapabilities: stripeMethod76({
    method: "GET",
    fullPath: "/v1/accounts/{account}/capabilities",
    methodType: "list"
  }),
  listExternalAccounts: stripeMethod76({
    method: "GET",
    fullPath: "/v1/accounts/{account}/external_accounts",
    methodType: "list"
  }),
  listPersons: stripeMethod76({
    method: "GET",
    fullPath: "/v1/accounts/{account}/persons",
    methodType: "list"
  }),
  reject: stripeMethod76({
    method: "POST",
    fullPath: "/v1/accounts/{account}/reject"
  }),
  retrieveCurrent: stripeMethod76({ method: "GET", fullPath: "/v1/account" }),
  retrieveCapability: stripeMethod76({
    method: "GET",
    fullPath: "/v1/accounts/{account}/capabilities/{capability}"
  }),
  retrieveExternalAccount: stripeMethod76({
    method: "GET",
    fullPath: "/v1/accounts/{account}/external_accounts/{id}"
  }),
  retrievePerson: stripeMethod76({
    method: "GET",
    fullPath: "/v1/accounts/{account}/persons/{person}"
  }),
  updateCapability: stripeMethod76({
    method: "POST",
    fullPath: "/v1/accounts/{account}/capabilities/{capability}"
  }),
  updateExternalAccount: stripeMethod76({
    method: "POST",
    fullPath: "/v1/accounts/{account}/external_accounts/{id}"
  }),
  updatePerson: stripeMethod76({
    method: "POST",
    fullPath: "/v1/accounts/{account}/persons/{person}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/AccountLinks.js
init_performance2();
var stripeMethod77 = StripeResource.method;
var AccountLinks = StripeResource.extend({
  create: stripeMethod77({ method: "POST", fullPath: "/v1/account_links" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/AccountSessions.js
init_performance2();
var stripeMethod78 = StripeResource.method;
var AccountSessions = StripeResource.extend({
  create: stripeMethod78({ method: "POST", fullPath: "/v1/account_sessions" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/ApplePayDomains.js
init_performance2();
var stripeMethod79 = StripeResource.method;
var ApplePayDomains = StripeResource.extend({
  create: stripeMethod79({ method: "POST", fullPath: "/v1/apple_pay/domains" }),
  retrieve: stripeMethod79({
    method: "GET",
    fullPath: "/v1/apple_pay/domains/{domain}"
  }),
  list: stripeMethod79({
    method: "GET",
    fullPath: "/v1/apple_pay/domains",
    methodType: "list"
  }),
  del: stripeMethod79({
    method: "DELETE",
    fullPath: "/v1/apple_pay/domains/{domain}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/ApplicationFees.js
init_performance2();
var stripeMethod80 = StripeResource.method;
var ApplicationFees = StripeResource.extend({
  retrieve: stripeMethod80({
    method: "GET",
    fullPath: "/v1/application_fees/{id}"
  }),
  list: stripeMethod80({
    method: "GET",
    fullPath: "/v1/application_fees",
    methodType: "list"
  }),
  createRefund: stripeMethod80({
    method: "POST",
    fullPath: "/v1/application_fees/{id}/refunds"
  }),
  listRefunds: stripeMethod80({
    method: "GET",
    fullPath: "/v1/application_fees/{id}/refunds",
    methodType: "list"
  }),
  retrieveRefund: stripeMethod80({
    method: "GET",
    fullPath: "/v1/application_fees/{fee}/refunds/{id}"
  }),
  updateRefund: stripeMethod80({
    method: "POST",
    fullPath: "/v1/application_fees/{fee}/refunds/{id}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Balance.js
init_performance2();
var stripeMethod81 = StripeResource.method;
var Balance = StripeResource.extend({
  retrieve: stripeMethod81({ method: "GET", fullPath: "/v1/balance" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/BalanceTransactions.js
init_performance2();
var stripeMethod82 = StripeResource.method;
var BalanceTransactions = StripeResource.extend({
  retrieve: stripeMethod82({
    method: "GET",
    fullPath: "/v1/balance_transactions/{id}"
  }),
  list: stripeMethod82({
    method: "GET",
    fullPath: "/v1/balance_transactions",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Charges.js
init_performance2();
var stripeMethod83 = StripeResource.method;
var Charges = StripeResource.extend({
  create: stripeMethod83({ method: "POST", fullPath: "/v1/charges" }),
  retrieve: stripeMethod83({ method: "GET", fullPath: "/v1/charges/{charge}" }),
  update: stripeMethod83({ method: "POST", fullPath: "/v1/charges/{charge}" }),
  list: stripeMethod83({
    method: "GET",
    fullPath: "/v1/charges",
    methodType: "list"
  }),
  capture: stripeMethod83({
    method: "POST",
    fullPath: "/v1/charges/{charge}/capture"
  }),
  search: stripeMethod83({
    method: "GET",
    fullPath: "/v1/charges/search",
    methodType: "search"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/ConfirmationTokens.js
init_performance2();
var stripeMethod84 = StripeResource.method;
var ConfirmationTokens2 = StripeResource.extend({
  retrieve: stripeMethod84({
    method: "GET",
    fullPath: "/v1/confirmation_tokens/{confirmation_token}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/CountrySpecs.js
init_performance2();
var stripeMethod85 = StripeResource.method;
var CountrySpecs = StripeResource.extend({
  retrieve: stripeMethod85({
    method: "GET",
    fullPath: "/v1/country_specs/{country}"
  }),
  list: stripeMethod85({
    method: "GET",
    fullPath: "/v1/country_specs",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Coupons.js
init_performance2();
var stripeMethod86 = StripeResource.method;
var Coupons = StripeResource.extend({
  create: stripeMethod86({ method: "POST", fullPath: "/v1/coupons" }),
  retrieve: stripeMethod86({ method: "GET", fullPath: "/v1/coupons/{coupon}" }),
  update: stripeMethod86({ method: "POST", fullPath: "/v1/coupons/{coupon}" }),
  list: stripeMethod86({
    method: "GET",
    fullPath: "/v1/coupons",
    methodType: "list"
  }),
  del: stripeMethod86({ method: "DELETE", fullPath: "/v1/coupons/{coupon}" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/CreditNotes.js
init_performance2();
var stripeMethod87 = StripeResource.method;
var CreditNotes = StripeResource.extend({
  create: stripeMethod87({ method: "POST", fullPath: "/v1/credit_notes" }),
  retrieve: stripeMethod87({ method: "GET", fullPath: "/v1/credit_notes/{id}" }),
  update: stripeMethod87({ method: "POST", fullPath: "/v1/credit_notes/{id}" }),
  list: stripeMethod87({
    method: "GET",
    fullPath: "/v1/credit_notes",
    methodType: "list"
  }),
  listLineItems: stripeMethod87({
    method: "GET",
    fullPath: "/v1/credit_notes/{credit_note}/lines",
    methodType: "list"
  }),
  listPreviewLineItems: stripeMethod87({
    method: "GET",
    fullPath: "/v1/credit_notes/preview/lines",
    methodType: "list"
  }),
  preview: stripeMethod87({ method: "GET", fullPath: "/v1/credit_notes/preview" }),
  voidCreditNote: stripeMethod87({
    method: "POST",
    fullPath: "/v1/credit_notes/{id}/void"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/CustomerSessions.js
init_performance2();
var stripeMethod88 = StripeResource.method;
var CustomerSessions = StripeResource.extend({
  create: stripeMethod88({ method: "POST", fullPath: "/v1/customer_sessions" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Customers.js
init_performance2();
var stripeMethod89 = StripeResource.method;
var Customers2 = StripeResource.extend({
  create: stripeMethod89({ method: "POST", fullPath: "/v1/customers" }),
  retrieve: stripeMethod89({ method: "GET", fullPath: "/v1/customers/{customer}" }),
  update: stripeMethod89({ method: "POST", fullPath: "/v1/customers/{customer}" }),
  list: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers",
    methodType: "list"
  }),
  del: stripeMethod89({ method: "DELETE", fullPath: "/v1/customers/{customer}" }),
  createBalanceTransaction: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/balance_transactions"
  }),
  createFundingInstructions: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/funding_instructions"
  }),
  createSource: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/sources"
  }),
  createTaxId: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/tax_ids"
  }),
  deleteDiscount: stripeMethod89({
    method: "DELETE",
    fullPath: "/v1/customers/{customer}/discount"
  }),
  deleteSource: stripeMethod89({
    method: "DELETE",
    fullPath: "/v1/customers/{customer}/sources/{id}"
  }),
  deleteTaxId: stripeMethod89({
    method: "DELETE",
    fullPath: "/v1/customers/{customer}/tax_ids/{id}"
  }),
  listBalanceTransactions: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/balance_transactions",
    methodType: "list"
  }),
  listCashBalanceTransactions: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/cash_balance_transactions",
    methodType: "list"
  }),
  listPaymentMethods: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/payment_methods",
    methodType: "list"
  }),
  listSources: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/sources",
    methodType: "list"
  }),
  listTaxIds: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/tax_ids",
    methodType: "list"
  }),
  retrieveBalanceTransaction: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/balance_transactions/{transaction}"
  }),
  retrieveCashBalance: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/cash_balance"
  }),
  retrieveCashBalanceTransaction: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/cash_balance_transactions/{transaction}"
  }),
  retrievePaymentMethod: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/payment_methods/{payment_method}"
  }),
  retrieveSource: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/sources/{id}"
  }),
  retrieveTaxId: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/{customer}/tax_ids/{id}"
  }),
  search: stripeMethod89({
    method: "GET",
    fullPath: "/v1/customers/search",
    methodType: "search"
  }),
  updateBalanceTransaction: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/balance_transactions/{transaction}"
  }),
  updateCashBalance: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/cash_balance"
  }),
  updateSource: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/sources/{id}"
  }),
  verifySource: stripeMethod89({
    method: "POST",
    fullPath: "/v1/customers/{customer}/sources/{id}/verify"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Disputes.js
init_performance2();
var stripeMethod90 = StripeResource.method;
var Disputes2 = StripeResource.extend({
  retrieve: stripeMethod90({ method: "GET", fullPath: "/v1/disputes/{dispute}" }),
  update: stripeMethod90({ method: "POST", fullPath: "/v1/disputes/{dispute}" }),
  list: stripeMethod90({
    method: "GET",
    fullPath: "/v1/disputes",
    methodType: "list"
  }),
  close: stripeMethod90({
    method: "POST",
    fullPath: "/v1/disputes/{dispute}/close"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/EphemeralKeys.js
init_performance2();
var stripeMethod91 = StripeResource.method;
var EphemeralKeys = StripeResource.extend({
  create: stripeMethod91({
    method: "POST",
    fullPath: "/v1/ephemeral_keys",
    validator: /* @__PURE__ */ __name((data, options) => {
      if (!options.headers || !options.headers["Stripe-Version"]) {
        throw new Error("Passing apiVersion in a separate options hash is required to create an ephemeral key. See https://stripe.com/docs/api/versioning?lang=node");
      }
    }, "validator")
  }),
  del: stripeMethod91({ method: "DELETE", fullPath: "/v1/ephemeral_keys/{key}" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Events.js
init_performance2();
var stripeMethod92 = StripeResource.method;
var Events2 = StripeResource.extend({
  retrieve: stripeMethod92({ method: "GET", fullPath: "/v1/events/{id}" }),
  list: stripeMethod92({
    method: "GET",
    fullPath: "/v1/events",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/ExchangeRates.js
init_performance2();
var stripeMethod93 = StripeResource.method;
var ExchangeRates = StripeResource.extend({
  retrieve: stripeMethod93({
    method: "GET",
    fullPath: "/v1/exchange_rates/{rate_id}"
  }),
  list: stripeMethod93({
    method: "GET",
    fullPath: "/v1/exchange_rates",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/FileLinks.js
init_performance2();
var stripeMethod94 = StripeResource.method;
var FileLinks = StripeResource.extend({
  create: stripeMethod94({ method: "POST", fullPath: "/v1/file_links" }),
  retrieve: stripeMethod94({ method: "GET", fullPath: "/v1/file_links/{link}" }),
  update: stripeMethod94({ method: "POST", fullPath: "/v1/file_links/{link}" }),
  list: stripeMethod94({
    method: "GET",
    fullPath: "/v1/file_links",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Files.js
init_performance2();

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/multipart.js
init_performance2();
var multipartDataGenerator = /* @__PURE__ */ __name((method, data, headers) => {
  const segno = (Math.round(Math.random() * 1e16) + Math.round(Math.random() * 1e16)).toString();
  headers["Content-Type"] = `multipart/form-data; boundary=${segno}`;
  const textEncoder = new TextEncoder();
  let buffer = new Uint8Array(0);
  const endBuffer = textEncoder.encode("\r\n");
  function push(l) {
    const prevBuffer = buffer;
    const newBuffer = l instanceof Uint8Array ? l : new Uint8Array(textEncoder.encode(l));
    buffer = new Uint8Array(prevBuffer.length + newBuffer.length + 2);
    buffer.set(prevBuffer);
    buffer.set(newBuffer, prevBuffer.length);
    buffer.set(endBuffer, buffer.length - 2);
  }
  __name(push, "push");
  function q(s) {
    return `"${s.replace(/"|"/g, "%22").replace(/\r\n|\r|\n/g, " ")}"`;
  }
  __name(q, "q");
  const flattenedData = flattenAndStringify(data);
  for (const k in flattenedData) {
    if (!Object.prototype.hasOwnProperty.call(flattenedData, k)) {
      continue;
    }
    const v = flattenedData[k];
    push(`--${segno}`);
    if (Object.prototype.hasOwnProperty.call(v, "data")) {
      const typedEntry = v;
      push(`Content-Disposition: form-data; name=${q(k)}; filename=${q(typedEntry.name || "blob")}`);
      push(`Content-Type: ${typedEntry.type || "application/octet-stream"}`);
      push("");
      push(typedEntry.data);
    } else {
      push(`Content-Disposition: form-data; name=${q(k)}`);
      push("");
      push(v);
    }
  }
  push(`--${segno}--`);
  return buffer;
}, "multipartDataGenerator");
function multipartRequestDataProcessor(method, data, headers, callback) {
  data = data || {};
  if (method !== "POST") {
    return callback(null, queryStringifyRequestData(data));
  }
  this._stripe._platformFunctions.tryBufferData(data).then((bufferedData) => {
    const buffer = multipartDataGenerator(method, bufferedData, headers);
    return callback(null, buffer);
  }).catch((err) => callback(err, null));
}
__name(multipartRequestDataProcessor, "multipartRequestDataProcessor");

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Files.js
var stripeMethod95 = StripeResource.method;
var Files = StripeResource.extend({
  create: stripeMethod95({
    method: "POST",
    fullPath: "/v1/files",
    headers: {
      "Content-Type": "multipart/form-data"
    },
    host: "files.stripe.com"
  }),
  retrieve: stripeMethod95({ method: "GET", fullPath: "/v1/files/{file}" }),
  list: stripeMethod95({
    method: "GET",
    fullPath: "/v1/files",
    methodType: "list"
  }),
  requestDataProcessor: multipartRequestDataProcessor
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/InvoiceItems.js
init_performance2();
var stripeMethod96 = StripeResource.method;
var InvoiceItems = StripeResource.extend({
  create: stripeMethod96({ method: "POST", fullPath: "/v1/invoiceitems" }),
  retrieve: stripeMethod96({
    method: "GET",
    fullPath: "/v1/invoiceitems/{invoiceitem}"
  }),
  update: stripeMethod96({
    method: "POST",
    fullPath: "/v1/invoiceitems/{invoiceitem}"
  }),
  list: stripeMethod96({
    method: "GET",
    fullPath: "/v1/invoiceitems",
    methodType: "list"
  }),
  del: stripeMethod96({
    method: "DELETE",
    fullPath: "/v1/invoiceitems/{invoiceitem}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/InvoiceRenderingTemplates.js
init_performance2();
var stripeMethod97 = StripeResource.method;
var InvoiceRenderingTemplates = StripeResource.extend({
  retrieve: stripeMethod97({
    method: "GET",
    fullPath: "/v1/invoice_rendering_templates/{template}"
  }),
  list: stripeMethod97({
    method: "GET",
    fullPath: "/v1/invoice_rendering_templates",
    methodType: "list"
  }),
  archive: stripeMethod97({
    method: "POST",
    fullPath: "/v1/invoice_rendering_templates/{template}/archive"
  }),
  unarchive: stripeMethod97({
    method: "POST",
    fullPath: "/v1/invoice_rendering_templates/{template}/unarchive"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Invoices.js
init_performance2();
var stripeMethod98 = StripeResource.method;
var Invoices = StripeResource.extend({
  create: stripeMethod98({ method: "POST", fullPath: "/v1/invoices" }),
  retrieve: stripeMethod98({ method: "GET", fullPath: "/v1/invoices/{invoice}" }),
  update: stripeMethod98({ method: "POST", fullPath: "/v1/invoices/{invoice}" }),
  list: stripeMethod98({
    method: "GET",
    fullPath: "/v1/invoices",
    methodType: "list"
  }),
  del: stripeMethod98({ method: "DELETE", fullPath: "/v1/invoices/{invoice}" }),
  addLines: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/add_lines"
  }),
  createPreview: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/create_preview"
  }),
  finalizeInvoice: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/finalize"
  }),
  listLineItems: stripeMethod98({
    method: "GET",
    fullPath: "/v1/invoices/{invoice}/lines",
    methodType: "list"
  }),
  listUpcomingLines: stripeMethod98({
    method: "GET",
    fullPath: "/v1/invoices/upcoming/lines",
    methodType: "list"
  }),
  markUncollectible: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/mark_uncollectible"
  }),
  pay: stripeMethod98({ method: "POST", fullPath: "/v1/invoices/{invoice}/pay" }),
  removeLines: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/remove_lines"
  }),
  retrieveUpcoming: stripeMethod98({
    method: "GET",
    fullPath: "/v1/invoices/upcoming"
  }),
  search: stripeMethod98({
    method: "GET",
    fullPath: "/v1/invoices/search",
    methodType: "search"
  }),
  sendInvoice: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/send"
  }),
  updateLines: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/update_lines"
  }),
  updateLineItem: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/lines/{line_item_id}"
  }),
  voidInvoice: stripeMethod98({
    method: "POST",
    fullPath: "/v1/invoices/{invoice}/void"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Mandates.js
init_performance2();
var stripeMethod99 = StripeResource.method;
var Mandates = StripeResource.extend({
  retrieve: stripeMethod99({ method: "GET", fullPath: "/v1/mandates/{mandate}" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/OAuth.js
init_performance2();
var stripeMethod100 = StripeResource.method;
var oAuthHost = "connect.stripe.com";
var OAuth = StripeResource.extend({
  basePath: "/",
  authorizeUrl(params, options) {
    params = params || {};
    options = options || {};
    let path = "oauth/authorize";
    if (options.express) {
      path = `express/${path}`;
    }
    if (!params.response_type) {
      params.response_type = "code";
    }
    if (!params.client_id) {
      params.client_id = this._stripe.getClientId();
    }
    if (!params.scope) {
      params.scope = "read_write";
    }
    return `https://${oAuthHost}/${path}?${queryStringifyRequestData(params)}`;
  },
  token: stripeMethod100({
    method: "POST",
    path: "oauth/token",
    host: oAuthHost
  }),
  deauthorize(spec, ...args) {
    if (!spec.client_id) {
      spec.client_id = this._stripe.getClientId();
    }
    return stripeMethod100({
      method: "POST",
      path: "oauth/deauthorize",
      host: oAuthHost
    }).apply(this, [spec, ...args]);
  }
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/PaymentIntents.js
init_performance2();
var stripeMethod101 = StripeResource.method;
var PaymentIntents = StripeResource.extend({
  create: stripeMethod101({ method: "POST", fullPath: "/v1/payment_intents" }),
  retrieve: stripeMethod101({
    method: "GET",
    fullPath: "/v1/payment_intents/{intent}"
  }),
  update: stripeMethod101({
    method: "POST",
    fullPath: "/v1/payment_intents/{intent}"
  }),
  list: stripeMethod101({
    method: "GET",
    fullPath: "/v1/payment_intents",
    methodType: "list"
  }),
  applyCustomerBalance: stripeMethod101({
    method: "POST",
    fullPath: "/v1/payment_intents/{intent}/apply_customer_balance"
  }),
  cancel: stripeMethod101({
    method: "POST",
    fullPath: "/v1/payment_intents/{intent}/cancel"
  }),
  capture: stripeMethod101({
    method: "POST",
    fullPath: "/v1/payment_intents/{intent}/capture"
  }),
  confirm: stripeMethod101({
    method: "POST",
    fullPath: "/v1/payment_intents/{intent}/confirm"
  }),
  incrementAuthorization: stripeMethod101({
    method: "POST",
    fullPath: "/v1/payment_intents/{intent}/increment_authorization"
  }),
  search: stripeMethod101({
    method: "GET",
    fullPath: "/v1/payment_intents/search",
    methodType: "search"
  }),
  verifyMicrodeposits: stripeMethod101({
    method: "POST",
    fullPath: "/v1/payment_intents/{intent}/verify_microdeposits"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/PaymentLinks.js
init_performance2();
var stripeMethod102 = StripeResource.method;
var PaymentLinks = StripeResource.extend({
  create: stripeMethod102({ method: "POST", fullPath: "/v1/payment_links" }),
  retrieve: stripeMethod102({
    method: "GET",
    fullPath: "/v1/payment_links/{payment_link}"
  }),
  update: stripeMethod102({
    method: "POST",
    fullPath: "/v1/payment_links/{payment_link}"
  }),
  list: stripeMethod102({
    method: "GET",
    fullPath: "/v1/payment_links",
    methodType: "list"
  }),
  listLineItems: stripeMethod102({
    method: "GET",
    fullPath: "/v1/payment_links/{payment_link}/line_items",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/PaymentMethodConfigurations.js
init_performance2();
var stripeMethod103 = StripeResource.method;
var PaymentMethodConfigurations = StripeResource.extend({
  create: stripeMethod103({
    method: "POST",
    fullPath: "/v1/payment_method_configurations"
  }),
  retrieve: stripeMethod103({
    method: "GET",
    fullPath: "/v1/payment_method_configurations/{configuration}"
  }),
  update: stripeMethod103({
    method: "POST",
    fullPath: "/v1/payment_method_configurations/{configuration}"
  }),
  list: stripeMethod103({
    method: "GET",
    fullPath: "/v1/payment_method_configurations",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/PaymentMethodDomains.js
init_performance2();
var stripeMethod104 = StripeResource.method;
var PaymentMethodDomains = StripeResource.extend({
  create: stripeMethod104({
    method: "POST",
    fullPath: "/v1/payment_method_domains"
  }),
  retrieve: stripeMethod104({
    method: "GET",
    fullPath: "/v1/payment_method_domains/{payment_method_domain}"
  }),
  update: stripeMethod104({
    method: "POST",
    fullPath: "/v1/payment_method_domains/{payment_method_domain}"
  }),
  list: stripeMethod104({
    method: "GET",
    fullPath: "/v1/payment_method_domains",
    methodType: "list"
  }),
  validate: stripeMethod104({
    method: "POST",
    fullPath: "/v1/payment_method_domains/{payment_method_domain}/validate"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/PaymentMethods.js
init_performance2();
var stripeMethod105 = StripeResource.method;
var PaymentMethods = StripeResource.extend({
  create: stripeMethod105({ method: "POST", fullPath: "/v1/payment_methods" }),
  retrieve: stripeMethod105({
    method: "GET",
    fullPath: "/v1/payment_methods/{payment_method}"
  }),
  update: stripeMethod105({
    method: "POST",
    fullPath: "/v1/payment_methods/{payment_method}"
  }),
  list: stripeMethod105({
    method: "GET",
    fullPath: "/v1/payment_methods",
    methodType: "list"
  }),
  attach: stripeMethod105({
    method: "POST",
    fullPath: "/v1/payment_methods/{payment_method}/attach"
  }),
  detach: stripeMethod105({
    method: "POST",
    fullPath: "/v1/payment_methods/{payment_method}/detach"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Payouts.js
init_performance2();
var stripeMethod106 = StripeResource.method;
var Payouts = StripeResource.extend({
  create: stripeMethod106({ method: "POST", fullPath: "/v1/payouts" }),
  retrieve: stripeMethod106({ method: "GET", fullPath: "/v1/payouts/{payout}" }),
  update: stripeMethod106({ method: "POST", fullPath: "/v1/payouts/{payout}" }),
  list: stripeMethod106({
    method: "GET",
    fullPath: "/v1/payouts",
    methodType: "list"
  }),
  cancel: stripeMethod106({
    method: "POST",
    fullPath: "/v1/payouts/{payout}/cancel"
  }),
  reverse: stripeMethod106({
    method: "POST",
    fullPath: "/v1/payouts/{payout}/reverse"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Plans.js
init_performance2();
var stripeMethod107 = StripeResource.method;
var Plans = StripeResource.extend({
  create: stripeMethod107({ method: "POST", fullPath: "/v1/plans" }),
  retrieve: stripeMethod107({ method: "GET", fullPath: "/v1/plans/{plan}" }),
  update: stripeMethod107({ method: "POST", fullPath: "/v1/plans/{plan}" }),
  list: stripeMethod107({
    method: "GET",
    fullPath: "/v1/plans",
    methodType: "list"
  }),
  del: stripeMethod107({ method: "DELETE", fullPath: "/v1/plans/{plan}" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Prices.js
init_performance2();
var stripeMethod108 = StripeResource.method;
var Prices = StripeResource.extend({
  create: stripeMethod108({ method: "POST", fullPath: "/v1/prices" }),
  retrieve: stripeMethod108({ method: "GET", fullPath: "/v1/prices/{price}" }),
  update: stripeMethod108({ method: "POST", fullPath: "/v1/prices/{price}" }),
  list: stripeMethod108({
    method: "GET",
    fullPath: "/v1/prices",
    methodType: "list"
  }),
  search: stripeMethod108({
    method: "GET",
    fullPath: "/v1/prices/search",
    methodType: "search"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Products.js
init_performance2();
var stripeMethod109 = StripeResource.method;
var Products2 = StripeResource.extend({
  create: stripeMethod109({ method: "POST", fullPath: "/v1/products" }),
  retrieve: stripeMethod109({ method: "GET", fullPath: "/v1/products/{id}" }),
  update: stripeMethod109({ method: "POST", fullPath: "/v1/products/{id}" }),
  list: stripeMethod109({
    method: "GET",
    fullPath: "/v1/products",
    methodType: "list"
  }),
  del: stripeMethod109({ method: "DELETE", fullPath: "/v1/products/{id}" }),
  createFeature: stripeMethod109({
    method: "POST",
    fullPath: "/v1/products/{product}/features"
  }),
  deleteFeature: stripeMethod109({
    method: "DELETE",
    fullPath: "/v1/products/{product}/features/{id}"
  }),
  listFeatures: stripeMethod109({
    method: "GET",
    fullPath: "/v1/products/{product}/features",
    methodType: "list"
  }),
  retrieveFeature: stripeMethod109({
    method: "GET",
    fullPath: "/v1/products/{product}/features/{id}"
  }),
  search: stripeMethod109({
    method: "GET",
    fullPath: "/v1/products/search",
    methodType: "search"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/PromotionCodes.js
init_performance2();
var stripeMethod110 = StripeResource.method;
var PromotionCodes = StripeResource.extend({
  create: stripeMethod110({ method: "POST", fullPath: "/v1/promotion_codes" }),
  retrieve: stripeMethod110({
    method: "GET",
    fullPath: "/v1/promotion_codes/{promotion_code}"
  }),
  update: stripeMethod110({
    method: "POST",
    fullPath: "/v1/promotion_codes/{promotion_code}"
  }),
  list: stripeMethod110({
    method: "GET",
    fullPath: "/v1/promotion_codes",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Quotes.js
init_performance2();
var stripeMethod111 = StripeResource.method;
var Quotes = StripeResource.extend({
  create: stripeMethod111({ method: "POST", fullPath: "/v1/quotes" }),
  retrieve: stripeMethod111({ method: "GET", fullPath: "/v1/quotes/{quote}" }),
  update: stripeMethod111({ method: "POST", fullPath: "/v1/quotes/{quote}" }),
  list: stripeMethod111({
    method: "GET",
    fullPath: "/v1/quotes",
    methodType: "list"
  }),
  accept: stripeMethod111({ method: "POST", fullPath: "/v1/quotes/{quote}/accept" }),
  cancel: stripeMethod111({ method: "POST", fullPath: "/v1/quotes/{quote}/cancel" }),
  finalizeQuote: stripeMethod111({
    method: "POST",
    fullPath: "/v1/quotes/{quote}/finalize"
  }),
  listComputedUpfrontLineItems: stripeMethod111({
    method: "GET",
    fullPath: "/v1/quotes/{quote}/computed_upfront_line_items",
    methodType: "list"
  }),
  listLineItems: stripeMethod111({
    method: "GET",
    fullPath: "/v1/quotes/{quote}/line_items",
    methodType: "list"
  }),
  pdf: stripeMethod111({
    method: "GET",
    fullPath: "/v1/quotes/{quote}/pdf",
    host: "files.stripe.com",
    streaming: true
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Refunds.js
init_performance2();
var stripeMethod112 = StripeResource.method;
var Refunds2 = StripeResource.extend({
  create: stripeMethod112({ method: "POST", fullPath: "/v1/refunds" }),
  retrieve: stripeMethod112({ method: "GET", fullPath: "/v1/refunds/{refund}" }),
  update: stripeMethod112({ method: "POST", fullPath: "/v1/refunds/{refund}" }),
  list: stripeMethod112({
    method: "GET",
    fullPath: "/v1/refunds",
    methodType: "list"
  }),
  cancel: stripeMethod112({
    method: "POST",
    fullPath: "/v1/refunds/{refund}/cancel"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Reviews.js
init_performance2();
var stripeMethod113 = StripeResource.method;
var Reviews = StripeResource.extend({
  retrieve: stripeMethod113({ method: "GET", fullPath: "/v1/reviews/{review}" }),
  list: stripeMethod113({
    method: "GET",
    fullPath: "/v1/reviews",
    methodType: "list"
  }),
  approve: stripeMethod113({
    method: "POST",
    fullPath: "/v1/reviews/{review}/approve"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/SetupAttempts.js
init_performance2();
var stripeMethod114 = StripeResource.method;
var SetupAttempts = StripeResource.extend({
  list: stripeMethod114({
    method: "GET",
    fullPath: "/v1/setup_attempts",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/SetupIntents.js
init_performance2();
var stripeMethod115 = StripeResource.method;
var SetupIntents = StripeResource.extend({
  create: stripeMethod115({ method: "POST", fullPath: "/v1/setup_intents" }),
  retrieve: stripeMethod115({
    method: "GET",
    fullPath: "/v1/setup_intents/{intent}"
  }),
  update: stripeMethod115({
    method: "POST",
    fullPath: "/v1/setup_intents/{intent}"
  }),
  list: stripeMethod115({
    method: "GET",
    fullPath: "/v1/setup_intents",
    methodType: "list"
  }),
  cancel: stripeMethod115({
    method: "POST",
    fullPath: "/v1/setup_intents/{intent}/cancel"
  }),
  confirm: stripeMethod115({
    method: "POST",
    fullPath: "/v1/setup_intents/{intent}/confirm"
  }),
  verifyMicrodeposits: stripeMethod115({
    method: "POST",
    fullPath: "/v1/setup_intents/{intent}/verify_microdeposits"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/ShippingRates.js
init_performance2();
var stripeMethod116 = StripeResource.method;
var ShippingRates = StripeResource.extend({
  create: stripeMethod116({ method: "POST", fullPath: "/v1/shipping_rates" }),
  retrieve: stripeMethod116({
    method: "GET",
    fullPath: "/v1/shipping_rates/{shipping_rate_token}"
  }),
  update: stripeMethod116({
    method: "POST",
    fullPath: "/v1/shipping_rates/{shipping_rate_token}"
  }),
  list: stripeMethod116({
    method: "GET",
    fullPath: "/v1/shipping_rates",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Sources.js
init_performance2();
var stripeMethod117 = StripeResource.method;
var Sources = StripeResource.extend({
  create: stripeMethod117({ method: "POST", fullPath: "/v1/sources" }),
  retrieve: stripeMethod117({ method: "GET", fullPath: "/v1/sources/{source}" }),
  update: stripeMethod117({ method: "POST", fullPath: "/v1/sources/{source}" }),
  listSourceTransactions: stripeMethod117({
    method: "GET",
    fullPath: "/v1/sources/{source}/source_transactions",
    methodType: "list"
  }),
  verify: stripeMethod117({
    method: "POST",
    fullPath: "/v1/sources/{source}/verify"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/SubscriptionItems.js
init_performance2();
var stripeMethod118 = StripeResource.method;
var SubscriptionItems = StripeResource.extend({
  create: stripeMethod118({ method: "POST", fullPath: "/v1/subscription_items" }),
  retrieve: stripeMethod118({
    method: "GET",
    fullPath: "/v1/subscription_items/{item}"
  }),
  update: stripeMethod118({
    method: "POST",
    fullPath: "/v1/subscription_items/{item}"
  }),
  list: stripeMethod118({
    method: "GET",
    fullPath: "/v1/subscription_items",
    methodType: "list"
  }),
  del: stripeMethod118({
    method: "DELETE",
    fullPath: "/v1/subscription_items/{item}"
  }),
  createUsageRecord: stripeMethod118({
    method: "POST",
    fullPath: "/v1/subscription_items/{subscription_item}/usage_records"
  }),
  listUsageRecordSummaries: stripeMethod118({
    method: "GET",
    fullPath: "/v1/subscription_items/{subscription_item}/usage_record_summaries",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/SubscriptionSchedules.js
init_performance2();
var stripeMethod119 = StripeResource.method;
var SubscriptionSchedules = StripeResource.extend({
  create: stripeMethod119({
    method: "POST",
    fullPath: "/v1/subscription_schedules"
  }),
  retrieve: stripeMethod119({
    method: "GET",
    fullPath: "/v1/subscription_schedules/{schedule}"
  }),
  update: stripeMethod119({
    method: "POST",
    fullPath: "/v1/subscription_schedules/{schedule}"
  }),
  list: stripeMethod119({
    method: "GET",
    fullPath: "/v1/subscription_schedules",
    methodType: "list"
  }),
  cancel: stripeMethod119({
    method: "POST",
    fullPath: "/v1/subscription_schedules/{schedule}/cancel"
  }),
  release: stripeMethod119({
    method: "POST",
    fullPath: "/v1/subscription_schedules/{schedule}/release"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Subscriptions.js
init_performance2();
var stripeMethod120 = StripeResource.method;
var Subscriptions = StripeResource.extend({
  create: stripeMethod120({ method: "POST", fullPath: "/v1/subscriptions" }),
  retrieve: stripeMethod120({
    method: "GET",
    fullPath: "/v1/subscriptions/{subscription_exposed_id}"
  }),
  update: stripeMethod120({
    method: "POST",
    fullPath: "/v1/subscriptions/{subscription_exposed_id}"
  }),
  list: stripeMethod120({
    method: "GET",
    fullPath: "/v1/subscriptions",
    methodType: "list"
  }),
  cancel: stripeMethod120({
    method: "DELETE",
    fullPath: "/v1/subscriptions/{subscription_exposed_id}"
  }),
  deleteDiscount: stripeMethod120({
    method: "DELETE",
    fullPath: "/v1/subscriptions/{subscription_exposed_id}/discount"
  }),
  resume: stripeMethod120({
    method: "POST",
    fullPath: "/v1/subscriptions/{subscription}/resume"
  }),
  search: stripeMethod120({
    method: "GET",
    fullPath: "/v1/subscriptions/search",
    methodType: "search"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TaxCodes.js
init_performance2();
var stripeMethod121 = StripeResource.method;
var TaxCodes = StripeResource.extend({
  retrieve: stripeMethod121({ method: "GET", fullPath: "/v1/tax_codes/{id}" }),
  list: stripeMethod121({
    method: "GET",
    fullPath: "/v1/tax_codes",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TaxIds.js
init_performance2();
var stripeMethod122 = StripeResource.method;
var TaxIds = StripeResource.extend({
  create: stripeMethod122({ method: "POST", fullPath: "/v1/tax_ids" }),
  retrieve: stripeMethod122({ method: "GET", fullPath: "/v1/tax_ids/{id}" }),
  list: stripeMethod122({
    method: "GET",
    fullPath: "/v1/tax_ids",
    methodType: "list"
  }),
  del: stripeMethod122({ method: "DELETE", fullPath: "/v1/tax_ids/{id}" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/TaxRates.js
init_performance2();
var stripeMethod123 = StripeResource.method;
var TaxRates = StripeResource.extend({
  create: stripeMethod123({ method: "POST", fullPath: "/v1/tax_rates" }),
  retrieve: stripeMethod123({ method: "GET", fullPath: "/v1/tax_rates/{tax_rate}" }),
  update: stripeMethod123({ method: "POST", fullPath: "/v1/tax_rates/{tax_rate}" }),
  list: stripeMethod123({
    method: "GET",
    fullPath: "/v1/tax_rates",
    methodType: "list"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Tokens.js
init_performance2();
var stripeMethod124 = StripeResource.method;
var Tokens2 = StripeResource.extend({
  create: stripeMethod124({ method: "POST", fullPath: "/v1/tokens" }),
  retrieve: stripeMethod124({ method: "GET", fullPath: "/v1/tokens/{token}" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Topups.js
init_performance2();
var stripeMethod125 = StripeResource.method;
var Topups = StripeResource.extend({
  create: stripeMethod125({ method: "POST", fullPath: "/v1/topups" }),
  retrieve: stripeMethod125({ method: "GET", fullPath: "/v1/topups/{topup}" }),
  update: stripeMethod125({ method: "POST", fullPath: "/v1/topups/{topup}" }),
  list: stripeMethod125({
    method: "GET",
    fullPath: "/v1/topups",
    methodType: "list"
  }),
  cancel: stripeMethod125({ method: "POST", fullPath: "/v1/topups/{topup}/cancel" })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/Transfers.js
init_performance2();
var stripeMethod126 = StripeResource.method;
var Transfers = StripeResource.extend({
  create: stripeMethod126({ method: "POST", fullPath: "/v1/transfers" }),
  retrieve: stripeMethod126({ method: "GET", fullPath: "/v1/transfers/{transfer}" }),
  update: stripeMethod126({ method: "POST", fullPath: "/v1/transfers/{transfer}" }),
  list: stripeMethod126({
    method: "GET",
    fullPath: "/v1/transfers",
    methodType: "list"
  }),
  createReversal: stripeMethod126({
    method: "POST",
    fullPath: "/v1/transfers/{id}/reversals"
  }),
  listReversals: stripeMethod126({
    method: "GET",
    fullPath: "/v1/transfers/{id}/reversals",
    methodType: "list"
  }),
  retrieveReversal: stripeMethod126({
    method: "GET",
    fullPath: "/v1/transfers/{transfer}/reversals/{id}"
  }),
  updateReversal: stripeMethod126({
    method: "POST",
    fullPath: "/v1/transfers/{transfer}/reversals/{id}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources/WebhookEndpoints.js
init_performance2();
var stripeMethod127 = StripeResource.method;
var WebhookEndpoints = StripeResource.extend({
  create: stripeMethod127({ method: "POST", fullPath: "/v1/webhook_endpoints" }),
  retrieve: stripeMethod127({
    method: "GET",
    fullPath: "/v1/webhook_endpoints/{webhook_endpoint}"
  }),
  update: stripeMethod127({
    method: "POST",
    fullPath: "/v1/webhook_endpoints/{webhook_endpoint}"
  }),
  list: stripeMethod127({
    method: "GET",
    fullPath: "/v1/webhook_endpoints",
    methodType: "list"
  }),
  del: stripeMethod127({
    method: "DELETE",
    fullPath: "/v1/webhook_endpoints/{webhook_endpoint}"
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/resources.js
var Apps = resourceNamespace("apps", { Secrets });
var Billing = resourceNamespace("billing", {
  Alerts,
  CreditBalanceSummary,
  CreditBalanceTransactions,
  CreditGrants,
  MeterEventAdjustments,
  MeterEvents,
  Meters
});
var BillingPortal = resourceNamespace("billingPortal", {
  Configurations,
  Sessions
});
var Checkout = resourceNamespace("checkout", {
  Sessions: Sessions2
});
var Climate = resourceNamespace("climate", {
  Orders,
  Products,
  Suppliers
});
var Entitlements = resourceNamespace("entitlements", {
  ActiveEntitlements,
  Features
});
var FinancialConnections = resourceNamespace("financialConnections", {
  Accounts,
  Sessions: Sessions3,
  Transactions: Transactions2
});
var Forwarding = resourceNamespace("forwarding", {
  Requests
});
var Identity = resourceNamespace("identity", {
  VerificationReports,
  VerificationSessions
});
var Issuing = resourceNamespace("issuing", {
  Authorizations: Authorizations2,
  Cardholders,
  Cards: Cards2,
  Disputes,
  PersonalizationDesigns: PersonalizationDesigns2,
  PhysicalBundles,
  Tokens,
  Transactions: Transactions3
});
var Radar = resourceNamespace("radar", {
  EarlyFraudWarnings,
  ValueListItems,
  ValueLists
});
var Reporting = resourceNamespace("reporting", {
  ReportRuns,
  ReportTypes
});
var Sigma = resourceNamespace("sigma", {
  ScheduledQueryRuns
});
var Tax = resourceNamespace("tax", {
  Calculations,
  Registrations,
  Settings,
  Transactions: Transactions4
});
var Terminal = resourceNamespace("terminal", {
  Configurations: Configurations2,
  ConnectionTokens,
  Locations,
  Readers: Readers2
});
var TestHelpers = resourceNamespace("testHelpers", {
  ConfirmationTokens,
  Customers,
  Refunds,
  TestClocks,
  Issuing: resourceNamespace("issuing", {
    Authorizations,
    Cards,
    PersonalizationDesigns,
    Transactions
  }),
  Terminal: resourceNamespace("terminal", {
    Readers
  }),
  Treasury: resourceNamespace("treasury", {
    InboundTransfers,
    OutboundPayments,
    OutboundTransfers,
    ReceivedCredits,
    ReceivedDebits
  })
});
var Treasury = resourceNamespace("treasury", {
  CreditReversals,
  DebitReversals,
  FinancialAccounts,
  InboundTransfers: InboundTransfers2,
  OutboundPayments: OutboundPayments2,
  OutboundTransfers: OutboundTransfers2,
  ReceivedCredits: ReceivedCredits2,
  ReceivedDebits: ReceivedDebits2,
  TransactionEntries,
  Transactions: Transactions5
});
var V2 = resourceNamespace("v2", {
  Billing: resourceNamespace("billing", {
    MeterEventAdjustments: MeterEventAdjustments2,
    MeterEventSession,
    MeterEventStream,
    MeterEvents: MeterEvents2
  }),
  Core: resourceNamespace("core", {
    EventDestinations,
    Events
  })
});

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/stripe.core.js
var DEFAULT_HOST = "api.stripe.com";
var DEFAULT_PORT = "443";
var DEFAULT_BASE_PATH = "/v1/";
var DEFAULT_API_VERSION = ApiVersion;
var DEFAULT_TIMEOUT = 8e4;
var MAX_NETWORK_RETRY_DELAY_SEC = 5;
var INITIAL_NETWORK_RETRY_DELAY_SEC = 0.5;
var APP_INFO_PROPERTIES = ["name", "version", "url", "partner_id"];
var ALLOWED_CONFIG_PROPERTIES = [
  "authenticator",
  "apiVersion",
  "typescript",
  "maxNetworkRetries",
  "httpAgent",
  "httpClient",
  "timeout",
  "host",
  "port",
  "protocol",
  "telemetry",
  "appInfo",
  "stripeAccount",
  "stripeContext"
];
var defaultRequestSenderFactory = /* @__PURE__ */ __name((stripe) => new RequestSender(stripe, StripeResource.MAX_BUFFERED_REQUEST_METRICS), "defaultRequestSenderFactory");
function createStripe(platformFunctions, requestSender = defaultRequestSenderFactory) {
  Stripe2.PACKAGE_VERSION = "17.7.0";
  Stripe2.USER_AGENT = Object.assign({ bindings_version: Stripe2.PACKAGE_VERSION, lang: "node", publisher: "stripe", uname: null, typescript: false }, determineProcessUserAgentProperties());
  Stripe2.StripeResource = StripeResource;
  Stripe2.resources = resources_exports;
  Stripe2.HttpClient = HttpClient;
  Stripe2.HttpClientResponse = HttpClientResponse;
  Stripe2.CryptoProvider = CryptoProvider;
  function createWebhooksDefault(fns = platformFunctions) {
    return createWebhooks(fns);
  }
  __name(createWebhooksDefault, "createWebhooksDefault");
  Stripe2.webhooks = Object.assign(createWebhooksDefault, createWebhooks(platformFunctions));
  function Stripe2(key, config = {}) {
    if (!(this instanceof Stripe2)) {
      return new Stripe2(key, config);
    }
    const props = this._getPropsFromConfig(config);
    this._platformFunctions = platformFunctions;
    Object.defineProperty(this, "_emitter", {
      value: this._platformFunctions.createEmitter(),
      enumerable: false,
      configurable: false,
      writable: false
    });
    this.VERSION = Stripe2.PACKAGE_VERSION;
    this.on = this._emitter.on.bind(this._emitter);
    this.once = this._emitter.once.bind(this._emitter);
    this.off = this._emitter.removeListener.bind(this._emitter);
    const agent = props.httpAgent || null;
    this._api = {
      host: props.host || DEFAULT_HOST,
      port: props.port || DEFAULT_PORT,
      protocol: props.protocol || "https",
      basePath: DEFAULT_BASE_PATH,
      version: props.apiVersion || DEFAULT_API_VERSION,
      timeout: validateInteger("timeout", props.timeout, DEFAULT_TIMEOUT),
      maxNetworkRetries: validateInteger("maxNetworkRetries", props.maxNetworkRetries, 2),
      agent,
      httpClient: props.httpClient || (agent ? this._platformFunctions.createNodeHttpClient(agent) : this._platformFunctions.createDefaultHttpClient()),
      dev: false,
      stripeAccount: props.stripeAccount || null,
      stripeContext: props.stripeContext || null
    };
    const typescript = props.typescript || false;
    if (typescript !== Stripe2.USER_AGENT.typescript) {
      Stripe2.USER_AGENT.typescript = typescript;
    }
    if (props.appInfo) {
      this._setAppInfo(props.appInfo);
    }
    this._prepResources();
    this._setAuthenticator(key, props.authenticator);
    this.errors = Error_exports;
    this.webhooks = createWebhooksDefault();
    this._prevRequestMetrics = [];
    this._enableTelemetry = props.telemetry !== false;
    this._requestSender = requestSender(this);
    this.StripeResource = Stripe2.StripeResource;
  }
  __name(Stripe2, "Stripe");
  Stripe2.errors = Error_exports;
  Stripe2.createNodeHttpClient = platformFunctions.createNodeHttpClient;
  Stripe2.createFetchHttpClient = platformFunctions.createFetchHttpClient;
  Stripe2.createNodeCryptoProvider = platformFunctions.createNodeCryptoProvider;
  Stripe2.createSubtleCryptoProvider = platformFunctions.createSubtleCryptoProvider;
  Stripe2.prototype = {
    // Properties are set in the constructor above
    _appInfo: void 0,
    on: null,
    off: null,
    once: null,
    VERSION: null,
    StripeResource: null,
    webhooks: null,
    errors: null,
    _api: null,
    _prevRequestMetrics: null,
    _emitter: null,
    _enableTelemetry: null,
    _requestSender: null,
    _platformFunctions: null,
    rawRequest(method, path, params, options) {
      return this._requestSender._rawRequest(method, path, params, options);
    },
    /**
     * @private
     */
    _setAuthenticator(key, authenticator) {
      if (key && authenticator) {
        throw new Error("Can't specify both apiKey and authenticator");
      }
      if (!key && !authenticator) {
        throw new Error("Neither apiKey nor config.authenticator provided");
      }
      this._authenticator = key ? createApiKeyAuthenticator(key) : authenticator;
    },
    /**
     * @private
     * This may be removed in the future.
     */
    _setAppInfo(info) {
      if (info && typeof info !== "object") {
        throw new Error("AppInfo must be an object.");
      }
      if (info && !info.name) {
        throw new Error("AppInfo.name is required");
      }
      info = info || {};
      this._appInfo = APP_INFO_PROPERTIES.reduce(
        (accum, prop) => {
          if (typeof info[prop] == "string") {
            accum = accum || {};
            accum[prop] = info[prop];
          }
          return accum;
        },
        // @ts-ignore
        void 0
      );
    },
    /**
     * @private
     * This may be removed in the future.
     */
    _setApiField(key, value) {
      this._api[key] = value;
    },
    /**
     * @private
     * Please open or upvote an issue at github.com/stripe/stripe-node
     * if you use this, detailing your use-case.
     *
     * It may be deprecated and removed in the future.
     */
    getApiField(key) {
      return this._api[key];
    },
    setClientId(clientId) {
      this._clientId = clientId;
    },
    getClientId() {
      return this._clientId;
    },
    /**
     * @private
     * Please open or upvote an issue at github.com/stripe/stripe-node
     * if you use this, detailing your use-case.
     *
     * It may be deprecated and removed in the future.
     */
    getConstant: /* @__PURE__ */ __name((c) => {
      switch (c) {
        case "DEFAULT_HOST":
          return DEFAULT_HOST;
        case "DEFAULT_PORT":
          return DEFAULT_PORT;
        case "DEFAULT_BASE_PATH":
          return DEFAULT_BASE_PATH;
        case "DEFAULT_API_VERSION":
          return DEFAULT_API_VERSION;
        case "DEFAULT_TIMEOUT":
          return DEFAULT_TIMEOUT;
        case "MAX_NETWORK_RETRY_DELAY_SEC":
          return MAX_NETWORK_RETRY_DELAY_SEC;
        case "INITIAL_NETWORK_RETRY_DELAY_SEC":
          return INITIAL_NETWORK_RETRY_DELAY_SEC;
      }
      return Stripe2[c];
    }, "getConstant"),
    getMaxNetworkRetries() {
      return this.getApiField("maxNetworkRetries");
    },
    /**
     * @private
     * This may be removed in the future.
     */
    _setApiNumberField(prop, n, defaultVal) {
      const val = validateInteger(prop, n, defaultVal);
      this._setApiField(prop, val);
    },
    getMaxNetworkRetryDelay() {
      return MAX_NETWORK_RETRY_DELAY_SEC;
    },
    getInitialNetworkRetryDelay() {
      return INITIAL_NETWORK_RETRY_DELAY_SEC;
    },
    /**
     * @private
     * Please open or upvote an issue at github.com/stripe/stripe-node
     * if you use this, detailing your use-case.
     *
     * It may be deprecated and removed in the future.
     *
     * Gets a JSON version of a User-Agent and uses a cached version for a slight
     * speed advantage.
     */
    getClientUserAgent(cb) {
      return this.getClientUserAgentSeeded(Stripe2.USER_AGENT, cb);
    },
    /**
     * @private
     * Please open or upvote an issue at github.com/stripe/stripe-node
     * if you use this, detailing your use-case.
     *
     * It may be deprecated and removed in the future.
     *
     * Gets a JSON version of a User-Agent by encoding a seeded object and
     * fetching a uname from the system.
     */
    getClientUserAgentSeeded(seed, cb) {
      this._platformFunctions.getUname().then((uname) => {
        var _a;
        const userAgent = {};
        for (const field in seed) {
          if (!Object.prototype.hasOwnProperty.call(seed, field)) {
            continue;
          }
          userAgent[field] = encodeURIComponent((_a = seed[field]) !== null && _a !== void 0 ? _a : "null");
        }
        userAgent.uname = encodeURIComponent(uname || "UNKNOWN");
        const client = this.getApiField("httpClient");
        if (client) {
          userAgent.httplib = encodeURIComponent(client.getClientName());
        }
        if (this._appInfo) {
          userAgent.application = this._appInfo;
        }
        cb(JSON.stringify(userAgent));
      });
    },
    /**
     * @private
     * Please open or upvote an issue at github.com/stripe/stripe-node
     * if you use this, detailing your use-case.
     *
     * It may be deprecated and removed in the future.
     */
    getAppInfoAsString() {
      if (!this._appInfo) {
        return "";
      }
      let formatted = this._appInfo.name;
      if (this._appInfo.version) {
        formatted += `/${this._appInfo.version}`;
      }
      if (this._appInfo.url) {
        formatted += ` (${this._appInfo.url})`;
      }
      return formatted;
    },
    getTelemetryEnabled() {
      return this._enableTelemetry;
    },
    /**
     * @private
     * This may be removed in the future.
     */
    _prepResources() {
      for (const name in resources_exports) {
        if (!Object.prototype.hasOwnProperty.call(resources_exports, name)) {
          continue;
        }
        this[pascalToCamelCase(name)] = new resources_exports[name](this);
      }
    },
    /**
     * @private
     * This may be removed in the future.
     */
    _getPropsFromConfig(config) {
      if (!config) {
        return {};
      }
      const isString = typeof config === "string";
      const isObject2 = config === Object(config) && !Array.isArray(config);
      if (!isObject2 && !isString) {
        throw new Error("Config must either be an object or a string");
      }
      if (isString) {
        return {
          apiVersion: config
        };
      }
      const values = Object.keys(config).filter((value) => !ALLOWED_CONFIG_PROPERTIES.includes(value));
      if (values.length > 0) {
        throw new Error(`Config object may only contain the following: ${ALLOWED_CONFIG_PROPERTIES.join(", ")}`);
      }
      return config;
    },
    parseThinEvent(payload, header, secret, tolerance, cryptoProvider, receivedAt) {
      return this.webhooks.constructEvent(payload, header, secret, tolerance, cryptoProvider, receivedAt);
    }
  };
  return Stripe2;
}
__name(createStripe, "createStripe");

// ../node_modules/.bun/stripe@17.7.0/node_modules/stripe/esm/stripe.esm.worker.js
var Stripe = createStripe(new WebPlatformFunctions());
var stripe_esm_worker_default = Stripe;

// src/stripe/client.ts
var STRIPE_API_VERSION = "2025-02-24.acacia";
function stripeClient(env, fetcher) {
  const key = env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("revtile: STRIPE_SECRET_KEY is not set");
  const send = /* @__PURE__ */ __name((input, init) => (fetcher ?? fetch)(input, init), "send");
  return new stripe_esm_worker_default(key, {
    apiVersion: STRIPE_API_VERSION,
    httpClient: stripe_esm_worker_default.createFetchHttpClient(send),
    maxNetworkRetries: 1
  });
}
__name(stripeClient, "stripeClient");
async function retrieveSubscription(env, id, fetcher) {
  return stripeClient(env, fetcher).subscriptions.retrieve(id);
}
__name(retrieveSubscription, "retrieveSubscription");
async function checkoutClientReference(env, subscriptionId, fetcher) {
  const sessions = await stripeClient(env, fetcher).checkout.sessions.list({ subscription: subscriptionId, limit: 1 });
  return sessions.data[0]?.client_reference_id ?? null;
}
__name(checkoutClientReference, "checkoutClientReference");
function trimSlash(url) {
  return url.replace(/\/+$/, "");
}
__name(trimSlash, "trimSlash");
async function webhookEndpointStatus(env, workerUrl, fetcher) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) return "disabled";
  const base = trimSlash(workerUrl);
  const target = base.endsWith("/stripe/webhook") ? base : `${base}/stripe/webhook`;
  try {
    let matched = false;
    for await (const endpoint of stripeClient(env, fetcher).webhookEndpoints.list({ limit: 100 })) {
      if (trimSlash(endpoint.url) !== target) continue;
      if (endpoint.status === "enabled") return "ok";
      matched = true;
    }
    return matched ? "disabled" : "missing";
  } catch (err) {
    console.warn("revtile: reading Stripe webhook endpoints failed", err);
    return "error";
  }
}
__name(webhookEndpointStatus, "webhookEndpointStatus");

// src/products.ts
function isStoreId(v) {
  return typeof v === "string" && STORE_IDS.includes(v);
}
__name(isStoreId, "isStoreId");
async function productName(db, store, productId) {
  const row = await db.prepare("SELECT display_name FROM products WHERE store = ? AND product_id = ?").bind(store, productId).first();
  return row?.display_name ?? productId;
}
__name(productName, "productName");
async function setProductName(db, store, productId, name, source, now) {
  const guard = source === "store" ? " WHERE products.source != 'owner'" : "";
  await db.prepare(
    `INSERT INTO products (store, product_id, display_name, source, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (store, product_id) DO UPDATE SET display_name = excluded.display_name, source = excluded.source, updated_at = excluded.updated_at${guard}`
  ).bind(store, productId, name, source, isoUtc(now)).run();
}
__name(setProductName, "setProductName");
async function listProducts(db) {
  const { results } = await db.prepare(
    `SELECT k.store AS store, k.product_id AS product_id, p.display_name AS name, p.source AS source FROM
         (SELECT DISTINCT store, product_id FROM subscriptions WHERE product_id != ''
          UNION SELECT store, product_id FROM products) k
       LEFT JOIN products p ON p.store = k.store AND p.product_id = k.product_id
       ORDER BY k.store, k.product_id`
  ).all();
  return results.map((r) => ({ store: r.store, productId: r.product_id, name: r.name, source: r.source }));
}
__name(listProducts, "listProducts");
async function hasName(db, store, productId) {
  return await db.prepare("SELECT 1 AS x FROM products WHERE store = ? AND product_id = ?").bind(store, productId).first() !== null;
}
__name(hasName, "hasName");
async function ensureStripeName(env, priceId, fetcher = fetch, now = Date.now()) {
  if (!priceId || !env.STRIPE_SECRET_KEY) return;
  try {
    if (await hasName(env.DB, "stripe", priceId)) return;
    const price = await stripeClient(env, fetcher).prices.retrieve(priceId, { expand: ["product"] });
    const product = price.product;
    const name = typeof product === "object" && product !== null && !("deleted" in product && product.deleted) && "name" in product ? product.name : price.nickname;
    if (name) await setProductName(env.DB, "stripe", priceId, name, "store", now);
  } catch (err) {
    console.warn(`revtile: could not name Stripe price ${priceId}`, err);
  }
}
__name(ensureStripeName, "ensureStripeName");
async function listPlayTitles(env, fetcher = fetch) {
  const out = /* @__PURE__ */ new Map();
  if (!env.GOOGLE_PLAY_PACKAGE_NAME || !env.GOOGLE_SERVICE_ACCOUNT_JSON) return out;
  const token = await googleAccessToken(env.GOOGLE_SERVICE_ACCOUNT_JSON, ANDROID_PUBLISHER_SCOPE, fetcher);
  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(env.GOOGLE_PLAY_PACKAGE_NAME)}/subscriptions`;
  let pageToken = null;
  for (let page2 = 0; page2 < 20; page2++) {
    const url = pageToken ? `${base}?pageToken=${encodeURIComponent(pageToken)}` : base;
    const res = await fetcher(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Play subscriptions.list answered ${res.status}`);
    const body = await res.json();
    for (const s of body.subscriptions ?? []) {
      const listings = s.listings ?? [];
      const title = (listings.find((l) => l.languageCode === "en-US") ?? listings[0])?.title;
      if (s.productId && title) out.set(s.productId, title);
    }
    pageToken = body.nextPageToken ?? null;
    if (!pageToken) break;
  }
  return out;
}
__name(listPlayTitles, "listPlayTitles");
async function syncProducts(env, fetcher = fetch, now = Date.now()) {
  const seen = await listProducts(env.DB);
  const play = await listPlayTitles(env, fetcher);
  for (const p of seen) {
    if (p.source === "owner") continue;
    if (p.store === "google_play") {
      const title = play.get(p.productId);
      if (title) await setProductName(env.DB, "google_play", p.productId, title, "store", now);
    } else if (p.store === "stripe" && p.name === null) {
      await ensureStripeName(env, p.productId, fetcher, now);
    }
  }
  const after = await listProducts(env.DB);
  const named = after.filter((p) => p.name !== null).length;
  return { named, unnamed: after.length - named };
}
__name(syncProducts, "syncProducts");

// src/push.ts
var EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
var BATCH = 100;
function errorText(err) {
  return err instanceof Error ? err.message : String(err);
}
__name(errorText, "errorText");
function redactTokens(s) {
  return s.replace(/Expo(?:nent)?PushToken\[[^\]]*\]/g, "ExpoPushToken[\u2026]");
}
__name(redactTokens, "redactTokens");
function isRecord(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
__name(isRecord, "isRecord");
function ticketOf(v) {
  if (!isRecord(v)) return { status: "error", message: "Expo answered no ticket for this device", error: null };
  if (v.status === "ok") return { status: "ok" };
  const message = redactTokens(typeof v.message === "string" ? v.message : "Expo refused the push");
  const error = isRecord(v.details) && typeof v.details.error === "string" ? v.details.error : null;
  return { status: "error", message, error };
}
__name(ticketOf, "ticketOf");
async function sendBatch(messages, fetcher, split = true) {
  const fail = /* @__PURE__ */ __name((message) => messages.map(() => ({ status: "error", message, error: null })), "fail");
  let res;
  try {
    res = await fetcher(EXPO_PUSH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(messages)
    });
  } catch (err) {
    return fail(`Expo could not be reached: ${errorText(err)}`);
  }
  if (!res.ok) {
    let body2 = null;
    try {
      body2 = await res.json();
    } catch {
    }
    const first = isRecord(body2) && Array.isArray(body2.errors) && isRecord(body2.errors[0]) ? body2.errors[0] : null;
    const code = first && typeof first.code === "string" ? first.code : null;
    if (split && code === "PUSH_TOO_MANY_EXPERIENCE_IDS" && first && isRecord(first.details)) {
      const out = messages.map(() => ({ status: "error", message: "Expo named no project for this device", error: null }));
      for (const tokens of Object.values(first.details)) {
        if (!Array.isArray(tokens)) continue;
        const idx = messages.map((m, i) => tokens.includes(m.to) ? i : -1).filter((i) => i >= 0);
        if (!idx.length) continue;
        const tickets = await sendBatch(idx.map((i) => messages[i]), fetcher, false);
        idx.forEach((i, j) => {
          out[i] = tickets[j] ?? out[i];
        });
      }
      return out;
    }
    const message = first && typeof first.message === "string" ? redactTokens(first.message) : null;
    return fail(`Expo answered HTTP ${res.status}${code ? ` ${code}` : ""}${message ? `: ${message}` : ""}`);
  }
  let body;
  try {
    body = await res.json();
  } catch {
    return fail("Expo answered something that is not JSON");
  }
  const data = isRecord(body) && Array.isArray(body.data) ? body.data : null;
  if (!data) return fail("Expo answered without tickets");
  return messages.map((_, i) => ticketOf(data[i]));
}
__name(sendBatch, "sendBatch");
async function deliver(env, devices, message, fetcher, now = Date.now) {
  const out = [];
  const targets = devices.filter((d) => d.pushToken !== null && d.pushToken !== "");
  for (let i = 0; i < targets.length; i += BATCH) {
    const slice = targets.slice(i, i + BATCH);
    const tickets = await sendBatch(slice.map((d) => ({ to: d.pushToken, ...message, sound: "default", data: { revtileDevice: d.id } })), fetcher);
    for (const [j, d] of slice.entries()) {
      const t = tickets[j] ?? { status: "error", message: "Expo answered no ticket for this device", error: null };
      out.push(t);
      try {
        if (t.status === "ok") await recordPushResult(env.DB, d.id, { at: now(), error: null, clearToken: false });
        else {
          const unregistered = t.error === "DeviceNotRegistered";
          await recordPushResult(env.DB, d.id, { at: now(), error: t.error ? `${t.error}: ${t.message}` : t.message, clearToken: unregistered });
        }
      } catch (err) {
        console.warn("revtile: could not record a push result", err);
      }
    }
  }
  return out;
}
__name(deliver, "deliver");
async function notifyDevices(env, sub, event, fetcher = fetch) {
  try {
    const devices = await pushTargets(env.DB, event.type, sub.environment);
    if (devices.length === 0) return;
    const message = notificationFor({
      type: event.type,
      store: sub.store,
      environment: sub.environment,
      productName: await productName(env.DB, sub.store, sub.productId),
      priceMicros: event.priceMicros,
      currency: event.currency
    });
    await deliver(env, devices, message, fetcher);
  } catch (err) {
    console.warn("revtile: push failed", err);
  }
}
__name(notifyDevices, "notifyDevices");
async function sendTest(env, device, fetcher = fetch) {
  if (!device.pushToken) return { ok: false, error: "this device has not registered for notifications yet" };
  const [t] = await deliver(env, [device], { title: "RevTile \u{1F996}", body: "Test notification: sales will land here." }, fetcher);
  if (!t) return { ok: false, error: "nothing was sent" };
  return t.status === "ok" ? { ok: true, error: null } : { ok: false, error: t.message };
}
__name(sendTest, "sendTest");

// src/record.ts
async function recordChange(env, ctx, sub, event, fetcher = fetch, opts = {}) {
  const result = await d1Store(env.DB).applyChange(sub, event);
  if (!result.duplicate) {
    ctx.waitUntil(mirrorToPosthog(env, { subscription: result.subscription, event }, fetcher));
    if (opts.notify !== false) ctx.waitUntil(notifyDevices(env, result.subscription, event, fetcher));
  }
  return result;
}
__name(recordChange, "recordChange");

// src/apple/jws.ts
init_performance2();
var APPLE_ROOT_CA_G3_BASE64 = "MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==";
var APPLE_INTERMEDIATE_MARKER_OID = "1.2.840.113635.100.6.2.1";
var APPLE_LEAF_MARKER_OID = "1.2.840.113635.100.6.11.1";
var OID_EC_PUBLIC_KEY = "1.2.840.10045.2.1";
var OID_P256 = "1.2.840.10045.3.1.7";
var OID_P384 = "1.3.132.0.34";
var OID_ECDSA_SHA256 = "1.2.840.10045.4.3.2";
var OID_ECDSA_SHA384 = "1.2.840.10045.4.3.3";
function base64ToBytes(b642) {
  const binary = atob(b642);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}
__name(base64ToBytes, "base64ToBytes");
function base64urlToBytes(b64url) {
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - b64url.length % 4) % 4);
  return base64ToBytes(padded);
}
__name(base64urlToBytes, "base64urlToBytes");
function bufferOf(bytes) {
  const buf = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buf).set(bytes);
  return buf;
}
__name(bufferOf, "bufferOf");
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord2, "isRecord");
function decodeJWSPayload(jws) {
  const parts = jws.split(".");
  if (parts.length !== 3) throw new Error("Invalid JWS format: expected 3 parts");
  const parsed = JSON.parse(new TextDecoder().decode(base64urlToBytes(parts[1] ?? "")));
  if (!isRecord2(parsed)) throw new Error("JWS payload is not a JSON object");
  return parsed;
}
__name(decodeJWSPayload, "decodeJWSPayload");
function readDer(data, offset) {
  const tag = data[offset];
  const first = data[offset + 1];
  if (tag === void 0 || first === void 0) throw new Error("DER: truncated element");
  let length = 0;
  let header = 2;
  if (first < 128) {
    length = first;
  } else {
    const n = first & 127;
    if (n === 0 || n > 4) throw new Error("DER: unsupported length");
    for (let i = 0; i < n; i++) {
      const b = data[offset + 2 + i];
      if (b === void 0) throw new Error("DER: truncated length");
      length = length * 256 + b;
    }
    header = 2 + n;
  }
  const end = offset + header + length;
  if (end > data.length) throw new Error("DER: element runs past its parent");
  return { tag, contents: data.subarray(offset + header, end), raw: data.subarray(offset, end) };
}
__name(readDer, "readDer");
function children(parent) {
  const out = [];
  let offset = 0;
  while (offset < parent.length) {
    const el = readDer(parent, offset);
    out.push(el);
    offset += el.raw.length;
  }
  return out;
}
__name(children, "children");
function oidString(contents) {
  const first = contents[0];
  if (first === void 0) throw new Error("DER: empty OID");
  const parts = [Math.floor(first / 40), first % 40];
  let value = 0;
  for (let i = 1; i < contents.length; i++) {
    const b = contents[i] ?? 0;
    value = value * 128 + (b & 127);
    if ((b & 128) === 0) {
      parts.push(value);
      value = 0;
    }
  }
  return parts.join(".");
}
__name(oidString, "oidString");
function expectTag(el, tag, what) {
  if (!el || el.tag !== tag) throw new Error(`Certificate: ${what} missing or malformed`);
  return el;
}
__name(expectTag, "expectTag");
function parseTime(el) {
  const text2 = new TextDecoder().decode(el.contents);
  let m;
  if (el.tag === 23) {
    m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(text2);
    if (!m) throw new Error("Certificate: bad UTCTime");
    const yy = Number(m[1]);
    return Date.UTC(yy >= 50 ? 1900 + yy : 2e3 + yy, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
  }
  if (el.tag === 24) {
    m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(text2);
    if (!m) throw new Error("Certificate: bad GeneralizedTime");
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
  }
  throw new Error("Certificate: validity is not a time");
}
__name(parseTime, "parseTime");
function parseCertificate(der) {
  const cert = expectTag(readDer(der, 0), 48, "certificate");
  const [tbsEl, sigAlgEl, sigEl] = children(cert.contents);
  const tbs = expectTag(tbsEl, 48, "tbsCertificate");
  const sigAlg = expectTag(sigAlgEl, 48, "signatureAlgorithm");
  const sigBits = expectTag(sigEl, 3, "signatureValue");
  const fields = children(tbs.contents);
  const start = fields[0]?.tag === 160 ? 1 : 0;
  const validity = expectTag(fields[start + 3], 48, "validity");
  const spkiEl = expectTag(fields[start + 5], 48, "subjectPublicKeyInfo");
  const [notBeforeEl, notAfterEl] = children(validity.contents);
  if (!notBeforeEl || !notAfterEl) throw new Error("Certificate: validity malformed");
  const [algId] = children(spkiEl.contents);
  const [keyType, curveOid] = children(expectTag(algId, 48, "SPKI algorithm").contents);
  if (oidString(expectTag(keyType, 6, "SPKI key type").contents) !== OID_EC_PUBLIC_KEY) {
    throw new Error("Certificate: key is not an EC key");
  }
  const curveName = oidString(expectTag(curveOid, 6, "SPKI curve").contents);
  const curve = curveName === OID_P256 ? "P-256" : curveName === OID_P384 ? "P-384" : null;
  if (!curve) throw new Error(`Certificate: unsupported curve ${curveName}`);
  const extensions = /* @__PURE__ */ new Set();
  const extWrapper = fields.slice(start + 6).find((f) => f.tag === 163);
  if (extWrapper) {
    const extSeq = expectTag(children(extWrapper.contents)[0], 48, "extensions");
    for (const ext of children(extSeq.contents)) {
      const [id] = children(ext.contents);
      extensions.add(oidString(expectTag(id, 6, "extension id").contents));
    }
  }
  const [sigAlgOid] = children(sigAlg.contents);
  return {
    tbs: tbs.raw,
    signatureAlgorithm: oidString(expectTag(sigAlgOid, 6, "signature algorithm").contents),
    // BIT STRING: a leading unused-bits byte, then the DER ECDSA-Sig-Value.
    signature: sigBits.contents.subarray(1),
    spki: spkiEl.raw,
    curve,
    notBefore: parseTime(notBeforeEl),
    notAfter: parseTime(notAfterEl),
    extensions
  };
}
__name(parseCertificate, "parseCertificate");
function derEcdsaSignatureToRaw(der, componentLength) {
  const seq = readDer(der, 0);
  if (seq.tag !== 48) throw new Error("ECDSA signature is not a DER SEQUENCE");
  const [r, s] = children(seq.contents);
  if (r?.tag !== 2 || s?.tag !== 2) throw new Error("ECDSA signature components are not INTEGERs");
  const out = new Uint8Array(componentLength * 2);
  for (const [idx, int] of [r, s].entries()) {
    let bytes = int.contents;
    while (bytes.length > componentLength && bytes[0] === 0) bytes = bytes.subarray(1);
    if (bytes.length > componentLength) throw new Error("ECDSA signature component too long");
    out.set(bytes, idx * componentLength + (componentLength - bytes.length));
  }
  return out;
}
__name(derEcdsaSignatureToRaw, "derEcdsaSignatureToRaw");
function importKey(cert) {
  return crypto.subtle.importKey("spki", bufferOf(cert.spki), { name: "ECDSA", namedCurve: cert.curve }, false, ["verify"]);
}
__name(importKey, "importKey");
async function verifyCertSignature(certDer, issuerDer) {
  const cert = parseCertificate(certDer);
  const issuer = parseCertificate(issuerDer);
  const hash = cert.signatureAlgorithm === OID_ECDSA_SHA384 ? "SHA-384" : cert.signatureAlgorithm === OID_ECDSA_SHA256 ? "SHA-256" : null;
  if (!hash) throw new Error(`Unsupported certificate signature algorithm ${cert.signatureAlgorithm}`);
  const raw2 = derEcdsaSignatureToRaw(cert.signature, issuer.curve === "P-384" ? 48 : 32);
  return crypto.subtle.verify({ name: "ECDSA", hash }, await importKey(issuer), bufferOf(raw2), bufferOf(cert.tbs));
}
__name(verifyCertSignature, "verifyCertSignature");
function bytesEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
__name(bytesEqual, "bytesEqual");
async function verifyAppleJWS(jws, trustAnchorDer) {
  const parts = jws.split(".");
  if (parts.length !== 3) throw new Error("Invalid JWS format: expected 3 parts");
  const [headerB64 = "", payloadB64 = "", signatureB64 = ""] = parts;
  const header = JSON.parse(new TextDecoder().decode(base64urlToBytes(headerB64)));
  if (!isRecord2(header)) throw new Error("JWS header is not a JSON object");
  if (header.alg !== "ES256") throw new Error(`Unexpected JWS algorithm: ${String(header.alg)}`);
  const x5c = header.x5c;
  if (!Array.isArray(x5c) || x5c.length !== 3 || !x5c.every((c) => typeof c === "string")) {
    throw new Error("JWS header must carry an x5c chain of exactly 3 certificates");
  }
  const ders = x5c.map(base64ToBytes);
  const [leafDer, intermediateDer, rootDer] = ders;
  const anchor = trustAnchorDer ?? base64ToBytes(APPLE_ROOT_CA_G3_BASE64);
  if (!bytesEqual(rootDer, anchor)) throw new Error("Certificate chain root does not match the trust anchor");
  const payload = decodeJWSPayload(jws);
  const at = typeof payload.signedDate === "number" ? payload.signedDate : Date.now();
  const leaf = parseCertificate(leafDer);
  const intermediate = parseCertificate(intermediateDer);
  const root = parseCertificate(rootDer);
  for (const [name, cert] of [["leaf", leaf], ["intermediate", intermediate], ["root", root]]) {
    if (at < cert.notBefore || at > cert.notAfter) throw new Error(`Certificate ${name} is not valid at the payload's signedDate`);
  }
  if (!intermediate.extensions.has(APPLE_INTERMEDIATE_MARKER_OID)) throw new Error("Intermediate certificate lacks the Apple marker extension");
  if (!leaf.extensions.has(APPLE_LEAF_MARKER_OID)) throw new Error("Leaf certificate lacks the Apple App Store marker extension");
  if (!await verifyCertSignature(leafDer, intermediateDer)) throw new Error("Certificate chain verification failed at the leaf");
  if (!await verifyCertSignature(intermediateDer, rootDer)) throw new Error("Certificate chain verification failed at the intermediate");
  if (!await verifyCertSignature(rootDer, rootDer)) throw new Error("Root certificate is not self-signed");
  if (leaf.curve !== "P-256") throw new Error("Leaf key is not P-256, as ES256 requires");
  const ok = await crypto.subtle.verify(
    { name: "ECDSA", hash: "SHA-256" },
    await importKey(leaf),
    bufferOf(base64urlToBytes(signatureB64)),
    bufferOf(new TextEncoder().encode(`${headerB64}.${payloadB64}`))
  );
  if (!ok) throw new Error("JWS signature verification failed");
  return payload;
}
__name(verifyAppleJWS, "verifyAppleJWS");

// src/apple/map.ts
init_performance2();
var AppleShapeError = class extends Error {
  static {
    __name(this, "AppleShapeError");
  }
};
function isRecord3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord3, "isRecord");
function str(o, k) {
  const v = o[k];
  return typeof v === "string" ? v : void 0;
}
__name(str, "str");
function num(o, k) {
  const v = o[k];
  return typeof v === "number" && Number.isFinite(v) ? v : void 0;
}
__name(num, "num");
function need(v, what) {
  if (v === void 0) throw new AppleShapeError(`Apple payload lacks ${what}`);
  return v;
}
__name(need, "need");
function parseNotification(o) {
  const d = o.data;
  const data = isRecord3(d) ? {
    appAppleId: num(d, "appAppleId"),
    bundleId: str(d, "bundleId"),
    bundleVersion: str(d, "bundleVersion"),
    environment: str(d, "environment"),
    signedTransactionInfo: str(d, "signedTransactionInfo"),
    signedRenewalInfo: str(d, "signedRenewalInfo"),
    status: num(d, "status")
  } : void 0;
  return {
    notificationType: need(str(o, "notificationType"), "notificationType"),
    subtype: str(o, "subtype"),
    notificationUUID: need(str(o, "notificationUUID"), "notificationUUID"),
    version: str(o, "version"),
    signedDate: need(num(o, "signedDate"), "signedDate"),
    data
  };
}
__name(parseNotification, "parseNotification");
function parseTransaction(o) {
  return {
    transactionId: need(str(o, "transactionId"), "transactionId"),
    originalTransactionId: need(str(o, "originalTransactionId"), "originalTransactionId"),
    bundleId: need(str(o, "bundleId"), "bundleId"),
    productId: need(str(o, "productId"), "productId"),
    type: need(str(o, "type"), "type"),
    environment: need(str(o, "environment"), "environment"),
    purchaseDate: need(num(o, "purchaseDate"), "purchaseDate"),
    originalPurchaseDate: num(o, "originalPurchaseDate"),
    expiresDate: num(o, "expiresDate"),
    signedDate: num(o, "signedDate"),
    price: num(o, "price"),
    currency: str(o, "currency"),
    offerType: num(o, "offerType"),
    offerDiscountType: str(o, "offerDiscountType"),
    appAccountToken: str(o, "appAccountToken"),
    revocationDate: num(o, "revocationDate"),
    revocationReason: num(o, "revocationReason"),
    inAppOwnershipType: str(o, "inAppOwnershipType")
  };
}
__name(parseTransaction, "parseTransaction");
function parseRenewal(o) {
  const retry = o.isInBillingRetryPeriod;
  return {
    originalTransactionId: need(str(o, "originalTransactionId"), "originalTransactionId"),
    productId: str(o, "productId"),
    autoRenewProductId: str(o, "autoRenewProductId"),
    autoRenewStatus: num(o, "autoRenewStatus"),
    environment: str(o, "environment"),
    expirationIntent: num(o, "expirationIntent"),
    gracePeriodExpiresDate: num(o, "gracePeriodExpiresDate"),
    isInBillingRetryPeriod: typeof retry === "boolean" ? retry : void 0,
    renewalDate: num(o, "renewalDate"),
    renewalPrice: num(o, "renewalPrice"),
    currency: str(o, "currency"),
    signedDate: num(o, "signedDate")
  };
}
__name(parseRenewal, "parseRenewal");
var AUTO_RENEWABLE = "Auto-Renewable Subscription";
var NO_PRIOR = { lastPeriodEvent: null };
function isFreeTrial(tx) {
  return tx.offerType === 1 && (tx.offerDiscountType === "FREE_TRIAL" || tx.price === 0);
}
__name(isFreeTrial, "isFreeTrial");
function appleEnvironment(env) {
  return env === "Production" ? "production" : "sandbox";
}
__name(appleEnvironment, "appleEnvironment");
var micros = /* @__PURE__ */ __name((milliunits) => milliunits === void 0 ? null : milliunits * 1e3, "micros");
function transactionEventKey(tx, kind) {
  return `apple:${tx.transactionId}:${kind}`;
}
__name(transactionEventKey, "transactionEventKey");
function periodEvent(tx, prior, firstSighting, recovery) {
  if (isFreeTrial(tx)) return "trial_started";
  if (prior.lastPeriodEvent === null) return firstSighting;
  if (prior.lastPeriodEvent === "trial_started") return "converted";
  return recovery ? "recovered" : "renewed";
}
__name(periodEvent, "periodEvent");
function liveStatus(tx, renewal, atMs) {
  if (renewal?.isInBillingRetryPeriod) {
    const grace = renewal.gracePeriodExpiresDate;
    return grace !== void 0 && grace > atMs ? { status: "grace", graceUntil: isoUtc(grace) } : { status: "past_due", graceUntil: null };
  }
  return { status: isFreeTrial(tx) ? "trialing" : "active", graceUntil: null };
}
__name(liveStatus, "liveStatus");
function baseSub(tx, renewal, userId) {
  const recurring = isFreeTrial(tx) ? { price: micros(renewal?.renewalPrice), currency: renewal?.currency ?? null } : { price: micros(tx.price ?? renewal?.renewalPrice), currency: tx.currency ?? renewal?.currency ?? null };
  return {
    store: "apple",
    storeRef: tx.originalTransactionId,
    userId,
    productId: tx.productId,
    status: "active",
    periodStart: isoUtc(tx.purchaseDate),
    periodEnd: tx.expiresDate === void 0 ? null : isoUtc(tx.expiresDate),
    graceUntil: null,
    autoRenew: renewal ? renewal.autoRenewStatus !== 0 : true,
    priceMicros: recurring.price,
    currency: recurring.currency,
    environment: appleEnvironment(tx.environment)
  };
}
__name(baseSub, "baseSub");
function ev(tx, type, storeType, occurredMs, payloadHash, charged) {
  return {
    store: "apple",
    storeRef: tx.originalTransactionId,
    type,
    storeType,
    occurredAt: isoUtc(occurredMs),
    // Only events where money moved carry a price; a trial start carries its zero.
    priceMicros: charged ? micros(tx.price) : null,
    currency: charged ? tx.currency ?? null : null,
    payloadHash
  };
}
__name(ev, "ev");
function appleChange(notification, tx, renewal, payloadHash, prior = NO_PRIOR) {
  const { notificationType: type, subtype } = notification;
  const storeType = subtype ? `${type}/${subtype}` : type;
  const at = notification.signedDate;
  const userId = tx.appAccountToken ?? null;
  const sub = baseSub(tx, renewal, userId);
  switch (type) {
    case "SUBSCRIBED":
    case "DID_RENEW": {
      const event = type === "SUBSCRIBED" ? isFreeTrial(tx) ? "trial_started" : "started" : periodEvent(tx, prior, "renewed", subtype === "BILLING_RECOVERY");
      return {
        sub: { ...sub, status: isFreeTrial(tx) ? "trialing" : "active", graceUntil: null },
        event: ev(tx, event, storeType, tx.purchaseDate, transactionEventKey(tx, "period"), true)
      };
    }
    case "DID_CHANGE_RENEWAL_STATUS": {
      if (subtype !== "AUTO_RENEW_DISABLED" && subtype !== "AUTO_RENEW_ENABLED") return null;
      const disabled = subtype === "AUTO_RENEW_DISABLED";
      return {
        sub: { ...sub, ...liveStatus(tx, renewal, at), autoRenew: !disabled },
        event: ev(tx, disabled ? "canceled" : "uncanceled", storeType, at, payloadHash, false)
      };
    }
    case "DID_FAIL_TO_RENEW": {
      const grace = subtype === "GRACE_PERIOD" && renewal?.gracePeriodExpiresDate !== void 0;
      return {
        sub: {
          ...sub,
          status: grace ? "grace" : "past_due",
          graceUntil: grace && renewal?.gracePeriodExpiresDate !== void 0 ? isoUtc(renewal.gracePeriodExpiresDate) : null
        },
        event: ev(tx, "billing_issue", storeType, at, payloadHash, false)
      };
    }
    case "EXPIRED":
    case "GRACE_PERIOD_EXPIRED":
      return {
        sub: { ...sub, status: "expired", graceUntil: null, autoRenew: false },
        event: ev(tx, "expired", storeType, at, transactionEventKey(tx, "expired"), false)
      };
    case "REFUND":
    case "REVOKE":
      return {
        sub: { ...sub, status: "refunded", graceUntil: null, autoRenew: false },
        event: ev(tx, "refunded", storeType, tx.revocationDate ?? at, transactionEventKey(tx, "refunded"), true)
      };
    case "REFUND_REVERSED":
      return {
        sub: { ...sub, ...liveStatus(tx, renewal, at) },
        event: ev(tx, "recovered", storeType, at, payloadHash, true)
      };
    default:
      return null;
  }
}
__name(appleChange, "appleChange");
function appleTransactionChange(tx, renewal, opts) {
  const userId = tx.appAccountToken ?? opts.userId;
  const sub = baseSub(tx, renewal, userId);
  if (tx.revocationDate !== void 0) {
    return {
      sub: { ...sub, status: "refunded", autoRenew: false },
      event: ev(tx, "refunded", opts.storeType, tx.revocationDate, transactionEventKey(tx, "refunded"), true)
    };
  }
  if (tx.expiresDate !== void 0 && tx.expiresDate <= opts.nowMs) {
    const retry = liveStatus(tx, renewal, opts.nowMs);
    if (retry.status === "grace" || retry.status === "past_due") {
      return { sub: { ...sub, ...retry }, event: ev(tx, "billing_issue", opts.storeType, opts.nowMs, `apple:${tx.transactionId}:billing_issue`, false) };
    }
    return {
      sub: { ...sub, status: "expired", autoRenew: false },
      event: ev(tx, "expired", opts.storeType, tx.expiresDate, transactionEventKey(tx, "expired"), false)
    };
  }
  return {
    sub: { ...sub, status: isFreeTrial(tx) ? "trialing" : "active" },
    event: ev(tx, periodEvent(tx, opts.prior ?? NO_PRIOR, "started", false), opts.storeType, tx.purchaseDate, transactionEventKey(tx, "period"), true)
  };
}
__name(appleTransactionChange, "appleTransactionChange");

// src/apple/routes.ts
var PERIOD_EVENTS = ["started", "trial_started", "converted", "renewed", "recovered"];
async function priorOf(db, originalTransactionId) {
  const row = await db.prepare(
    `SELECT e.type AS type FROM events e JOIN subscriptions s ON s.id = e.subscription_id
       WHERE s.store = 'apple' AND s.store_ref = ? AND e.type IN (${PERIOD_EVENTS.map(() => "?").join(", ")})
       ORDER BY e.occurred_at DESC LIMIT 1`
  ).bind(originalTransactionId, ...PERIOD_EVENTS).first();
  return { lastPeriodEvent: row?.type ?? null };
}
__name(priorOf, "priorOf");
async function bodyField(c, field) {
  try {
    const body = await c.req.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
    const record = Object.fromEntries(Object.entries(body));
    return typeof record[field] === "string" ? record : null;
  } catch {
    return null;
  }
}
__name(bodyField, "bodyField");
async function verified(jws, anchor, what) {
  try {
    return await verifyAppleJWS(jws, anchor);
  } catch (err) {
    console.warn(`revtile: Apple ${what} failed verification: ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}
__name(verified, "verified");
var unauthorized = /* @__PURE__ */ __name((c) => c.json({ error: "unauthorized" }, 401), "unauthorized");
async function processAppleNotification(env, ctx, signedPayload, opts) {
  const bundleId = env.APPLE_BUNDLE_ID;
  const anchor = opts.appleTrustAnchorDer;
  const unauthorizedOutcome = { kind: "unauthorized" };
  const outer = await verified(signedPayload, anchor, "notification");
  if (!outer) return unauthorizedOutcome;
  let notification;
  try {
    notification = parseNotification(outer);
  } catch (err) {
    if (err instanceof AppleShapeError) return { kind: "malformed", message: err.message };
    throw err;
  }
  const kind = notification.subtype ? `${notification.notificationType}/${notification.subtype}` : notification.notificationType;
  const pipeSeen = /* @__PURE__ */ __name(async () => {
    if (opts.markPipeSeen !== false) await d1Store(env.DB).markPipeSeen("apple", kind, isoUtc(opts.now()));
  }, "pipeSeen");
  const data = notification.data;
  if (!data) {
    await pipeSeen();
    console.log(`revtile: Apple ${kind} carries no data; nothing to record`);
    return { kind: "nothing" };
  }
  if (data.bundleId !== bundleId) {
    console.warn(`revtile: Apple notification for bundle ${String(data.bundleId)} refused`);
    return unauthorizedOutcome;
  }
  await pipeSeen();
  const signedTx = data.signedTransactionInfo;
  if (!signedTx) {
    console.log(`revtile: Apple ${notification.notificationType} carries no transaction; nothing to record`);
    return { kind: "nothing" };
  }
  const txPayload = await verified(signedTx, anchor, "transaction");
  if (!txPayload) return unauthorizedOutcome;
  const signedRenewal = data.signedRenewalInfo;
  const renewalPayload = signedRenewal ? await verified(signedRenewal, anchor, "renewal info") : null;
  if (signedRenewal && !renewalPayload) return unauthorizedOutcome;
  let tx;
  let renewal;
  try {
    tx = parseTransaction(txPayload);
    renewal = renewalPayload ? parseRenewal(renewalPayload) : null;
  } catch (err) {
    if (err instanceof AppleShapeError) return { kind: "malformed", message: err.message };
    throw err;
  }
  if (tx.bundleId !== bundleId) return unauthorizedOutcome;
  if (renewal && renewal.originalTransactionId !== tx.originalTransactionId) return unauthorizedOutcome;
  if (tx.type !== AUTO_RENEWABLE) {
    console.log(`revtile: Apple ${notification.notificationType} for a ${tx.type}; RevTile tracks subscriptions only`);
    return { kind: "nothing" };
  }
  const change = appleChange(notification, tx, renewal, await sha256Hex(signedPayload), await priorOf(env.DB, tx.originalTransactionId));
  if (!change) {
    console.log(`revtile: Apple ${kind} changes nothing RevTile records`);
    return { kind: "nothing" };
  }
  const result = await recordChange(env, ctx, change.sub, change.event, opts.fetcher, { notify: opts.notify !== false });
  return { kind: "recorded", duplicate: result.duplicate };
}
__name(processAppleNotification, "processAppleNotification");
function appleRoutes(opts) {
  const app2 = new Hono3();
  const anchor = opts.appleTrustAnchorDer;
  const now = opts.now ?? Date.now;
  app2.use("*", async (c, next) => {
    if (!c.env.APPLE_BUNDLE_ID) return c.json({ error: "apple is not configured" }, 404);
    await next();
  });
  app2.post("/notifications", async (c) => {
    const body = await bodyField(c, "signedPayload");
    const signedPayload = body?.signedPayload;
    if (typeof signedPayload !== "string") return unauthorized(c);
    const outcome = await processAppleNotification(c.env, c.executionCtx, signedPayload, { ...opts, now });
    switch (outcome.kind) {
      case "unauthorized":
        return unauthorized(c);
      case "malformed":
        return c.json({ error: outcome.message }, 400);
      case "nothing":
        return c.json({ received: true });
      case "recorded":
        return c.json({ received: true, duplicate: outcome.duplicate });
    }
  });
  app2.post("/verify", async (c) => {
    const bundleId = c.env.APPLE_BUNDLE_ID;
    const caller = callerOf(c);
    if (caller === "refused") return unauthorized(c);
    const body = await bodyField(c, "signedTransaction");
    const signedTransaction = body?.signedTransaction;
    if (typeof signedTransaction !== "string") return unauthorized(c);
    const named = typeof body?.userId === "string" && body.userId !== "" ? body.userId : null;
    if (caller === "server" && !named) return c.json({ error: "userId is required from your server" }, 400);
    const bodyUser = caller === "server" ? named : null;
    const payload = await verified(signedTransaction, anchor, "signed transaction");
    if (!payload) return unauthorized(c);
    let tx;
    try {
      tx = parseTransaction(payload);
    } catch (err) {
      if (err instanceof AppleShapeError) return c.json({ error: err.message }, 400);
      throw err;
    }
    if (tx.bundleId !== bundleId) return unauthorized(c);
    if (tx.type !== AUTO_RENEWABLE) return c.json({ error: `RevTile tracks subscriptions only, not ${tx.type}` }, 400);
    if (bodyUser && !await mayBind(c.env.DB, tx.appAccountToken, bodyUser)) return c.json({ error: "belongs_to_another_account" }, 409);
    const nowMs = now();
    const change = appleTransactionChange(tx, null, {
      userId: bodyUser,
      nowMs,
      storeType: "VERIFY",
      prior: await priorOf(c.env.DB, tx.originalTransactionId)
    });
    const existing = await d1Store(c.env.DB).bySubscriptionRef("apple", tx.originalTransactionId);
    const lapsed = change.event.type === "expired" || change.event.type === "billing_issue";
    const { subscription: s, duplicate } = existing && lapsed ? { subscription: existing, duplicate: true } : await recordChange(c.env, c.executionCtx, change.sub, change.event, opts.fetcher);
    if (s.userId) await later(c, noteMilestone(c.env.DB, `purchase_verified:${s.environment}`, nowMs));
    return c.json({
      paying: isPaying(s, nowMs, renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      access: hasAccess(s, nowMs, renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      status: s.status,
      productId: s.productId,
      until: s.graceUntil && s.periodEnd && s.graceUntil > s.periodEnd ? s.graceUntil : s.periodEnd,
      environment: s.environment,
      duplicate
    });
  });
  return app2;
}
__name(appleRoutes, "appleRoutes");

// src/apple/server-api.ts
init_performance2();
var APPLE_API_PRODUCTION = "https://api.storekit.itunes.apple.com";
var APPLE_API_SANDBOX = "https://api.storekit-sandbox.itunes.apple.com";
var TOKEN_LIFETIME_SECONDS = 20 * 60;
function base64url2(bytes) {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(base64url2, "base64url");
var jsonPart = /* @__PURE__ */ __name((value) => base64url2(new TextEncoder().encode(JSON.stringify(value))), "jsonPart");
function pemBody(pem) {
  const body = pem.replace(/-----(BEGIN|END) [A-Z ]+-----/g, "").replace(/\\n/g, "").replace(/\s+/g, "");
  return base64ToBytes(body);
}
__name(pemBody, "pemBody");
function need2(value, name) {
  if (!value) throw new Error(`${name} is not set`);
  return value;
}
__name(need2, "need");
async function appleServerApiToken(env, nowMs = Date.now()) {
  const keyDer = pemBody(need2(env.APPLE_PRIVATE_KEY, "APPLE_PRIVATE_KEY"));
  const keyBuf = new ArrayBuffer(keyDer.byteLength);
  new Uint8Array(keyBuf).set(keyDer);
  const key = await crypto.subtle.importKey("pkcs8", keyBuf, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const iat = Math.floor(nowMs / 1e3);
  const header = { alg: "ES256", kid: need2(env.APPLE_KEY_ID, "APPLE_KEY_ID"), typ: "JWT" };
  const claims = {
    iss: need2(env.APPLE_ISSUER_ID, "APPLE_ISSUER_ID"),
    iat,
    exp: iat + TOKEN_LIFETIME_SECONDS,
    aud: "appstoreconnect-v1",
    bid: need2(env.APPLE_BUNDLE_ID, "APPLE_BUNDLE_ID")
  };
  const signingInput = `${jsonPart(header)}.${jsonPart(claims)}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${base64url2(new Uint8Array(sig))}`;
}
__name(appleServerApiToken, "appleServerApiToken");
async function call(env, sandbox, method, path, fetcher, body) {
  const url = `${sandbox ? APPLE_API_SANDBOX : APPLE_API_PRODUCTION}${path}`;
  const headers = { Authorization: `Bearer ${await appleServerApiToken(env)}` };
  const init = { method, headers };
  if (body !== void 0) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetcher(url, init);
  if (!res.ok) throw new Error(`App Store Server API ${method} ${path.replace(/\?.*$/, "")} answered ${res.status}`);
  return res.json();
}
__name(call, "call");
function isRecord4(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
__name(isRecord4, "isRecord");
async function getSubscriptionStatuses(env, originalTransactionId, sandbox, fetcher = fetch, trustAnchorDer) {
  const body = await call(env, sandbox, "GET", `/inApps/v1/subscriptions/${encodeURIComponent(originalTransactionId)}`, fetcher);
  const groups = isRecord4(body) && Array.isArray(body.data) ? body.data : [];
  for (const group of groups) {
    const last = isRecord4(group) && Array.isArray(group.lastTransactions) ? group.lastTransactions : [];
    for (const item of last) {
      if (!isRecord4(item) || item.originalTransactionId !== originalTransactionId) continue;
      const signedTransactionInfo = item.signedTransactionInfo;
      if (typeof signedTransactionInfo !== "string") continue;
      const transaction = parseTransaction(await verifyAppleJWS(signedTransactionInfo, trustAnchorDer));
      const renewal = typeof item.signedRenewalInfo === "string" ? parseRenewal(await verifyAppleJWS(item.signedRenewalInfo, trustAnchorDer)) : null;
      return { status: typeof item.status === "number" ? item.status : null, transaction, renewal, signedTransactionInfo };
    }
  }
  return null;
}
__name(getSubscriptionStatuses, "getSubscriptionStatuses");
async function getNotificationHistory(env, window3, sandbox, fetcher = fetch) {
  const query = window3.paginationToken ? `?paginationToken=${encodeURIComponent(window3.paginationToken)}` : "";
  const body = await call(env, sandbox, "POST", `/inApps/v1/notifications/history${query}`, fetcher, { startDate: window3.startDate, endDate: window3.endDate });
  if (!isRecord4(body)) throw new Error("Apple answered the notification history with no object");
  const items = Array.isArray(body.notificationHistory) ? body.notificationHistory : [];
  const signedPayloads = items.flatMap((item) => isRecord4(item) && typeof item.signedPayload === "string" ? [item.signedPayload] : []);
  const more = body.hasMore === true && typeof body.paginationToken === "string" && body.paginationToken !== "";
  return { signedPayloads, paginationToken: more ? String(body.paginationToken) : null };
}
__name(getNotificationHistory, "getNotificationHistory");

// src/read-only.ts
init_performance2();
function readOnlyProblem(sql) {
  const s = sql.trim();
  if (!/^(SELECT|WITH)\b/i.test(s)) return "the query must start with SELECT or WITH";
  const scrubbed = s.replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"]|"")*"/g, '""');
  if (scrubbed.includes(";")) return "the query must be one statement";
  if (/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|TRUNCATE|GRANT|UPSERT)\b/i.test(scrubbed)) {
    return "the query must only read";
  }
  return null;
}
__name(readOnlyProblem, "readOnlyProblem");

// src/ingest.ts
init_performance2();
var STATUSES = ["active", "trialing", "grace", "past_due", "canceled", "expired", "refunded"];
var STATUS_FOR = {
  started: "active",
  trial_started: "trialing",
  converted: "active",
  renewed: "active",
  canceled: "active",
  uncanceled: "active",
  billing_issue: "past_due",
  recovered: "active",
  expired: "expired",
  refunded: "refunded"
};
function isRecord5(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
__name(isRecord5, "isRecord");
function text(v) {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}
__name(text, "text");
function time(v) {
  if (typeof v !== "string") return null;
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? isoUtc(ms) : null;
}
__name(time, "time");
async function parseIngest(body) {
  if (!isRecord5(body)) return { error: "the body must be a JSON object" };
  const store = body.store;
  if (!isStoreId(store)) return { error: "store must be apple, google_play or stripe" };
  const storeRef = text(body.storeRef);
  if (!storeRef) return { error: "storeRef must be a non-empty string (your id for the subscription)" };
  const productId = text(body.productId);
  if (!productId) return { error: "productId must be a non-empty string" };
  const type = body.type;
  if (!isEventType(type)) return { error: "type must be an event type (started, trial_started, converted, renewed, canceled, uncanceled, billing_issue, recovered, expired, refunded)" };
  const occurredAt = time(body.occurredAt);
  if (!occurredAt) return { error: "occurredAt must be an ISO-8601 time" };
  const environment = body.environment;
  if (environment !== "production" && environment !== "sandbox") return { error: "environment must be production or sandbox" };
  const eventId = text(body.eventId);
  if (!eventId) return { error: "eventId must be a non-empty string, unique per event" };
  const userId = body.userId === void 0 || body.userId === null ? null : text(body.userId);
  if (body.userId !== void 0 && body.userId !== null && !userId) return { error: "userId must be a non-empty string when given" };
  const priceMicros = body.priceMicros === void 0 || body.priceMicros === null ? null : body.priceMicros;
  if (priceMicros !== null && !(typeof priceMicros === "number" && Number.isInteger(priceMicros) && priceMicros >= 0)) return { error: "priceMicros must be a whole number of millionths when given" };
  const currency = body.currency === void 0 || body.currency === null ? null : body.currency;
  if (currency !== null && !(typeof currency === "string" && /^[A-Z]{3}$/.test(currency))) return { error: "currency must be an ISO 4217 code such as USD when given" };
  const periodEnd = body.periodEnd === void 0 || body.periodEnd === null ? null : time(body.periodEnd);
  if (body.periodEnd !== void 0 && body.periodEnd !== null && !periodEnd) return { error: "periodEnd must be an ISO-8601 time when given" };
  const status = body.status === void 0 ? STATUS_FOR[type] : body.status;
  if (!STATUSES.some((s) => s === status)) return { error: `status must be one of ${STATUSES.join(", ")} when given` };
  const statusOk = STATUSES.find((s) => s === status) ?? STATUS_FOR[type];
  const autoRenew = body.autoRenew === void 0 ? type !== "canceled" && type !== "expired" && type !== "refunded" : body.autoRenew;
  if (typeof autoRenew !== "boolean") return { error: "autoRenew must be true or false when given" };
  const productName2 = body.productName === void 0 || body.productName === null ? null : text(body.productName);
  return {
    sub: {
      store,
      storeRef,
      userId,
      productId,
      status: statusOk,
      periodStart: occurredAt,
      periodEnd,
      graceUntil: null,
      autoRenew,
      priceMicros,
      currency,
      environment
    },
    event: { store, storeRef, type, storeType: "ingest", occurredAt, priceMicros, currency, payloadHash: await sha256Hex(`ingest:${eventId}`) },
    productName: productName2,
    statusGiven: body.status !== void 0
  };
}
__name(parseIngest, "parseIngest");
var KEEPS_STATUS = /* @__PURE__ */ new Set(["canceled", "uncanceled"]);

// src/owner-keys.ts
init_performance2();

// src/pairing.ts
init_performance2();
function serverUrl(env, requestUrl) {
  const configured2 = env.REVTILE_URL?.trim();
  return (configured2 ? configured2 : new URL(requestUrl).origin).replace(/\/+$/, "");
}
__name(serverUrl, "serverUrl");
function pairUrlFor(server, token) {
  const name = new URL(server).host;
  return `revtile://pair?u=${encodeURIComponent(server)}&t=${encodeURIComponent(token)}&n=${encodeURIComponent(name)}`;
}
__name(pairUrlFor, "pairUrlFor");

// src/stripe/events.ts
init_performance2();
var STRIPE_EVENTS = [
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
  "charge.refunded",
  "checkout.session.completed"
];

// src/owner-keys.ts
var KEY_KINDS = ["google", "apple", "stripe"];
var NAMES = ["GOOGLE_SERVICE_ACCOUNT_JSON", "APPLE_PRIVATE_KEY", "APPLE_KEY_ID", "APPLE_ISSUER_ID", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"];
var LINK_MS = 15 * 6e4;
var CACHE_MS = 6e4;
var MAX_BYTES = 64 * 1024;
var hex = /* @__PURE__ */ __name((bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(""), "hex");
var unhex = /* @__PURE__ */ __name((s) => Uint8Array.from(s.match(/../g) ?? [], (h) => parseInt(h, 16)), "unhex");
var b64 = /* @__PURE__ */ __name((bytes) => btoa(String.fromCharCode(...bytes)), "b64");
var unb64 = /* @__PURE__ */ __name((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), "unb64");
async function aesKey(secret) {
  const raw2 = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`revtile-owner-keys:${secret}`));
  return crypto.subtle.importKey("raw", raw2, "AES-GCM", false, ["encrypt", "decrypt"]);
}
__name(aesKey, "aesKey");
async function seal(secret, name, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(name) }, await aesKey(secret), new TextEncoder().encode(value));
  return { ciphertext: b64(new Uint8Array(out)), iv: hex(iv) };
}
__name(seal, "seal");
async function open(secret, name, ciphertext, iv) {
  const out = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unhex(iv), additionalData: new TextEncoder().encode(name) }, await aesKey(secret), unb64(ciphertext));
  return new TextDecoder().decode(out);
}
__name(open, "open");
async function sha2562(s) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
}
__name(sha2562, "sha256");
var cache = null;
function forgetOwnerKeys() {
  cache = null;
}
__name(forgetOwnerKeys, "forgetOwnerKeys");
async function storedKeys(env) {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.values;
  const values = {};
  const secret = env.REVTILE_KEY_SECRET;
  if (secret) {
    const { results } = await env.DB.prepare("SELECT name, ciphertext, iv FROM owner_keys").all();
    for (const r of results) {
      if (!NAMES.includes(r.name)) continue;
      try {
        values[r.name] = await open(secret, r.name, r.ciphertext, r.iv);
      } catch {
        console.warn(`revtile: the stored ${r.name} could not be read with this REVTILE_KEY_SECRET; add it again`);
      }
    }
  }
  cache = { at: Date.now(), values };
  return values;
}
__name(storedKeys, "storedKeys");
async function withOwnerKeys(env) {
  let stored;
  try {
    stored = await storedKeys(env);
  } catch {
    return env;
  }
  const out = { ...env };
  for (const name of NAMES) if (!out[name] && stored[name]) out[name] = stored[name];
  return out;
}
__name(withOwnerKeys, "withOwnerKeys");
async function createKeyLink(env, base, kind, nowMs) {
  const token = b64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const expiresAt = isoUtc(nowMs + LINK_MS);
  await env.DB.prepare("INSERT INTO key_links (token_hash, kind, expires_at) VALUES (?, ?, ?)").bind(await sha2562(token), kind, expiresAt).run();
  return { url: `${base}/keys/${token}`, expiresAt };
}
__name(createKeyLink, "createKeyLink");
async function linkFor(env, token, nowMs) {
  if (!/^[A-Za-z0-9_-]{30,64}$/.test(token)) return null;
  const hash = await sha2562(token);
  const row = await env.DB.prepare("SELECT kind, expires_at, used_at FROM key_links WHERE token_hash = ?").bind(hash).first();
  if (!row) return null;
  if (row.used_at || row.expires_at <= isoUtc(nowMs)) return { gone: true };
  return { hash, kind: row.kind };
}
__name(linkFor, "linkFor");
var Refused = class extends Error {
  static {
    __name(this, "Refused");
  }
};
async function fileText(form2) {
  const f = form2.get("file");
  if (!f || typeof f === "string") throw new Refused("Choose the file first.");
  if (f.size > MAX_BYTES) throw new Refused("That file is too big to be the right one.");
  return (await f.text()).trim();
}
__name(fileText, "fileText");
async function valuesFrom(kind, form2) {
  if (kind === "google") {
    let o;
    try {
      o = JSON.parse(await fileText(form2));
    } catch (e) {
      if (e instanceof Refused) throw e;
      throw new Refused("That file is not the one Google gave you (it is not JSON).");
    }
    const sa = typeof o === "object" && o !== null ? o : {};
    if (sa.type !== "service_account" || typeof sa.client_email !== "string" || typeof sa.private_key !== "string") {
      throw new Refused("That file is not a service account key. In Google Cloud, open the service account, then Keys \u2192 Add key \u2192 JSON, and choose the file it downloads.");
    }
    return { GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify(o) };
  }
  if (kind === "apple") {
    const f = form2.get("file");
    const pem = await fileText(form2);
    if (!/-----BEGIN PRIVATE KEY-----[\s\S]+-----END PRIVATE KEY-----/.test(pem)) throw new Refused("That file is not an App Store key. It is the AuthKey_\u2026.p8 file App Store Connect gave you.");
    const fromName = typeof f !== "string" && f ? /AuthKey_([A-Z0-9]{8,12})\.p8$/i.exec(f.name)?.[1] : void 0;
    const keyId = (String(form2.get("keyId") ?? "").trim() || fromName || "").toUpperCase();
    if (!/^[A-Z0-9]{8,12}$/.test(keyId)) throw new Refused("Type the key ID App Store Connect shows next to this key.");
    const issuer = String(form2.get("issuer") ?? "").trim().toLowerCase();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(issuer)) throw new Refused("Type the issuer ID shown at the top of App Store Connect \u2192 Users and Access \u2192 Integrations.");
    return { APPLE_PRIVATE_KEY: `${pem}
`, APPLE_KEY_ID: keyId, APPLE_ISSUER_ID: issuer };
  }
  const key = String(form2.get("key") ?? "").trim();
  if (!/^(sk|rk)_(live|test)_[A-Za-z0-9]{6,}$/.test(key)) throw new Refused("That is not a Stripe secret or restricted key (it starts with sk_ or rk_).");
  return { STRIPE_SECRET_KEY: key };
}
__name(valuesFrom, "valuesFrom");
var STORE = { google: "Google Play", apple: "App Store", stripe: "Stripe" };
function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;background:#000;color:#e8ffe8;font:16px/1.5 ui-monospace,Menlo,monospace;padding:28px 20px}main{max-width:480px;margin:0 auto}h1{color:#2bff3c;font-size:22px}label{display:block;margin:18px 0 6px}input{width:100%;box-sizing:border-box;padding:12px;background:#0b1a0b;color:#e8ffe8;border:2px solid #2bff3c;font:inherit}button{margin-top:22px;width:100%;padding:14px;background:#2bff3c;color:#000;border:0;font:inherit;font-weight:700}p.note{color:#9fbf9f;font-size:14px}p.err{color:#ff8a1f}</style></head>
<body><main>${body}</main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'" } });
}
__name(page, "page");
function form(kind, error) {
  const err = error ? `<p class="err">${error.replace(/</g, "&lt;")}</p>` : "";
  const note = '<p class="note">It goes straight to your RevTile, and only once: this page stops working after it.</p>';
  if (kind === "stripe") {
    return page("Add Stripe to RevTile", `<h1>\u{1F996} Add Stripe</h1><p>Paste your Stripe secret key (Developers \u2192 API keys \u2192 Secret key).</p>${err}
<form method="post"><label for="key">Stripe key</label><input id="key" name="key" type="password" autocomplete="off" required><button>Add Stripe</button></form>${note}`, error ? 400 : 200);
  }
  if (kind === "apple") {
    return page("Add the App Store to RevTile", `<h1>\u{1F996} Add the App Store</h1><p>Choose the AuthKey_\u2026.p8 file App Store Connect gave you.</p>${err}
<form method="post" enctype="multipart/form-data"><label for="file">Key file</label><input id="file" name="file" type="file" accept=".p8" required>
<label for="issuer">Issuer ID (top of Users and Access \u2192 Integrations)</label><input id="issuer" name="issuer" autocomplete="off" required>
<label for="keyId">Key ID (if the file was renamed)</label><input id="keyId" name="keyId" autocomplete="off"><button>Add the App Store</button></form>${note}`, error ? 400 : 200);
  }
  return page("Add Google Play to RevTile", `<h1>\u{1F996} Add Google Play</h1><p>Choose the file Google gave you for RevTile (it ends in .json).</p>${err}
<form method="post" enctype="multipart/form-data"><label for="file">Key file</label><input id="file" name="file" type="file" accept=".json,application/json" required><button>Add Google Play</button></form>${note}`, error ? 400 : 200);
}
__name(form, "form");
async function ensureStripeWebhook(key, base, fetcher) {
  if (!base.startsWith("https://")) return { ok: false, why: "not reachable" };
  const url = `${base}/stripe/webhook`;
  const auth = { Authorization: `Bearer ${key}` };
  try {
    const list = await fetcher("https://api.stripe.com/v1/webhook_endpoints?limit=100", { headers: auth });
    if (list.status === 401 || list.status === 403) return { ok: false, why: "not allowed" };
    if (!list.ok) return { ok: false, why: "failed" };
    for (const e of (await list.json()).data ?? []) {
      if (e.url === url) await fetcher(`https://api.stripe.com/v1/webhook_endpoints/${e.id}`, { method: "DELETE", headers: auth });
    }
    const form2 = new URLSearchParams({ url, description: "RevTile" });
    for (const ev2 of STRIPE_EVENTS) form2.append("enabled_events[]", ev2);
    const made = await fetcher("https://api.stripe.com/v1/webhook_endpoints", { method: "POST", headers: { ...auth, "Content-Type": "application/x-www-form-urlencoded" }, body: form2.toString() });
    if (made.status === 401 || made.status === 403) return { ok: false, why: "not allowed" };
    const body = await made.json();
    return made.ok && typeof body.secret === "string" ? { ok: true, secret: body.secret } : { ok: false, why: "failed" };
  } catch {
    return { ok: false, why: "failed" };
  }
}
__name(ensureStripeWebhook, "ensureStripeWebhook");
var gone = /* @__PURE__ */ __name(() => page("This link has been used", "<h1>This link has been used</h1><p>It worked once, or it is more than 15 minutes old. Ask for a new one.</p>", 410), "gone");
function ownerKeyRoutes(opts = {}) {
  const app2 = new Hono3();
  const now = opts.now ?? Date.now;
  const fetcher = opts.fetcher ?? fetch;
  app2.get("/:token", async (c) => {
    const l = await linkFor(c.env, c.req.param("token"), now());
    if (!l) return page("Not found", "<h1>Not found</h1>", 404);
    if ("gone" in l) return gone();
    return form(l.kind);
  });
  app2.post("/:token", async (c) => {
    const l = await linkFor(c.env, c.req.param("token"), now());
    if (!l) return page("Not found", "<h1>Not found</h1>", 404);
    if ("gone" in l) return gone();
    const secret = c.env.REVTILE_KEY_SECRET;
    if (!secret) return page("Not ready", "<h1>Not ready</h1><p>This RevTile needs an update first.</p>", 409);
    let values;
    try {
      values = await valuesFrom(l.kind, await c.req.formData());
    } catch (err) {
      if (err instanceof Refused) return form(l.kind, err.message);
      return form(l.kind, "That did not arrive. Try again.");
    }
    const spent = await c.env.DB.prepare("UPDATE key_links SET used_at = ? WHERE token_hash = ? AND used_at IS NULL").bind(isoUtc(now()), l.hash).run();
    if (!spent.meta.changes) return gone();
    const at = isoUtc(now());
    let stripeNote = "";
    if (l.kind === "stripe" && values.STRIPE_SECRET_KEY) {
      const hook = await ensureStripeWebhook(values.STRIPE_SECRET_KEY, serverUrl(c.env, c.req.url), fetcher);
      if (hook.ok) values.STRIPE_WEBHOOK_SECRET = hook.secret;
      else if (hook.why === "not allowed") stripeNote = "<p>This key can read your subscriptions but cannot tell Stripe to send RevTile new ones. To finish, paste your secret key (Developers \u2192 API keys \u2192 Secret key) on a new link from your setup.</p>";
      else if (hook.why === "not reachable") stripeNote = "<p>Stripe will send RevTile new subscriptions once your RevTile has a public address.</p>";
      else stripeNote = "<p>Stripe did not answer when RevTile asked it to send new subscriptions. Try again with a new link from your setup.</p>";
    }
    for (const [name, value] of Object.entries(values)) {
      const sealed = await seal(secret, name, value);
      await c.env.DB.prepare("INSERT INTO owner_keys (name, ciphertext, iv, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(name) DO UPDATE SET ciphertext = excluded.ciphertext, iv = excluded.iv, updated_at = excluded.updated_at").bind(name, sealed.ciphertext, sealed.iv, at).run();
    }
    forgetOwnerKeys();
    return page(`${STORE[l.kind]} added`, `<h1>\u{1F996} ${STORE[l.kind]} added</h1><p>Your RevTile has it. You can close this page.</p>${stripeNote}`);
  });
  return app2;
}
__name(ownerKeyRoutes, "ownerKeyRoutes");

// src/stripe/map.ts
init_performance2();
var ZERO_DECIMAL = /* @__PURE__ */ new Set(["BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "VND", "VUV", "XAF", "XOF", "XPF"]);
var THREE_DECIMAL = /* @__PURE__ */ new Set(["BHD", "JOD", "KWD", "OMR", "TND"]);
function minorToMicros(amount, currency) {
  const code = currency.toUpperCase();
  const exponent = ZERO_DECIMAL.has(code) ? 0 : THREE_DECIMAL.has(code) ? 3 : 2;
  return Math.round(amount * 10 ** (6 - exponent));
}
__name(minorToMicros, "minorToMicros");
function stripeStatus(status) {
  switch (status) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
    case "unpaid":
    case "incomplete":
    case "paused":
      return "past_due";
    case "canceled":
    case "incomplete_expired":
      return "expired";
  }
}
__name(stripeStatus, "stripeStatus");
function firstItem(sub) {
  return sub.items?.data?.[0];
}
__name(firstItem, "firstItem");
function periodOf(sub) {
  const item = firstItem(sub);
  const top = sub;
  return {
    start: item?.current_period_start ?? top.current_period_start ?? null,
    end: item?.current_period_end ?? top.current_period_end ?? null
  };
}
__name(periodOf, "periodOf");
function itemPrice(sub) {
  const item = firstItem(sub);
  const price = item?.price;
  if (!price) return { priceMicros: null, currency: sub.currency ? sub.currency.toUpperCase() : null };
  const currency = price.currency.toUpperCase();
  const quantity = item.quantity ?? 1;
  const unit = price.unit_amount ?? (price.unit_amount_decimal ? Number(price.unit_amount_decimal) : null);
  if (unit === null || !Number.isFinite(unit)) return { priceMicros: null, currency };
  return { priceMicros: minorToMicros(unit * quantity, currency), currency };
}
__name(itemPrice, "itemPrice");
function cancelScheduled(sub) {
  return Boolean(sub.cancel_at_period_end) || (sub.cancel_at ?? null) !== null;
}
__name(cancelScheduled, "cancelScheduled");
function invoiceSubscriptionId(invoice) {
  const basil = invoice;
  const ref = invoice.subscription ?? basil.parent?.subscription_details?.subscription ?? null;
  if (!ref) return null;
  return typeof ref === "string" ? ref : ref.id;
}
__name(invoiceSubscriptionId, "invoiceSubscriptionId");
function userIdOf(sub, hint) {
  const fromMetadata = sub.metadata?.["user_id"];
  return fromMetadata ? fromMetadata : hint ?? null;
}
__name(userIdOf, "userIdOf");
function subscriptionInput(sub, livemode, userId) {
  const status = stripeStatus(sub.status);
  const period = periodOf(sub);
  const { priceMicros, currency } = itemPrice(sub);
  const ended = status === "expired";
  return {
    store: "stripe",
    storeRef: sub.id,
    userId,
    productId: firstItem(sub)?.price?.id ?? "",
    status,
    periodStart: period.start === null ? null : isoUtc(period.start * 1e3),
    periodEnd: period.end === null ? null : isoUtc(period.end * 1e3),
    graceUntil: null,
    autoRenew: !ended && !cancelScheduled(sub),
    priceMicros,
    currency,
    environment: livemode ? "production" : "sandbox"
  };
}
__name(subscriptionInput, "subscriptionInput");
function updatedType(sub, previous) {
  if (!previous) return null;
  const was = previous.status;
  if (was !== void 0 && was !== sub.status) {
    if (was === "trialing" && sub.status === "active") return "converted";
    if (sub.status === "active" || sub.status === "trialing") return "recovered";
    if (sub.status === "past_due" || sub.status === "unpaid" || sub.status === "paused") return "billing_issue";
    if (sub.status === "canceled" || sub.status === "incomplete_expired") return "expired";
    return null;
  }
  const flippedFlag = "cancel_at_period_end" in previous && Boolean(previous.cancel_at_period_end) !== Boolean(sub.cancel_at_period_end);
  const flippedAt = "cancel_at" in previous && (previous.cancel_at ?? null) !== (sub.cancel_at ?? null);
  if (flippedFlag || flippedAt) return cancelScheduled(sub) ? "canceled" : "uncanceled";
  return null;
}
__name(updatedType, "updatedType");
function isTrialEndInvoice(invoice, sub) {
  if (!sub.trial_end) return false;
  const starts = [invoice.period_start, ...(invoice.lines?.data ?? []).map((l) => l.period?.start)].filter((v) => typeof v === "number");
  return starts.some((t) => Math.abs(t - sub.trial_end) <= 60);
}
__name(isTrialEndInvoice, "isTrialEndInvoice");
function refundEndsAccess(subscription, refundedInvoiceId) {
  if (subscription.status === "canceled" || subscription.status === "incomplete_expired") return true;
  const latest = subscription.latest_invoice;
  const latestId = typeof latest === "string" ? latest : latest?.id ?? null;
  return Boolean(refundedInvoiceId) && refundedInvoiceId === latestId;
}
__name(refundEndsAccess, "refundEndsAccess");
function stripeStartKey(subscriptionId) {
  return `stripe:start:${subscriptionId}`;
}
__name(stripeStartKey, "stripeStartKey");
function stripeChargeKey(subscriptionId, periodEnd) {
  return `stripe:charge:${subscriptionId}:${periodEnd ?? "none"}`;
}
__name(stripeChargeKey, "stripeChargeKey");
function stripeConversionKey(subscription) {
  return subscription.trial_end ? `stripe:converted:${subscription.id}:${subscription.trial_end}` : null;
}
__name(stripeConversionKey, "stripeConversionKey");
function stripeChange(event, subscription, hints = {}) {
  if (!subscription) return null;
  const occurredAt = isoUtc(event.created * 1e3);
  const payloadHash = `stripe:${event.id}`;
  let hint = hints.userId;
  if (event.type === "checkout.session.completed") hint = hint ?? event.data.object.client_reference_id;
  const sub = subscriptionInput(subscription, event.livemode, userIdOf(subscription, hint));
  const ledger = /* @__PURE__ */ __name((type, priceMicros = sub.priceMicros, currency = sub.currency, hash = payloadHash) => ({
    sub,
    event: { store: "stripe", storeRef: sub.storeRef, type, storeType: event.type, occurredAt, priceMicros, currency, payloadHash: hash }
  }), "ledger");
  const conversionKey = stripeConversionKey(subscription) ?? payloadHash;
  switch (event.type) {
    case "customer.subscription.created":
    case "checkout.session.completed":
      return ledger(subscription.status === "trialing" ? "trial_started" : "started", sub.priceMicros, sub.currency, stripeStartKey(subscription.id));
    case "customer.subscription.updated": {
      const type = updatedType(subscription, event.data.previous_attributes);
      if (type === "converted") return ledger("converted", sub.priceMicros, sub.currency, conversionKey);
      return type ? ledger(type) : null;
    }
    case "customer.subscription.deleted":
      return ledger("expired");
    case "invoice.paid": {
      const invoice = event.data.object;
      if (invoice.billing_reason !== "subscription_cycle") return null;
      const currency = invoice.currency.toUpperCase();
      const paid = minorToMicros(invoice.amount_paid, currency);
      if (isTrialEndInvoice(invoice, subscription)) return ledger("converted", paid, currency, conversionKey);
      return ledger("renewed", paid, currency, stripeChargeKey(subscription.id, sub.periodEnd));
    }
    case "invoice.payment_failed":
      return ledger("billing_issue");
    case "charge.refunded": {
      const charge = event.data.object;
      const currency = charge.currency.toUpperCase();
      const before = event.data.previous_attributes?.amount_refunded;
      const refunded = typeof before === "number" ? charge.amount_refunded - before : charge.amount_refunded;
      if (charge.refunded && refundEndsAccess(subscription, hints.refundedInvoiceId)) {
        sub.status = "refunded";
        sub.autoRenew = false;
      }
      return ledger("refunded", minorToMicros(refunded, currency), currency);
    }
    default:
      return null;
  }
}
__name(stripeChange, "stripeChange");

// src/admin.ts
var REVTILE_VERSION = "1.3.0";
var MAX_LIMIT = 500;
var DEFAULT_LIMIT = 100;
var STRIPE_PAGE = 100;
var STATUSES2 = ["active", "trialing", "grace", "past_due", "canceled", "expired", "refunded"];
var ENVIRONMENTS = ["production", "sandbox"];
function subscriptionOf(r) {
  return {
    id: r.id,
    userId: r.user_id,
    store: r.store,
    storeRef: r.store_ref,
    productId: r.product_id,
    status: r.status,
    periodStart: r.period_start,
    periodEnd: r.period_end,
    graceUntil: r.grace_until,
    autoRenew: r.auto_renew === 1,
    priceMicros: r.price_micros,
    currency: r.currency,
    environment: r.environment,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}
__name(subscriptionOf, "subscriptionOf");
function eventOf(r) {
  return {
    id: r.id,
    subscriptionId: r.subscription_id,
    store: r.store,
    storeRef: r.store_ref,
    userId: r.user_id,
    productId: r.product_id,
    environment: r.environment,
    type: r.type,
    storeType: r.store_type,
    occurredAt: r.occurred_at,
    receivedAt: r.received_at,
    priceMicros: r.price_micros,
    currency: r.currency
  };
}
__name(eventOf, "eventOf");
var EVENT_SELECT = `SELECT e.id AS id, e.subscription_id AS subscription_id, e.store AS store, s.store_ref AS store_ref,
  s.user_id AS user_id, s.product_id AS product_id, s.environment AS environment, e.type AS type, e.store_type AS store_type,
  e.occurred_at AS occurred_at, e.received_at AS received_at, e.price_micros AS price_micros, e.currency AS currency
  FROM events e JOIN subscriptions s ON s.id = e.subscription_id`;
function isRecord6(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
__name(isRecord6, "isRecord");
function sharedDatasets() {
  const raw2 = datasets_sql_default;
  const out = {};
  if (isRecord6(raw2) && isRecord6(raw2.datasets)) {
    for (const [id, sql] of Object.entries(raw2.datasets)) if (typeof sql === "string") out[id] = sql;
  }
  return out;
}
__name(sharedDatasets, "sharedDatasets");
var BadRequest = class extends Error {
  static {
    __name(this, "BadRequest");
  }
};
function limitOf(raw2) {
  if (raw2 === void 0 || raw2 === "") return DEFAULT_LIMIT;
  if (!/^\d+$/.test(raw2)) throw new BadRequest("limit must be a whole number from 1 to 500");
  const n = Number(raw2);
  if (n < 1 || n > MAX_LIMIT) throw new BadRequest("limit must be a whole number from 1 to 500");
  return n;
}
__name(limitOf, "limitOf");
function oneOf(raw2, allowed, name) {
  if (raw2 === void 0 || raw2 === "") return null;
  const hit = allowed.find((a) => a === raw2);
  if (!hit) throw new BadRequest(`${name} must be one of ${allowed.join(", ")}`);
  return hit;
}
__name(oneOf, "oneOf");
function base64url3(text2) {
  return btoa(text2).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(base64url3, "base64url");
function fromBase64url(text2) {
  const b642 = text2.replace(/-/g, "+").replace(/_/g, "/");
  return atob(b642 + "=".repeat((4 - b642.length % 4) % 4));
}
__name(fromBase64url, "fromBase64url");
function encodeCursor(updatedAt, id) {
  return base64url3(JSON.stringify([updatedAt, id]));
}
__name(encodeCursor, "encodeCursor");
function decodeCursor(cursor) {
  try {
    const parsed = JSON.parse(fromBase64url(cursor));
    if (Array.isArray(parsed) && parsed.length === 2 && typeof parsed[0] === "string" && typeof parsed[1] === "string") {
      return { updatedAt: parsed[0], id: parsed[1] };
    }
  } catch {
  }
  throw new BadRequest("cursor is not one this API wrote");
}
__name(decodeCursor, "decodeCursor");
function instantOf(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const ms = /^\d+$/.test(v.trim()) ? Number(v) : Date.parse(v);
    return Number.isFinite(ms) ? ms : null;
  }
  return null;
}
__name(instantOf, "instantOf");
async function jsonBody(c) {
  const text2 = await c.req.text();
  if (text2.trim() === "") return {};
  let body;
  try {
    body = JSON.parse(text2);
  } catch {
    throw new BadRequest("the body must be a JSON object");
  }
  if (!isRecord6(body)) throw new BadRequest("the body must be a JSON object");
  return body;
}
__name(jsonBody, "jsonBody");
function errorText2(err) {
  return err instanceof Error ? err.message : String(err);
}
__name(errorText2, "errorText");
async function runDataset(db, sql) {
  const problem = readOnlyProblem(sql);
  if (problem) return { status: "error", message: problem };
  try {
    const { results } = await db.prepare(sql).all();
    return { status: "ok", columns: results[0] ? Object.keys(results[0]) : [], rows: results };
  } catch (err) {
    return { status: "error", message: errorText2(err) };
  }
}
__name(runDataset, "runDataset");
async function liveAnswer(env, sql, environment) {
  if (!sql) return { ok: false, message: "the live dataset is missing" };
  const text2 = environment === "production" ? sql : sql.replace("environment = 'production'", `environment = '${environment === "sandbox" ? "sandbox" : "production"}'`);
  const answer = await runDataset(env.DB, text2);
  if (answer.status !== "ok") return { ok: false, message: answer.message };
  const mode = env.REVTILE_MODE === "triceratops" ? "triceratops" : "raptor";
  return { ok: true, body: { ...answer.rows[0], version: REVTILE_VERSION, mode, instance: env.REVTILE_INSTANCE ?? null } };
}
__name(liveAnswer, "liveAnswer");
async function userAnswer(env, userId, now) {
  const subscriptions = await d1Store(env.DB).forUser(userId);
  const { results } = await env.DB.prepare(`${EVENT_SELECT} WHERE s.user_id = ? ORDER BY e.occurred_at DESC, e.received_at DESC, e.id DESC`).bind(userId).all();
  return {
    entitlement: entitlementFor(subscriptions, now, renewalLagHours(env.RENEWAL_LAG_HOURS)),
    subscriptions,
    events: results.map(eventOf)
  };
}
__name(userAnswer, "userAnswer");
function adminRoutes(opts = {}) {
  const app2 = new Hono3();
  const now = opts.now ?? Date.now;
  const datasets = opts.datasetSql ?? sharedDatasets();
  app2.use("*", async (c, next) => {
    const expected = c.env.ADMIN_TOKEN ?? "";
    if (!expected) return c.json({ error: "not found" }, 404);
    const header = c.req.header("Authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!tokensMatch(token, expected)) return c.json({ error: "unauthorized" }, 401);
    await next();
  });
  app2.onError((err, c) => {
    if (err instanceof BadRequest) return c.json({ error: err.message }, 400);
    console.error("revtile: admin route failed", err);
    return c.json({ error: errorText2(err) }, 500);
  });
  app2.get("/status", async (c) => {
    const answer = await liveAnswer(c.env, datasets.live, "production");
    if (!answer.ok) return c.json({ error: answer.message }, 500);
    return c.json(answer.body);
  });
  app2.get("/users/:userId", async (c) => c.json(await userAnswer(c.env, c.req.param("userId"), now())));
  app2.post("/devices", async (c) => {
    const body = await jsonBody(c);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) throw new BadRequest("name must be a non-empty string");
    const { id, token } = await createDevice(c.env.DB, { name }, now());
    return c.json({ id, token, pairUrl: pairUrlFor(serverUrl(c.env, c.req.url), token) }, 201);
  });
  app2.get("/devices", async (c) => c.json({
    items: (await listDevices(c.env.DB)).map((d) => ({
      id: d.id,
      name: d.name,
      hasPush: d.pushToken !== null,
      notifyTypes: d.notifyTypes,
      includeSandbox: d.includeSandbox,
      demo: d.demo,
      createdAt: d.createdAt,
      lastSeenAt: d.lastSeenAt,
      lastPushAt: d.lastPushAt,
      lastPushError: d.lastPushError
    }))
  }));
  app2.delete("/devices/:id", async (c) => await deleteDevice(c.env.DB, c.req.param("id")) ? c.body(null, 204) : c.json({ error: "no such device" }, 404));
  app2.post("/devices/:id/test", async (c) => {
    const d = await getDevice(c.env.DB, c.req.param("id"));
    if (!d) return c.json({ error: "no such device" }, 404);
    return c.json(await sendTest(c.env, d, opts.fetcher));
  });
  app2.get("/subscriptions", async (c) => {
    const limit = limitOf(c.req.query("limit"));
    const store = oneOf(c.req.query("store"), STORE_IDS, "store");
    const status = oneOf(c.req.query("status"), STATUSES2, "status");
    const environment = oneOf(c.req.query("environment"), ENVIRONMENTS, "environment");
    const rawCursor = c.req.query("cursor");
    const cursor = rawCursor ? decodeCursor(rawCursor) : null;
    const where = [];
    const binds = [];
    if (store) {
      where.push("store = ?");
      binds.push(store);
    }
    if (status) {
      where.push("status = ?");
      binds.push(status);
    }
    if (environment) {
      where.push("environment = ?");
      binds.push(environment);
    }
    if (cursor) {
      where.push("(updated_at < ? OR (updated_at = ? AND id < ?))");
      binds.push(cursor.updatedAt, cursor.updatedAt, cursor.id);
    }
    const sql = `SELECT * FROM subscriptions ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY updated_at DESC, id DESC LIMIT ?`;
    const { results } = await c.env.DB.prepare(sql).bind(...binds, limit + 1).all();
    const page2 = results.slice(0, limit);
    const last = page2.at(-1);
    return c.json({
      items: page2.map(subscriptionOf),
      nextCursor: results.length > limit && last ? encodeCursor(last.updated_at, last.id) : null
    });
  });
  app2.get("/events", async (c) => {
    const limit = limitOf(c.req.query("limit"));
    const rawSince = c.req.query("since");
    let since = null;
    if (rawSince !== void 0 && rawSince !== "") {
      const ms = instantOf(rawSince);
      if (ms === null) throw new BadRequest("since must be an ISO-8601 time");
      since = isoUtc(ms);
    }
    let rows;
    if (since) {
      const { results } = await c.env.DB.prepare(`${EVENT_SELECT} WHERE e.received_at > ? ORDER BY e.received_at, e.id LIMIT ?`).bind(since, limit).all();
      rows = results;
    } else {
      const { results } = await c.env.DB.prepare(`${EVENT_SELECT} ORDER BY e.received_at DESC, e.id DESC LIMIT ?`).bind(limit).all();
      rows = results.reverse();
    }
    return c.json({ items: rows.map(eventOf), lastReceivedAt: rows.at(-1)?.received_at ?? since });
  });
  app2.get("/pipes", async (c) => {
    const e = c.env;
    const enabled = {
      apple: Boolean(e.APPLE_BUNDLE_ID),
      google_play: Boolean(e.GOOGLE_PLAY_PACKAGE_NAME && e.GOOGLE_SERVICE_ACCOUNT_JSON),
      stripe: Boolean(e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET)
    };
    const seen = await e.DB.prepare("SELECT store, last_seen_at, last_kind FROM pipe_seen").all();
    const counts = await e.DB.prepare(
      `SELECT e.store AS store, count(*) AS n FROM events e JOIN subscriptions s ON s.id = e.subscription_id
       WHERE s.environment = 'production' AND e.received_at >= ? GROUP BY e.store`
    ).bind(isoUtc(now() - 7 * 864e5)).all();
    return c.json({
      items: STORE_IDS.map((store) => {
        const s = seen.results.find((r) => r.store === store);
        return {
          store,
          enabled: enabled[store],
          lastSeenAt: s?.last_seen_at ?? null,
          lastKind: s?.last_kind ?? null,
          events7d: counts.results.find((r) => r.store === store)?.n ?? 0
        };
      })
    });
  });
  app2.get("/setup", async (c) => {
    const e = c.env;
    const milestones = await readMilestones(e.DB);
    const at = /* @__PURE__ */ __name((name) => milestones.get(name)?.lastAt ?? null, "at");
    const seen = await e.DB.prepare("SELECT store, last_seen_at, last_kind FROM pipe_seen").all();
    const configured2 = {
      apple: Boolean(e.APPLE_BUNDLE_ID),
      google_play: Boolean(e.GOOGLE_PLAY_PACKAGE_NAME && e.GOOGLE_SERVICE_ACCOUNT_JSON),
      stripe: Boolean(e.STRIPE_SECRET_KEY && e.STRIPE_WEBHOOK_SECRET)
    };
    const tokens = await e.DB.prepare("SELECT count(*) AS n, min(created_at) AS first FROM account_tokens").first();
    const phones = await e.DB.prepare(
      `SELECT count(*) AS paired, max(last_push_at) AS last_push_at, max(last_delivered_at) AS last_delivered_at,
         (SELECT last_push_error FROM devices WHERE last_push_error IS NOT NULL ORDER BY last_push_at DESC LIMIT 1) AS last_push_error
       FROM devices WHERE demo = 0`
    ).first();
    return c.json({
      server: { version: REVTILE_VERSION, mode: e.REVTILE_MODE === "triceratops" ? "triceratops" : "raptor", instance: e.REVTILE_INSTANCE ?? null, url: e.REVTILE_URL || null },
      stores: STORE_IDS.map((store) => {
        const s = seen.results.find((r) => r.store === store);
        return { store, configured: configured2[store], lastNotificationAt: s?.last_seen_at ?? null, lastNotificationKind: s?.last_kind ?? null };
      }),
      app: { tokensIssued: tokens?.n ?? 0, firstTokenAt: tokens?.first ?? null, lastEntitlementCheckAt: at("entitlement_checked") },
      purchase: {
        verifiedForUser: { sandbox: at("purchase_verified:sandbox"), production: at("purchase_verified:production") },
        accessGranted: { sandbox: at("access_granted:sandbox"), production: at("access_granted:production") }
      },
      phone: { paired: phones?.paired ?? 0, lastPushAt: phones?.last_push_at ?? null, lastPushError: phones?.last_push_error ?? null, lastDeliveredAt: phones?.last_delivered_at ?? null }
    });
  });
  app2.post("/key-links", async (c) => {
    if (!c.env.REVTILE_KEY_SECRET) return c.json({ error: "this RevTile has no REVTILE_KEY_SECRET yet: run `revtile up` to update it" }, 409);
    const body = await jsonBody(c);
    const kind = body.for;
    if (typeof kind !== "string" || !KEY_KINDS.includes(kind)) throw new BadRequest(`for must be one of ${KEY_KINDS.join(", ")}`);
    return c.json(await createKeyLink(c.env, serverUrl(c.env, c.req.url), kind, now()), 201);
  });
  app2.get("/datasets/:id", async (c) => {
    const id = c.req.param("id");
    const sql = Object.prototype.hasOwnProperty.call(datasets, id) ? datasets[id] : void 0;
    if (sql === void 0) {
      const known = ["apple_proceeds", "stripe_proceeds"].includes(id);
      return c.json({ status: "missing", message: known ? `${id} is a PostHog dataset; RevTile does not hold it` : `There is no dataset ${id}` }, known ? 200 : 404);
    }
    const answer = await runDataset(c.env.DB, sql);
    return c.json(answer, answer.status === "ok" ? 200 : 500);
  });
  app2.post("/import/stripe", async (c) => {
    const body = await jsonBody(c);
    const cursor = typeof body.cursor === "string" && body.cursor !== "" ? body.cursor : void 0;
    if (!c.env.STRIPE_SECRET_KEY) return c.json({ error: "Stripe is not configured: set STRIPE_SECRET_KEY" }, 400);
    let page2;
    try {
      page2 = await stripeClient(c.env, opts.fetcher).subscriptions.list({ status: "all", limit: STRIPE_PAGE, ...cursor ? { starting_after: cursor } : {} });
    } catch (err) {
      return c.json({ error: `Stripe answered: ${errorText2(err)}` }, 502);
    }
    const subs = page2.data;
    const known = await alreadyStarted(c.env.DB, subs.map((s) => s.id));
    let imported = 0;
    let skipped = 0;
    try {
      for (const s of subs) {
        if (known.has(s.id)) {
          skipped++;
          continue;
        }
        const hint = s.metadata?.["user_id"] ? null : await checkoutClientReference(c.env, s.id, opts.fetcher);
        const input = subscriptionInput(s, s.livemode, userIdOf(s, hint));
        const result = await recordChange(c.env, c.executionCtx, input, {
          store: "stripe",
          storeRef: s.id,
          type: s.status === "trialing" ? "trial_started" : "started",
          storeType: "import",
          occurredAt: isoUtc(s.start_date * 1e3),
          priceMicros: input.priceMicros,
          currency: input.currency,
          payloadHash: `import:stripe:${s.id}`
        }, opts.fetcher, { notify: false });
        if (result.duplicate) skipped++;
        else imported++;
      }
    } catch (err) {
      return c.json({ error: `Stripe import failed after ${imported} imported: ${errorText2(err)}` }, 502);
    }
    return c.json({ imported, skipped, nextCursor: page2.has_more ? subs.at(-1)?.id ?? null : null });
  });
  app2.post("/ingest", async (c) => {
    const parsed = await parseIngest(await jsonBody(c));
    if ("error" in parsed) throw new BadRequest(parsed.error);
    if (!parsed.statusGiven && KEEPS_STATUS.has(parsed.event.type)) {
      const existing = await d1Store(c.env.DB).bySubscriptionRef(parsed.sub.store, parsed.sub.storeRef);
      if (existing) parsed.sub.status = existing.status;
    }
    if (parsed.productName) await setProductName(c.env.DB, parsed.sub.store, parsed.sub.productId, parsed.productName, "store", now());
    const result = await recordChange(c.env, c.executionCtx, parsed.sub, parsed.event, opts.fetcher);
    return c.json(result.duplicate ? { recorded: false, duplicate: true } : { recorded: true });
  });
  app2.get("/products", async (c) => c.json({ items: await listProducts(c.env.DB) }));
  app2.put("/products/:store/:productId", async (c) => {
    const store = c.req.param("store");
    if (!isStoreId(store)) throw new BadRequest(`store must be one of ${STORE_IDS.join(", ")}`);
    const body = await jsonBody(c);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) throw new BadRequest("name must be a non-empty string");
    await setProductName(c.env.DB, store, c.req.param("productId"), name, "owner", now());
    return c.body(null, 204);
  });
  app2.post("/products/sync", async (c) => {
    try {
      return c.json(await syncProducts(c.env, opts.fetcher, now()));
    } catch (err) {
      return c.json({ error: `product sync failed: ${errorText2(err)}` }, 502);
    }
  });
  app2.post("/import/apple", async (c) => {
    const body = await jsonBody(c);
    const startDate = instantOf(body.startDate);
    const endDate = instantOf(body.endDate);
    if (startDate === null || endDate === null) throw new BadRequest("startDate and endDate must be ISO-8601 times or epoch milliseconds");
    if (startDate >= endDate) throw new BadRequest("startDate must be before endDate");
    const paginationToken = typeof body.paginationToken === "string" && body.paginationToken !== "" ? body.paginationToken : null;
    const sandbox = body.sandbox === true;
    const e = c.env;
    if (!(e.APPLE_BUNDLE_ID && e.APPLE_ISSUER_ID && e.APPLE_KEY_ID && e.APPLE_PRIVATE_KEY)) {
      return c.json({ error: "Apple is not configured: set APPLE_BUNDLE_ID, APPLE_ISSUER_ID, APPLE_KEY_ID and APPLE_PRIVATE_KEY" }, 400);
    }
    let history;
    try {
      history = await getNotificationHistory(e, { startDate, endDate, paginationToken }, sandbox, opts.fetcher);
    } catch (err) {
      return c.json({ error: errorText2(err) }, 502);
    }
    let replayed = 0;
    let skipped = 0;
    for (const signedPayload of history.signedPayloads) {
      const outcome = await processAppleNotification(e, c.executionCtx, signedPayload, {
        appleTrustAnchorDer: opts.appleTrustAnchorDer,
        fetcher: opts.fetcher,
        now,
        markPipeSeen: false,
        notify: false
      });
      if (outcome.kind === "recorded" && !outcome.duplicate) replayed++;
      else skipped++;
      if (outcome.kind === "unauthorized" || outcome.kind === "malformed") console.warn(`revtile: Apple history notification skipped (${outcome.kind})`);
    }
    return c.json({ replayed, skipped, paginationToken: history.paginationToken });
  });
  return app2;
}
__name(adminRoutes, "adminRoutes");
async function alreadyStarted(db, ids) {
  if (!ids.length) return /* @__PURE__ */ new Set();
  const { results } = await db.prepare(
    `SELECT s.store_ref AS ref FROM events e JOIN subscriptions s ON s.id = e.subscription_id
       WHERE s.store = 'stripe' AND s.store_ref IN (SELECT value FROM json_each(?1)) AND e.type IN ('started', 'trial_started')
       UNION SELECT substr(payload_hash, 15) FROM events WHERE payload_hash IN (SELECT 'import:stripe:' || value FROM json_each(?1))`
  ).bind(JSON.stringify(ids)).all();
  return new Set(results.map((r) => r.ref));
}
__name(alreadyStarted, "alreadyStarted");

// src/device-routes.ts
init_performance2();

// src/booked.ts
init_performance2();
async function window2(db, environment, since) {
  const { results } = await db.prepare(
    `SELECT e.currency AS currency,
              SUM(CASE WHEN e.type = 'refunded' THEN -e.price_micros ELSE e.price_micros END) AS micros,
              SUM(CASE WHEN e.type = 'refunded' THEN 0 ELSE 1 END) AS sales
         FROM events e JOIN subscriptions s ON s.id = e.subscription_id
        WHERE s.environment = ? AND e.occurred_at >= ?
          AND e.type IN ('started', 'converted', 'renewed', 'refunded')
          AND e.price_micros IS NOT NULL AND e.currency IS NOT NULL
        GROUP BY e.currency ORDER BY e.currency`
  ).bind(environment, since).all();
  return results.filter((r) => r.micros !== 0).map((r) => ({ currency: r.currency, micros: r.micros, sales: r.sales }));
}
__name(window2, "window");
async function bookedFor(db, environment, now) {
  return {
    h24: await window2(db, environment, isoUtc(now - 864e5)),
    d30: await window2(db, environment, isoUtc(now - 30 * 864e5))
  };
}
__name(bookedFor, "bookedFor");

// src/limit.ts
init_performance2();
var DEVICE_LIMIT = { limit: 60, periodMs: 6e4 };
var RETRY_AFTER_S = 60;
function memoryLimiter(o) {
  const now = o.now ?? Date.now;
  const maxKeys = o.maxKeys ?? 1e4;
  const windows = /* @__PURE__ */ new Map();
  return {
    size: /* @__PURE__ */ __name(() => windows.size, "size"),
    async limit({ key }) {
      const t = now();
      let w = windows.get(key);
      if (!w || t - w.start >= o.periodMs) {
        windows.delete(key);
        w = { start: t, count: 0 };
        windows.set(key, w);
        while (windows.size > maxKeys) {
          const oldest = windows.keys().next().value;
          if (oldest === void 0) break;
          windows.delete(oldest);
        }
      }
      w.count++;
      return { success: w.count <= o.limit };
    }
  };
}
__name(memoryLimiter, "memoryLimiter");
function deviceLimiter(env, local) {
  const shared = env.DEVICE_LIMITER;
  return {
    async limit(o) {
      if (!(await local.limit(o)).success) return { success: false };
      return shared ? shared.limit(o) : { success: true };
    }
  };
}
__name(deviceLimiter, "deviceLimiter");
function clientAddress(c) {
  const header = c.env.REVTILE_MODE === "triceratops" ? c.env.CLIENT_ADDRESS_HEADER?.trim() : "CF-Connecting-IP";
  if (!header) return "unknown";
  return c.req.header(header)?.split(",")[0]?.trim() || "unknown";
}
__name(clientAddress, "clientAddress");

// src/device-routes.ts
function bearer(c) {
  const header = c.req.header("Authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}
__name(bearer, "bearer");
function deviceRoutes(opts = {}) {
  const app2 = new Hono3();
  const now = opts.now ?? Date.now;
  const datasets = opts.datasetSql ?? sharedDatasets();
  const fallback = memoryLimiter(DEVICE_LIMIT);
  const slowDown = /* @__PURE__ */ __name((c) => {
    c.header("Retry-After", String(RETRY_AFTER_S));
    return c.json({ error: "too many requests; try again in a minute" }, 429);
  }, "slowDown");
  app2.use("*", async (c, next) => {
    const limiter = deviceLimiter(c.env, fallback);
    if (!(await limiter.limit({ key: `addr:${clientAddress(c)}` })).success) return slowDown(c);
    const device = await deviceForToken(c.env.DB, bearer(c), now());
    if (!device) return c.json({ error: "unauthorized" }, 401);
    if (!(await limiter.limit({ key: `dev:${device.id}` })).success) return slowDown(c);
    c.set("device", device);
    await next();
  });
  app2.onError((err, c) => {
    if (err instanceof BadRequest) return c.json({ error: err.message }, 400);
    console.error("revtile: device route failed", err);
    return c.json({ error: errorText2(err) }, 500);
  });
  app2.get("/status", async (c) => {
    const raw2 = c.req.query("environment") ?? "production";
    if (raw2 !== "production" && raw2 !== "sandbox") throw new BadRequest("environment must be production or sandbox");
    const environment = raw2;
    if (environment === "sandbox" && !c.get("device").includeSandbox) return c.json({ error: "this device has not asked for sandbox" }, 403);
    const answer = await liveAnswer(c.env, datasets.live, environment);
    if (!answer.ok) return c.json({ error: answer.message }, 500);
    return c.json({ ...answer.body, environment, booked: await bookedFor(c.env.DB, environment, now()) });
  });
  app2.get("/events", async (c) => {
    const limit = limitOf(c.req.query("limit"));
    const before = c.req.query("before");
    let cursor = null;
    if (before) {
      const cut = before.lastIndexOf("|");
      if (cut < 1) throw new BadRequest("before must be a cursor this route returned");
      cursor = { at: before.slice(0, cut), id: before.slice(cut + 1) };
    }
    const where = cursor ? "WHERE (e.received_at < ? OR (e.received_at = ? AND e.id < ?))" : "";
    const stmt = c.env.DB.prepare(`${EVENT_SELECT} ${where} ORDER BY e.received_at DESC, e.id DESC LIMIT ?`);
    const { results } = await (cursor ? stmt.bind(cursor.at, cursor.at, cursor.id, limit + 1) : stmt.bind(limit + 1)).all();
    const page2 = results.slice(0, limit);
    const last = page2.at(-1);
    const names = /* @__PURE__ */ new Map();
    for (const r of page2) {
      const key = `${r.store}\0${r.product_id}`;
      if (names.has(key)) continue;
      const row = await c.env.DB.prepare("SELECT display_name FROM products WHERE store = ? AND product_id = ?").bind(r.store, r.product_id).first();
      names.set(key, row?.display_name ?? "");
    }
    const items = page2.map((r) => ({ ...eventOf(r), productName: names.get(`${r.store}\0${r.product_id}`) || null }));
    return c.json({ items, nextBefore: results.length > limit && last ? `${last.received_at}|${last.id}` : null });
  });
  app2.get("/users/:userId", async (c) => c.json(await userAnswer(c.env, c.req.param("userId"), now())));
  app2.put("/push", async (c) => {
    const body = await jsonBody(c);
    const pushToken = body.pushToken === null ? null : typeof body.pushToken === "string" && body.pushToken.trim() ? body.pushToken.trim() : void 0;
    if (pushToken === void 0) throw new BadRequest("pushToken must be a string or null");
    if (pushToken !== null && !/^(?:Exponent|Expo)PushToken\[[^\]]{1,200}\]$/.test(pushToken)) throw new BadRequest("pushToken must be an Expo push token");
    if (!Array.isArray(body.notifyTypes) || !body.notifyTypes.every(isEventType)) throw new BadRequest("notifyTypes must be a list of event types");
    if (typeof body.includeSandbox !== "boolean") throw new BadRequest("includeSandbox must be true or false");
    await setPush(c.env.DB, c.get("device").id, { pushToken, notifyTypes: body.notifyTypes, includeSandbox: body.includeSandbox });
    return c.body(null, 204);
  });
  app2.post("/test", async (c) => c.json(await sendTest(c.env, c.get("device"), opts.fetcher)));
  app2.post("/delivered", async (c) => {
    const body = await jsonBody(c);
    const id = c.get("device").id;
    if (body.device !== id) return c.json({ ok: true, recorded: false });
    await c.env.DB.prepare("UPDATE devices SET last_delivered_at = ? WHERE id = ?").bind(isoUtc(now()), id).run();
    return c.json({ ok: true, recorded: true });
  });
  app2.delete("/", async (c) => {
    await deleteDevice(c.env.DB, c.get("device").id);
    return c.body(null, 204);
  });
  return app2;
}
__name(deviceRoutes, "deviceRoutes");

// src/google/routes.ts
init_performance2();

// src/google/map.ts
init_performance2();
var PLAY_NOTIFICATION = {
  RECOVERED: 1,
  RENEWED: 2,
  CANCELED: 3,
  PURCHASED: 4,
  ON_HOLD: 5,
  IN_GRACE_PERIOD: 6,
  RESTARTED: 7,
  PRICE_CHANGE_CONFIRMED: 8,
  DEFERRED: 9,
  PAUSED: 10,
  PAUSE_SCHEDULE_CHANGED: 11,
  REVOKED: 12,
  EXPIRED: 13,
  PRICE_CHANGE_UPDATED: 19,
  PENDING_PURCHASE_CANCELED: 20,
  PRICE_STEP_UP_CONSENT_UPDATED: 22
};
var PLAY_VOIDED = "VOIDED";
var NAMES2 = new Map(Object.entries(PLAY_NOTIFICATION).map(([name, n]) => [n, name]));
function playStoreType(kind) {
  if (kind === PLAY_VOIDED) return "VOIDED_PURCHASE";
  return `SUBSCRIPTION_${NAMES2.get(kind) ?? `NOTIFICATION_${kind}`}`;
}
__name(playStoreType, "playStoreType");
function isMappedPlayType(kind) {
  if (kind === PLAY_VOIDED) return true;
  const mapped = [1, 2, 3, 4, 5, 6, 7, 12, 13];
  return mapped.includes(kind);
}
__name(isMappedPlayType, "isMappedPlayType");
function playMicros(m) {
  if (!m || m.units === void 0 && m.nanos === void 0) return null;
  const units = Number(m.units ?? "0");
  if (!Number.isFinite(units)) return null;
  return units * 1e6 + Math.round((m.nanos ?? 0) / 1e3);
}
__name(playMicros, "playMicros");
function inFreeTrial(sub) {
  return sub.lineItems[0]?.offerPhase?.freeTrial !== void 0;
}
__name(inFreeTrial, "inFreeTrial");
function playStatus(sub, kind) {
  switch (sub.subscriptionState) {
    case "SUBSCRIPTION_STATE_ACTIVE":
    case "SUBSCRIPTION_STATE_CANCELED":
      return inFreeTrial(sub) ? "trialing" : "active";
    case "SUBSCRIPTION_STATE_IN_GRACE_PERIOD":
      return "grace";
    case "SUBSCRIPTION_STATE_ON_HOLD":
    case "SUBSCRIPTION_STATE_PAUSED":
    case "SUBSCRIPTION_STATE_PENDING":
      return "past_due";
    default:
      return kind === PLAY_NOTIFICATION.REVOKED || kind === PLAY_VOIDED ? "refunded" : "expired";
  }
}
__name(playStatus, "playStatus");
function fallbackType(status, autoRenew) {
  switch (status) {
    case "expired":
      return "expired";
    case "refunded":
      return "refunded";
    case "grace":
    case "past_due":
    case "canceled":
      return "billing_issue";
    default:
      return autoRenew ? "uncanceled" : "canceled";
  }
}
__name(fallbackType, "fallbackType");
function eventType(kind, sub, status, autoRenew, previous) {
  switch (kind) {
    case PLAY_NOTIFICATION.PURCHASED:
      return inFreeTrial(sub) ? "trial_started" : "started";
    case PLAY_NOTIFICATION.RENEWED:
      return previous === "trialing" ? "converted" : "renewed";
    case PLAY_NOTIFICATION.RECOVERED:
      return "recovered";
    case PLAY_NOTIFICATION.CANCELED:
      return "canceled";
    case PLAY_NOTIFICATION.RESTARTED:
      return "uncanceled";
    case PLAY_NOTIFICATION.IN_GRACE_PERIOD:
    case PLAY_NOTIFICATION.ON_HOLD:
      return "billing_issue";
    case PLAY_NOTIFICATION.EXPIRED:
      return "expired";
    case PLAY_NOTIFICATION.REVOKED:
    case PLAY_VOIDED:
      return "refunded";
    default:
      return fallbackType(status, autoRenew);
  }
}
__name(eventType, "eventType");
var CHARGED = /* @__PURE__ */ new Set(["started", "converted", "renewed", "recovered"]);
function playChange(notificationType, sub, purchaseToken, payloadHash, ctx = {}) {
  const item = sub.lineItems[0];
  const occurredAt = ctx.occurredAt ?? isoUtc(Date.now());
  const status = playStatus(sub, notificationType);
  const autoRenew = item?.autoRenewingPlan?.autoRenewEnabled ?? false;
  const price = item?.autoRenewingPlan?.recurringPrice;
  const priceMicros = playMicros(price);
  const currency = price?.currencyCode ? price.currencyCode.toUpperCase() : null;
  const periodEnd = item?.expiryTime ? isoUtc(item.expiryTime) : null;
  const type = eventType(notificationType, sub, status, autoRenew, ctx.previousStatus ?? null);
  let periodStart = null;
  if (type === "started" || type === "trial_started") periodStart = sub.startTime ? isoUtc(sub.startTime) : occurredAt;
  else if (CHARGED.has(type)) periodStart = occurredAt;
  const obfuscated = sub.externalAccountIdentifiers?.obfuscatedExternalAccountId;
  const userId = obfuscated || ctx.userId || null;
  let eventPrice = null;
  let eventCurrency = null;
  if (CHARGED.has(type)) {
    eventPrice = priceMicros;
    eventCurrency = priceMicros === null ? null : currency;
  } else if (type === "trial_started") {
    eventPrice = 0;
    eventCurrency = currency;
  }
  return {
    sub: {
      store: "google_play",
      storeRef: purchaseToken,
      userId,
      productId: item?.productId ?? "",
      status,
      periodStart,
      periodEnd,
      graceUntil: status === "grace" ? periodEnd : null,
      autoRenew,
      priceMicros,
      currency,
      environment: sub.testPurchase !== void 0 ? "sandbox" : "production"
    },
    event: {
      store: "google_play",
      storeRef: purchaseToken,
      type,
      storeType: ctx.storeType ?? playStoreType(notificationType),
      occurredAt,
      priceMicros: eventPrice,
      currency: eventCurrency,
      // One charge per period, whichever message (a Pub/Sub push, its retry, or the reconcile) brings it.
      payloadHash: CHARGED.has(type) ? `google_play:charge:${purchaseToken}:${periodEnd ?? "none"}` : payloadHash
    }
  };
}
__name(playChange, "playChange");
function linkedClose(old, occurredAt) {
  return {
    sub: {
      store: old.store,
      storeRef: old.storeRef,
      userId: old.userId,
      productId: old.productId,
      status: "expired",
      periodStart: old.periodStart,
      periodEnd: old.periodEnd,
      graceUntil: null,
      autoRenew: false,
      priceMicros: old.priceMicros,
      currency: old.currency,
      environment: old.environment
    },
    event: {
      store: old.store,
      storeRef: old.storeRef,
      type: "expired",
      storeType: "LINKED_PURCHASE_REPLACED",
      occurredAt,
      priceMicros: null,
      currency: null,
      payloadHash: `google-linked:${old.storeRef}`
    }
  };
}
__name(linkedClose, "linkedClose");

// src/google/play-api.ts
init_performance2();
var PlayApiError = class extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
  status;
  static {
    __name(this, "PlayApiError");
  }
  name = "PlayApiError";
};
var PUBLISHER = "https://androidpublisher.googleapis.com/androidpublisher/v3/applications";
function configured(env) {
  if (!env.GOOGLE_PLAY_PACKAGE_NAME || !env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error("Google Play is not configured");
  return { packageName: env.GOOGLE_PLAY_PACKAGE_NAME, serviceAccountJson: env.GOOGLE_SERVICE_ACCOUNT_JSON };
}
__name(configured, "configured");
async function getSubscriptionV2(env, purchaseToken, fetcher = fetch) {
  const { packageName, serviceAccountJson } = configured(env);
  const token = await googleAccessToken(serviceAccountJson, ANDROID_PUBLISHER_SCOPE, fetcher);
  const url = `${PUBLISHER}/${encodeURIComponent(packageName)}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`;
  const res = await fetcher(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new PlayApiError(`subscriptionsv2.get answered ${res.status}: ${(await res.text()).slice(0, 200)}`, res.status);
  const body = await res.json();
  if (!Array.isArray(body.lineItems)) body.lineItems = [];
  return body;
}
__name(getSubscriptionV2, "getSubscriptionV2");
function needsAcknowledgement(sub) {
  return sub.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING" && sub.subscriptionState !== "SUBSCRIPTION_STATE_PENDING";
}
__name(needsAcknowledgement, "needsAcknowledgement");
async function acknowledge(env, productId, purchaseToken, fetcher = fetch) {
  const short2 = `${purchaseToken.slice(0, 12)}\u2026`;
  try {
    const { packageName, serviceAccountJson } = configured(env);
    const token = await googleAccessToken(serviceAccountJson, ANDROID_PUBLISHER_SCOPE, fetcher);
    const url = `${PUBLISHER}/${encodeURIComponent(packageName)}/purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}:acknowledge`;
    const res = await fetcher(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: "{}" });
    if (res.ok) {
      console.log(`revtile: acknowledged Play purchase ${short2}`);
      return true;
    }
    const text2 = (await res.text()).slice(0, 200);
    const log = res.status >= 500 ? console.error : console.warn;
    log(`revtile: Play acknowledge answered ${res.status} for ${short2}: ${text2}`);
    return false;
  } catch (err) {
    console.error(`revtile: Play acknowledge failed for ${short2}`, err);
    return false;
  }
}
__name(acknowledge, "acknowledge");
async function ensureAcknowledged(env, sub, purchaseToken, fetcher = fetch) {
  if (sub.acknowledgementState === "ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED") return true;
  const productId = sub.lineItems[0]?.productId;
  if (!productId || !needsAcknowledgement(sub)) return false;
  return acknowledge(env, productId, purchaseToken, fetcher);
}
__name(ensureAcknowledged, "ensureAcknowledged");
async function getPubSubSubscription(env, fetcher = fetch) {
  const none = { hasPushConfig: false, pushEndpoint: null, expirationTtl: null };
  const raw2 = env.GOOGLE_PUBSUB_SUBSCRIPTION;
  const json = env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw2 || !json) return { status: "error", ...none, detail: "GOOGLE_PUBSUB_SUBSCRIPTION or GOOGLE_SERVICE_ACCOUNT_JSON is not set" };
  try {
    let name = raw2;
    if (!raw2.startsWith("projects/")) {
      const project = parseServiceAccount(json).project_id;
      if (!project) return { status: "error", ...none, detail: `${raw2} names no project and the service account carries no project_id` };
      name = `projects/${project}/subscriptions/${raw2}`;
    }
    const token = await googleAccessToken(json, PUBSUB_SCOPE, fetcher);
    const res = await fetcher(`https://pubsub.googleapis.com/v1/${name}`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 404) return { status: "missing", ...none, detail: `${name} does not exist` };
    if (!res.ok) {
      const why = res.status === 403 ? " (the service account needs roles/pubsub.viewer)" : "";
      return { status: "error", ...none, detail: `GET ${name} answered ${res.status}${why}: ${(await res.text()).slice(0, 200)}` };
    }
    const body = await res.json();
    const pushEndpoint = body.pushConfig?.pushEndpoint || null;
    const expirationTtl = body.expirationPolicy?.ttl || null;
    const detail = `${name} ${pushEndpoint ? `pushes to ${pushEndpoint}` : "has no push endpoint"}${expirationTtl ? `, expires after ${expirationTtl} idle` : ""}`;
    return { status: "ok", hasPushConfig: pushEndpoint !== null, pushEndpoint, expirationTtl, detail };
  } catch (err) {
    return { status: "error", ...none, detail: `GET ${raw2} failed: ${String(err)}` };
  }
}
__name(getPubSubSubscription, "getPubSubSubscription");

// src/google/pubsub-oidc.ts
init_performance2();
var GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
var ISSUERS = /* @__PURE__ */ new Set(["https://accounts.google.com", "accounts.google.com"]);
var JWKS_TTL_MS = 10 * 60 * 1e3;
var CLOCK_SKEW_S = 60;
var JWKS_REFETCH_MIN_MS = 60 * 1e3;
var jwksCache = null;
var lastJwksFetchMs = Number.NEGATIVE_INFINITY;
async function fetchGoogleJwks(fetcher, nowMs, force) {
  if (jwksCache && (force ? nowMs - lastJwksFetchMs < JWKS_REFETCH_MIN_MS : jwksCache.expiresAtMs > nowMs)) return jwksCache.jwks;
  lastJwksFetchMs = nowMs;
  const res = await fetcher(GOOGLE_CERTS_URL);
  if (!res.ok) throw new Error(`Google certs answered ${res.status}`);
  const jwks = await res.json();
  if (!Array.isArray(jwks.keys)) throw new Error("Google certs carried no keys");
  jwksCache = { jwks, expiresAtMs: nowMs + JWKS_TTL_MS };
  return jwks;
}
__name(fetchGoogleJwks, "fetchGoogleJwks");
var PubSubAuthError = class extends Error {
  static {
    __name(this, "PubSubAuthError");
  }
  name = "PubSubAuthError";
};
function decodeJson(part) {
  const parsed = JSON.parse(new TextDecoder().decode(base64urlDecode(part)));
  if (typeof parsed !== "object" || parsed === null) throw new PubSubAuthError("token part is not a JSON object");
  return parsed;
}
__name(decodeJson, "decodeJson");
async function verifyPubSubPush(authHeader, env, jwks, deps = {}) {
  const audience = env.GOOGLE_PUBSUB_AUDIENCE;
  const pushAccount = env.GOOGLE_PUBSUB_SERVICE_ACCOUNT;
  if (!audience || !pushAccount) throw new PubSubAuthError("GOOGLE_PUBSUB_AUDIENCE or GOOGLE_PUBSUB_SERVICE_ACCOUNT is not set");
  if (!authHeader || !authHeader.startsWith("Bearer ")) throw new PubSubAuthError("no bearer token");
  const token = authHeader.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 3) throw new PubSubAuthError("not a JWT");
  const [h, p, s] = parts;
  let header;
  let claims;
  try {
    header = decodeJson(h);
    claims = decodeJson(p);
  } catch {
    throw new PubSubAuthError("token does not decode");
  }
  if (header.alg !== "RS256") throw new PubSubAuthError(`unexpected alg ${String(header.alg)}`);
  const kid = typeof header.kid === "string" ? header.kid : null;
  const fetcher = deps.fetcher ?? fetch;
  const nowMs = deps.nowMs ?? Date.now();
  const pick = /* @__PURE__ */ __name((set) => set.keys.find((k) => k.kty === "RSA" && (kid === null || k.kid === kid)), "pick");
  let jwk;
  if (jwks) {
    jwk = pick(jwks);
  } else {
    jwk = pick(await fetchGoogleJwks(fetcher, nowMs, false));
    if (!jwk) jwk = pick(await fetchGoogleJwks(fetcher, nowMs, true));
  }
  if (!jwk || !jwk.n || !jwk.e) throw new PubSubAuthError(`no Google key for kid ${String(kid)}`);
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  let signature;
  try {
    signature = base64urlDecode(s);
  } catch {
    throw new PubSubAuthError("signature does not decode");
  }
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, new TextEncoder().encode(`${h}.${p}`));
  if (!ok) throw new PubSubAuthError("bad signature");
  if (typeof claims.iss !== "string" || !ISSUERS.has(claims.iss)) throw new PubSubAuthError(`unexpected issuer ${String(claims.iss)}`);
  const aud = claims.aud;
  const audOk = typeof aud === "string" ? aud === audience : Array.isArray(aud) && aud.includes(audience);
  if (!audOk) throw new PubSubAuthError("wrong audience");
  if (claims.email !== pushAccount) throw new PubSubAuthError("wrong service account");
  if (claims.email_verified !== true) throw new PubSubAuthError("email not verified");
  const nowS = Math.floor(nowMs / 1e3);
  if (typeof claims.exp !== "number" || claims.exp + CLOCK_SKEW_S < nowS) throw new PubSubAuthError("token expired");
  if (typeof claims.iat === "number" && claims.iat - CLOCK_SKEW_S > nowS) throw new PubSubAuthError("token issued in the future");
}
__name(verifyPubSubPush, "verifyPubSubPush");

// src/google/routes.ts
var short = /* @__PURE__ */ __name((token) => `${token.slice(0, 12)}\u2026`, "short");
var ENDED = /* @__PURE__ */ new Set(["expired", "refunded"]);
function decodeNotification(data) {
  try {
    const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}
__name(decodeNotification, "decodeNotification");
function notificationKind(n) {
  if (n.testNotification) return "testNotification";
  if (n.subscriptionNotification) return `subscriptionNotification/${n.subscriptionNotification.notificationType}`;
  if (n.voidedPurchaseNotification) return "voidedPurchaseNotification";
  if (n.oneTimeProductNotification) return "oneTimeProductNotification";
  return "unknown";
}
__name(notificationKind, "notificationKind");
function isoOrNull(input) {
  if (input === void 0) return null;
  const ms = typeof input === "number" ? input : /^\d+$/.test(input) ? Number(input) : Date.parse(input);
  return Number.isFinite(ms) ? isoUtc(ms) : null;
}
__name(isoOrNull, "isoOrNull");
function googleRoutes(opts) {
  const app2 = new Hono3();
  const fetcher = opts.fetcher ?? fetch;
  const now = opts.now ?? Date.now;
  app2.use("*", async (c, next) => {
    if (!c.env.GOOGLE_PLAY_PACKAGE_NAME || !c.env.GOOGLE_SERVICE_ACCOUNT_JSON) return c.json({ error: "not found" }, 404);
    await next();
  });
  async function readPlay(c, token, caller) {
    try {
      return await getSubscriptionV2(c.env, token, fetcher);
    } catch (err) {
      if (err instanceof PlayApiError && [400, 404, 410].includes(err.status)) {
        if (caller === "verify") {
          console.warn(`revtile: Play does not know purchase ${short(token)} (${err.status})`);
          return c.json({ error: "purchase not found" }, 400);
        }
        if (err.status !== 410 && !await d1Store(c.env.DB).bySubscriptionRef("google_play", token)) {
          console.warn(`revtile: Play does not know new purchase ${short(token)} yet (${err.status}); Pub/Sub will redeliver`);
          return c.json({ error: "purchase not found yet" }, 502);
        }
        console.warn(`revtile: Play does not know purchase ${short(token)} (${err.status})`);
        return c.json({ error: "purchase not found" }, 200);
      }
      console.error(`revtile: reading Play purchase ${short(token)} failed`, err);
      return c.json({ error: "Play API unavailable" }, 502);
    }
  }
  __name(readPlay, "readPlay");
  async function apply(c, kind, play, token, payloadHash, occurredAt, extra = {}) {
    const store = d1Store(c.env.DB);
    const previous = await store.bySubscriptionRef("google_play", token);
    if (kind === PLAY_NOTIFICATION.PURCHASED && previous) return null;
    const linked = play.linkedPurchaseToken ? await store.bySubscriptionRef("google_play", play.linkedPurchaseToken) : null;
    const change = playChange(kind, play, token, payloadHash, {
      occurredAt,
      previousStatus: previous?.status ?? null,
      userId: extra.userId ?? linked?.userId ?? null,
      storeType: extra.storeType
    });
    const next = change.sub;
    if (!isMappedPlayType(kind) && previous && next.status === previous.status && next.periodEnd === previous.periodEnd && next.autoRenew === previous.autoRenew) return null;
    const result = await recordChange(c.env, c.executionCtx, change.sub, change.event, fetcher);
    if (linked && !ENDED.has(linked.status)) {
      const close = linkedClose(linked, occurredAt);
      await recordChange(c.env, c.executionCtx, close.sub, close.event, fetcher);
    }
    return result;
  }
  __name(apply, "apply");
  app2.post("/rtdn", async (c) => {
    try {
      await verifyPubSubPush(c.req.header("Authorization") ?? null, c.env, opts.googleJwks, { fetcher, nowMs: now() });
    } catch (err) {
      console.warn(`revtile: refused a Pub/Sub push: ${err instanceof Error ? err.message : String(err)}`);
      return c.json({ error: "unauthorized" }, 401);
    }
    let push;
    try {
      push = await c.req.json();
    } catch {
      return c.json({ error: "body is not JSON" }, 400);
    }
    const messageId = push.message?.messageId ?? push.message?.message_id;
    const data = push.message?.data;
    if (!messageId || !data) return c.json({ error: "not a Pub/Sub push" }, 400);
    const n = decodeNotification(data);
    if (!n) return c.json({ error: "message data is not a notification" }, 400);
    if (n.packageName !== c.env.GOOGLE_PLAY_PACKAGE_NAME) {
      console.log(`revtile: ignored a Play notification for another package (${String(n.packageName)})`);
      return c.json({ received: true, ignored: "package" });
    }
    await d1Store(c.env.DB).markPipeSeen("google_play", notificationKind(n), isoUtc(now()));
    if (n.testNotification) {
      console.log("revtile: Play test notification received");
      return c.json({ received: true, test: true });
    }
    let kind;
    let token;
    if (n.subscriptionNotification?.purchaseToken) {
      kind = n.subscriptionNotification.notificationType;
      token = n.subscriptionNotification.purchaseToken;
    } else if (n.voidedPurchaseNotification?.purchaseToken && n.voidedPurchaseNotification.productType === 1) {
      kind = PLAY_VOIDED;
      token = n.voidedPurchaseNotification.purchaseToken;
    } else {
      console.log("revtile: ignored a Play notification that is not about a subscription");
      return c.json({ received: true, ignored: "not a subscription" });
    }
    const play = await readPlay(c, token, "rtdn");
    if (play instanceof Response) return play;
    const occurredAt = isoOrNull(n.eventTimeMillis) ?? isoOrNull(push.message?.publishTime) ?? isoUtc(now());
    const result = await apply(c, kind, play, token, `google:${messageId}`, occurredAt);
    if (!result) console.log(`revtile: Play ${playStoreType(kind)} for ${short(token)} changes nothing on record`);
    const acknowledged = await ensureAcknowledged(c.env, play, token, fetcher);
    return c.json({ received: true, duplicate: result ? result.duplicate : true, acknowledged });
  });
  app2.post("/verify", async (c) => {
    const caller = callerOf(c);
    if (caller === "refused") return c.json({ error: "unauthorized" }, 401);
    let body;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: "body is not JSON" }, 400);
    }
    const token = typeof body.purchaseToken === "string" ? body.purchaseToken : "";
    if (!token) return c.json({ error: "purchaseToken is required" }, 400);
    const named = typeof body.userId === "string" && body.userId ? body.userId : null;
    if (caller === "server" && !named) return c.json({ error: "userId is required from your server" }, 400);
    const claimedUser = caller === "server" ? named : null;
    const play = await readPlay(c, token, "verify");
    if (play instanceof Response) return play;
    if (claimedUser && !await mayBind(c.env.DB, play.externalAccountIdentifiers?.obfuscatedExternalAccountId, claimedUser)) {
      return c.json({ error: "belongs_to_another_account" }, 409);
    }
    let subscription = await d1Store(c.env.DB).bySubscriptionRef("google_play", token);
    let duplicate = true;
    if (!subscription) {
      const item = play.lineItems[0];
      const ref = item?.latestSuccessfulOrderId ?? play.latestOrderId ?? item?.expiryTime ?? "none";
      const result = await apply(c, PLAY_NOTIFICATION.PURCHASED, play, token, `google-verify:${token}:${ref}`, isoUtc(now()), {
        userId: claimedUser,
        storeType: "subscriptionsv2.get"
      });
      subscription = result?.subscription ?? await d1Store(c.env.DB).bySubscriptionRef("google_play", token);
      duplicate = result ? result.duplicate : true;
    }
    if (!subscription) return c.json({ error: "purchase not recorded" }, 500);
    if (subscription.userId === null && claimedUser) subscription = await d1Store(c.env.DB).attachUser("google_play", token, claimedUser) ?? subscription;
    const acknowledged = await ensureAcknowledged(c.env, play, token, fetcher);
    if (subscription.userId) await later(c, noteMilestone(c.env.DB, `purchase_verified:${subscription.environment}`, now()));
    return c.json({
      paying: isPaying(subscription, now(), renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      access: hasAccess(subscription, now(), renewalLagHours(c.env.RENEWAL_LAG_HOURS)),
      status: subscription.status,
      productId: subscription.productId,
      periodEnd: subscription.periodEnd,
      environment: subscription.environment,
      userId: subscription.userId,
      duplicate,
      acknowledged
    });
  });
  return app2;
}
__name(googleRoutes, "googleRoutes");

// src/stripe/routes.ts
init_performance2();
function stripeRoutes(opts) {
  const app2 = new Hono3();
  app2.post("/webhook", async (c) => {
    const secret = c.env.STRIPE_WEBHOOK_SECRET;
    if (!c.env.STRIPE_SECRET_KEY || !secret) return c.notFound();
    const signature = c.req.header("stripe-signature");
    const body = await c.req.text();
    if (!signature) return c.json({ error: "unauthorized" }, 401);
    let event;
    try {
      event = await stripeClient(c.env, opts.fetcher).webhooks.constructEventAsync(
        body,
        signature,
        secret,
        void 0,
        stripe_esm_worker_default.createSubtleCryptoProvider()
      );
    } catch {
      return c.json({ error: "unauthorized" }, 401);
    }
    try {
      await d1Store(c.env.DB).markPipeSeen("stripe", event.type, isoUtc((opts.now ?? Date.now)()));
      const outcome = await handleStripeEvent(c.env, c.executionCtx, event, opts.fetcher);
      return c.json({ received: true, outcome });
    } catch (err) {
      if (isMissingAtStripe(err)) {
        console.warn(`revtile: Stripe ${event.type} ${event.id} names an object Stripe no longer has; ignored`, err.message);
        return c.json({ received: true, outcome: "ignored" });
      }
      console.error(`revtile: Stripe ${event.type} ${event.id} failed`, err);
      return c.json({ error: "processing failed" }, 500);
    }
  });
  return app2;
}
__name(stripeRoutes, "stripeRoutes");
function isMissingAtStripe(err) {
  return err instanceof stripe_esm_worker_default.errors.StripeError && (err.statusCode === 404 || err.code === "resource_missing");
}
__name(isMissingAtStripe, "isMissingAtStripe");
async function handleStripeEvent(env, ctx, event, fetcher) {
  const store = d1Store(env.DB);
  async function record(subscription, hints) {
    const change = stripeChange(event, subscription, hints);
    if (!change) return "ignored";
    await ensureStripeName(env, change.sub.productId, fetcher);
    const result = await recordChange(env, ctx, change.sub, change.event, fetcher);
    return result.duplicate ? "duplicate" : "recorded";
  }
  __name(record, "record");
  async function userHint(subscription) {
    if (subscription.metadata?.["user_id"]) return {};
    if (await store.bySubscriptionRef("stripe", subscription.id)) return {};
    return { userId: await checkoutClientReference(env, subscription.id, fetcher) };
  }
  __name(userHint, "userHint");
  async function subscriptionFrom(ref) {
    return typeof ref === "string" ? retrieveSubscription(env, ref, fetcher) : ref;
  }
  __name(subscriptionFrom, "subscriptionFrom");
  switch (event.type) {
    case "customer.subscription.created": {
      const subscription = event.data.object;
      const existing = await store.bySubscriptionRef("stripe", subscription.id);
      if (existing) {
        const metaUser = subscription.metadata?.["user_id"];
        if (existing.userId === null && metaUser) await store.attachUser("stripe", subscription.id, metaUser);
        return "ignored";
      }
      return record(subscription, await userHint(subscription));
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object;
      return record(subscription, await userHint(subscription));
    }
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "subscription" || !session.subscription || !session.client_reference_id) return "ignored";
      const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
      const existing = await store.bySubscriptionRef("stripe", subscriptionId);
      if (existing) {
        if (existing.userId === null) await store.attachUser("stripe", subscriptionId, session.client_reference_id);
        return "ignored";
      }
      return record(await subscriptionFrom(session.subscription));
    }
    case "invoice.paid":
    case "invoice.payment_failed": {
      const invoice = event.data.object;
      if (event.type === "invoice.paid" && invoice.billing_reason !== "subscription_cycle") return "ignored";
      const subscriptionId = invoiceSubscriptionId(invoice);
      if (!subscriptionId) return "ignored";
      const subscription = await retrieveSubscription(env, subscriptionId, fetcher);
      return record(subscription, await userHint(subscription));
    }
    case "charge.refunded": {
      const fromEvent = event.data.object;
      const named = Object.prototype.hasOwnProperty.call(fromEvent, "invoice");
      const charge = named ? fromEvent : await stripeClient(env, fetcher).charges.retrieve(fromEvent.id);
      const invoiceRef = charge.invoice;
      if (!invoiceRef) return "ignored";
      const invoice = typeof invoiceRef === "string" ? await stripeClient(env, fetcher).invoices.retrieve(invoiceRef) : invoiceRef;
      const subscriptionId = invoiceSubscriptionId(invoice);
      if (!subscriptionId) return "ignored";
      const subscription = await retrieveSubscription(env, subscriptionId, fetcher);
      return record(subscription, { ...await userHint(subscription), refundedInvoiceId: invoice.id });
    }
    default:
      return "ignored";
  }
}
__name(handleStripeEvent, "handleStripeEvent");

// src/index.ts
function createApp(opts = {}) {
  const app2 = new Hono3();
  const now = opts.now ?? Date.now;
  app2.get("/health", (c) => c.json({ ok: true, name: "revtile" }));
  app2.get("/entitlement/:user_id", async (c) => {
    const header = c.req.header("Authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!tokensMatch(token, c.env.ENTITLEMENT_TOKEN ?? "")) return c.json({ error: "unauthorized" }, 401);
    const subs = await d1Store(c.env.DB).forUser(c.req.param("user_id"));
    const answer = entitlementFor(subs, now(), renewalLagHours(c.env.RENEWAL_LAG_HOURS));
    await later(c, noteMilestone(c.env.DB, "entitlement_checked", now()));
    if (answer.access && answer.environment) await later(c, noteMilestone(c.env.DB, `access_granted:${answer.environment}`, now()));
    return c.json(answer);
  });
  app2.post("/accounts/token", async (c) => {
    const header = c.req.header("Authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!tokensMatch(token, c.env.ENTITLEMENT_TOKEN ?? "")) return c.json({ error: "unauthorized" }, 401);
    let body;
    try {
      body = await c.req.json();
    } catch {
      return c.json({ error: "body is not JSON" }, 400);
    }
    const userId = typeof body.userId === "string" ? body.userId.trim() : "";
    if (!userId) return c.json({ error: "userId is required" }, 400);
    const accountToken = await tokenFor(c.env.DB, userId, now());
    await later(c, noteMilestone(c.env.DB, "token_issued", now()));
    return c.json({ userId, appAccountToken: accountToken, obfuscatedAccountId: accountToken });
  });
  app2.route("/admin", adminRoutes(opts));
  app2.route("/keys", ownerKeyRoutes(opts));
  app2.route("/device", deviceRoutes(opts));
  app2.route("/apple", appleRoutes(opts));
  app2.route("/google", googleRoutes(opts));
  app2.route("/stripe", stripeRoutes(opts));
  return app2;
}
__name(createApp, "createApp");
var app = createApp();
var index_default = {
  fetch: app.fetch
};

// src/reconciler.ts
init_performance2();
import { DurableObject } from "cloudflare:workers";

// src/reconcile.ts
init_performance2();
var ALLOWANCE_HOURS = { apple: 12, google_play: 12, stripe: 6 };
var PERIOD_EVENTS2 = ["started", "trial_started", "converted", "renewed", "recovered"];
function appleOn(env) {
  return Boolean(env.APPLE_BUNDLE_ID && env.APPLE_ISSUER_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY);
}
__name(appleOn, "appleOn");
function googleOn(env) {
  return Boolean(env.GOOGLE_PLAY_PACKAGE_NAME && env.GOOGLE_SERVICE_ACCOUNT_JSON);
}
__name(googleOn, "googleOn");
function stripeOn(env) {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}
__name(stripeOn, "stripeOn");
function moved(row, next) {
  return next.periodEnd !== row.periodEnd || next.status !== row.status || next.autoRenew !== row.autoRenew || next.graceUntil !== row.graceUntil;
}
__name(moved, "moved");
function eventFor(row, next) {
  if (next.status === "refunded") return "refunded";
  if (next.status === "expired" || next.status === "canceled") return "expired";
  if (next.status === "grace" || next.status === "past_due") return "billing_issue";
  if (next.periodEnd && row.periodEnd && next.periodEnd > row.periodEnd) return row.status === "trialing" ? "converted" : "renewed";
  if (next.autoRenew !== row.autoRenew) return next.autoRenew ? "uncanceled" : "canceled";
  return null;
}
__name(eventFor, "eventFor");
async function reread(env, store, row, deps) {
  const nowIso = isoUtc(deps.now());
  if (row.store === "apple") {
    if (!appleOn(env)) return null;
    const status = await getSubscriptionStatuses(env, row.storeRef, row.environment === "sandbox", deps.fetcher, deps.appleTrustAnchorDer);
    if (!status) return null;
    const lastPeriodEvent = await store.lastEventType(row.id, PERIOD_EVENTS2);
    const change = appleTransactionChange(status.transaction, status.renewal, { userId: row.userId, nowMs: deps.now(), storeType: "reconcile", prior: { lastPeriodEvent } });
    return moved(row, change.sub) ? change : null;
  }
  if (row.store === "google_play") {
    if (!googleOn(env)) return null;
    const play = await getSubscriptionV2(env, row.storeRef, deps.fetcher);
    const probe = playChange(0, play, row.storeRef, "probe", { occurredAt: nowIso, previousStatus: row.status, userId: row.userId, storeType: "reconcile" });
    if (!moved(row, probe.sub)) return null;
    const type2 = eventFor(row, probe.sub);
    if (!type2) return null;
    const kind = type2 === "renewed" || type2 === "converted" ? PLAY_NOTIFICATION.RENEWED : 0;
    const change = playChange(kind, play, row.storeRef, `reconcile:google_play:${row.storeRef}:${probe.sub.periodEnd ?? "none"}:${probe.sub.status}`, { occurredAt: nowIso, previousStatus: row.status, userId: row.userId, storeType: "reconcile" });
    return { sub: change.sub, event: { ...change.event, type: type2 } };
  }
  if (!stripeOn(env)) return null;
  const live = await retrieveSubscription(env, row.storeRef, deps.fetcher);
  const sub = subscriptionInput(live, row.environment === "production", row.userId);
  const type = eventFor(row, sub);
  if (!moved(row, sub) || !type) return null;
  const charged = type === "renewed" || type === "converted";
  return {
    sub,
    event: {
      store: "stripe",
      storeRef: row.storeRef,
      type,
      storeType: "reconcile",
      occurredAt: nowIso,
      priceMicros: charged ? sub.priceMicros : null,
      currency: charged ? sub.currency : null,
      // A charge carries the webhook's own key, so the late invoice.paid for this period is a duplicate.
      payloadHash: type === "renewed" ? stripeChargeKey(row.storeRef, sub.periodEnd) : type === "converted" ? stripeConversionKey(live) ?? `reconcile:stripe:${row.storeRef}:${sub.periodEnd ?? "none"}:${sub.status}` : `reconcile:stripe:${row.storeRef}:${sub.periodEnd ?? "none"}:${sub.status}`
    }
  };
}
__name(reread, "reread");
async function reconcile(env, store, deps = {}) {
  const full = { ...deps, fetcher: deps.fetcher ?? fetch, now: deps.now ?? Date.now };
  const pending = [];
  const ctx = deps.ctx ?? { waitUntil: /* @__PURE__ */ __name((p) => {
    pending.push(p);
  }, "waitUntil") };
  const stale = await store.staleActive(isoUtc(full.now()), ALLOWANCE_HOURS);
  let changed = 0;
  let failed = 0;
  for (const row of stale) {
    try {
      const change = await reread(env, store, row, full);
      if (!change) continue;
      const r = await recordChange(env, ctx, change.sub, change.event, full.fetcher);
      if (!r.duplicate) changed++;
    } catch (err) {
      failed++;
      console.warn(`revtile: reconcile could not re-read ${row.store}:${row.storeRef}`, err);
    }
  }
  const pipeStates = await pipes(env, full.fetcher);
  await Promise.allSettled(pending);
  return { checked: stale.length, changed, failed, pipes: pipeStates };
}
__name(reconcile, "reconcile");
async function pipes(env, fetcher) {
  const apple = appleOn(env) ? "ok" : "disabled";
  let google_play = "disabled";
  if (googleOn(env)) {
    const check = await getPubSubSubscription(env, fetcher);
    google_play = check.status === "ok" ? check.hasPushConfig && check.expirationTtl === null ? "ok" : "error" : check.status;
  }
  let stripe = "disabled";
  if (stripeOn(env)) stripe = env.REVTILE_URL ? await webhookEndpointStatus(env, env.REVTILE_URL, fetcher) : "error";
  return { apple, google_play, stripe };
}
__name(pipes, "pipes");

// src/self-migrate.ts
init_performance2();

// src/migrations.generated.ts
init_performance2();
var MIGRATIONS = [
  {
    "name": "0001_init.sql",
    "statements": [
      "CREATE TABLE subscriptions (\n  id            TEXT PRIMARY KEY,\n  user_id       TEXT,\n  store         TEXT NOT NULL CHECK (store IN ('apple', 'google_play', 'stripe')),\n  store_ref     TEXT NOT NULL,\n  product_id    TEXT NOT NULL,\n  status        TEXT NOT NULL CHECK (status IN ('active', 'trialing', 'grace', 'past_due', 'canceled', 'expired', 'refunded')),\n  period_start  TEXT,\n  period_end    TEXT,\n  grace_until   TEXT,\n  auto_renew    INTEGER NOT NULL DEFAULT 1,\n  price_micros  INTEGER,\n  currency      TEXT,\n  environment   TEXT NOT NULL CHECK (environment IN ('production', 'sandbox')),\n  created_at    TEXT NOT NULL,\n  updated_at    TEXT NOT NULL,\n  UNIQUE (store, store_ref)\n)",
      "CREATE INDEX subscriptions_user ON subscriptions (user_id)",
      "CREATE INDEX subscriptions_status_end ON subscriptions (status, period_end)",
      "CREATE TABLE events (\n  id              TEXT PRIMARY KEY,\n  subscription_id TEXT NOT NULL REFERENCES subscriptions (id),\n  store           TEXT NOT NULL,\n  type            TEXT NOT NULL CHECK (type IN ('started', 'trial_started', 'converted', 'renewed', 'canceled', 'uncanceled', 'billing_issue', 'recovered', 'expired', 'refunded')),\n  store_type      TEXT NOT NULL,\n  occurred_at     TEXT NOT NULL,\n  price_micros    INTEGER,\n  currency        TEXT,\n  received_at     TEXT NOT NULL,\n  payload_hash    TEXT NOT NULL UNIQUE\n)",
      "CREATE INDEX events_subscription ON events (subscription_id, occurred_at)",
      "CREATE INDEX events_occurred ON events (occurred_at)"
    ]
  },
  {
    "name": "0002_pipe_seen.sql",
    "statements": [
      "CREATE TABLE pipe_seen (\n  store         TEXT PRIMARY KEY CHECK (store IN ('apple', 'google_play', 'stripe')),\n  last_seen_at  TEXT NOT NULL,\n  last_kind     TEXT NOT NULL\n)"
    ]
  },
  {
    "name": "0003_phone.sql",
    "statements": [
      "CREATE TABLE devices (\n  id               TEXT PRIMARY KEY,\n  name             TEXT NOT NULL,\n  token_hash       TEXT NOT NULL UNIQUE,\n  push_token       TEXT,\n  notify_types     TEXT NOT NULL,\n  include_sandbox  INTEGER NOT NULL DEFAULT 0,\n  demo             INTEGER NOT NULL DEFAULT 0,\n  created_at       TEXT NOT NULL,\n  last_seen_at     TEXT,\n  last_push_at     TEXT,\n  last_push_error  TEXT\n)",
      "CREATE TABLE products (\n  store         TEXT NOT NULL CHECK (store IN ('apple', 'google_play', 'stripe')),\n  product_id    TEXT NOT NULL,\n  display_name  TEXT NOT NULL,\n  source        TEXT NOT NULL CHECK (source IN ('store', 'owner')),\n  updated_at    TEXT NOT NULL,\n  PRIMARY KEY (store, product_id)\n)"
    ]
  },
  {
    "name": "0004_accounts.sql",
    "statements": [
      "CREATE TABLE account_tokens (\n  user_id    TEXT PRIMARY KEY,\n  token      TEXT NOT NULL UNIQUE,\n  created_at TEXT NOT NULL\n)"
    ]
  },
  {
    "name": "0005_setup.sql",
    "statements": [
      "CREATE TABLE milestones (\n  name      TEXT PRIMARY KEY,\n  first_at  TEXT NOT NULL,\n  last_at   TEXT NOT NULL\n)",
      "ALTER TABLE devices ADD COLUMN last_delivered_at TEXT"
    ]
  },
  {
    "name": "0006_owner_keys.sql",
    "statements": [
      "CREATE TABLE owner_keys (\n  name        TEXT PRIMARY KEY,\n  ciphertext  TEXT NOT NULL,\n  iv          TEXT NOT NULL,\n  updated_at  TEXT NOT NULL\n)",
      "CREATE TABLE key_links (\n  token_hash  TEXT PRIMARY KEY,\n  kind        TEXT NOT NULL CHECK (kind IN ('google', 'apple', 'stripe')),\n  expires_at  TEXT NOT NULL,\n  used_at     TEXT\n)"
    ]
  }
];

// src/self-migrate.ts
var done = null;
async function ensureMigrated(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)").run();
  const { results } = await db.prepare("SELECT name FROM d1_migrations").all();
  const applied = new Set(results.map((r) => r.name));
  for (const m of MIGRATIONS) {
    if (applied.has(m.name)) continue;
    await db.batch([...m.statements.map((s) => db.prepare(s)), db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").bind(m.name)]);
  }
}
__name(ensureMigrated, "ensureMigrated");
function migratedOnce(db) {
  done ??= ensureMigrated(db).catch((err) => {
    done = null;
    throw err;
  });
  return done;
}
__name(migratedOnce, "migratedOnce");

// src/reconciler.ts
var RECONCILE_EVERY_MS = 6 * 60 * 60 * 1e3;
var RECONCILER_NAME = "revtile";
var FIRST_RUN_MS = 60 * 1e3;
var Reconciler = class extends DurableObject {
  static {
    __name(this, "Reconciler");
  }
  /** Sets the first run when no run is set, and leaves a set one where it is. Returns when it runs. */
  async arm() {
    const set = await this.ctx.storage.getAlarm();
    if (set !== null) return set;
    const first = Date.now() + FIRST_RUN_MS;
    await this.ctx.storage.setAlarm(first);
    return first;
  }
  async alarm() {
    await this.ctx.storage.setAlarm(Date.now() + RECONCILE_EVERY_MS);
    try {
      await migratedOnce(this.env.DB);
      const env = await withOwnerKeys(this.env);
      const result = await reconcile(env, d1Store(env.DB));
      console.log(JSON.stringify({ revtile: "reconcile", ...result }));
    } catch (err) {
      console.error("revtile: the reconcile failed; the next run is in six hours", err);
    }
  }
};

// src/rpc.ts
init_performance2();
import { WorkerEntrypoint } from "cloudflare:workers";
var rpcOptions = {};
var RevTile = class extends WorkerEntrypoint {
  static {
    __name(this, "RevTile");
  }
  async call(path, init = {}) {
    const once = crypto.randomUUID();
    const res = await createApp(rpcOptions).request(`https://revtile.internal${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${once}`, "Content-Type": "application/json" },
      ...init.body !== void 0 ? { body: JSON.stringify(init.body) } : {}
    }, { ...await withOwnerKeys(this.env), ENTITLEMENT_TOKEN: once }, this.ctx);
    return { status: res.status, body: await res.json() };
  }
  /** The user's account token, for the app's purchases (Apple appAccountToken, Play obfuscatedAccountId). */
  async accountToken(userId) {
    const r = await this.call("/accounts/token", { method: "POST", body: { userId } });
    if (r.status !== 200) throw new Error(`RevTile answered ${r.status}`);
    return r.body;
  }
  /** After an App Store purchase or restore: bound to `userId`, or 409 when it is someone else's. */
  async verifyApple(signedTransaction, userId) {
    return this.call("/apple/verify", { method: "POST", body: { signedTransaction, userId } });
  }
  /** After a Play purchase or restore: bound to `userId`, or 409 when it is someone else's. */
  async verifyGoogle(purchaseToken, userId) {
    return this.call("/google/verify", { method: "POST", body: { purchaseToken, userId } });
  }
  /** Gate on `access`. */
  async entitlement(userId) {
    const r = await this.call(`/entitlement/${encodeURIComponent(userId)}`);
    if (r.status !== 200) throw new Error(`RevTile answered ${r.status}`);
    return r.body;
  }
};

// src/entry.ts
var armed = false;
var entry_default = {
  async fetch(request, raw2, ctx) {
    await migratedOnce(raw2.DB);
    const env = await withOwnerKeys(raw2);
    if (!armed) {
      armed = true;
      ctx.waitUntil(ctx.exports.Reconciler.getByName(RECONCILER_NAME).arm().catch((err) => {
        armed = false;
        console.error("revtile: could not arm the reconcile; the next request tries again", err);
      }));
    }
    return index_default.fetch(request, env, ctx);
  }
};
export {
  Reconciler,
  RevTile,
  entry_default as default
};
//# sourceMappingURL=entry.js.map
