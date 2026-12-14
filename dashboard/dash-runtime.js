/* dash-runtime.js: a small stand-in for the Claude Dashboard type's `dash` object, so the
   RevTile page (revtile.js, unchanged) runs outside Claude. `revtile dashboard` serves it before
   the page's scripts. Plain JS, no dependencies, no build step.

   What it does, in the type's own terms:
   - dash.data(id) -> {status, data, message, refreshing, truncated, columns, meta}. Reading a
     dataset loads it from GET api/datasets/<id> (relative to the page). status is 'loading',
     'ok', 'error' or 'missing'; data is [] until 'ok' ([] stays for a dataset, null for a calc).
   - dash.loader(id, {fn}) reshapes the raw answer: fn({answer}) returns rows or
     {columns, rows, truncated}. The answer handed over is {columns, results: rows}, a shape
     both of RevTile's loaders already read (the D1 one takes `results`, the PostHog one takes
     `columns` with `results`).
   - dash.calc(id, {inputs, fn}) is worked out from its inputs' data, again whenever an input or
     the params change. An input that failed fails the calc; one that is missing makes it missing.
   - dash.draw(name, fn | {mount, update, unmount}) fills every [data-draw="name"] outside a
     hidden part and outside another drawing; mount once per element, update on every change,
     unmount when the element leaves or a call throws. dash.draw(name) reruns it.
   - dash.onData(fn) runs now and on every change: data, params, the page's width, a tab shown.
   - dash.params() / setParams({k: v}) / resetParams(): defaults from the page's params (the
     server puts params.json in this script's data-params), the viewer's own values in
     localStorage; null drops a value back to its default.
   - dash.setLink(name) puts #name in the address bar; dash.refresh(id) loads a dataset again;
     dash.colors is the series colours. */
