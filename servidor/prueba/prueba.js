// Prueba del servicio en modo ensayo (no llama a ningún servicio pago).
// Uso: npm run prueba   (arranca el servicio en el puerto 8099, prueba las rutas y lo apaga)
const { spawn } = require('child_process');
const WebSocket = require('ws');
const P = 8099, B = `http://localhost:${P}`, O = 'http://localhost:' + P;
const env = { ...process.env, PORT: P, MODO_ENSAYO: '1', MODO_GOOGLE: process.argv[2] || 'completo', CODIGO_ACCESO: 'prueba123', ORIGENES: O };
const GRATIS = env.MODO_GOOGLE === 'gratis';
const srv = spawn(process.execPath, [__dirname + '/../server.js'], { env, stdio: ['ignore', 'pipe', 'inherit'] });
let fallas = 0; const ok = (c, m) => { console.log((c ? 'bien ' : 'FALLA ') + m); if (!c) fallas++; };
const h = (x = {}) => ({ 'Content-Type': 'application/json', Origin: O, ...x });
(async () => {
  await new Promise(r => srv.stdout.once('data', r));
  const s = await (await fetch(B + '/salud')).json(); ok(s.ok && s.ensayo, '/salud');
  let r = await fetch(B + '/ia', { method: 'POST', headers: h(), body: '{"prompt":"hola"}' }); ok(r.status === 401, 'sin código: 401');
  r = await fetch(B + '/ia', { method: 'POST', headers: h({ Origin: 'https://otro.com', 'X-Codigo': 'prueba123' }), body: '{"prompt":"hola"}' }); ok(r.status === 403, 'otro origen: 403');
  r = await fetch(B + '/ia', { method: 'POST', headers: h({ 'X-Codigo': 'prueba123' }), body: '{"prompt":"hola"}' });
  const txt = await r.text(); ok(r.status === 200 && Array.isArray(JSON.parse(txt).mentes), '/ia en flujo devuelve mentes');
  r = await fetch(B + '/voz', { method: 'POST', headers: h({ 'X-Codigo': 'prueba123' }), body: '{"participante":"rosa","texto":"Buenas noches, profesor."}' });
  ok(r.status === 200 && (await r.arrayBuffer()).byteLength > 44, '/voz devuelve audio');
  r = await fetch(B + '/voz', { method: 'POST', headers: h({ 'X-Codigo': 'prueba123' }), body: '{"participante":"nadie","texto":"x"}' }); ok(r.status === 400, '/voz participante desconocido: 400');
  const malo = await new Promise(res => { const w = new WebSocket(`ws://localhost:${P}/aula?codigo=mal`, { origin: O }); w.on('open', () => res('abrió')); w.on('error', () => res('rechazado')); });
  ok(malo === 'rechazado', '/aula con código malo: rechazado');
  const msgs = await new Promise(res => {
    const w = new WebSocket(`ws://localhost:${P}/aula?codigo=prueba123`, { origin: O }), m = [];
    w.on('error', () => res(m));
    w.on('message', d => m.push(JSON.parse(d)));
    w.on('open', async () => {
      w.send(JSON.stringify({ tipo: 'inicio' }));
      for (let i = 0; i < 25; i++) { w.send(Buffer.alloc(3200)); await new Promise(r => setTimeout(r, 10)); }
      w.send(JSON.stringify({ tipo: 'pausa' }));
      setTimeout(() => { w.close(); res(m); }, 300);
    });
  });
  if (GRATIS) ok(msgs.length === 0, 'modo gratis: /aula (Speech-to-Text) cerrado');
  else ok(msgs.some(x => x.tipo === 'listo') && msgs.some(x => x.tipo === 'parcial') && msgs.some(x => x.tipo === 'final'), '/aula: listo, parcial y final');
  const u = await (await fetch(B + '/salud')).json(); ok(u.uso.ia === 1 && (GRATIS ? u.modo === 'gratis' && u.uso.oidoSeg === 0 : u.uso.oidoSeg > 2), 'uso del día contado');
  srv.kill(); process.exit(fallas ? 1 : 0);
})().catch(e => { console.error(e); srv.kill(); process.exit(1); });
