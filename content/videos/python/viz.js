// The diagrams, drawn on the bare page. Each gets { age, on(mark), go(mark, seconds), clock, ...args }: `on` is the
// seconds since a mark (negative before it), `go` eases from 0 to 1 after it.
const STOPS = ['mill', 'wood', 'keep'];
const card = (x, y, w, h, fill = '#f7ebcb') => p(`M${x - w / 2} ${y - h / 2} L${x + w / 2} ${y - h / 2 - 5} L${x + w / 2 + 4} ${y + h / 2} L${x - w / 2 - 4} ${y + h / 2 + 4} Z`, fill, 6);
const VIZ = {
  // coins = 7, then coins = coins - 2: the name moves to the new value.
  rename({ on, go, age }) {
    const work = on('minus') >= 0, moved = go('move', .5), k = go('minus', .5);
    const x1 = 560, x2 = 1310, tx = lerp(x1, x2, moved), y = 730;
    const pile = (x, k2) => PAPER(at(x, y, coins(k2), 0, 1.05)) + mono(x, y + 70, String(k2), 66, { fill: '#6b3f7c' });
    return `<g opacity="${n(1 - .55 * moved)}">` + pile(x1, 7) + '</g>' +
      (work ? mono(935, 560, '- 2', 84, { fill: '#b02a16' }) + line(`M760 610 H${n(lerp(760, 1090, k))}`, 9) + (k > .9 ? p('M1088 592 L1124 610 L1088 628 Z', INK) : '') : '') + (on('minus') > .45 ? pile(x2, 5) : '') +
      string(tx, 400, tx + 10, moved > .5 ? 580 : 490) + PAPER(at(tx, 430 - Math.sin(moved * Math.PI) * 90, tag('coins', PALEGOLD, 66), Math.sin(age * 2) * 3));
  },
  // A list in order, and the numbers its items answer to.
  route({ on, go, clock }) {
    const xs = [500, 960, 1420], y = 560;
    const step = on('steps') >= 0 ? Math.min(2, Math.floor(on('steps') / .9)) : -1, last = on('last') >= 0;
    return words(960, 780, '', 10) + xs.map((x, i) => { const lit = last ? i === 2 : i === 0 && on('zero') >= 0; return PAPER(card(x, y, 330, 330, lit ? PALEGOLD : '#f7ebcb') + item(STOPS[i], x, y - 22, 1.95)) + mono(x, y + 146, `'${STOPS[i]}'`, 44, { fill: '#1f6b52' }) +
      (on('zero') >= 0 || last ? PAPER(at(x, y - 226, c(0, 0, 50, i === 0 && on('zero') < 1.2 && !last ? RED : '#22439a', 6) + mono(0, 20, i, 60, { fill: '#fffaf0' }), 0, Math.max(.01, backOut((on('zero') - i * .18) / .2)))) : '') + (last ? PAPER(at(x, y + 238, card(0, 0, 130, 84, i === 2 ? RED : '#f7ebcb') + mono(0, 19, i - 3, 56, { fill: i === 2 ? '#fffaf0' : INK }), 0, Math.max(.01, backOut((on('last') - (2 - i) * .15) / .2)))) : ''); }).join('');
  },
  // route[1:3]: the numbers are where the sword comes down.
  slice({ on, go, clock }) {
    const w = 380, x0 = 390, y = 580, one = on('one') >= 0, three = on('three') >= 0, gap = i => (one && i >= 1 ? 70 * go('one', .16) : 0) , cutX = i => x0 + i * w + gap(i) - (i === 1 && one ? 35 : 0) + (i === 3 ? 35 : 0);
    const chop = (k, i) => { const s = on(k) + .2; if (s < 0 || s > .7) return ''; const q = clamp(s / .2); return PAPER(at(cutX(i) + 6, lerp(180, 560, q * q), at(0, 0, p('M-15 -330 L15 -330 L12 100 L0 146 L-12 100 Z', '#dfe5e8', 6) + p('M-74 -344 L74 -344 L74 -318 L-74 -318 Z', GOLD) + p('M-12 -420 L12 -420 L12 -344 L-12 -344 Z', BROWN) + c(0, -434, 20, GOLD)))); };
    return STOPS.map((k, i) => { const x = x0 + (i + .5) * w + gap(i), away = one && i === 0; return `<g opacity="${away ? n(1 - .55 * go('one')) : 1}">` + PAPER(card(x, y, w - 2, 300, !away && three ? PALEGOLD : '#f7ebcb') + item(k, x, y - 22, 1.75)) + mono(x, y + 130, `'${k}'`, 40, { fill: '#1f6b52' }) + '</g>'; }).join('') +
      [0, 1, 2, 3].map(i => { const hot = (i === 1 && one) || (i === 3 && three), x = cutX(i); return line(`M${n(x)} ${y - 190} V${y + 172}`, hot ? 9 : 5, hot ? RED : INK, hot ? '' : 'stroke-dasharray="4 14" stroke-linecap="round"') + c(x, y - 226, 40, hot ? RED : '#f7ebcb', 6) + mono(x, y - 208, i, 52, { fill: hot ? '#fffaf0' : INK }); }).join('') + chop('one', 1) + chop('three', 3);
  },
};

