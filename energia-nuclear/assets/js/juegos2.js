/* AFDEcourse_001 · Juegos de los módulos 2 a 9 (TvetLABS)
   Se juegan tocando o con teclado. Nunca se pierde: se gana con estrella dorada o plateada. */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h, barajar = A.util.barajar;
  function css(cuerpo, txt) { cuerpo.appendChild(h('style', null, txt)); }
  /* Campos de cifras: muestran los puntos de miles y de millón mientras se escribe. */
  function miles(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function num(i) { return +String(i.value).replace(/\D/g, '') || 0; }
  function formatear(i) {
    var pos = i.selectionStart == null ? i.value.length : i.selectionStart;
    var antes = i.value.slice(0, pos).replace(/\D/g, '').length;
    var dig = i.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    i.value = dig ? miles(dig) : '';
    var k = 0, p2 = 0; while (p2 < i.value.length && k < antes) { if (/\d/.test(i.value[p2])) k++; p2++; }
    if (document.activeElement === i) try { i.setSelectionRange(p2, p2); } catch (e) {}
  }
  document.addEventListener('input', function (e) { if (e.target.matches && e.target.matches('input[data-cifra]')) formatear(e.target); }, true);
  function campo(v, extra) { return '<input type="text" inputmode="numeric" autocomplete="off" data-cifra value="' + miles(v || 0) + '"' + (extra || '') + '>'; }
  A.util.miles = miles; A.util.num = num; A.util.campo = campo;

  /* ===================== CLASIFICA (banda que baja) =====================
     Mecánica de juego de clasificar objetos que caen: cada gasto baja por la banda
     y usted toca la canasta correcta antes de que llegue al fondo.
     datos: { canastas:[{id,t,ico}], items:[{t,ico,c,por}], segundos, final } */
  A.juego('clasifica', function (cuerpo, d, api) {
    var JA = 'assets/arte/juegos/';
    css(cuerpo, '.cla{display:grid;gap:13px}.cla-banda{height:clamp(170px,28vh,240px);background:linear-gradient(rgba(255,248,236,.35),rgba(255,248,236,.35)),url(' + JA + 'mercado.svg) center bottom/cover no-repeat}' +
      '.cla-ficha{position:absolute;left:50%;top:-140px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;width:min(80%,300px);text-align:center;pointer-events:none}' +
      '.cla-ficha img{width:64px;height:64px;filter:drop-shadow(0 3px 0 rgba(31,37,71,.25))}' +
      '.cla-ficha span{position:relative;background:#FFFDF7;border:2px solid var(--tinta);border-radius:10px;padding:5px 12px 5px 22px;line-height:1.2;font-size:clamp(14px,3.8vw,16px)}.cla-ficha span::before{content:"";position:absolute;left:8px;top:50%;width:7px;height:7px;margin-top:-3.5px;border-radius:50%;border:2px solid var(--tinta);background:var(--oro-suave)}' +
      '.cla-ficha small{display:block;color:#4A5070;font-size:.9em}' +
      '.cla-ficha.cae{animation:cla-cae var(--dur,7s) linear forwards}@keyframes cla-cae{to{top:calc(100% - 4px);transform:translate(-50%,-100%)}}' +
      '.cla-ficha.bien span{background:var(--menta-suave)}.cla-ficha.mal span{background:#FDE2DA}.cla-ficha.va{transition:transform .45s ease-in,opacity .45s;opacity:0}' +
      '.cla-canastas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 8px}@media(min-width:620px){.cla-canastas{grid-template-columns:repeat(6,minmax(0,1fr))}}' +
      '.cla-canastas button{display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;padding:0;font:inherit;font-size:clamp(12px,3.3vw,14px);line-height:1.15;font-weight:400;color:var(--tinta);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}' +
      '.cla-canastas .cn{position:relative;width:100%;max-width:120px;aspect-ratio:200/180;background:url(' + JA + 'canasta.svg) center/100% 100% no-repeat;transition:transform .15s}' +
      '.cla-canastas .cn img{position:absolute;left:37%;top:61.5%;width:26%;height:auto}' +
      '.cla-canastas button:active .cn{transform:translateY(3px) scale(.97)}.cla-canastas button:disabled{cursor:default}.cla-canastas button.recibe .cn{animation:cla-rec .5s}@keyframes cla-rec{30%{transform:translateY(5px) scale(1.06,.94)}70%{transform:translateY(-3px)}}' +
      '.cla-canastas button.falla .cn{animation:cla-no .4s}@keyframes cla-no{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}' +
      '.cla-pie{justify-content:space-between}');
    var caja = h('div', { class: 'cla' });
    var banda = h('div', { class: 'cla-banda hj-panel', 'aria-live': 'polite' });
    var canastas = h('div', { class: 'cla-canastas' });
    var pie = h('div', { class: 'cla-pie hj-marcador' }, '<span>Clasificados <b data-b>0</b> de ' + d.items.length + '</span><span>Por repetir <b data-m>0</b></span>');
    var globo = A.globoTbit('T-bit', 'Toque la banda del mercado para empezar.');
    var aprende = globo.querySelector('.hj-dice');
    function tono(c) { globo.className = 'hj-tbit ' + (c || ''); }
    caja.appendChild(banda); caja.appendChild(pie); caja.appendChild(canastas); caja.appendChild(globo);
    cuerpo.appendChild(caja);
    d.canastas.forEach(function (c) {
      var b = h('button', { type: 'button', disabled: '', 'data-c': c.id }, '<span class="cn">' + (c.ico ? '<img src="' + c.ico + '" alt="">' : '') + '</span><span>' + c.t + '</span>');
      b.addEventListener('click', function () { elegir(c.id); });
      canastas.appendChild(b);
    });
    var cola, actual, ficha, bien, fallos, timer, ocupado;
    function botones(on) { canastas.querySelectorAll('button').forEach(function (b) { b.disabled = !on; }); }
    function empezar() {
      cola = barajar(d.items); bien = 0; fallos = 0;
      pie.querySelector('[data-b]').textContent = 0; pie.querySelector('[data-m]').textContent = 0;
      banda.scrollIntoView({behavior:'smooth',block:'center'});
      siguiente();
    }
    function siguiente() {
      clearTimeout(timer); banda.innerHTML = ''; ocupado = false;
      if (!cola.length) { botones(false); fin(); return; }
      actual = cola.shift();
      ficha = h('div', { class: 'cla-ficha' }, (actual.ico ? '<img src="' + actual.ico + '" alt="">' : '') + '<span>' + actual.t + (actual.v ? '<small>' + actual.v + '</small>' : '') + '</span>');
      var seg = Math.max(4, (d.segundos || 8) - bien * 0.25);
      ficha.style.setProperty('--dur', seg + 's');
      banda.appendChild(ficha);
      requestAnimationFrame(function () { ficha.classList.add('cae'); });
      botones(true);
      timer = setTimeout(function () { resolver(null); }, seg * 1000);
    }
    function elegir(id) { if (!ocupado) resolver(id); }
    function resolver(id) {
      ocupado = true; clearTimeout(timer); botones(false);
      var nombre = d.canastas.filter(function (c) { return c.id === actual.c; })[0].t;
      if (id === actual.c) {
        bien++; ficha.classList.add('bien');
        tono('bien'); aprende.innerHTML = '¡Bien! ' + actual.t + ' va en ' + nombre + '. ' + (actual.por || '');
      } else {
        fallos++; ficha.classList.add('mal'); cola.push(actual);
        tono('aun'); aprende.innerHTML = (id === null ? 'Se le pasó. ' : 'Todavía no. ') + actual.t + ' va en ' + nombre + '. ' + (actual.por || '') + ' Volverá a pasar.';
      }
      pie.querySelector('[data-b]').textContent = bien; pie.querySelector('[data-m]').textContent = fallos;
      ficha.style.animationPlayState = 'paused';
      var bc = id && canastas.querySelector('[data-c="' + id + '"]');
      if (bc) { bc.classList.remove('recibe', 'falla'); void bc.offsetWidth; bc.classList.add(id === actual.c ? 'recibe' : 'falla'); }
      if (id === actual.c && bc) {
        var f = ficha, rb = banda.getBoundingClientRect(), rf = f.getBoundingClientRect(), rc = bc.querySelector('.cn').getBoundingClientRect();
        setTimeout(function () {
          var dx = (rc.left + rc.width / 2) - (rf.left + rf.width / 2), dy = (rc.top + rc.height / 3) - (rf.top + rf.height / 2);
          f.style.animation = 'none'; f.style.top = (rf.top - rb.top) + 'px'; f.style.transform = 'translateX(-50%)';
          void f.offsetWidth; f.classList.add('va'); f.style.transform = 'translate(calc(-50% + ' + dx + 'px),' + dy + 'px) scale(.3)';
        }, 650);
      }
      setTimeout(siguiente, 1500);
    }
    function fin() {
      banda.innerHTML = '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:400;text-align:center;padding:13px">Banda vacía: clasificó los ' + d.items.length + ' gastos.</div>';
      api.ganar(fallos <= (d.tolerancia || 2) ? 0 : 1, 'Clasificación completa', d.final || '');
      setTimeout(function () { portadaC('Toque para jugar otra vez'); }, 1800);
    }
    var portadaC = A.util.portada(banda, 'Toque el tablero para empezar', empezar);
  });
})();

/* ===================== CALCULADORA DEL GASTO HORMIGA ===================== */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h;
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  A.juego('hormiga', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.hor{display:grid;gap:13px}@media(min-width:760px){.hor{grid-template-columns:1fr 1fr;align-items:start}}' +
      '.hor label{display:block;font-weight:400;margin-bottom:4px}.hor input[type=range]{width:100%;accent-color:#202749}.hor .val{font-family:var(--display,inherit);font-size:1.6rem;font-weight:400}' +
      '.hor-res{border:2.5px solid var(--tinta);border-radius:18px;background:var(--oro-suave);padding:13px 18px}.hor-res .dato{font-size:clamp(2rem,8vw,3rem)}.hor-eq{display:flex;gap:10px;align-items:center;margin-top:8px}.hor-eq img{width:44px;height:44px}' +
      '.hor-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.hor-chips button{border:2px solid var(--tinta);border-radius:99px;background:#fff;padding:5px 12px;font:inherit;font-weight:400;cursor:pointer}.hor-chips button[aria-pressed=true]{background:var(--menta-suave)}'));
    var c = h('div', { class: 'hor' });
    var izq = h('div', { class: 'pila' });
    izq.innerHTML = '<div><label>¿Qué gasto pequeño repite?</label><div class="hor-chips" data-ch></div></div>' +
      '<div><label for="hor-m">Valor de cada vez: <span class="val" data-vm></span></label><input id="hor-m" type="range" min="1000" max="30000" step="500" value="4500"></div>' +
      '<div><label for="hor-f">Veces por semana: <span class="val" data-vf></span></label><input id="hor-f" type="range" min="1" max="14" step="1" value="5"></div>';
    var res = h('div', { class: 'hor-res', 'aria-live': 'polite' });
    c.appendChild(izq); c.appendChild(res); cuerpo.appendChild(c);
    var ch = izq.querySelector('[data-ch]');
    d.opciones.forEach(function (o, i) {
      var b = h('button', { type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false' }, o.t);
      b.addEventListener('click', function () { ch.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); m.value = o.v; f.value = o.f; calc(true); });
      ch.appendChild(b);
    });
    var m = izq.querySelector('#hor-m'), f = izq.querySelector('#hor-f'), tocado = false;
    function calc(usuario) {
      var mes = m.value * f.value * 52 / 12, ano = mes * 12;
      izq.querySelector('[data-vm]').textContent = pesos(m.value);
      izq.querySelector('[data-vf]').textContent = f.value;
      var eq = d.equivalencias.filter(function (e) { return ano >= e.desde; }).pop();
      res.innerHTML = '<p style="margin:0">Al mes se van</p><div class="dato">' + pesos(mes) + '</div><p style="margin:0">y en un año</p><div class="dato" style="color:#B5452F">' + pesos(ano) + '</div>' +
        (eq ? '<div class="hor-eq"><img src="' + eq.ico + '" alt=""><p style="margin:0">Con eso alcanza para ' + eq.t + '.</p></div>' : '') +
        '<p class="nota" style="margin-top:8px">No se trata de dejar de tomarse el tinto: se trata de decidirlo sabiendo cuánto suma.</p>';
      if (usuario && !tocado) { tocado = true; A.marcar('j:' + api.id, 'hecho'); }
    }
    m.addEventListener('input', function () { calc(true); }); f.addEventListener('input', function () { calc(true); });
    calc(false);
  });
})();

