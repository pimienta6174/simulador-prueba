// Servicio del aula simulada del Diplomado en Implementación de Procesos Formativos.
//
// Une tres piezas para que la página del aula no tenga ninguna clave:
//   WebSocket /aula  voz del formador a texto (Google Speech-to-Text v2, chirp_3, es-US, en vivo)
//   POST /ia         respuesta de los participantes (Claude Haiku 5.5, en flujo)
//   POST /voz        voz de cada participante (Google Chirp 3 HD o Gemini TTS, según voces.json)
//   GET  /salud      estado y uso del día
//
// Claves: la de Anthropic llega por la variable ANTHROPIC_API_KEY, que Cloud Run toma de
// Secret Manager. Google se autentica con la cuenta de servicio del propio Cloud Run.
// Candado: CODIGO_ACCESO (obligatorio fuera de ensayo), ORIGENES permitidos y topes diarios.
// MODO_ENSAYO=1 responde con datos de prueba sin llamar a ningún servicio pago.

'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const ENV = process.env;
const PUERTO = Number(ENV.PORT || 8080);
const ENSAYO = ENV.MODO_ENSAYO === '1';
const CODIGO = ENV.CODIGO_ACCESO || '';
const ORIGENES = (ENV.ORIGENES || 'https://pimienta6174.github.io').split(',').map(s => s.trim()).filter(Boolean);
const PROYECTO = ENV.GOOGLE_CLOUD_PROJECT || ENV.PROYECTO || '';
const MODELO_IA = 'claude-haiku-5-5';
const MAX_TOKENS_IA = 1500;
const TOPE = {
  ia: Number(ENV.TOPE_IA_DIA || 300),          // respuestas de participantes por día
  vozChars: Number(ENV.TOPE_VOZ_CHARS_DIA || 20000), // caracteres de voz por día
  oidoSeg: Number(ENV.TOPE_OIDO_MIN_DIA || 90) * 60,  // minutos de voz a texto por día
};
const GEMINI_MODELO = ENV.GEMINI_TTS_MODELO || 'gemini-3.1-flash-tts-preview';
const GEMINI_IDIOMA = ENV.GEMINI_TTS_IDIOMA || 'es-419';
const GEMINI_MAX_MS = Number(ENV.GEMINI_MAX_MS || 6000);
const STT_REGION = 'us';
// Tope acumulado de lo que cobra Google (voz a texto y voces), en dólares estimados con precio de lista y
// sin descontar partes gratis. Se guarda en Cloud Storage para que sobreviva a los reinicios.
const TOPE_GOOGLE_USD = Number(ENV.TOPE_GOOGLE_USD || 5);
// MODO_GOOGLE=gratis (predeterminado): sin Speech-to-Text ni Gemini TTS (el dictado lo hace Chrome) y solo
// voces Chirp 3 HD, con un tope total de caracteres muy por debajo del millón gratis de cada mes.
// MODO_GOOGLE=completo: voz a texto con chirp_3 y Gemini para Rosa y Ernesto, con el tope en dólares.
const MODO_GOOGLE = ENV.MODO_GOOGLE === 'completo' ? 'completo' : 'gratis';
const TOPE_CHIRP_TOTAL = Number(ENV.TOPE_CHIRP_TOTAL || 60000);
const CUBETA = ENV.CUBETA_USO || '';
const PRECIO = { sttMin: 0.016, chirpChar: 30 / 1e6, geminiChar: 25 / 1e6 }; // gemini: ~14 caracteres por segundo y 25 fichas por segundo = 1,8 fichas por carácter, a US$10 por millón, con margen x1,4

if (!ENSAYO && !CODIGO) {
  console.error('Falta CODIGO_ACCESO: el servicio no arranca sin candado.');
  process.exit(1);
}

const VOCES = JSON.parse(fs.readFileSync(path.join(__dirname, 'voces.json'), 'utf8'));

// ---------- uso del día (se reinicia a medianoche de Bogotá) ----------
const hoyBogota = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
let uso = { dia: hoyBogota(), ia: 0, vozChars: 0, oidoSeg: 0 };
const usoHoy = () => { const d = hoyBogota(); if (uso.dia !== d) uso = { dia: d, ia: 0, vozChars: 0, oidoSeg: 0 }; return uso; };