Object.assign(VIZ, {
  // total += men: the box fills up.
  total({ on, go, clock }) {
    const vals = [3, 1, 4], marks = ['a', 'b', 'c'], sums = [3, 4, 8], done = marks.filter(k => on(k) >= .35).length, now = done ? sums[done - 1] : 0, pop = done ? backOut((on(marks[done - 1]) - .35) / .2) : 1;
    const groups = vals.map((v, i) => { const s = on(marks[i]), k = clamp(s / .35), x = lerp(420 + i * 250, 1250, k * k), y = lerp(610, 560, k) - Math.sin(k * Math.PI) * 130; return s > .35 ? mono(420 + i * 250, 640, v, 110, { fill: '#c4a981' }) : PAPER(at(x, y, Array.from({ length: v }, (_, j) => at((j - (v - 1) / 2) * 52, 60, PUPPETS.villager({ kind: (i + j) % 5, shut: (clock + j * 9) % 40 < 2, la: [-10, -8], ra: [14, 14] }), 0, .52)).join(''), 0, 1)) + mono(x, y + 120, v, 72, { fill: '#6b3f7c' }); }).join('');
    return groups + PAPER(at(1250, 590, p('M-190 -160 L190 -166 L176 160 L-176 164 Z', '#a8703a', 7) + p('M-206 -182 L206 -188 L206 -146 L-206 -140 Z', BROWN, 6) + at(0, 10, c(0, 0, 104, CREAM, 6)))) + at(1250, 600, mono(0, 46, now, 140, { fill: '#6b3f7c' }), 0, 1.25 - .25 * pop) + PAPER(at(1250, 360, tag('total', PALEGOLD, 56)));
  },
  ranges({ on }) {
    return Array.from({ length: 8 }, (_, i) => { const k = backOut((on('row') - i * .09) / .18), x = 520 + i * 158; return k <= 0 ? '' : PAPER(at(x, 660, PUPPETS.villager({ kind: [0, 1, 2, 4, 0, 1, 2, 3][i], la: [-10, -8], ra: i === 7 && on('last') >= 0 ? [150, 24] : [14, 14] }), 0, .8 * k)) + at(x, 730, PAPER(c(0, 0, 48, i === 0 ? RED : i === 7 && on('last') >= 0 ? GREEN : '#22439a', 6)) + mono(0, 20, i, 58, { fill: '#fffaf0' }), 0, k); }).join('');
  },
  // A dictionary filling up, drawer by drawer.
  tally({ on }) {
    const rows = [...(on('a') >= .4 ? [["'turnip'", on('c') >= .4 ? 2 : 1, 0, on('c') >= .4 ? GREEN : undefined]] : []), ...(on('b') >= .4 ? [["'sword'", 1]] : [])];
    const fly = (k, what, x0) => { const s = on(k); if (s >= .4) return ''; const j = clamp(s / .4); return PAPER(at(lerp(x0, 1220, j), lerp(600, 520, j) - Math.sin(j * Math.PI) * 120, item(what, 0, 0, 1.9))); };
    return fly('a', 'turnip', 760) + fly('b', 'sword', 560) + fly('c', 'turnip', 360) + PAPER(at(1260, 770, rows.length ? chest(rows, 560) : p('M-300 -18 L300 -18 L294 0 L-294 0 Z', DARKBROWN), 0, 1.15)) + (rows.length ? '' : words(1260, 560, 'empty', 90, { fill: '#8a6a3c' }));
  },
});

