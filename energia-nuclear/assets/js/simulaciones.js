/* PEELcourse_004 · Simulaciones del curso «Sensibilización en energía nuclear y sus aplicaciones» (TvetLABS)
   Se registran con AFDE.juego(tipo, fn(cuerpo, datos, api)) del motor común del curso.
   Tipos: secuencia, generador, reaccion, dosimetro, blindaje, reactor, equivalencia, matriz2040. */
(function () {
  'use strict';
  if (!window.AFDE) return;
  var A = window.AFDE;

  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function num(n, d) { return Number(n).toLocaleString('es-CO', { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: 0 }); }
  function barajar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tbit(quien, txt) { return A.globoTbit ? A.globoTbit(quien, txt, 'sm-tbit') : h('p', 'nota', txt); }

  /* ---------- 1. Secuencia: tocar las tarjetas en el orden correcto (cadenas de energía, viaje del uranio, línea de tiempo) ---------- */
  A.juego('secuencia', function (c, d, api) {
    var rondas = d.rondas, r = 0, errores = 0;
    var caja = h('div', 'sm-secuencia'); c.appendChild(caja);
    function ronda() {
      var R = rondas[r], paso = 0;
      caja.innerHTML = '';
      caja.appendChild(h('p', 'sm-rotulo', (rondas.length > 1 ? 'Ronda ' + (r + 1) + ' de ' + rondas.length + ' · ' : '') + R.titulo));
      if (R.nota) caja.appendChild(h('p', 'nota', R.nota));
      var hecho = h('ol', 'sm-hecho'); caja.appendChild(hecho);
      var mazo = h('div', 'sm-mazo'); caja.appendChild(mazo);
      barajar(R.items.map(function (x, i) { x.i = i; return x; })).forEach(function (it) {
        var b = h('button', 'sm-carta', (it.ico ? '<img src="' + it.ico + '" alt="">' : '') + '<span>' + it.t + '</span>');
        b.type = 'button';
        b.addEventListener('click', function () {
          if (it.i === paso) {
            paso++; b.remove();
            var li = h('li', 'sm-ok', '<b>' + (it.etq || it.t) + '</b>' + (it.det ? '<span>' + it.det + '</span>' : ''));
            hecho.appendChild(li);
            if (paso === R.items.length) {
              var fin = h('div', 'sm-fin');
              fin.appendChild(tbit('T-bit', R.por));
              var sig = h('button', 'boton', r + 1 < rondas.length ? 'Siguiente ronda' : 'Terminar'); sig.type = 'button';
              sig.addEventListener('click', function () { r++; if (r < rondas.length) ronda(); else final(); });
              fin.appendChild(sig); caja.appendChild(fin);
            }
          } else {
            errores++; b.classList.remove('sacude'); void b.offsetWidth; b.classList.add('sacude');
            api.estado(R.pista || 'Ese no va todavía. Piense qué pasa primero.', 'mal');
          }
        });
        mazo.appendChild(b);
      });
    }
    function final() {
      caja.innerHTML = '';
      caja.appendChild(tbit('T-bit', d.final || '¡Muy bien!'));
      var otra = h('button', 'boton claro', 'Jugar otra vez'); otra.type = 'button';
      otra.addEventListener('click', function () { r = 0; errores = 0; api.estado(''); ronda(); });
      caja.appendChild(otra);
      api.ganar(errores > (d.tolerancia || 0) ? 1 : 0, d.premio || '¡Secuencia completa!', d.final || '');
    }
    ronda();
  });

  /* ---------- 2. Generador de mano: velocidad, vueltas de la bobina e imán ---------- */
  A.juego('generador', function (c, d, api) {
    var meta = d.meta || [110, 130];
    var box = h('div', 'sm-gen');
    box.innerHTML =
      '<div class="sm-gen-vista"><svg viewBox="0 0 220 220" class="sm-rotor" aria-hidden="true"><circle cx="110" cy="110" r="96" class="g-estator"/><g class="g-giro"><rect x="96" y="30" width="28" height="80" rx="6" class="g-n"/><rect x="96" y="110" width="28" height="80" rx="6" class="g-s"/><text x="110" y="78" class="g-l">N</text><text x="110" y="160" class="g-l">S</text></g><circle cx="110" cy="110" r="7" class="g-eje"/></svg>' +
      '<div class="sm-bombillo"><span class="halo"></span><svg viewBox="0 0 60 90" aria-hidden="true"><path d="M30 4a24 24 0 0 0-14 43c4 3 6 8 6 13h16c0-5 2-10 6-13A24 24 0 0 0 30 4z" class="b-vidrio"/><rect x="21" y="62" width="18" height="16" rx="3" class="b-rosca"/></svg></div></div>' +
      '<div class="sm-mandos">' +
      '<label>Velocidad de giro <output data-o="v">0</output> vueltas por segundo<input type="range" min="0" max="60" value="0" data-k="v"></label>' +
      '<label>Vueltas de alambre en la bobina <output data-o="n">100</output><input type="range" min="50" max="400" step="10" value="100" data-k="n"></label>' +
      '<label class="sm-check"><input type="checkbox" data-k="b"> Imán más fuerte</label>' +
      '<div class="sm-medidor"><span>Voltaje</span><b data-o="volt">0 V</b><i><em></em><u></u></i><small>El bombillo pide entre ' + meta[0] + ' y ' + meta[1] + ' V</small></div></div>';
    c.appendChild(box);
    var giro = box.querySelector('.g-giro'), halo = box.querySelector('.halo'), vidrio = box.querySelector('.b-vidrio');
    var barra = box.querySelector('.sm-medidor em'), banda = box.querySelector('.sm-medidor u');
    banda.style.left = (meta[0] / 250 * 100) + '%'; banda.style.width = ((meta[1] - meta[0]) / 250 * 100) + '%';
    var ang = 0, enMeta = 0, ganado = false, quemado = false, ultimo = performance.now();
    function val(k) { var i = box.querySelector('[data-k="' + k + '"]'); return i.type === 'checkbox' ? (i.checked ? 1 : 0) : +i.value; }
    function voltaje() { return val('v') * val('n') * (val('b') ? 0.045 : 0.022); }
    box.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', function () { box.querySelector('[data-o="v"]').textContent = val('v'); box.querySelector('[data-o="n"]').textContent = val('n'); }); });
    function cuadro(t) {
      var dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
      var v = voltaje();
      ang += val('v') * 360 * dt * 0.08; giro.setAttribute('transform', 'rotate(' + ang + ' 110 110)');
      box.querySelector('[data-o="volt"]').textContent = num(v, 0) + ' V';
      barra.style.width = Math.min(100, v / 250 * 100) + '%';
      var brillo = Math.min(1, v / meta[1]);
      halo.style.opacity = brillo; vidrio.style.fill = 'rgba(255,' + Math.round(214 + 30 * brillo) + ',' + Math.round(120 * brillo) + ',' + (0.25 + 0.75 * brillo) + ')';
      if (v > 200 && !quemado) { quemado = true; api.estado('¡Se quemó! Demasiado voltaje para este bombillo. Baje la velocidad o las vueltas.', 'mal'); box.classList.add('quemado'); setTimeout(function () { quemado = false; box.classList.remove('quemado'); }, 1800); }
      if (v >= meta[0] && v <= meta[1]) {
        enMeta += dt;
        if (!ganado) api.estado('Bombillo encendido a su brillo justo. Manténgalo ' + Math.max(0, Math.ceil(3 - enMeta)) + ' s…', 'bien');
        if (enMeta >= 3 && !ganado) { ganado = true; api.ganar(0, '¡Prendió el bombillo!', d.final); }
      } else enMeta = 0;
      if (document.body.contains(box)) requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  });

  /* ---------- 3. Reacción en cadena ---------- */
  A.juego('reaccion', function (c, d, api) {
    var box = h('div', 'sm-reac');
    box.innerHTML = '<canvas width="640" height="400" aria-label="Simulación de reacción en cadena: puntos ocres son núcleos de uranio 235, grises de uranio 238 y los neutrones son puntos azules"></canvas>' +
      '<p class="sm-reac-nota">En un reactor hay muchísimos más núcleos de los que caben en la pantalla: por eso entra combustible nuevo por la derecha. Un núcleo partido no vuelve: deja dos fragmentos.</p>' +
      '<div class="sm-reac-panel"><div class="sm-indic"><span>Neutrones</span><b data-o="n">0</b></div><div class="sm-indic"><span>Fisiones</span><b data-o="f">0</b></div><div class="sm-indic estado-reac"><span>La reacción</span><b data-o="e">quieta</b></div></div>' +
      '<div class="sm-mandos dos">' +
      '<label>Uranio 235 en el combustible <output data-o="u">4</output> %<input type="range" min="1" max="20" value="4" data-k="u"></label>' +
      '<label>Barras de control metidas <output data-o="b">50</output> %<input type="range" min="0" max="100" value="50" data-k="b"></label></div>' +
      '<div class="acciones"><button class="boton" type="button" data-a="disparo">Lanzar un neutrón</button> <button class="boton claro" type="button" data-a="reinicio">Reiniciar</button></div>' +
      '<ol class="sm-retos"></ol>';
    c.appendChild(box);
    var cv = box.querySelector('canvas'), cx = cv.getContext('2d'), W = 640, H = 400;
    var retos = d.retos || [
      { k: 'apaga', t: 'Logre que la reacción se apague sola (subcrítica).' },
      { k: 'crece', t: 'Logre que la reacción crezca sin control (supercrítica). Tranquilo: es una simulación.' },
      { k: 'estable', t: 'Mantenga la reacción estable (crítica) durante 8 segundos, entre 20 y 120 neutrones.' }];
    var hechos = {}, ol = box.querySelector('.sm-retos');
    retos.forEach(function (x) { ol.appendChild(h('li', '', x.t)).dataset.k = x.k; });
    var nuc = [], neu = [], flash = [], fis = 0, tEst = 0, picos = 0, ultimo = performance.now(), vivo = false;
    function val(k) { return +box.querySelector('[data-k="' + k + '"]').value; }
    /* Un núcleo partido no se rearma: deja dos fragmentos que se apagan. El combustible nuevo entra por la derecha
       (en un reactor hay muchísimos más núcleos de los que caben en la pantalla). */
    var PASO = 26, FLUJO = 70, avance = 0;
    function columna(x) { var u = val('u') / 100; for (var y = 22; y < H; y += PASO) nuc.push({ x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6, f: Math.random() < u * 3.2 ? 1 : 0, t: 0 }); }
    function poblar() { nuc = []; avance = 0; for (var x = 22; x < W + PASO; x += PASO) columna(x); }
    function lanzar(x, y) { var a = Math.random() * Math.PI * 2; neu.push({ x: x, y: y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, vida: 0 }); }
    box.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', function () { box.querySelector('[data-o="u"]').textContent = val('u'); box.querySelector('[data-o="b"]').textContent = val('b');  }); });
    box.querySelector('[data-a="disparo"]').addEventListener('click', function () { for (var i = 0; i < 3; i++) lanzar(W / 2, H / 2); vivo = true; picos = 0; });
    box.querySelector('[data-a="reinicio"]').addEventListener('click', function () { neu = []; fis = 0; tEst = 0; vivo = false; poblar(); });
    function reto(k) {
      if (hechos[k]) return; hechos[k] = 1;
      var li = ol.querySelector('[data-k="' + k + '"]'); if (li) li.classList.add('hecho');
      var x = retos.filter(function (r) { return r.k === k; })[0];
      api.estado('Reto cumplido: ' + x.t, 'bien');
      if (Object.keys(hechos).length === retos.length) api.ganar(0, '¡Domina la reacción en cadena!', d.final);
    }
    function cuadro(t) {
      var dt = Math.min(0.04, (t - ultimo) / 1000); ultimo = t;
      var absor = val('b') / 100 * 0.9, nuevos = [];
      for (var i = neu.length - 1; i >= 0; i--) {
        var n = neu[i]; n.x += n.vx * dt; n.y += n.vy * dt; n.vida += dt;
        if (n.x < 0 || n.y < 0 || n.x > W || n.y > H) { neu.splice(i, 1); continue; }
        if (Math.random() < absor * dt * 1.6) { neu.splice(i, 1); continue; }
        for (var j = 0; j < nuc.length; j++) {
          var m = nuc[j]; if (!m.f) continue;
          if (Math.abs(m.x - n.x) < 8 && Math.abs(m.y - n.y) < 8) {
            m.f = 0; m.t = 4; m.a = Math.random() * 6.3; fis++; flash.push({ x: m.x, y: m.y, r: 4 });
            var k = Math.random() < 0.5 ? 2 : 3; for (var q = 0; q < k; q++) nuevos.push([m.x, m.y]);
            neu.splice(i, 1); break;
          }
        }
      }
      nuevos.forEach(function (p) { if (neu.length < 600) lanzar(p[0], p[1]); });
      nuc.forEach(function (m) { m.x -= FLUJO * dt; if (m.t) { m.t -= dt; if (m.t <= 0) { m.t = 0; m.fuera = 1; } } });
      nuc = nuc.filter(function (m) { return m.x > -8 && !m.fuera; });
      avance += FLUJO * dt; if (avance >= PASO) { avance -= PASO; columna(W + PASO - avance); }
      /* dibujo */
      var AT = !!document.querySelector('.atlas');
      if (AT) cx.clearRect(0, 0, W, H); else { cx.fillStyle = '#0B1530'; cx.fillRect(0, 0, W, H); }
      nuc.forEach(function (m) {
        if (m.t) { /* dos fragmentos que se separan y se apagan */
          var k = 1 - m.t / 4, d = 3 + 5 * Math.min(1, k * 3), ox = Math.cos(m.a) * d, oy = Math.sin(m.a) * d;
          cx.fillStyle = AT ? 'rgba(122,96,64,' + (m.t / 4 * 0.9) + ')' : 'rgba(244,195,77,' + (m.t / 4 * 0.8) + ')';
          cx.beginPath(); cx.arc(m.x + ox, m.y + oy, 3.4, 0, 6.3); cx.fill();
          cx.beginPath(); cx.arc(m.x - ox, m.y - oy, 2.8, 0, 6.3); cx.fill();
          return;
        }
        cx.beginPath(); cx.arc(m.x, m.y, m.f ? 6 : 4.5, 0, 6.3);
        cx.fillStyle = m.f ? (AT ? '#C9A86A' : '#F2A33A') : (AT ? '#A79E8E' : '#6B7393'); cx.fill();
        if (AT) { cx.lineWidth = 1; cx.strokeStyle = '#3B2A1A'; cx.stroke(); }
      });
      var nb = val('b'); cx.fillStyle = AT ? 'rgba(59,42,26,.55)' : 'rgba(200,210,235,.85)';
      for (var bx = 1; bx <= 4; bx++) cx.fillRect(bx * W / 5 - 5, 0, 10, H * nb / 100);
      neu.forEach(function (n) { cx.beginPath(); cx.arc(n.x, n.y, AT ? 3 : 2.6, 0, 6.3); cx.fillStyle = AT ? '#1C8FD8' : '#6FD3FF'; cx.fill(); });
      for (var f = flash.length - 1; f >= 0; f--) { var fl = flash[f]; fl.r += 90 * dt; cx.beginPath(); cx.arc(fl.x, fl.y, fl.r, 0, 6.3); cx.strokeStyle = (AT ? 'rgba(28,143,216,' : 'rgba(111,211,255,') + Math.max(0, 1 - fl.r / 30) + ')'; cx.lineWidth = 2; cx.stroke(); if (fl.r > 30) flash.splice(f, 1); }
      /* estado */
      var N = neu.length, e = 'quieta';
      if (vivo) {
        if (N === 0) { e = 'se apagó'; vivo = false; if (fis > 0) reto('apaga'); }
        else if (N > 200) { e = 'crece sin control'; picos++; if (picos > 20) reto('crece'); }
        else if (N >= 20 && N <= 120) { e = 'estable'; tEst += dt; if (tEst >= 8) reto('estable'); }
        else { e = N < 20 ? 'débil' : 'creciendo'; tEst = Math.max(0, tEst - dt * 2); }
      }
      box.querySelector('[data-o="n"]').textContent = N; box.querySelector('[data-o="f"]').textContent = fis; box.querySelector('[data-o="e"]').textContent = e;
      box.querySelector('.estado-reac').dataset.e = e;
      if (document.body.contains(box)) requestAnimationFrame(cuadro);
    }
    poblar(); requestAnimationFrame(cuadro);
  });

  /* ---------- 4. Dosímetro personal ---------- */
  A.juego('dosimetro', function (c, d, api) {
    var box = h('div', 'sm-dosis');
    var lista = h('div', 'sm-dosis-lista');
    d.fuentes.forEach(function (f, i) {
      var fila = h('div', 'sm-fuente' + (f.fija ? ' fija' : ''));
      fila.innerHTML = (f.ico ? '<img src="' + f.ico + '" alt="">' : '<span></span>') + '<div><b>' + f.t + '</b><small>' + num(f.mSv * 1000, 2) + ' microsieverts ' + f.unidad + '</small></div>' +
        (f.fija ? '<span class="sm-fijo">Siempre</span>' : '<div class="sm-paso"><button type="button" aria-label="Menos">−</button><output>0</output><button type="button" aria-label="Más">+</button></div>');
      if (!f.fija) {
        var o = fila.querySelector('output'), bs = fila.querySelectorAll('button');
        bs[0].addEventListener('click', function () { f.c = Math.max(0, (f.c || 0) - 1); o.textContent = f.c; pintar(); });
        bs[1].addEventListener('click', function () { f.c = Math.min(f.max || 50, (f.c || 0) + 1); o.textContent = f.c; tocados[i] = 1; pintar(); });
      }
      lista.appendChild(fila);
    });
    var tablero = h('div', 'sm-dosis-tablero', '<p class="sm-rotulo">Su dosis en un año</p><div class="dato" data-o="tot">0</div><p class="nota">milisieverts (mSv)</p><div class="sm-regla"></div>');
    box.appendChild(lista); box.appendChild(tablero); c.appendChild(box);
    var tocados = {}, ganado = false;
    var marcas = d.marcas || [[1, 'Límite extra para el público'], [2.4, 'Fondo natural promedio del mundo'], [20, 'Límite anual para trabajadores'], [100, 'Desde aquí se miden efectos en estudios'], [1000, 'Efectos inmediatos (enfermedad por radiación)']];
    var regla = tablero.querySelector('.sm-regla');
    function pos(v) { return Math.max(0, Math.min(100, (Math.log10(Math.max(v, 0.01)) + 2) / 5 * 100)); }
    marcas.forEach(function (m) { var e = h('span', 'sm-marca', '<i></i><small>' + num(m[0]) + ' mSv · ' + m[1] + '</small>'); e.style.bottom = pos(m[0]) + '%'; regla.appendChild(e); });
    var aguja = h('b', 'sm-aguja'); regla.appendChild(aguja);
    function pintar() {
      var t = 0; d.fuentes.forEach(function (f) { t += f.mSv * (f.fija ? 1 : (f.c || 0)); });
      tablero.querySelector('[data-o="tot"]').textContent = num(t, 2);
      aguja.style.bottom = pos(t) + '%';
      if (!ganado && Object.keys(tocados).length >= (d.minimo || 4)) { ganado = true; api.ganar(0, '¡Ya sabe leer su dosis!', d.final); }
    }
    pintar();
  });

  /* ---------- 5. Blindaje: qué barrera detiene cada radiación ---------- */
  A.juego('blindaje', function (c, d, api) {
    var barreras = d.barreras, rondas = barajar(d.rondas), r = 0, errores = 0;
    var box = h('div', 'sm-blin'); c.appendChild(box);
    function ronda() {
      var R = rondas[r]; box.innerHTML = '';
      box.appendChild(h('p', 'sm-rotulo', 'Ronda ' + (r + 1) + ' de ' + rondas.length + ' · Radiación ' + R.t));
      box.appendChild(h('p', '', R.q));
      var pista = h('div', 'sm-blin-pista'); pista.innerHTML = '<span class="sm-fuente-r">' + R.s + '</span><span class="sm-haz" style="--c:' + R.c + '"></span>';
      box.appendChild(pista);
      var ops = h('div', 'sm-mazo');
      barreras.forEach(function (b, i) {
        var bt = h('button', 'sm-carta', (b.ico ? '<img src="' + b.ico + '" alt="">' : '') + '<span>' + b.t + '</span>'); bt.type = 'button';
        bt.addEventListener('click', function () {
          if (i === R.ok) {
            pista.classList.add('frena'); pista.style.setProperty('--x', (25 + i * 18) + '%');
            ops.querySelectorAll('button').forEach(function (z) { z.disabled = true; });
            box.appendChild(tbit('T-bit', R.por));
            var s = h('button', 'boton', r + 1 < rondas.length ? 'Siguiente' : 'Terminar'); s.type = 'button';
            s.addEventListener('click', function () { r++; if (r < rondas.length) ronda(); else { box.innerHTML = ''; box.appendChild(tbit('T-bit', d.final)); api.ganar(errores > (d.tolerancia || 1) ? 1 : 0, '¡Blindaje perfecto!', d.final); } });
            box.appendChild(s);
          } else { errores++; bt.classList.remove('sacude'); void bt.offsetWidth; bt.classList.add('sacude'); api.estado(i < R.ok ? 'Esa barrera se queda corta: la radiación la atraviesa.' : 'Esa sí la frena, pero es más de lo necesario. Busque la barrera mínima.', 'mal'); }
        });
        ops.appendChild(bt);
      });
      box.appendChild(ops);
    }
    ronda();
  });

  /* ---------- 6. Sala de control de un reactor ---------- */
  A.juego('reactor', function (c, d, api) {
    var box = h('div', 'sm-sala');
    box.innerHTML =
      '<div class="sm-sala-pantalla">' +
      '<div class="sm-gauge" data-g="p"><span>Potencia</span><b>0 %</b><i><em></em><u></u></i><small>Demanda de la red: <strong data-o="dem">0 %</strong></small></div>' +
      '<div class="sm-gauge" data-g="t"><span>Temperatura del agua</span><b>290 °C</b><i><em></em><u class="lim"></u></i><small>Límite de operación: 330 °C</small></div>' +
      '<div class="sm-gauge" data-g="r"><span>Tiempo en la meta</span><b>0 s</b><i><em></em></i><small>Meta: <strong>' + (d.meta || 30) + ' s</strong> siguiendo la demanda</small></div>' +
      '<canvas width="600" height="140" aria-label="Gráfica de potencia y demanda en el tiempo"></canvas><p class="sm-leyenda"><span class="l-pot">Potencia del reactor</span><span class="l-dem">Demanda de la red</span></p></div>' +
      '<div class="sm-mandos dos"><label>Barras de control metidas <output data-o="b">90</output> %<input type="range" min="0" max="100" value="90" data-k="b"></label>' +
      '<label class="sm-check"><input type="checkbox" data-k="bomba" checked> Bombas de refrigeración encendidas</label></div>' +
      '<div class="acciones"><button class="boton" type="button" data-a="inicio">Arrancar turno</button> <button class="boton coral" type="button" data-a="scram">Apagado de emergencia</button></div>' +
      '<div class="sm-alarma" hidden></div>';
    c.appendChild(box);
    var cv = box.querySelector('canvas'), cx = cv.getContext('2d');
    var P = 0, T = 290, enMeta = 0, alarmas = 0, corriendo = false, scram = false, t0 = 0, hist = [], ultimo = 0, fallo = false, ganado = false;
    var guion = d.demanda || [[0, 50], [15, 80], [35, 100], [55, 70], [75, 90]];
    function dem(s) { var v = guion[0][1]; guion.forEach(function (g) { if (s >= g[0]) v = g[1]; }); return v; }
    function val(k) { var i = box.querySelector('[data-k="' + k + '"]'); return i.type === 'checkbox' ? i.checked : +i.value; }
    box.querySelector('[data-k="b"]').addEventListener('input', function () { box.querySelector('[data-o="b"]').textContent = val('b'); });
    function alarma(txt) { var a = box.querySelector('.sm-alarma'); a.hidden = false; a.textContent = txt; }
    box.querySelector('[data-a="inicio"]').addEventListener('click', function () { P = 5; T = 290; enMeta = 0; alarmas = 0; scram = false; fallo = false; hist = []; corriendo = true; t0 = performance.now(); ultimo = t0; box.querySelector('.sm-alarma').hidden = true; api.estado('Turno en marcha. Saque barras despacio para subir la potencia.', ''); requestAnimationFrame(cuadro); });
    box.querySelector('[data-a="scram"]').addEventListener('click', function () {
      scram = true; var b = box.querySelector('[data-k="b"]'); b.value = 100; box.querySelector('[data-o="b"]').textContent = 100;
      if (corriendo && fallo) { api.estado('Bien hecho: ante la falla, las barras caen solas por gravedad y la reacción se detiene. El calor que queda se saca con circulación natural.', 'bien'); fin(true); }
    });
    function fin(ok) {
      corriendo = false;
      if (ok && !ganado && enMeta >= (d.meta || 30)) { ganado = true; api.ganar(alarmas, '¡Turno completo y seguro!', d.final); }
      else if (ok && enMeta < (d.meta || 30)) api.estado('Apagó a tiempo, pero le faltó tiempo siguiendo la demanda. Inténtelo de nuevo.', 'mal');
    }
    function cuadro(t) {
      if (!corriendo) return;
      var dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t; var s = (t - t0) / 1000;
      if (s > (d.falla || 85) && !fallo) { fallo = true; box.querySelector('[data-k="bomba"]').checked = false; alarma('Falla: se apagaron las bombas de refrigeración. Pulse «Apagado de emergencia».'); }
      var rod = scram ? 100 : val('b');
      var rho = (60 - rod) / 100 * 0.9 - (T - 290) * 0.012;            /* realimentación por temperatura: si se calienta, la reacción baja sola */
      P += P * rho * dt * 1.4 + (rod < 98 ? 0.02 : 0);                    /* los neutrones retardados hacen que cambie despacio */
      if (scram) P *= Math.exp(-dt * 1.2);
      P = Math.max(0, Math.min(140, P));
      var enfr = val('bomba') ? 1 : 0.18;
      T += (P * 0.44 - (T - 280) * 1.1 * enfr) * dt * 0.6; T = Math.max(275, T);
      if (T > 330) { if (!box._al) { alarmas++; box._al = 1; } alarma('Temperatura alta: meta más barras.'); } else if (!fallo) { box._al = 0; box.querySelector('.sm-alarma').hidden = true; }
      var D = dem(s);
      if (!fallo && Math.abs(P - D) <= 8 && T <= 330) enMeta += dt;
      hist.push([s, P, D]); if (hist.length > 600) hist.shift();
      var g = function (k, txt, pct, lim) { var e = box.querySelector('[data-g="' + k + '"]'); e.querySelector('b').textContent = txt; e.querySelector('em').style.width = Math.min(100, pct) + '%'; if (lim != null) e.querySelector('u').style.left = lim + '%'; };
      g('p', num(P, 0) + ' %', P / 1.4, D / 1.4); box.querySelector('[data-o="dem"]').textContent = D + ' %';
      g('t', num(T, 0) + ' °C', (T - 270) / 90 * 100, (330 - 270) / 90 * 100);
      g('r', num(enMeta, 0) + ' s', enMeta / (d.meta || 30) * 100);
      var AT = !!document.querySelector('.atlas'); cx.clearRect(0, 0, 600, 140); if (!AT) { cx.fillStyle = '#0B1530'; cx.fillRect(0, 0, 600, 140); }
      var x0 = hist[0][0], span = Math.max(20, s - x0);
      (AT ? ['#6B5236', '#1C8FD8'] : ['#F4C34D', '#6FD3FF']).forEach(function (col, idx) { cx.beginPath(); hist.forEach(function (p, i) { var x = (p[0] - x0) / span * 600, y = 135 - p[idx === 0 ? 2 : 1] / 140 * 130; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); }); cx.strokeStyle = col; cx.lineWidth = idx ? 2.5 : 1.5; cx.setLineDash(idx ? [] : [6, 5]); cx.stroke(); });
      cx.setLineDash([]);
      if (scram && P < 1 && !fallo) { fin(true); return; }
      if (s > 120) { fin(enMeta >= (d.meta || 30)); return; }
      requestAnimationFrame(cuadro);
    }
  });

  /* ---------- 7. Equivalencia de una pastilla de uranio ---------- */
  A.juego('equivalencia', function (c, d, api) {
    var box = h('div', 'sm-equi');
    box.innerHTML = '<label>Pastillas de uranio <output data-o="n">1</output><input type="range" min="1" max="100" value="1" data-k="n"></label>' +
      '<div class="rejilla tres sm-equi-r">' + d.equiv.map(function (e) { return '<div class="lamina"><img class="ico" src="' + e.ico + '" alt=""><p class="sm-rotulo">' + e.t + '</p><div class="dato" data-v="' + e.v + '" data-d="' + (e.d || 0) + '">' + num(e.v, e.d || 0) + '<small> ' + e.u + '</small></div></div>'; }).join('') + '</div>' +
      '<p class="cifra-fuente">' + d.fuente + '</p>';
    c.appendChild(box);
    var mov = 0;
    box.querySelector('input').addEventListener('input', function (ev) {
      var n = +ev.target.value; box.querySelector('[data-o="n"]').textContent = n;
      box.querySelectorAll('.dato[data-v]').forEach(function (e) { var u = e.querySelector('small').outerHTML; e.innerHTML = num(+e.dataset.v * n, +e.dataset.d) + u; });
      if (++mov === 8) api.ganar(0, 'Ya tiene la escala', d.final);
    });
  });

  /* ---------- 8. Diseñe la matriz eléctrica de 2040 ---------- */
  A.juego('matriz2040', function (c, d, api) {
    var F = d.fuentes, box = h('div', 'sm-matriz');
    box.innerHTML = '<div class="sm-mandos">' + F.map(function (f, i) { return '<label style="--c:' + f.c + '"><span class="sm-sw"></span>' + f.t + ' <output data-o="' + i + '">' + f.ini + '</output><input type="range" min="0" max="100" value="' + f.ini + '" data-i="' + i + '"></label>'; }).join('') + '</div>' +
      '<div class="sm-matriz-res"><div class="sm-torta" aria-hidden="true"></div><p class="nota" data-o="suma"></p>' +
      '<div class="sm-indic"><span>CO₂ por kilovatio-hora</span><b data-o="co2"></b><small>Meta: menos de ' + d.metaCO2 + ' g</small></div>' +
      '<div class="sm-indic"><span>Energía firme en un año de El Niño</span><b data-o="firme"></b><small>Meta: ' + d.metaFirme + ' % o más</small></div>' +
      '<div class="sm-indic"><span>Muertes por cada TWh (contaminación y accidentes)</span><b data-o="m"></b><small>Solo para comparar</small></div></div>';
    c.appendChild(box);
    var ganado = false;
    function pintar() {
      var v = F.map(function (f, i) { return +box.querySelector('[data-i="' + i + '"]').value; }), S = v.reduce(function (a, b) { return a + b; }, 0) || 1;
      var co2 = 0, firme = 0, m = 0, ac = 0, grad = [];
      F.forEach(function (f, i) { var p = v[i] / S; co2 += p * f.co2; firme += p * f.firme; m += p * f.m; grad.push(f.c + ' ' + (ac * 100) + '% ' + ((ac + p) * 100) + '%'); ac += p; box.querySelector('[data-o="' + i + '"]').textContent = Math.round(p * 100) + ' %'; });
      box.querySelector('.sm-torta').style.background = 'conic-gradient(' + grad.join(',') + ')';
      box.querySelector('[data-o="co2"]').textContent = num(co2, 0) + ' g';
      box.querySelector('[data-o="firme"]').textContent = num(firme * 100, 0) + ' %';
      box.querySelector('[data-o="m"]').textContent = num(m, 2);
      box.querySelector('[data-o="suma"]').textContent = 'Las barras se reparten en proporción: siempre suman 100 %.';
      var ok1 = co2 < d.metaCO2, ok2 = firme * 100 >= d.metaFirme;
      box.querySelector('[data-o="co2"]').parentNode.classList.toggle('ok', ok1);
      box.querySelector('[data-o="firme"]').parentNode.classList.toggle('ok', ok2);
      if (ok1 && ok2 && !ganado) { ganado = true; api.ganar(0, '¡Matriz limpia y firme!', d.final); }
    }
    box.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', pintar); });
    pintar();
  });
})();
