/** revtile products: the names notifications use for your products ("Starter", not
 *  com.acme.pro.monthly). Stripe and Play names come from the stores (`sync`); Apple names are
 *  set by hand. A name you set always wins over a store's. */
import { str } from '../args'
import { adminFor, printJson, type Command, type Ctx } from '../command'
import { fg, storeName, table } from '../format'
import { CliError } from '../io'
import { isRecord, num, text } from '../records'

interface Product { store: string; productId: string; name: string | null; source: string | null }

async function readProducts(ctx: Ctx): Promise<Product[]> {
  const body = await adminFor(ctx).get('/admin/products')
  const items = isRecord(body) && Array.isArray(body.items) ? body.items : []
  return items.flatMap((v): Product[] => {
    if (!isRecord(v)) return []
    const store = text(v.store)
    const productId = text(v.productId)
    return store && productId ? [{ store, productId, name: text(v.name), source: text(v.source) }] : []
  })
}

export const products: Command = {
  name: 'products',
  summary: 'the product names notifications use: list, sync from Stripe and Play, or name one',
  usage: 'revtile products [--json] | products sync | products name <product-id> <name> [--store <store>]',
  details: [
    'revtile products                       every product RevTile has seen, with its name, or — for none',
    'revtile products sync                  fetches names from Stripe (the product) and Play (the listing)',
    'revtile products name <id> <name>      sets a name by hand (Apple products need this); it always wins',
    '  --store <apple|google_play|stripe>   which store, when the same id is in more than one',
  ].join('\n'),
  flags: { strings: ['store'], booleans: ['json'] },
  async run(ctx) {
    const [sub, id, name, extra] = ctx.args.positionals
    const { io, style } = ctx
    if (sub === undefined) {
      const list = await readProducts(ctx)
      if (ctx.json) { printJson(ctx, list); return 0 }
      if (!list.length) { io.write('RevTile has seen no products yet.\n'); return 0 }
      io.write(table(style, ['STORE', 'PRODUCT ID', 'NAME', 'FROM'], list.map((p) => [
        storeName(p.store), p.productId, p.name ?? '—', p.source === 'owner' ? 'you' : p.source === 'store' ? 'the store' : '—',
      ])))
      const unnamed = list.filter((p) => !p.name).length
      if (unnamed) io.write(fg(style, 'soft', `\n${unnamed} without a name: notifications show their ids. \`revtile products name <id> <name>\` names one.`) + '\n')
      return 0
    }
    if (sub === 'sync' && id === undefined) {
      const r = await adminFor(ctx).post('/admin/products/sync', {})
      if (ctx.json) { printJson(ctx, r); return 0 }
      const named = isRecord(r) ? num(r.named) ?? 0 : 0
      const unnamed = isRecord(r) ? num(r.unnamed) ?? 0 : 0
      io.write(`${fg(style, 'green', '✓')} ${named} named, ${unnamed} still without a name\n`)
      return 0
    }
    if (sub === 'name' && id && name && extra === undefined) {
      let store = str(ctx.args, 'store')
      if (!store) {
        const stores = [...new Set((await readProducts(ctx)).filter((p) => p.productId === id).map((p) => p.store))]
        if (stores.length !== 1) throw new CliError(stores.length ? `${id} is in ${stores.join(' and ')}: add --store.` : `RevTile has not seen ${id}: add --store to name it anyway.`)
        store = stores[0]
      }
      await adminFor(ctx).put(`/admin/products/${encodeURIComponent(store ?? '')}/${encodeURIComponent(id)}`, { name })
      io.write(`${fg(style, 'green', '✓')} ${storeName(store ?? null)} ${id} is now "${name}"\n`)
      return 0
    }
    throw new CliError(`Usage: ${products.usage}`)
  },
}