/* ===================== TRES SOBRES (llenar frascos) =====================
   Mecánica de los juegos de llenar frascos: se vierte el ingreso, ficha por ficha,
   en tres frascos hasta que cada uno quede entre sus dos rayas y no sobre nada.
   datos: { niveles:[{quien, ingreso, ficha, nota, frascos:[{t,min,max,color}]}], final } */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h;
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  A.juego('sobres', function (cuerpo, d, api) {
    var ART = 'assets/arte/', Y0 = 70, Y1 = 284, ALTO = Y1 - Y0;
    var CUERPO = 'M48 48 L152 48 L152 54 C152 60, 158 64, 166 68 C173 71, 178 78, 178 88 L178 262 A26 26 0 0 1 152 288 L48 288 A26 26 0 0 1 22 262 L22 88 C22 78, 27 71, 34 68 C42 64, 48 60, 48 54 Z';
    cuerpo.appendChild(h('style', null, '.sob-cab{display:flex;flex-direction:column;gap:8px}.sob-ing{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;border:2px solid var(--tinta);border-radius:99px;padding:4px 14px 4px 6px;background:#fff;transition:background .2s}.sob-ing img{width:30px;height:30px}.sob-ing.cero{background:var(--menta-suave)}' +
      '.sob-fr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:13px}.sob-f{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center;min-width:0}' +
      '.sob-vaso{display:block;width:100%;max-width:150px;aspect-ratio:2/3;touch-action:none;cursor:ns-resize;border-radius:18px;outline:none}.sob-vaso:focus-visible{box-shadow:0 0 0 3px var(--oro)}' +
      '.sob-vaso .agua{transition:y .25s,height .25s}.sob-f.ok .sob-vaso .zona{fill:#BFE8DA;fill-opacity:.55}' +
      '.sob-f .t{font-size:15px;line-height:1.2;margin-top:4px}.sob-f .m{font-size:clamp(13px,3.7vw,15px);border-radius:99px;padding:1px 7px;transition:background .2s}.sob-f.ok .m{background:var(--menta-suave);box-shadow:inset 0 0 0 1.5px #2E8C78}' +
      '.sob-nota{margin-top:13px;background:var(--menta-suave);border:2px solid var(--tinta);border-radius:13px;padding:8px 13px}'));
    var nivel = 0, fallos = 0, ultimo = '', cab = h('div', { class: 'sob-cab' }), fr = h('div', { class: 'sob-fr' }), nota = h('div', { class: 'sob-nota', 'aria-live': 'polite' });
    cuerpo.appendChild(cab); cuerpo.appendChild(fr); cuerpo.appendChild(nota);
    var L, val, avanzando = false;
    function yDe(v) { return Y1 - ALTO * v / L.ingreso; }
    function armar() {
      L = d.niveles[nivel]; val = L.frascos.map(function () { return 0; }); ultimo = ''; avanzando = false;
      fr.innerHTML = '';
      L.frascos.forEach(function (f, i) {
        var c = h('div', { class: 'sob-f' }), id = 'sobc' + nivel + i;
        var yMin = yDe(f.min), yMax = yDe(f.max);
        c.innerHTML = '<svg class="sob-vaso" viewBox="0 0 200 300" role="slider" tabindex="0" aria-label="Frasco de ' + f.t + '" aria-valuemin="0" aria-valuemax="' + L.ingreso + '" aria-valuenow="0">' +
          '<defs><clipPath id="' + id + '"><path d="' + CUERPO + '"/></clipPath>' +
          '<pattern id="' + id + 'p" width="44" height="30" patternUnits="userSpaceOnUse" y="4"><image href="' + ART + 'iconos/moneda.svg" x="2" y="1" width="28" height="28"/><image href="' + ART + 'iconos/moneda.svg" x="24" y="16" width="26" height="26" opacity=".85"/></pattern></defs>' +
          '<g clip-path="url(#' + id + ')"><rect class="zona" x="0" y="' + yMax + '" width="200" height="' + (yMin - yMax) + '" fill="#202749" fill-opacity=".07"/>' +
          '<rect class="agua" x="0" y="' + Y1 + '" width="200" height="0" fill="' + f.color + '"/><rect class="agua monedas" x="0" y="' + Y1 + '" width="200" height="0" fill="url(#' + id + 'p)" opacity=".55"/>' +
          '<rect class="agua borde" x="0" y="' + Y1 + '" width="200" height="0" fill="#fff" fill-opacity=".35"/></g>' +
          '<image href="' + ART + 'juegos/frasco.svg" x="0" y="0" width="200" height="300"/>' +
          '<g stroke="#202749" stroke-width="3.5" stroke-dasharray="9 6" stroke-linecap="round"><line x1="26" x2="174" y1="' + yMin + '" y2="' + yMin + '"/><line x1="26" x2="174" y1="' + yMax + '" y2="' + yMax + '"/></g>' +
          '<g fill="#202749"><path d="M184 ' + (yMin - 7) + 'l12 7-12 7z"/><path d="M184 ' + (yMax - 7) + 'l12 7-12 7z"/></g></svg>' +
          '<span class="t">' + f.t + '</span><span class="m" data-m>' + pesos(0) + '</span>';
        var vaso = c.querySelector('svg'), arrastra = false;
        function aValor(ev) {
          var r = vaso.getBoundingClientRect(), y = (ev.clientY - r.top) / r.height * 300;
          var v = Math.round((Y1 - y) / ALTO * L.ingreso / L.ficha) * L.ficha;
          poner(i, v);
        }
        vaso.addEventListener('pointerdown', function (ev) { if (avanzando) return; arrastra = true; vaso.setPointerCapture(ev.pointerId); aValor(ev); });
        vaso.addEventListener('pointermove', function (ev) { if (arrastra) aValor(ev); });
        function soltar() { if (!arrastra) return; arrastra = false; revisar(); }
        vaso.addEventListener('pointerup', soltar); vaso.addEventListener('pointercancel', soltar);
        vaso.addEventListener('keydown', function (ev) {
          var s = ev.key === 'ArrowUp' || ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowDown' || ev.key === 'ArrowLeft' ? -1 : 0;
          if (!s || avanzando) return; ev.preventDefault(); poner(i, val[i] + s * L.ficha); revisar();
        });
        fr.appendChild(c);
      });
      nota.textContent = L.nota.replace(/ %/g, '\u00a0%') + ' Ponga el dedo en cada frasco y súbalo o bájelo para llenarlo.';
      pintar();
    }
    function libre() { return L.ingreso - val.reduce(function (a, b) { return a + b; }, 0); }
    function poner(i, v) {
      var tope = val[i] + libre();
      v = Math.max(0, Math.min(v, tope));
      if (v !== val[i]) { val[i] = v; pintar(); }
    }
    function pintar() {
      var l = libre();
      cab.innerHTML = '<span>Nivel ' + (nivel + 1) + ' de ' + d.niveles.length + ' · ' + L.quien + '</span><span class="sob-ing' + (l === 0 ? ' cero' : '') + '"><img src="assets/arte/iconos/billete.svg" alt="">Por repartir: ' + pesos(l) + '</span>';
      [].forEach.call(fr.children, function (c, i) {
        var y = yDe(val[i]), alto = Y1 + 6 - y;
        [].forEach.call(c.querySelectorAll('.agua'), function (r) {
          var b = r.classList.contains('borde');
          r.setAttribute('y', val[i] ? y : Y1 + 6); r.setAttribute('height', val[i] ? (b ? 6 : alto) : 0);
        });
        c.querySelector('svg').setAttribute('aria-valuenow', val[i]);
        c.querySelector('[data-m]').textContent = pesos(val[i]);
        var f = L.frascos[i]; c.classList.toggle('ok', val[i] >= f.min && val[i] <= f.max);
      });
    }
    function revisar() {
      if (avanzando || libre() > 0) return;
      var estado = val.join(','); if (estado === ultimo) return; ultimo = estado;
      var malos = L.frascos.filter(function (f, i) { return val[i] < f.min || val[i] > f.max; });
      if (malos.length) { fallos++; nota.textContent = 'Ya repartió todo, pero revise ' + malos.map(function (f) { return '«' + f.t + '»'; }).join(' y ') + ': el nivel debe quedar entre las dos rayas. Baje un frasco para subir otro.'; return; }
      nota.textContent = '¡Frascos listos! ' + (L.bien || '');
      avanzando = true;
      if (nivel < d.niveles.length - 1) setTimeout(function () { nivel++; armar(); }, 2400);
      else api.ganar(fallos <= (d.tolerancia || 2) ? 0 : 1, 'Presupuesto repartido', d.final || '');
    }
    armar();
  });
})();

/* ===================== MES MÁS BAJO (ingreso variable) ===================== */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h;
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  A.juego('mesbajo', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.mb{display:grid;gap:13px}@media(min-width:760px){.mb{grid-template-columns:1.2fr 1fr;align-items:start}}.mb-m{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
      '.mb-m label{display:flex;flex-direction:column;font-weight:400;font-size:14px;gap:3px}.mb-m input{font:inherit;font-weight:400;border:2.5px solid var(--tinta);border-radius:10px;padding:8px;width:100%;min-width:0}' +
      '.mb-b{display:flex;align-items:flex-end;gap:6px;height:120px;margin-top:8px}.mb-b i{flex:1;background:var(--oro);border:2px solid var(--tinta);border-radius:6px 6px 0 0}.mb-b i.min{background:var(--coral)}' +
      '.mb-r{border:2.5px solid var(--tinta);border-radius:18px;background:var(--oro-suave);padding:13px 18px}'));
    var c = h('div', { class: 'mb' }), izq = h('div'), res = h('div', { class: 'mb-r', 'aria-live': 'polite' });
    var meses = h('div', { class: 'mb-m' }), barras = h('div', { class: 'mb-b', 'aria-hidden': 'true' });
    d.meses.forEach(function (m) { meses.appendChild(h('label', null, m.t + window.AFDE.util.campo(m.v))); });
    izq.appendChild(meses); izq.appendChild(barras); c.appendChild(izq); c.appendChild(res); cuerpo.appendChild(c);
    var tocado = false;
    function calc(u) {
      var v = [].map.call(meses.querySelectorAll('input'), function (i) { return window.AFDE.util.num(i); });
      var min = Math.min.apply(null, v), max = Math.max.apply(null, v), prom = v.reduce(function (a, b) { return a + b; }, 0) / v.length;
      barras.innerHTML = v.map(function (x) { return '<i class="' + (x === min ? 'min' : '') + '" style="height:' + (max ? 100 * x / max : 0) + '%"></i>'; }).join('');
      res.innerHTML = '<p style="margin:0">Presupuesto base (mes más bajo)</p><div class="dato">' + pesos(min) + '</div><p style="margin:0">Promedio de los meses: <b>' + pesos(prom) + '</b></p>' +
        '<p style="margin-top:8px">Viva con <b>' + pesos(min) + '</b> al mes. En los meses buenos, lo que pase de esa cifra va a un bolsillo de nivelación para cubrir los meses flojos.</p>';
      if (u && !tocado) { tocado = true; A.marcar('j:' + api.id, 'hecho'); }
    }
    meses.addEventListener('input', function () { calc(true); });
    calc(false);
  });
})();

