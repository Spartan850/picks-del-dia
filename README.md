# Picks del Día

App para iPhone (PWA) que cada día:

1. Trae las cuotas de NBA, NFL, MLB, NHL, NCAA, fútbol y UFC de las casas de EE.UU./PR (DraftKings, FanDuel, BetMGM, Caesars…) usando **The Odds API**.
2. Les quita la comisión de la casa (el "vig") y saca la **probabilidad justa** con el promedio de todas las casas.
3. Te muestra las **10 mejores apuestas**: moneyline, spread y totales, con la mejor cuota disponible en *tus* casas y su **ventaja** (EV).
4. Con un botón, la **IA (Claude) busca en internet** lesiones, descanso, rachas y noticias de cada juego, y te da su probabilidad y su veredicto: apostar, pasar o esperar.

La app **no apuesta**. Tú decides y apuestas a mano en tu app autorizada.

## Lo que necesitas (todo se puede hacer desde el iPhone)

| Qué | Dónde | Costo |
|---|---|---|
| Llave de cuotas `ODDS_API_KEY` | the-odds-api.com → plan Starter | Gratis (500 créditos/mes) |
| Llave de IA `ANTHROPIC_API_KEY` (opcional) | platform.claude.com → API Keys | Pagas por uso: centavos por análisis + búsquedas web |
| Hosting | vercel.com | Gratis |
| Código | github.com | Gratis |

> En la consola de Claude, el admin de la organización tiene que tener activada la **búsqueda web** (Settings → Privacy).

## Publicarla

1. Crea un repositorio nuevo en GitHub y sube el contenido de esta carpeta: los archivos sueltos van en la raíz y los 4 `.js` dentro de la carpeta `api/`.
2. En Vercel: **Add New → Project →** escoge el repo → **Deploy**. No hay que cambiar nada, `vercel.json` ya lo configura.
3. En Vercel: **Settings → Environment Variables** y añade:
   - `ODDS_API_KEY` = tu llave de The Odds API
   - `ANTHROPIC_API_KEY` = tu llave de Claude (opcional)
   - `ANTHROPIC_MODEL` (opcional) = por defecto `claude-sonnet-5-5`
4. Ve a **Deployments → Redeploy** para que tome las llaves.
5. Abre el link en **Safari → Compartir → Añadir a pantalla de inicio**. Queda como una app.

Sin llaves, la app funciona en **modo demo**, con cuotas de ejemplo, para que la pruebes.

## Créditos de la API de cuotas

Cada deporte consultado cuesta 3 créditos (3 mercados × 1 región). Con 4 deportes son 12 créditos por búsqueda, y Vercel guarda el resultado 30 minutos para no gastar de más. Con el plan gratis te dan para más o menos **una búsqueda al día con 4–5 deportes**. La app te muestra cuántos créditos te quedan.

## Cómo decide

- **Ventaja (EV)** = prob. justa × cuota decimal − 1. Si es positiva, la casa te está pagando más de lo que debería.
- Descarta los juegos que empiezan en más de 36 horas, las ventajas mayores de 12% (casi siempre son una línea vieja), las apuestas con menos de 20% de probabilidad y las líneas que menos de 3 casas ofrecen. Muestra como máximo 2 apuestas por juego.
- "Más probables" ordena por probabilidad, aunque la ventaja sea poca o negativa.
- **Sugerido** = ¼ de Kelly con tope de 3% de tu bankroll.

## Archivos

- `api/odds.js`: busca las cuotas y escoge el top 10
- `api/_lib.js`: matemática (quitar el vig, EV, ranking)
- `api/analisis.js`: Claude con búsqueda web
- `api/_demo.js`: datos de ejemplo
- `index.html`: la app
