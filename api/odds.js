// GET /api/odds?sports=basketball_nba,icehockey_nhl&books=draftkings,fanduel&mode=valor
// Trae las cuotas del día desde The Odds API y devuelve las 10 mejores apuestas.
import { SPORTS, buildPicks, topPicks } from './_lib.js';
import { demoEvents } from './_demo.js';

const BASE = 'https://api.the-odds-api.com/v4';

export default async function handler(req, res) {
  const q = req.query || {};
  const sports = String(q.sports || 'basketball_nba,americanfootball_nfl,icehockey_nhl,basketball_ncaab')
    .split(',').filter((s) => SPORTS[s]).slice(0, 6);
  const books = String(q.books || '').split(',').filter(Boolean);
  const mode = q.mode === 'seguras' ? 'seguras' : 'valor';
  const key = process.env.ODDS_API_KEY;

  try {
    let events = [];
    let demo = false;
    let remaining = null;

    if (!key) {
      demo = true;
      events = demoEvents().filter((e) => sports.includes(e.sport_key));
    } else {
      const results = await Promise.all(sports.map(async (s) => {
        const url = `${BASE}/sports/${s}/odds/?apiKey=${encodeURIComponent(key)}` +
          '&regions=us&markets=h2h,spreads,totals&oddsFormat=american&dateFormat=iso';
        const r = await fetch(url);
        remaining = r.headers.get('x-requests-remaining') ?? remaining;
        if (r.status === 404 || r.status === 422) return []; // deporte fuera de temporada
        if (!r.ok) throw new Error(`The Odds API respondió ${r.status} para ${s}`);
        return r.json();
      }));
      events = results.flat();
    }

    const all = buildPicks(events, { myBooks: books });
    const picks = topPicks(all, { mode });

    // Guarda la respuesta 30 min en la CDN de Vercel para no gastar créditos
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=600');
    res.status(200).json({
      demo,
      updated: new Date().toISOString(),
      games: events.length,
      evaluated: all.length,
      creditsRemaining: remaining,
      picks,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
