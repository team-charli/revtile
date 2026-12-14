/**
 * dash-runtime.js, the browser `dash` that `revtile dashboard` serves in place of the Claude Dashboard
 * type: loaders reshape answers, calcs recompute when their inputs or the params change,
 * drawings mount once and update, onData fires on data and on resize, a hidden part waits until
 * it is shown, a missing dataset reaches the page as missing; then the real RevTile page
 * (index.html, revtile-logic.js, revtile-art.js, revtile.js, unchanged) on fixture answers.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { Window } from 'happy-dom'
import { afterEach, describe, expect, it } from 'vitest'

type State = { status: string; data: unknown; message: string | null; refreshing: boolean; truncated: boolean; columns: string[] }
type DrawObj = { mount: (el: Element) => unknown; update: (el: Element, made: unknown) => void; unmount?: (el: Element, made: unknown) => void }
type Dash = {
  data: (id: string) => State
  loader: (id: string, l: { description?: string; fn: (a: { answer: unknown }) => unknown }) => void
  calc: (id: string, c: { inputs: string[]; fn: (...rows: unknown[]) => unknown; title?: string }) => void
  draw: (name: string, d?: ((el: Element) => void) | DrawObj) => void
  onData: (fn: () => void) => void
  params: () => Record<string, unknown>
  setParams: (v: Record<string, unknown>) => void
  resetParams: () => void
  setLink: (name: string) => void
  refresh: (id: string) => void
  colors: string[]
}
type Body = { status: 'ok'; columns: string[]; rows: Record<string, unknown>[] } | { status: 'missing' | 'error'; message: string }
type Booted = { win: Window; doc: Document; dash: Dash; fetched: string[]; run: (code: string) => void }

const here = (name: string): string => fileURLToPath(new URL('../' + name, import.meta.url))
const source = (name: string): string => readFileSync(here(name), 'utf8')
const RUNTIME = source('dash-runtime.js')

const open: Window[] = []
afterEach(() => { while (open.length) open.pop()?.close() })

/** A page with the runtime first, its datasets answered from `answers` (anything else is a 404 missing). */
function boot(body: string, answers: Record<string, Body>, params: Record<string, unknown> = {}): Booted {
  const win = new Window({ url: 'http://localhost/dashboard/', width: 1280, height: 900, settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true } })
  open.push(win)
  const doc = win.document as unknown as Document
  doc.body.innerHTML = body
  const fetched: string[] = []
  const fetchStub = async (url: string): Promise<{ status: number; text: () => Promise<string> }> => {
    fetched.push(url)
    const id = decodeURIComponent(url.replace(/^.*api\/datasets\//, ''))
    const b: Body = answers[id] ?? { status: 'missing', message: 'There is no dataset ' + id }
    return { status: answers[id] ? 200 : 404, text: async () => JSON.stringify(b) }
  }
  Object.defineProperty(win, 'fetch', { value: fetchStub, configurable: true, writable: true })
  const run = (code: string, attrs: Record<string, string> = {}): void => {
    const s = doc.createElement('script')
    for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v)
    s.textContent = code
    doc.body.appendChild(s)
  }
  run(RUNTIME, { 'data-params': JSON.stringify(params) })
  const dash = (win as unknown as { dash?: Dash }).dash
  if (!dash) throw new Error('dash-runtime.js did not define window.dash')
  return { win, doc, dash, fetched, run }
}
/** Lets fetches answer and the runtime's scheduled renders run. */
async function settle(): Promise<void> {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 2))
}
const rows = (...r: Record<string, unknown>[]): Body => ({ status: 'ok', columns: r.length ? Object.keys(r[0] ?? {}) : [], rows: r })

