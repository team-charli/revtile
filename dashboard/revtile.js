/* RevTile: the page's loaders, calculations and drawings over window.revtileLogic. Runs inside
   the Claude Dashboard type (dash.*). Every write to the page happens in a drawing; outside
   them a script only listens and sets attributes (the one-writer rule). */
(function () {
  'use strict';
  const L = window.revtileLogic;
  const D1 = ['live', 'subscriptions', 'events'];
  const POSTHOG = ['apple_proceeds', 'stripe_proceeds'];
  const PX = { green: 'var(--rt-green)', dark: 'var(--rt-green-dark)', teal: 'var(--rt-teal)', purple: 'var(--rt-purple)', orange: 'var(--rt-orange)', grey: 'var(--rt-grey)' };
  const STORE_COLOR = { stripe: PX.green, apple: PX.purple, google_play: PX.teal };

  /* The Cloudflare connector's execute answers with whatever the code returned: here D1's
     `result[0].results`, the row objects. It may come as text, as JSON inside a text block,
     or still wrapped in the API's envelope; this takes the rows out and fails in D1's words. */
  const d1Loader = {
    description: "The row objects D1 returned through the Cloudflare connector, taken out of any text or API wrapper; a D1 error fails the source in D1's words; 5,000 rows means the list was cut.",
    fn: ({ answer }) => {
      const fail = (m) => { throw new Error(String(m).slice(0, 300)); };
      const errorOf = (o) => {
        if (o.success === false || (Array.isArray(o.errors) && o.errors.length)) {
          const e = Array.isArray(o.errors) && o.errors.length ? o.errors[0] : o.error;
          return (e && (e.message || e)) || 'D1 refused the query';
        }
        if (typeof o.error === 'string') return o.error;
        if (o.error && typeof o.error.message === 'string') return o.error.message;
        return null;
      };
      let a = answer;
      for (let i = 0; i < 8; i++) {
        if (typeof a === 'string') {
          const t = a.trim();
          const m = /<untrusted-data-([\w-]+)>\s*([\s\S]*?)\s*<\/untrusted-data-\1>/.exec(t);
          const body = (m ? m[2] : t).trim();
          if (!body.startsWith('[') && !body.startsWith('{')) fail(body || 'Empty answer from the Cloudflare connector');
          try { a = JSON.parse(body); } catch (e) { fail(body); }
          continue;
        }
        if (Array.isArray(a)) {
          if (a.length && a.every((x) => x && typeof x === 'object' && x.type === 'text' && typeof x.text === 'string')) { a = a.map((x) => x.text).join('\n'); continue; }
          if (a.length === 1 && a[0] && typeof a[0] === 'object' && Array.isArray(a[0].results)) { const err = errorOf(a[0]); if (err) fail(err); a = a[0].results; continue; }
          const rows = a;
          return { columns: rows.length ? Object.keys(rows[0]) : [], rows, truncated: rows.length >= 5000 };
        }
        if (a && typeof a === 'object') {
          const err = errorOf(a);
          if (err) fail(err);
          if (Array.isArray(a.results)) { a = a.results; continue; }
          if ('result' in a) { a = a.result; continue; }
          if (Array.isArray(a.content)) { a = a.content.map((c) => (c && typeof c.text === 'string') ? c.text : '').join('\n'); continue; }
          if (Array.isArray(a.rows)) { a = a.rows; continue; }
          fail('Unrecognised Cloudflare answer: ' + Object.keys(a).join(', '));
        }
        fail('Unrecognised Cloudflare answer');
      }
      fail('Cloudflare answer nested too deep');
    },
  };
  for (const id of D1) dash.loader(id, d1Loader);

  /* PostHog's exec answers {query, results: "<pipe-delimited table>"}; this turns it into rows.
     Days, names, types and currencies stay text; a taxonomy warning block is dropped. */
  const posthogLoader = {
    description: "PostHog's pipe-delimited result table as rows; a taxonomy warning block is dropped; days, names, types and currencies stay text.",
    fn: ({ answer }) => {
      const TEXT = ['day', 'country', 'currency', 'product_type', 'subscription', 'customer_currency', 'reports_through', 'type'];
      const parse = (a0) => {
        let a = a0;
        if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { /* plain text */ } }
        let text = null;
        if (a && typeof a === 'object' && !Array.isArray(a)) {
          if (Array.isArray(a.results)) {
            const rows = a.results;
            if (rows.length && Array.isArray(rows[0]) && Array.isArray(a.columns)) {
              return { columns: a.columns, rows: rows.map((r) => Object.fromEntries(a.columns.map((c, i) => [c, r[i]]))) };
            }
            return { columns: rows.length ? Object.keys(rows[0]) : [], rows };
          }
          if (typeof a.results === 'string') text = a.results;
          else if (Array.isArray(a.content)) text = a.content.map((c) => (c && typeof c.text === 'string') ? c.text : '').join('\n');
          else if (typeof a.error === 'string') throw new Error(a.error);
        } else if (typeof a === 'string') {
          text = a;
        }
        if (text === null) throw new Error('Unrecognised PostHog answer: ' + Object.keys(a || {}).join(', '));
        const inner = text.trim();
        if (inner.startsWith('{')) { try { return parse(JSON.parse(inner)); } catch (e) { /* not JSON after all */ } }
        const cleaned = inner.replace(/<taxonomy_warnings>[\s\S]*?<\/taxonomy_warnings>/g, '').trim();
        if (/^(Error\b|Tool failed)/i.test(cleaned)) throw new Error(cleaned.slice(0, 300));
        const lines = cleaned.split('\n').map((l) => l.trim()).filter((l) => l.length);
        if (!lines.length) return { columns: [], rows: [] };
        const columns = lines[0].split('|');
        const rows = lines.slice(1).map((line) => {
          const cells = line.split('|');
          const row = {};
          columns.forEach((c, i) => {
            const v = cells[i] === undefined ? null : cells[i];
            if (v === null || v === '' || v === '(null)' || v === 'NULL' || v === '1970-01-01T00:00:00Z') row[c] = null;
            else if (!TEXT.includes(c) && /^-?\d+(\.\d+)?$/.test(v)) row[c] = Number(v);
            else if (v === 'true') row[c] = 1;
            else if (v === 'false') row[c] = 0;
            else row[c] = v;
          });
          return row;
        });
        return { columns, rows };
      };
      return parse(answer);
    },
  };
  for (const id of POSTHOG) dash.loader(id, posthogLoader);

  /* Calculations. Every one that follows the window reads it through dash.params(). */
  const windowDays = () => L.windowDays(dash.params().window);
  const windowNow = () => L.windowOf(windowDays(), L.todayKey());

  dash.calc('hero_words', {
    title: 'The hero in words',
    description: 'From the live row: which stores the new subscribers of each span came from, the 24-hour difference against the day before, the 28-day trial conversion share and the paying delta.',
    inputs: ['live'],
    fn: (live) => [window.revtileLogic.heroWords(live[0] || {})],
  });
  dash.calc('window_tiles', {
    title: 'The window from D1, one row',
    description: 'For the chosen window, from the subscriptions and the events ledger alone: recurring revenue per month at each row’s own price with the published store cuts and its change since the window start, revenue at the sticker price and its change against the window before, new subscribers and the window before, churn over paying at the window start, renewals turned off, refunds and billing issues, and the trial figures.',
    inputs: ['subscriptions', 'events'],
    fn: (subscriptions, events) => {
      const R = window.revtileLogic;
      const today = R.todayKey();
      const now = Date.now();
      const w = R.windowOf(R.windowDays(dash.params().window), today);
      const rec = R.recurring(subscriptions, now, {});
      const st = R.stickerIn(events, w);
      const n = R.newIn(events, w);
      const ch = R.churn(subscriptions, events, w, now);
      const ca = R.cancelsIn(events, w);
      const tr = R.trialsIn(subscriptions, events, w, today, now);
      const mc = R.mrrChange(subscriptions, events, w, now);
      const prev = R.stickerIn(events, { days: w.days, start: w.prevStart, end: w.prevEnd, prevStart: w.prevStart, prevEnd: w.prevEnd }).usd;
      return [{
        mrr: rec.sticker, mrr_start: mc.start, mrr_change: mc.share,
        revenue_prev: prev, revenue_change: prev > 0 ? (st.usd - prev) / prev : null, mrr_bank_est: rec.bank, mrr_share_est: rec.share, mrr_subs: rec.count, mrr_no_period: rec.unknown_period, mrr_unconverted: rec.unconverted.join(', '),
        revenue_sticker: st.usd, charges: st.charges, unpriced: st.unpriced, revenue_unconverted: st.unconverted.join(', '),
        new_subs: n.count, new_subs_before: n.before, new_subs_delta: n.delta, new_unattributed: n.unattributed,
        churn_share: ch.share, churn_lost: ch.lost, churn_start: ch.paying_at_start,
        canceled: ca.canceled, refunds: ca.refunds, refund_usd: ca.refund_usd, billing_issues: ca.billing_issues,
        trials_started: tr.started, trials_converted: tr.converted, trials_expired: tr.expired, trials_ended: tr.ended, conversion_share: tr.conversion_share,
        trials_in_flight: tr.in_flight, trials_wont_renew: tr.wont_renew, median_trial_to_paid_days: tr.median_trial_to_paid_days,
      }];
    },
  });
  dash.calc('apple_window', {
    title: "Apple's window",
    description: "Apple's daily sales reports over the chosen window: developer proceeds per currency turned into USD at the page's rate table, units, the day the reports run through, currencies the table lacks; Apple's measured share of the sticker over the last 90 days; and recurring revenue after cuts with that share. Stands apart so an App Store source that is not connected stops nothing else.",
    inputs: ['subscriptions', 'events', 'apple_proceeds'],
    fn: (subscriptions, events, apple_proceeds) => {
      const R = window.revtileLogic;
      const today = R.todayKey();
      const w = R.windowOf(R.windowDays(dash.params().window), today);
      const a = R.appleBankIn(apple_proceeds, w);
      const share = R.appleShare(events, apple_proceeds, today);
      const rec = R.recurring(subscriptions, Date.now(), { apple: share });
      return [{
        apple_usd: a.usd, apple_units: a.units, apple_through: a.reports_through, apple_unconverted: a.unconverted.join(', '),
        apple_native: a.by_currency.map((c) => c.proceeds + ' ' + c.currency).join(' · '),
        apple_share_90d: share, mrr_bank: rec.bank, mrr_share: rec.share, mrr_estimated: rec.estimated ? 1 : 0,
      }];
    },
  });
  dash.calc('stripe_window', {
    title: "Stripe's window",
    description: "Stripe's charges, refunds and fee rows over the chosen window, turned from the currency's minor unit into USD: gross, fees, refunds and what reached the bank; stands apart so a Stripe source that is not connected stops nothing else.",
    inputs: ['stripe_proceeds'],
    fn: (stripe_proceeds) => [window.revtileLogic.stripeBankIn(stripe_proceeds, window.revtileLogic.windowOf(window.revtileLogic.windowDays(dash.params().window), window.revtileLogic.todayKey()))],
  });
  dash.calc('paying_series', {
    title: 'Paying subscribers and recurring revenue by day',
    description: 'For each of the last 90 days, from the events ledger: the distinct subscribers paying at the end of that day, those in a trial, and recurring revenue then (each paying subscription’s own price as a month).',
    inputs: ['subscriptions', 'events'],
    fn: (subscriptions, events) => window.revtileLogic.payingSeries(subscriptions, events, window.revtileLogic.CHART_DAYS, window.revtileLogic.todayKey(), Date.now()),
  });
  dash.calc('weekly_sticker', {
    title: 'Revenue by week, sticker price',
    description: 'For each of the last 13 weeks, the prices on the started, converted, renewed and recovered events, in USD.',
    inputs: ['events'],
    fn: (events) => window.revtileLogic.weeklySticker(events, window.revtileLogic.CHART_WEEKS, window.revtileLogic.todayKey()),
  });
  dash.calc('weekly_apple', {
    title: "Apple's weeks",
    description: "For each of the last 13 weeks, Apple's proceeds in USD and whether its reports have reached the week's end.",
    inputs: ['apple_proceeds'],
    fn: (apple_proceeds) => window.revtileLogic.weeklyApple(apple_proceeds, window.revtileLogic.CHART_WEEKS, window.revtileLogic.todayKey()),
  });
  dash.calc('weekly_stripe', {
    title: "Stripe's weeks",
    description: "For each of the last 13 weeks, Stripe's net of charges, refunds and fees in USD.",
    inputs: ['stripe_proceeds'],
    fn: (stripe_proceeds) => window.revtileLogic.weeklyStripe(stripe_proceeds, window.revtileLogic.CHART_WEEKS, window.revtileLogic.todayKey()),
  });
  dash.calc('by_store', {
    title: 'By store',
    description: 'One row per store: paying now (the live row), new subscribers and those who left in the chosen window, revenue at the sticker price in it, and recurring revenue per month now.',
    inputs: ['live', 'subscriptions', 'events'],
    fn: (live, subscriptions, events) => {
      const R = window.revtileLogic;
      return R.byStore(live[0] || {}, subscriptions, events, R.windowOf(R.windowDays(dash.params().window), R.todayKey()), Date.now());
    },
  });
  dash.calc('joined_left', {
    title: 'Who joined, who left',
    description: 'Per week overlapping the chosen window, from the events ledger: new subscribers, renewals, renewals turned off, billing issues, refunds and expiries after a paid period, and the net.',
    inputs: ['events'],
    fn: (events) => window.revtileLogic.joinedLeft(events, window.revtileLogic.windowOf(window.revtileLogic.windowDays(dash.params().window), window.revtileLogic.todayKey())),
  });
  dash.calc('trials_section', {
    title: 'Trials ending this week',
    description: 'The store trials that end in the next seven days, soonest first, with the store, the product and whether they are set to renew.',
    inputs: ['subscriptions', 'events'],
    fn: (subscriptions, events) => {
      const R = window.revtileLogic;
      const today = R.todayKey();
      return R.trialsIn(subscriptions, events, R.windowOf(R.windowDays(dash.params().window), today), today, Date.now()).ending_7d
        .map((t) => ({ id: t.id, user: t.user_id === null || t.user_id === undefined || t.user_id === '' ? null : String(t.user_id), store: R.storeName(t.store), product_id: t.product_id, day: t.day, renews: t.renews }));
    },
  });
  dash.calc('subscribers', {
    title: 'The subscribers',
    description: 'One row per subscription paying now, newest first, then those in grace and those past due: user, store, product, its own price, that price per month in USD, since, next renewal and status.',
    inputs: ['subscriptions', 'events'],
    fn: (subscriptions, events) => window.revtileLogic.subscribersTable(subscriptions, events, Date.now()),
  });


  /* Helpers for the drawings. */
  const A = window.revtileArt;
  const ok = (s) => s && s.status === 'ok' && Array.isArray(s.data);
  const text = (s) => document.createTextNode(String(s));
  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) { if (k === 'text') e.textContent = v; else e.setAttribute(k, v); }
    if (children) for (const c of children) e.appendChild(typeof c === 'string' ? text(c) : c);
    return e;
  }
  const SVG = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs) {
    const e = document.createElementNS(SVG, tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    return e;
  }
  function dash_(e) { e.replaceChildren(text('—')); }
  function rowOf(sourceId, idx) {
    const s = dash.data(sourceId);
    if (!ok(s)) return null;
    return s.data[idx] || null;
  }
  function fmt(v, format) {
    if (v === null || v === undefined) return '—';
    switch (format) {
      case 'usd': return L.fmtUsd(v);
      case 'pct': return L.fmtPct(v);
      case 'plus': return L.fmtDelta(v);
      case 'minus': return '−' + L.fmtInt(v);
      case 'day': return L.fmtDay(v);
      case 'num': return typeof v === 'number' ? (Number.isInteger(v) ? L.fmtInt(v) : v.toFixed(1)) : String(v);
      case 'int': return typeof v === 'number' ? L.fmtInt(v) : String(v);
      default: return String(v);
    }
  }
  function userCell(user, store) {
    const td = el('td');
    if (user === null || user === undefined) { td.setAttribute('class', 'rt-dim'); td.textContent = 'unattributed · ' + store; }
    else td.textContent = String(user);
    return td;
  }

  /* Controls: tabs, the window select. Outside the drawings they only listen and set
     hidden, value and aria-* (the one-writer rule). */
  const tabs = Array.from(document.querySelectorAll('.rt-tabs button[data-tab]'));
  const pages = Array.from(document.querySelectorAll('.rt-page'));
  function openTab(id, link) {
    if (!pages.some((p) => p.id === id)) return;
    for (const p of pages) p.hidden = p.id !== id;
    for (const t of tabs) t.setAttribute('aria-selected', t.dataset.tab === id ? 'true' : 'false');
    if (link && typeof dash.setLink === 'function') dash.setLink(id);
  }
  for (const t of tabs) t.addEventListener('click', () => openTab(t.dataset.tab, true));
  const hash = typeof location !== 'undefined' && location.hash ? location.hash.slice(1) : '';
  if (hash) openTab(hash, false);
  const selects = Array.from(document.querySelectorAll('select.rt-select'));
  for (const s of selects) s.addEventListener('change', () => dash.setParams({ window: Number(s.value) }));
  dash.onData(() => {
    const d = windowDays();
    for (const s of selects) if (document.activeElement !== s) s.value = String(d);
    const failed = D1.some((id) => { const s = dash.data(id); return s && s.status === 'error'; });
    document.querySelectorAll('#failed').forEach((p) => { p.hidden = !failed; });
    const cut = ['subscriptions', 'events'].some((id) => { const s = dash.data(id); return s && s.truncated; });
    document.querySelectorAll('#truncated').forEach((p) => { p.hidden = !cut; });
  });

  /* Words that follow the window. */
  dash.draw('win-name', (e) => { e.textContent = L.windowWords(windowDays()).name; });
  dash.draw('win-prev', (e) => { e.textContent = L.windowWords(windowDays()).prev; });
  dash.draw('win-start', (e) => { const w = windowNow(); e.textContent = w.days === 1 ? 'Today' : L.fmtDay(w.start); });

  /* One number from one row of a source. */
  dash.draw('tile', (e) => {
    const row = rowOf(e.dataset.source, Number(e.dataset.row) || 0);
    if (!row) { dash_(e); return; }
    e.textContent = fmt(row[e.dataset.field], e.dataset.format);
    e.classList.remove('dash-skeleton');
  });
  /* A signed change: a count (+24) or, with data-format="pct", a share (+12.8%). */
  dash.draw('delta', (e) => {
    const row = rowOf(e.dataset.source, Number(e.dataset.row) || 0);
    e.classList.remove('rt-up', 'rt-down');
    const raw = row ? row[e.dataset.field] : null;
    if (raw === null || raw === undefined || !isFinite(Number(raw))) { dash_(e); return; }
    const v = Number(raw);
    if (e.dataset.format === 'pct') {
      const p = Math.round(v * 1000) / 10;
      e.textContent = (p > 0 ? '+' : p < 0 ? '−' : '±') + Math.abs(p).toFixed(1) + '%';
    } else e.textContent = L.fmtDelta(v);
    if (v > 0) e.classList.add('rt-up');
    if (v < 0) e.classList.add('rt-down');
  });
  dash.draw('stores', (e) => {
    const row = rowOf('hero_words', 0);
    if (!row) { dash_(e); return; }
    e.textContent = row[e.dataset.field] || '—';
  });
  dash.draw('as-of', (e) => {
    const row = rowOf('live', 0);
    if (!row || !row.now_utc) { dash_(e); return; }
    const d = new Date(String(row.now_utc));
    e.textContent = isFinite(d.getTime()) ? d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : String(row.now_utc);
  });

  /* The money tiles' lines. */
  dash.draw('note', (e) => {
    const kind = e.dataset.kind;
    const t = rowOf('window_tiles', 0);
    if (!t) { dash_(e); return; }
    if (kind === 'recurring') {
      if (!t.mrr_subs) { e.textContent = 'nobody is paying yet'; return; }
      const a = rowOf('apple_window', 0);
      const bank = a ? a.mrr_bank : t.mrr_bank_est;
      const share = a ? a.mrr_share : t.mrr_share_est;
      const estimated = a ? !!a.mrr_estimated : true;
      const parts = [text('≈ '), el('b', { text: L.fmtUsd(bank) }), text(' a month reaches the bank after store cuts · ' + L.fmtPct(share) + (estimated ? ' · estimated' : ''))];
      if (t.mrr_no_period) parts.push(text(' · ' + L.fmtInt(t.mrr_no_period) + ' with no period, not counted'));
      if (t.mrr_unconverted) parts.push(text(' · unconverted: ' + t.mrr_unconverted));
      e.replaceChildren(...parts);
      return;
    }
    if (kind === 'sticker') {
      const parts = [L.fmtInt(t.charges) + (t.charges === 1 ? ' charge' : ' charges')];
      if (t.unpriced) parts.push(L.fmtInt(t.unpriced) + ' with no price');
      if (t.revenue_unconverted) parts.push('unconverted: ' + t.revenue_unconverted);
      e.textContent = parts.join(' · ');
      return;
    }
    if (kind === 'bank') {
      const a = rowOf('apple_window', 0);
      const s = rowOf('stripe_window', 0);
      const covers = [];
      let usd = 0;
      if (a) { covers.push('App Store'); usd += Number(a.apple_usd) || 0; }
      if (s) { covers.push('Stripe'); usd += Number(s.usd) || 0; }
      if (!covers.length) { e.textContent = 'no bank source answered yet'; return; }
      const parts = [el('b', { text: L.fmtUsd(L.round2(usd)), 'data-chomp': 'Reached the bank' }), text(' in the bank · ' + covers.join(', '))];
      if (a) parts.push(text(a.apple_through ? ' · Apple reports through ' + L.fmtDay(a.apple_through) : ' · no Apple report yet'));
      else parts.push(text(' · App Store: connect the source'));
      if (a && a.apple_unconverted) parts.push(text(' · unconverted: ' + a.apple_unconverted));
      if (!s) parts.push(text(' · Stripe: connect the source'));
      else if (s.unconverted) parts.push(text(' · unconverted: ' + s.unconverted));
      parts.push(text(' · Play: not wired'));
      e.replaceChildren(...parts);
    }
  });
  dash.draw('bar', (e) => {
    const t = rowOf('window_tiles', 0);
    if (!t) { e.style.width = '0'; return; }
    let share = null;
    if (e.dataset.field === 'mrr_share') {
      const a = rowOf('apple_window', 0);
      share = a ? a.mrr_share : t.mrr_share_est;
    } else if (e.dataset.field === 'bank_share') {
      const a = rowOf('apple_window', 0);
      const s = rowOf('stripe_window', 0);
      const usd = (a ? Number(a.apple_usd) || 0 : 0) + (s ? Number(s.usd) || 0 : 0);
      share = t.revenue_sticker > 0 && (a || s) ? usd / t.revenue_sticker : null;
    }
    const pct = typeof share === 'number' && isFinite(share) ? Math.max(0, Math.min(100, share * 100)) : 0;
    e.style.width = pct.toFixed(1) + '%';
  });

  /* Charts, pixel style: stepped lines (a staircase, never a curve), square bars, crisp edges. */
  function panel(host) {
    host.replaceChildren();
    const p = el('div', { class: 'rt-panel' });
    const tip = el('div', { class: 'rt-tip', hidden: '' });
    p.appendChild(tip); host.appendChild(p);
    return { p, tip };
  }
  function clearSvg(p) { p.querySelectorAll('svg, .rt-empty').forEach((s) => s.remove()); }
  function tipAt(tip, x, W, lines) {
    tip.replaceChildren();
    tip.appendChild(el('div', { class: 'rt-tip-head', text: lines.head }));
    for (const r of lines.rows) {
      const row = el('div', { class: 'rt-tip-row' });
      const name = el('span'); const key = el('i'); key.style.background = r.color; name.appendChild(key); name.appendChild(text(r.name));
      row.appendChild(name); row.appendChild(el('b', { text: r.value }));
      tip.appendChild(row);
    }
    tip.hidden = false;
    const tw = tip.offsetWidth || 140;
    tip.style.left = Math.max(0, Math.min(x + 12, W - tw)) + 'px';
    tip.style.top = '4px';
  }
  function axisLabel(s, x, y, anchor, words) { const t = svg('text', { x: Math.round(x), y: Math.round(y), 'text-anchor': anchor }); t.textContent = words; s.appendChild(t); return t; }
  function frame(p, ticks, fmtTick, aria) {
    const W = Math.max(240, p.clientWidth || 600); const H = W < 420 ? 170 : 220;
    const yMax = ticks[ticks.length - 1];
    const m = { top: 12, right: 10, bottom: 24, left: 14 + String(fmtTick(yMax)).length * 8 };
    const plotW = W - m.left - m.right; const plotH = H - m.top - m.bottom;
    const y = (v) => Math.round(m.top + plotH - (Math.max(0, v) / yMax) * plotH);
    const s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img', 'aria-label': aria, 'shape-rendering': 'crispEdges' });
    for (const t of ticks) {
      s.appendChild(svg('line', { x1: m.left, y1: y(t), x2: W - m.right, y2: y(t), class: t === 0 ? 'rt-axis' : 'rt-grid' }));
      axisLabel(s, m.left - 6, y(t) + 4, 'end', fmtTick(t));
    }
    return { W, H, m, plotW, plotH, y, s };
  }
  function stepPath(xs, ys) {
    let d = 'M' + xs[0] + ',' + ys[0];
    for (let i = 1; i < xs.length; i++) d += 'H' + xs[i] + 'V' + ys[i];
    return d;
  }
  function stepChart(p, tip, rows, series, fmtTick, aria) {
    clearSvg(p);
    const n = rows.length;
    const ticks = L.niceTicks(Math.max(1, ...rows.flatMap((r) => series.map((sr) => Number(r[sr.key]) || 0))), 4);
    const f = frame(p, ticks, fmtTick, aria);
    const band = f.plotW / n;
    const x = (i) => Math.round(f.m.left + i * band);
    const xs = rows.map((r, i) => x(i)).concat([x(n)]);
    const w = windowNow();
    const i0 = rows.findIndex((r) => r.day >= w.start);
    if (i0 > 0) f.s.appendChild(svg('rect', { x: x(i0), y: f.m.top, width: x(n) - x(i0), height: f.plotH, class: 'rt-shade' }));
    for (const sr of series) {
      const ys = rows.map((r) => f.y(Number(r[sr.key]) || 0));
      ys.push(ys[ys.length - 1]);
      const d = stepPath(xs, ys);
      if (sr.fill) { const area = svg('path', { d: d + 'V' + f.y(0) + 'H' + xs[0] + 'Z', class: 'rt-area' }); area.style.fill = sr.fill; f.s.appendChild(area); }
      const line = svg('path', { d, fill: 'none', 'stroke-width': 4, 'stroke-linecap': 'square', 'stroke-linejoin': 'miter' });
      line.style.stroke = sr.color;
      f.s.appendChild(line);
    }
    for (const i of Array.from(new Set([0, Math.floor(n / 2), n - 1]))) axisLabel(f.s, x(i) + band / 2, f.H - 6, i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle', L.fmtDay(rows[i].day));
    rows.forEach((r, i) => {
      const hit = svg('rect', { x: x(i), y: f.m.top, width: Math.max(1, band), height: f.plotH, fill: 'transparent' });
      hit.addEventListener('pointermove', () => tipAt(tip, x(i), f.W, { head: L.fmtDay(r.day), rows: series.map((sr) => ({ name: sr.name, color: sr.color, value: sr.fmt(r[sr.key]) })) }));
      f.s.appendChild(hit);
    });
    f.s.addEventListener('pointerleave', () => { tip.hidden = true; });
    p.appendChild(f.s);
  }
  function weeklyBars(p, tip, weeks, appleWeeks, stripeWeeks) {
    clearSvg(p);
    const n = weeks.length;
    const appleBy = new Map((appleWeeks || []).map((r) => [r.week, r]));
    const stripeBy = new Map((stripeWeeks || []).map((r) => [r.week, Number(r.usd) || 0]));
    const bank = weeks.map((r) => L.round2((appleBy.has(r.week) ? Number(appleBy.get(r.week).usd) || 0 : 0) + (stripeBy.get(r.week) || 0)));
    const reported = weeks.map((r) => (appleWeeks && appleWeeks.length ? !!(appleBy.get(r.week) || {}).reported : true));
    const sticker = weeks.map((r) => Number(r.usd) || 0);
    const f = frame(p, L.niceTicks(Math.max(1, ...sticker, ...bank), 4), L.fmtUsd, 'Revenue per week over the last 13 weeks: the sticker price and what reached the bank');
    const band = f.plotW / n; const bw = Math.max(4, Math.min(36, Math.floor(band - 6)));
    const x = (i) => Math.round(f.m.left + i * band + (band - bw) / 2);
    weeks.forEach((r, i) => {
      if (sticker[i] > 0) { const b = svg('rect', { x: x(i), y: f.y(sticker[i]), width: bw, height: f.y(0) - f.y(sticker[i]), class: reported[i] ? 'rt-bar-sticker' : 'rt-bar-sticker rt-bar-open' }); b.style.fill = PX.dark; f.s.appendChild(b); }
      if (bank[i] > 0) { const b = svg('rect', { x: x(i) + 4, y: f.y(bank[i]), width: Math.max(2, bw - 8), height: f.y(0) - f.y(bank[i]) }); b.style.fill = PX.green; f.s.appendChild(b); }
    });
    for (const i of Array.from(new Set([0, Math.floor(n / 2), n - 1]))) axisLabel(f.s, x(i) + bw / 2, f.H - 6, i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle', L.fmtDay(weeks[i].week));
    weeks.forEach((r, i) => {
      const hit = svg('rect', { x: Math.round(f.m.left + i * band), y: f.m.top, width: Math.max(1, band), height: f.plotH, fill: 'transparent' });
      hit.addEventListener('pointermove', () => tipAt(tip, x(i), f.W, { head: 'Week of ' + L.fmtDay(r.week) + (reported[i] ? '' : ' · Apple reports not in'), rows: [{ name: 'Sticker price', color: PX.dark, value: L.fmtUsd(sticker[i]) }, { name: 'Reached the bank', color: PX.green, value: L.fmtUsd(bank[i]) }] }));
      f.s.appendChild(hit);
    });
    f.s.addEventListener('pointerleave', () => { tip.hidden = true; });
    p.appendChild(f.s);
  }
  function failedPanel(p, words) { clearSvg(p); p.appendChild(el('p', { class: 'rt-empty', text: words })); }
  dash.draw('mrr-chart', {
    mount: (host) => panel(host),
    update: (host, made) => {
      const ps = dash.data('paying_series');
      if (ok(ps) && ps.data.length) stepChart(made.p, made.tip, ps.data, [{ key: 'mrr', name: 'Recurring revenue', color: PX.green, fill: PX.dark, fmt: (v) => L.fmtUsd(v) }], L.fmtUsd, 'Recurring revenue a month at the end of each of the last 90 days');
      else if (ps && ps.status === 'error') failedPanel(made.p, 'Recurring revenue by day did not load.');
      else clearSvg(made.p);
    },
  });
  dash.draw('paying-chart', {
    mount: (host) => panel(host),
    update: (host, made) => {
      const ps = dash.data('paying_series');
      if (ok(ps) && ps.data.length) stepChart(made.p, made.tip, ps.data, [{ key: 'trials', name: 'In a trial', color: PX.teal, fmt: (v) => L.fmtInt(v) }, { key: 'paying', name: 'Paying', color: PX.green, fmt: (v) => L.fmtInt(v) }], L.fmtInt, 'Paying subscribers and trials at the end of each of the last 90 days');
      else if (ps && ps.status === 'error') failedPanel(made.p, 'Paying by day did not load.');
      else clearSvg(made.p);
    },
  });
  dash.draw('weekly-chart', {
    mount: (host) => panel(host),
    update: (host, made) => {
      const wk = dash.data('weekly_sticker'); const wa = dash.data('weekly_apple'); const sw = dash.data('weekly_stripe');
      if (ok(wk) && wk.data.length) weeklyBars(made.p, made.tip, wk.data, ok(wa) ? wa.data : null, ok(sw) ? sw.data : []);
      else if (wk && wk.status === 'error') failedPanel(made.p, 'Revenue by week did not load.');
      else clearSvg(made.p);
    },
  });
  /* Revenue by store: horizontal pixel bars of the window's sticker revenue. */
  dash.draw('store-bars', (host) => {
    const s = dash.data('by_store');
    host.replaceChildren();
    if (!ok(s)) { host.appendChild(el('p', { class: 'rt-empty', text: s && s.status === 'error' ? 'The store figures did not load.' : '—' })); return; }
    const max = Math.max(1, ...s.data.map((r) => Number(r.sticker) || 0));
    for (const r of s.data) {
      const row = el('div', { class: 'rt-sbar', 'data-key': r.store_id });
      row.appendChild(el('span', { class: 'rt-sbar-name', text: r.store }));
      const track = el('span', { class: 'rt-sbar-track' });
      const fill = el('i');
      fill.style.width = Math.max(r.sticker > 0 ? 2 : 0, (100 * (Number(r.sticker) || 0)) / max).toFixed(1) + '%';
      fill.style.background = STORE_COLOR[r.store_id] || PX.grey;
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('b', { class: 'rt-sbar-val', text: L.fmtUsd(r.sticker), 'data-chomp': r.store + ' revenue' }));
      host.appendChild(row);
    }
  });

  /* The closed sections' summary lines. */
  dash.draw('summary', (e) => {
    const kind = e.dataset.kind;
    if (kind === 'store') {
      const s = dash.data('by_store');
      if (!ok(s) || !s.data.length) { dash_(e); return; }
      e.textContent = s.data.map((r) => r.store + ' ' + L.fmtInt(r.paying)).join(' · ');
    } else if (kind === 'movement') {
      const j = dash.data('joined_left');
      if (!ok(j)) { dash_(e); return; }
      const sum = (k) => j.data.reduce((t, r) => t + (Number(r[k]) || 0), 0);
      e.textContent = L.fmtDelta(sum('new_subs')) + ' joined · −' + L.fmtInt(sum('refunded') + sum('expired')) + ' left';
    } else if (kind === 'trials') {
      const t = rowOf('window_tiles', 0); const ending = dash.data('trials_section');
      if (!t) { dash_(e); return; }
      e.textContent = L.fmtInt(t.trials_started) + ' started · ' + (ok(ending) ? L.fmtInt(ending.data.length) : '—') + ' ending this week';
    } else if (kind === 'subscribers') {
      const s = dash.data('subscribers');
      if (!ok(s)) { dash_(e); return; }
      const paying = s.data.filter((r) => r.status_word === 'paying' || r.status_word === "won't renew").length;
      const unattributed = s.data.filter((r) => r.user === null).length;
      e.textContent = L.fmtInt(paying) + ' paying' + (unattributed ? ' · ' + L.fmtInt(unattributed) + ' unattributed' : '');
    }
  });

  /* The tables. A failed source says so in its own place. */
  function failedRow(body, cols, words) { const tr = el('tr'); tr.appendChild(el('td', { colspan: String(cols), class: 'rt-dim', text: words })); body.appendChild(tr); }
  dash.draw('store-rows', (body) => {
    const s = dash.data('by_store');
    body.replaceChildren();
    if (!ok(s)) { if (s && s.status === 'error') failedRow(body, 8, 'The store figures did not load.'); return; }
    const a = rowOf('apple_window', 0);
    const st = rowOf('stripe_window', 0);
    for (const r of s.data) {
      const tr = el('tr', { 'data-key': r.store_id });
      tr.appendChild(el('td', { text: r.store }));
      tr.appendChild(el('td', { text: L.fmtInt(r.paying) }));
      tr.appendChild(el('td', { text: L.fmtInt(r.new_in) }));
      tr.appendChild(el('td', { text: L.fmtInt(r.left_in) }));
      tr.appendChild(el('td', { text: L.fmtUsd(r.sticker) }));
      tr.appendChild(el('td', { class: 'rt-narrow-hide', text: L.fmtUsd(r.mrr) }));
      if (r.store_id === 'stripe') {
        tr.appendChild(el('td', { class: st ? '' : 'rt-dim', text: st ? L.fmtUsd(st.fees) + ' fees' : 'connect the source', 'data-source': 'stripe_window', 'data-field': 'fees', 'data-row': '0' }));
        tr.appendChild(el('td', { class: st ? '' : 'rt-dim', text: st ? L.fmtUsd(st.usd) : '—', 'data-source': 'stripe_window', 'data-field': 'usd', 'data-row': '0' }));
      } else if (r.store_id === 'google_play') {
        tr.appendChild(el('td', { class: 'rt-dim', text: 'not wired' }));
        tr.appendChild(el('td', { class: 'rt-dim', text: '—' }));
      } else {
        const kept = a && a.apple_units > 0 ? L.round2(r.sticker - a.apple_usd) : null;
        tr.appendChild(el('td', { class: kept === null ? 'rt-dim' : '', text: kept === null ? (a ? 'no sale reported' : 'connect the source') : L.fmtUsd(kept) }));
        tr.appendChild(el('td', { class: a ? '' : 'rt-dim', text: a ? L.fmtUsd(a.apple_usd) + (a.apple_native ? ' · ' + a.apple_native : '') : '—', 'data-source': 'apple_window', 'data-field': 'apple_usd', 'data-row': '0' }));
      }
      body.appendChild(tr);
    }
  });
  dash.draw('movement-rows', (body) => {
    const j = dash.data('joined_left');
    body.replaceChildren();
    if (!ok(j)) { if (j && j.status === 'error') failedRow(body, 8, 'The ledger did not load.'); return; }
    for (const r of j.data) {
      const tr = el('tr', { 'data-key': r.week });
      tr.appendChild(el('td', { text: L.fmtDay(r.week) }));
      for (const k of ['new_subs', 'renewed', 'canceled', 'billing_issues', 'refunded', 'expired']) tr.appendChild(el('td', { class: (r[k] ? '' : 'rt-dim') + (k === 'billing_issues' || k === 'canceled' ? ' rt-narrow-hide' : ''), text: L.fmtInt(r[k]) }));
      tr.appendChild(el('td', { class: r.net > 0 ? 'rt-up' : r.net < 0 ? 'rt-down' : 'rt-dim', text: L.fmtDelta(r.net) }));
      body.appendChild(tr);
    }
  });
  dash.draw('ending-rows', (body) => {
    const t = dash.data('trials_section');
    body.replaceChildren();
    if (!ok(t)) { if (t && t.status === 'error') failedRow(body, 5, 'The trials did not load.'); return; }
    if (!t.data.length) { failedRow(body, 5, 'No trial ends in the next seven days.'); return; }
    for (const r of t.data) {
      const tr = el('tr', { 'data-key': r.id });
      tr.appendChild(userCell(r.user, r.store));
      tr.appendChild(el('td', { text: r.store }));
      tr.appendChild(el('td', { class: 'rt-narrow-hide', text: r.product_id || '—' }));
      tr.appendChild(el('td', { text: L.fmtDay(r.day) }));
      tr.appendChild(el('td', { class: r.renews === 'yes' ? '' : 'rt-down', text: r.renews }));
      body.appendChild(tr);
    }
  });
  dash.draw('subscriber-rows', (body) => {
    const s = dash.data('subscribers');
    body.replaceChildren();
    if (!ok(s)) { if (s && s.status === 'error') failedRow(body, 8, 'The subscribers did not load.'); return; }
    if (!s.data.length) { failedRow(body, 8, 'Nobody is paying yet. The dinosaurs are waiting.'); return; }
    for (const r of s.data) {
      const tr = el('tr', { 'data-key': r.id });
      tr.appendChild(userCell(r.user, r.store));
      tr.appendChild(el('td', { text: r.store }));
      tr.appendChild(el('td', { class: 'rt-narrow-hide', text: r.product_id || '—' }));
      tr.appendChild(el('td', { class: 'rt-narrow-hide', text: r.price + (r.period ? ' / ' + r.period : '') }));
      tr.appendChild(el('td', { text: r.monthly_usd === null ? '—' : L.fmtUsd(r.monthly_usd) }));
      tr.appendChild(el('td', { class: 'rt-narrow-hide', text: L.fmtDay(r.since) }));
      tr.appendChild(el('td', { text: L.fmtDay(r.renews) }));
      tr.appendChild(el('td', { class: r.status_word === 'paying' ? '' : 'rt-down', text: r.status_word }));
      body.appendChild(tr);
    }
  });

  /* Scenery and dinosaurs, from the sprite table in revtile-art.js. Scenery is drawn once; a
     dinosaur's drawing owns its button, its droppings and its timers. */
  dash.draw('sprite', (e) => {
    const name = e.dataset.sprite;
    const first = e.firstElementChild;
    if (first && first.classList && first.classList.contains('rt-px-' + name)) return;
    e.replaceChildren(A.svgOf(name, Number(e.dataset.scale) || 4));
  });
  dash.draw('dino', {
    mount: (host) => A.mountDino(host, host.dataset.sprite, Number(host.dataset.scale) || 3),
    update: (host, dino) => A.updateDino(dino),
    unmount: (host, dino) => A.unmountDino(dino),
  });
})();