// ---------- gasto acumulado de Google ----------
let gasto = { usd: 0, sttSeg: 0, chirpChars: 0, geminiChars: 0, desde: new Date().toISOString() };
let gastoListo = false, gastoSucio = false;
let _archivo = null;
const archivoGasto = () => _archivo || (_archivo = new (require('@google-cloud/storage').Storage)().bucket(CUBETA).file('gasto-google.json'));
async function cargarGasto() {
  if (ENSAYO || !CUBETA) { gastoListo = ENSAYO; if (!CUBETA && !ENSAYO) console.error('Falta CUBETA_USO: Google queda apagado.'); return; }
  try {
    const [d] = await archivoGasto().download(); gasto = { ...gasto, ...JSON.parse(String(d)) }; gastoListo = true;
  } catch (e) {
    if (e.code === 404) { gastoListo = true; gastoSucio = true; } else { console.error('no pude leer el gasto', e.message); setTimeout(cargarGasto, 15e3); }
  }
}
async function guardarGasto() {
  if (!gastoSucio || ENSAYO || !CUBETA) return; gastoSucio = false;
  try { await archivoGasto().save(JSON.stringify(gasto), { contentType: 'application/json', resumable: false }); } catch (e) { gastoSucio = true; console.error('no pude guardar el gasto', e.message); }
}
setInterval(guardarGasto, 60e3).unref(); // una escritura por minuto como mucho: queda dentro de lo gratis de Cloud Storage
process.on('SIGTERM', async () => { await guardarGasto(); process.exit(0); });
const googleAgotado = () => !gastoListo || (MODO_GOOGLE === 'gratis' ? gasto.chirpChars >= TOPE_CHIRP_TOTAL : gasto.usd >= TOPE_GOOGLE_USD);
function cobra(tipo, cantidad) {
  if (tipo === 'stt') { gasto.sttSeg += cantidad; gasto.usd += cantidad / 60 * PRECIO.sttMin; }
  if (tipo === 'chirp') { gasto.chirpChars += cantidad; gasto.usd += cantidad * PRECIO.chirpChar; }
  if (tipo === 'gemini') { gasto.geminiChars += cantidad; gasto.usd += cantidad * PRECIO.geminiChar; }
  gastoSucio = true;
}

// ---------- límite por IP (ventana de 10 minutos) ----------
const ventanas = new Map();
function porIp(ip, tipo, max) {
  const k = tipo + ':' + ip, ahora = Date.now();
  let v = ventanas.get(k);
  if (!v || ahora - v.t > 600e3) v = { t: ahora, n: 0 };
  v.n++; ventanas.set(k, v);
  return v.n <= max;
}
setInterval(() => { const a = Date.now(); for (const [k, v] of ventanas) if (a - v.t > 600e3) ventanas.delete(k); }, 60e3).unref();

const ipDe = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const origenOk = o => !o || ORIGENES.includes(o) || ORIGENES.includes('*');
function codigoOk(c) {
  if (ENSAYO && !CODIGO) return true;
  const a = Buffer.from(String(c || '')), b = Buffer.from(CODIGO);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- clientes (solo fuera de ensayo, y solo al usarse) ----------
let _anthropic = null, _speech = null, _tts = null;
function anthropic() {
  if (!_anthropic) { const Anthropic = require('@anthropic-ai/sdk').default; _anthropic = new Anthropic(); }
  return _anthropic;
}
function speech() {
  if (!_speech) { const s = require('@google-cloud/speech'); _speech = new s.v2.SpeechClient({ apiEndpoint: `${STT_REGION}-speech.googleapis.com` }); }
  return _speech;
}
function tts() {
  if (!_tts) { const t = require('@google-cloud/text-to-speech'); _tts = new t.TextToSpeechClient(); }
  return _tts;
}

// ---------- utilidades HTTP ----------
function cabeceras(req, res) {
  const o = req.headers.origin;
  if (o && origenOk(o)) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Codigo');
    res.setHeader('Access-Control-Expose-Headers', 'X-Motor, X-Ms');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
}
function json(res, cod, obj) { res.writeHead(cod, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }
function leerJSON(req, max) {
  return new Promise((ok, no) => {
    let n = 0; const partes = [];
    req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error('demasiado grande'), { cod: 413 })); req.destroy(); } else partes.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(partes).toString('utf8') || '{}')); } catch (e) { no(Object.assign(e, { cod: 400 })); } });
    req.on('error', no);
  });
}