describe('dash.data and loaders', () => {
  it('is loading with [] until the answer, then runs the loader over {columns, results}', async () => {
    const b = boot('', { a: rows({ n: 1 }, { n: 2 }) })
    const seen: unknown[] = []
    b.dash.loader('a', { fn: ({ answer }) => { seen.push(answer); return { columns: ['n', 'twice'], rows: (answer as { results: { n: number }[] }).results.map((r) => ({ n: r.n, twice: r.n * 2 })), truncated: true } } })
    const first = b.dash.data('a')
    expect(first.status).toBe('loading')
    expect(first.data).toEqual([])
    await settle()
    expect(seen).toEqual([]) // the loader runs when the page reads the answer
    const a = b.dash.data('a')
    expect(seen).toEqual([{ columns: ['n'], results: [{ n: 1 }, { n: 2 }] }])
    b.dash.data('a')
    expect(seen.length).toBe(1)
    expect(a).toMatchObject({ status: 'ok', data: [{ n: 1, twice: 2 }, { n: 2, twice: 4 }], columns: ['n', 'twice'], truncated: true, refreshing: false })
    expect(b.fetched).toEqual(['api/datasets/a'])
  })
  it('without a loader the rows come as they are; a loader that throws fails the source in its words', async () => {
    const b = boot('', { a: rows({ n: 1 }), bad: rows({ n: 1 }) })
    b.dash.loader('bad', { fn: () => { throw new Error('not rows') } })
    b.dash.data('a'); b.dash.data('bad')
    await settle()
    expect(b.dash.data('a')).toMatchObject({ status: 'ok', data: [{ n: 1 }], columns: ['n'] })
    expect(b.dash.data('bad')).toMatchObject({ status: 'error', message: 'not rows', data: [] })
  })
  it('a missing dataset reaches the page as missing, and so does a calc over it', async () => {
    const b = boot('', { a: rows({ n: 1 }), off: { status: 'missing', message: 'PostHog is not configured' } })
    b.dash.calc('both', { inputs: ['a', 'off'], fn: () => [{ x: 1 }] })
    b.dash.calc('fine', { inputs: ['a'], fn: (a) => [{ count: (a as unknown[]).length }] })
    expect(b.dash.data('both')).toMatchObject({ status: 'loading', data: null })
    await settle()
    expect(b.dash.data('off')).toMatchObject({ status: 'missing', message: 'PostHog is not configured', data: [] })
    expect(b.dash.data('both')).toMatchObject({ status: 'missing', data: null })
    expect(b.dash.data('fine')).toMatchObject({ status: 'ok', data: [{ count: 1 }] })
    expect(b.dash.data('nowhere').status).toBe('loading')
    await settle()
    expect(b.dash.data('nowhere')).toMatchObject({ status: 'missing', message: 'There is no dataset nowhere' })
  })
})

