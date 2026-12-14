/** revtile key-link: the one-time link to the page where the owner adds a store key themselves. */
import { afterAll, describe, expect, it } from 'bun:test'
import { run } from '../src/main'
import { fakeAdmin, TOKEN } from './fake-admin'
import { makeIo, tempHome } from './helpers'

const api = fakeAdmin()
afterAll(() => api.stop())
const env = { REVTILE_URL: api.url, REVTILE_ADMIN_TOKEN: TOKEN }

describe('revtile key-link', () => {
  it('prints only the link, for the agent to give the owner', async () => {
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['key-link', 'stripe'], io)).toBe(0)
    expect(io.out()).toBe(`${api.url}/keys/link-for-stripe\n`)
    const sent = api.requests.filter((r) => r.path === '/admin/key-links').pop()
    expect(sent?.body).toEqual({ for: 'stripe' })
  })
  it('names the stores it knows', async () => {
    const io = makeIo({ home: tempHome(), env })
    expect(await run(['key-link', 'amazon'], io)).not.toBe(0)
    expect(io.errs()).toMatch(/google, apple or stripe/)
  })
})
