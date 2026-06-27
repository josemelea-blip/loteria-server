const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const SELAE_BASE = 'https://www.loteriasyapuestas.es/servicios/buscadorSorteos';

const GAMES = {
  euromillones: 'EMIL',
  primitiva: 'LAPR',
  bonoloto: 'BONO',
  elgordo: 'ELGR',
  lototurf: 'LOTU',
};

function getDateRange() {
  const today = new Date();
  const past = new Date();
  past.setDate(past.getDate() - 90);

  const fmt = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}${mm}${dd}`;
  };

  return { fechaIni: fmt(past), fechaFin: fmt(today) };
}

async function fetchFromSELAE(gameCode) {
  const { fechaIni, fechaFin } = getDateRange();
  const url = `${SELAE_BASE}?game_id=${gameCode}&fechaInicioInclusiva=${fechaIni}&fechaFinInclusiva=${fechaFin}&howMany=5&ascending=false`;
  
 const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/plain, */*',
      'Accept-Language': 'es-ES,es;q=0.9',
      'Referer': 'https://www.loteriasyapuestas.es/',
      'Origin': 'https://www.loteriasyapuestas.es',
    }
  });
  
  if (!response.ok) throw new Error(`SELAE error: ${response.status}`);
  return response.json();
}

// Ruta de salud
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Servidor de Lotería ES funcionando' });
});

// Obtener últimos resultados de un sorteo
app.get('/resultados/:loteria', async (req, res) => {
  const { loteria } = req.params;
  const gameCode = GAMES[loteria];
  
  if (!gameCode) {
    return res.status(404).json({ error: `Lotería '${loteria}' no encontrada` });
  }

  try {
    const data = await fetchFromSELAE(gameCode);
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Obtener todos los sorteos a la vez
app.get('/resultados', async (req, res) => {
  try {
    const results = {};
    
    await Promise.all(
      Object.entries(GAMES).map(async ([nombre, codigo]) => {
        try {
          const data = await fetchFromSELAE(codigo);
          results[nombre] = data;
        } catch {
          results[nombre] = null;
        }
      })
    );

    res.json({ success: true, data: results });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor lotería corriendo en puerto ${PORT}`);
});
