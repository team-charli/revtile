/* RevTile's pixel art and its hungry dinosaurs, as window.revtileArt. Every sprite is defined
   once in SPRITES below and drawn as an inline SVG of <rect> pixels (crispEdges). The page's
   drawings (revtile.js) call svgOf() for the scenery and mountDino() for each dinosaur: a
   dinosaur lives inside its own drawing, which owns its button and its timers.

   The owner's words: "Actual dinosaurs try to eat your money, if you tap them they run away
   for ~3 minutes. And they make green dino-droppings if they manage to consume a whole
   revenue figure." A dinosaur walks to its card's revenue figure (the element marked
   data-chomp; head-counts carry none) and eats it bite by bite from the right edge over 60 to
   120 seconds. The eating is visual only: a clip-path on the figure, whose text and value stay
   in the page throughout, so marks and screen readers read it unchanged. A whole figure eaten
   leaves green droppings where it was (decoration, aria-hidden), the card's aria-label says
   the value, and the dinosaur wanders off. A tap on a dinosaur sends it running off the card's
   edge for 150 to 210 seconds and gives a half-eaten figure back; a tap on the droppings or
   the card gives an eaten figure back and sends the dinosaur away. A figure is eaten at most
   once until it is given back. They behave the same for every viewer: there is no setting, and
   no operating-system motion setting is read. */