describe('calcs and params', () => {
  it('a calc recomputes when the params change, not on a redraw, and setParams persists', async () => {
    const b = boot('', { a: rows({ n: 1 }, { n: 2 }, { n: 3 }) }, { min: 1 })
    let calls = 0
    b.dash.calc('above', { inputs: ['a'], fn: (a) => { calls++; const min = Number(b.dash.params().min); return (a as { n: number }[]).filter((r) => r.n > min) } })
    b.dash.onData(() => { b.dash.data('above') })
    await settle()
    expect(b.dash.data('above').data).toEqual([{ n: 2 }, { n: 3 }])
    const after = calls
    b.win.dispatchEvent(new b.win.Event('resize'))
    await settle()
    expect(calls).toBe(after)
    b.dash.setParams({ min: 2 })
    expect(b.dash.params()).toEqual({ min: 2 })
    await settle()
    expect(b.dash.data('above').data).toEqual([{ n: 3 }])
    expect(calls).toBe(after + 1)
    expect(b.win.localStorage.getItem('dash.params:/dashboard/')).toBe('{"min":2}')
    b.dash.setParams({ min: null })
    expect(b.dash.params()).toEqual({ min: 1 })
    b.dash.setParams({ min: 0 }); b.dash.resetParams()
    expect(b.dash.params()).toEqual({ min: 1 })
  })
  it('setLink puts the name in the address bar; colors is a list of series colours', () => {
    const b = boot('', {})
    b.dash.setLink('revenue')
    expect(b.win.location.hash).toBe('#revenue')
    expect(b.dash.colors.length).toBeGreaterThan(3)
    for (const c of b.dash.colors) expect(c).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('drawings and onData', () => {
  it('a {mount, update} drawing mounts once per element and updates on every change; one that leaves unmounts', async () => {
    const b = boot('<div data-draw="chart" id="one">—</div><div data-draw="chart" id="two">—</div><b data-draw="word">—</b>', { a: rows({ n: 5 }) })
    const mounts: string[] = []; const updates: string[] = []; const unmounts: string[] = []
    b.dash.draw('chart', {
      mount: (el) => { mounts.push(el.id); expect(el.textContent).toBe(''); return { id: el.id } },
      update: (el, made) => { updates.push((made as { id: string }).id); const s = b.dash.data('a'); el.textContent = s.status === 'ok' ? String((s.data as { n: number }[])[0]?.n) : '—' },
      unmount: (el) => { unmounts.push(el.id) },
    })
    b.dash.draw('word', (el) => { el.textContent = b.dash.data('a').status })
    await settle()
    expect(mounts).toEqual(['one', 'two'])
    expect(b.doc.getElementById('one')?.textContent).toBe('5')
    expect(b.doc.querySelector('[data-draw="word"]')?.textContent).toBe('ok')
    const n = updates.length
    expect(n).toBeGreaterThanOrEqual(4) // the first render, then the answer
    b.win.dispatchEvent(new b.win.Event('resize'))
    await settle()
    expect(mounts).toEqual(['one', 'two'])
    expect(updates.length).toBe(n + 2)
    b.doc.getElementById('two')?.remove()
    b.dash.draw('chart')
    await settle()
    expect(unmounts).toEqual(['two'])
  })
  it('onData runs now, on each answer and on resize', async () => {
    const b = boot('', { a: rows({ n: 1 }) })
    const statuses: string[] = []
    b.dash.onData(() => { statuses.push(b.dash.data('a').status) })
    expect(statuses).toEqual(['loading'])
    await settle()
    expect(statuses.at(-1)).toBe('ok')
    const n = statuses.length
    b.win.dispatchEvent(new b.win.Event('resize'))
    await settle()
    expect(statuses.length).toBe(n + 1)
    await settle()
    expect(statuses.length).toBe(n + 1)
  })
  it('a drawing under hidden waits until the page shows it, and a drawing inside another is left to it', async () => {
    const b = boot('<section id="p" hidden><i data-draw="x">—</i></section><div data-draw="outer"><i data-draw="x" id="inner">—</i></div>', {})
    let drawn = 0
    b.dash.draw('x', (el) => { drawn++; el.textContent = 'drawn' })
    b.dash.draw('outer', () => undefined)
    await settle()
    expect(drawn).toBe(0)
    const p = b.doc.getElementById('p')
    if (p) p.hidden = false
    await settle()
    expect(drawn).toBe(1)
    expect(b.doc.querySelector('#p i')?.textContent).toBe('drawn')
    expect(b.doc.getElementById('inner')?.textContent).toBe('—')
  })
})

describe('the RevTile page on the runtime, unchanged', () => {
  const NOW = Date.now()
  const iso = (msAgo: number): string => new Date(NOW - msAgo).toISOString().replace(/\.\d{3}Z$/, 'Z')
  const H = 3600_000; const D = 24 * H
  const LIVE = {
    now_utc: iso(0),
    new_5h: 1, new_5h_apple: 0, new_5h_play: 0, new_5h_stripe: 1,
    new_12h: 2, new_12h_apple: 1, new_12h_play: 0, new_12h_stripe: 1,
    new_24h: 3, new_24h_apple: 1, new_24h_play: 1, new_24h_stripe: 1,
    new_prev_24h: 1, new_prev_24h_apple: 0, new_prev_24h_play: 1, new_prev_24h_stripe: 0,
    paying: 3, paying_apple: 1, paying_play: 1, paying_stripe: 1, unattributed: 1, wont_renew: 0, grace: 0, past_due: 0,
    new_28d: 3, ended_28d: 0,
    trials_active: 0, trials_started_today: 0, trials_end_7d: 0, trials_wont_renew: 0, trials_converted_28d: 0, trials_ended_28d: 0,
  }
  const sub = (id: string, user_id: string | null, store: string, price: number, agoMs: number, days: number) => ({
    id, user_id, store, product_id: days > 300 ? 'pro_year' : 'pro_month', status: 'active', period_start: iso(agoMs), period_end: iso(agoMs - days * D),
    grace_until: null, auto_renew: 1, price_micros: price * 1e6, currency: 'USD', environment: 'production', created_at: iso(agoMs), updated_at: iso(agoMs),
  })
  const SUBS = [sub('sub_fake_1', 'user_fake_1', 'stripe', 9.99, 2 * H, 30), sub('sub_fake_2', null, 'google_play', 9.99, 20 * H, 30), sub('sub_fake_3', 'user_fake_3', 'apple', 119.99, 6 * H, 365)]
  const EVENTS = SUBS.map((s) => ({ subscription_id: s.id, store: s.store, type: 'started', occurred_at: s.period_start, price_micros: s.price_micros, currency: 'USD', user_id: s.user_id, product_id: s.product_id, environment: 'production' }))

  it('draws the hero numbers, the money tiles and the not-wired bank sources, and fills a tab once it opens', async () => {
    const html = source('index.html')
    const b = boot(html.replace(/<script[^>]*><\/script>/g, ''), {
      live: rows(LIVE), subscriptions: rows(...SUBS), events: rows(...EVENTS),
      apple_proceeds: { status: 'missing', message: 'PostHog is not configured' },
      stripe_proceeds: { status: 'missing', message: 'PostHog is not configured' },
    }, { window: 28 })
    for (const f of ['revtile-logic.js', 'revtile-art.js', 'revtile.js']) b.run(source(f))
    await settle()
    const field = (f: string, src = 'live'): string => (b.doc.querySelector(`[data-draw][data-source="${src}"][data-field="${f}"]`)?.textContent ?? '').trim()
    expect(field('new_5h')).toBe('1')
    expect(field('new_12h')).toBe('2')
    expect(field('new_24h')).toBe('3')
    expect(field('paying')).toBe('3')
    expect(b.doc.querySelector('[data-field="new_5h"]')?.classList.contains('dash-skeleton')).toBe(false)
    expect(field('new_24h_delta', 'hero_words')).toBe('+2')
    expect(field('stores_5h', 'hero_words')).not.toBe('—')
    expect(field('mrr', 'window_tiles')).toMatch(/^\$\d/)
    expect(field('revenue_sticker', 'window_tiles')).toMatch(/^\$\d/)
    expect(b.doc.getElementById('failed')?.hasAttribute('hidden')).toBe(true)
    expect(b.doc.querySelectorAll('[data-draw="mrr-chart"] svg').length).toBe(1)
    expect(b.doc.querySelectorAll('[data-draw="store-bars"] .rt-sbar').length).toBeGreaterThan(0)
    let renders = 0
    b.dash.onData(() => { renders++ })
    await settle()
    expect(renders).toBe(1) // settled: nothing redraws on its own
    const click = (tab: string): void => { (b.doc.querySelector(`.rt-tabs button[data-tab="${tab}"]`) as HTMLElement | null)?.click() }
    expect(b.doc.querySelector('[data-draw="note"][data-kind="bank"]')?.textContent).toBe('—') // its tab is hidden
    click('revenue')
    await settle()
    expect(b.doc.querySelector('[data-draw="note"][data-kind="bank"]')?.textContent).toBe('no bank source answered yet')
    expect(b.dash.data('stripe_window')).toMatchObject({ status: 'missing', message: 'PostHog is not configured', data: null })
    expect(b.doc.querySelectorAll('[data-draw="subscriber-rows"] tr').length).toBe(0) // its tab is hidden
    click('subscriptions')
    await settle()
    expect(b.doc.querySelectorAll('[data-draw="subscriber-rows"] tr').length).toBe(3)
    expect(b.win.location.hash).toBe('#subscriptions')
    click('stores')
    await settle()
    const stripeRow = Array.from(b.doc.querySelectorAll('[data-draw="store-rows"] tr')).find((tr) => tr.getAttribute('data-key') === 'stripe')
    expect(stripeRow?.textContent).toContain('connect the source')
    expect(Array.from(b.doc.querySelectorAll('[data-draw="store-rows"] tr')).find((tr) => tr.getAttribute('data-key') === 'google_play')?.textContent).toContain('not wired')
  })
})