Object.assign(VIZ, {
  // print: the machine yells the answer, and nothing comes out of the spout.
  shout({ on, age, clock }) {
    const go = on('go') >= 0, yell = on('yell'), none = on('none');
    return PAPER(at(800, 800, machine('price(3)', age, go && none < 0), 0, 1.25)) + (yell >= 0 ? PAPER(at(800, 430, p('M-250 -96 Q0 -140 250 -96 Q290 0 240 84 Q120 110 40 104 L-10 168 L-40 104 Q-160 110 -240 84 Q-290 0 -250 -96 Z', '#fffaf0', 7) + mono(0, 44, '6!', 150, { fill: RED }), 0, Math.max(.01, .78 * backOut(yell / .2)))) : '') +
      (none >= 0 ? PAPER(at(1390, 700, card(0, 0, 330, 150) + mono(0, 24, 'None', 84, { fill: '#6b3f7c' }), 3, Math.max(.01, backOut(none / .2)))) + PAPER(at(1390, 560, tag('bill', PALEGOLD, 60))) : '');
  },
  // Three prices, each cut in half.
  half({ on }) {
    return [[4, 2, 'a'], [8, 4, 'b'], [10, 5, 'c']].map(([v, h, k], i) => { const x = 610 + i * 340, s = on(k), y1 = 380, y2 = 700, q = clamp(s / .15);
      return PAPER(at(x, y1, card(0, 0, 220, 170) + mono(0, 38, v, 116, { fill: '#6b3f7c' }))) + (s >= 0 ? line(`M${x} 480 V${n(lerp(480, 580, q))}`, 9) + p(`M${x - 18} 574 L${x} 606 L${x + 18} 574 Z`, INK) + PAPER(at(x, y2, card(0, 0, 220, 170, PALEGOLD) + mono(0, 38, h, 116, { fill: '#6b3f7c' }), 0, Math.max(.01, backOut(s / .2)))) : ''); }).join('') + mono(430, 404, 'p', 64, { fill: INK }) + mono(372, 722, 'p // 2', 52, { fill: INK });
  },
  // try and except: Colin walks the plank three times, and Tom holds the net.
  net({ on, age, clock }) {
    const f = on('fall'), ok = on('ok'), b = on('b'), drop = f < .25 ? 0 : ok >= 0 ? 1 : clamp((f - .25) / .4) ** 2, back = b >= 0 ? easeOut(b / .3) : 0, d = drop * (1 - back);
    const slip = (x, txt, k, bad) => { const s = on(k); return PAPER(at(x, 350, ITEMS.slip(), bad ? 6 : -4, 1.7)) + mono(x, 370, txt, 54, { fill: '#1f6b52' }) + (s >= .1 ? at(x + 78, 400, bad ? line('M-22 -22 L22 22 M22 -22 L-22 22', 13, RED) : line('M-24 0 L-6 20 L28 -24', 13, GREEN)) : ''); };
    const cx = lerp(820, 1130, d), cy = lerp(550, 700, d) - Math.sin(clamp(d) * Math.PI) * 60;
    return slip(560, "'2'", 'a') + slip(960, "'two'", 'fall', true) + slip(1360, "'5'", 'b') + PAPER(p('M420 590 L980 590 L980 626 L420 626 Z', BROWN, 6) + p('M460 626 L510 626 L510 860 L460 860 Z', BROWN, 6)) +
      PAPER(at(1420, 880, PUPPETS.tom({ ...POSES.tom.point, la: [-84, -4], ra: [-60, -20], staff: false, clock, eye: 'wide' }), 0, .5)) + PAPER(at(940, 880, PUPPETS.render({ la: [84, 4], ra: [70, 10], back: true, eye: 'wide', brow: 10, clock }), 0, .48)) +
      PAPER(p(`M1000 742 Q1160 ${n(790 + 60 * d)} 1325 736 L1325 760 Q1160 ${n(818 + 60 * d)} 1000 766 Z`, '#cfa15c', 6)) + PAPER(at(cx, cy, colinBody('M-130 30 Q-60 60 0 30 Q60 0 110 30', 44) + at(120, 0, colinHead({ clock, eye: f >= 0 && b < 0 ? 'wide' : 'half', mouth: f >= 0 && ok < 0 ? 2 : 0 }), 0, .72), f >= 0 && ok < 0 ? f * 300 : 0));
  },
});