// ---------- /ia : Claude Haiku 5.5 en flujo ----------
async function rutaIA(req, res) {
  const u = usoHoy();
  if (u.ia >= TOPE.ia) return json(res, 429, { error: 'tope_diario' });
  if (googleAgotado()) return json(res, 402, { error: 'tope_total' });
  if (!porIp(ipDe(req), 'ia', 400)) return json(res, 429, { error: 'demasiadas' });
  const b = await leerJSON(req, 64 * 1024);
  const prompt = String(b.prompt || '').slice(0, 40000);
  if (!prompt) return json(res, 400, { error: 'sin_prompt' });
  u.ia++;
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  const t0 = Date.now();
  if (ENSAYO) {
    const r = respuestaEnsayo(prompt);
    for (let i = 0; i < r.length; i += 24) { res.write(r.slice(i, i + 24)); await espera(30); }
    return res.end();
  }
  const ctrl = new AbortController();
  res.on('close', () => { if (!res.writableEnded) ctrl.abort(); });
  try {
    const flujo = anthropic().messages.stream({
      model: MODELO_IA,
      max_tokens: MAX_TOKENS_IA,
      thinking: { type: 'disabled' },
      output_config: { effort: 'low' },
      messages: [{ role: 'user', content: prompt }],
    }, { signal: ctrl.signal });
    flujo.on('text', t => res.write(t));
    await flujo.finalMessage();
    console.log(JSON.stringify({ ruta: 'ia', ms: Date.now() - t0 }));
  } catch (e) {
    if (!ctrl.signal.aborted) console.error('ia', e && e.status, e && e.message);
  }
  res.end();
}
function respuestaEnsayo(prompt) {
  if (/"entregas"/.test(prompt)) return JSON.stringify({ entregas: [{ id: 'valentina', respuesta: 'Ingresos 200.000, gastos fijos 120.000, ahorro 20.000.' }] });
  return JSON.stringify({ mentes: [
    { id: 'valentina', dice: 'Hola, profe. Bien, ¿y usted?' },
    { id: 'ernesto', dice: 'Buenas noches, profesor. Aquí estamos, atentos.' },
  ], cumple: [], motivo: 'ensayo' });
}

// ---------- /voz : una voz fija por participante ----------
async function sintetizar(p, texto) {
  const conf = VOCES.participantes[p];
  if (!conf) throw Object.assign(new Error('participante desconocido'), { cod: 400 });
  const chirp = async voz => {
    const [r] = await tts().synthesizeSpeech({
      input: { text: texto },
      voice: { languageCode: 'es-US', name: `es-US-Chirp3-HD-${voz}` },
      audioConfig: { audioEncoding: 'MP3' },
    });
    cobra('chirp', texto.length);
    return { audio: r.audioContent, motor: 'chirp3-hd:' + voz };
  };
  if (conf.motor !== 'gemini-tts') return chirp(conf.voz);
  if (MODO_GOOGLE === 'gratis') return chirp(conf.respaldoChirp || conf.voz);
  try {
    const pedido = tts().synthesizeSpeech({
      input: { text: texto, prompt: `${conf.estilo} ${VOCES.estiloComun}` },
      voice: { languageCode: GEMINI_IDIOMA, name: conf.voz, modelName: GEMINI_MODELO },
      audioConfig: { audioEncoding: 'MP3' },
    });
    const [r] = await Promise.race([pedido, espera(GEMINI_MAX_MS).then(() => { throw new Error('gemini lento'); })]);
    cobra('gemini', texto.length);
    return { audio: r.audioContent, motor: 'gemini-tts:' + conf.voz };
  } catch (e) {
    console.warn('gemini-tts -> chirp', p, e.message);
    return chirp(conf.respaldoChirp || conf.voz);
  }
}
async function rutaVoz(req, res) {
  const u = usoHoy();
  if (!porIp(ipDe(req), 'voz', 600)) return json(res, 429, { error: 'demasiadas' });
  const b = await leerJSON(req, 8 * 1024);
  const p = String(b.participante || '').toLowerCase();
  const texto = String(b.texto || '').trim().slice(0, 600);
  if (!texto) return json(res, 400, { error: 'sin_texto' });
  if (u.vozChars + texto.length > TOPE.vozChars) return json(res, 429, { error: 'tope_diario' });
  if (MODO_GOOGLE === 'gratis' && gasto.chirpChars + texto.length > TOPE_CHIRP_TOTAL) return json(res, 402, { error: 'tope_total' });
  if (!VOCES.participantes[p]) return json(res, 400, { error: 'participante' });
  if (googleAgotado()) return json(res, 402, { error: 'tope_total' });
  u.vozChars += texto.length;
  const t0 = Date.now();
  if (ENSAYO) {
    res.writeHead(200, { 'Content-Type': 'audio/wav', 'X-Motor': 'ensayo', 'X-Ms': '0' });
    return res.end(silencioWav(Math.min(4, 0.06 * texto.length)));
  }
  const { audio, motor } = await sintetizar(p, texto);
  const ms = Date.now() - t0;
  console.log(JSON.stringify({ ruta: 'voz', p, motor, ms, chars: texto.length }));
  res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store', 'X-Motor': motor, 'X-Ms': String(ms) });
  res.end(Buffer.from(audio));
}
function silencioWav(seg) {
  const n = Math.round(16000 * seg), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  return b;
}

