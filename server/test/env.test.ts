import { describe, expect, it } from 'bun:test'
import { envFromProcess } from '../src/env'
import { posthogApiHost } from '../src/main'
import { d1, freshDb } from './helpers'

describe('envFromProcess', () => {
  it("carries the Worker's variables, the database and the token, and leaves out blank ones and strangers", () => {
    const db = d1(freshDb())
    const env = envFromProcess(db, { ENTITLEMENT_TOKEN: ' tok ', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: '', POSTHOG_HOST: '   ', HOME: '/root', DASHBOARD_PASSWORD: 'pw', ADMIN_TOKEN: 'adm', REVTILE_MODE: 'raptor' })
    expect(env).toEqual({ DB: db, ENTITLEMENT_TOKEN: 'tok', STRIPE_SECRET_KEY: 'sk_test_x', ADMIN_TOKEN: 'adm', REVTILE_MODE: 'triceratops' })
  })

  it('answers an empty token when none is set, which /entitlement refuses', () => {
    expect(envFromProcess(d1(freshDb()), {}).ENTITLEMENT_TOKEN).toBe('')
  })
})

describe('posthogApiHost', () => {
  it("turns PostHog Cloud's capture host into its query host and leaves a self-hosted one alone", () => {
    expect(posthogApiHost(undefined)).toBe('https://us.posthog.com')
    expect(posthogApiHost('https://us.i.posthog.com')).toBe('https://us.posthog.com')
    expect(posthogApiHost('https://eu.i.posthog.com/')).toBe('https://eu.posthog.com')
    expect(posthogApiHost('https://posthog.example.com')).toBe('https://posthog.example.com')
  })
})