Object.assign(VIZ, {
  // Two labels, one bag.
  alias({ on, age }) {
    const k = backOut(on('spare') / .3), sway = Math.sin(age * 2) * 3, t = on('torch');
    return PAPER(at(960, 800, sack(t >= 0 ? ['map', 'torch'] : ['map']), 0, 1.2)) + string(560, 420, 850, 560, -30) + PAPER(at(560, 440, tag('bag', PALEGOLD, 70), sway)) +
      (on('spare') >= 0 ? `<g opacity="${n(clamp(on('spare') / .15))}">` + string(1380, 420, 1072, 560, 30) + PAPER(at(1380, 440, tag('spare', '#bfd8c8', 70), -sway, Math.max(.01, k))) + '</g>' : '');
  },
  // Two trunks, one set of pouches between them.
  shallow({ on, go }) {
    const trunk = (x, name, col) => PAPER(at(x, 480, p('M-190 -120 Q0 -190 190 -120 L190 -84 L-190 -84 Z', BROWN, 6) + p('M-190 -84 L190 -84 L182 84 L-182 84 Z', '#a8703a', 6) + p('M-22 -104 L22 -104 L22 -52 L-22 -52 Z', GOLD, 5) + mono(0, 40, name, 56, { fill: '#fff6e0' }))), cp = on('copy'), k = go('copy', .4), cheese = on('cheese') >= 0;
    const pouch = (x, things) => PAPER(at(x, 860, sack(things, 1), 0, .62)), str = (x1, x2) => line(`M${x1} 566 Q${(x1 + x2) / 2} 610 ${x2} 690`, 9) + line(`M${x1} 566 Q${(x1 + x2) / 2} 610 ${x2} 690`, 4, GOLD);
    return str(480, 800) + str(540, 1120) + (on('same') >= 0 ? str(lerp(540, 1380, 1), 800) + str(1440, 1120) : '') + pouch(800, cheese ? ['map', 'cheese'] : ['map']) + pouch(1120, ['rope']) + trunk(510, 'trunk') + (cp >= 0 ? trunk(lerp(510, 1410, k), 'spare') : '');
  },
  // The default list is nailed to the machine, and every customer gets it.
  haunted({ on, age, clock }) {
    const got = ['a', 'b', 'c'].filter(k => on(k) >= .3).length, things = ['map', 'cheese', 'turnip'].slice(0, got), busy = ['a', 'b', 'c'].some(k => on(k) >= 0 && on(k) < .5);
    return PAPER(at(700, 800, machine('pack', age, busy), 0, 1.25)) + (on('once') >= 0 ? PAPER(at(1250, 800, sack(things, 1), 0, Math.max(.01, 1.05 * backOut(on('once') / .25)))) + at(1080, 690, line('M-60 0 L40 26', 12) + c(-60, 0, 13, STEEL, 5)) : '') +
      ['a', 'b', 'c'].map((k, i) => { const s = on(k); if (s < 0 || s >= .3) return ''; const j = s / .3; return PAPER(at(lerp(230, 512, j), lerp(330, 440, j * j), item(['map', 'cheese', 'turnip'][i], 0, 0, 1.2))); }).join('');
  },
});

