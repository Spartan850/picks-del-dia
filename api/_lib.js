// Matemática de cuotas: convierte cuotas, quita el margen de la casa (vig)
// y calcula la "probabilidad justa" según el consenso de todas las casas.

export const SPORTS = {
  basketball_nba: 'NBA',
  americanfootball_nfl: 'NFL',
  baseball_mlb: 'MLB',
  icehockey_nhl: 'NHL',
  basketball_ncaab: 'NCAA Basket',
  americanfootball_ncaaf: 'NCAA Football',
  soccer_epl: 'Premier League',
  soccer_uefa_champs_league: 'Champions League',
  mma_mixed_martial_arts: 'UFC / MMA',
  boxing_boxing: 'Boxeo',
};

export const MARKET_LABEL = {
  h2h: 'Ganador (moneyline)',
  spreads: 'Spread (hándicap)',
  totals: 'Total (over/under)',
};

export const americanToDecimal = (a) => (a > 0 ? 1 + a / 100 : 1 + 100 / Math.abs(a));
export const decimalToAmerican = (d) =>
  d >= 2 ? Math.round((d - 1) * 100) : Math.round(-100 / (d - 1));

const outcomeKey = (o) => `${o.name}|${o.point ?? ''}`;

/**
 * Recibe los eventos de The Odds API (oddsFormat=american) y devuelve
 * todas las apuestas posibles con su probabilidad justa y su ventaja (EV)
 * usando la mejor cuota entre las casas que el usuario tiene.
 */
export function buildPicks(events, { myBooks = [], minBooks = 3 } = {}) {
  const picks = [];
  for (const ev of events) {
    for (const market of ['h2h', 'spreads', 'totals']) {
      // probabilidades sin vig por casa, agrupadas por línea exacta
      const fair = new Map(); // key -> [p, p, ...]
      const best = new Map(); // key -> {dec, book, price}
      for (const bk of ev.bookmakers || []) {
        const m = (bk.markets || []).find((x) => x.key === market);
        if (!m || !m.outcomes || m.outcomes.length < 2) continue;
        // en spreads/totals cada par de resultados comparte línea
        const groups = new Map();
        for (const o of m.outcomes) {
          const g = market === 'h2h' ? 'all' : String(Math.abs(o.point ?? 0));
          if (!groups.has(g)) groups.set(g, []);
          groups.get(g).push(o);
        }
        for (const outs of groups.values()) {
          if (outs.length < 2) continue;
          const imp = outs.map((o) => 1 / americanToDecimal(o.price));
          const sum = imp.reduce((a, b) => a + b, 0);
          outs.forEach((o, i) => {
            const k = outcomeKey(o);
            if (!fair.has(k)) fair.set(k, []);
            fair.get(k).push(imp[i] / sum);
            const usable = myBooks.length === 0 || myBooks.includes(bk.key);
            if (usable) {
              const dec = americanToDecimal(o.price);
              const cur = best.get(k);
              if (!cur || dec > cur.dec) best.set(k, { dec, book: bk.title, bookKey: bk.key, price: o.price });
            }
          });
        }
      }
      for (const [k, probs] of fair) {
        if (probs.length < minBooks || !best.has(k)) continue;
        const p = probs.reduce((a, b) => a + b, 0) / probs.length;
        const b = best.get(k);
        const ev_ = p * b.dec - 1;
        const [name, point] = k.split('|');
        picks.push({
          id: `${ev.id}-${market}-${k}`,
          sport: SPORTS[ev.sport_key] || ev.sport_title || ev.sport_key,
          sportKey: ev.sport_key,
          game: `${ev.away_team} @ ${ev.home_team}`,
          home: ev.home_team,
          away: ev.away_team,
          start: ev.commence_time,
          market,
          marketLabel: MARKET_LABEL[market],
          selection: describe(market, name, point),
          price: b.price,
          book: b.book,
          fairProb: p,
          impliedProb: 1 / b.dec,
          ev: ev_,
          fairPrice: decimalToAmerican(1 / p),
          books: probs.length,
        });
      }
    }
  }
  return picks;
}

function describe(market, name, point) {
  if (market === 'totals') return `${name === 'Over' ? 'Más de' : 'Menos de'} ${point}`;
  if (market === 'spreads') {
    const n = Number(point);
    return `${name} ${n > 0 ? '+' : ''}${n}`;
  }
  return `${name} gana`;
}

/**
 * Elige las 10 mejores: primero las que tienen ventaja positiva (EV),
 * sin repetir el mismo juego más de 2 veces y descartando ventajas
 * sospechosas (>12%: suele ser una línea vieja o un error de la casa).
 */
export function topPicks(all, { limit = 10, mode = 'valor' } = {}) {
  const now = Date.now();
  const in36h = now + 36 * 3600 * 1000;
  let list = all.filter((p) => {
    const t = Date.parse(p.start);
    return t > now && t < in36h && p.ev < 0.12 && p.fairProb > 0.2;
  });
  list.sort(mode === 'seguras'
    ? (a, b) => b.fairProb - a.fairProb || b.ev - a.ev
    : (a, b) => b.ev - a.ev);
  const perGame = new Map();
  const out = [];
  for (const p of list) {
    const n = perGame.get(p.game) || 0;
    if (n >= 2) continue;
    perGame.set(p.game, n + 1);
    out.push(p);
    if (out.length >= limit) break;
  }
  return out;
}
