/* AFDEcourse_001 · Juegos del curso (TvetLABS)
   Todos se juegan con el dedo (tocar) y con teclado. Se gana o "todavía no": nunca se pierde. */
(function () {
  'use strict';
  var A = window.AFDE;
  function h(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function barajar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* Piezas táctiles compartidas: el dado 3D que se toca para lanzarlo y la ruleta que se toca para girar. */
  var css = '.dd-zona{display:flex;flex-direction:column;align-items:center;gap:4px;margin-top:40px}' +
    '.dd-tip{margin:6px 0 0;text-align:center;font-weight:400;font-size:14px;color:var(--tinta);opacity:.75}' +
    '.dd{appearance:none;border:0;background:none;padding:0;width:96px;height:96px;perspective:900px;margin:8px 0 26px;cursor:pointer;-webkit-tap-highlight-color:transparent;position:relative}' +
    '.dd:focus-visible{outline:3px solid var(--oro);outline-offset:6px;border-radius:22px}' +
    '.dd::after{content:"";position:absolute;left:14%;right:14%;bottom:-12px;height:12px;border-radius:50%;background:rgba(32,39,73,.18);transition:transform .5s}' +
    '.dd.rueda::after{transform:scale(.7)}' +
    '.dd-cubo{width:100%;height:100%;position:relative;transform-style:preserve-3d;transition:transform 1.15s cubic-bezier(.18,.9,.25,1.05);transform:rotateX(-18deg) rotateY(24deg)}' +
    '.dd.rueda .dd-cubo{animation:dd-salto 1.15s cubic-bezier(.3,.6,.3,1)}' +
    '@keyframes dd-salto{0%{translate:0 0}35%{translate:0 -32px}70%{translate:0 0}85%{translate:0 -8px}100%{translate:0 0}}' +
    '.dd-cara{position:absolute;inset:0;background:url(assets/arte/juegos/dado.svg) 0 0/600% 100% no-repeat;border-radius:16px;backface-visibility:hidden}.dd-cara[data-v="2"]{background-position:20% 0}.dd-cara[data-v="3"]{background-position:40% 0}.dd-cara[data-v="4"]{background-position:60% 0}.dd-cara[data-v="5"]{background-position:80% 0}.dd-cara[data-v="6"]{background-position:100% 0}.dd-cara.lado{filter:brightness(.9)}.dd-nucleo{position:absolute;inset:3px;background:#E7D7B8;border-radius:12px}' +
    '' +
        '@media(prefers-reduced-motion:reduce){.dd-cubo{transition-duration:.01s}.dd.rueda .dd-cubo{animation:none}}' +
    '.rueda-toque{appearance:none;border:0;background:none;padding:0;display:block;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;border-radius:50%}' +
    '.rueda-toque:focus-visible{outline:3px solid var(--oro);outline-offset:6px}.rueda-toque:disabled{cursor:default}' +
    '.rueda-toque:not(:disabled):hover svg{filter:drop-shadow(0 4px 0 rgba(32,39,73,.25))}' +
    '.rt-centro{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:23%;aspect-ratio:1;border-radius:50%;background:var(--oro-claro,#F4C34D);border:3px solid var(--tinta);display:grid;place-items:center;font-weight:400;font-size:clamp(10px,3vw,13px);line-height:1;font-family:inherit;color:var(--tinta);box-shadow:0 3px 0 var(--tinta);animation:rt-pulso 1.6s ease-in-out infinite;pointer-events:none}' +
    '.rueda-toque.girando{cursor:grabbing}.rueda-toque.girando .rt-centro,.rueda-toque:disabled .rt-centro{animation:none}.rueda-toque:disabled .rt-centro{filter:grayscale(1)}@keyframes rt-pulso{50%{transform:translate(-50%,-50%) scale(1.08)}}';
  var est = document.createElement('style'); est.textContent = css; document.head.appendChild(est);

  var PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  // Cara de cada número y el giro que la deja al frente (después de las vueltas completas).
  var CARAS = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 2: 'rotateY(90deg)', 5: 'rotateY(-90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)' };
  var VER = { 1: [0, 0], 6: [0, 180], 2: [0, -90], 5: [0, 90], 3: [-90, 0], 4: [90, 0] };
  function dado() {
    var b = h('button', { class: 'dd', type: 'button', 'aria-label': 'Lanzar el dado' }), cubo = h('div', { class: 'dd-cubo' });
    [1, 2, 3, 4, 5, 6].forEach(function (v) {
      var cara = h('div', { class: 'dd-cara', 'data-v': String(v) });
      cara.style.transform = CARAS[v] + ' translateZ(48px)'; cubo.appendChild(cara);
    });
    ['rotateY(0deg)', 'rotateY(90deg)', 'rotateX(90deg)'].forEach(function (r) { var n = h('div', { class: 'dd-nucleo' }); n.style.transform = r; cubo.appendChild(n); });
    b.appendChild(cubo);
    var vueltas = 0;
    b.lanzar = function (v, listo) {
      vueltas++; b.classList.remove('rueda'); void b.offsetWidth; b.classList.add('rueda');
      var x = VER[v][0] + 720 * vueltas + (vueltas % 2 ? 360 : 0), y = VER[v][1] + 720 * vueltas;
      cubo.style.transform = 'rotateX(-14deg) rotateY(18deg) rotateX(' + x + 'deg) rotateY(' + y + 'deg)';
      b.setAttribute('aria-label', 'Dado: salió ' + v + '. Toque para lanzar otra vez');
      setTimeout(function () { b.classList.remove('rueda'); if (listo) listo(v); }, 1200);
    };
    return b;
  }
  /* Ruleta que se gira con el dedo: se arrastra y se suelta, y sigue girando según el impulso hasta frenar.
     Un toque sin arrastrar (o Enter) también la lanza. alParar(k) recibe la casilla que quedó bajo la flecha. */
  function rueda(btn, svg, n, alParar, alMover, roce) {
    roce = roce || 0.9955;
    var ang = 0, vel = 0, drag = null, muestras = [], girando = false;
    svg.style.transition = 'none'; btn.style.touchAction = 'none';
    function poner() { svg.style.transform = 'rotate(' + ang + 'deg)'; if (alMover) alMover(ang, girando); }
    function anguloDe(e) { var r = btn.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
    function lanzar(v) {
      girando = true; btn.classList.add('girando'); vel = Math.max(-2.6, Math.min(2.6, v)); var t0 = performance.now();
      if (Math.abs(vel) < 0.55) vel = vel < 0 ? -0.55 : 0.55;
      (function cuadro(t) {
        var dt = Math.min(40, t - t0); t0 = t; ang += vel * dt; vel *= Math.pow(roce, dt); poner();
        if (Math.abs(vel) > 0.012) return requestAnimationFrame(cuadro);
        girando = false; btn.classList.remove('girando');
        var arriba = ((360 - (ang % 360)) % 360 + 360) % 360, k = Math.floor(arriba / (360 / n)) % n;
        alParar(k);
      })(t0);
    }
    btn.addEventListener('pointerdown', function (e) {
      if (btn.disabled || girando) return; btn.setPointerCapture(e.pointerId);
      drag = { prev: anguloDe(e), movido: 0 }; muestras = [{ t: performance.now(), a: ang }];
    });
    btn.addEventListener('pointermove', function (e) {
      if (!drag) return; var a = anguloDe(e), d = a - drag.prev; if (d > 180) d -= 360; if (d < -180) d += 360;
      drag.prev = a; drag.movido += Math.abs(d); ang += d; poner();
      var t = performance.now(); muestras.push({ t: t, a: ang }); while (muestras.length > 2 && t - muestras[0].t > 90) muestras.shift();
    });
    function soltar() {
      if (!drag) return; var m = drag.movido; drag = null;
      if (m < 8) return lanzar(1.4 + Math.random() * 0.9);
      var p0 = muestras[0], p1 = muestras[muestras.length - 1], dt = Math.max(16, p1.t - p0.t);
      lanzar((p1.a - p0.a) / dt);
    }
    btn.addEventListener('pointerup', soltar); btn.addEventListener('pointercancel', soltar);
    btn.addEventListener('click', function (e) { if (e.detail === 0 && !btn.disabled && !girando) lanzar(1.4 + Math.random() * 0.9); });
    return { girando: function () { return girando; } };
  }
  /* Portada táctil: el tablero mismo se toca para empezar (sin botón «Empezar»). Devuelve mostrar(texto)
     para volver a ponerla al terminar. */
  var cssP = '.pt.pt{position:absolute!important;inset:0!important;left:0!important;right:0!important;bottom:0!important;top:0!important;height:auto!important;box-shadow:none!important;transition:none!important;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;border:0;padding:12px;width:100%;cursor:pointer;background:rgba(255,248,236,.3)!important;border-radius:inherit!important;font:inherit!important;border:0!important;color:var(--tinta);-webkit-tap-highlight-color:transparent}' +
    '.pt:focus-visible{outline:3px solid var(--oro);outline-offset:-6px}.pt-disco{position:relative;width:86px;height:86px;border-radius:50%;background:var(--oro-claro,#F4C34D);border:3px solid var(--tinta);box-shadow:0 5px 0 var(--tinta);animation:pt-late 1.5s ease-in-out infinite}' +
    '.pt-disco::before{content:"";position:absolute;left:36%;top:27%;border-left:30px solid var(--tinta);border-top:19px solid transparent;border-bottom:19px solid transparent}' +
    '.pt-disco::after{content:"";position:absolute;inset:-12px;border-radius:50%;border:3px solid var(--oro-claro,#F4C34D);animation:pt-onda 1.5s ease-out infinite}' +
    '.pt-t{font-weight:400;font-size:17px;background:#fff;border:2.5px solid var(--tinta);border-radius:99px;padding:6px 16px;box-shadow:0 3px 0 var(--tinta)}' +
    '.pt .pt-fila{display:flex;align-items:flex-end;gap:12px;max-width:92%}.pt .pt-tb{width:62px;height:auto;flex:none}.pt .pt-t{position:relative;border-radius:18px;box-shadow:3px 3px 0 var(--tinta);padding:8px 14px 10px;text-align:left;line-height:1.3;margin-bottom:10px}' +
    '.pt .pt-t small{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#A8740E}.pt .pt-t::after{content:"";position:absolute;left:-10px;bottom:14px;width:16px;height:16px;background:#fff;border-left:2.5px solid var(--tinta);border-bottom:2.5px solid var(--tinta);transform:rotate(45deg) skew(8deg,8deg)}' +
    '.pt .pt-mano{display:block;width:70px;height:70px;background:url(assets/arte/juegos/gestos.svg) 0 0/300% 100% no-repeat;animation:pt-toca 1.2s ease-in-out infinite;filter:drop-shadow(2px 3px 0 rgba(32,39,73,.25))}@keyframes pt-toca{0%,100%{transform:translateY(0)}45%{transform:translateY(-12px) rotate(-6deg)}60%{transform:translateY(2px) scale(.94)}}' +
    '@keyframes pt-late{50%{transform:scale(1.07)}}@keyframes pt-onda{0%{opacity:.9;transform:scale(.85)}100%{opacity:0;transform:scale(1.35)}}' +
    '@media(prefers-reduced-motion:reduce){.pt-disco,.pt-disco::after,.pt .pt-mano{animation:none}}';
  var estP = document.createElement('style'); estP.textContent = cssP; document.head.appendChild(estP);
  function portada(tablero, texto, alEmpezar) {
    if (getComputedStyle(tablero).position === 'static') tablero.style.position = 'relative';
    var capa = null;
    function mostrar(t) {
      if (capa) capa.remove();
      capa = h('button', { class: 'pt', type: 'button', 'aria-label': t }, '<span class="pt-fila"><img class="pt-tb" src="assets/tbit/tbit-cabeza.svg" alt=""><span class="pt-t"><small>T-bit dice</small>' + t + '</span></span><i class="pt-mano"></i>');
      capa.addEventListener('click', function (e) { e.stopPropagation(); capa.remove(); capa = null; alEmpezar(); });
      tablero.appendChild(capa);
    }
    mostrar(texto || 'Toque para empezar');
    return mostrar;
  }
  A.util = { h: h, barajar: barajar, dado: dado, rueda: rueda, portada: portada };

  /* ===================== MEMORIA (parejas) =====================
     datos: { pares: [{ a: "texto o svg", b: "texto", tipoA, tipoB }], explica: {indice: "texto"} } */
  A.juego('memoria', function (cuerpo, d, api) {
    var css = h('style', null, '.mem{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;perspective:900px}@media(min-width:560px){.mem{grid-template-columns:repeat(4,1fr);gap:13px}}' +
      '.mem button{aspect-ratio:3/3.6;border:0;background:none;padding:0;cursor:pointer;position:relative;transform-style:preserve-3d;transition:transform .45s;touch-action:manipulation}' +
      '.mem button.vuelta,.mem button.hecha{transform:rotateY(180deg)}.mem .cara{position:absolute;inset:0;border:2.5px solid var(--tinta);border-radius:13px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;align-items:center;justify-content:center;padding:6px;text-align:center;font-weight:400;font-size:clamp(11px,3.2vw,15px);line-height:1.2}' +
      '.mem .dorso{background:var(--tinta);background-image:radial-gradient(circle at 50% 50%,var(--oro-claro) 0 18%,transparent 19%),repeating-linear-gradient(45deg,#0A2466 0 8px,var(--tinta) 8px 16px)}' +
      '.mem .frente{background:#fff;transform:rotateY(180deg);flex-direction:column;gap:4px}.mem .frente.g{background:var(--oro-suave)}.mem button.hecha .frente{background:var(--menta-suave)}.mem .frente svg{width:62%;height:auto}' +
      '.mem-pie{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:13px;font-weight:400}.mem-aprende{margin-top:13px;background:var(--menta-suave);border:2px solid var(--tinta);border-radius:13px;padding:8px 13px;min-height:48px}');
    cuerpo.appendChild(css);
    var cartas = [];
    d.pares.forEach(function (p, i) { cartas.push({ i: i, t: p.a, g: true }); cartas.push({ i: i, t: p.b, g: false }); });
    var malla = h('div', { class: 'mem' });
    var pie = h('div', { class: 'mem-pie' }, '<span>Parejas: <b data-p>0</b> de ' + d.pares.length + '</span><span>Intentos: <b data-i>0</b></span>');
    var aprende = h('div', { class: 'mem-aprende', 'aria-live': 'polite' }, 'Toque dos cartas para darles la vuelta.');
    var reiniciar = h('button', { class: 'boton claro', type: 'button' }, 'Barajar de nuevo');
    cuerpo.appendChild(malla); cuerpo.appendChild(pie); cuerpo.appendChild(aprende);
    var acc = h('div', { class: 'acciones' }); acc.appendChild(reiniciar); cuerpo.appendChild(acc);
    var abiertas = [], parejas = 0, intentos = 0, bloqueo = false, fallos = 0;
    function armar() {
      malla.innerHTML = ''; abiertas = []; parejas = 0; intentos = 0; fallos = 0; bloqueo = false;
      pie.querySelector('[data-p]').textContent = 0; pie.querySelector('[data-i]').textContent = 0;
      barajar(cartas).forEach(function (c) {
        var b = h('button', { type: 'button', 'aria-label': 'Carta boca abajo' }, '<span class="cara dorso"></span><span class="cara frente ' + (c.g ? 'g' : '') + '">' + c.t + '</span>');
        b._c = c;
        b.addEventListener('click', function () { voltear(b); });
        malla.appendChild(b);
      });
    }
    function voltear(b) {
      if (bloqueo || b.classList.contains('vuelta') || b.classList.contains('hecha')) return;
      b.classList.add('vuelta'); b.setAttribute('aria-label', b.textContent);
      abiertas.push(b);
      if (abiertas.length < 2) return;
      intentos++; pie.querySelector('[data-i]').textContent = intentos;
      var x = abiertas[0], y = abiertas[1];
      if (x._c.i === y._c.i && x._c.g !== y._c.g) {
        x.classList.add('hecha'); y.classList.add('hecha'); abiertas = [];
        parejas++; pie.querySelector('[data-p]').textContent = parejas;
        aprende.innerHTML = '¡Pareja! ' + (d.explica && d.explica[x._c.i] ? d.explica[x._c.i] : '');
        if (parejas === d.pares.length) {
          var limpio = intentos <= d.pares.length + (d.tolerancia || 4);
          setTimeout(function () { api.ganar(limpio ? 0 : 1, 'Memoria completa', d.final || 'Encontró todas las parejas.'); }, 600);
        }
      } else {
        bloqueo = true; fallos++;
        setTimeout(function () { x.classList.remove('vuelta'); y.classList.remove('vuelta'); x.setAttribute('aria-label', 'Carta boca abajo'); y.setAttribute('aria-label', 'Carta boca abajo'); abiertas = []; bloqueo = false; }, 900);
      }
    }
    reiniciar.addEventListener('click', armar);
    armar();
  });

  /* ===================== CRUCIGRAMA =====================
     datos: { filas, cols, palabras: [{ f, c, dir: "h"|"v", r: "RESPUESTA", pista }] } */
  A.juego('crucigrama', function (cuerpo, d, api) {
    var css = h('style', null, '.cru-wrap{display:grid;gap:21px}@media(min-width:900px){.cru-wrap{grid-template-columns:1.618fr 1fr;align-items:start}}' +
      '.cru{display:grid;gap:2px;margin:0 auto;width:100%;max-width:560px;user-select:none}.cru .cel{position:relative;aspect-ratio:1}.cru .cel.vacia{visibility:hidden}' +
      '.cru input{width:100%;height:100%;border:2px solid var(--tinta);border-radius:4px;text-align:center;font:400 clamp(12px,3.6vw,20px)/1 var(--fuente);text-transform:uppercase;padding:0;background:#fff;color:var(--tinta);caret-color:transparent}' +
      '.cru input:focus{outline:none;background:var(--oro-suave)}.cru input.en-palabra{background:var(--cielo-suave)}.cru input:focus.en-palabra{background:var(--oro-claro)}.cru input.bien{background:var(--menta-suave)}.cru input.mal{background:var(--coral-suave)}' +
      '.cru .num{position:absolute;top:1px;left:3px;font-size:clamp(7px,1.8vw,10px);font-weight:400;pointer-events:none;z-index:1}' +
      '.cru-pistas h4{margin:8px 0 4px}.cru-pistas ol{list-style:none;padding:0;margin:0}.cru-pistas li{padding:5px 8px;border-radius:8px;cursor:pointer;font-size:15px}.cru-pistas li.activa{background:var(--oro-suave)}.cru-pistas li.lista{text-decoration:line-through;opacity:.6}.cru-pistas b{display:inline-block;min-width:22px}' +
      '.cru-actual{position:sticky;top:60px;z-index:2;background:var(--tinta);color:#fff;border-radius:13px;padding:8px 13px;font-size:15px;margin-bottom:8px}');
    cuerpo.appendChild(css);
    var grid = [], i, j;
    for (i = 0; i < d.filas; i++) { grid.push([]); for (j = 0; j < d.cols; j++) grid[i].push(null); }
    var nums = {}, n = 0;
    var ordenadas = d.palabras.slice().sort(function (a, b) { return a.f - b.f || a.c - b.c; });
    ordenadas.forEach(function (p) {
      var k = p.f + ',' + p.c;
      if (!nums[k]) nums[k] = ++n;
      p.n = nums[k];
      for (var t = 0; t < p.r.length; t++) {
        var ff = p.f + (p.dir === 'v' ? t : 0), cc = p.c + (p.dir === 'h' ? t : 0);
        if (!grid[ff][cc]) grid[ff][cc] = { l: p.r[t], ps: [] };
        grid[ff][cc].ps.push(p);
      }
    });
    var wrap = h('div', { class: 'cru-wrap' });
    var izq = h('div');
    var actual = h('div', { class: 'cru-actual', 'aria-live': 'polite' }, 'Toque una casilla para empezar.');
    var tab = h('div', { class: 'cru', role: 'grid', 'aria-label': 'Crucigrama' });
    tab.style.gridTemplateColumns = 'repeat(' + d.cols + ',1fr)';
    var celdas = [];
    for (i = 0; i < d.filas; i++) {
      celdas.push([]);
      for (j = 0; j < d.cols; j++) {
        var g = grid[i][j];
        var cel = h('div', { class: 'cel' + (g ? '' : ' vacia') });
        if (g) {
          var inp = h('input', { maxlength: '1', inputmode: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Fila ' + (i + 1) + ', columna ' + (j + 1) });
          inp._f = i; inp._c = j; inp._g = g;
          cel.appendChild(inp);
          if (nums[i + ',' + j]) cel.appendChild(h('span', { class: 'num' }, nums[i + ',' + j]));
          celdas[i][j] = inp;
        }
        tab.appendChild(cel);
      }
    }
    izq.appendChild(actual); izq.appendChild(tab);
    var der = h('div', { class: 'cru-pistas' });
    var listas = { h: h('ol'), v: h('ol') };
    ordenadas.forEach(function (p) {
      var li = h('li', null, '<b>' + p.n + '</b> ' + p.pista + ' <span class="nota">(' + p.r.length + ')</span>');
      li.addEventListener('click', function () { dir = p.dir; enfocar(celdas[p.f][p.c], p); });
      p.li = li;
      listas[p.dir].appendChild(li);
    });
    der.appendChild(h('h4', null, 'Horizontales')); der.appendChild(listas.h);
    der.appendChild(h('h4', null, 'Verticales')); der.appendChild(listas.v);
    wrap.appendChild(izq); wrap.appendChild(der);
    cuerpo.appendChild(wrap);
    var acc = h('div', { class: 'acciones' });
    var bRev = h('button', { class: 'boton', type: 'button' }, 'Revisar');
    var bPista = h('button', { class: 'boton claro', type: 'button' }, 'Mostrar una letra');
    acc.appendChild(bRev); acc.appendChild(bPista); cuerpo.appendChild(acc);
    var dir = 'h', palabraActiva = null, ayudas = 0, revisiones = 0;
    function palabraDe(inp, dd) {
      var ps = inp._g.ps.filter(function (p) { return p.dir === dd; });
      return ps[0] || inp._g.ps[0];
    }
    function marcar(p) {
      tab.querySelectorAll('input.en-palabra').forEach(function (x) { x.classList.remove('en-palabra'); });
      ordenadas.forEach(function (q) { q.li.classList.remove('activa'); });
      if (!p) return;
      palabraActiva = p; dir = p.dir;
      for (var t = 0; t < p.r.length; t++) celdas[p.f + (p.dir === 'v' ? t : 0)][p.c + (p.dir === 'h' ? t : 0)].classList.add('en-palabra');
      p.li.classList.add('activa');
      actual.innerHTML = '<b>' + p.n + (p.dir === 'h' ? ' horizontal' : ' vertical') + ':</b> ' + p.pista;
    }
    function enfocar(inp, p) { marcar(p || palabraDe(inp, dir)); inp.focus(); }
    function siguiente(inp, paso) {
      var p = palabraActiva; if (!p) return;
      var t = p.dir === 'h' ? inp._c - p.c : inp._f - p.f;
      t += paso;
      if (t < 0 || t >= p.r.length) return;
      celdas[p.f + (p.dir === 'v' ? t : 0)][p.c + (p.dir === 'h' ? t : 0)].focus();
    }
    function completa(p) {
      for (var t = 0; t < p.r.length; t++) if ((celdas[p.f + (p.dir === 'v' ? t : 0)][p.c + (p.dir === 'h' ? t : 0)].value || '').toUpperCase() !== p.r[t]) return false;
      return true;
    }
    function actualizarListas() { ordenadas.forEach(function (p) { p.li.classList.toggle('lista', completa(p)); }); }
    tab.addEventListener('focusin', function (e) { if (e.target._g && (!palabraActiva || e.target._g.ps.indexOf(palabraActiva) < 0)) marcar(palabraDe(e.target, dir)); });
    tab.addEventListener('click', function (e) {
      var inp = e.target; if (!inp._g) return;
      if (palabraActiva && inp._g.ps.indexOf(palabraActiva) >= 0 && inp._g.ps.length > 1 && document.activeElement === inp && inp._clic) {
        marcar(inp._g.ps.filter(function (p) { return p !== palabraActiva; })[0]);
      }
      inp._clic = true; setTimeout(function () { inp._clic = false; }, 600);
    });
    tab.addEventListener('input', function (e) {
      var inp = e.target; if (!inp._g) return;
      var v = (inp.value || '').slice(-1).toUpperCase();
      v = v.normalize ? v.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : v;
      if (inp.value && /Ñ/i.test(inp.value)) v = 'Ñ';
      inp.value = v; inp.classList.remove('mal', 'bien');
      actualizarListas();
      if (v) siguiente(inp, 1);
    });
    tab.addEventListener('keydown', function (e) {
      var inp = e.target; if (!inp._g) return;
      var mov = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
      if (mov) {
        e.preventDefault();
        var f = inp._f + mov[0], c = inp._c + mov[1];
        while (f >= 0 && c >= 0 && f < d.filas && c < d.cols) { if (celdas[f][c]) { dir = mov[0] ? 'v' : 'h'; enfocar(celdas[f][c]); return; } f += mov[0]; c += mov[1]; }
      } else if (e.key === 'Backspace' && !inp.value) { e.preventDefault(); siguiente(inp, -1); }
    });
    bRev.addEventListener('click', function () {
      revisiones++;
      var todo = true, vacias = 0;
      celdas.forEach(function (fila) { fila.forEach(function (inp) {
        if (!inp) return;
        if (!inp.value) { vacias++; todo = false; return; }
        var ok = inp.value.toUpperCase() === inp._g.l;
        inp.classList.toggle('bien', ok); inp.classList.toggle('mal', !ok);
        if (!ok) todo = false;
      }); });
      if (todo) { api.estado('¡Crucigrama completo!', 'bien'); api.ganar(ayudas === 0 && revisiones === 1 ? 0 : 1, 'Crucigrama resuelto', d.final || 'Repasó las palabras clave del módulo.'); }
      else api.estado(vacias ? 'Todavía no: quedan ' + vacias + ' casillas vacías. Las letras en rojo se pueden corregir.' : 'Todavía no: corrija las letras en rojo.', 'aun');
    });
    bPista.addEventListener('click', function () {
      var p = palabraActiva || ordenadas[0];
      for (var t = 0; t < p.r.length; t++) {
        var inp = celdas[p.f + (p.dir === 'v' ? t : 0)][p.c + (p.dir === 'h' ? t : 0)];
        if ((inp.value || '').toUpperCase() !== p.r[t]) { inp.value = p.r[t]; inp.classList.add('bien'); ayudas++; actualizarListas(); enfocar(inp, p); return; }
      }
      api.estado('Esa palabra ya está completa. Elija otra pista.', '');
    });
  });

  /* ===================== TERMÓMETRO (autodiagnóstico privado) =====================
     datos: { frases: [{ t, perfil }], perfiles: { clave: { nombre, texto, svg } } } */
  A.juego('termometro', function (cuerpo, d, api) {
    var css = h('style', null, '.ter li{list-style:none;border-bottom:1.5px dashed var(--linea);padding:15px 0}.ter ol{padding:0;margin:0}' +
      '.ter .rg{margin-top:10px}.ter input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:16px;border-radius:99px;border:2px solid var(--tinta);background:linear-gradient(90deg,#2F6FD0,#8EC9F0 35%,#F4C34D 65%,#E2452F);outline-offset:4px;margin:6px 0;cursor:pointer;touch-action:pan-y}' +
      '.ter input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:34px;border-radius:50%;border:3px solid var(--tinta);background:var(--c,#fff);box-shadow:0 2px 0 var(--tinta)}' +
      '.ter input[type=range]::-moz-range-thumb{width:30px;height:30px;border-radius:50%;border:3px solid var(--tinta);background:var(--c,#fff)}' +
      '.ter input.quieto::-webkit-slider-thumb{background:#fff}.ter input.quieto::-moz-range-thumb{background:#fff}' +
      '.ter .ex{display:flex;justify-content:space-between;font-size:13px;font-weight:400;color:var(--tinta-suave,#4A5170)}.ter .ex span:first-child{color:#2F6FD0}.ter .ex span:last-child{color:#C2452F}.ter .ex b{font-weight:400;color:var(--tinta)}' +
      '.ter-res{display:grid;gap:13px;margin-top:21px}.ter-barra{display:grid;grid-template-columns:120px 1fr 34px;gap:8px;align-items:center;font-weight:400;font-size:15px}.ter-barra i{display:block;height:18px;border:2px solid var(--tinta);border-radius:99px;background:linear-gradient(90deg,transparent var(--p),#fff var(--p)),linear-gradient(90deg,#2F6FD0,#8EC9F0 35%,#F4C34D 65%,#E2452F)}');
    cuerpo.appendChild(css);
    cuerpo.appendChild(h('style', null, '.juego.hj .ter ol{display:grid;gap:14px;counter-reset:fr}.juego.hj .ter li{counter-increment:fr;position:relative;border:3px solid var(--tinta);border-radius:10px;box-shadow:3px 3px 0 var(--tinta);background:#fff;padding:38px 14px 12px}' +
      '.juego.hj .ter li:nth-child(even){background:var(--papel) var(--trama)}.juego.hj .ter li::before{content:"Frase " counter(fr);position:absolute;left:0;top:0;background:var(--oro-claro);border-right:3px solid var(--tinta);border-bottom:3px solid var(--tinta);border-radius:0 0 8px 0;padding:2px 12px;font-size:13px}' +
      '.juego.hj .ter li>div:first-child{font-family:var(--display);font-size:18px;line-height:1.35}.juego.hj .ter input[type=range]{height:22px;border-width:2.5px;box-shadow:2px 2px 0 var(--tinta)}' +
      '.juego.hj .ter .ex{align-items:center;gap:6px;margin-top:6px}.juego.hj .ter .ex span{white-space:nowrap;border:2px solid var(--tinta);border-radius:6px;padding:1px 8px;font-size:13px;color:var(--tinta)!important}.juego.hj .ter .ex span:first-child{background:#D6E6FB;transform:rotate(-2deg)}.juego.hj .ter .ex span:last-child{background:#FCD2C6;transform:rotate(2deg)}' +
      '.juego.hj .ter .ex b{font-family:var(--display);font-size:15px}.juego.hj .ter-res{padding:40px 14px 14px;border:3px solid var(--tinta);border-radius:10px;box-shadow:4px 4px 0 var(--tinta);background:#fff var(--trama);position:relative}.juego.hj .ter-res:empty{display:none}' +
      '.juego.hj .ter-res::before{content:"Su termómetro de hoy";position:absolute;left:0;top:0;background:var(--oro-claro);border-right:3px solid var(--tinta);border-bottom:3px solid var(--tinta);border-radius:0 0 8px 0;padding:2px 12px;font-size:13px}.juego.hj .ter-barra i{height:20px;box-shadow:2px 2px 0 var(--tinta)}'));
    var paradas = [[47, 111, 208], [142, 201, 240], [244, 195, 77], [226, 69, 47]];
    function color(v) { var x = v / 100 * 3, i = Math.min(2, Math.floor(x)), f = x - i, a = paradas[i], c = paradas[i + 1]; return 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(a[k] + (c[k] - a[k]) * f); }).join(',') + ')'; }
    function palabra(v) { return v < 20 ? 'Nada' : v < 45 ? 'Poco' : v < 75 ? 'Bastante' : 'Mucho'; }
    var resp = {};
    if (!d.pasos) cuerpo.appendChild(h('p', { class: 'nota' }, 'Frío (a la izquierda): no se parece nada a usted. Caliente (a la derecha): se parece mucho.'));
    var lista = h('ol', { class: 'ter' });
    d.frases.forEach(function (f, i) {
      var li = h('li', null, '<div>' + f.t + '</div>');
      var rg = h('div', { class: 'rg' });
      var inp = h('input', { type: 'range', min: '0', max: '100', value: '50', class: 'quieto', 'aria-label': 'Qué tanto se parece a usted: ' + f.t, 'aria-valuetext': 'Sin marcar' });
      var ex = h('div', { class: 'ex' }, '<span>Frío: no soy yo</span><b>Mueva</b><span>Caliente: así soy</span>');
      function mover() { var v = +inp.value; inp.classList.remove('quieto'); inp.style.setProperty('--c', color(v)); ex.querySelector('b').textContent = palabra(v); inp.setAttribute('aria-valuetext', palabra(v)); resp[i] = v / 100 * 3; }
      inp.addEventListener('input', mover); inp.addEventListener('change', mover);
      rg.appendChild(inp); rg.appendChild(ex); li.appendChild(rg); lista.appendChild(li);
    });
    var t = h('div', { class: 'ter' }); t.appendChild(lista); cuerpo.appendChild(t);
    var acc = h('div', { class: 'acciones' }); var b = h('button', { class: 'boton', type: 'button' }, 'Ver mi termómetro'); acc.appendChild(b); cuerpo.appendChild(acc);
    var res = h('div', { class: 'ter-res', 'aria-live': 'polite' }); cuerpo.appendChild(res);
    b.addEventListener('click', function () {
      if (Object.keys(resp).length < d.frases.length) { api.estado('Le faltan ' + (d.frases.length - Object.keys(resp).length) + ' barras por mover. No hay respuestas buenas ni malas.', 'aun'); return; }
      api.estado('', '');
      var sum = {}, max = {};
      d.frases.forEach(function (f, i) { sum[f.perfil] = (sum[f.perfil] || 0) + resp[i]; max[f.perfil] = (max[f.perfil] || 0) + 3; });
      var orden = Object.keys(sum).sort(function (a, b) { return sum[b] / max[b] - sum[a] / max[a]; });
      var html = '';
      orden.forEach(function (k) { var p = Math.round(100 * sum[k] / max[k]); html += '<div class="ter-barra"><span>' + d.perfiles[k].nombre + '</span><i style="--p:' + p + '%"></i><span>' + p + '</span></div>'; });
      var top = d.perfiles[orden[0]];
      res.innerHTML = html;
      res.appendChild(AFDE.globoTbit('Su guion más fuerte hoy', '<span class="hj-titulo">' + top.nombre + '</span>' + top.texto + '<br><span class="nota">Esto no es una calificación: es una foto de hoy y puede cambiar. Sus respuestas se quedan en este celular o computador.</span>', 'bien'));
      if (window.AFDE) AFDE.marcar('j:' + api.id, 'hecho');
    });
  });
})();
