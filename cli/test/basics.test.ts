/** The small parts: money, times, the arg parser, records in either case, help and version. */
import { describe, expect, it } from 'bun:test'
import { parseArgs } from '../src/args'
import { money, relTime } from '../src/format'
import { run } from '../src/main'
import { toEvent, toSub } from '../src/records'
import { makeIo } from './helpers'

describe('money and time', () => {
  it('formats micros with their currency', () => {
    expect(money(59_990_000, 'USD')).toBe('$59.99')
    expect(money(9_990_000, 'EUR')).toBe('€9.99')
    expect(money(1_234_500_000, 'usd')).toBe('$1,234.50')
    expect(money(0, 'USD')).toBe('$0.00')
    expect(money(null, 'USD')).toBe('—')
    expect(money(5_000_000, null)).toBe('5.00')
    expect(money(5_000_000, 'ZZZ1')).toBe('5.00 ZZZ1')
  })
  it('says how long ago or how far ahead', () => {
    const now = Date.parse('2026-12-13T12:00:00Z')
    expect(relTime('2026-12-13T11:59:40Z', now)).toBe('just now')
    expect(relTime('2026-12-13T11:30:00Z', now)).toBe('30 min ago')
    expect(relTime('2026-12-13T09:00:00Z', now)).toBe('3 h ago')
    expect(relTime('2026-12-10T12:00:00Z', now)).toBe('3 days ago')
    expect(relTime('2026-12-20T12:00:00Z', now)).toBe('in 7 days')
    expect(relTime(null, now)).toBe('never')
  })
})

describe('the arg parser', () => {
  it('takes positionals, --k v, --k=v, booleans and --', () => {
    const p = parseArgs(['who', '--json', '--limit', '5', '--store=apple', '--', '--odd'], { strings: ['limit', 'store'], booleans: ['json'] })
    expect(p.positionals).toEqual(['who', '--odd'])
    expect(p.flags.get('json')).toBe(true)
    expect(p.flags.get('limit')).toBe('5')
    expect(p.flags.get('store')).toBe('apple')
  })
  it('refuses an unknown flag and a string flag with no value', () => {
    expect(() => parseArgs(['--nope'], {})).toThrow(/--nope/)
    expect(() => parseArgs(['--limit'], { strings: ['limit'] })).toThrow(/--limit needs a value/)
  })
})

describe('records', () => {
  it('reads a subscription and an event in camelCase or snake_case', () => {
    const camel = toSub({ id: 's', userId: 'u', store: 'apple', productId: 'p', status: 'active', periodEnd: 'x', autoRenew: true, priceMicros: 1, currency: 'USD', environment: 'production', updatedAt: 'y' })
    const snake = toSub({ id: 's', user_id: 'u', store: 'apple', product_id: 'p', status: 'active', period_end: 'x', auto_renew: 1, price_micros: 1, currency: 'USD', environment: 'production', updated_at: 'y' })
    expect(snake).toEqual(camel)
    expect(toEvent({ id: 'e', subscription_id: 's', received_at: 'r', occurred_at: 'o', type: 'renewed' })).toMatchObject({ id: 'e', subscriptionId: 's', receivedAt: 'r', occurredAt: 'o', type: 'renewed' })
  })
})

describe('help and version', () => {
  it('--version prints 1.3.0', async () => {
    const io = makeIo()
    expect(await run(['--version'], io)).toBe(0)
    expect(io.out().trim()).toBe('revtile 1.3.0')
  })
  it('help lists every command; help <command> explains one', async () => {
    const io = makeIo()
    expect(await run(['help'], io)).toBe(0)
    for (const c of ['login', 'logout', 'status', 'who', 'subs', 'events', 'doctor', 'phone', 'products', 'import', 'export', 'egg', 'up', 'down']) expect(io.out()).toContain(c)
    const one = makeIo()
    expect(await run(['help', 'events'], one)).toBe(0)
    expect(one.out()).toContain('--follow')
    const flag = makeIo()
    expect(await run(['events', '--help'], flag)).toBe(0)
    expect(flag.out()).toContain('--follow')
  })
  it('an unknown command fails and points at help', async () => {
    const io = makeIo()
    expect(await run(['nope'], io)).not.toBe(0)
    expect(io.errs()).toContain('revtile help')
  })
})
