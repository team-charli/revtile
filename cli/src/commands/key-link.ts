/** revtile key-link <google|apple|stripe>: a one-time link (15 minutes) to the page this RevTile
 *  serves where the owner adds that store's key with their own hands: they choose the file the
 *  store gave them, or paste Stripe's key, and it goes straight to their RevTile. For the agent:
 *  it prints only the link, which the agent gives the owner and nobody else. */
import { adminFor, type Command } from '../command'
import { CliError } from '../io'
import { field, isRecord, text } from '../records'

const KINDS = ['google', 'apple', 'stripe']

export const keyLink: Command = {
  name: 'key-link',
  summary: 'a one-time link where the owner adds a store key themselves (google, apple or stripe)',
  usage: 'revtile key-link <google|apple|stripe>',
  details: [
    'Asks your RevTile for a one-time link, good for 15 minutes, to a page it serves itself. There the',
    'owner chooses the file Google or Apple gave them, or pastes their Stripe key, and it goes straight',
    'to their RevTile (kept encrypted, read like a Worker secret). Prints only the link: give it to the',
    'owner, on their phone or computer, and nowhere else. Then `revtile doctor` shows the store set up.',
  ].join('\n'),
  flags: {},
  async run(ctx) {
    const kind = ctx.args.positionals[0]
    if (!kind || !KINDS.includes(kind)) throw new CliError('Say which store: google, apple or stripe. `revtile key-link stripe`')
    const body = await adminFor(ctx).post('/admin/key-links', { for: kind })
    const url = isRecord(body) ? text(field(body, 'url')) : null
    if (!url) throw new CliError('Your RevTile answered without a link. `revtile up` updates it.')
    ctx.io.write(`${url}\n`)
    return 0
  },
}