(function () {
  'use strict';
  const SVGNS = 'http://www.w3.org/2000/svg';
  const COLORS = {
    G: '#2bff3c', g: '#109a24', K: '#000000', W: '#ffffff', O: '#ff8a1f', o: '#c45a00', Y: '#ffd21f',
    P: '#b65cff', p: '#7a35c9', T: '#19d3b5', t: '#0b8f7a', B: '#b0651e', L: '#ff6a00', R: '#ff3b1f',
    V: '#4a2370', v: '#2a1244', M: '#000000',
  };
  /* Rows of pixels, one character per pixel, '.' clear. A dinosaur faces left and has a body,
     legs that step when it walks, and a head in two frames of the same size. The open frame
     has a short black bite (M) between body-coloured jaws; K is a square eye. Keep the heads
     simple, with sparse teeth, and the silhouettes full like the approved pixel mockup.
     Chomping swaps the two frames. */
  const SPRITES = {
    stego: {
      name: 'stegosaurus',
      head: {
        x: 0, y: 8,
        closed: [
          '...OOOOOO...',
          '..OOOOOOOO..',
          '.OOOWKOOOOOO',
          'OOOOWKOOOOOO',
          'OOOOOOOOOOOO',
          'OWOWOWOOOOOO',
          'ooooooooOOOO',
          '.OOOOOOOOOOO',
          '..ooooooOOOO',
          '....OOOOOOOO',
        ],
        open: [
          '...OOOOOO...',
          '..OOOOOOOO..',
          '.OOOWKOOOOOO',
          'OOOOWKOOOOOO',
          'W.W.W.WOOOOO',
          'MMMMMMMOOOOO',
          'MMMMMMMOOOOO',
          '.MMMMMMOOOOO',
          'W.W.W.WOOOOO',
          '.OOOOOOOOOOO',
        ],
      },
      body: [
        '..................Y.................',
        '.................YYY....Y...........',
        '............Y...YYYYY..YYY..........',
        '...........YYY..YYYYY.YYYYY.........',
        '..........YYYYY.YYYYY.YYYYY.........',
        '.......Y..YYYYY..YYY..YYYYY..Y......',
        '......YYY..YYY...YYY...YYY..YYY.....',
        '......YYY..OOO.OOOOOOO.OOO..YYY.....',
        '.......Y.OOOOOOOOOOOOOOOOOO.YY.....',
        '........OOOOOOOOOOOOOOOOOOOOOO......',
        '.......OOOOOOOOOOOOOOOOOOOOOOOO.....',
        '.......OOOOOOOOOOOOOOOOOOOOOOOOO....',
        '.......OOOOOOOOOOOOOOOOOOOOOOOOOO..O',
        '.......OOOOOOOOOOOOOOOOOOOOOOOOOOOOO',
        '.......OOOOOOOOOOOOOOOOOOOOOOOOOOOO.',
        '.......OOOOOOOOOOOOOOOOOOOOOOOOOO...',
        '........OOOOOOOOOOOOOOOOOOOOOO......',
        '.........OOOOOOOOOOOOOOOOOOOOOO.....',
        '..........OOOOOOOOOOOOOOOOOOOOO.....',
      ],
      legs: { x: 10, y: 19, rows: ['OOO..OOO......OOO..OOO', 'OOO..OOO......OOO..OOO', 'OOO..OOO......OOO..OOO', 'OOO..OOO......OOO..OOO'] },
    },
    raptor: {
      name: 'raptor',
      head: {
        x: 0, y: 0,
        closed: [
          '..GGGG..',
          '.GGGGGG.',
          'GGGWKGGG',
          'GGGGGGGG',
          'GGGGGGGG',
          'GWGWGGGG',
          'ggggGGGG',
          '.GGGGGGG',
          '..GGGGG.',
        ],
        open: [
          '..GGGG..',
          '.GGGGGG.',
          'GGGWKGGG',
          'W.W.WGGG',
          'MMMMMGGG',
          'MMMMMGGG',
          '.MMMMGGG',
          'W.W.WGGG',
          '.GGGGGGG',
        ],
      },
      body: [
        '',
        '',
        '',
        '',
        '.....GGG..................',
        '.....GGGG.................',
        '......GGGG................',
        '......GGGGGGGGG...........',
        '.....GGGGGGGGGGGG.........',
        '.....GGGGGGGGGGGGGG.......',
        '......GGGGGGGGGGGGGGGG....',
        '.......GGGGGGGGGGGGGGGGG..',
        '........GGGGGGGGGGGGGGGGGG',
        '.........GGGGGGGGG...GGGGG',
      ],
      legs: { x: 9, y: 14, rows: ['GGG....GGG', '.GG.....GG', 'GGG....GGG'] },
    },
    bronto: {
      name: 'brontosaurus',
      head: {
        x: 0, y: 0,
        closed: [
          '..PPPP..',
          '.PPPPPP.',
          'PPPWKPPP',
          'PPPPPPPP',
          'PPPPPPPP',
          'PWPWPPPP',
          'ppppPPPP',
          '.PPPPPPP',
          '..PPPPP.',
        ],
        open: [
          '..PPPP..',
          '.PPPPPP.',
          'PPPWKPPP',
          'W.W.WPPP',
          'MMMMMPPP',
          'MMMMMPPP',
          '.MMMMPPP',
          'W.W.WPPP',
          '.PPPPPPP',
        ],
      },
      body: [
        '',
        '',
        '',
        '',
        '',
        '',
        '....PPPP.................',
        '....PPPP.................',
        '....PPPP.................',
        '....PPPP.................',
        '....PPPP.................',
        '....PPPP.................',
        '....PPPP.................',
        '....PPPP....PPPPP........',
        '....PPPPP.PPPPPPPPP......',
        '....PPPPPPPPPPPPPPPPPPP..',
        '....PPPPPPPPPPPPPPPPP....',
        '....PPPPPPPPPPPPPPPPPPPPP',
        '....PPPPPPPPPPPPPPPPPPPP.',
        '....PPPPPPPPPPPPPPPP.....',
      ],
      legs: { x: 4, y: 20, rows: ['PPP..PPP...PPP..PPP', 'PPP..PPP...PPP..PPP', 'PPP..PPP...PPP..PPP', 'PPP..PPP...PPP..PPP'] },
    },
    trike: {
      name: 'triceratops',
      head: {
        x: 0, y: 0,
        closed: [
          '....W.W..TT...',
          '...WW.WWTTTT..',
          '...WW.WWTTTTT.',
          '...TTTTTTTTTTT',
          'W.TTTTTTTTTTTT',
          'WWTTKTTTTTTTTT',
          '.TTTTTTTTTTTTT',
          'TTTTTTTTTTTTTT',
          'tttttTTTTTTTT.',
          '.TTTTTTTTTTTT.',
          '..TTTTTTTTTT..',
          '....TTTTTTT...',
        ],
        open: [
          '....W.W..TT...',
          '...WW.WWTTTT..',
          '...WW.WWTTTTT.',
          '...TTTTTTTTTTT',
          'W.TTTTTTTTTTTT',
          'WWTTKTTTTTTTTT',
          'W.W.WTTTTTTTTT',
          'MMMMMTTTTTTTTT',
          'MMMMMTTTTTTTT.',
          '.MMMMTTTTTTTT.',
          'W.W.WTTTTTTT..',
          '....TTTTTTT...',
        ],
      },
      body: [
        '',
        '',
        '',
        '',
        '.............TTTTTTT.........',
        '............TTTTTTTTTT.......',
        '...........TTTTTTTTTTTTT......',
        '..........TTTTTTTTTTTTTTT.....',
        '..........TTTTTTTTTTTTTTTT....',
        '..........TTTTTTTTTTTTTTTTT...',
        '.........TTTTTTTTTTTTTTTTTTT.',
        '........TTTTTTTTTTTTTTTTTTTTT',
        '........TTTTTTTTTTTTTTTTTTT..',
        '........TTTTTTTTTTTTTTTTTTT..',
      ],
      legs: { x: 8, y: 14, rows: ['TTT..TTT....TTT..TTT', 'TTT..TTT....TTT..TTT', 'TTT..TTT....TTT..TTT', 'TTT..TTT....TTT..TTT'] },
    },
    palm: {
      body: [
        '...GG...GG...',
        '.GGGGG.GGGGG.',
        'GGg..GGG..gGG',
        'G....GBG....G',
        '......B......',
        '.....BB......',
        '.....B.......',
        '.....BB......',
        '......B......',
        '......BB.....',
      ],
    },
    drip: {
      body: [
        'GGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGG',
        '.GGG.GGGG..GG.',
        '.GG...GG...G..',
        '..G...GG......',
        '......G.......',
        '......G.......',
      ],
    },
    slime: {
      body: [
        'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
        '.G..GG..G...G.GG...G..GG...G.G...GG..G..GG..',
        '.G...G..G.....G....G...G...G.....G...G...G..',
        '.....G........G........G.........G.......G..',
        '..............G..................G..........',
      ],
    },
    volcano: {
      body: [
        '..........Y..Y..........',
        '...........LL...........',
        '..........LLLL..........',
        '.........VLLLLV.........',
        '........VVLVVLVV........',
        '.......VVVLVVVLVV.......',
        '......VVVLVVVVVLVv......',
        '.....VVVVLVVVVVVLVv.....',
        '....VVVVLVVVVVVVVLVv....',
        '...VVVVVLVVVVVVVVVLVv...',
        '..VVVVVLVVVVVVVVVVVLVv..',
        '.VVVVVVLVVVVVVVVVVVVLVv.',
        'VVVVVVLLVVVVVVVVVVVVLLVv',
      ],
    },
    poop: {
      body: [
        '.....g......',
        '....GG......',
        '...GGGG.....',
        '..GGgGGG....',
        '.GGGGGGGG...',
        'GGGgGGGgGGG.',
        'GGGGGGGGGGGG',
      ],
    },
    lava: {
      tile: true,
      body: [
        '..Y.........Y...',
        '................',
        '......LL........',
        '..LLLLLLLL..LLL.',
        'LLLLYYLLLLLLLLLL',
        'LLYYYYYLLLLYYYLL',
        'YYYYYYYYYYYYYYYY',
      ],
    },
  };
  const DINOS = ['stego', 'raptor', 'bronto', 'trike'];

  function svgEl(tag, attrs) {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, String(v));
    return e;
  }
  /* One <rect> per horizontal run of a colour. */
  function rects(parent, rows, ox, oy) {
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        if (ch === '.' || !COLORS[ch]) { x++; continue; }
        let run = 1;
        while (x + run < row.length && row[x + run] === ch) run++;
        parent.appendChild(svgEl('rect', { x: ox + x, y: oy + y, width: run, height: 1, fill: COLORS[ch] }));
        x += run;
      }
    });
  }
  function sizeOf(s) {
    let w = 0, h = s.body.length;
    for (const r of s.body) w = Math.max(w, r.length);
    const parts = [s.legs, s.head && { x: s.head.x, y: s.head.y, rows: s.head.open }, s.head && { x: s.head.x, y: s.head.y, rows: s.head.closed }];
    for (const part of parts) {
      if (!part) continue;
      h = Math.max(h, part.y + part.rows.length);
      for (const r of part.rows) w = Math.max(w, part.x + r.length);
    }
    return { w, h };
  }
  let patterns = 0;
  /* The sprite as an SVG. `scale` is the size of one pixel in CSS pixels. A tile (the lava)
     repeats across the full width of its box. */
  function svgOf(name, scale) {
    const s = SPRITES[name];
    if (!s) throw new Error('No sprite named ' + name);
    const px = scale || 4;
    const { w, h } = sizeOf(s);
    if (s.tile) {
      const id = 'rt-tile-' + name + '-' + (++patterns);
      const svg = svgEl('svg', { class: 'rt-px rt-px-' + name, width: '100%', height: h * px, 'shape-rendering': 'crispEdges', 'aria-hidden': 'true' });
      const defs = svgEl('defs');
      const pat = svgEl('pattern', { id, width: w * px, height: h * px, patternUnits: 'userSpaceOnUse' });
      const g = svgEl('g', { transform: 'scale(' + px + ')' });
      rects(g, s.body, 0, 0);
      pat.appendChild(g); defs.appendChild(pat); svg.appendChild(defs);
      svg.appendChild(svgEl('rect', { x: 0, y: 0, width: '100%', height: h * px, fill: 'url(#' + id + ')' }));
      return svg;
    }
    const svg = svgEl('svg', { class: 'rt-px rt-px-' + name, viewBox: '0 0 ' + w + ' ' + h, width: w * px, height: h * px, 'shape-rendering': 'crispEdges', 'aria-hidden': 'true' });
    const body = svgEl('g', { class: 'rt-body' }); rects(body, s.body, 0, 0); svg.appendChild(body);
    if (s.legs) { const g = svgEl('g', { class: 'rt-legs' }); rects(g, s.legs.rows, s.legs.x, s.legs.y); svg.appendChild(g); }
    if (s.head) {
      for (const frame of ['closed', 'open']) {
        const g = svgEl('g', { class: 'rt-snout rt-snout-' + frame });
        rects(g, s.head[frame], s.head.x, s.head.y);
        svg.appendChild(g);
      }
    }
    return svg;
  }

  /* The dinosaurs. */
  const SLIVER = 6;
  const AWAY_MIN_MS = 150000;
  const AWAY_MAX_MS = 210000;
  const EAT_MIN_MS = 60000;
  const EAT_MAX_MS = 120000;
  const BITE_MS = 1500;
  const CRUMB_MS = 1100;
  const SPEED = 0.07; // walking, CSS pixels per millisecond
  const RUN_SPEED = 0.22; // running away
  const RUN_MIN_MS = 1500;
  const RUN_MAX_MS = 2600;
  const RUN_STEP_MS = 70;
  function rand(a, b) { return a + Math.random() * (b - a); }
  /* A dinosaur in its drawing's host (an absolutely placed layer over its card). It owns its
     button, its droppings and its timers; to the figure it eats it only sets class, style and
     aria-label, and it never touches the figure's text. */
  function mountDino(host, kind, scale) {
    const s = SPRITES[kind];
    if (!s || DINOS.indexOf(kind) < 0) throw new Error('No dinosaur named ' + kind);
    host.replaceChildren();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rt-dino rt-dino-' + kind;
    btn.setAttribute('aria-label', 'A ' + s.name + ' is after your money. Tap to chase it away.');
    btn.appendChild(svgOf(kind, scale || 3));
    host.appendChild(btn);
    const card = host.closest('.rt-card') || host.parentElement;
    const st = { host, btn, card, kind, px: scale || 3, timers: new Set(), crumbs: new Set(), target: null, eaten: 0, poop: null, state: '', at: { x: 0, y: 0 } };
    st.later = (fn, ms) => { const id = setTimeout(() => { st.timers.delete(id); fn(); }, ms); st.timers.add(id); };
    btn.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); shoo(st); });
    st.onCard = () => { if (st.target) { restore(st); shoo(st); } };
    if (card) card.addEventListener('click', st.onCard);
    setState(st, 'home');
    place(st, homeOf(st), 0);
    st.later(() => approach(st), rand(2500, 7000));
    return st;
  }
  /* A redraw: the figure may have left, the card may have changed size. */
  function updateDino(st) {
    if (!st) return;
    if (st.target && !st.target.isConnected) restore(st);
    if (st.state === 'home') place(st, homeOf(st), 0);
  }
  function unmountDino(st) {
    if (!st) return;
    clearTimers(st);
    clearCrumbs(st);
    restore(st);
    if (st.card) st.card.removeEventListener('click', st.onCard);
  }
  function clearTimers(st) { for (const id of st.timers) clearTimeout(id); st.timers.clear(); }
  function setState(st, s) {
    st.state = s;
    st.btn.setAttribute('data-state', s);
    st.btn.classList.toggle('rt-walking', s === 'walking' || s === 'returning');
    st.btn.classList.toggle('rt-fleeing', s === 'fleeing');
    st.btn.classList.toggle('rt-chomping', s === 'chomping');
  }
  function dims(st) {
    const { w, h } = sizeOf(SPRITES[st.kind]);
    return { w: st.btn.offsetWidth || w * st.px, h: st.btn.offsetHeight || h * st.px, W: st.host.clientWidth || 0, H: st.host.clientHeight || 0 };
  }
  function homeOf(st) {
    const d = dims(st);
    const left = st.host.getAttribute('data-home') === 'left';
    return { x: Math.max(0, left ? 8 : d.W - d.w - 8), y: Math.max(0, d.H - d.h - 4) };
  }
  function place(st, p, ms) {
    const steps = Math.max(2, Math.round(ms / 110));
    st.btn.style.transition = ms ? 'left ' + ms + 'ms steps(' + steps + '), top ' + ms + 'ms steps(' + steps + ')' : 'none';
    st.btn.style.left = Math.round(p.x) + 'px';
    st.btn.style.top = Math.round(p.y) + 'px';
    st.at = { x: p.x, y: p.y };
  }
  function face(st, dir) { st.btn.classList.toggle('rt-face-right', dir === 'right'); }
  function walkTo(st, p, state, then) {
    const ms = Math.min(6000, Math.max(500, Math.hypot(p.x - st.at.x, p.y - st.at.y) / SPEED));
    face(st, p.x > st.at.x ? 'right' : 'left');
    setState(st, state);
    place(st, p, ms);
    st.later(then, ms);
  }
  /* The revenue figure to eat: the card's element marked data-chomp that is not eaten yet.
     Head-counts carry no data-chomp; a dinosaur on such a card only wanders. */
  function targetOf(st) {
    if (!st.card) return null;
    return Array.from(st.card.querySelectorAll('[data-chomp]')).find((e) => e.isConnected && !st.host.contains(e) && !e.classList.contains('rt-eaten')) || null;
  }
  /* Where the mouth (the sprite's left edge) stands: SLIVER pixels over the uneaten part of the
     figure; null when the card leaves no room for the dinosaur to the figure's right. */
  function mouthPoint(st, target, eaten) {
    const d = dims(st);
    const tr = target.getBoundingClientRect(), hr = st.host.getBoundingClientRect();
    if (!(tr.width > 0)) return null;
    const x = tr.left - hr.left + tr.width * (1 - eaten) - SLIVER;
    if (tr.right - hr.left - SLIVER + d.w > d.W) return null;
    const y = Math.min(Math.max(0, tr.bottom - hr.top - d.h * 0.85), Math.max(0, d.H - d.h));
    return { x: Math.max(0, x), y };
  }
  /* The bitten shape: the figure clipped from its right edge with a ragged, pixel-stepped edge. */
  function clipFor(eaten) {
    if (eaten >= 1) return 'inset(0 100% 0 0)';
    const r = (100 * (1 - eaten)).toFixed(2) + '%';
    const c = (px) => 'calc(' + r + ' - ' + px + 'px)';
    return 'polygon(0 0, ' + r + ' 0, ' + r + ' 22%, ' + c(4) + ' 22%, ' + c(4) + ' 48%, ' + r + ' 48%, ' + r + ' 74%, ' + c(6) + ' 74%, ' + c(6) + ' 100%, 0 100%)';
  }
  function approach(st) {
    const target = targetOf(st);
    const p = target ? mouthPoint(st, target, 0) : null;
    if (!p) { wander(st); return; }
    walkTo(st, p, 'walking', () => eat(st, target, rand(EAT_MIN_MS, EAT_MAX_MS)));
  }
  function wander(st) {
    const d = dims(st);
    const spot = { x: rand(0, Math.max(0, d.W - d.w)), y: homeOf(st).y };
    walkTo(st, spot, 'walking', () => walkTo(st, homeOf(st), 'walking', () => {
      face(st, 'left'); setState(st, 'home'); st.later(() => approach(st), rand(6000, 12000));
    }));
  }
  /* Bite by bite over `total` milliseconds; the whole figure eaten leaves droppings. */
  function eat(st, target, total) {
    face(st, 'left');
    setState(st, 'chomping');
    st.target = target;
    st.eaten = 0;
    target.classList.add('rt-chomped');
    const bites = Math.max(2, Math.ceil(total / BITE_MS));
    const bite = () => {
      if (!target.isConnected) { restore(st); setState(st, 'home'); place(st, homeOf(st), 0); st.later(() => approach(st), rand(4000, 9000)); return; }
      st.eaten = Math.min(1, st.eaten + 1 / bites);
      target.style.clipPath = clipFor(st.eaten);
      const p = mouthPoint(st, target, st.eaten);
      if (p) place(st, p, 300);
      crumbs(st, target, 3);
      st.later(() => { if (st.state === 'chomping') crumbs(st, target, 2); }, BITE_MS / 2);
      if (st.eaten >= 1) { droppings(st, target); return; }
      st.later(bite, BITE_MS);
    };
    st.later(bite, BITE_MS);
  }
  /* Crumbs of the figure fall from the mouth and fade: small pixel squares in the figure's own
     colour, a few per bite, gone after CRUMB_MS. */
  function crumbs(st, target, n) {
    if (st.state !== 'chomping') return;
    const s = SPRITES[st.kind];
    const { h } = sizeOf(s);
    const k = (st.btn.offsetHeight || h * st.px) / h;
    let color = '#ffffff';
    try { const c = window.getComputedStyle ? window.getComputedStyle(target).color : ''; if (c) color = c; } catch (e) { /* keep white */ }
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span');
      c.className = 'rt-crumb';
      c.setAttribute('aria-hidden', 'true');
      const size = Math.max(2, Math.round(k * (i % 3 === 0 ? 2 : 1)));
      c.style.width = size + 'px';
      c.style.height = size + 'px';
      c.style.left = Math.round(st.at.x + k * rand(0, 6)) + 'px';
      c.style.top = Math.round(st.at.y + k * (s.head.y + rand(6, 9))) + 'px';
      c.style.background = color;
      c.style.setProperty('--rt-dx', Math.round(rand(-14, 4)) + 'px');
      c.style.animationDelay = Math.round(rand(0, 200)) + 'ms';
      st.host.appendChild(c);
      st.crumbs.add(c);
      st.later(() => { c.remove(); st.crumbs.delete(c); }, CRUMB_MS);
    }
  }
  function clearCrumbs(st) { for (const c of st.crumbs) c.remove(); st.crumbs.clear(); }
  function droppings(st, target) {
    clearCrumbs(st);
    target.classList.remove('rt-chomped');
    target.classList.add('rt-eaten');
    if (st.card) st.card.setAttribute('aria-label', (target.getAttribute('data-chomp') || 'Figure') + ': ' + String(target.textContent || '').trim() + ' (a dinosaur ate it; tap to get it back)');
    const tr = target.getBoundingClientRect(), hr = st.host.getBoundingClientRect();
    const poop = document.createElement('span');
    poop.className = 'rt-poop';
    poop.setAttribute('aria-hidden', 'true');
    poop.appendChild(svgOf('poop', 3));
    poop.style.left = Math.max(0, Math.round(tr.left - hr.left + tr.width / 2 - 18)) + 'px';
    poop.style.top = Math.max(0, Math.round(tr.bottom - hr.top - 30)) + 'px';
    poop.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); restore(st); shoo(st); });
    st.host.appendChild(poop);
    st.poop = poop;
    leave(st);
  }
  /* The figure back at once: no clip, no wobble, no droppings. */
  function restore(st) {
    const t = st.target;
    if (t) { t.classList.remove('rt-chomped', 'rt-eaten'); t.style.clipPath = ''; }
    if (st.card) st.card.removeAttribute('aria-label');
    if (st.poop) { st.poop.remove(); st.poop = null; }
    st.target = null;
    st.eaten = 0;
  }
  /* Away for 150 to 210 seconds. It runs there: turned to face the card's right edge (away
     from the money it eats from the right), at RUN_SPEED, in small steps every RUN_STEP_MS,
     for 1.5 to 2.6 seconds, visible all the way and hidden only once it has crossed the edge. */
  function runTime(st) {
    const dist = Math.max(0, dims(st).W + 8 - st.at.x);
    return Math.min(RUN_MAX_MS, Math.max(RUN_MIN_MS, dist / RUN_SPEED));
  }
  function leave(st) {
    clearTimers(st);
    clearCrumbs(st);
    const away = rand(AWAY_MIN_MS, AWAY_MAX_MS);
    const gone = () => { st.btn.hidden = true; setState(st, 'gone'); st.later(() => comeBack(st), away); };
    face(st, 'right');
    setState(st, 'fleeing');
    const from = st.at.x, to = dims(st).W + 8, y = st.at.y;
    const ms = runTime(st);
    const steps = Math.max(1, Math.round(ms / RUN_STEP_MS));
    let i = 0;
    const step = () => {
      i++;
      place(st, { x: from + (to - from) * Math.min(1, i / steps), y }, 0);
      if (i >= steps) { gone(); return; }
      st.later(step, RUN_STEP_MS);
    };
    st.later(step, RUN_STEP_MS);
  }
  function shoo(st) {
    if (st.state === 'fleeing' || st.state === 'gone') return;
    if (st.target && !st.target.classList.contains('rt-eaten')) restore(st);
    leave(st);
  }
  function comeBack(st) {
    st.btn.hidden = false;
    const home = homeOf(st);
    place(st, { x: dims(st).W + 24, y: home.y }, 0);
    walkTo(st, home, 'returning', () => { face(st, 'left'); setState(st, 'home'); st.later(() => approach(st), rand(4000, 9000)); });
  }

  window.revtileArt = { COLORS, SPRITES, DINOS, SLIVER, AWAY_MIN_MS, AWAY_MAX_MS, EAT_MIN_MS, EAT_MAX_MS, BITE_MS, CRUMB_MS, RUN_SPEED, RUN_MIN_MS, RUN_MAX_MS, RUN_STEP_MS, svgOf, mountDino, updateDino, unmountDino, clipFor };
})();