/* ===================== DETECTIVE DE PANTALLAS (objetos ocultos) =====================
   Mecánica de los juegos de encontrar objetos escondidos: en la pantalla de una
   aplicación inventada hay trampas de diseño; se tocan para descubrirlas.
   datos: { pantalla: "html con elementos data-t='clave'", trampas: {clave:{n,t}}, final } */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h;
  A.juego('detective', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.det{display:grid;gap:13px;align-items:start}@media(min-width:760px){.det{grid-template-columns:minmax(280px,340px) 1fr}}' +
      '.det-tel{border:3px solid var(--tinta);border-radius:30px;background:#14161f;padding:12px;box-shadow:6px 6px 0 var(--tinta)}.det-app{background:#fff;border-radius:20px;padding:12px;display:grid;gap:8px;font-size:14px;position:relative}' +
      '.det-app [data-t]{cursor:pointer;border-radius:10px;outline:0;transition:box-shadow .2s}.det-app [data-t].hallada{box-shadow:0 0 0 3px var(--menta),0 0 0 6px var(--tinta)}' +
      '.det-app .x{cursor:pointer}.det-lista{list-style:none;padding:0;margin:0;display:grid;gap:6px}.det-lista li{border:2px dashed var(--tinta);border-radius:12px;padding:8px 12px;min-height:44px}.det-lista li.ok{border-style:solid;background:var(--menta-suave)}' +
      '.det-msg{background:var(--oro-suave);border:2px solid var(--tinta);border-radius:13px;padding:8px 13px;margin-top:8px}.det-tel .marca{color:#fff;font-weight:400;font-size:12px;text-align:center;margin-bottom:6px;letter-spacing:.1em}'));
    var claves = Object.keys(d.trampas), halladas = {}, errores = 0;
    var c = h('div', { class: 'det' });
    var tel = h('div', { class: 'det-tel' }, '<div class="marca">' + (d.marca || 'APLICACIÓN DE EJEMPLO') + '</div>');
    var app = h('div', { class: 'det-app' }, d.pantalla);
    tel.appendChild(app);
    var der = h('div');
    var lista = h('ol', { class: 'det-lista' });
    claves.forEach(function (k, i) { lista.appendChild(h('li', { 'data-k': k }, 'Trampa ' + (i + 1) + ': sin descubrir')); });
    var msg = h('div', { class: 'det-msg', 'aria-live': 'polite' }, 'Toque en la pantalla del celular cada cosa que lo empuje a gastar. Hay ' + claves.length + ' trampas.');
    der.appendChild(h('p', null, '<b>Encontradas: <span data-n>0</span> de ' + claves.length + '</b>')); der.appendChild(lista); der.appendChild(msg);
    c.appendChild(tel); c.appendChild(der); cuerpo.appendChild(c);
    app.querySelectorAll('[data-t]').forEach(function (el) { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); });
    function tocar(e) {
      var el = e.target.closest('[data-t]');
      if (!el) {
        if (e.target.closest('.det-app')) { errores++; msg.innerHTML = 'Eso no es una trampa: es información normal de la aplicación. Siga buscando.'; }
        return;
      }
      var k = el.dataset.t; if (halladas[k]) return;
      halladas[k] = 1; app.querySelectorAll('[data-t="' + k + '"]').forEach(function (x) { x.classList.add('hallada'); });
      var li = lista.querySelector('[data-k="' + k + '"]'); li.classList.add('ok'); li.innerHTML = '<b>' + d.trampas[k].n + '.</b> ' + d.trampas[k].t;
      var n = Object.keys(halladas).length; der.querySelector('[data-n]').textContent = n;
      msg.innerHTML = '<b>¡Trampa descubierta!</b> ' + d.trampas[k].n + '.';
      if (n === claves.length) api.ganar(errores <= (d.tolerancia || 3) ? 0 : 1, 'Pantalla desarmada', d.final || '');
    }
    app.addEventListener('click', function (e) { e.preventDefault(); tocar(e); });
    app.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(e); } });
  });
})();

/* ===================== PREGUNTAS CON CARTAS (selección) =====================
   datos: { preguntas:[{q, ops:[texto], ok: índice o [índices], por}], final } */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h;
  A.juego('preguntas', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.pre-q{font-weight:400;font-size:1.1rem;margin:0 0 10px}.pre-ops{display:grid;gap:8px}@media(min-width:620px){.pre-ops{grid-template-columns:1fr 1fr}}' +
      '.pre-ops button{text-align:left;border:2.5px solid var(--tinta);border-radius:14px;background:#fff;padding:10px 14px;font:inherit;cursor:pointer;min-height:52px;box-shadow:0 3px 0 var(--tinta)}.pre-ops button.ok{background:var(--menta-suave)}.pre-ops button.no{background:#FDE2DA}' +
      '.pre-por{margin-top:10px;background:var(--oro-suave);border:2px solid var(--tinta);border-radius:13px;padding:8px 13px}.pre-n{font-weight:400;color:#A8740E;font-size:13px;letter-spacing:.1em;text-transform:uppercase}'));
    var i = 0, errores = 0, caja = h('div', { 'aria-live': 'polite' }); cuerpo.appendChild(caja);
    function ver() {
      var p = d.preguntas[i], oks = [].concat(p.ok), elegidas = 0;
      caja.innerHTML = '<p class="pre-n">Pregunta ' + (i + 1) + ' de ' + d.preguntas.length + '</p><p class="pre-q">' + p.q + '</p>' + (oks.length > 1 ? '<p class="nota">Hay ' + oks.length + ' respuestas correctas.</p>' : '');
      var ops = h('div', { class: 'pre-ops' }); caja.appendChild(ops);
      p.ops.forEach(function (t, k) {
        var b = h('button', { type: 'button' }, t);
        b.addEventListener('click', function () {
          if (b.disabled) return; b.disabled = true;
          if (oks.indexOf(k) >= 0) { b.classList.add('ok'); elegidas++; } else { b.classList.add('no'); errores++; }
          if (elegidas === oks.length) {
            ops.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
            caja.appendChild(h('div', { class: 'pre-por' }, 'Así es. ' + p.por));
            var bs = h('button', { class: 'boton', type: 'button', style: 'margin-top:10px' }, i < d.preguntas.length - 1 ? 'Siguiente pregunta' : 'Terminar');
            bs.addEventListener('click', function () { if (i < d.preguntas.length - 1) { i++; ver(); } else { caja.innerHTML = '<div class="pre-por">' + (d.final || '') + '</div>'; api.ganar(errores <= (d.tolerancia || 1) ? 0 : 1, 'Preguntas resueltas', d.final || ''); } });
            caja.appendChild(bs);
          }
        });
        ops.appendChild(b);
      });
    }
    ver();
  });
})();

