/* AFDEcourse_001 · Banco de juegos 3 (TvetLABS)
   Mecánicas de juegos casuales populares, con nombre y arte propios.
   Sprites: íconos de assets/arte/iconos (Nano Banana). Todo se juega con el dedo, el ratón o el teclado. */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h, barajar = A.util.barajar;
  var ICO = 'assets/arte/iconos/';
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function img(src) { var i = new Image(); i.src = src; return i; }
  var BASE = '.g3{max-width:640px;margin:0 auto}.g3-pie{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-weight:400;margin:10px 0}' +
    '.g3-msg{background:var(--menta-suave);border:2px solid var(--tinta);border-radius:13px;padding:9px 13px;min-height:50px;margin-top:10px}' +
    '.g3-tab{border:2.5px solid var(--tinta);border-radius:18px;background:#fff;overflow:hidden;position:relative;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '.g3 canvas{display:block;width:100%;height:auto;touch-action:none}.g3-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}' +
    '.g3-btns .boton{min-width:48px}';
  var cssPuesto = false;
  function css(extra) { var s = ''; if (!cssPuesto) { s = BASE; cssPuesto = true; } return h('style', null, s + (extra || '')); }
  function ui(cuerpo, extra) {
    cuerpo.appendChild(css(extra));
    var c = h('div', { class: 'g3' }); cuerpo.appendChild(c);
    return c;
  }
  function msgBox(c, t) { var m = h('div', { class: 'g3-msg', 'aria-live': 'polite' }, t || ''); c.appendChild(m); return m; }
  function boton(t, cls) { return h('button', { class: 'boton' + (cls ? ' ' + cls : ''), type: 'button' }, t); }

  /* ======================= 1. DESLICE LA TARJETA (mecánica de deslizar) =======================
     datos: { izq, der, cartas:[{t, lado:'izq'|'der', por}], final } */
  A.juego('desliza', function (cuerpo, d, api) {
    var c = ui(cuerpo, '.dz-mesa{position:relative;height:250px;margin:6px auto 0;max-width:420px}.dz-carta{position:absolute;inset:0;border:2.5px solid var(--tinta);border-radius:22px;background:#FFF8EC;background-image:radial-gradient(circle at 1px 1px,rgba(32,39,73,.08) 1px,transparent 0);background-size:14px 14px;box-shadow:6px 6px 0 var(--tinta);display:flex;align-items:center;justify-content:center;text-align:center;padding:26px;font:400 clamp(1.1rem,4.4vw,1.45rem)/1.3 Fraunces,serif;cursor:grab;transition:transform .25s,opacity .25s;touch-action:none}' +
      '.dz-carta.atras{transform:translate(10px,4px) rotate(4deg);background:url(assets/arte/juegos/reverso.svg) center/100% 100%;border:0;box-shadow:none;z-index:0}.dz-carta.frente::before{content:"";position:absolute;inset:10px;border:2px dashed rgba(32,39,73,.25);border-radius:15px;pointer-events:none}.dz-carta.frente{z-index:2}.dz-etq{display:flex;justify-content:space-between;max-width:420px;margin:16px auto 0;gap:10px}.dz-lado{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;padding:0;font:inherit;font-size:15px;color:var(--tinta);cursor:pointer;-webkit-tap-highlight-color:transparent}.dz-lado img{width:min(120px,100%);aspect-ratio:200/180;height:auto;transition:transform .2s}.dz-lado span{border:2px solid var(--tinta);border-radius:99px;padding:3px 12px;background:#FFFDF7;white-space:nowrap}.dz-lado.i span{color:#C2452F}.dz-lado.d span{color:#2E8C78}.dz-lado.on img{transform:scale(1.12) rotate(-4deg)}' +
      '.dz-sello{position:absolute;top:14px;padding:4px 10px;border:3px solid;border-radius:8px;font-weight:400;font-size:14px;line-height:1;font-family:inherit;opacity:0;transition:opacity .15s}.dz-sello.i{left:14px;color:#C2452F;border-color:#C2452F;transform:rotate(-10deg)}.dz-sello.d{right:14px;color:#2E8C78;border-color:#2E8C78;transform:rotate(10deg)}');
    var mesa = h('div', { class: 'dz-mesa' }), etq = h('div', { class: 'dz-etq' });
    var bI = h('button', { type: 'button', class: 'dz-lado i' }, '<span>← ' + esc(d.izq) + '</span>'), bD = h('button', { type: 'button', class: 'dz-lado d' }, '<span>' + esc(d.der) + ' →</span>');
    etq.appendChild(bI); etq.appendChild(bD);
    var pie = h('div', { class: 'g3-pie' }), m;
    c.appendChild(mesa); c.appendChild(etq); c.appendChild(pie); m = msgBox(c, 'Arrastre la tarjeta con el dedo hacia el lado que le corresponda.');
    var cola = barajar(d.cartas), i = 0, err = 0, carta = null;
    function pintar() { pie.innerHTML = '<span>Tarjeta ' + Math.min(i + 1, cola.length) + ' de ' + cola.length + '</span><span>Por revisar: ' + err + '</span>'; }
    function nueva() {
      mesa.innerHTML = '';
      if (i >= cola.length) { fin(); return; }
      if (i + 1 < cola.length) mesa.appendChild(h('div', { class: 'dz-carta atras', 'aria-hidden': 'true' }, ''));
      carta = h('div', { class: 'dz-carta frente', tabindex: '0', role: 'group', 'aria-label': cola[i].t }, '<span class="dz-sello i">' + esc(d.izq) + '</span><span class="dz-sello d">' + esc(d.der) + '</span><span>«' + esc(cola[i].t) + '»</span>');
      mesa.appendChild(carta); arrastre(carta); pintar();
    }
    function decidir(lado) {
      if (!carta) return;
      var k = cola[i], ok = k.lado === lado, el = carta; carta = null;
      el.style.transform = 'translateX(' + (lado === 'der' ? 140 : -140) + '%) rotate(' + (lado === 'der' ? 18 : -18) + 'deg)'; el.style.opacity = '0';
      if (!ok) err++;
      m.innerHTML = (ok ? '<b>¡Bien!</b> ' : '<b>Mírela otra vez:</b> ') + esc(k.por);
      i++; setTimeout(nueva, 280);
    }
    function arrastre(el) {
      var x0 = null, dx = 0;
      el.addEventListener('pointerdown', function (e) { x0 = e.clientX; dx = 0; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; });
      el.addEventListener('pointermove', function (e) {
        if (x0 == null) return; dx = e.clientX - x0;
        el.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)';
        el.querySelector('.i').style.opacity = dx < -20 ? Math.min(1, -dx / 90) : 0; el.querySelector('.d').style.opacity = dx > 20 ? Math.min(1, dx / 90) : 0; bI.classList.toggle('on', dx < -40); bD.classList.toggle('on', dx > 40);
      });
      function suelta() { if (x0 == null) return; x0 = null; bI.classList.remove('on'); bD.classList.remove('on'); el.style.transition = ''; if (Math.abs(dx) > 80) decidir(dx > 0 ? 'der' : 'izq'); else el.style.transform = ''; }
      el.addEventListener('pointerup', suelta); el.addEventListener('pointercancel', suelta);
      el.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') decidir('izq'); if (e.key === 'ArrowRight') decidir('der'); });
    }
    function fin() {
      mesa.innerHTML = '<div class="dz-carta frente" style="cursor:default;background:var(--oro-suave)">' + (err === 0 ? '¡Todas bien!' : 'Terminó con ' + err + ' por revisar') + '</div>';
      etq.innerHTML = ''; var b = boton('Jugar otra vez'); etq.appendChild(b); b.addEventListener('click', function () { etq.innerHTML = ''; etq.appendChild(bI); etq.appendChild(bD); cola = barajar(d.cartas); i = 0; err = 0; nueva(); });
      m.innerHTML = d.final || '';
      api.ganar(err <= 1 ? (err === 0 ? 0 : 1) : 1, 'Tarjetas revisadas', d.final || '');
    }
    bI.addEventListener('click', function () { decidir('izq'); }); bD.addEventListener('click', function () { decidir('der'); });
    nueva();
  });

  /* ======================= 2. RULETA DE PREGUNTAS (mecánica de trivia con ruleta) =======================
     datos: { meta, categorias:[{n, color, preguntas:[{q, ops, ok, por}]}], final } */
  A.juego('ruleta', function (cuerpo, d, api) {
    /* Concurso de TV: mismo escenario, aro de bombillos, lengüeta y letrero de la ruleta del módulo 6 (arte de Gemini).
       El disco lleva los colores de cada guion y su ícono. */
    var c = ui(cuerpo), cats = d.categorias, n = cats.length, meta = d.meta || 6, bien = 0, err = 0, usadas = {}, girando = false;
    var ICS = ['lupa', 'moneda', 'tarjeta', 'escudo', 'alerta', 'meta'];
    var sv = '<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="99" fill="#E3A72F" stroke="#202749" stroke-width="3"/>';
    cats.forEach(function (k, i) {
      var a0 = 2 * Math.PI * i / n - Math.PI / 2, a1 = 2 * Math.PI * (i + 1) / n - Math.PI / 2, am = (a0 + a1) / 2, R = 90;
      sv += '<path d="M0 0L' + (R * Math.cos(a0)).toFixed(1) + ' ' + (R * Math.sin(a0)).toFixed(1) + 'A' + R + ' ' + R + ' 0 0 1 ' + (R * Math.cos(a1)).toFixed(1) + ' ' + (R * Math.sin(a1)).toFixed(1) + 'Z" fill="' + k.color + '" stroke="#202749" stroke-width="2.5"/>';
      var x = 58 * Math.cos(am), y = 58 * Math.sin(am), rot = am * 180 / Math.PI + 90;
      sv += '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ')"><circle r="21" fill="#FFF8EC" stroke="#202749" stroke-width="2"/><image href="' + ICO + (k.ico || ICS[i % ICS.length]) + '.svg" x="-16" y="-16" width="32" height="32"/></g>';
    });
    sv += '<circle r="15" fill="#F4C34D" stroke="#202749" stroke-width="3"/><circle r="5" fill="#202749"/></svg>';
    var w = h('div', { class: 'ru2' });
    w.innerHTML = '<div class="ruc"><button type="button" class="rc-disco rueda-toque" aria-label="Girar la ruleta de los guiones">' + sv + '</button><i class="rc-aro" data-l="0"></i><i class="rc-len"></i></div>' +
      '<div class="rc-letrero" aria-live="polite"><small>Concurso de los guiones</small><strong>¡Gire la ruleta!</strong></div>' +
      '<div class="hj-marcador ru2-cuenta"><span data-b>Aciertos <b>0 de ' + meta + '</b></span><span data-e>Por revisar <b>0</b></span></div>' +
      '<ul class="rc-ley">' + cats.map(function (k, i) { return '<li data-k="' + i + '"><span class="rc-ilu" style="background-color:' + k.color + '"><img src="' + ICO + (k.ico || ICS[i % ICS.length]) + '.svg" alt=""></span>' + esc(k.n) + '</li>'; }).join('') + '</ul>' +
      '<div class="ru2-q" aria-live="polite"></div>';
    c.appendChild(w);
    var ruc = w.querySelector('.ruc'), disco = w.querySelector('.rc-disco'), aro = ruc.querySelector('.rc-aro'), len = ruc.querySelector('.rc-len'), letrero = w.querySelector('.rc-letrero'), q = w.querySelector('.ru2-q');
    var anim = A.globoTbit('T-bit, animador', '¡Bienvenido al concurso de los guiones del dinero! Ponga el dedo en la ruleta y gírela con fuerza.'), dice = anim.querySelector('.hj-dice');
    q.appendChild(anim);
    function pie() { w.querySelector('[data-b] b').textContent = bien + ' de ' + meta; w.querySelector('[data-e] b').textContent = err; }
    var luz = 0, ritmo = 650, tLuz = 0, ultRayo = -1, ultAng = 0, ultT = 0, moviendo = false;
    (function luces(t) { if (t - tLuz > ritmo) { tLuz = t; luz = luz === 1 ? 2 : 1; aro.setAttribute('data-l', luz); } requestAnimationFrame(luces); })(0);
    A.util.rueda(disco, disco.querySelector('svg'), n, function (k) {
      moviendo = false; ruc.classList.remove('temblor'); ritmo = 90; setTimeout(function () { ritmo = 650; }, 1400);
      girando = true; disco.disabled = true; preguntar(k);
    }, function (a) {
      var arriba = ((360 - (a % 360)) % 360 + 360) % 360, t = performance.now(), v = Math.abs(a - ultAng) / Math.max(1, t - ultT); ultAng = a; ultT = t;
      if (!moviendo && v > .05) { moviendo = true; letrero.classList.remove('ver'); letrero.innerHTML = '<small>Concurso de los guiones</small><strong>¿Qué guion saldrá?</strong>'; q.innerHTML = ''; anim.className = 'hj-tbit'; dice.textContent = '¡Gira, gira…! ¿Qué guion del dinero le tocará?'; q.appendChild(anim); w.querySelectorAll('.rc-ley li').forEach(function (li) { li.classList.remove('sale'); }); }
      if (moviendo) { ritmo = v > .6 ? 110 : v > .2 ? 200 : 320; ruc.classList.toggle('temblor', v < .12 && v > .01); }
      var rayo = Math.floor(arriba / (360 / n) + .5);
      if (rayo !== ultRayo) { ultRayo = rayo; len.classList.add('tic'); requestAnimationFrame(function () { requestAnimationFrame(function () { len.classList.remove('tic'); }); }); }
    }, 0.9988);
    function preguntar(k) {
      var cat = cats[k], pool = cat.preguntas.filter(function (p, j) { return !usadas[k + ':' + j]; });
      if (!pool.length) { cat.preguntas.forEach(function (p, j) { delete usadas[k + ':' + j]; }); pool = cat.preguntas.slice(); }
      var p = pool[Math.floor(Math.random() * pool.length)]; usadas[k + ':' + cat.preguntas.indexOf(p)] = 1;
      letrero.innerHTML = '<small>Le salió el guion</small><strong>' + esc(cat.n) + '</strong>'; letrero.classList.add('ver');
      w.querySelectorAll('.rc-ley li').forEach(function (li) { li.classList.toggle('sale', +li.dataset.k === k); });
      q.innerHTML = '<div class="hj-panel ru2-carta"><span class="hj-cartel">Pregunta de «' + esc(cat.n) + '»</span><p class="pre-q">' + esc(p.q) + '</p><div class="pre-ops"></div></div>';
      var ops = q.querySelector('.pre-ops'), listo = false;
      barajar(p.ops.map(function (o, j) { return { o: o, j: j }; })).forEach(function (x) {
        var b = h('button', { type: 'button' }); b.textContent = x.o; ops.appendChild(b);
        b.addEventListener('click', function () {
          if (listo) return; listo = true;
          var ok = x.j === p.ok; b.classList.add(ok ? 'ok' : 'no');
          ops.querySelectorAll('button').forEach(function (y) { y.disabled = true; if (y.textContent === p.ops[p.ok]) y.classList.add('ok'); });
          if (ok) bien++; else err++;
          pie(); girando = false;
          var fin = bien >= meta;
          anim.className = 'hj-tbit ' + (ok ? 'bien' : 'aun');
          dice.innerHTML = (ok ? '¡Correcto! ' : 'No era esa. ') + esc(p.por) + (fin ? '' : ' Gire otra vez.');
          q.appendChild(anim);
          if (fin) api.ganar(err <= 1 ? 0 : 1, 'Ruleta completa', d.final || ''); else disco.disabled = false;
        });
      });
    }
  });

  /* ======================= 3. COMBINE TRES (mecánica de combinar fichas) =======================
     datos: { fichas:[{i:'cafe', n:'Comida'}...] (5-6), metas:{cafe:12, carrito:12}, movidas, final } */
  A.juego('combina', function (cuerpo, d, api) {
    var N = 7, F = d.fichas, K = F.length;
    var c = ui(cuerpo, '.cb{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;padding:8px;background:linear-gradient(160deg,#FFF3D6,#F8E2B0)}.cb button{min-width:0;aspect-ratio:1;border:2px solid rgba(32,39,73,.18);border-radius:12px;background:#fff;padding:3px;cursor:pointer;transition:transform .18s,opacity .18s,box-shadow .15s}' +
      '.cb button img{width:100%;height:100%;object-fit:contain;pointer-events:none}.cb button.sel{box-shadow:0 0 0 3px var(--tinta);transform:scale(1.06)}.cb button.va{transform:scale(.2);opacity:0}.cb-metas{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:8px;margin-bottom:8px}.cb-pie{display:flex;align-items:center;justify-content:flex-start;gap:8px;margin-top:8px}.cb-re{border:2px solid var(--tinta);border-radius:99px;background:#fff;width:40px;height:40px;padding:0;font-weight:500;font-size:20px;line-height:1;font-family:inherit;color:var(--tinta);cursor:pointer;flex:0 0 auto}.cb-x{display:none;justify-content:center;margin-top:10px}' +
      '.cb-meta{display:flex;align-items:center;justify-content:center;gap:6px;min-width:0;height:40px;box-sizing:border-box;border:2px solid var(--tinta);border-radius:99px;background:#fff;padding:0 10px 0 4px;font-weight:500;font-size:15px;white-space:nowrap}.cb-meta img{width:28px;height:28px;flex:0 0 auto}.cb-meta.cb-mov{background:var(--oro-suave);padding:0 14px;justify-content:flex-start}.g3 .cb-msg{min-height:0;padding:7px 12px;font-size:15px;margin-top:8px}.g3:has(.cb){max-width:520px}.cb-meta.ok{background:var(--menta-suave)}');
    var tab = h('div', { class: 'g3-tab cb' }), metas = h('div', { class: 'cb-metas' });
    c.appendChild(metas); c.appendChild(tab); var pie = h('div', { class: 'cb-pie' }); c.appendChild(pie);
    var m = msgBox(c, 'Deslice una ficha hacia una vecina (o toque las dos) para cambiarlas. Tres iguales en línea se registran.'); m.classList.add('cb-msg');
    var bR = h('button', { type: 'button', class: 'cb-re', title: 'Empezar de nuevo', 'aria-label': 'Empezar de nuevo' }, '↺');
    var visto = false;
    tab.addEventListener('pointerdown', function () { if (visto) return; visto = true; var r = metas.getBoundingClientRect(), fin = m.getBoundingClientRect(), barra = document.querySelector('.barra'), top = barra ? barra.getBoundingClientRect().bottom : 0; if (r.top < top || fin.bottom > window.innerHeight) window.scrollBy({ top: r.top - top - 8, behavior: 'smooth' }); });
    var g, sel, mov, cuenta, bloq, celdas = [];
    for (var i = 0; i < N * N; i++) { var b = h('button', { type: 'button' }); b.dataset.i = i; tab.appendChild(b); celdas.push(b); }
    function rnd() { return Math.floor(Math.random() * K); }
    function iniciar() {
      g = []; for (var i = 0; i < N * N; i++) { var t; do { t = rnd(); } while ((i % N > 1 && g[i - 1] === t && g[i - 2] === t) || (i >= 2 * N && g[i - N] === t && g[i - 2 * N] === t)); g.push(t); }
      sel = null; mov = d.movidas || 22; cuenta = {}; bloq = false; F.forEach(function (f) { cuenta[f.i] = 0; }); pintar(); pintarPie();
    }
    function pintar() { celdas.forEach(function (b, i) { var f = F[g[i]]; b.className = ''; b.innerHTML = '<img src="' + ICO + f.i + '.svg" alt="">'; b.setAttribute('aria-label', f.n + ', fila ' + (Math.floor(i / N) + 1) + ', columna ' + (i % N + 1)); }); }
    function pintarPie() {
      metas.innerHTML = Object.keys(d.metas).map(function (k) { var f = F.filter(function (x) { return x.i === k; })[0], v = Math.min(cuenta[k], d.metas[k]); return '<span class="cb-meta' + (v >= d.metas[k] ? ' ok' : '') + '" title="' + esc(f.n) + '"><img src="' + ICO + k + '.svg" alt="' + esc(f.n) + '"><span class="cb-v">' + v + '/' + d.metas[k] + '</span></span>'; }).join('') +
        '';
      metas.style.setProperty('--n', Object.keys(d.metas).length);
      pie.innerHTML = '<span class="cb-meta cb-mov" title="Movidas que quedan">⇄ ' + mov + (mov === 1 ? ' movida' : ' movidas') + '</span>';
      pie.insertBefore(bR, pie.firstChild);
    }
    function grupos() {
      var marca = {};
      for (var r = 0; r < N; r++) for (var col = 0; col < N; col++) {
        var i = r * N + col, t = g[i]; if (t < 0) continue;
        if (col <= N - 3 && g[i + 1] === t && g[i + 2] === t) { var k = col; while (k < N && g[r * N + k] === t) { marca[r * N + k] = 1; k++; } }
        if (r <= N - 3 && g[i + N] === t && g[i + 2 * N] === t) { var k2 = r; while (k2 < N && g[k2 * N + col] === t) { marca[k2 * N + col] = 1; k2++; } }
      }
      return Object.keys(marca).map(Number);
    }
    function resolver(cb) {
      var gs = grupos(); if (!gs.length) { cb(); return; }
      var porTipo = {}; gs.forEach(function (i) { var f = F[g[i]]; cuenta[f.i] = (cuenta[f.i] || 0) + 1; porTipo[f.n] = (porTipo[f.n] || 0) + 1; celdas[i].classList.add('va'); });
      m.innerHTML = 'Registrado: ' + Object.keys(porTipo).map(function (k) { return '<b>' + esc(k) + ' +' + porTipo[k] + '</b>'; }).join(' · ');
      setTimeout(function () {
        gs.forEach(function (i) { g[i] = -1; });
        for (var col = 0; col < N; col++) { var pila = []; for (var r = N - 1; r >= 0; r--) if (g[r * N + col] >= 0) pila.push(g[r * N + col]); for (var r2 = N - 1, j = 0; r2 >= 0; r2--, j++) g[r2 * N + col] = j < pila.length ? pila[j] : rnd(); }
        pintar(); pintarPie(); setTimeout(function () { resolver(cb); }, 200);
      }, 230);
    }
    function vecinos(a, b) { return (Math.abs(a - b) === 1 && Math.floor(a / N) === Math.floor(b / N)) || Math.abs(a - b) === N; }
    function cambiar(a, b) { var t = g[a]; g[a] = g[b]; g[b] = t; }
    function logrado() { return Object.keys(d.metas).every(function (k) { return cuenta[k] >= d.metas[k]; }); }
    function tocar(i) {
      if (bloq || mov <= 0 || logrado()) return;
      if (sel === null) { sel = i; celdas[i].classList.add('sel'); return; }
      if (sel === i) { celdas[i].classList.remove('sel'); sel = null; return; }
      if (!vecinos(sel, i)) { celdas[sel].classList.remove('sel'); sel = i; celdas[i].classList.add('sel'); return; }
      var a = sel; sel = null; cambiar(a, i);
      if (!grupos().length) { cambiar(a, i); pintar(); m.textContent = 'Ese cambio no forma una línea de tres. Pruebe con otra.'; return; }
      bloq = true; mov--; pintar();
      resolver(function () {
        bloq = false; pintarPie();
        if (logrado()) { m.innerHTML = '<b>¡Metas cumplidas!</b> ' + (d.final || ''); api.ganar(mov >= 5 ? 0 : 1, 'Gastos registrados', d.final || ''); }
        else if (mov <= 0) m.innerHTML = 'Se acabaron las movidas. Toque ↺ para empezar de nuevo y busque cascadas: las fichas que caen también cuentan.';
      });
    }
    var x0, y0, i0;
    tab.addEventListener('pointerdown', function (e) { var b = e.target.closest('button'); if (!b) return; x0 = e.clientX; y0 = e.clientY; i0 = +b.dataset.i; });
    tab.addEventListener('pointerup', function (e) {
      if (i0 == null) return; var dx = e.clientX - x0, dy = e.clientY - y0, i = i0; i0 = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) {
        var j = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? i + 1 : i - 1) : (dy > 0 ? i + N : i - N);
        if (j >= 0 && j < N * N && vecinos(i, j)) { if (sel !== null) celdas[sel].classList.remove('sel'); sel = i; tocar(j); }
      } else tocar(i);
    });
    tab.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var b = e.target.closest('button'); if (b) { e.preventDefault(); tocar(+b.dataset.i); } } });
    bR.addEventListener('click', iniciar);
    iniciar();
  });

  /* ======================= 4. CORTE EL GASTO (mecánica de cortar lo que vuela) =======================
     datos: { objetos:[{t, i, cortar:true|false, por}], segundos, final } */
  A.juego('corta', function (cuerpo, d, api) {
    var c = ui(cuerpo);
    var ang = (cuerpo.clientWidth || window.innerWidth) < 560, W = ang ? 360 : 640, H = ang ? 500 : 400;
    var cv = h('canvas', { width: String(W), height: String(H), 'aria-label': 'Zona de juego: corte los gastos que no caben en el presupuesto' });
    var tab = h('div', { class: 'g3-tab', style: 'background:linear-gradient(rgba(255,248,236,.5),rgba(255,248,236,.5)),url(assets/arte/juegos/calle.svg) center ' + (ang ? 'bottom' : '72%') + '/cover no-repeat' }); tab.appendChild(cv); c.appendChild(tab);
    var pie = h('div', { class: 'g3-pie' }); c.appendChild(pie);
    var m = msgBox(c, 'Los gastos van a rebotar por la pantalla. Toque los que NO caben en el presupuesto del mes. Los necesarios déjelos quietos: se van solos cuando el aro dorado se acaba.');
    var bE = boton('Empezar');
    var ctx = cv.getContext('2d'), imgs = {}, objs = [], estela = [], cola, t0, corr = false, bien = 0, err = 0, raf;
    d.objetos.forEach(function (o) { if (!imgs[o.i]) imgs[o.i] = img(ICO + o.i + '.svg'); });
    var R = 50, VIDA = 7, ult = 0, desde = 0;
    function lanzar() {
      if (!cola.length) return;
      var o = cola.shift(), x = R + 10 + Math.random() * (W - 2 * R - 20), sp = ang ? 52 : 64;
      objs.push({ o: o, x: x, y: -R, vx: (Math.random() < .5 ? -1 : 1) * sp * (.7 + Math.random() * .4), vy: sp * (.8 + Math.random() * .3), edad: 0, vivo: true, cortado: false });
    }
    function rotulo(t, x, y) {
      var fs = ang ? 19 : 20; ctx.font = '400 ' + fs + 'px Atkinson Hyperlegible, sans-serif'; ctx.textAlign = 'center';
      var w = ctx.measureText(t).width, cx = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x));
      ctx.fillStyle = 'rgba(32,39,73,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - w / 2 - 8, y - fs, w + 16, fs + 10, 8) : ctx.rect(cx - w / 2 - 8, y - fs, w + 16, fs + 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(t, cx, y);
    }
    function cuadro(now) {
      var dt = ult ? Math.min(.05, (now - ult) / 1000) : 0; ult = now; desde += dt;
      if (corr && cola.length && desde > 1.6 && objs.filter(function (b) { return b.vivo; }).length < 2) { lanzar(); desde = 0; }
      ctx.clearRect(0, 0, W, H);
      objs.forEach(function (b) {
        if (!b.vivo) return;
        b.edad += dt;
        if (b.cortado) { b.vy += 900 * dt; b.vx *= .98; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        var sale = b.cortado || b.edad > VIDA;
        if (sale && !b.cortado) b.vy = Math.max(b.vy, 260);
        if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
        if (!sale) { if (b.y < R && b.edad > 1) { b.y = R; b.vy = Math.abs(b.vy); } if (b.y > H - R - 34) { b.y = H - R - 34; b.vy = -Math.abs(b.vy); } }
        ctx.save(); ctx.globalAlpha = b.cortado ? .45 : 1;
        ctx.fillStyle = b.cortado ? '#F2735A' : '#FFF8EC'; ctx.strokeStyle = '#202749'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, 7); ctx.fill(); ctx.stroke();
        var im = imgs[b.o.i]; if (im.complete) ctx.drawImage(im, b.x - 34, b.y - 36, 68, 68);
        if (!sale && b.edad > VIDA - 2) { ctx.strokeStyle = '#E2553B'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, b.y, R + 5, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * (VIDA - b.edad) / 2); ctx.stroke(); }
        ctx.restore();
        if (!b.cortado) rotulo(b.o.t, b.x, b.y + R + 26);
        if (b.y > H + R + 40) {
          b.vivo = false;
          if (!b.cortado) { if (b.o.cortar) { err++; m.innerHTML = '<b>Se le pasó:</b> «' + esc(b.o.t) + '». ' + esc(b.o.por); } else { bien++; m.innerHTML = '<b>Bien:</b> «' + esc(b.o.t) + '» es necesario y lo dejó pasar.'; } }
        }
      });
      pie.innerHTML = '<span>Bien decididos: ' + bien + ' de ' + d.objetos.length + '</span><span>Por revisar: ' + err + '</span>';
      if (corr && !cola.length && objs.every(function (b) { return !b.vivo; })) { fin(); return; }
      raf = requestAnimationFrame(cuadro);
    }
    function punto(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height, t: Date.now() }; }
    var abajo = false;
    function cortar(p) {
      objs.forEach(function (b) {
        if (!b.vivo || b.cortado) return;
        if (Math.hypot(b.x - p.x, b.y - p.y) < R + 8) {
          b.cortado = true;
          if (b.o.cortar) { bien++; m.innerHTML = '<b>¡Cortado!</b> ' + esc(b.o.por); } else { err++; m.innerHTML = '<b>Ese no:</b> «' + esc(b.o.t) + '» es necesario. ' + esc(b.o.por); }
        }
      });
    }
    cv.addEventListener('pointerdown', function (e) { abajo = true; cv.setPointerCapture(e.pointerId); cortar(punto(e)); });
    cv.addEventListener('pointermove', function (e) { if (abajo) cortar(punto(e)); });
    cv.addEventListener('pointerup', function () { abajo = false; });
    var lanzador;
    function empezar() {
      cancelAnimationFrame(raf); clearInterval(lanzador);
      cola = barajar(d.objetos); objs = []; bien = 0; err = 0; corr = true; bE.disabled = true; ult = 0; desde = 0;
      lanzar(); raf = requestAnimationFrame(cuadro);
    }
    function fin() {
      corr = false; portadaK('Toque para jugar otra vez');
      m.innerHTML = 'Decidió bien ' + bien + ' de ' + d.objetos.length + '. ' + (d.final || '');
      if (err <= 2) api.ganar(err === 0 ? 0 : 1, 'Presupuesto cuidado', d.final || '');
    }
    var portadaK = A.util.portada(tab, 'Toque el tablero para empezar', empezar);
  });

  /* ======================= 5. ENCUENTRE LAS DIFERENCIAS =======================
     datos: { honesta: html, trampa: html (con [data-d="k"]), dif:{k:{n,t}}, final } */
  A.juego('diferencias', function (cuerpo, d, api) {
    var c = ui(cuerpo, '.df{display:grid;grid-template-columns:1fr 1fr;gap:10px}.df-tel{border:3px solid var(--tinta);border-radius:24px;background:#14161f;padding:8px}.df-tel .marca{color:#fff;font-weight:400;font-size:10px;text-align:center;margin-bottom:5px;letter-spacing:.06em;white-space:nowrap}' +
      '.df-app{background:#fff;border-radius:16px;padding:9px;display:grid;gap:6px;font-size:clamp(11px,2.9vw,14px);line-height:1.3;min-height:330px}.df-app [data-d]{border-radius:8px;cursor:pointer}.df-app [data-d].hallada{box-shadow:0 0 0 3px var(--coral);background:#FDE2DA}' +
      '.df-lista{list-style:none;padding:0;margin:10px 0 0;display:grid;gap:6px}.df-lista li{border:2px dashed var(--tinta);border-radius:12px;padding:8px 12px}.df-lista li.ok{border-style:solid;background:var(--menta-suave)}');
    var k = Object.keys(d.dif), hall = {}, err = 0;
    var g = h('div', { class: 'df' });
    var t1 = h('div', { class: 'df-tel' }, '<div class="marca">HONESTA</div><div class="df-app">' + d.honesta + '</div>');
    var t2 = h('div', { class: 'df-tel' }, '<div class="marca">CON TRAMPAS</div><div class="df-app" data-trampa>' + d.trampa + '</div>');
    g.appendChild(t1); g.appendChild(t2); c.appendChild(g);
    var pie = h('div', { class: 'g3-pie' }); c.appendChild(pie);
    var lista = h('ol', { class: 'df-lista' }); k.forEach(function (x, i) { lista.appendChild(h('li', { 'data-k': x }, 'Diferencia ' + (i + 1) + ': sin encontrar')); }); c.appendChild(lista);
    var m = msgBox(c, 'Compare las dos pantallas. Toque en la de la derecha cada cosa que cambió para empujarlo a gastar.');
    function pp() { pie.innerHTML = '<span>Encontradas: ' + Object.keys(hall).length + ' de ' + k.length + '</span><span>Toques de más: ' + err + '</span>'; }
    pp();
    t2.querySelectorAll('[data-d]').forEach(function (el) { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); });
    function tocar(e) {
      var el = e.target.closest('[data-d]');
      if (!el) { if (e.target.closest('[data-trampa]')) { err++; m.textContent = 'Eso está igual en las dos pantallas. Siga comparando.'; pp(); } return; }
      var x = el.dataset.d; if (hall[x]) return; hall[x] = 1;
      t2.querySelectorAll('[data-d="' + x + '"]').forEach(function (z) { z.classList.add('hallada'); });
      var li = lista.querySelector('[data-k="' + x + '"]'); li.classList.add('ok'); li.innerHTML = '<b>' + esc(d.dif[x].n) + '.</b> ' + esc(d.dif[x].t);
      m.innerHTML = '<b>¡Encontrada!</b> ' + esc(d.dif[x].n) + '.'; pp();
      if (Object.keys(hall).length === k.length) api.ganar(err <= 2 ? 0 : 1, 'Diferencias encontradas', d.final || '');
    }
    t2.addEventListener('click', tocar);
    t2.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(e); } });
  });

  /* ======================= 6. REVIENTE DEUDAS (mecánica de disparar burbujas) =======================
     datos: { deudas:[{n, tasa, color}], objetivo: indice de la más cara, tiros, final } */
  A.juego('burbujas', function (cuerpo, d, api) {
    var c = ui(cuerpo, '.bu-ley{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:8px}.bu-ley span{display:flex;align-items:center;gap:6px;border:2px solid var(--tinta);border-radius:99px;padding:3px 10px 3px 4px;font-weight:400;font-size:14px;background:#fff}.bu-ley i{width:20px;height:20px;border-radius:50%;border:2px solid var(--tinta)}');
    var D = d.deudas, ley = h('div', { class: 'bu-ley' });
    ley.innerHTML = D.map(function (x, i) { return '<span' + (i === d.objetivo ? ' style="background:var(--oro-suave)"' : '') + '><i style="background:' + x.color + '"></i>' + esc(x.n) + ' · ' + esc(x.tasa) + '</span>'; }).join('');
    c.appendChild(ley);
    var W = 480, H = 600, R = 20, COLS = 12, cv = h('canvas', { width: String(W), height: String(H), 'aria-label': 'Tablero de burbujas de deudas' });
    var tab = h('div', { class: 'g3-tab', style: 'max-width:430px;margin:0 auto;background:#FFF8EC' }); tab.appendChild(cv); c.appendChild(tab);
    var pie = h('div', { class: 'g3-pie', style: 'max-width:430px;margin:10px auto' }); c.appendChild(pie);
    var m = msgBox(c, 'Apunte con el dedo y suelte para disparar un pago. Tres o más del mismo color se revientan. Acabe primero con la deuda más cara (' + esc(D[d.objetivo].n) + ').');
    var acc = h('div', { class: 'g3-btns' }), bR = boton('Empezar de nuevo', 'claro'); acc.appendChild(bR); c.appendChild(acc);
    var ctx = cv.getContext('2d'), grid, bala, siguiente, tiros, mira = { x: W / 2, y: H / 2 }, fin = false;
    function cx(r, k) { return R + k * 2 * R + (r % 2 ? R : 0); } function cy(r) { return R + r * R * 1.74; }
    function colsDe(r) { return r % 2 ? COLS - 1 : COLS; }
    function colorAzar() { var vivos = {}; grid.forEach(function (f) { f.forEach(function (v) { if (v >= 0) vivos[v] = 1; }); }); var ks = Object.keys(vivos).map(Number); return ks.length ? ks[Math.floor(Math.random() * ks.length)] : 0; }
    function iniciar() {
      grid = []; for (var r = 0; r < 14; r++) { var f = []; for (var k = 0; k < colsDe(r); k++) f.push(r < 6 ? Math.floor(Math.random() * D.length) : -1); grid.push(f); }
      tiros = d.tiros || 30; bala = null; fin = false; siguiente = colorAzar(); pp(); dibujar();
      m.innerHTML = 'Apunte y suelte. Acabe primero con ' + esc(D[d.objetivo].n) + ': es la que más interés cobra.';
    }
    function quedan(c0) { var n = 0; grid.forEach(function (f) { f.forEach(function (v) { if (v === c0) n++; }); }); return n; }
    function pp() { pie.innerHTML = '<span>Pagos que quedan: ' + tiros + '</span><span>' + esc(D[d.objetivo].n) + ': ' + quedan(d.objetivo) + ' burbujas</span>'; }
    function burbuja(x, y, ci) { ctx.fillStyle = D[ci].color; ctx.strokeStyle = '#202749'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, R - 1.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x - 6, y - 6, 5, 0, 7); ctx.fill(); }
    function dibujar() {
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(32,39,73,.25)'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(0, cy(12)); ctx.lineTo(W, cy(12)); ctx.stroke(); ctx.setLineDash([]);
      grid.forEach(function (f, r) { f.forEach(function (v, k) { if (v >= 0) burbuja(cx(r, k), cy(r), v); }); });
      var ox = W / 2, oy = H - 34, a = Math.atan2(mira.y - oy, mira.x - ox); if (a > -0.15) a = -0.15; if (a < -Math.PI + .15) a = -Math.PI + .15;
      if (!bala && !fin) { ctx.strokeStyle = 'rgba(32,39,73,.45)'; ctx.lineWidth = 3; ctx.setLineDash([4, 8]); ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(a) * 150, oy + Math.sin(a) * 150); ctx.stroke(); ctx.setLineDash([]); }
      if (bala) burbuja(bala.x, bala.y, bala.c); else if (!fin) burbuja(ox, oy, siguiente);
    }
    function vecinas(r, k) {
      var off = r % 2 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
      return off.map(function (o) { return [r + o[0], k + o[1]]; }).filter(function (p) { return p[0] >= 0 && p[0] < grid.length && p[1] >= 0 && p[1] < colsDe(p[0]); });
    }
    function pegar(x, y, ci) {
      var best = null, bd = 1e9;
      for (var r = 0; r < grid.length; r++) for (var k = 0; k < colsDe(r); k++) if (grid[r][k] < 0) {
        var ok = r === 0 || vecinas(r, k).some(function (p) { return grid[p[0]][p[1]] >= 0; }); if (!ok) continue;
        var dd = Math.hypot(cx(r, k) - x, cy(r) - y); if (dd < bd) { bd = dd; best = [r, k]; }
      }
      if (!best) return;
      grid[best[0]][best[1]] = ci;
      var grupo = [best], vis = {}; vis[best.join()] = 1;
      for (var i = 0; i < grupo.length; i++) vecinas(grupo[i][0], grupo[i][1]).forEach(function (p) { if (!vis[p.join()] && grid[p[0]][p[1]] === ci) { vis[p.join()] = 1; grupo.push(p); } });
      if (grupo.length >= 3) {
        grupo.forEach(function (p) { grid[p[0]][p[1]] = -1; });
        var conec = {}, cola = []; for (var k2 = 0; k2 < colsDe(0); k2++) if (grid[0][k2] >= 0) { conec['0,' + k2] = 1; cola.push([0, k2]); }
        for (var j = 0; j < cola.length; j++) vecinas(cola[j][0], cola[j][1]).forEach(function (p) { if (!conec[p.join()] && grid[p[0]][p[1]] >= 0) { conec[p.join()] = 1; cola.push(p); } });
        var caen = 0; grid.forEach(function (f, r) { f.forEach(function (v, kk) { if (v >= 0 && !conec[r + ',' + kk]) { grid[r][kk] = -1; caen++; } }); });
        m.innerHTML = '<b>¡' + (grupo.length + caen) + ' burbujas de ' + esc(D[ci].n) + ' pagadas!</b>' + (ci === d.objetivo ? ' Esa es la que más cobra: buen orden.' : '');
      }
      var baja = grid.some(function (f, r) { return r >= 12 && f.some(function (v) { return v >= 0; }); });
      pp();
      if (quedan(d.objetivo) === 0) { fin = true; dibujar(); m.innerHTML = '<b>¡Eliminó la deuda más cara!</b> ' + esc(d.final || ''); api.ganar(tiros >= 8 ? 0 : 1, 'Deuda más cara eliminada', d.final || ''); return; }
      if (baja || tiros <= 0) { fin = true; dibujar(); m.innerHTML = 'Las deudas llegaron a la línea. Toque «Empezar de nuevo» y apunte primero al color de la deuda más cara.'; return; }
      siguiente = colorAzar();
    }
    function mover() {
      if (!bala) return;
      for (var s = 0; s < 4; s++) {
        bala.x += bala.vx; bala.y += bala.vy;
        if (bala.x < R) { bala.x = R; bala.vx *= -1; } if (bala.x > W - R) { bala.x = W - R; bala.vx *= -1; }
        var choca = bala.y <= R; if (!choca) for (var r = 0; r < grid.length && !choca; r++) for (var k = 0; k < colsDe(r); k++) if (grid[r][k] >= 0 && Math.hypot(cx(r, k) - bala.x, cy(r) - bala.y) < 2 * R - 4) { choca = true; break; }
        if (choca) { var b = bala; bala = null; pegar(b.x, b.y, b.c); dibujar(); return; }
      }
      dibujar(); requestAnimationFrame(mover);
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
    cv.addEventListener('pointerdown', function (e) { mira = pos(e); cv.setPointerCapture(e.pointerId); if (!bala) dibujar(); });
    cv.addEventListener('pointermove', function (e) { mira = pos(e); if (!bala) dibujar(); });
    cv.addEventListener('pointerup', function (e) {
      if (bala || fin || tiros <= 0) return; mira = pos(e);
      var ox = W / 2, oy = H - 34, a = Math.atan2(mira.y - oy, mira.x - ox); if (a > -0.15) a = -0.15; if (a < -Math.PI + .15) a = -Math.PI + .15;
      bala = { x: ox, y: oy, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, c: siguiente }; tiros--; pp(); mover();
    });
    bR.addEventListener('click', iniciar);
    iniciar();
  });

  /* ======================= 7. CARRERA DEL IMPREVISTO (mecánica de corredor infinito) =======================
     datos: { personaje:'julian', imprevistos:[{t, v}], moneda: valor, segundos, final } */
  A.juego('carrera', function (cuerpo, d, api) {
    var c = ui(cuerpo);
    var ang = (cuerpo.clientWidth || window.innerWidth) < 560, W = ang ? 380 : 760, H = ang ? 420 : 380;
    var cv = h('canvas', { width: String(W), height: String(H), 'aria-label': 'Carrera: salte los imprevistos, agáchese ante los préstamos gota a gota y recoja monedas para su fondo' });
    var tab = h('div', { class: 'g3-tab', style: 'background:#FFF3DF' }); tab.appendChild(cv); c.appendChild(tab);
    var pie = h('div', { class: 'g3-pie' }); c.appendChild(pie);
    var m = msgBox(c, '¡Corra conmigo hacia fin de mes! Si juega con teclado: flecha arriba salta y flecha abajo se agacha.');
    var ART = 'assets/arte/juegos/';
    var ctx = cv.getContext('2d'), hoja = img(ART + 'tbit-corre.svg'), ciclo = img(ART + 'tbit-ciclo.svg'), fondoIm = img(ART + 'barrio.svg'), imMon = img(ICO + 'moneda.svg'), imGota = img(ICO + 'alerta.svg');
    var icos = {}; (d.imprevistos || []).forEach(function (o) { if (o.ico && !icos[o.ico]) icos[o.ico] = img(ICO + o.ico + '.svg'); });
    var acera = ang ? 70 : 62, suelo = H - acera + 34, base = H - acera, y, vy, cosas, fondo, deuda, t, vel, corr = false, raf, ult, cubiertos, saltados, agachado, prox, alt, tropiezo, mira, sigMira, fase;
    function iniciar() { y = 0; vy = 0; cosas = []; fondo = 0; deuda = 0; t = 0; vel = 5; cubiertos = 0; saltados = 0; agachado = 0; prox = 1.6; alt = 0; tropiezo = 0; mira = 0; sigMira = 5 + Math.random() * 3; fase = 0; ult = performance.now(); }
    function saltar() { if (corr && y === 0 && tropiezo <= 0) { vy = 15.6; agachado = 0; mira = 0; } }
    function agachar() { if (corr && y === 0 && tropiezo <= 0) { agachado = 0.8; mira = 0; } }
    function texto(tx, x, yy, tam, al, col) { ctx.font = '400 ' + tam + 'px "Atkinson Hyperlegible", sans-serif'; ctx.textAlign = al || 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#FFF8EC'; ctx.strokeText(tx, x, yy); ctx.fillStyle = col || '#1F2547'; ctx.fillText(tx, x, yy); }
    function cartel(tx, x, yy, tam, al, fondoC, tinta) {
      ctx.font = '400 ' + tam + 'px "Atkinson Hyperlegible", sans-serif'; var w = ctx.measureText(tx).width + 22, h2 = tam + 14, x0 = al === 'right' ? x - w : x;
      ctx.fillStyle = '#1F2547'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0 + 3, yy + 3, w, h2, 7) : ctx.rect(x0 + 3, yy + 3, w, h2); ctx.fill();
      ctx.fillStyle = fondoC; ctx.strokeStyle = '#1F2547'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, yy, w, h2, 7) : ctx.rect(x0, yy, w, h2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tinta; ctx.textAlign = 'left'; ctx.fillText(tx, x0 + 11, yy + tam + 4);
    }
    /* Choque: T-bit se tropieza (casi se cae y sigue) y el obstáculo sale volando hacia adelante: nunca lo atraviesa. */
    function chocar(o) { o.hit = true; o.vx = vel * 1.6 + 3; o.vy = 7; o.giro = 0; tropiezo = 0.75; mira = 0; agachado = 0; }
    function cuadro(now) {
      var dt = Math.min(2, (now - ult) / 16.7); ult = now; t += dt / 60;
      var v0 = 5.2 + t * .07; vel = tropiezo > 0 ? v0 * .45 : v0;
      vy -= .62 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0;
      if (agachado > 0) {
        agachado = Math.max(0, agachado - dt / 60);
        /* sigue agachado mientras el letrero le pasa por encima */
        if (cosas.some(function (o) { return o.tipo === 'g' && !o.hit && o.x < (ang ? 46 : 70) + 150 && o.x + 156 > (ang ? 46 : 70) + 20; })) agachado = Math.max(agachado, .12);
      }
      if (tropiezo > 0) tropiezo = Math.max(0, tropiezo - dt / 60);
      if (mira > 0) mira = Math.max(0, mira - dt / 60);
      sigMira -= dt / 60;
      prox -= dt / 60;
      if (prox <= 0) {
        alt++;
        if (t > 4 && alt % 3 === 0) cosas.push({ tipo: 'g', x: W + 30 });
        else { var im = d.imprevistos[Math.floor(Math.random() * d.imprevistos.length)]; cosas.push({ tipo: 'i', x: W + 30, im: im }); }
        /* monedas en arco: de una a tres, arriba, solo se alcanzan saltando */
        var nm = 1 + Math.floor(Math.random() * 3), mx = W + 150 + Math.random() * 60, my = 190 + Math.random() * 45;
        for (var q = 0; q < nm; q++) cosas.push({ tipo: 'm', x: mx + q * 52, y: my + (q === 1 ? 22 : 0) });
        /* separación mínima en tiempo: lo que dura un salto (≈0,85 s) más tiempo de reacción; tras un préstamo, además lo que tarda en pasar el letrero */
        prox = Math.max(1.45, 1.95 - t * .008) + Math.random() * .45 + (t > 4 && alt % 3 === 0 ? .35 : 0);
      }
      /* de vez en cuando T-bit mira a quien juega, solo si no viene nada cerca */
      var cerca = cosas.some(function (o) { return o.tipo !== 'm' && !o.hit && o.x > 60 && o.x < 330; });
      if (sigMira <= 0 && y === 0 && !agachado && !tropiezo && !cerca) { mira = 0.9; sigMira = 6 + Math.random() * 4; }
      if (cerca && mira > 0) mira = 0;
      ctx.clearRect(0, 0, W, H);
      /* fachadas al fondo, base sobre el borde de la acera */
      if (fondoIm.complete && fondoIm.naturalWidth) {
        var fh = base * 3.8, fw = fh * fondoIm.naturalWidth / fondoIm.naturalHeight, off = (t * 40 * 5.2 + t * t * 1.4) % fw;
        for (var fx = -off; fx < W; fx += fw) ctx.drawImage(fondoIm, fx, base - fh, fw, fh);
        ctx.fillStyle = 'rgba(255,248,236,.38)'; ctx.fillRect(0, 0, W, base);
      }
      /* acera ancha: T-bit y los obstáculos van sobre ella, delante de las casas */
      ctx.fillStyle = '#E4CFAA'; ctx.fillRect(0, base, W, H - base); ctx.fillStyle = '#1F2547'; ctx.fillRect(0, base, W, 3);
      ctx.fillStyle = '#CDB48C'; ctx.fillRect(0, H - 12, W, 12); ctx.fillStyle = '#1F2547'; ctx.fillRect(0, H - 13, W, 2.5);
      ctx.fillStyle = 'rgba(31,37,71,.22)'; var lp = (t * 60 * 5.2) % 90; for (var k = -1; k < W / 90 + 1; k++) ctx.fillRect(k * 90 - lp, base + 3, 2.5, H - 16 - base);
      /* hoja de 9 cuadros de 200×220: 0–3 carrera, 4 salto, 5 agachado, 6 tropiezo, 7 recupera, 8 mira a la cámara */
      fase += dt * vel * .045;
      var corre = !(y > 0 || tropiezo > 0 || agachado > 0 || mira > 0);
      var pose = y > 0 ? 4 : tropiezo > 0 ? (tropiezo > .38 ? 6 : 7) : agachado > 0 ? 5 : mira > 0 ? 8 : Math.floor(fase) % 4;
      var PH = 165, PW = PH * 200 / 220, px = ang ? 46 : 70, py = suelo - PH - y + 4;
      ctx.fillStyle = 'rgba(31,37,71,.2)'; ctx.beginPath(); ctx.ellipse(px + PW / 2, suelo + 2, 30 - Math.min(18, y / 6), 5, 0, 0, 7); ctx.fill();
      if (corre && ciclo.complete && ciclo.naturalWidth) ctx.drawImage(ciclo, (Math.floor(fase * 1.5) % 6) * 200, 0, 200, 220, px, py, PW, PH);
      else if (hoja.complete && hoja.naturalWidth) ctx.drawImage(hoja, pose * 200, 0, 200, 220, px, py, PW, PH);
      var caja = pose === 5 ? { l: px + 34, r: px + PW - 30, t: suelo - 80, b: suelo } : { l: px + 40, r: px + PW - 32, t: py + 16, b: py + PH - 6 };
      cosas.forEach(function (o) {
        o.x -= vel * dt;
        if (o.tipo === 'm') {
          var oy = suelo - o.y - 44; if (imMon.complete) ctx.drawImage(imMon, o.x, oy, 44, 44);
          if (!o.tomada && o.x < caja.r && o.x + 44 > caja.l && oy < caja.b && oy + 44 > caja.t) { o.tomada = true; fondo += d.moneda || 50000; }
        } else if (o.tipo === 'i') {
          var s = 76, ic = icos[o.im.ico];
          if (o.hit) { o.x += o.vx * dt; o.vy -= .7 * dt; o.dy = (o.dy || 0) + o.vy * dt; o.giro += .2 * dt; }
          var oy2 = suelo - s - (o.dy || 0);
          if (!o.hit) { ctx.fillStyle = 'rgba(31,37,71,.2)'; ctx.beginPath(); ctx.ellipse(o.x + s / 2, suelo + 2, s / 2, 5, 0, 0, 7); ctx.fill(); }
          ctx.save(); if (o.hit) ctx.globalAlpha = Math.max(0, 1 + (o.dy || 0) / 60); ctx.translate(o.x + s / 2, oy2 + s / 2); ctx.rotate(o.giro || 0);
          if (ic && ic.complete) ctx.drawImage(ic, -s / 2, -s / 2, s, s);
          ctx.restore();
          if (!o.hit) texto(o.im.t, o.x + s / 2, oy2 - 12, ang ? 21 : 19);
          if (!o.hit && !o.pas && o.x < caja.r - 4 && o.x + s > caja.l + 4 && caja.b > oy2 + 10) {
            chocar(o);
            if (fondo >= o.im.v) { fondo -= o.im.v; cubiertos++; m.innerHTML = esc(o.im.t) + ': ' + pesos(o.im.v) + '. Se tropezó, pero lo pagó su fondo.'; }
            else { deuda += o.im.v - fondo; fondo = 0; m.innerHTML = esc(o.im.t) + ': ' + pesos(o.im.v) + '. Se tropezó y el fondo no alcanzó: le tocó pedir prestado.'; }
          }
          if (!o.hit && !o.pas && o.x + s < caja.l) { o.pas = true; saltados++; }
        } else {
          /* préstamo gota a gota: letrero a la altura de la cabeza; se esquiva agachándose */
          var gw = 156, gh = 60;
          if (o.hit) { o.x += o.vx * dt; o.vy -= .7 * dt; o.dy = (o.dy || 0) + o.vy * dt; o.giro += .12 * dt; }
          var gy = suelo - 152 - (o.dy || 0);
          ctx.save(); if (o.hit) ctx.globalAlpha = Math.max(0, 1 + (o.dy || 0) / 60); ctx.translate(o.x + gw / 2, gy + gh / 2); ctx.rotate(o.giro || 0); ctx.translate(-gw / 2, -gh / 2);
          ctx.strokeStyle = '#1F2547'; ctx.lineWidth = 2.5; ctx.fillStyle = '#FDE2DA'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, gw, gh, 12) : ctx.rect(0, 0, gw, gh); ctx.fill(); ctx.stroke();
          if (imGota.complete) ctx.drawImage(imGota, 8, 8, 44, 44);
          ctx.font = '400 ' + (ang ? 19 : 18) + 'px "Atkinson Hyperlegible", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#1F2547'; ctx.fillText('Préstamo', 58, 26); ctx.fillText('gota a gota', 58, 48);
          ctx.restore();
          if (!o.hit && !o.pas && o.x < caja.r - 6 && o.x + gw > caja.l + 6 && caja.t < gy + gh - 4 && caja.b > gy + 4) {
            chocar(o); deuda += d.gota || 200000; m.innerHTML = 'Se tropezó con un préstamo gota a gota: ' + pesos(d.gota || 200000) + ' de deuda con intereses altísimos. Agáchese para esquivarlos.';
          }
          if (!o.hit && !o.pas && o.x + gw < caja.l) { o.pas = true; saltados++; }
        }
      });
      cosas = cosas.filter(function (o) { return o.x > -140 && o.x < W + 400 && !o.tomada && (o.dy || 0) > -60; });
      var tc = ang ? 23 : 20;
      cartel('Fondo: ' + pesos(fondo), 12, 10, tc, 'left', '#DDF2EC', '#1E7A4E'); cartel('Deuda: ' + pesos(deuda), W - 12, 10, tc, 'right', '#FCDCD3', '#B5321C');
      pie.innerHTML = '<span>Tiempo <b>' + Math.max(0, Math.ceil((d.segundos || 45) - t)) + ' s</b></span><span>Esquivados <b>' + saltados + '</b></span>';
      if (!corr) return;
      if (t >= (d.segundos || 45)) { terminar(); return; }
      raf = requestAnimationFrame(cuadro);
    }
    function terminar() {
      corr = false; portadaR('Toque para correr otra vez');
      var txt = deuda === 0 ? '¡Llegó sin deudas! Terminó con ' + pesos(fondo) + ' en el fondo y esquivó ' + saltados + ' obstáculos. ' : 'Terminó con una deuda de ' + pesos(deuda) + '. Salte los imprevistos, agáchese ante los préstamos y recoja monedas: eso es el fondo. ';
      m.innerHTML = txt + esc(d.final || '');
      if (deuda === 0) api.ganar(saltados >= (d.dorada || 20) ? 0 : 1, 'Carrera sin deudas', d.final || '');
    }
    function empezar() { if (corr) return; iniciar(); corr = true; ult = performance.now(); raf = requestAnimationFrame(cuadro); }
    var p0 = null, usado = false;
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!corr) { empezar(); return; } p0 = e.clientY; usado = false; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
    cv.addEventListener('pointermove', function (e) { if (p0 == null || usado) return; var dy = e.clientY - p0; if (dy > 22) { agachar(); usado = true; } else if (dy < -22) { saltar(); usado = true; } });
    cv.addEventListener('pointerup', function () { if (p0 != null && !usado) saltar(); p0 = null; });
    cv.style.touchAction = 'none';
    cv._estado = function () { return { cosas: cosas, y: y, deuda: deuda, t: t, vel: vel, saltados: saltados }; };
    cv.setAttribute('tabindex', '0');
    cv.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'ArrowUp') { e.preventDefault(); if (!corr) empezar(); else saltar(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); agachar(); }
    });
    var portadaR = A.util.portada(tab, 'Toque la calle para empezar a correr', function () { empezar(); cv.focus(); });
    /* Antes de empezar se ve la calle con T-bit listo, no un tablero vacío. */
    function previa() { if (corr) return; iniciar(); ult = performance.now(); cuadro(ult); }
    [fondoIm, ciclo, hoja].forEach(function (i) { i.addEventListener('load', previa); }); previa();
  });

  /* ======================= 8. HUERTA DEL INTERÉS (mecánica de granja por turnos) =======================
     datos: { capital, costo, tasa, meta, anios, ofertas:[{t}], final } */
  A.juego('huerta', function (cuerpo, d, api) {
    var c = ui(cuerpo, '.hu{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 8px;max-width:480px;margin:0 auto;padding:12px 10px 10px;border:2.5px solid var(--tinta);border-radius:18px;background:linear-gradient(180deg,#FFF3D6 0,#E4F4EC 45%,#BFE8DA 100%)}' +
      '.hu button{display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;cursor:pointer;padding:0;font:inherit;color:var(--tinta);min-width:0}.hu button i{display:block;width:100%;aspect-ratio:1;background:url(assets/arte/juegos/huerta.svg) 0 0/500% 100% no-repeat;transition:transform .15s}.hu button:active i{transform:scale(.95)}' +
      '.hu button span{font-size:clamp(12px,3.4vw,14px);background:#fff;border:1.5px solid var(--tinta);border-radius:99px;padding:0 8px;white-space:nowrap}.hu button.vacia span{background:transparent;border-style:dashed}' +
      '.hu-cal{display:flex;align-items:center;gap:12px;margin-top:10px;border:0;background:none;padding:0;font:inherit;color:var(--tinta);cursor:pointer;text-align:left}.hu-cal img{width:64px;height:64px;transition:transform .35s}.hu-cal.pasa img{transform:rotateX(360deg)}.hu-cal:disabled{opacity:.5;cursor:default}' +
      '.hu-re{border:2px solid var(--tinta);border-radius:99px;background:#fff;width:40px;height:40px;padding:0;font-weight:400;font-size:20px;line-height:1;font-family:inherit;color:var(--tinta);cursor:pointer;margin-left:auto;flex:0 0 auto}.hu-fila{display:flex;align-items:center;gap:8px}' +
      '.hu-oferta{border:2.5px dashed #C2452F;border-radius:16px;background:#FDE2DA;padding:10px 14px;margin-top:10px}.hu-oferta .g3-btns{justify-content:flex-start}');
    var tab = h('div', { class: 'hu' }), pie = h('div', { class: 'g3-pie' }), ofe = h('div');
    c.appendChild(pie); c.appendChild(tab);
    var fila = h('div', { class: 'hu-fila' }), bA = h('button', { type: 'button', class: 'hu-cal', 'aria-label': 'Pasar un año' }), bR = h('button', { type: 'button', class: 'hu-re', title: 'Empezar de nuevo', 'aria-label': 'Empezar de nuevo' }, '↺');
    bA.innerHTML = '<img src="' + ICO + 'calendario.svg" alt=""><span data-cal></span>';
    fila.appendChild(bA); fila.appendChild(bR); c.appendChild(fila); c.appendChild(ofe);
    var m = msgBox(c, 'Toque un cajón vacío para sembrar ' + pesos(d.costo) + '. Cada año la plata sembrada crece ' + (d.tasa * 100).toLocaleString('es-CO') + ' %. Toque el calendario para pasar un año y toque una planta para cosecharla.');
    function etapa(a) { return a < 1 ? 1 : a < 3 ? 2 : a < 6 ? 3 : 4; }
    var par, caja, anio, estafa;
    function iniciar() { par = [0, 0, 0, 0, 0, 0].map(function () { return null; }); caja = d.capital; anio = 0; estafa = false; ofe.innerHTML = ''; bA.disabled = false; pintar(); }
    function total() { return caja + par.reduce(function (s, p) { return s + (p ? p.v : 0); }, 0); }
    function pintar() {
      tab.innerHTML = '';
      par.forEach(function (p, i) {
        var b = h('button', { type: 'button', 'aria-label': p ? 'Planta con ' + pesos(p.v) + ', toque para cosechar' : 'Parcela vacía, toque para sembrar' });
        if (p) b.innerHTML = '<i style="background-position:' + (etapa(p.a) * 25) + '% 0"></i><span>' + pesos(p.v) + '</span>';
        else { b.className = 'vacia'; b.innerHTML = '<i></i><span>Sembrar</span>'; }
        b.addEventListener('click', function () { tocar(i); }); tab.appendChild(b);
      });
      pie.innerHTML = '<span>Bolsillo: ' + pesos(caja) + '</span><span>Total: ' + pesos(total()) + ' / meta ' + pesos(d.meta) + '</span>';
      bA.querySelector('[data-cal]').innerHTML = anio >= d.anios ? 'Pasaron los ' + d.anios + ' años' : 'Año ' + anio + ' de ' + d.anios + '<small style="display:block;font-size:13px;opacity:.75">Toque el calendario para pasar un año</small>';
    }
    function tocar(i) {
      if (anio >= d.anios) return;
      var p = par[i];
      if (!p) { if (caja < d.costo) { m.textContent = 'No le alcanza para sembrar. Pase un año o coseche una planta.'; return; } caja -= d.costo; par[i] = { v: d.costo, a: 0 }; m.innerHTML = 'Sembró ' + pesos(d.costo) + '. Déjela crecer.'; }
      else { caja += p.v; par[i] = null; m.innerHTML = 'Cosechó ' + pesos(p.v) + '. ' + (p.a < 3 ? 'Ojo: cosechar temprano corta el interés compuesto.' : 'Creció ' + pesos(p.v - d.costo) + ' en ' + p.a + ' años.'); }
      pintar();
    }
    bA.addEventListener('click', function () {
      if (anio >= d.anios) return;
      bA.classList.remove('pasa'); void bA.offsetWidth; bA.classList.add('pasa');
      anio++; par.forEach(function (p) { if (p) { p.v = Math.round(p.v * (1 + d.tasa)); p.a++; } });
      ofe.innerHTML = '';
      if (Math.random() < .35 && d.ofertas && d.ofertas.length) {
        var o = d.ofertas[Math.floor(Math.random() * d.ofertas.length)];
        ofe.innerHTML = '<div class="hu-oferta"><b>Le llegó una oferta:</b> «' + esc(o.t) + '»<div class="g3-btns"><button class="boton claro" type="button" data-s>Meter todo el bolsillo</button><button class="boton" type="button" data-n>Ignorar y verificar</button></div></div>';
        ofe.querySelector('[data-s]').addEventListener('click', function () { estafa = true; caja = 0; par = par.map(function () { return null; }); ofe.innerHTML = ''; m.innerHTML = '<b>Era una pirámide:</b> se perdió todo lo que metió, huerta incluida. Toque «Empezar de nuevo». Las promesas de ganancia rápida y garantizada son señal de estafa.'; pintar(); });
        ofe.querySelector('[data-n]').addEventListener('click', function () { ofe.innerHTML = ''; m.innerHTML = '<b>Bien hecho.</b> Ninguna entidad vigilada promete duplicar la plata rápido.'; });
      } else m.innerHTML = 'Pasó el año ' + anio + '. Sus plantas crecieron ' + (d.tasa * 100).toLocaleString('es-CO') + '\u00a0%.';
      pintar();
      if (anio >= d.anios) {
        bA.disabled = true; ofe.innerHTML = '';
        var tt = total();
        m.innerHTML = 'Terminó con ' + pesos(tt) + '. ' + (tt >= d.meta ? '<b>¡Llegó a la meta!</b> ' : 'Le faltó para la meta: siembre temprano y coseche tarde. ') + esc(d.final || '');
        if (tt >= d.meta) api.ganar(estafa ? 1 : 0, 'Huerta cosechada', d.final || '');
      }
    });
    bR.addEventListener('click', iniciar);
    iniciar();
  });

  /* ======================= 9. PALABRA DEL DÍA (mecánica de adivinar la palabra) =======================
     datos: { palabras:[{p:'PLAZO', pista}], intentos, final } */
  A.juego('palabra', function (cuerpo, d, api) {
    var c = ui(cuerpo, '.pa-g{display:grid;gap:6px;justify-content:center;margin:6px auto}.pa-f{display:grid;grid-template-columns:repeat(5,clamp(44px,13vw,58px));gap:6px}.pa-f span{aspect-ratio:1;border:2.5px solid var(--linea, #C9C2B2);border-radius:10px;display:flex;align-items:center;justify-content:center;font:400 clamp(1.3rem,6vw,1.8rem)/1 Fraunces,serif;background:#fff;text-transform:uppercase}' +
      '.pa-f span.ll{border-color:var(--tinta)}.pa-f span.v{background:#4BB79D;border-color:#2E8C78;color:#fff}.pa-f span.a{background:#F4C34D;border-color:#C79318}.pa-f span.g{background:#B8BCCB;border-color:#8E93A6;color:#fff}' +
      '.pa-k{display:grid;gap:5px;margin-top:10px}.pa-k div{display:flex;gap:4px;justify-content:center}.pa-k button{flex:1;max-width:44px;min-height:48px;border:2px solid var(--tinta);border-radius:9px;background:#fff;font-weight:400;font-size:15px;line-height:1;font-family:inherit;cursor:pointer;padding:0}.pa-k button.w{flex:1.7;max-width:76px;font-size:11px}.pa-k button.v{background:#4BB79D;color:#fff}.pa-k button.a{background:#F4C34D}.pa-k button.g{background:#B8BCCB;color:#fff}.pa-pista{text-align:center;font-weight:400}');
    var P = d.palabras, ronda = 0, fallos = 0, filas, fila, txt, fin;
    var pista = h('p', { class: 'pa-pista' }), gr = h('div', { class: 'pa-g' }), kb = h('div', { class: 'pa-k' }), pie = h('div', { class: 'g3-pie' });
    c.appendChild(pie); c.appendChild(pista); c.appendChild(gr); c.appendChild(kb);
    var m = msgBox(c, 'Adivine la palabra de cinco letras. Azul: letra en su sitio. Ocre: está en la palabra pero en otro sitio. Gris: no está.');
    var teclas = {};
    ['QWERTYUIOP', 'ASDFGHJKLÑ', '<ZXCVBNM>'].forEach(function (r) {
      var f = h('div'); r.split('').forEach(function (ch) {
        var b = h('button', { type: 'button', class: ch === '<' || ch === '>' ? 'w' : '' }, ch === '<' ? 'Borrar' : ch === '>' ? 'Enviar' : ch);
        b.addEventListener('click', function () { tecla(ch === '<' ? 'Backspace' : ch === '>' ? 'Enter' : ch); });
        if (ch.length === 1 && ch !== '<' && ch !== '>') teclas[ch] = b; f.appendChild(b);
      }); kb.appendChild(f);
    });
    function nuevaRonda() {
      fin = false; fila = 0; txt = ''; gr.innerHTML = ''; filas = [];
      for (var i = 0; i < (d.intentos || 6); i++) { var f = h('div', { class: 'pa-f' }); for (var j = 0; j < 5; j++) f.appendChild(h('span', null, '')); gr.appendChild(f); filas.push(f); }
      Object.keys(teclas).forEach(function (k) { teclas[k].className = ''; });
      pista.textContent = 'Pista: ' + P[ronda].pista; pie.innerHTML = '<span>Palabra ' + (ronda + 1) + ' de ' + P.length + '</span><span>Sin resolver: ' + fallos + '</span>';
    }
    function pinta() { var s = filas[fila].children; for (var j = 0; j < 5; j++) { s[j].textContent = txt[j] || ''; s[j].className = txt[j] ? 'll' : ''; } }
    function tecla(k) {
      if (fin) return;
      if (k === 'Backspace') { txt = txt.slice(0, -1); pinta(); return; }
      if (k === 'Enter') { if (txt.length < 5) { m.textContent = 'Faltan letras: son cinco.'; return; } evaluar(); return; }
      k = k.toUpperCase(); if (/^[A-ZÑ]$/.test(k) && txt.length < 5) { txt += k; pinta(); }
    }
    function evaluar() {
      var sol = P[ronda].p, res = ['g', 'g', 'g', 'g', 'g'], resto = sol.split('');
      for (var i = 0; i < 5; i++) if (txt[i] === sol[i]) { res[i] = 'v'; resto[i] = null; }
      for (var j = 0; j < 5; j++) if (res[j] !== 'v') { var p = resto.indexOf(txt[j]); if (p >= 0) { res[j] = 'a'; resto[p] = null; } }
      var s = filas[fila].children;
      res.forEach(function (r, i) { s[i].className = r; var tk = teclas[txt[i]]; if (tk && tk.className !== 'v') { if (r === 'v' || !tk.className || (tk.className === 'g' && r === 'a')) tk.className = r; } });
      if (txt === sol) { fin = true; m.innerHTML = '<b>¡' + sol + '!</b> ' + esc(P[ronda].por || ''); siguiente(); return; }
      fila++; txt = '';
      if (fila >= filas.length) { fin = true; fallos++; m.innerHTML = 'La palabra era <b>' + sol + '</b>. ' + esc(P[ronda].por || ''); siguiente(); }
    }
    function siguiente() {
      setTimeout(function () {
        ronda++;
        if (ronda < P.length) { nuevaRonda(); return; }
        pie.innerHTML = '<span>¡Terminó las ' + P.length + ' palabras!</span><span>Sin resolver: ' + fallos + '</span>';
        m.innerHTML += ' ' + esc(d.final || '');
        api.ganar(fallos === 0 ? 0 : 1, 'Palabras resueltas', d.final || '');
      }, 1600);
    }
    c.setAttribute('tabindex', '0');
    c.addEventListener('keydown', function (e) { if (e.target.tagName === 'BUTTON' && e.key === 'Enter') return; if (e.key === 'Enter' || e.key === 'Backspace' || /^[a-zA-ZñÑ]$/.test(e.key)) { e.preventDefault(); tecla(e.key); } });
    nuevaRonda();
  });

  /* ======================= 10. LA RACHA (mecánica de la serpiente) =======================
     datos: { meta, comida:['billete','cafe','carrito'], final } */
  A.juego('serpiente', function (cuerpo, d, api) {
    var c = ui(cuerpo);
    var N = 14, S = 32, cv = h('canvas', { width: String(N * S), height: String(N * S), 'aria-label': 'Tablero: la racha de días registrando' });
    var tab = h('div', { class: 'g3-tab', style: 'max-width:448px;margin:0 auto;background:#DFF3E9 url(assets/arte/juegos/parque.svg) center/100% 100% no-repeat' }); tab.appendChild(cv); c.appendChild(tab);
    var pie = h('div', { class: 'g3-pie', style: 'max-width:448px;margin:10px auto' }); c.appendChild(pie);
    var m = msgBox(c, 'Toque el parque para empezar y deslice el dedo hacia donde quiere ir. Cada gasto que registra alarga su racha de días. Llegue a ' + (d.meta || 12) + ' días. Si choca contra el borde o contra su propia racha, empieza de nuevo.');
    var moneda = img(ICO + 'moneda.svg'), ctx = cv.getContext('2d'), imgs = (d.comida || ['billete', 'cafe', 'carrito']).map(function (k) { return img(ICO + k + '.svg'); });
    var cuerpoS, dir, prox, comida, timer, muertes = 0, vivo = false;
    function iniciar() { cuerpoS = [[6, 7], [5, 7], [4, 7]]; dir = [1, 0]; prox = [1, 0]; ponerComida(); vivo = true; clearInterval(timer); timer = setInterval(paso, 190); pp(); }
    function ponerComida() { do { comida = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N), i: Math.floor(Math.random() * imgs.length) }; } while (cuerpoS.some(function (p) { return p[0] === comida.x && p[1] === comida.y; })); }
    function pp() { pie.innerHTML = '<span>Racha: ' + (cuerpoS.length - 3) + ' de ' + (d.meta || 12) + ' días</span><span>Reintentos: ' + muertes + '</span>'; }
    function paso() {
      if (!(prox[0] === -dir[0] && prox[1] === -dir[1])) dir = prox;
      var cab = [cuerpoS[0][0] + dir[0], cuerpoS[0][1] + dir[1]];
      if (cab[0] < 0 || cab[1] < 0 || cab[0] >= N || cab[1] >= N || cuerpoS.some(function (p) { return p[0] === cab[0] && p[1] === cab[1]; })) {
        clearInterval(timer); vivo = false; muertes++; pp(); m.innerHTML = 'Se cortó la racha. No pasa nada: toque el parque y vuelva a empezar, como en la vida real.'; dibujar(); portadaS('Toque para jugar otra vez'); return;
      }
      cuerpoS.unshift(cab);
      if (cab[0] === comida.x && cab[1] === comida.y) {
        ponerComida(); pp();
        if (cuerpoS.length - 3 >= (d.meta || 12)) { clearInterval(timer); vivo = false; dibujar(); m.innerHTML = '<b>¡' + (d.meta || 12) + ' días seguidos!</b> ' + esc(d.final || ''); api.ganar(muertes <= 2 ? 0 : 1, 'Racha cumplida', d.final || ''); return; }
      } else cuerpoS.pop();
      dibujar();
    }
    function dibujar() {
      ctx.clearRect(0, 0, N * S, N * S);
      var im = imgs[comida.i]; if (im.complete) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(comida.x * S + S / 2, comida.y * S + S / 2, S / 2 + 1, 0, 7); ctx.fill(); ctx.drawImage(im, comida.x * S - 1, comida.y * S - 1, S + 2, S + 2); }
      for (var i = cuerpoS.length - 1; i >= 0; i--) {
        var p = cuerpoS[i];
        if (i === 0) { ctx.fillStyle = '#202749'; ctx.beginPath(); ctx.arc(p[0] * S + S / 2, p[1] * S + S / 2, S / 2, 0, 7); ctx.fill(); }
        else if (moneda.complete) ctx.drawImage(moneda, p[0] * S + 1, p[1] * S + 1, S - 2, S - 2);
      }
      var c0 = cuerpoS[0]; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c0[0] * S + S / 2 + dir[0] * 5 - dir[1] * 6, c0[1] * S + S / 2 + dir[1] * 5 - dir[0] * 6, 3.5, 0, 7); ctx.arc(c0[0] * S + S / 2 + dir[0] * 5 + dir[1] * 6, c0[1] * S + S / 2 + dir[1] * 5 + dir[0] * 6, 3.5, 0, 7); ctx.fill();
    }
    var D = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
    cv.setAttribute('tabindex', '0');
    cv.addEventListener('keydown', function (e) { var k = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }[e.key]; if (k) { e.preventDefault(); if (!vivo) iniciar(); prox = D[k]; } });
    var x0, y0; cv.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; if (!vivo) iniciar(); });
    cv.addEventListener('pointerup', function (e) { var dx = e.clientX - x0, dy = e.clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; prox = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? D.r : D.l) : (dy > 0 ? D.d : D.u); });
    cuerpoS = [[6, 7], [5, 7], [4, 7]]; dir = [1, 0]; comida = { x: 10, y: 7, i: 0 }; pp();
    imgs[0].onload = dibujar; moneda.onload = dibujar; dibujar();
    var portadaS = A.util.portada(tab, 'Toque el tablero para empezar', function () { if (!vivo) iniciar(); });
  });

  /* ======================= RECORRIDO CON CAPTURAS REALES DE FINIX =======================
     datos: { paradas:[{img, n, como, t, m}] } */
  A.juego('capturas', function (cuerpo, d, api) {
    var c = ui(cuerpo, '.cp{display:grid;gap:16px}@media(min-width:760px){.cp{grid-template-columns:270px 1fr;align-items:start}}' +
      '.cp-tel{width:min(270px,78vw);margin:0 auto;border:8px solid #2A2E45;border-radius:34px;background:#000;overflow:hidden;box-shadow:0 10px 26px rgba(32,39,73,.25)}.cp-tel img{display:block;width:100%;height:auto}' +
      '.cp-chips{display:flex;flex-wrap:wrap;gap:6px}.cp-chips button{border:2px solid var(--tinta);border-radius:99px;background:#fff;padding:6px 12px;font-weight:400;font-size:14px;line-height:1.2;font-family:inherit;cursor:pointer;min-height:40px}.cp-chips button.visto{background:var(--menta-suave)}.cp-chips button[aria-pressed=true]{background:var(--tinta);color:#fff}' +
      '.cp-info{border:2px solid var(--tinta);border-radius:16px;background:#fff;padding:14px 16px;margin-top:12px}.cp-info h4{margin:0 0 4px}.cp-info .como{font-size:14px;color:#2E8C78;font-weight:400;margin:0 0 6px}.cp-info .mod{font-size:14px;color:var(--tinta-2);margin:8px 0 0}');
    var g = h('div', { class: 'cp' }), tel = h('div', { class: 'cp-tel' }), der = h('div'), chips = h('div', { class: 'cp-chips', role: 'group', 'aria-label': 'Secciones de Finix' }), info = h('div', { class: 'cp-info', 'aria-live': 'polite' });
    var im = h('img', { alt: '' }); tel.appendChild(im);
    der.appendChild(chips); der.appendChild(info); g.appendChild(tel); g.appendChild(der); c.appendChild(g);
    var pie = h('div', { class: 'g3-pie' }); c.appendChild(pie);
    var vistos = {}, botones = [];
    d.paradas.forEach(function (pa, i) { var b = h('button', { type: 'button', 'aria-pressed': 'false' }, esc(pa.n)); b.addEventListener('click', function () { ver(i); }); chips.appendChild(b); botones.push(b); var pre = new Image(); pre.src = 'assets/finix/' + pa.img + '.webp'; });
    function ver(i) {
      var pa = d.paradas[i]; vistos[i] = 1;
      im.src = 'assets/finix/' + pa.img + '.webp'; im.alt = 'Pantalla real de Finix: ' + pa.n;
      botones.forEach(function (b, k) { b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); if (vistos[k]) b.classList.add('visto'); });
      info.innerHTML = '<h4>' + esc(pa.n) + '</h4><p class="como">' + pa.como + '</p><p style="margin:0">' + pa.t + '</p><p class="mod">Lo practicó en: ' + esc(pa.m) + '</p>';
      var n = Object.keys(vistos).length; pie.innerHTML = '<span>Pantallas vistas: ' + n + ' de ' + d.paradas.length + '</span>';
      if (n === d.paradas.length && window.AFDE) { AFDE.marcar('j:' + api.id, 'hecho'); pie.innerHTML += '<span>¡Recorrido completo!</span>'; }
    }
    ver(0);
  });

  /* ======================= REGISTRO POR CHAT (mismo flujo y mismas respuestas del bot de Finix) =======================
     datos: { rubros:[...], meta, sugerencias:[...] } */
  A.juego('chatfinix', function (cuerpo, d, api) {
    var c = ui(cuerpo, '.cf{max-width:420px;margin:0 auto;border:8px solid #2A2E45;border-radius:30px;background:#0B0B0F;overflow:hidden}.cf-top{background:#15161C;color:#F3E9D2;padding:10px 14px;display:flex;align-items:center;gap:10px}.cf-top img{width:30px}.cf-top b{display:block;color:#E3A72F}.cf-top small{color:#9BA1A6}' +
      '.cf-log{height:340px;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px}.cf-m{max-width:84%;padding:8px 11px;border-radius:14px;font-size:15px;line-height:1.4;white-space:pre-line}.cf-bot{background:#1E2030;color:#F3E9D2;align-self:flex-start;border-bottom-left-radius:4px}.cf-yo{background:#E3A72F;color:#1A1A1A;align-self:flex-end;border-bottom-right-radius:4px}' +
      '.cf-in{display:flex;gap:8px;padding:10px;background:#15161C}.cf-in input{flex:1;min-width:0;border:1px solid #3A3F5C;border-radius:99px;background:#0B0B0F;color:#fff;padding:10px 14px;font:inherit}.cf-in button{border:0;border-radius:99px;background:#E3A72F;color:#1A1A1A;font-weight:400;padding:0 16px;cursor:pointer}' +
      '.cf-sug{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}.cf-sug button{border:2px solid var(--tinta);border-radius:99px;background:#fff;padding:5px 11px;font-weight:400;font-size:14px;font-family:inherit;cursor:pointer}');
    var cf = h('div', { class: 'cf' });
    cf.innerHTML = '<div class="cf-top"><img src="assets/marca/finix-marca.svg" alt=""><div><b>Finix</b><small>Registro por chat</small></div></div><div class="cf-log" aria-live="polite"></div><form class="cf-in"><input type="text" aria-label="Escriba su mensaje" placeholder="Ej.: gasté 20mil en mercado" autocomplete="off"><button type="submit">Enviar</button></form>';
    c.appendChild(cf);
    var sug = h('div', { class: 'cf-sug' }); (d.sugerencias || []).forEach(function (t) { var b = h('button', { type: 'button' }, esc(t)); b.addEventListener('click', function () { enviar(t); }); sug.appendChild(b); }); c.appendChild(sug);
    var pie = h('div', { class: 'g3-pie' }); c.appendChild(pie);
    var log = cf.querySelector('.cf-log'), inp = cf.querySelector('input'), R = d.rubros, borrador = null, hechos = 0, meta = d.meta || 3;
    function fmt(n) { return Math.round(n).toLocaleString('es-CO'); }
    function burbuja(t, yo) { var m = h('div', { class: 'cf-m ' + (yo ? 'cf-yo' : 'cf-bot') }); m.textContent = t; log.appendChild(m); log.scrollTop = log.scrollHeight; }
    function norm(t) { return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
    var STOP = { de: 1, del: 1, la: 1, el: 1, los: 1, las: 1, y: 1, en: 1, a: 1, al: 1 };
    function pal(t) { return norm(t).split(/[^a-z0-9]+/).filter(function (w) { return w && !STOP[w]; }); }
    function lev(a, b) { var dp = []; for (var i = 0; i <= a.length; i++) { dp[i] = [i]; } for (var j = 0; j <= b.length; j++) dp[0][j] = j; for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]); return dp[a.length][b.length]; }
    function rubros(t) {
      var ws = pal(t); return R.filter(function (r) { return pal(r).some(function (rw) { return ws.some(function (w) { return w === rw || (rw.length >= 5 && w.length >= 4 && lev(w, rw) <= 1); }); }); });
    }
    function monto(t) { var m = t.match(/(\d[\d.,]*)\s*(mil|k)?/i); if (!m) return null; var n = Number(m[1].replace(/[.,]/g, '')); if (m[2]) n *= 1000; return n || null; }
    function confirmar(a, r) { return 'Vas a registrar $' + fmt(a) + ' en ' + r + '. Responde "sí" para confirmar, dime otro rubro, o "cancelar".'; }
    function enviar(t) {
      t = String(t).trim(); if (!t) return; burbuja(t, true); inp.value = '';
      setTimeout(function () { responder(t); }, 450);
    }
    function responder(t) {
      var n = norm(t).trim();
      if (borrador) {
        if (n === 'cancelar') { borrador = null; burbuja('Listo, cancelé eso.'); return; }
        if (borrador.rubro && /^(si|sí|s|ok|dale|listo)$/.test(n)) { burbuja('Anoté $' + fmt(borrador.monto) + ' en ' + borrador.rubro + ' ✅'); borrador = null; hechos++; pp(); return; }
        var rs = rubros(t);
        if (rs.length === 1) { borrador.rubro = rs[0]; burbuja(confirmar(borrador.monto, rs[0])); return; }
        if (rs.length > 1) { burbuja('Tienes varios rubros parecidos — ¿cuál de estos? ' + rs.join(', ') + '.'); return; }
        burbuja(borrador.rubro ? 'No te entendí — responde "sí" para confirmar $' + fmt(borrador.monto) + ' en ' + borrador.rubro + ', dime otro rubro, o "cancelar".' : 'No reconozco ese rubro — dime uno de estos: ' + R.join(', ') + '. O escribe "cancelar".');
        return;
      }
      if (n === 'consulta') { burbuja('¿Qué quieres consultar?\n1. Notificaciones pendientes\n2. Fuentes de ingreso\n3. Activos líquidos\n4. Activos financieros (CDTs, bonos…)\n5. Compromisos ineludibles\n6. Gastos programados\n7. Mis deseos (metas)\n8. Presupuesto por rubro'); return; }
      var a = monto(t);
      if (!a) { burbuja('¡Hola, Marta! 👋 Puedes escribirme un gasto (ej. "gasté 20mil en mercado") o escribir "consulta" para ver tu panorama financiero.'); return; }
      var rs2 = rubros(t);
      if (rs2.length === 1) { borrador = { monto: a, rubro: rs2[0] }; burbuja(confirmar(a, rs2[0])); return; }
      borrador = { monto: a, rubro: null };
      burbuja(rs2.length > 1 ? 'Anoté el monto: $' + fmt(a) + '. Tienes varios rubros parecidos — ¿cuál de estos? ' + rs2.join(', ') + '.' : 'Anoté el monto: $' + fmt(a) + '. ¿A qué rubro? Opciones: ' + R.join(', ') + '.');
    }
    function pp() { pie.innerHTML = '<span>Gastos anotados: ' + Math.min(hechos, meta) + ' de ' + meta + '</span>'; if (hechos >= meta && window.AFDE) { AFDE.marcar('j:' + api.id, 'hecho'); pie.innerHTML += '<span>¡Práctica completa!</span>'; } }
    cf.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); enviar(inp.value); });
    burbuja('¡Hola, Marta! 👋 Puedes escribirme un gasto (ej. "gasté 20mil en mercado") o escribir "consulta" para ver tu panorama financiero.'); pp();
  });
})();