// ---------- /aula : voz a texto en vivo ----------
// El navegador manda: {"tipo":"inicio"} y luego audio PCM 16 bits, 16 kHz, mono, en binario.
// {"tipo":"pausa"} deja de enviar audio a Google (el micrófono puede seguir abierto en el navegador).
// El servicio responde {"tipo":"listo"}, {"tipo":"parcial","texto"}, {"tipo":"final","texto"}, {"tipo":"error","error"}.
const BYTES_SEG = 32000;
const VIDA_FLUJO_MS = 270e3; // Google corta un flujo a los ~5 min: se renueva antes.
function aula(ws, req) {
  let flujo = null, nacio = 0, bytes = 0, cerrado = false, activo = false, ensayoBytes = 0;
  const manda = o => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const recognizer = `projects/${PROYECTO}/locations/${STT_REGION}/recognizers/_`;
  const config = {
    config: {
      explicitDecodingConfig: { encoding: 'LINEAR16', sampleRateHertz: 16000, audioChannelCount: 1 },
      languageCodes: ['es-US'],
      model: 'chirp_3',
      features: { enableAutomaticPunctuation: true },
    },
    streamingFeatures: { interimResults: true, endpointingSensitivity: 'ENDPOINTING_SENSITIVITY_SHORT' },
  };
  function abrir() {
    cerrarFlujo();
    nacio = Date.now();
    const s = speech()._streamingRecognize();
    s.on('data', r => {
      for (const res of r.results || []) {
        const t = res.alternatives && res.alternatives[0] && res.alternatives[0].transcript;
        if (t && t.trim()) manda({ tipo: res.isFinal ? 'final' : 'parcial', texto: t.trim() });
      }
    });
    s.on('error', e => { if (!cerrado && e.code !== 1) { console.error('stt', e.code, e.message); manda({ tipo: 'error', error: 'stt' }); } if (flujo === s) flujo = null; });
    s.on('end', () => { if (flujo === s) flujo = null; });
    s.write({ recognizer, streamingConfig: config });
    flujo = s;
  }
  function cerrarFlujo() { if (flujo) { const f = flujo; flujo = null; try { f.end(); } catch (e) {} } }
  ws.on('message', (dato, binario) => {
    if (!binario) {
      let m = {}; try { m = JSON.parse(String(dato)); } catch (e) { return; }
      if (m.tipo === 'inicio') { activo = true; manda({ tipo: 'listo' }); }
      if (m.tipo === 'pausa') { activo = false; cerrarFlujo(); if (ENSAYO && ensayoBytes > BYTES_SEG / 2) manda({ tipo: 'final', texto: 'Hola a todos, ¿cómo están?' }); ensayoBytes = 0; }
      return;
    }
    if (!activo) return;
    const u = usoHoy();
    const seg = dato.length / BYTES_SEG;
    if (u.oidoSeg + seg > TOPE.oidoSeg) { manda({ tipo: 'error', error: 'tope_diario' }); activo = false; cerrarFlujo(); return; }
    if (googleAgotado()) { manda({ tipo: 'error', error: 'tope_total' }); activo = false; cerrarFlujo(); return; }
    u.oidoSeg += seg; bytes += dato.length;
    if (!ENSAYO) cobra('stt', seg);
    if (ENSAYO) {
      const antes = Math.floor(ensayoBytes / BYTES_SEG); ensayoBytes += dato.length;
      if (Math.floor(ensayoBytes / BYTES_SEG) > antes) manda({ tipo: 'parcial', texto: 'Hola a todos' });
      return;
    }
    if (!flujo || Date.now() - nacio > VIDA_FLUJO_MS) abrir();
    try { flujo.write({ audio: dato }); } catch (e) { flujo = null; }
  });
  ws.on('close', () => { cerrado = true; cerrarFlujo(); console.log(JSON.stringify({ ruta: 'aula', seg: Math.round(bytes / BYTES_SEG) })); });
  ws.on('error', () => {});
}