/* ===================== ORDENAR (torre de prioridades) =====================
   datos: { rondas:[{titulo, nota, campo, orden:'asc'|'desc', por}], items:[{t, saldo, tasa, cuota}], final } */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h, barajar = A.util.barajar;
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  A.juego('ordenar', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.ord-l{list-style:none;padding:0;margin:10px 0 0;display:grid;gap:8px;counter-reset:o}.ord-l li{touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:center;border:2.5px solid var(--tinta);border-radius:14px;background:#fff;padding:8px 10px;box-shadow:0 3px 0 var(--tinta);transition:transform .2s}' +
      '.ord-l li::before{counter-increment:o;content:counter(o);width:30px;height:30px;border-radius:50%;background:var(--oro);display:flex;align-items:center;justify-content:center;font-weight:400;border:2px solid var(--tinta)}' +
      '.ord-l li small{display:block;color:#4A5070}.ord-l .bt{display:flex;flex-direction:column;gap:4px}.ord-l .bt button{width:40px;height:32px;border:2px solid var(--tinta);border-radius:9px;background:var(--oro-suave);font-weight:400;cursor:pointer}' +
      '.ord-l li.arrastra{z-index:3;position:relative;transition:none;box-shadow:4px 6px 0 var(--tinta);background:var(--oro-suave);cursor:grabbing}.ord-asa{width:22px;height:30px;background:radial-gradient(circle,var(--tinta) 2.2px,transparent 2.6px) 0 0/11px 10px;opacity:.55}.ord-l li.ok{background:var(--menta-suave)}.ord-l li.no{background:#FDE2DA}.ord-msg{margin-top:10px;background:var(--menta-suave);border:2px solid var(--tinta);border-radius:13px;padding:8px 13px}'));
    var r = 0, fallos = 0, cab = h('div'), lista = h('ol', { class: 'ord-l' }), msg = h('div', { class: 'ord-msg', 'aria-live': 'polite' });
    var acc = h('div', { class: 'acciones' }), bRev = h('button', { class: 'boton', type: 'button' }, 'Revisar el orden');
    acc.appendChild(bRev); cuerpo.appendChild(cab); cuerpo.appendChild(lista); cuerpo.appendChild(msg); cuerpo.appendChild(acc);
    var orden;
    /* Se arrastra la deuda misma con el dedo (sin flechas). Con teclado: flecha arriba / abajo sobre la deuda enfocada. */
    function pintar() {
      lista.innerHTML = '';
      orden.forEach(function (it, k) {
        var li = h('li', { tabindex: '0', 'aria-label': it.t + '. Puesto ' + (k + 1) + '. Arrastre para cambiarla de puesto' }, '<span><b>' + it.t + '</b><small>Saldo ' + pesos(it.saldo) + ' · Tasa ' + it.tasa.toLocaleString('es-CO') + ' % mensual · Cuota mínima ' + pesos(it.cuota) + '</small></span><i class="ord-asa" aria-hidden="true"></i>');
        li._k = k; lista.appendChild(li);
      });
    }
    function mover(k, j) { if (j < 0 || j >= orden.length) return; var t = orden.splice(k, 1)[0]; orden.splice(j, 0, t); }
    lista.addEventListener('keydown', function (e) {
      var li = e.target.closest('li'); if (!li) return; var k = [].indexOf.call(lista.children, li);
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); var j = k + (e.key === 'ArrowUp' ? -1 : 1); if (j < 0 || j >= orden.length) return; mover(k, j); pintar(); lista.children[j].focus(); }
    });
    var arr = null;
    lista.addEventListener('pointerdown', function (e) {
      var li = e.target.closest('li'); if (!li) return; e.preventDefault();
      arr = { li: li, y0: e.clientY, k: [].indexOf.call(lista.children, li) }; li.classList.add('arrastra'); li.setPointerCapture(e.pointerId);
      [].forEach.call(lista.children, function (x) { x.classList.remove('ok', 'no'); });
    });
    lista.addEventListener('pointermove', function (e) {
      if (!arr) return; var dy = e.clientY - arr.y0; arr.li.style.transform = 'translateY(' + dy + 'px) rotate(-1deg)';
      var hermanos = lista.children, k = arr.k;
      if (dy < 0 && k > 0) { var arriba = hermanos[k - 1], ha = arriba.getBoundingClientRect().height + 8; if (-dy > ha / 2) { mover(k, k - 1); lista.insertBefore(arr.li, arriba); arr.k = k - 1; arr.y0 -= ha; arr.li.style.transform = 'translateY(' + (e.clientY - arr.y0) + 'px) rotate(-1deg)'; } }
      else if (dy > 0 && k < hermanos.length - 1) { var abajo = hermanos[k + 1], hb = abajo.getBoundingClientRect().height + 8; if (dy > hb / 2) { mover(k, k + 1); lista.insertBefore(abajo, arr.li); arr.k = k + 1; arr.y0 += hb; arr.li.style.transform = 'translateY(' + (e.clientY - arr.y0) + 'px) rotate(-1deg)'; } }
    });
    function soltar() { if (!arr) return; arr.li.classList.remove('arrastra'); arr.li.style.transform = ''; arr = null; }
    lista.addEventListener('pointerup', soltar); lista.addEventListener('pointercancel', soltar);
    function ronda() {
      var R = d.rondas[r]; orden = barajar(d.items);
      cab.innerHTML = '<p style="margin:0"><b>Ronda ' + (r + 1) + ' de ' + d.rondas.length + ': ' + R.titulo + '</b></p><p class="nota" style="margin:4px 0 0">' + R.nota + '</p>';
      msg.innerHTML = 'Arrastre cada deuda con el dedo: arriba va la que se paga primero.'; pintar();
    }
    bRev.addEventListener('click', function () {
      var R = d.rondas[r];
      var bien = d.items.slice().sort(function (a, b) { return R.orden === 'asc' ? a[R.campo] - b[R.campo] : b[R.campo] - a[R.campo]; });
      var ok = true;
      [].forEach.call(lista.children, function (li, k) { var b = orden[k][R.campo] === bien[k][R.campo]; li.classList.toggle('ok', b); li.classList.toggle('no', !b); if (!b) ok = false; });
      if (!ok) { fallos++; msg.innerHTML = '<b>Todavía no.</b> Las que están en rojo van en otro puesto. Pista: ' + R.nota; return; }
      msg.innerHTML = '<b>¡Orden correcto!</b> ' + R.por;
      if (r < d.rondas.length - 1) { bRev.disabled = true; setTimeout(function () { r++; bRev.disabled = false; ronda(); }, 2600); }
      else api.ganar(fallos <= (d.tolerancia || 1) ? 0 : 1, 'Deudas ordenadas', d.final || '');
    });
    ronda();
  });

  /* ===================== CALCULADORA DE CUOTAS ===================== */
  A.juego('cuotas', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.cuo{display:grid;gap:13px}@media(min-width:760px){.cuo{grid-template-columns:1fr 1fr;align-items:start}}.cuo label{display:block;font-weight:400;margin-bottom:3px}.cuo input[type=range]{width:100%;accent-color:#202749}.cuo .val{font-weight:400;font-size:1.3rem}' +
      '.cuo-r{border:2.5px solid var(--tinta);border-radius:18px;background:var(--oro-suave);padding:13px 18px}.cuo-barra{display:flex;height:26px;border:2px solid var(--tinta);border-radius:8px;overflow:hidden;margin:8px 0}.cuo-barra i{display:block}'));
    var c = h('div', { class: 'cuo' }), izq = h('div', { class: 'pila' }), res = h('div', { class: 'cuo-r', 'aria-live': 'polite' });
    izq.innerHTML = '<div><label for="cu-p">Precio de contado: <span class="val" data-p></span></label><input id="cu-p" type="range" min="200000" max="5000000" step="50000" value="' + (d.precio || 1200000) + '"></div>' +
      '<div><label for="cu-n">Número de cuotas: <span class="val" data-n></span></label><input id="cu-n" type="range" min="1" max="48" step="1" value="' + (d.cuotas || 24) + '"></div>' +
      '<div><label for="cu-t">Tasa de interés mensual: <span class="val" data-t></span></label><input id="cu-t" type="range" min="0" max="4" step="0.1" value="' + (d.tasa || 2.5) + '"></div>' +
      '<p class="nota">En Colombia la tasa de usura (el tope legal) la publica cada mes la Superintendencia Financiera. Pregunte siempre la tasa efectiva anual y el total a pagar.</p>';
    c.appendChild(izq); c.appendChild(res); cuerpo.appendChild(c);
    var P = izq.querySelector('#cu-p'), N = izq.querySelector('#cu-n'), T = izq.querySelector('#cu-t'), tocado = false;
    function calc(u) {
      var p = +P.value, n = +N.value, i = +T.value / 100;
      var cuota = i === 0 ? p / n : p * i / (1 - Math.pow(1 + i, -n));
      var total = cuota * n, inter = total - p, ea = (Math.pow(1 + i, 12) - 1) * 100;
      izq.querySelector('[data-p]').textContent = pesos(p); izq.querySelector('[data-n]').textContent = n; izq.querySelector('[data-t]').textContent = (+T.value).toLocaleString('es-CO',{minimumFractionDigits:1}) + ' %';
      res.innerHTML = '<p style="margin:0">Cuota mensual</p><div class="dato">' + pesos(cuota) + '</div>' +
        '<p style="margin:6px 0 0">Total que paga: <b>' + pesos(total) + '</b><br>Solo en intereses: <b style="color:#B5452F">' + pesos(inter) + '</b> (' + Math.round(100 * inter / p) + ' % más)</p>' +
        '<div class="cuo-barra" aria-hidden="true"><i style="width:' + (100 * p / total) + '%;background:var(--menta)"></i><i style="flex:1;background:var(--coral)"></i></div>' +
        '<p class="nota" style="margin:0">Verde: el precio. Coral: los intereses. Tasa efectiva anual aproximada: ' + ea.toFixed(1) + ' %.</p>';
      if (u && !tocado) { tocado = true; A.marcar('j:' + api.id, 'hecho'); }
    }
    [P, N, T].forEach(function (x) { x.addEventListener('input', function () { calc(true); }); });
    calc(false);
  });
})();