(function () {
  'use strict';
  var script = document.currentScript;
  var base = script && script.src ? new URL('.', script.src).href : '';
  var STORE_KEY = 'dash.params:' + (typeof location !== 'undefined' ? location.pathname : '');

  function parseJson(text, fallback) {
    try { var v = JSON.parse(text); return v && typeof v === 'object' && !Array.isArray(v) ? v : fallback; } catch (e) { return fallback; }
  }
  var defaults = parseJson((script && script.getAttribute('data-params')) || '{}', {});
  var saved = {};
  try { saved = parseJson(window.localStorage.getItem(STORE_KEY) || '{}', {}); } catch (e) { saved = {}; }

  var sources = new Map();   // dataset id -> {status, answer, message, parsed, version, refreshing}
  var loaders = new Map();   // dataset id -> {fn}
  var calcs = new Map();     // calc id -> {inputs, fn, key, value, version}
  var draws = new Map();     // name -> fn | {mount, update, unmount}
  var listeners = [];        // onData fns
  var mounted = new Map();   // element -> {name, made}
  var paramsVersion = 0;
  var started = false;
  var pending = false;
  var observer = null;

  function params() { return Object.assign({}, defaults, saved); }

  function schedule() {
    if (!started || pending) return;
    pending = true;
    setTimeout(render, 0);
  }

  function load(id, refreshing) {
    var s = sources.get(id);
    if (!s) { s = { status: 'loading', answer: null, message: null, parsed: null, version: 0, refreshing: false }; sources.set(id, s); }
    s.refreshing = !!refreshing;
    fetch(base + 'api/datasets/' + encodeURIComponent(id), { headers: { accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) {
        return r.text().then(function (t) {
          var body = parseJson(t, null);
          if (!body) throw new Error('The server answered ' + r.status + ' with no dataset');
          return body;
        });
      })
      .then(function (body) {
        if (body.status === 'ok') { s.status = 'ok'; s.answer = { columns: body.columns || [], results: body.rows || [] }; s.message = null; }
        else { s.status = body.status === 'missing' ? 'missing' : 'error'; s.answer = null; s.message = String(body.message || body.status); }
      }, function (err) { s.status = 'error'; s.answer = null; s.message = String(err && err.message || err); })
      .then(function () { s.parsed = null; s.refreshing = false; s.version++; schedule(); });
    return s;
  }

  function reshape(id, s) {
    if (s.parsed) return s.parsed;
    var answer = s.answer;
    var out = { status: 'ok', data: answer.results, columns: answer.columns, truncated: false, message: null };
    var l = loaders.get(id);
    if (l) {
      try {
        var got = l.fn({ answer: answer });
        if (Array.isArray(got)) out = { status: 'ok', data: got, columns: got.length ? Object.keys(got[0]) : [], truncated: false, message: null };
        else if (got && Array.isArray(got.rows)) out = { status: 'ok', data: got.rows, columns: got.columns || (got.rows.length ? Object.keys(got.rows[0]) : []), truncated: !!got.truncated, message: null };
        else out = { status: 'ok', data: got, columns: [], truncated: false, message: null };
      } catch (err) { out = { status: 'error', data: [], columns: [], truncated: false, message: String(err && err.message || err) }; }
    }
    s.parsed = out;
    return out;
  }

  function datasetState(id) {
    var s = sources.get(id) || load(id, false);
    if (s.status === 'ok' && s.answer) {
      var p = reshape(id, s);
      return { status: p.status, data: p.data, columns: p.columns, truncated: p.truncated, message: p.message, refreshing: s.refreshing, meta: null, version: s.version };
    }
    return { status: s.status, data: [], columns: [], truncated: false, message: s.message, refreshing: s.refreshing, meta: null, version: s.version };
  }

  var computing = new Set();
  function calcState(id) {
    var c = calcs.get(id);
    if (computing.has(id)) return { status: 'error', data: null, columns: [], truncated: false, refreshing: false, message: 'calc ' + id + ' reads itself', meta: null, version: 0 };
    computing.add(id);
    try {
      var ins = c.inputs.map(state);
      var key = ins.map(function (s) { return s.status + ':' + s.version; }).join('|') + '|' + paramsVersion;
      if (c.key === key) return c.value;
      var truncated = ins.some(function (s) { return s.truncated; });
      var refreshing = ins.some(function (s) { return s.refreshing; });
      var failed = ins.filter(function (s) { return s.status === 'error'; })[0];
      var missing = ins.filter(function (s) { return s.status === 'missing'; })[0];
      var value;
      if (failed) value = { status: 'error', data: null, message: failed.message };
      else if (missing) value = { status: 'missing', data: null, message: missing.message };
      else if (ins.some(function (s) { return s.status !== 'ok'; })) value = { status: 'loading', data: null, message: null };
      else {
        try { value = { status: 'ok', data: c.fn.apply(null, ins.map(function (s) { return s.data; })), message: null }; }
        catch (err) { value = { status: 'error', data: null, message: String(err && err.message || err) }; }
      }
      var data = value.data;
      c.version++;
      c.key = key;
      c.value = { status: value.status, data: data, message: value.message, truncated: truncated, refreshing: refreshing, meta: null, version: c.version,
        columns: Array.isArray(data) && data.length && data[0] && typeof data[0] === 'object' ? Object.keys(data[0]) : [] };
      return c.value;
    } finally { computing.delete(id); }
  }

  function state(id) { return calcs.has(id) ? calcState(id) : datasetState(id); }

  function publicState(id) {
    var s = state(id);
    return { status: s.status, data: s.data, message: s.message, refreshing: s.refreshing, truncated: s.truncated, columns: s.columns, meta: s.meta };
  }

  function isShown(e) {
    for (var p = e; p; p = p.parentElement) if (p.hasAttribute && p.hasAttribute('hidden')) return false;
    return true;
  }
  function insideAnother(e) {
    return !!(e.parentElement && e.parentElement.closest('[data-draw]'));
  }

  function drawOne(name, d, e) {
    if (typeof d === 'function') { d(e); return; }
    var m = mounted.get(e);
    try {
      if (!m || m.name !== name) {
        e.replaceChildren();
        m = { name: name, made: d.mount ? d.mount(e) : undefined };
        mounted.set(e, m);
      }
      if (d.update) d.update(e, m.made);
    } catch (err) {
      mounted.delete(e);
      try { if (d.unmount && m) d.unmount(e, m.made); } catch (e2) { /* already failing */ }
      throw err;
    }
  }

  function render() {
    pending = false;
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](); } catch (err) { console.error('dash.onData', err); }
    }
    draws.forEach(function (d, name) {
      var els = document.querySelectorAll('[data-draw="' + name + '"]');
      for (var j = 0; j < els.length; j++) {
        var e = els[j];
        if (!isShown(e) || insideAnother(e)) continue;
        try { drawOne(name, d, e); } catch (err) { console.error('dash.draw ' + name, err); }
      }
    });
    mounted.forEach(function (m, e) {
      if (e.isConnected) return;
      mounted.delete(e);
      var d = draws.get(m.name);
      try { if (d && d.unmount) d.unmount(e, m.made); } catch (err) { console.error('dash.draw ' + m.name, err); }
    });
    var marked = document.querySelectorAll('[data-source]');
    for (var k = 0; k < marked.length; k++) {
      var ids = (marked[k].getAttribute('data-source') || '').split(/\s+/).filter(Boolean);
      var busy = ids.some(function (id) { var s = sources.get(id); return calcs.has(id) || !s ? false : s.refreshing; });
      if (busy) marked[k].setAttribute('data-dash-source-state', 'refreshing');
      else if (marked[k].hasAttribute('data-dash-source-state')) marked[k].removeAttribute('data-dash-source-state');
    }
    if (observer) observer.takeRecords();
  }

  function start() {
    if (started) return;
    started = true;
    window.addEventListener('resize', schedule);
    if (typeof MutationObserver === 'function') {
      // A tab or a <details> opened by the page's own controls. What a drawing writes from its
      // own handlers and timers doesn't count, nor does what a render itself wrote (render
      // drops those records), or onData setting hidden would redraw for ever.
      observer = new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) {
          var t = records[i].target;
          if (t.nodeType === 1 && !t.closest('[data-draw]')) { schedule(); return; }
        }
      });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['hidden', 'open'], subtree: true });
    }
    render();
  }

  window.dash = {
    data: publicState,
    loader: function (id, l) { loaders.set(id, l); var s = sources.get(id); if (s) { s.parsed = null; s.version++; } schedule(); },
    calc: function (id, c) { calcs.set(id, { inputs: c.inputs || [], fn: c.fn, key: null, value: null, version: 0 }); schedule(); },
    draw: function (name, d) { if (d !== undefined) draws.set(name, d); schedule(); },
    onData: function (fn) { listeners.push(fn); try { fn(); } catch (err) { console.error('dash.onData', err); } },
    params: params,
    setParams: function (values) {
      for (var k in values) {
        if (!Object.prototype.hasOwnProperty.call(values, k)) continue;
        if (values[k] === null || values[k] === undefined) delete saved[k]; else saved[k] = values[k];
      }
      try { window.localStorage.setItem(STORE_KEY, JSON.stringify(saved)); } catch (e) { /* private mode */ }
      paramsVersion++;
      schedule();
    },
    resetParams: function () {
      saved = {};
      try { window.localStorage.removeItem(STORE_KEY); } catch (e) { /* private mode */ }
      paramsVersion++;
      schedule();
    },
    setLink: function (name) {
      try { history.replaceState(null, '', name ? '#' + name : location.pathname + location.search); } catch (e) { location.hash = name || ''; }
    },
    refresh: function (id) { if (!calcs.has(id)) load(id, true); schedule(); },
    colors: ['#2bff3c', '#19b8a0', '#b65cff', '#ff8a1f', '#c8c8c8', '#ff4d4d', '#4da3ff', '#ffd84d'],
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else setTimeout(start, 0);
})();