Object.assign(VIZ, {
  // A generator is Gerald, going up a tower. He stops at each yield, says what he's got, and goes to sleep till he's asked.
  scout({ on, age, clock }) {
    const says = ['It is far', 'It is near', 'It is here'], marks = ['a', 'b', 'c'], ys = [800, 650, 500], x = 960;
    const at_ = marks.findLastIndex(k => on(k) >= 0), s = at_ < 0 ? 9 : on(marks[at_]), up = clamp(s / .4), gone = on('gone');
    const from = at_ <= 0 ? 800 : ys[at_ - 1], y = at_ < 0 ? 800 : lerp(from, ys[at_], up), gx = at_ < 0 ? 560 : lerp(at_ ? x - 190 : 560, x - 190, up);
    const asleep = at_ < 0 || s > 1.3, gerald = PUPPETS.villager({ kind: 3, clock, shut: asleep, head: asleep ? 14 : -3, ra: asleep ? [6, 4] : [150, 24], la: [-8, -4], brow: asleep ? 0 : 7, walk: up < 1 ? Math.sin(clock) : 0 });
    const zed = asleep && gone < 0 ? [0, 1, 2].map(i => { const k = (clock / 30 + i / 3) % 1; return `<g opacity="${n(1 - k)}">` + words(gx - 46 - k * 60, y - 170 - k * 60, 'z', 60 + 40 * k, { fill: '#22439a' }) + '</g>'; }).join('') : '';
    return PAPER(p(`M${x - 290} 365 L${x + 520} 365 L${x + 520} 812 L${x - 290} 812 Z`, '#c9c0ae', 7) + p([0, 1, 2, 3, 4, 5].map(i => `M${x - 300 + i * 149} 365 h84 v-44 h-84 Z`).join(' '), '#c9c0ae', 6)) +
      ys.map((yy, i) => p(`M${x - 290} ${yy} L${x + 520} ${yy} L${x + 520} ${yy + 14} L${x - 290} ${yy + 14} Z`, BROWN, 4) + mono(x - 40, yy - 48, `yield '${says[i]}'`, 48, { anchor: 'start', fill: at_ === i ? RED : INK }) + (at_ === i && gone < 0 ? at(x - 98, yy - 62, manicule(), 0, .8) : '')).join('') +
      (gone >= 0 ? PAPER(at(lerp(1540, 1760, clamp(gone / 1.6)), 806, PUPPETS.villager({ kind: 3, clock, walk: gone < 1.6 ? Math.sin(clock) : 0, look: 1 }), 0, .5)) : PAPER(at(gx, y, gerald, 0, .4))) + zed;
  },
  // Only ever one slip in hand, however long the queue is.
  stream({ on, age, clock }) {
    const pile = ['snail,3', 'moo', 'knight,1', 'snail,2', 'moo', 'moo'], go = on('go'), step = go < 0 ? -1 : Math.floor(go / 1.1), k = go < 0 ? 0 : clamp((go % 1.1) / .3);
    const slip = (x, y, t, r = 0, s = 1) => PAPER(at(x, y, card(0, 0, 300, 130) + mono(0, 20, t, 56, { fill: '#1f6b52' }), r, s));
    const now = step >= 0 ? pile[step] : null, bad = now === 'moo', done = pile.slice(0, Math.max(0, step)).filter(t => t !== 'moo');
    let out = '';
    pile.slice(step + 1).reverse().forEach((t, i, all) => { const j = all.length - 1 - i; out += slip(330 - j * 9, 700 - j * 40, t, (j % 2 ? 3 : -3)); });
    if (now) out += slip(lerp(330, 800, easeOut(k)), 430 + (bad && k >= 1 ? ((go % 1.1) - .3) ** 2 * 900 : 0), now, bad && k >= 1 ? 24 * (go % 1.1) : -2, 1.15);
    out += PAPER(at(1240, 600, p('M-230 -210 L230 -218 L236 210 L-234 216 Z', '#8d2417', 7) + p('M-204 -186 L204 -192 L210 184 L-208 190 Z', '#fffaf0', 5))) + done.slice(0, 4).map((t, i) => mono(1240, 490 + i * 84, t.replace(',', ' '), 56, { fill: '#1f6b52' })).join('');
    return out + mono(330, 870, 'waiting', 46) + mono(800, 870, 'one in hand', 46) + mono(1240, 870, 'yielded', 46);
  },
  // Where the half a second goes. 420 + 46 + 34 = 500.
  budget({ on, go }) {
    const parts = [['fetching turnips', 420, RED, 'fetch'], ['counting them', 46, GOLD, 'count'], ['drawing the page', 34, '#7fb08a', 'draw']], x0 = 380, full = 1160; let x = x0, out = '';
    const cut = go('cut', .4);
    parts.forEach(([name, ms, col, mark], i) => { const w = full * ms / 500 * (i === 1 ? 1 - cut : 1), k = go(mark, .5), s = on(mark); if (s < 0) return; out += PAPER(p(`M${n(x)} 400 L${n(x + w * k + .1)} 398 L${n(x + w * k + .1)} 540 L${n(x)} 542 Z`, col, 6)); x += w;
      out += PAPER(at(500, 650 + i * 86, card(0, 0, 50, 50, col))) + words(560, 668 + i * 86, name, 64, { anchor: 'start', fill: INK }) + mono(1330, 668 + i * 86, `${i === 1 && cut > .5 ? 0 : ms} ms`, 54, { anchor: 'end', fill: i === 1 && cut > .5 ? RED : INK }); });
    return out + (on('draw') >= 0 ? mono(x0, 366, `${cut > .5 ? 454 : 500} ms`, 64, { anchor: 'start', fill: RED }) : '');
  },
  // Measured times, drawn to scale (a cut mark where one's too long for the page).
  race({ on, go, rows = [] }) {
    return rows.map(([name, ms, mark, col = GOLD, w], i) => { const s = on(mark), k = go(mark, .5), y = 400 + i * 185; if (s < 0) return words(420, y + 16, name, 66, { anchor: 'start', fill: INK });
      const len = Math.max(9, w * .92) * k, long = w > 520; return words(420, y + 16, name, 66, { anchor: 'start', fill: INK }) + PAPER(p(`M850 ${y - 44} L${n(850 + len)} ${y - 46} L${n(850 + len)} ${y + 44} L850 ${y + 46} Z`, col, 6)) + (long && k < .9 ? '' : mono(long ? 850 + len / 2 : 880 + len, y + 19, `${ms} ms`, 56, { anchor: long ? 'middle' : 'start', fill: !long ? RED : col === '#e0a92e' ? INK : '#fff6e0' })); }).join('');
  },
  // A million little trips, and then one.
  carts({ on, clock, age }) {
    const all = on('all'), crab = at(1500, 700, PAPER(rustKeep()));
    const small = all < 0 ? [0, 1, 2, 3].map(i => { const k = ((age * .32 + i / 4) % 1); return PAPER(at(lerp(400, 1330, k), 806, cart(1, clock), 0, .42)); }).join('') : '';
    const big = all >= 0 ? PAPER(at(lerp(200, 1010, easeOut(all / 1.1)), 806, cart(16, clock), 0, 1.15)) : '';
    return line('M250 812 Q900 804 1330 812', 7) + small + big + crab;
  },
  // What to ask for: a list on a scroll, a line at a time.
  ask({ on }) {
    const rows = [['a', 'Show me where the time goes.'], ['b', 'Write a test.'], ['c', 'Try the smallest fix first.'], ['d', 'Measure the whole trip again.'], ['e', "Stop when it's fast enough."]];
    return PAPER(p('M430 300 L1500 292 L1508 868 L424 874 Z', '#fffaf0', 6)) + rows.map(([k, s], i) => on(k) < 0 ? '' : at(520, 372 + i * 106, manicule(), 0, .75) + words(600, 396 + i * 106, s, 76, { anchor: 'start', fill: INK })).join('');
  },
});