/* ===================== JUNTE MONEDAS (mecánica 2048) =====================
   Se deslizan las monedas; dos iguales se juntan en una del doble. datos: { meta, final } */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h;
  var COL = { 1: '#FFF1CF', 2: '#FBE3A1', 4: '#F4C34D', 8: '#E3A72F', 16: '#8EC9F0', 32: '#4BB79D', 64: '#F2735A', 128: '#B9A6E8' };
  A.juego('monedas2048', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.m48{max-width:400px;margin:0 auto;touch-action:none;user-select:none}.m48-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;background:linear-gradient(160deg,#F6DDA8,#E9C27A);border:2.5px solid var(--tinta);padding:9px;border-radius:18px;box-shadow:inset 0 3px 0 rgba(255,255,255,.5)}' +
      '.m48-g div{aspect-ratio:1;border-radius:12px;background:rgba(255,248,236,.6);box-shadow:inset 0 2px 4px rgba(122,75,42,.25);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-weight:400;font-size:clamp(12px,3.6vw,16px);color:var(--tinta);text-align:center;line-height:1.05}' +
      '.m48-g div.n{border:2.5px solid var(--tinta);box-shadow:inset 0 -5px 0 rgba(0,0,0,.12)}.m48-g div img{width:52%;height:auto;pointer-events:none}.m48-g div.nueva{animation:m48a .18s}@keyframes m48a{from{transform:scale(.4)}}' +
      '.m48-pie{display:flex;align-items:center;gap:14px;margin-top:10px;font-weight:400;flex-wrap:wrap}.m48-re{border:2px solid var(--tinta);border-radius:99px;background:#fff;width:40px;height:40px;padding:0;font-size:20px;line-height:1;font-family:inherit;color:var(--tinta);cursor:pointer}'));
    var META = d.meta || 32, g, mov, gano = false;
    var w = h('div', { class: 'm48', tabindex: '0', 'aria-label': 'Tablero de monedas. Use las flechas del teclado o deslice.' });
    var grid = h('div', { class: 'm48-g' }), pie = h('div', { class: 'm48-pie' });
    var msg = h('div', { class: 'sob-nota', 'aria-live': 'polite', style: 'margin-top:10px;background:var(--menta-suave);border:2px solid var(--tinta);border-radius:13px;padding:8px 13px' }, d.msg || ('Deslice el tablero con el dedo hacia arriba, abajo o a los lados. Dos monedas iguales se juntan en una del doble. Llegue a la de $' + META + '.000.'));
    var bN = h('button', { class: 'm48-re', type: 'button', title: 'Empezar de nuevo', 'aria-label': 'Empezar de nuevo' }, '↺');
    w.appendChild(grid); w.appendChild(pie); cuerpo.appendChild(w); cuerpo.appendChild(msg);
    function vacias() { var r = []; for (var i = 0; i < 16; i++) if (!g[i]) r.push(i); return r; }
    function nueva() { var v = vacias(); if (!v.length) return -1; var i = v[Math.floor(Math.random() * v.length)]; g[i] = Math.random() < 0.85 ? 1 : 2; return i; }
    function pintar(n) {
      grid.innerHTML = '';
      for (var i = 0; i < 16; i++) {
        var v = g[i], c = h('div', v ? { class: 'n' + (i === n ? ' nueva' : ''), style: 'background:' + (COL[v] || '#202749') + (v > 64 ? ';color:#fff' : '') } : null, v ? '<img src="assets/arte/iconos/' + (v >= 8 ? 'billete' : 'moneda') + '.svg" alt=""><span>$' + v + ' mil</span>' : '');
        grid.appendChild(c);
      }
      var max = Math.max.apply(null, g);
      pie.innerHTML = '<span>Jugadas: ' + mov + '</span><span>Moneda mayor: $' + max + ' mil</span>'; pie.insertBefore(bN, pie.firstChild);
    }
    function empezar() { g = []; for (var i = 0; i < 16; i++) g.push(0); mov = 0; gano = false; nueva(); pintar(nueva()); }
    function linea(a) {
      var x = a.filter(Boolean), out = [];
      for (var i = 0; i < x.length; i++) { if (x[i] === x[i + 1]) { out.push(x[i] * 2); i++; } else out.push(x[i]); }
      while (out.length < 4) out.push(0); return out;
    }
    function mover(dir) {
      var antes = g.join(','), k, r, c, idx, col;
      for (k = 0; k < 4; k++) {
        idx = [];
        for (r = 0; r < 4; r++) {
          if (dir === 'l') idx.push(k * 4 + r); if (dir === 'r') idx.push(k * 4 + 3 - r);
          if (dir === 'u') idx.push(r * 4 + k); if (dir === 'd') idx.push((3 - r) * 4 + k);
        }
        col = linea(idx.map(function (i) { return g[i]; }));
        idx.forEach(function (i, j) { g[i] = col[j]; });
      }
      if (g.join(',') === antes) return;
      mov++; var n = nueva(); pintar(n);
      var max = Math.max.apply(null, g);
      if (!gano && max >= META) { gano = true; msg.innerHTML = '<b>¡Llegó a $' + META + '.000!</b> ' + (d.final || ''); api.ganar(0, 'Fondo armado', d.final || ''); }
      else if (!vacias().length && !puede()) msg.innerHTML = 'El tablero se llenó. Así pasa con la plata suelta: junte de a poco y en orden. Toque «Empezar de nuevo».';
    }
    function puede() { for (var i = 0; i < 16; i++) { if (i % 4 < 3 && g[i] === g[i + 1]) return true; if (i < 12 && g[i] === g[i + 4]) return true; } return false; }
    w.addEventListener('keydown', function (e) { var m = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' }[e.key]; if (m) { e.preventDefault(); mover(m); } });
    var x0, y0;
    grid.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    grid.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; mover(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); });
    bN.addEventListener('click', empezar);
    empezar();
  });

  /* ===================== FONDO + RULETA DE IMPREVISTOS ===================== */
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  A.juego('fondo', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.fon{display:grid;gap:13px}@media(min-width:760px){.fon{grid-template-columns:1fr 1fr;align-items:start}}.fon label{display:flex;justify-content:space-between;gap:8px;font-weight:400;align-items:center}.fon input{font:inherit;font-weight:400;width:9.5em;border:2.5px solid var(--tinta);border-radius:10px;padding:6px 8px;text-align:right}' +
      '.fon-r{border:2.5px solid var(--tinta);border-radius:18px;background:var(--oro-suave);padding:13px 18px}.rul{position:relative;width:min(240px,70vw);aspect-ratio:1;margin:10px auto}.rul svg{width:100%;height:100%;transition:transform 2.6s cubic-bezier(.2,.8,.2,1)}.rul .flecha{position:absolute;left:50%;top:-6px;transform:translateX(-50%);width:0;height:0;border-left:12px solid transparent;border-right:12px solid transparent;border-top:22px solid var(--tinta)}'));
    var c = h('div', { class: 'fon' }), izq = h('div', { class: 'pila' }), der = h('div');
    var ICR = ['casa', 'bombillo', 'mercado', 'bus', 'tarjeta', 'salud', 'utiles'];
    cuerpo.appendChild(h('style', null, '.fon-libreta{background:#fff;padding:40px 12px 10px;background-image:linear-gradient(90deg,transparent 52px,rgba(242,115,90,.5) 52px 54px,transparent 54px)}' +
      '.fon-fila{display:grid!important;grid-template-columns:40px 1fr auto;gap:10px!important;align-items:center;padding:8px 0;border-bottom:2px solid rgba(142,201,240,.8);font-size:15px;line-height:1.25}.fon-fila:last-child{border-bottom:0}.fon-fila img{width:38px;height:38px}' +
      '.fon .fon-fila input{width:7.4em;border:0;border-bottom:2.5px solid var(--tinta);border-radius:0;background:var(--oro-suave);padding:4px 6px;font-family:var(--display);font-size:18px}' +
      '.fon-meta{position:relative;background:var(--oro-suave) var(--trama);padding:40px 14px 14px;display:grid;gap:10px}.fon-meta .fon-alc{position:absolute;right:10px;top:-18px;width:70px;height:70px;filter:drop-shadow(2px 2px 0 rgba(32,39,73,.25))}' +
      '.fon-meta .dato{font-size:clamp(34px,11vw,52px);line-height:1}.fon-meta .hj-marcador span{background:#fff}' +
      '.rc-ley{grid-template-columns:repeat(3,1fr)!important;gap:10px!important;margin-top:14px!important}.rc-ley li{position:relative;flex-direction:column;text-align:center;gap:4px!important;background:#fff;border:2.5px solid var(--tinta);border-radius:10px;box-shadow:3px 3px 0 var(--tinta);padding:0 4px 8px;overflow:hidden;font-size:13px;line-height:1.15;transition:transform .2s}' +
      '.rc-ley li .rc-ilu{display:grid;place-items:center;align-self:stretch;margin:0 -4px;height:52px;background:var(--cielo-suave) var(--trama-oro);border-bottom:2.5px solid var(--tinta)}.rc-ley li:nth-child(even) .rc-ilu{background:var(--coral-suave) var(--trama-oro)}.rc-ley img{width:40px!important;height:40px!important}' +
      '.rc-ley li b{font-family:var(--display);font-weight:600;font-size:14px;color:#B5321C}.rc-ley li.sale{outline:0!important;background:var(--oro-claro)!important;transform:translateY(-4px) rotate(-2deg);box-shadow:4px 6px 0 var(--tinta)}' +
      '.rc-ley li.sale::after{content:"¡Salió!";position:absolute;right:-4px;top:4px;background:var(--coral);color:#fff;border:2px solid var(--tinta);border-radius:4px;padding:0 6px;font-size:12px;transform:rotate(8deg)}' +
      '@media(min-width:520px){.rc-ley li{font-size:14px}.rc-ley li .rc-ilu{height:62px}.rc-ley img{width:48px!important;height:48px!important}}'));
    izq.innerHTML = '<div class="hj-panel fon-libreta"><span class="hj-cartel">Libreta: sus gastos básicos de un mes</span>' + d.rubros.map(function (r, i) { return '<label class="fon-fila"><img src="assets/arte/iconos/' + (r.ico || ICR[i % ICR.length]) + '.svg" alt=""><span>' + r.t + '</span>' + window.AFDE.util.campo(r.v, ' data-i="' + i + '"') + '</label>'; }).join('') + '</div><div class="hj-panel fon-meta" aria-live="polite" data-res></div>';
    /* Ruleta de concurso: escenario, aro con bombillos, disco ilustrado y lengüeta (arte de Gemini). */
    var JA = 'assets/arte/juegos/', n = d.imprevistos.length, ICOS = ['nevera', 'salud', 'billetera', 'celular', 'moto', 'bus'];
    cuerpo.appendChild(h('style', null, '.ruc{position:relative;width:100%;max-width:520px;margin:0 auto;aspect-ratio:1000/700;background:url(' + JA + 'concurso-escenario.svg) center/100% 100% no-repeat;border:3px solid var(--tinta);border-radius:10px;box-shadow:4px 4px 0 var(--tinta);overflow:hidden;container-type:inline-size}' +
      '.ruc .rc-disco{position:absolute;left:26%;top:12.14%;width:48%;height:68.57%;border:0;padding:0;background:none;border-radius:50%;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent}' +
      '.ruc .rc-disco img{width:100%;height:100%;display:block;pointer-events:none}' +
      '.ruc .rc-aro{position:absolute;left:22.7%;top:7.43%;width:54.6%;height:78%;background:url(' + JA + 'ruleta-aro.svg) 0 0/300% 100% no-repeat;pointer-events:none}' +
      '.ruc .rc-aro[data-l="1"]{background-position:50% 0}.ruc .rc-aro[data-l="2"]{background-position:100% 0}' +
      '.ruc .rc-len{position:absolute;left:45.7%;top:4.2%;width:8.6%;aspect-ratio:1;background:url(' + JA + 'concurso-lengueta.svg) center/100% 100% no-repeat;transform-origin:50% 20%;transition:transform .09s ease-out;pointer-events:none;z-index:3}' +
      '.ruc .rc-len.tic{transform:rotate(-24deg);transition:none}' +
      '.rc-letrero{position:relative;width:88%;max-width:460px;margin:-8% auto 0;aspect-ratio:600/260;background:url(' + JA + 'concurso-letrero.svg) center/100% 100% no-repeat;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 10%;gap:1cqw;line-height:1.1;z-index:4;container-type:inline-size}' +
      '.rc-letrero.ver{animation:rc-pop .45s cubic-bezier(.3,1.6,.5,1)}@keyframes rc-pop{0%{transform:scale(.4)}100%{transform:scale(1)}}.rc-letrero small{font-size:4cqw;letter-spacing:.12em;text-transform:uppercase;color:#A8740E}.rc-letrero strong{font-family:var(--display);font-weight:600;font-size:6.6cqw;line-height:1.05}.rc-letrero span{font-family:var(--display);font-size:6cqw;color:#B5321C}' +
      '.ruc.temblor .rc-len{animation:rc-tiembla .12s linear infinite}@keyframes rc-tiembla{50%{transform:rotate(-7deg)}}' +
      '.rc-ley{list-style:none;padding:0;margin:10px auto 0;max-width:520px;display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;font-size:14px;line-height:1.2}.rc-ley li{display:flex;align-items:center;gap:6px}.rc-ley img{width:30px;height:30px;flex:none}' +
      '.rc-ley li.sale{background:var(--oro-suave);border-radius:6px;outline:2px solid var(--tinta)}'));
    der.innerHTML = '<div class="ruc"><button type="button" class="rc-disco rueda-toque" data-g aria-label="Girar la ruleta de imprevistos"><img src="' + JA + 'ruleta-disco.svg" alt=""></button><i class="rc-aro" data-l="0"></i><i class="rc-len"></i></div><div class="rc-letrero" aria-live="polite"><small>Concurso de imprevistos</small><strong>¡Gire la ruleta!</strong></div>' +
      '<ul class="rc-ley">' + d.imprevistos.map(function (im, i) { return '<li data-k="' + i + '"><span class="rc-ilu"><img src="assets/arte/iconos/' + (im.ico || ICOS[i]) + '.svg" alt=""></span>' + im.t + '<b>' + pesos(im.v) + '</b></li>'; }).join('') + '</ul>';
    var anim = window.AFDE.globoTbit('T-bit, animador', '¡Bienvenido al concurso de los imprevistos! Ponga el dedo en la ruleta y gírela con fuerza.');
    var dice = anim.querySelector('.hj-dice'); anim.style.marginTop = '12px'; der.appendChild(anim);
    c.appendChild(izq); c.appendChild(der); cuerpo.appendChild(c);
    var meta = 0, ang = 0, tocado = false, giros = 0;
    function calc(u) {
      var b = 0; izq.querySelectorAll('input').forEach(function (x) { b += window.AFDE.util.num(x); });
      meta = b * 3;
      var res = izq.querySelector('[data-res]');
      res.innerHTML = '<span class="hj-cartel">Meta de su fondo: 3 meses</span><img class="fon-alc" src="assets/arte/iconos/alcancia.svg" alt=""><div class="dato">' + pesos(meta) + '</div><div class="hj-marcador"><span>Gastos básicos al mes: <b>' + pesos(b) + '</b></span></div>';
      res.appendChild(window.AFDE.globoTbit('T-bit calcula', 'Si aparta <span class="nw">' + pesos(meta / 12) + '</span> al mes, completa su fondo en un año. Si es mucho, empiece por el primer escalón: un mes.'));
      if (u && !tocado) { tocado = true; A.marcar('j:' + api.id, 'hecho'); }
    }
    izq.addEventListener('input', function () { calc(true); });
    var ruc = der.querySelector('.ruc'), aro = ruc.querySelector('.rc-aro'), len = ruc.querySelector('.rc-len'), letrero = der.querySelector('.rc-letrero');
    var luz = 0, ritmo = 650, tLuz = 0, ultCasilla = -1, ultAng = 0, ultT = 0, girando = false;
    (function luces(t) { if (t - tLuz > ritmo) { tLuz = t; luz = luz === 1 ? 2 : 1; aro.setAttribute('data-l', luz); } requestAnimationFrame(luces); })(0);
    A.util.rueda(der.querySelector('[data-g]'), ruc.querySelector('.rc-disco img'), n, function (i) {
      girando = false; ruc.classList.remove('temblor');
      var im = d.imprevistos[i], cubre = meta >= im.v;
      ritmo = 90; setTimeout(function () { ritmo = 650; }, 1400);
      letrero.innerHTML = '<small>Le salió</small><strong>' + im.t + '</strong><span>' + pesos(im.v) + '</span>'; letrero.classList.add('ver');
      der.querySelectorAll('.rc-ley li').forEach(function (li) { li.classList.toggle('sale', +li.dataset.k === i); });
      anim.className = 'hj-tbit ' + (cubre ? 'bien' : 'aun');
      dice.innerHTML = cubre ? '¡Tranquilo! Su fondo de ' + pesos(meta) + ' alcanza para este imprevisto sin deudas. Después, se vuelve a llenar.' : 'Su fondo de ' + pesos(meta) + ' todavía no alcanza para este imprevisto. Sin fondo, esto se vuelve tarjeta o préstamo. Por eso se arma de a poco desde ya.';
      giros++; if (giros === 1 && !tocado) { tocado = true; A.marcar('j:' + api.id, 'hecho'); }
    }, function (a) {
      var arriba = ((360 - (a % 360)) % 360 + 360) % 360, k = Math.floor(arriba / (360 / n));
      var t = performance.now(), v = Math.abs(a - ultAng) / Math.max(1, t - ultT); ultAng = a; ultT = t;
      if (!girando && v > .05) { girando = true; letrero.classList.remove('ver'); letrero.innerHTML = '<small>Concurso de imprevistos</small><strong>¿Qué le tocará?</strong>'; anim.className = 'hj-tbit'; dice.textContent = '¡Gira, gira…! ¿Qué imprevisto le tocará?'; der.querySelectorAll('.rc-ley li').forEach(function (li) { li.classList.remove('sale'); }); }
      if (girando) { ritmo = v > .6 ? 110 : v > .2 ? 200 : 320; ruc.classList.toggle('temblor', v < .12 && v > .01); }
      /* la lengüeta hace clic al pasar por cada rayo */
      var rayo = Math.floor(arriba / (360 / n) + .5);
      if (rayo !== ultCasilla) { ultCasilla = rayo; len.classList.add('tic'); requestAnimationFrame(function () { requestAnimationFrame(function () { len.classList.remove('tic'); }); }); }
    }, 0.9988);
    calc(false);
  });
})();