// ---------- servidor ----------
const espera = ms => new Promise(r => setTimeout(r, ms));
const AULA_LOCAL = ENV.SERVIR_AULA ? path.resolve(ENV.SERVIR_AULA) : null; // solo para probar en local

const servidor = http.createServer(async (req, res) => {
  cabeceras(req, res);
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'OPTIONS') { res.writeHead(origenOk(req.headers.origin) ? 204 : 403); return res.end(); }
    if (url.pathname === '/salud') {
      const u = usoHoy();
      return json(res, 200, { ok: true, ensayo: ENSAYO, modo: MODO_GOOGLE, modelo: MODELO_IA, vozCharsTotal: gasto.chirpChars, topeVozCharsTotal: MODO_GOOGLE === 'gratis' ? TOPE_CHIRP_TOTAL : null, agotado: googleAgotado(), gastoGoogleUsd: Math.round(gasto.usd * 1000) / 1000, topeGoogleUsd: TOPE_GOOGLE_USD, uso: u, topes: { ia: TOPE.ia, vozChars: TOPE.vozChars, oidoMin: TOPE.oidoSeg / 60 } });
    }
    if (AULA_LOCAL && req.method === 'GET' && !url.pathname.startsWith('/ia') && !url.pathname.startsWith('/voz')) {
      const f = path.join(AULA_LOCAL, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
      if (f.startsWith(AULA_LOCAL) && fs.existsSync(f) && fs.statSync(f).isFile()) {
        const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mp4': 'video/mp4', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
        res.writeHead(200, { 'Content-Type': tipos[path.extname(f)] || 'application/octet-stream' });
        return fs.createReadStream(f).pipe(res);
      }
    }
    if (req.method !== 'POST') return json(res, 404, { error: 'no_existe' });
    if (!origenOk(req.headers.origin)) return json(res, 403, { error: 'origen' });
    if (!codigoOk(req.headers['x-codigo'])) return json(res, 401, { error: 'codigo' });
    if (url.pathname === '/ia') return await rutaIA(req, res);
    if (url.pathname === '/voz') return await rutaVoz(req, res);
    return json(res, 404, { error: 'no_existe' });
  } catch (e) {
    console.error(url.pathname, e && e.message);
    if (!res.headersSent) json(res, e.cod || 500, { error: e.cod ? e.message : 'interno' });
    else res.end();
  }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024 });
servidor.on('upgrade', (req, sock, cabeza) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname !== '/aula' || MODO_GOOGLE !== 'completo' || !origenOk(req.headers.origin) || !codigoOk(url.searchParams.get('codigo')) || !porIp(ipDe(req), 'aula', 60)) {
    sock.write('HTTP/1.1 403 Forbidden\r\n\r\n'); return sock.destroy();
  }
  wss.handleUpgrade(req, sock, cabeza, ws => aula(ws, req));
});

cargarGasto();
servidor.listen(PUERTO, () => console.log(`Aula lista en el puerto ${PUERTO}, modo ${MODO_GOOGLE}${ENSAYO ? ' (ensayo, sin servicios pagos)' : ''}`));
