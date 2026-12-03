// POST /api/analisis  { picks: [...] }
// Claude busca en internet (lesiones, forma, descanso, clima) cada juego
// y da su propia probabilidad para cada apuesta.
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Usa POST' });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(200).json({
      disabled: true,
      error: 'Falta ANTHROPIC_API_KEY en Vercel. Sin ella la app usa solo las cuotas.',
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  const picks = (body.picks || []).slice(0, 10).map((p) => ({
    id: p.id, deporte: p.sport, juego: p.game, inicio: p.start,
    mercado: p.marketLabel, apuesta: p.selection, cuota: p.price, casa: p.book,
    prob_mercado: Math.round(p.fairProb * 1000) / 10,
  }));
  if (!picks.length) return res.status(400).json({ error: 'No hay picks' });

  const today = new Date().toLocaleDateString('es-PR', { timeZone: 'America/Puerto_Rico', dateStyle: 'full' });
  const prompt = `Hoy es ${today}. Eres un analista de apuestas deportivas serio y honesto.
Para cada apuesta de la lista, busca en internet información ACTUAL del juego: lesiones y bajas,
jugadores en duda, descanso (back-to-back), racha reciente, enfrentamientos, clima si aplica,
y movimiento de la línea. Agrupa búsquedas por juego para no repetir.

"prob_mercado" es la probabilidad justa según el consenso de las casas (sin margen). Úsala como punto
de partida y ajústala solo si encuentras información concreta que el mercado quizá no ha reflejado.
No inventes datos: si no encuentras nada nuevo, deja la probabilidad cerca de prob_mercado.

Apuestas:
${JSON.stringify(picks, null, 1)}

Responde SOLO con un bloque \`\`\`json que contenga un arreglo, un objeto por apuesta:
{"id": "...", "prob_ia": número 0-100, "confianza": "alta"|"media"|"baja",
 "veredicto": "apostar"|"pasar"|"esperar",
 "resumen": "2-3 oraciones en español con lo más importante",
 "lesiones": "bajas relevantes o 'Sin bajas importantes'"}
"esperar" = hay un jugador en duda y conviene esperar el reporte final.`;

  try {
    let messages = [{ role: 'user', content: prompt }];
    let data;
    const sources = new Map();
    for (let turn = 0; turn < 4; turn++) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 6000,
          tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 12 }],
          messages,
        }),
      });
      data = await r.json();
      if (!r.ok) throw new Error(data?.error?.message || `Error ${r.status} de Anthropic`);
      for (const b of data.content || []) {
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
          for (const s of b.content) if (s.url) sources.set(s.url, s.title || s.url);
        }
      }
      if (data.stop_reason !== 'pause_turn') break;
      // búsqueda larga: se le devuelve su propio turno para que continúe
      messages = [...messages, { role: 'assistant', content: data.content }];
    }

    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    const match = text.match(/```json\s*([\s\S]*?)```/) || text.match(/(\[[\s\S]*\])/);
    if (!match) throw new Error('La IA no devolvió el formato esperado. Intenta otra vez.');
    const analysis = JSON.parse(match[1]);

    res.status(200).json({
      analysis,
      sources: [...sources].slice(0, 25).map(([url, title]) => ({ url, title })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