/* ===================== ALERTAS QUE ASOMAN (mecánica de topos) =====================
   Por los huecos asoman mensajes; se tocan solo los que son señales de estafa.
   datos: { mensajes:[{t, estafa:true|false, por}], rondas, final } */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h, barajar = A.util.barajar;
  A.juego('topos', function (cuerpo, d, api) {
    var ART = 'assets/arte/juegos/';
    cuerpo.appendChild(h('style', null, '.top{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 8px;max-width:640px;margin:0 auto;padding:12px 10px;border:2.5px solid var(--tinta);border-radius:18px;background:linear-gradient(rgba(255,248,236,.55),rgba(255,248,236,.55)),url(' + ART + 'calle.svg) center bottom/cover no-repeat}@media(min-width:560px){.top{grid-template-columns:repeat(3,minmax(0,1fr))}}' +
      '.top > div{position:relative;aspect-ratio:1/1.02;background:url(' + ART + 'ventana.svg) center/100% 100% no-repeat;overflow:hidden}' +
      '.top .tv{position:absolute;inset:0;border:0;background:none;padding:0;cursor:pointer;font:inherit;color:var(--tinta)}' +
      '.top .tv i{position:absolute;left:20%;right:20%;top:16.5%;bottom:16%;overflow:hidden;pointer-events:none}' +
      '.top .tv img{position:absolute;left:24%;width:70%;bottom:-80%;transition:bottom .25s ease-out}.top .tv.sale img{bottom:0}' +
      '.top .tv img.sil{filter:brightness(0) invert(.35) sepia(.3) hue-rotate(190deg)}' +
      '.top .tv span{position:absolute;left:2%;right:2%;top:1%;background:#fff;border:2px solid var(--tinta);border-radius:12px;padding:3px 5px;font-size:clamp(10.5px,2.8vw,14px);line-height:1.12;opacity:0;transform:scale(.6);transition:opacity .2s,transform .2s;text-align:center}.top .tv.sale span{opacity:1;transform:none}' +
      '.top .tv span::after{content:"";position:absolute;left:46%;bottom:-8px;border:7px solid transparent;border-top-color:var(--tinta);border-bottom:0}' +
      '.top .tv em{position:absolute;left:50%;bottom:3%;transform:translateX(-50%) rotate(-8deg);font-style:normal;font-size:clamp(11px,3vw,14px);padding:2px 8px;border-radius:8px;border:2.5px solid;background:#fff;white-space:nowrap;z-index:2}' +
      '.top .tv em.m{color:#C2452F}.top .tv em.b{color:#2E8C78}' +
      '.top-pie{max-width:640px;margin-left:auto;margin-right:auto;display:flex;justify-content:space-between;font-weight:400;margin-top:10px}.top-msg{margin-top:10px;background:var(--menta-suave);border:2px solid var(--tinta);border-radius:13px;padding:8px 13px;min-height:48px}'));
    var tab = h('div', { class: 'top' }), pie = h('div', { class: 'top-pie' }), msg = h('div', { class: 'top-msg', 'aria-live': 'polite' }, 'Toque el tablero para empezar. En las ventanas se asoman personas con un mensaje. Si el mensaje es señal de estafa, toque a la persona. Si es una oferta legal, déjela pasar.');
    cuerpo.appendChild(tab); cuerpo.appendChild(pie); cuerpo.appendChild(msg);
    var huecos = []; for (var i = 0; i < 6; i++) { var hh = h('div'); tab.appendChild(hh); huecos.push(hh); }
    var cola, aciertos = 0, errores = 0, perdidas = 0, total = d.mensajes.filter(function (m) { return m.estafa; }).length, timer, corriendo = false;
    function pintarPie() { pie.innerHTML = '<span>Estafas atrapadas: ' + aciertos + ' de ' + total + '</span><span>Errores: ' + (errores + perdidas) + '</span>'; }
    function empezar() {
      cola = barajar(d.mensajes); aciertos = 0; errores = 0; perdidas = 0; total = d.mensajes.filter(function (m) { return m.estafa; }).length;
      corriendo = true; pintarPie(); siguiente();
    }
    function revelar(b, m, sello) {
      var im = b.querySelector('img'); im.classList.remove('sil'); im.src = ART + (m.estafa ? 'estafador.svg' : 'buena-gente.svg');
      b.appendChild(h('em', { class: m.estafa ? 'm' : 'b' }, sello));
    }
    function siguiente() {
      if (!cola.length) { fin(); return; }
      var m = cola.shift(), libres = huecos.filter(function (x) { return !x.firstChild; });
      var hueco = libres[Math.floor(Math.random() * libres.length)];
      var b = h('button', { type: 'button', class: 'tv', 'aria-label': m.t }, '<i><img class="sil" src="' + ART + 'buena-gente.svg" alt=""></i><span>' + m.t + '</span>'); hueco.appendChild(b);
      requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('sale'); }); });
      var tocado = false, espera = 0;
      b.addEventListener('click', function () {
        if (tocado) return; tocado = true;
        if (m.estafa) { aciertos++; revelar(b, m, '¡Estafa atrapada!'); msg.innerHTML = '¡Atrapada! ' + m.por; }
        else { errores++; revelar(b, m, 'Era legal'); msg.innerHTML = 'Ese no era: ' + m.por; }
        pintarPie();
      });
      timer = setTimeout(function () {
        if (!tocado) { tocado = true; espera = 700; if (m.estafa) { perdidas++; revelar(b, m, 'Se escapó'); msg.innerHTML = 'Se escapó una: «' + m.t + '». ' + m.por; pintarPie(); } else revelar(b, m, 'Bien, era legal'); }
        setTimeout(function () { b.classList.remove('sale'); setTimeout(function () { b.remove(); siguiente(); }, 260); }, espera);
      }, d.ms || 2600);
    }
    function fin() {
      corriendo = false; portadaT('Toque para jugar otra vez');
      var e = errores + perdidas;
      msg.innerHTML = 'Atrapó ' + aciertos + ' de ' + total + ' señales de estafa con ' + e + ' errores. ' + (d.final || '');
      if (aciertos >= total - 1) api.ganar(e <= 1 ? 0 : 1, 'Estafas atrapadas', d.final || '');
    }
    var portadaT = A.util.portada(tab, 'Toque el tablero para empezar', empezar);
    pintarPie();
  });

  /* ===================== HUERTA DEL INTERÉS COMPUESTO ===================== */
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  A.juego('compuesto', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.com{display:grid;gap:13px}@media(min-width:760px){.com{grid-template-columns:1fr 1.2fr;align-items:start}}.com label{display:block;font-weight:400}.com input[type=range]{width:100%;accent-color:#202749}.com .val{font-weight:400;font-size:1.2rem}' +
      '.com svg{width:100%;height:auto;border:2.5px solid var(--tinta);border-radius:16px;background:#fff}.com-ley{display:flex;gap:14px;flex-wrap:wrap;font-weight:400;font-size:14px}.com-ley i{display:inline-block;width:14px;height:14px;border-radius:4px;margin-right:5px;vertical-align:-2px;border:2px solid var(--tinta)}'));
    var c = h('div', { class: 'com' }), izq = h('div', { class: 'pila' }), der = h('div');
    izq.innerHTML = '<div><label for="co-a">Ahorro mensual: <span class="val" data-a></span></label><input id="co-a" type="range" min="20000" max="500000" step="10000" value="100000"></div>' +
      '<div><label for="co-t">Rendimiento anual: <span class="val" data-t></span></label><input id="co-t" type="range" min="0" max="12" step="0.5" value="8"></div>' +
      '<div><label for="co-y">Años: <span class="val" data-y></span></label><input id="co-y" type="range" min="1" max="30" step="1" value="10"></div><div class="lamina oro" data-r aria-live="polite"></div>';
    der.innerHTML = '<svg viewBox="0 0 400 240" aria-hidden="true" data-g></svg><div class="com-ley"><span><i style="background:#8EC9F0"></i>Lo que usted puso</span><span><i style="background:#F4C34D"></i>Con interés simple</span><span><i style="background:#4BB79D"></i>Con interés compuesto</span></div>';
    c.appendChild(izq); c.appendChild(der); cuerpo.appendChild(c);
    var a = izq.querySelector('#co-a'), t = izq.querySelector('#co-t'), y = izq.querySelector('#co-y'), tocado = false;
    function calc(u) {
      var A1 = +a.value, r = +t.value / 100, Y = +y.value, im = Math.pow(1 + r, 1 / 12) - 1, pts = { p: [], s: [], c: [] };
      for (var m = 0; m <= Y * 12; m++) {
        var puso = A1 * m, simple = 0, comp = 0;
        simple = puso + A1 * r / 12 * m * (m - 1) / 2;
        comp = im === 0 ? puso : A1 * (Math.pow(1 + im, m) - 1) / im;
        pts.p.push(puso); pts.s.push(simple); pts.c.push(comp);
      }
      var max = pts.c[pts.c.length - 1] || 1, W = 380, H = 220;
      function linea(arr, col) { return '<polyline fill="none" stroke="' + col + '" stroke-width="5" stroke-linejoin="round" points="' + arr.map(function (v, i) { return (10 + W * i / (arr.length - 1)).toFixed(1) + ',' + (230 - H * v / max).toFixed(1); }).join(' ') + '"/>'; }
      der.querySelector('[data-g]').innerHTML = '<line x1="10" y1="230" x2="390" y2="230" stroke="#202749" stroke-width="2"/>' + linea(pts.p, '#8EC9F0') + linea(pts.s, '#F4C34D') + linea(pts.c, '#4BB79D');
      izq.querySelector('[data-a]').textContent = pesos(A1); izq.querySelector('[data-t]').textContent = (+t.value).toLocaleString('es-CO') + ' %'; izq.querySelector('[data-y]').textContent = Y;
      var P = pts.p[pts.p.length - 1], S = pts.s[pts.s.length - 1], C = pts.c[pts.c.length - 1];
      izq.querySelector('[data-r]').innerHTML = 'Usted puso <b>' + pesos(P) + '</b>.<br>Con interés simple tendría <b>' + pesos(S) + '</b>.<br>Con interés compuesto tendría <b style="color:#2E8C78">' + pesos(C) + '</b>: ' + pesos(C - S) + ' más, solo por dejar que los intereses también ganen intereses.';
      if (u && !tocado) { tocado = true; A.marcar('j:' + api.id, 'hecho'); }
    }
    [a, t, y].forEach(function (x) { x.addEventListener('input', function () { calc(true); }); });
    calc(false);
  });
})();

