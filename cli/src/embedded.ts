/** The egg's own files, imported as text so `bun build` (and `--compile`) carries them in the CLI
 *  itself: no checkout of the repository is needed to run `revtile egg`. */
import datasetsTemplate from '../../egg/datasets.json' with { type: 'text' }
import dashRuntime from '../../egg/dash-runtime.js' with { type: 'text' }
import indexHtml from '../../egg/index.html' with { type: 'text' }
import meta from '../../egg/meta.json' with { type: 'text' }
import params from '../../egg/params.json' with { type: 'text' }
import revtileArt from '../../egg/revtile-art.js' with { type: 'text' }
import revtileLogic from '../../egg/revtile-logic.js' with { type: 'text' }
import revtile from '../../egg/revtile.js' with { type: 'text' }

/** A text import is a string at run time whatever type the checker gives the file. */
function asText(v: unknown, name: string): string {
  if (typeof v !== 'string') throw new Error(`the embedded ${name} is not text`)
  return v
}

export const PAGE = {
  index: asText(indexHtml, 'index.html'),
  meta: asText(meta, 'meta.json'),
  params: asText(params, 'params.json'),
  datasets: asText(datasetsTemplate, 'datasets.json'),
}

/** The page's scripts, by the name the page asks for them; nothing else is ever served. */
export const SCRIPTS: Readonly<Record<string, string>> = {
  'dash-runtime.js': asText(dashRuntime, 'dash-runtime.js'),
  'revtile-logic.js': asText(revtileLogic, 'revtile-logic.js'),
  'revtile-art.js': asText(revtileArt, 'revtile-art.js'),
  'revtile.js': asText(revtile, 'revtile.js'),
}
