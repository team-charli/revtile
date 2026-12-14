/**
 * The dashboard page as the Claude host would mount it: a full document on a black ground with
 * dash-runtime.js first, so the page's own scripts find `dash` when they run. Shared by
 * Triceratops Mode's server (server/src/dashboard.ts) and `revtile dashboard` (cli/), which hand
 * it the file contents they hold. No dependencies, no file system.
 */

export interface PageFiles {
  /** dashboard/index.html as written. */
  page: string
  /** dashboard/meta.json, for the title; RevTile when absent or unreadable. */
  meta?: string | null
  /** dashboard/params.json, the page's default params; {} when absent or unreadable. */
  params?: string | null
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
function escapeText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function wrapPage(files: PageFiles): string {
  const page = files.page
  let title = 'RevTile'
  let params = '{}'
  try { const m: unknown = JSON.parse(files.meta ?? ''); if (isRecord(m) && typeof m.title === 'string') title = m.title } catch { /* default */ }
  try { const p: unknown = JSON.parse(files.params ?? ''); if (isRecord(p)) params = JSON.stringify(p) } catch { /* none */ }
  const runtime = `<script src="dash-runtime.js" data-params="${escapeAttr(params)}"></script>\n`
  const at = page.search(/<script\b/i)
  const body = at < 0 ? page + '\n' + runtime : page.slice(0, at) + runtime + page.slice(at)
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeText(title)}</title>`,
    '<style>',
    '  html, body { margin: 0; background: #000; color: #fff; }',
    '  #dash-root { max-width: 1280px; margin: 0 auto; padding: 12px; box-sizing: border-box; }',
    '  .dash-skeleton { opacity: .6; }',
    '</style>',
    '</head>',
    '<body>',
    '<div id="dash-root">',
    body,
    '</div>',
    '</body>',
    '</html>',
    '',
  ].join('\n')
}