/* ===================== CALCULADORA DE META (antojo → meta) ===================== */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h;
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  A.juego('meta', function (cuerpo, d, api) {
    var CUERPO = 'M48 48 L152 48 L152 54 C152 60, 158 64, 166 68 C173 71, 178 78, 178 88 L178 262 A26 26 0 0 1 152 288 L48 288 A26 26 0 0 1 22 262 L22 88 C22 78, 27 71, 34 68 C42 64, 48 60, 48 54 Z', Y0 = 112, Y1 = 284;
    cuerpo.appendChild(h('style', null, '.met{display:grid;gap:16px}@media(min-width:720px){.met{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:stretch}}' +
      '.met-f{display:grid;gap:12px;align-content:start}.met-f .dos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}' +
      '.met-f label{display:flex;flex-direction:column;gap:5px;font-weight:400;font-size:15px;min-width:0}' +
      '.met-f input{font:inherit;font-size:17px;font-weight:400;width:100%;box-sizing:border-box;min-height:48px;border:2.5px solid var(--tinta);border-radius:12px;padding:8px 12px;background:#FFFDF7;color:var(--tinta)}.met-f input:focus{outline:3px solid var(--oro);outline-offset:1px}' +
      '.met-r{display:grid;grid-template-columns:minmax(90px,.8fr) minmax(0,1.4fr);gap:14px;align-items:center;border:2.5px solid var(--tinta);border-radius:18px;background:var(--oro-suave);padding:16px}' +
      '.met-r svg{width:100%;max-width:150px;aspect-ratio:2/3;display:block;margin:0 auto}.met-r .agua{transition:y .4s,height .4s}' +
      '.met-r .q{margin:0 0 6px;font-size:15px}.met-r .cifra{font-family:Fraunces,serif;font-weight:700;font-size:clamp(26px,6vw,34px);line-height:1.05;margin:0}.met-r .u{margin:0 0 10px;font-size:15px}.met-r .nota{margin:8px 0 0;font-size:15px;line-height:1.4}.met-r .pct{display:block;text-align:center;font-size:14px;margin-top:4px}'));
    var hoy = new Date(), f = new Date(hoy.getFullYear(), hoy.getMonth() + 6, hoy.getDate());
    var c = h('div', { class: 'met' });
    var jarra = '<svg viewBox="0 0 200 300" aria-hidden="true"><defs><clipPath id="mt-c"><path d="' + CUERPO + '"/></clipPath>' +
      '<pattern id="mt-p" width="44" height="30" patternUnits="userSpaceOnUse" y="4"><image href="assets/arte/iconos/moneda.svg" x="2" y="1" width="28" height="28"/><image href="assets/arte/iconos/moneda.svg" x="24" y="16" width="26" height="26" opacity=".85"/></pattern></defs>' +
      '<g clip-path="url(#mt-c)"><rect class="agua" x="0" y="' + Y1 + '" width="200" height="0" fill="#F4C34D"/><rect class="agua" x="0" y="' + Y1 + '" width="200" height="0" fill="url(#mt-p)"/></g>' +
      '<image href="assets/arte/juegos/frasco.svg" x="0" y="0" width="200" height="300"/></svg>';
    c.innerHTML = '<div class="met-f"><label>Su antojo<input type="text" data-q></label>' +
      '<div class="dos"><label>Cuánto cuesta' + window.AFDE.util.campo(d.valor, ' data-v') + '</label>' +
      '<label>Cuánto tiene ya' + window.AFDE.util.campo(0, ' data-y') + '</label></div>' +
      '<label>Para cuándo<input type="date" data-f value="' + f.toISOString().slice(0, 10) + '"></label></div>' +
      '<div class="met-r" aria-live="polite"><div>' + jarra + '<span class="pct" data-pct></span></div><div data-r></div></div>';
    c.querySelector('[data-q]').value = d.antojo || '';
    cuerpo.appendChild(c);
    var tocado = false;
    function calc(u) {
      var v = window.AFDE.util.num(c.querySelector('[data-v]')), y = window.AFDE.util.num(c.querySelector('[data-y]')), fe = new Date(c.querySelector('[data-f]').value + 'T12:00'), q = c.querySelector('[data-q]').value.trim() || 'su meta';
      var r = c.querySelector('[data-r]'), pct = v > 0 ? Math.min(1, y / v) : 0;
      c.querySelectorAll('.agua').forEach(function (a) { var top = Y1 - (Y1 - Y0) * pct; a.setAttribute('y', top); a.setAttribute('height', Y1 - top + 6); });
      c.querySelector('[data-pct]').textContent = 'Lleva ' + Math.round(pct * 100) + ' %';
      if (!(fe > new Date())) { r.innerHTML = '<p class="nota">Elija una fecha en el futuro.</p>'; return; }
      var dias = Math.max(1, Math.round((fe - new Date()) / 864e5)), falta = Math.max(0, v - y), sem = falta / Math.max(1, dias / 7), mes = falta / Math.max(1, dias / 30.4);
      r.innerHTML = '<p class="q" data-n></p><p class="q">Le faltan ' + pesos(falta) + ' en ' + dias + ' días.</p>' +
        '<p class="cifra">' + pesos(Math.ceil(sem / 1000) * 1000) + '</p><p class="u">por semana</p>' +
        '<p class="cifra">' + pesos(Math.ceil(mes / 1000) * 1000) + '</p><p class="u">por mes</p>' +
        '<p class="nota">' + (falta === 0 ? '¡Ya tiene lo de su meta!' : mes > (d.alerta || 400000) ? 'Es un aporte alto. Pruebe con una fecha más lejana: la meta sigue siendo suya.' : 'Es un aporte que se puede sostener. Póngale nombre y fecha en Finix.') + '</p>';
      r.querySelector('[data-n]').textContent = 'Meta: ' + q;
      if (u && !tocado) { tocado = true; A.marcar('j:' + api.id, 'hecho'); }
    }
    c.addEventListener('input', function () { calc(true); });
    calc(false);
  });

  /* ===================== ESCALERAS DEL AHORRO (mecánica de escaleras y toboganes) ===================== */
  A.juego('escaleras', function (cuerpo, d, api) {
    var N = d.casillas || 30, esc = d.escaleras, tob = d.toboganes;
    cuerpo.appendChild(h('style', null, '.esc{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;max-width:560px;margin:0 auto;padding:8px;border:2.5px solid var(--tinta);border-radius:18px;background:linear-gradient(160deg,#F6DDA8,#E9C27A);box-shadow:inset 0 3px 0 rgba(255,255,255,.5)}.esc div{position:relative;aspect-ratio:1;border:2px solid var(--tinta);border-radius:10px;background:#FFF8EC;box-shadow:0 2px 0 rgba(122,75,42,.35);font-weight:400;font-size:12px;line-height:1;font-family:inherit;padding:4px}' +
      '.esc div.sube{background:var(--menta-suave)}.esc div.baja{background:#FDE2DA}.esc div.meta{background:var(--oro-suave)}.esc b{position:absolute;right:4px;bottom:3px;font-size:clamp(9px,2.4vw,12px)}.esc div > img{position:absolute;left:8%;top:8%;width:58%;opacity:.95;pointer-events:none}.esc i{position:absolute;inset:auto auto 2px 2px;width:56%;aspect-ratio:1;background:url(assets/arte/iconos/moneda.svg) center/contain no-repeat;filter:drop-shadow(0 2px 0 rgba(32,39,73,.45));transition:all .3s;z-index:2}' +
      '.esc-msg{margin-top:12px;background:var(--menta-suave);border:2px solid var(--tinta);border-radius:13px;padding:9px 13px;min-height:52px;max-width:560px;margin-left:auto;margin-right:auto}.esc-dado{font-weight:400;font-size:2rem;line-height:1;font-family:inherit;min-width:2.4ch;text-align:center}.esc-ley{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;font-weight:400;font-size:14px;margin-top:10px}.esc-ley .ley-i{width:24px;height:24px;margin-right:5px;vertical-align:-7px}'));
    var tab = h('div', { class: 'esc' }), celdas = [];
    // tablero en zigzag: fila de abajo izquierda→derecha
    var filas = N / 6;
    for (var f = filas - 1; f >= 0; f--) for (var k = 0; k < 6; k++) {
      var n = f * 6 + (f % 2 ? 5 - k : k) + 1, cl = esc[n] ? 'sube' : tob[n] ? 'baja' : n === N ? 'meta' : '';
      var cel = h('div', { class: cl }); if (cl) cel.innerHTML = '<img src="assets/arte/iconos/' + (cl === 'sube' ? 'alcancia' : cl === 'baja' ? 'hormiga' : 'trofeo') + '.svg" alt="">'; cel.appendChild(h('b', null, n === N ? 'Meta' : String(n))); celdas[n] = cel; tab.appendChild(cel);
    }
    var ficha = h('i'), pos = 1, tiros = 0, caidas = 0;
    var msg = h('div', { class: 'esc-msg', 'aria-live': 'polite' }, 'Usted empieza en la casilla 1 con su meta de ahorro. Toque el dado para lanzarlo. Las casillas verdes son buenos hábitos (suben); las rosadas son antojos (bajan).');
    var acc = h('div', { class: 'dd-zona' }), bL = A.util.dado(), dado = bL;
    acc.appendChild(bL); acc.appendChild(h('p', { class: 'dd-tip' }, 'Toque el dado para lanzarlo'));
    var ley = h('div', { class: 'esc-ley' }); ley.innerHTML = '<span><img src="assets/arte/iconos/alcancia.svg" alt="" class="ley-i">Buen hábito: sube</span><span><img src="assets/arte/iconos/hormiga.svg" alt="" class="ley-i">Antojo: baja</span><span><img src="assets/arte/iconos/trofeo.svg" alt="" class="ley-i">Meta cumplida</span>';
    cuerpo.appendChild(tab); cuerpo.appendChild(ley); cuerpo.appendChild(msg); cuerpo.appendChild(acc);
    function poner() { celdas[pos].appendChild(ficha); }
    poner();
    var rodando = false;
    bL.addEventListener('click', function () {
      if (rodando) return;
      if (pos >= N) { pos = 1; tiros = 0; caidas = 0; poner(); acc.querySelector('.dd-tip').textContent = 'Toque el dado para lanzarlo'; msg.textContent = 'De nuevo en la casilla 1.'; return; }
      var v = 1 + Math.floor(Math.random() * 6); tiros++; rodando = true;
      bL.lanzar(v, function () {
        rodando = false;
        pos = Math.min(N, pos + v); poner();
        var t = 'Sacó ' + v + ' y avanzó hasta la casilla ' + pos + '.';
        if (esc[pos]) { t = 'Sacó ' + v + '. <b>' + esc[pos][1] + '</b> Sube de la ' + pos + ' a la ' + esc[pos][0] + '.'; pos = esc[pos][0]; }
        else if (tob[pos]) { caidas++; t = 'Sacó ' + v + '. <b>' + tob[pos][1] + '</b> Baja de la ' + pos + ' a la ' + tob[pos][0] + '. No pasa nada: se sigue.'; pos = tob[pos][0]; }
        setTimeout(poner, 350);
        if (pos >= N) { t += ' <b>¡Meta cumplida en ' + tiros + ' lanzamientos!</b> ' + (d.final || ''); acc.querySelector('.dd-tip').textContent = 'Toque el dado para jugar otra vez'; api.ganar(caidas > 2 ? 1 : 0, 'Meta cumplida', d.final || ''); }
        msg.innerHTML = t;
      });
    });
  });
})();

