/* RevTile: the counting rules, with no DOM in them. The page (revtile.js) and
   dashboard/test/logic.test.ts both load this file alone, and a later CLI can too. Every
   function takes the rows the loaders hand over: subscriptions and events from the RevTile
   Worker's D1 database, Apple's and Stripe's money from PostHog.
   Only dinosaurs stand between you and your money. */
(function () {
  'use strict';
  const WINDOWS = [
    { days: 1, label: '1 d', name: 'day', prev: 'the day before' },
    { days: 7, label: '7 d', name: '7 days', prev: 'the 7 days before' },
    { days: 28, label: '28 d', name: '28 days', prev: 'the 28 days before' },
    { days: 90, label: '90 d', name: '90 days', prev: 'the 90 days before' },
  ];
  const DEFAULT_WINDOW = 28;
  const PULL_DAYS = 181;
  const CHART_DAYS = 90;
  const CHART_WEEKS = 13;
  const ROW_CAP = 5000;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY_MS = 86400000;
  /* A period that has already given way to the next one in the ledger still has to end:
     its start plus its length plus this slack (renewals land a little after the period). */
  const SLACK_MS = 2 * DAY_MS;

  /* The stores as the Worker names them, and the words the page uses. The live dataset's
     per-store columns carry the short suffix (new_24h_play, paying_play). */
  const STORES = [
    { id: 'apple', name: 'App Store', suffix: 'apple' },
    { id: 'google_play', name: 'Play', suffix: 'play' },
    { id: 'stripe', name: 'Stripe', suffix: 'stripe' },
  ];
  function storeName(store) {
    const s = STORES.find((x) => x.id === store);
    return s ? s.name : String(store || '—');
  }

  /* Event types (worker/src/types.ts). A paid event is a charge at the sticker price; a start
     event opens a period; a terminal one ends access. */
  const PAID_TYPES = ['started', 'converted', 'renewed', 'recovered'];
  const START_TYPES = ['started', 'trial_started', 'converted', 'renewed', 'recovered'];
  const NEW_TYPES = ['started', 'converted'];
  const TERMINAL_TYPES = ['expired', 'refunded'];
  const TERMINAL_STATUS = ['canceled', 'expired', 'refunded'];

  /* The stores' published cuts, used until a store's reports yield a measured share:
     Apple and Play keep 15% under their small-business terms; Stripe takes 2.9% + $0.30 a charge. */
  const PUBLISHED_CUT = { apple: 0.15, google_play: 0.15 };
  const STRIPE_FEE = { pct: 0.029, fixed: 0.30 };
  /* What reaches the bank from one charge of `usd` (one period's price). */
  function publishedNet(store, usd) {
    const s = Number(usd) || 0;
    if (store === 'stripe') return s * (1 - STRIPE_FEE.pct) - STRIPE_FEE.fixed;
    if (store in PUBLISHED_CUT) return s * (1 - PUBLISHED_CUT[store]);
    return s;
  }

  /* USD per one unit of each currency: the ECB euro reference rates of the asOf day, turned
     through EUR/USD. A currency not here is reported unconverted and adds nothing. Refresh the
     table and re-date the entries when a figure matters. */
  const RATES = {
    USD: { usd: 1, asOf: '2026-12-11' },
    EUR: { usd: 1.082, asOf: '2026-12-11' },
    GBP: { usd: 1.295731, asOf: '2026-12-11' },
    CAD: { usd: 0.696985, asOf: '2026-12-11' },
    AUD: { usd: 0.653342, asOf: '2026-12-11' },
    NZD: { usd: 0.539247, asOf: '2026-12-11' },
    JPY: { usd: 0.006203, asOf: '2026-12-11' },
    KRW: { usd: 0.000754, asOf: '2026-12-11' },
    CNY: { usd: 0.149687, asOf: '2026-12-11' },
    HKD: { usd: 0.127668, asOf: '2026-12-11' },
    SGD: { usd: 0.771535, asOf: '2026-12-11' },
    INR: { usd: 0.01082, asOf: '2026-12-11' },
    IDR: { usd: 0.000054, asOf: '2026-12-11' },
    MYR: { usd: 0.239635, asOf: '2026-12-11' },
    PHP: { usd: 0.015615, asOf: '2026-12-11' },
    THB: { usd: 0.029446, asOf: '2026-12-11' },
    CHF: { usd: 1.163816, asOf: '2026-12-11' },
    SEK: { usd: 0.095935, asOf: '2026-12-11' },
    NOK: { usd: 0.100876, asOf: '2026-12-11' },
    DKK: { usd: 0.144747, asOf: '2026-12-11' },
    PLN: { usd: 0.242194, asOf: '2026-12-11' },
    CZK: { usd: 0.044172, asOf: '2026-12-11' },
    HUF: { usd: 0.002937, asOf: '2026-12-11' },
    RON: { usd: 0.202277, asOf: '2026-12-11' },
    ISK: { usd: 0.007909, asOf: '2026-12-11' },
    TRY: { usd: 0.019528, asOf: '2026-12-11' },
    ILS: { usd: 0.301099, asOf: '2026-12-11' },
    ZAR: { usd: 0.057231, asOf: '2026-12-11' },
    MXN: { usd: 0.050227, asOf: '2026-12-11' },
    BRL: { usd: 0.174297, asOf: '2026-12-11' },
  };
  function toUsd(amount, currency) {
    const r = RATES[String(currency || '').trim().toUpperCase()];
    if (!r) return null;
    return (Number(amount) || 0) * r.usd;
  }
  /* Stripe counts money in the currency's minor unit; these currencies have none. */
  const ZERO_DECIMAL = ['BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF'];
  function fromMinor(amount, currency) {
    const cur = String(currency || '').trim().toUpperCase();
    return (Number(amount) || 0) / (ZERO_DECIMAL.includes(cur) ? 1 : 100);
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function dayKey(d) { return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  function todayKey(now) { return dayKey(now === undefined ? new Date() : new Date(now)); }
  function parseKey(key) {
    const parts = String(key).slice(0, 10).split('-').map(Number);
    return Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  }
  function addDays(key, n) { return dayKey(new Date(parseKey(key) + n * DAY_MS)); }
  function diffDays(from, to) { return Math.round((parseKey(to) - parseKey(from)) / DAY_MS); }
  function fmtDay(key) {
    if (!key) return '—';
    const d = new Date(parseKey(key));
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate();
  }
  function fmtInt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function fmtDelta(n) {
    const v = Number(n || 0);
    if (v > 0) return '+' + fmtInt(v);
    if (v < 0) return '−' + fmtInt(-v);
    return '±0';
  }
  function fmtUsd(n) {
    const v = Math.round(Number(n) || 0);
    if (v < 0) return '−$' + fmtInt(-v);
    return '$' + fmtInt(v);
  }
  function fmtPct(share) {
    if (share === null || share === undefined || !isFinite(Number(share))) return '—';
    return Math.round(Number(share) * 100) + '%';
  }
  function fmtMoney(micros, currency) {
    if (micros === null || micros === undefined || !isFinite(Number(micros))) return '—';
    return (Number(micros) / 1e6).toFixed(2) + ' ' + String(currency || '').toUpperCase();
  }
  function weekStart(key) {
    const d = new Date(parseKey(key));
    const back = (d.getUTCDay() + 6) % 7;
    return addDays(key, -back);
  }
  function niceTicks(max, count) {
    const m = Math.max(1, Number(max) || 0);
    const rough = m / Math.max(1, count);
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const step = Math.max(1, [1, 2, 5, 10].map((s) => s * pow).find((s) => s >= rough) || pow * 10);
    const out = [];
    for (let v = 0; v <= m + step - 1e-9; v += step) { out.push(Math.round(v * 1000) / 1000); if (v >= m) break; }
    if (out[out.length - 1] < m) out.push(Math.round((out[out.length - 1] + step) * 1000) / 1000);
    return out;
  }

  function windowDays(value) {
    const v = Number(value);
    return WINDOWS.some((w) => w.days === v) ? v : DEFAULT_WINDOW;
  }
  function windowWords(days) { return WINDOWS.find((w) => w.days === windowDays(days)) || WINDOWS[2]; }
  function windowOf(days, today) {
    const end = today;
    const start = addDays(end, -(days - 1));
    return { days, start, end, prevStart: addDays(start, -days), prevEnd: addDays(start, -1) };
  }
  function weekWindow(week) {
    return { days: 7, start: week, end: addDays(week, 6), prevStart: addDays(week, -7), prevEnd: addDays(week, -1) };
  }
  function inWindow(key, w) { const k = String(key || '').slice(0, 10); return k >= w.start && k <= w.end; }
  function inPrev(key, w) { const k = String(key || '').slice(0, 10); return k >= w.prevStart && k <= w.prevEnd; }

  function num(v) { const n = typeof v === 'number' ? v : Number(v); return isFinite(n) ? n : 0; }
  function ms(iso) { if (iso === null || iso === undefined || iso === '') return NaN; const t = Date.parse(String(iso)); return isFinite(t) ? t : NaN; }
  function dayOf(iso) { return String(iso || '').slice(0, 10); }
  function endOfDayMs(key) { return parseKey(key) + DAY_MS - 1000; }
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function median(values) {
    const v = values.filter((x) => isFinite(x)).sort((a, b) => a - b);
    if (!v.length) return null;
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }

  /* Production only. The queries already filter on it; the rules do too, so a sandbox row
     that reaches them (a Brontosaurus query, a fixture) never counts. A row without the
     column is a production row. */
  function isProduction(row) {
    return !!row && (row.environment === undefined || row.environment === null || row.environment === 'production');
  }
  function production(rows) { return (rows || []).filter(isProduction); }

  /* The subscriber: the developer's user id, or for a purchase without one the subscription
     itself (unattributed, counted once per store subscription). */
  function subscriberKey(row) {
    const user = row.user_id;
    if (user !== null && user !== undefined && String(user) !== '') return 'u:' + String(user);
    return 's:' + String(row.subscription_id !== undefined ? row.subscription_id : row.id);
  }
  function isUnattributed(row) { return row.user_id === null || row.user_id === undefined || String(row.user_id) === ''; }

  /* The product's period, from the gap between period_start and period_end, snapped to the
     usual store periods; null when the row has no period. */
  const PERIODS = [
    { days: 7, months: 12 / 52, name: 'week' },
    { days: 30, months: 1, name: 'month' },
    { days: 90, months: 3, name: 'quarter' },
    { days: 182, months: 6, name: 'half year' },
    { days: 365, months: 12, name: 'year' },
  ];
  function periodOf(row) {
    const start = ms(row.period_start), end = ms(row.period_end);
    if (!isFinite(start) || !isFinite(end) || end <= start) return null;
    const days = (end - start) / DAY_MS;
    for (const p of PERIODS) if (Math.abs(days - p.days) <= p.days * 0.15) return { days: p.days, months: p.months, name: p.name, snapped: true };
    return { days, months: days / 30.4375, name: Math.round(days) + ' days', snapped: false };
  }
  function periodMs(row) { const p = periodOf(row); return p ? p.days * DAY_MS : NaN; }
  /* One row's own price in USD (null when the price or the rate is missing). */
  function priceUsd(row) {
    if (row.price_micros === null || row.price_micros === undefined || row.price_micros === '') return null;
    return toUsd(num(row.price_micros) / 1e6, row.currency);
  }

  /* Events grouped per subscription, oldest first, production only. */
  function groupEvents(events) {
    const by = new Map();
    for (const e of production(events)) {
      const k = String(e.subscription_id);
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(e);
    }
    for (const list of by.values()) list.sort((a, b) => ms(a.occurred_at) - ms(b.occurred_at));
    return by;
  }
  function endsOf(sub) {
    const a = ms(sub.period_end), b = ms(sub.grace_until);
    if (isFinite(a) && isFinite(b)) return Math.max(a, b);
    return isFinite(a) ? a : b;
  }
  /* What came before the earliest event the page holds, when the pull starts after the
     subscription did: a renewal follows a paid period, a conversion a trial, a recovery a
     billing issue; anything else that is not a start follows a paid period. */
  function impliedBefore(type) {
    if (type === 'started' || type === 'trial_started') return 'none';
    if (type === 'converted') return 'trial';
    if (type === 'recovered') return 'billing';
    return 'paying';
  }

  /* The ledger rule: the state of one subscription at the instant T.
     - Production only; a subscription with no event at or before T, created after T, did not exist.
     - The latest event at or before T decides first: expired or refunded means access had ended.
     - A row whose status says access ended (canceled, expired, refunded) with no such event
       in the ledger ended when the row last changed.
     - Inside the row's current period (T at or after period_start) the row decides: access
       until max(period_end, grace_until), trialing is a trial, grace counts as paying,
       past_due is a billing issue from its billing_issue event on (or once the period ran out).
     - Before the current period the ledger decides: a billing issue is a billing issue, a
       period opened by trial_started is a trial, anything else pays; but a period still has
       to end: its opening event plus the product's period (from the row) plus two days.
     States: 'paying' | 'grace' | 'trial' | 'billing' | 'ended' | 'none'. */
  function stateAt(sub, evs, T) {
    if (!isProduction(sub)) return 'none';
    const list = evs || [];
    let last = null, lastStart = null;
    for (const e of list) {
      if (!(ms(e.occurred_at) <= T)) break;
      last = e;
      if (START_TYPES.includes(e.type)) lastStart = e;
    }
    const created = ms(sub.created_at);
    const hasTerminal = list.some((e) => TERMINAL_TYPES.includes(e.type));
    if (TERMINAL_STATUS.includes(sub.status) && !hasTerminal && ms(sub.updated_at) <= T) return 'ended';
    if (last && TERMINAL_TYPES.includes(last.type)) return 'ended';
    let before = null;
    if (!last) {
      if (!(created <= T)) return 'none';
      before = list.length ? impliedBefore(list[0].type) : null;
      if (before === 'none') return 'none';
    }
    const curStart = ms(sub.period_start);
    const inCurrent = isFinite(curStart) ? T >= curStart : !list.length || before === null;
    if (inCurrent) {
      const end = endsOf(sub);
      const covered = isFinite(end) && end > T;
      if (sub.status === 'past_due') return (last && last.type === 'billing_issue') || !covered ? 'billing' : 'paying';
      if (!covered) return 'ended';
      if (sub.status === 'trialing') return 'trial';
      if (sub.status === 'grace') return T < ms(sub.period_end) ? 'paying' : 'grace';
      if (sub.status === 'active') return 'paying';
      if (last && last.type === 'billing_issue') return 'billing';
      if (lastStart && lastStart.type === 'trial_started') return 'trial';
      return 'paying';
    }
    if (!last) return before;
    if (last.type === 'billing_issue') return 'billing';
    const L = periodMs(sub);
    if (lastStart && isFinite(L) && ms(lastStart.occurred_at) + L + SLACK_MS < T) return 'ended';
    if (lastStart && lastStart.type === 'trial_started') return 'trial';
    return 'paying';
  }
  function isPayingState(s) { return s === 'paying' || s === 'grace'; }

  /* Distinct subscribers in a state at the instant; the store is the subscription with the
     latest end. Unattributed subscriptions are counted apart as well. */
  function countAt(subs, byId, T, want) {
    const best = new Map();
    for (const s of production(subs)) {
      if (!want(stateAt(s, byId.get(String(s.id)), T))) continue;
      const k = subscriberKey(s);
      const cur = best.get(k);
      if (!cur || endsOf(s) > endsOf(cur)) best.set(k, s);
    }
    const by_store = {};
    let unattributed = 0;
    for (const s of best.values()) {
      by_store[s.store] = (by_store[s.store] || 0) + 1;
      if (isUnattributed(s)) unattributed++;
    }
    return { count: best.size, by_store, unattributed, keys: new Set(best.keys()) };
  }
  function payingAt(subs, events, T) {
    const r = countAt(subs, groupEvents(events), T, isPayingState);
    return { count: r.count, by_store: r.by_store, unattributed: r.unattributed };
  }
  function trialsAt(subs, events, T) {
    const r = countAt(subs, groupEvents(events), T, (s) => s === 'trial');
    return { count: r.count, by_store: r.by_store, unattributed: r.unattributed };
  }
  /* One subscription's own price as a month in USD, or null (no period, no price, no rate). */
  function monthlyUsd(s) {
    const p = periodOf(s), usd = priceUsd(s);
    return p && usd !== null ? usd / p.months : null;
  }
  /* Recurring revenue at an instant, from the ledger: every subscription paying then (trials
     not), its own price as a month. */
  function mrrAt(subs, byId, T) {
    let usd = 0;
    for (const s of production(subs)) if (isPayingState(stateAt(s, byId.get(String(s.id)), T))) usd += num(monthlyUsd(s));
    return round2(usd);
  }
  /* For each of the last `days` days: paying subscribers, trials and recurring revenue at the
     end of that day (today: now). */
  function payingSeries(subs, events, days, today, nowMs) {
    const byId = groupEvents(events);
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const day = addDays(today, -i);
      const T = i === 0 && nowMs !== undefined ? Math.min(nowMs, endOfDayMs(day)) : endOfDayMs(day);
      out.push({
        day,
        paying: countAt(subs, byId, T, isPayingState).count,
        trials: countAt(subs, byId, T, (s) => s === 'trial').count,
        mrr: mrrAt(subs, byId, T),
      });
    }
    return out;
  }
  /* The change in recurring revenue over the window: now against the window's start. */
  function mrrChange(subs, events, w, nowMs) {
    const byId = groupEvents(events);
    const start = mrrAt(subs, byId, parseKey(w.start) - 1000);
    const end = mrrAt(subs, byId, nowMs === undefined ? endOfDayMs(w.end) : Math.min(nowMs, endOfDayMs(w.end)));
    return { start, end, share: start > 0 ? (end - start) / start : null };
  }

  /* New subscribers: a subscriber whose first paid start (started or converted, the
     production ledger over the days the page reads) falls in the window. A renewal, a
     restore or a second subscription does not count twice; a trial counts when it converts. */
  function firstPaid(events) {
    const first = new Map();
    for (const e of production(events)) {
      if (!NEW_TYPES.includes(e.type)) continue;
      const k = subscriberKey(e);
      const cur = first.get(k);
      if (!cur || ms(e.occurred_at) < ms(cur.occurred_at)) first.set(k, e);
    }
    return Array.from(first.values());
  }
  function newIn(events, w) {
    const by_store = {};
    let count = 0, before = 0, unattributed = 0;
    for (const e of firstPaid(events)) {
      const d = dayOf(e.occurred_at);
      if (inWindow(d, w)) { count++; by_store[e.store] = (by_store[e.store] || 0) + 1; if (isUnattributed(e)) unattributed++; }
      else if (inPrev(d, w)) before++;
    }
    return { count, before, delta: count - before, by_store, unattributed };
  }
  /* Left: a subscription whose access ended (expired or refunded) in the window after a paid
     period. One that only ever had a trial is a trial that ended, counted with the trials. */
  function hadPaidBefore(list, e) {
    let sawStart = false;
    for (const x of list) {
      if (ms(x.occurred_at) > ms(e.occurred_at)) break;
      if (PAID_TYPES.includes(x.type)) return true;
      if (START_TYPES.includes(x.type)) sawStart = true;
    }
    return !sawStart;
  }
  function endings(events) {
    const out = [];
    for (const list of groupEvents(events).values()) {
      for (const e of list) if (TERMINAL_TYPES.includes(e.type)) out.push({ e, paid: hadPaidBefore(list, e) });
    }
    return out;
  }
  function leftIn(events, w) {
    const subs = new Set(), by_store = {};
    let refunded = 0, expired = 0;
    for (const { e, paid } of endings(events)) {
      if (!paid || !inWindow(dayOf(e.occurred_at), w)) continue;
      const k = String(e.subscription_id);
      if (subs.has(k)) continue;
      subs.add(k);
      by_store[e.store] = (by_store[e.store] || 0) + 1;
      if (e.type === 'refunded') refunded++; else expired++;
    }
    return { count: subs.size, expired, refunded, by_store };
  }
  /* Churn: of the subscribers paying at the window's start (the end of the day before), the
     share no longer paying at its end (now). Both instants read the ledger. */
  function churn(subs, events, w, nowMs) {
    const byId = groupEvents(events);
    const startT = parseKey(w.start) - 1000;
    const endT = nowMs === undefined ? endOfDayMs(w.end) : Math.min(nowMs, endOfDayMs(w.end));
    const atStart = countAt(subs, byId, startT, isPayingState).keys;
    const atEnd = countAt(subs, byId, endT, isPayingState).keys;
    let lost = 0;
    for (const k of atStart) if (!atEnd.has(k)) lost++;
    return { lost, paying_at_start: atStart.size, share: atStart.size > 0 ? lost / atStart.size : null };
  }
  /* Cancels (renewal turned off), refunds and billing issues by the event's day. */
  function cancelsIn(events, w) {
    let canceled = 0, refunds = 0, refund_usd = 0, billing_issues = 0, uncanceled = 0;
    for (const e of production(events)) {
      if (!inWindow(dayOf(e.occurred_at), w)) continue;
      if (e.type === 'canceled') canceled++;
      else if (e.type === 'uncanceled') uncanceled++;
      else if (e.type === 'billing_issue') billing_issues++;
      else if (e.type === 'refunded') { refunds++; refund_usd += num(priceUsd(e)); }
    }
    return { canceled, uncanceled, refunds, refund_usd: round2(refund_usd), billing_issues };
  }

  /* Trials: started by trial_started's day; converted by the converted event's day; a trial
     that ended unpaid by its expired or refunded event, or a trialing row whose period ran out
     with no event. */
  function trialsIn(subs, events, w, today, nowMs) {
    const now = nowMs === undefined ? endOfDayMs(today) : nowMs;
    let started = 0, converted = 0, expired = 0;
    const t2p = [];
    const byId = groupEvents(events);
    for (const list of byId.values()) {
      let trialAt = null;
      for (const e of list) {
        const d = dayOf(e.occurred_at);
        if (e.type === 'trial_started') { trialAt = e.occurred_at; if (inWindow(d, w)) started++; }
        else if (e.type === 'converted') {
          if (inWindow(d, w)) { converted++; if (trialAt) t2p.push((ms(e.occurred_at) - ms(trialAt)) / DAY_MS); }
        }
      }
    }
    for (const { e, paid } of endings(events)) if (!paid && inWindow(dayOf(e.occurred_at), w)) expired++;
    const ending_7d = [];
    let in_flight = 0, wont_renew = 0;
    const weekEnd = now + 7 * DAY_MS;
    for (const s of production(subs)) {
      if (s.status !== 'trialing') continue;
      const end = endsOf(s);
      const evs = byId.get(String(s.id)) || [];
      if (isFinite(end) && end <= now && !evs.some((e) => TERMINAL_TYPES.includes(e.type)) && inWindow(dayOf(new Date(end).toISOString()), w)) expired++;
      if (!(end > now)) continue;
      in_flight++;
      if (num(s.auto_renew) === 0) wont_renew++;
      if (end <= weekEnd) ending_7d.push({ id: String(s.id), user_id: s.user_id === undefined ? null : s.user_id, store: s.store, product_id: s.product_id, ends_at: new Date(end).toISOString().replace('.000Z', 'Z'), day: dayOf(new Date(end).toISOString()), renews: num(s.auto_renew) === 1 ? 'yes' : 'no' });
    }
    ending_7d.sort((a, b) => ms(a.ends_at) - ms(b.ends_at));
    const ended = converted + expired;
    return {
      started, converted, expired, ended, in_flight, wont_renew,
      conversion_share: ended > 0 ? converted / ended : null,
      ending_7d,
      median_trial_to_paid_days: t2p.length ? Math.round(median(t2p) * 10) / 10 : null,
    };
  }

  /* Money at the sticker price: the price each started, converted, renewed or recovered
     event carries, in its own currency, converted to USD at the rate table. A currency the
     table lacks is named and adds nothing; an event with no price is counted as unpriced. */
  function stickerIn(events, w) {
    let usd = 0, charges = 0, unpriced = 0;
    const by_store = {}, native = new Map(), unconverted = new Set();
    for (const e of production(events)) {
      if (!PAID_TYPES.includes(e.type) || !inWindow(dayOf(e.occurred_at), w)) continue;
      charges++;
      if (e.price_micros === null || e.price_micros === undefined || e.price_micros === '') { unpriced++; continue; }
      const cur = String(e.currency || '').trim().toUpperCase() || '?';
      native.set(cur, (native.get(cur) || 0) + num(e.price_micros) / 1e6);
      const v = priceUsd(e);
      if (v === null) { unconverted.add(cur); continue; }
      usd += v;
      by_store[e.store] = (by_store[e.store] || 0) + v;
    }
    for (const k of Object.keys(by_store)) by_store[k] = round2(by_store[k]);
    const by_currency = Array.from(native, ([currency, amount]) => ({ currency, amount: round2(amount) }));
    return { usd: round2(usd), by_store, charges, unpriced, unconverted: Array.from(unconverted), by_currency };
  }

  /* Recurring revenue now: every subscription paying now and not in a trial, its own price
     turned into a month by its period (an annual $599.99 is about $50 a month). After cuts:
     each store's measured share where its reports exist, else its published cut, and then the
     word estimated. A row with no period or no rate is counted apart and adds nothing. */
  function recurring(subs, nowMs, shares) {
    const sh = shares || {};
    let sticker = 0, bank = 0, estimated = false, count = 0, unknown_period = 0;
    const unconverted = new Set();
    const by_store = {};
    for (const s of production(subs)) {
      if (!(s.status === 'active' || s.status === 'grace') || !(endsOf(s) > nowMs)) continue;
      count++;
      const p = periodOf(s);
      const usd = priceUsd(s);
      if (!p) { unknown_period++; continue; }
      if (usd === null) { unconverted.add(String(s.currency || '?').toUpperCase()); continue; }
      const monthly = usd / p.months;
      sticker += monthly;
      const share = sh[s.store];
      let net;
      if (typeof share === 'number' && isFinite(share)) net = monthly * share;
      else { net = publishedNet(s.store, usd) / p.months; estimated = true; }
      bank += net;
      const b = by_store[s.store] || (by_store[s.store] = { sticker: 0, bank: 0, count: 0 });
      b.sticker += monthly; b.bank += net; b.count++;
    }
    for (const b of Object.values(by_store)) { b.sticker = round2(b.sticker); b.bank = round2(b.bank); }
    sticker = round2(sticker); bank = round2(bank);
    return { sticker, bank, share: sticker > 0 ? bank / sticker : null, estimated, count, unknown_period, unconverted: Array.from(unconverted), by_store };
  }

  /* Reached the bank. Apple rows: one per report day × country × currency × product type ×
     subscription with units, proceeds (refunds negative), customer_paid and reports_through;
     one extra row with an empty day carries reports_through. Stripe rows: one per day × type
     (charge | refund | fee) × currency with gross_minor, fee_minor and net_minor in the
     currency's minor unit. */
  function reportsThrough(rows) {
    let through = null;
    for (const r of rows || []) {
      const d = dayOf(r.reports_through);
      if (d && (!through || d > through)) through = d;
    }
    return through;
  }
  function appleBankIn(rows, w) {
    const byCur = new Map();
    let units = 0;
    for (const r of rows || []) {
      if (!r.day || !inWindow(dayOf(r.day), w)) continue;
      const cur = String(r.currency || '').trim().toUpperCase() || 'USD';
      byCur.set(cur, (byCur.get(cur) || 0) + num(r.proceeds));
      units += num(r.units);
    }
    let usd = 0;
    const unconverted = [], by_currency = [];
    for (const [currency, proceeds] of byCur) {
      const v = toUsd(proceeds, currency);
      by_currency.push({ currency, proceeds: round2(proceeds), usd: v === null ? null : round2(v) });
      if (v === null) unconverted.push(currency); else usd += v;
    }
    return { usd: round2(usd), by_currency, unconverted, reports_through: reportsThrough(rows), units };
  }
  /* Stripe's charges, refunds and its separately billed fee rows: the fee rows count as fees
     and come off the net; a charge's own fee column counts too where Stripe deducts per charge. */
  function stripeBankIn(rows, w) {
    let gross = 0, fees = 0, refunds = 0, net = 0;
    const unconverted = new Set();
    for (const r of rows || []) {
      if (!inWindow(dayOf(r.day), w)) continue;
      const cur = String(r.currency || 'usd').trim().toUpperCase();
      const conv = (v) => toUsd(fromMinor(v, cur), cur);
      const n = conv(r.net_minor);
      if (n === null) { unconverted.add(cur); continue; }
      net += n;
      if (r.type === 'fee') { fees += -n; continue; }
      gross += num(conv(r.gross_minor));
      fees += num(conv(r.fee_minor));
      if (r.type === 'refund') refunds += -n;
    }
    return { usd: round2(net), gross: round2(gross), fees: round2(fees), refunds: round2(refunds), unconverted: Array.from(unconverted).join(', ') };
  }
  function bankIn(apple, stripe) {
    const covers = [];
    let usd = 0;
    if (apple) { covers.push('App Store'); usd += num(apple.usd); }
    if (stripe) { covers.push('Stripe'); usd += num(stripe.usd); }
    return { usd: round2(usd), covers, through: apple ? apple.reports_through : null, stripe_connected: !!stripe };
  }
  /* Per store: what reached the bank over what the sticker said, where the sticker was
     nonzero and the store has reported (a null bank figure is "no report yet", never zero). */
  function measuredShare(sticker, bank) {
    const out = {};
    const keys = new Set([...Object.keys(sticker || {}), ...Object.keys(bank || {})]);
    for (const k of keys) {
      const st = num(sticker && sticker[k]);
      const b = bank ? bank[k] : null;
      out[k] = st > 0 && b !== null && b !== undefined && isFinite(Number(b)) ? Number(b) / st : null;
    }
    return out;
  }
  /* Apple's measured share over the last 90 days of its reports, where a sale exists. */
  function appleShare(events, apple, today) {
    const w90 = windowOf(90, today);
    const st = stickerIn(events, w90).by_store.apple || 0;
    const a = appleBankIn(apple, w90);
    return measuredShare({ apple: st }, { apple: a.units > 0 ? a.usd : null }).apple;
  }

  /* The chart's weeks, Monday first, the current week last. */
  function lastWeeks(weeks, today) {
    const out = [];
    const thisWeek = weekStart(today);
    for (let i = weeks - 1; i >= 0; i--) out.push(addDays(thisWeek, -7 * i));
    return out;
  }
  function weeklySticker(events, weeks, today) {
    return lastWeeks(weeks, today).map((week) => ({ week, usd: stickerIn(events, weekWindow(week)).usd }));
  }
  function weeklyApple(apple, weeks, today) {
    const through = reportsThrough(apple);
    return lastWeeks(weeks, today).map((week) => {
      const w = weekWindow(week);
      return { week, usd: appleBankIn(apple, w).usd, reported: !!through && w.end <= through };
    });
  }
  function weeklyStripe(stripe, weeks, today) {
    return lastWeeks(weeks, today).map((week) => ({ week, usd: stripeBankIn(stripe, weekWindow(week)).usd }));
  }

  /* Per week overlapping the window: new subscribers, renewals, renewals turned off, billing
     issues, refunds and expiries after a paid period, and the net (new minus left). */
  function joinedLeft(events, w) {
    const rows = new Map();
    for (let wk = weekStart(w.start); wk <= weekStart(w.end); wk = addDays(wk, 7)) {
      rows.set(wk, { week: wk, new_subs: 0, renewed: 0, canceled: 0, billing_issues: 0, refunded: 0, expired: 0, net: 0 });
    }
    const bump = (day, key) => { const r = rows.get(weekStart(day)); if (r) r[key] += 1; };
    for (const e of firstPaid(events)) bump(dayOf(e.occurred_at), 'new_subs');
    for (const e of production(events)) {
      const d = dayOf(e.occurred_at);
      if (e.type === 'renewed' || e.type === 'recovered') bump(d, 'renewed');
      else if (e.type === 'canceled') bump(d, 'canceled');
      else if (e.type === 'billing_issue') bump(d, 'billing_issues');
    }
    for (const { e, paid } of endings(events)) if (paid) bump(dayOf(e.occurred_at), e.type === 'refunded' ? 'refunded' : 'expired');
    for (const r of rows.values()) r.net = r.new_subs - r.refunded - r.expired;
    return Array.from(rows.values());
  }

  /* The subscribers: every subscription paying now (newest first), then those in grace, then
     those past due whose period ended in the last 30 days. Its own price, its month, its
     store; an unattributed one says so. */
  function subscribersTable(subs, events, nowMs) {
    const byId = groupEvents(events);
    const groups = { paying: [], grace: [], billing: [] };
    for (const s of production(subs)) {
      const st = stateAt(s, byId.get(String(s.id)), nowMs);
      if (st === 'billing' && !(ms(s.period_end) + 30 * DAY_MS > nowMs)) continue;
      if (groups[st]) groups[st].push(s);
    }
    const since = (s) => {
      const list = byId.get(String(s.id)) || [];
      const first = list.find((e) => START_TYPES.includes(e.type));
      return dayOf(first ? first.occurred_at : s.created_at);
    };
    const toRow = (s, state) => {
      const p = periodOf(s);
      const usd = priceUsd(s);
      const word = state === 'grace' ? 'grace' : state === 'billing' ? 'past due' : num(s.auto_renew) === 0 ? "won't renew" : 'paying';
      return {
        id: String(s.id),
        user: isUnattributed(s) ? null : String(s.user_id),
        store: storeName(s.store),
        product_id: s.product_id,
        price: fmtMoney(s.price_micros, s.currency),
        monthly_usd: p && usd !== null ? round2(usd / p.months) : null,
        period: p ? p.name : null,
        since: since(s),
        renews: dayOf(s.period_end),
        status_word: word,
      };
    };
    const newestFirst = (a, b) => ms(b.created_at) - ms(a.created_at);
    return groups.paying.sort(newestFirst).map((s) => toRow(s, 'paying'))
      .concat(groups.grace.sort(newestFirst).map((s) => toRow(s, 'grace')))
      .concat(groups.billing.sort(newestFirst).map((s) => toRow(s, 'billing')));
  }

  /* By store for the window: paying now (the live row), new and left in the window, the
     sticker revenue and the recurring revenue. The bank columns come from their own sources. */
  function byStore(live, subs, events, w, nowMs) {
    const l = live || {};
    const n = newIn(events, w).by_store;
    const left = leftIn(events, w).by_store;
    const st = stickerIn(events, w).by_store;
    const rec = recurring(subs, nowMs, {}).by_store;
    return STORES.map((s) => ({
      store_id: s.id, store: s.name,
      paying: num(l['paying_' + s.suffix]),
      new_in: n[s.id] || 0, left_in: left[s.id] || 0,
      sticker: st[s.id] || 0,
      mrr: rec[s.id] ? rec[s.id].sticker : 0,
    }));
  }

  /* The hero's words from the live row. */
  function storesLine(live, span) {
    const names = STORES.filter((s) => num(live['new_' + span + '_' + s.suffix]) > 0).map((s) => s.name);
    return names.length ? names.join(' · ') : '—';
  }
  function heroWords(live) {
    const l = live || {};
    const ended = num(l.trials_ended_28d);
    return {
      new_24h_delta: num(l.new_24h) - num(l.new_prev_24h),
      stores_5h: storesLine(l, '5h'),
      stores_12h: storesLine(l, '12h'),
      stores_24h: storesLine(l, '24h'),
      conversion_28d: ended > 0 ? num(l.trials_converted_28d) / ended : null,
      paying_delta_28d: num(l.new_28d) - num(l.ended_28d),
    };
  }

  window.revtileLogic = {
    WINDOWS, DEFAULT_WINDOW, PULL_DAYS, CHART_DAYS, CHART_WEEKS, ROW_CAP, DAY_MS,
    STORES, PAID_TYPES, START_TYPES, NEW_TYPES, TERMINAL_TYPES, PUBLISHED_CUT, STRIPE_FEE, RATES, ZERO_DECIMAL, PERIODS,
    storeName, publishedNet, toUsd, fromMinor,
    todayKey, addDays, diffDays, fmtDay, fmtInt, fmtDelta, fmtUsd, fmtPct, fmtMoney, weekStart, niceTicks, endOfDayMs, parseKey,
    windowDays, windowWords, windowOf, weekWindow, inWindow, inPrev, round2, median,
    isProduction, production, subscriberKey, isUnattributed, periodOf, priceUsd, groupEvents, stateAt,
    payingAt, trialsAt, payingSeries, monthlyUsd, mrrChange, firstPaid, newIn, leftIn, churn, cancelsIn, trialsIn,
    stickerIn, recurring, appleBankIn, stripeBankIn, bankIn, measuredShare, appleShare,
    weeklySticker, weeklyApple, weeklyStripe, joinedLeft, subscribersTable, byStore, heroWords,
  };
})();
