// Datos de ejemplo para probar la app sin llave de API. NO son cuotas reales.
const BOOKS = [
  ['draftkings', 'DraftKings'], ['fanduel', 'FanDuel'], ['betmgm', 'BetMGM'],
  ['caesars', 'Caesars'], ['espnbet', 'ESPN BET'], ['betrivers', 'BetRivers'],
];

const GAMES = [
  ['basketball_nba', 'Boston Celtics', 'Miami Heat', 0.62, -5.5, 218.5],
  ['basketball_nba', 'Denver Nuggets', 'Los Angeles Lakers', 0.55, -2.5, 231.5],
  ['basketball_nba', 'New York Knicks', 'Chicago Bulls', 0.66, -6.5, 224.5],
  ['basketball_nba', 'Golden State Warriors', 'Phoenix Suns', 0.48, 1.5, 227.5],
  ['americanfootball_nfl', 'Kansas City Chiefs', 'Las Vegas Raiders', 0.78, -9.5, 44.5],
  ['americanfootball_nfl', 'Philadelphia Eagles', 'Dallas Cowboys', 0.6, -3.5, 47.5],
  ['icehockey_nhl', 'Florida Panthers', 'Buffalo Sabres', 0.61, -1.5, 6.5],
  ['icehockey_nhl', 'Edmonton Oilers', 'Calgary Flames', 0.58, -1.5, 6.5],
  ['basketball_ncaab', 'Duke Blue Devils', 'North Carolina Tar Heels', 0.64, -4.5, 151.5],
];

// pseudo-aleatorio estable para que el demo no cambie en cada recarga
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const toAmerican = (p) => {
  const d = 1 / p;
  return d >= 2 ? Math.round((d - 1) * 100) : Math.round(-100 / (d - 1));
};

// cuotas con ~4.5% de margen y un poco de ruido por casa
const pair = (p) => {
  const n = (rnd() - 0.5) * 0.03;
  const a = Math.min(0.92, Math.max(0.08, p + n));
  return [toAmerican(a * 1.023), toAmerican((1 - a) * 1.023)];
};

export function demoEvents() {
  seed = 7;
  const now = Date.now();
  return GAMES.map(([sport, home, away, pHome, spread, total], i) => ({
    id: `demo${i}`,
    sport_key: sport,
    commence_time: new Date(now + (3 + i * 1.5) * 3600 * 1000).toISOString(),
    home_team: home,
    away_team: away,
    bookmakers: BOOKS.map(([key, title]) => {
      const [h, a] = pair(pHome);
      const [sh, sa] = pair(0.5);
      const [o, u] = pair(0.5);
      return {
        key, title,
        markets: [
          { key: 'h2h', outcomes: [{ name: home, price: h }, { name: away, price: a }] },
          { key: 'spreads', outcomes: [
            { name: home, price: sh, point: spread },
            { name: away, price: sa, point: -spread },
          ] },
          { key: 'totals', outcomes: [
            { name: 'Over', price: o, point: total },
            { name: 'Under', price: u, point: total },
          ] },
        ],
      };
    }),
  }));
}