/* ===================== RECORRIDO POR FINIX / REGISTRO POR CHAT / PAREJAS ===================== */
(function () {
  'use strict';
  var A = window.AFDE, h = A.util.h, barajar = A.util.barajar;
  function pesos(n) { return '$' + Math.round(n).toLocaleString('es-CO'); }
  var CSS_TEL = '.fx{display:grid;gap:14px;align-items:start}@media(min-width:760px){.fx{grid-template-columns:minmax(280px,340px) 1fr}}' +
    '.fx-tel{border:3px solid var(--tinta);border-radius:32px;background:#0E1020;padding:12px;box-shadow:6px 6px 0 var(--tinta);max-width:340px;margin:0 auto;width:100%}' +
    '.fx-app{background:#15182B;color:#F3EBDD;border-radius:22px;padding:14px;min-height:430px;display:flex;flex-direction:column;gap:10px;font-size:14px}' +
    '.fx-app .fx-marca{font:400 22px/1 Fraunces,serif;color:#E3A72F;letter-spacing:.02em}.fx-app .fx-sub{color:#B9B3A6;font-size:12.5px}' +
    '.fx-app button{font:inherit;color:inherit;text-align:left;background:#1F2340;border:1.5px solid #3A3F63;border-radius:14px;padding:11px 12px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px}' +
    '.fx-app button:hover,.fx-app button:focus-visible{border-color:#E3A72F;outline:0}.fx-app button.visto{border-color:#4BB79D}.fx-app button b{color:#F4C34D}.fx-app button .ok{color:#4BB79D;font-weight:400}' +
    '.fx-app .fx-fila{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.fx-app .fx-fila button{flex-direction:column;justify-content:center;text-align:center;font-size:12.5px;padding:10px 6px}' +
    '.fx-det{border:2.5px solid var(--tinta);border-radius:18px;background:#fff;padding:14px 18px}.fx-det h4{margin:0 0 6px}.fx-prog{font-weight:400;margin-bottom:8px}';

  A.juego('tour', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, CSS_TEL));
    var vistos = {}, c = h('div', { class: 'fx' }), tel = h('div', { class: 'fx-tel' }), app = h('div', { class: 'fx-app' }), der = h('div');
    var grandes = d.paradas.filter(function (p) { return p.grande; }), chicas = d.paradas.filter(function (p) { return !p.grande; });
    app.innerHTML = '<div><div class="fx-marca">Finix</div><div class="fx-sub">Bienvenido. Esto es lo que tiene hoy.</div></div>' +
      grandes.map(function (p) { return '<button type="button" data-k="' + p.k + '"><span><b>' + p.n + '</b><br><span class="fx-sub">' + p.s + '</span></span><span class="ok" aria-hidden="true"></span></button>'; }).join('') +
      '<div class="fx-fila">' + chicas.map(function (p) { return '<button type="button" data-k="' + p.k + '"><b>' + p.n + '</b><span class="ok" aria-hidden="true"></span></button>'; }).join('') + '</div>';
    tel.appendChild(app);
    der.innerHTML = '<div class="fx-prog">Lugares visitados: <span data-n>0</span> de ' + d.paradas.length + '</div><div class="fx-det" aria-live="polite"><h4>Toque una sección del celular</h4><p>Es una pantalla de ejemplo de Finix. Toque cada sección para saber para qué sirve y qué hará usted ahí.</p></div>';
    c.appendChild(tel); c.appendChild(der); cuerpo.appendChild(c);
    app.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]'); if (!b) return;
      var p = d.paradas.filter(function (x) { return x.k === b.dataset.k; })[0];
      vistos[p.k] = 1; b.classList.add('visto'); b.querySelector('.ok').textContent = '✓';
      der.querySelector('.fx-det').innerHTML = '<h4>' + p.n + '</h4><p>' + p.t + '</p>' + (p.m ? '<p><b>Módulo del curso:</b> ' + p.m + '</p>' : '');
      var n = Object.keys(vistos).length; der.querySelector('[data-n]').textContent = n;
      if (n === d.paradas.length) { A.marcar('j:' + api.id, 'hecho'); der.querySelector('.fx-det').innerHTML += '<p style="color:#2E8C78"><b>¡Recorrido completo!</b> Ya conoce todo Finix.</p>'; }
    });
  });

  var CATS = [['Comida', /almuerz|desayun|comida|mercad|restaur|tinto|caf[eé]|pan\b|onces|fruta|corrientazo/], ['Transporte', /bus|taxi|transmilenio|metro|gasolin|pasaje|moto|uber|bici/],
    ['Servicios', /luz|agua|gas\b|internet|celular|plan|recarga|arriendo/], ['Salud', /droguer|medic|cita|farmac|pastill/], ['Gustos', /cine|ropa|tenis|salida|cerveza|regalo|juego|antojo|helado/]];
  A.juego('chat', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, CSS_TEL + '.fx-chat{flex:1;display:flex;flex-direction:column;gap:8px;overflow:auto;max-height:330px}.fx-b{max-width:85%;padding:8px 11px;border-radius:14px;line-height:1.35}.fx-b.yo{align-self:flex-end;background:#2E6B5E}.fx-b.fx{align-self:flex-start;background:#1F2340;border:1.5px solid #3A3F63}.fx-app b,.fx-b b{color:#F4C34D}' +
      '.fx-in{display:flex;gap:6px}.fx-in input{flex:1;min-width:0;font:inherit;border-radius:12px;border:1.5px solid #3A3F63;background:#0E1020;color:#F3EBDD;padding:9px 10px}.fx-in button{justify-content:center;background:#E3A72F;color:#15182B;font-weight:400;border:0}.fx-sug{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.fx-sug .boton{font-size:14px;padding:6px 12px}'));
    var c = h('div', { class: 'fx' }), tel = h('div', { class: 'fx-tel' }), app = h('div', { class: 'fx-app' }), der = h('div'), cuenta = 0;
    app.innerHTML = '<div><div class="fx-marca">Finix</div><div class="fx-sub">Registro por chat</div></div><div class="fx-chat" aria-live="polite"><div class="fx-b fx">Hola. Cuénteme qué gastó o qué le entró, como se lo diría a un amigo.</div></div>' +
      '<form class="fx-in"><input type="text" aria-label="Mensaje" placeholder="Ej.: almuerzo 15000"><button type="submit">Enviar</button></form>';
    tel.appendChild(app);
    der.innerHTML = '<div class="fx-det"><h4>Pruebe el registro por chat</h4><p>Escriba un movimiento con sus palabras: qué fue y cuánto. Finix lo entiende y lo anota en la categoría que corresponde. Registre tres movimientos para completar la práctica.</p><p class="fx-prog">Registrados: <span data-n>0</span> de 3</p></div><div class="fx-sug"></div>';
    (d.sugerencias || []).forEach(function (s) { var b = h('button', { class: 'boton', type: 'button' }, s); b.addEventListener('click', function () { enviar(s); }); der.querySelector('.fx-sug').appendChild(b); });
    c.appendChild(tel); c.appendChild(der); cuerpo.appendChild(c);
    var chat = app.querySelector('.fx-chat'), inp = app.querySelector('input');
    function burbuja(t, cl) { var b = h('div', { class: 'fx-b ' + cl }); b.textContent = t; chat.appendChild(b); chat.scrollTop = 1e6; return b; }
    function enviar(t) {
      t = String(t).trim(); if (!t) return; burbuja(t, 'yo'); inp.value = '';
      var low = t.toLowerCase(), m = low.replace(/(\d)[.,](\d{3})/g, '$1$2').match(/(\d+(?:[.,]\d+)?)\s*(mil|k|lucas?)?/);
      setTimeout(function () {
        if (!m) { burbuja('No vi el valor. Escríbalo con números, por ejemplo: «bus 2950».', 'fx'); return; }
        var v = parseFloat(m[1].replace(',', '.')) * (m[2] ? 1000 : 1);
        var ingreso = /me pagaron|sueldo|pago de|me entr|vend[ií]|ingreso|quincena|prima/.test(low);
        var cat = ingreso ? 'Ingreso' : 'Otros gastos';
        if (!ingreso) for (var i = 0; i < CATS.length; i++) if (CATS[i][1].test(low)) { cat = CATS[i][0]; break; }
        var r = burbuja('', 'fx'); r.innerHTML = 'Listo, anotado ✓<br><b>' + (ingreso ? 'Ingreso' : 'Gasto') + ':</b> ' + pesos(v) + '<br><b>Categoría:</b> ' + cat + '<br><span class="fx-sub">Hoy</span>';
        cuenta++; der.querySelector('[data-n]').textContent = Math.min(3, cuenta);
        if (cuenta === 3) { A.marcar('j:' + api.id, 'hecho'); burbuja('Lleva tres movimientos hoy. Así de fácil es llevar las cuentas.', 'fx'); }
      }, 450);
    }
    app.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); enviar(inp.value); });
  });

  A.juego('parejas', function (cuerpo, d, api) {
    cuerpo.appendChild(h('style', null, '.par{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:640px;margin:0 auto}@media(min-width:560px){.par{grid-template-columns:repeat(4,minmax(0,1fr))}}' +
      '.par button{aspect-ratio:1;min-width:0;min-height:0;overflow:hidden;border:0;border-radius:11%;background:url(assets/arte/juegos/reverso.svg) center/100% 100% no-repeat;color:var(--tinta);font-family:inherit;font-size:clamp(11px,3.2vw,15px);line-height:1.15;padding:5px;cursor:pointer;box-shadow:0 3px 0 rgba(32,39,73,.25)}' +
      '.par button.ab{background:#fff;box-shadow:inset 0 0 0 3px var(--tinta),0 3px 0 rgba(32,39,73,.25);animation:par-v .3s}.par button.fn{background:var(--oro-suave)}.par button.ok{background:var(--menta-suave);cursor:default}@keyframes par-v{from{transform:rotateY(90deg)}to{transform:none}}' +
      '.par-pie{max-width:640px;margin:10px auto 0;display:flex;justify-content:flex-start;align-items:center;gap:16px;font-weight:400}.par-re{border:2px solid var(--tinta);border-radius:99px;background:#fff;width:40px;height:40px;padding:0;font-weight:400;font-size:20px;line-height:1;font-family:inherit;color:var(--tinta);cursor:pointer}'));
    var cartas = [], tab = h('div', { class: 'par' }), pie = h('div', { class: 'par-pie' }), acc = h('div', { class: 'acciones' }), bR = h('button', { class: 'par-re', type: 'button', title: 'Barajar de nuevo', 'aria-label': 'Barajar de nuevo' }, '↺');
    cuerpo.appendChild(tab); cuerpo.appendChild(pie);
    var abiertas, hechas, intentos, bloqueo;
    function armar() {
      tab.innerHTML = ''; abiertas = []; hechas = 0; intentos = 0; bloqueo = false;
      cartas = barajar(d.parejas.reduce(function (a, p, i) { return a.concat([{ i: i, t: p[0], f: 1 }, { i: i, t: p[1], f: 0 }]); }, []));
      cartas.forEach(function (c) {
        var b = h('button', { type: 'button', 'aria-label': 'Carta tapada' }); b._c = c;
        b.addEventListener('click', function () { voltear(b); }); tab.appendChild(b);
      });
      pintar();
    }
    function pintar() { pie.innerHTML = '<span>Parejas: ' + hechas + ' de ' + d.parejas.length + '</span><span>Intentos: ' + intentos + '</span>'; pie.insertBefore(bR, pie.firstChild); }
    function voltear(b) {
      if (bloqueo || b.classList.contains('ab') || b.classList.contains('ok')) return;
      b.classList.add('ab'); if (b._c.f) b.classList.add('fn'); b.textContent = b._c.t; b.setAttribute('aria-label', b._c.t); abiertas.push(b);
      if (abiertas.length < 2) return;
      intentos++; var x = abiertas[0], y = abiertas[1]; abiertas = [];
      if (x._c.i === y._c.i) { x.classList.add('ok'); y.classList.add('ok'); hechas++; pintar(); if (hechas === d.parejas.length) api.ganar(intentos <= d.parejas.length + (d.holgura || 6) ? 0 : 1, 'Parejas completas', d.final || ''); return; }
      pintar(); bloqueo = true;
      setTimeout(function () { [x, y].forEach(function (z) { z.classList.remove('ab', 'fn'); z.textContent = ''; z.setAttribute('aria-label', 'Carta tapada'); }); bloqueo = false; }, 950);
    }
    bR.addEventListener('click', armar); armar();
  });
})();
