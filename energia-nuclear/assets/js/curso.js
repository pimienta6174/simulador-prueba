/* AFDEcourse_001 · Motor común del curso (TvetLABS)
   - Progreso de lectura y estrellas (se guardan solo en este navegador).
   - Registro de juegos: AFDE.juego('tipo', function (el, datos, api) {...}).
   - Ventana de premio, reflexiones privadas y navegación por secciones. */
(function () {
  'use strict';
  var CLAVE = 'peel004';
  var modulo = document.body.dataset.modulo || 'portada';

  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch (e) { return {}; } }
  function guardar(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { /* modo privado */ } }

  var ESTRELLA = '<svg class="estrella" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>';

  function estrellaHTML(tipo) { return ESTRELLA.replace('class="estrella"', 'class="estrella ' + (tipo || '') + '"'); }

  function formatoPesos(n) {
    var neg = n < 0; n = Math.round(Math.abs(n));
    return (neg ? '−' : '') + '$' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  var AFDE = window.AFDE = {
    tipos: {},
    estrella: estrellaHTML,
    pesos: formatoPesos,
    datos: leer,
    juego: function (tipo, fn) { this.tipos[tipo] = fn; },
    marcar: function (clave, valor) { var d = leer(); d[clave] = valor || 1; guardar(d); criterios(); },
    totalEstrellas: function () {
      var d = leer(), t = 0;
      Object.keys(d).forEach(function (k) { if (k.indexOf('j:') === 0) t += d[k] === 'oro' ? 2 : 1; });
      return t;
    },
    premio: function (id, tipo, titulo, texto) {
      var d = leer(), antes = d['j:' + id];
      if (antes !== 'oro') d['j:' + id] = tipo;
      guardar(d);
      pintarEstrellas();
      criterios();
      var capa = document.createElement('div');
      capa.className = 'capa-premio';
      capa.setAttribute('role', 'dialog');
      capa.setAttribute('aria-modal', 'true');
      capa.innerHTML = '<div class="caja"><img src="assets/tbit/tbit-salto.svg" alt="T-bit celebra">' +
        '<div style="margin:13px 0">' + estrellaHTML(tipo) + (tipo === 'oro' ? estrellaHTML('oro') : '') + '</div>' +
        '<h3>' + titulo + '</h3><p>' + texto + '</p>' +
        '<p class="nota">' + (tipo === 'oro' ? 'Estrella dorada: lo logró sin un solo tropiezo.' : 'Estrella plateada. Si lo juega otra vez sin tropiezos, se gana la dorada.') + '</p>' +
        '<button class="boton" type="button">Seguir</button></div>';
      document.body.appendChild(capa);
      var b = capa.querySelector('button');
      b.focus();
      function cerrar() { capa.remove(); }
      b.addEventListener('click', cerrar);
      capa.addEventListener('click', function (e) { if (e.target === capa) cerrar(); });
      document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { cerrar(); document.removeEventListener('keydown', esc); } });
    }
  };

  /* Criterios de evaluación: se marcan cuando existe la evidencia guardada en este navegador. */
  function criterios() {
    var d = leer();
    document.querySelectorAll('[data-criterio]').forEach(function (li) {
      var k = li.dataset.criterio, v = d[k];
      // Los criterios de juego se cumplen solo al GANAR el juego (estrella plateada o dorada);
      // jugarlo sin ganar no basta (Andrés, 17-dic-2026: evidencias automáticas, sin instructor).
      var ok = k.indexOf('j:') === 0 ? (v === 'oro' || v === 'plata') : k.indexOf('r:') === 0 ? !!(v && String(v).trim().length > 9) : !!v;
      li.classList.toggle('hecho', ok);
    });
  }

  function misiones() {
    document.querySelectorAll('[data-mision]').forEach(function (b) {
      var k = 'c:' + b.dataset.mision;
      function pinta() { var hecho = !!leer()[k]; b.setAttribute('aria-pressed', hecho ? 'true' : 'false'); b.textContent = hecho ? 'Misión cumplida ✓' : 'Ya la hice'; }
      b.addEventListener('click', function () { var d = leer(); if (d[k]) delete d[k]; else d[k] = 1; guardar(d); pinta(); criterios(); });
      pinta();
    });
  }

  function pintarEstrellas() {
    var d = leer();
    document.querySelectorAll('[data-total-estrellas]').forEach(function (el) { el.textContent = AFDE.totalEstrellas(); });
    document.querySelectorAll('.juego[data-id]').forEach(function (j) {
      var e = j.querySelector('.juego-cabeza .estrellas');
      if (!e) return;
      var v = d['j:' + j.dataset.id];
      e.innerHTML = v === 'oro' ? estrellaHTML('oro') + estrellaHTML('oro') : v ? estrellaHTML('plata') + estrellaHTML('') : estrellaHTML('') + estrellaHTML('');
      e.setAttribute('aria-label', v === 'oro' ? 'Estrella dorada ganada' : v ? 'Estrella plateada ganada' : 'Sin estrellas todavía');
    });
    document.querySelectorAll('[data-estrellas-de]').forEach(function (el) {
      var pref = 'j:' + el.dataset.estrellasDe;
      var n = 0;
      Object.keys(d).forEach(function (k) { if (k.indexOf(pref) === 0) n += d[k] === 'oro' ? 2 : 1; });
      el.textContent = n;
    });
  }

  /* Historieta del juego: el marco se vuelve página de historieta. «Cómo se juega» = tira de viñetas
     numeradas (datos.pasos: [{t, ico, fondo, gesto: toca|arrastra|desliza}]) y «Para ganar» lo dice T-bit en un globo. */
  var GESTO = { toca: '0%', arrastra: '50%', desliza: '100%' };
  function globoTbit(quien, html, clase) {
    var g = document.createElement('div');
    g.className = 'hj-tbit ' + (clase || '');
    g.innerHTML = '<img src="assets/tbit/tbit-cabeza.svg" alt=""><div class="hj-globo"><span class="hj-quien">' + quien + '</span><div class="hj-dice">' + html + '</div></div>';
    return g;
  }
  AFDE.globoTbit = globoTbit;
  var PASOS_TIPO = {"desliza": [{"t": "Lea la frase de la tarjeta.", "ico": "assets/arte/iconos/libro.svg"}, {"t": "Arrástrela con el dedo hacia el lado que le corresponde.", "ico": "assets/arte/juegos/planta.svg", "gesto": "arrastra"}, {"t": "Si se equivoca, T-bit le explica por qué. Siga con la siguiente.", "ico": "assets/arte/iconos/bombillo.svg"}], "capturas": [{"t": "Toque cada parada del recorrido.", "ico": "assets/arte/iconos/celular.svg", "gesto": "toca"}, {"t": "Mire la pantalla real de Finix y lea lo que le cuenta T-bit.", "ico": "assets/arte/iconos/lupa.svg"}], "hormiga": [{"t": "Toque el gasto pequeño que más repite.", "ico": "assets/arte/iconos/hormiga.svg", "gesto": "toca"}, {"t": "Mueva las barras: cuánto vale cada vez y cuántas veces por semana.", "ico": "assets/arte/iconos/grafica.svg", "gesto": "arrastra"}, {"t": "Mire cuánto suma en un año y qué podría hacer con esa plata.", "ico": "assets/arte/iconos/calendario.svg"}], "combina": [{"t": "Deslice una ficha hacia su vecina para cambiarlas de puesto.", "ico": "assets/arte/iconos/cafe.svg", "gesto": "desliza"}, {"t": "Tres fichas iguales en línea se registran y desaparecen.", "ico": "assets/arte/iconos/sobre.svg"}, {"t": "Cumpla las metas de arriba antes de que se acaben las movidas.", "ico": "assets/arte/iconos/meta.svg"}], "sobres": [{"t": "Ponga el dedo en un frasco y súbalo o bájelo para llenarlo.", "ico": "assets/arte/juegos/frasco.svg", "gesto": "arrastra"}, {"t": "Deje cada frasco entre sus dos rayas.", "ico": "assets/arte/iconos/meta.svg"}, {"t": "Cuando «Por repartir» llegue a cero, se revisa el nivel.", "ico": "assets/arte/iconos/billetera.svg"}], "mesbajo": [{"t": "Escriba lo que entró cada uno de los seis meses.", "ico": "assets/arte/iconos/calendario.svg", "gesto": "toca"}, {"t": "Mire las barras: el mes más bajo sale en coral.", "ico": "assets/arte/iconos/grafica.svg"}, {"t": "Ese mes bajo es su presupuesto base.", "ico": "assets/arte/iconos/alcancia.svg"}], "corta": [{"t": "Los gastos rebotan por el frasco de deseos.", "ico": "assets/arte/juegos/frasco.svg"}, {"t": "Toque los que NO caben en el presupuesto del mes: los deseos.", "ico": "assets/arte/iconos/regalo.svg", "gesto": "toca"}, {"t": "Las necesidades déjelas quietas: se van solas cuando se acaba el aro dorado.", "ico": "assets/arte/iconos/mercado.svg"}], "detective": [{"t": "Mire con calma la pantalla de la tienda.", "ico": "assets/arte/iconos/celular.svg"}, {"t": "Toque cada trampa de diseño que encuentre.", "ico": "assets/arte/iconos/lupa.svg", "gesto": "toca"}, {"t": "T-bit le cuenta qué trampa descubrió. Encuentre todas.", "ico": "assets/arte/iconos/alerta.svg"}], "diferencias": [{"t": "Compare las dos pantallas de la misma compra.", "ico": "assets/arte/iconos/celular.svg"}, {"t": "Toque en la pantalla con trampas, la de la derecha, cada cosa que cambió.", "ico": "assets/arte/iconos/lupa.svg", "gesto": "toca"}, {"t": "Encuentre todas las diferencias.", "ico": "assets/arte/iconos/trofeo.svg"}], "preguntas": [{"t": "Lea la pregunta de la carta.", "ico": "assets/arte/iconos/lupa.svg"}, {"t": "Toque la carta con la respuesta que elija. Si la pregunta pide dos, toque dos.", "ico": "assets/arte/iconos/sobre.svg", "gesto": "toca"}, {"t": "T-bit le cuenta por qué. Siga con la siguiente pregunta.", "ico": "assets/arte/iconos/bombillo.svg"}], "cuotas": [{"t": "Mueva las barras: precio, número de cuotas y tasa.", "ico": "assets/arte/iconos/tarjeta.svg", "gesto": "arrastra"}, {"t": "Mire la cuota y el total que paga de verdad.", "ico": "assets/arte/iconos/grafica.svg"}, {"t": "Compare cuánto se va solo en intereses.", "ico": "assets/arte/iconos/alerta.svg"}], "ordenar": [{"t": "Lea el método de la ronda.", "ico": "assets/arte/iconos/libro.svg"}, {"t": "Arrastre cada deuda con el dedo hacia arriba o hacia abajo.", "ico": "assets/arte/iconos/cadena.svg", "gesto": "arrastra"}, {"t": "Toque «Revisar el orden» cuando esté listo.", "ico": "assets/arte/iconos/lupa.svg", "gesto": "toca"}], "burbujas": [{"t": "Apunte con el dedo hacia las burbujas de deudas.", "ico": "assets/arte/iconos/tarjeta.svg", "gesto": "arrastra"}, {"t": "Suelte para disparar un pago. Tres del mismo color se revientan.", "ico": "assets/arte/iconos/moneda.svg"}, {"t": "Acabe primero con la deuda más cara.", "ico": "assets/arte/iconos/alerta.svg"}], "compuesto": [{"t": "Mueva las barras: ahorro mensual, rendimiento y años.", "ico": "assets/arte/iconos/alcancia.svg", "gesto": "arrastra"}, {"t": "Mire la curva: así crece cuando los intereses ganan intereses.", "ico": "assets/arte/iconos/grafica.svg"}], "topos": [{"t": "Mire las ventanas: por ellas se asoman ofertas.", "ico": "assets/arte/juegos/ventana.svg"}, {"t": "Toque solo las que sean señales de estafa.", "ico": "assets/arte/iconos/alerta.svg", "gesto": "toca"}, {"t": "Deje en paz las ofertas legales.", "ico": "assets/arte/iconos/escudo.svg"}], "huerta": [{"t": "Toque un cajón vacío para sembrar su plata.", "ico": "assets/arte/iconos/semilla.svg", "gesto": "toca"}, {"t": "Toque el calendario para pasar un año: lo sembrado crece.", "ico": "assets/arte/iconos/calendario.svg", "gesto": "toca"}, {"t": "Desconfíe de las ofertas que prometen demasiado.", "ico": "assets/arte/iconos/alerta.svg"}], "meta": [{"t": "Escriba su antojo, cuánto cuesta y cuánto tiene ya.", "ico": "assets/arte/iconos/regalo.svg", "gesto": "toca"}, {"t": "Mire cuánto debe apartar al mes y cómo se llena el frasco.", "ico": "assets/arte/juegos/frasco.svg"}], "escaleras": [{"t": "Toque el dado para lanzarlo.", "ico": "assets/arte/juegos/dado.svg", "gesto": "toca"}, {"t": "Las escaleras lo suben; los antojos lo bajan.", "ico": "assets/arte/iconos/regalo.svg"}, {"t": "Llegue a la casilla 30: meta cumplida.", "ico": "assets/arte/iconos/trofeo.svg"}], "palabra": [{"t": "Escriba una palabra de cinco letras.", "ico": "assets/arte/iconos/libro.svg", "gesto": "toca"}, {"t": "Verde: letra en su puesto. Amarillo: está, pero en otro puesto.", "ico": "assets/arte/iconos/bombillo.svg"}, {"t": "Adivine las cuatro palabras.", "ico": "assets/arte/iconos/trofeo.svg"}], "chatfinix": [{"t": "Escriba un gasto como se lo contaría a un amigo.", "ico": "assets/arte/iconos/celular.svg", "gesto": "toca"}, {"t": "Finix le responde y le pide confirmar.", "ico": "assets/arte/iconos/sobre.svg"}], "parejas": [{"t": "Toque dos cartas para voltearlas.", "ico": "assets/arte/juegos/reverso.svg", "gesto": "toca"}, {"t": "Junte cada sección (carta dorada) con su uso (carta blanca).", "ico": "assets/arte/iconos/lupa.svg"}], "serpiente": [{"t": "Toque el parque para empezar.", "ico": "assets/arte/juegos/parque.svg", "gesto": "toca"}, {"t": "Deslice el dedo hacia donde quiere ir.", "ico": "assets/arte/iconos/tenis.svg", "gesto": "desliza"}, {"t": "Cada gasto que registra alarga su racha. No choque con el borde.", "ico": "assets/arte/iconos/calendario.svg"}]};
  function historieta(el, cuerpo, d) {
    if (!d.pasos && PASOS_TIPO[el.dataset.tipo]) d.pasos = PASOS_TIPO[el.dataset.tipo];
    el.classList.add('hj');
    var pg = cuerpo.querySelector('.para-ganar');
    var frag = document.createDocumentFragment();
    if (d.pasos && d.pasos.length) {
      var tira = document.createElement('div'); tira.className = 'hj-como';
      tira.innerHTML = '<p class="hj-rotulo">Cómo se juega</p>';
      var ol = document.createElement('ol'); ol.className = 'hj-pasos';
      d.pasos.forEach(function (p, i) {
        var li = document.createElement('li');
        var dib = p.canasta ? '<span class="hj-ico ancho hj-canasta"><img src="assets/arte/juegos/canasta.svg" alt=""><img class="en" src="' + p.canasta + '" alt=""></span>'
          : p.ico ? '<img class="hj-ico ' + (p.ancho ? 'ancho' : '') + '" src="' + p.ico + '" alt="">' : '';
        li.innerHTML = '<div class="hj-dibujo' + (p.fondo ? ' con-fondo" style="background-image:linear-gradient(rgba(255,248,236,.25),rgba(255,248,236,.25)),url(' + p.fondo + ')"' : '"') + '><span class="hj-n">' + (i + 1) + '</span>' + dib +
          (p.gesto ? '<i class="hj-gesto ' + p.gesto + '" style="background-position:' + GESTO[p.gesto] + ' 0"></i>' : '') +
          '</div><p>' + p.t.replace(/T-bit/g, '<span class="nw">T-bit</span>') + '</p>';
        ol.appendChild(li);
      });
      tira.appendChild(ol); frag.appendChild(tira);
    }
    if (pg) {
      var txt = pg.innerHTML.replace(/^\s*(<b>)?Para ganar:?(<\/b>)?\s*/i, '');
      txt = txt.charAt(0).toUpperCase() + txt.slice(1);
      frag.appendChild(globoTbit('Para ganar', txt, 'hj-meta'));
      pg.remove();
    }
    cuerpo.insertBefore(frag, cuerpo.firstChild);
  }

  /* Ejercicio con ficha didáctica: en la página se lee para qué sirve y qué hacer; al empezar, el ejercicio
     se abre a pantalla completa y cabe entero en una sola pantalla, sin bajar. */
  function apiDe(el, cuerpo) {
    return {
      id: el.dataset.id,
      estado: function (txt, clase) {
        var s = el.querySelector('.estado');
        if (!s) { s = document.createElement('div'); s.className = 'estado'; s.setAttribute('aria-live', 'polite'); cuerpo.appendChild(s); }
        s.className = 'estado ' + (clase || '');
        s.textContent = txt;
      },
      ganar: function (errores, titulo, texto) {
        AFDE.premio(el.dataset.id, errores === 0 ? 'oro' : 'plata', titulo || '¡Lo logró!', texto || '');
      }
    };
  }
  function escena(el, cuerpo, datos, fn) {
    var montado = false, cab = el.querySelector('.juego-cabeza'), ficha = el.querySelector('.ej-ficha');
    var barra = document.createElement('div'); barra.className = 'ej-barra';
    barra.innerHTML = '<button type="button" class="ej-que">Instrucciones</button><button type="button" class="ej-cerrar" aria-label="Cerrar el ejercicio">Cerrar ×</button>';
    cab.appendChild(barra);
    if (datos.ayuda) { var r = document.createElement('p'); r.className = 'ej-recuerde'; r.textContent = datos.ayuda; cab.after(r); }
    var volver = document.createElement('button'); volver.type = 'button'; volver.className = 'boton ej-volver'; volver.textContent = 'Volver al ejercicio';
    ficha.appendChild(volver);
    function abrir() {
      el.classList.add('en-escena'); el.classList.remove('ver-ficha');
      document.documentElement.classList.add('escena-abierta');
      if (!montado) { montado = true; try { fn(cuerpo, datos, apiDe(el, cuerpo), el); } catch (e) { console.error('Juego', el.dataset.id, e); } }
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      var rec = el.querySelector('.ej-recuerde');
      el.style.setProperty('--alto-cab', (cab.offsetHeight + (rec ? rec.offsetHeight : 0)) + 'px');
      barra.querySelector('.ej-cerrar').focus();
    }
    function cerrar() {
      el.classList.remove('en-escena', 'ver-ficha'); el.removeAttribute('role'); el.removeAttribute('aria-modal');
      document.documentElement.classList.remove('escena-abierta');
      el.querySelector('.ej-abrir').focus();
    }
    el.querySelector('.ej-abrir').addEventListener('click', abrir);
    barra.querySelector('.ej-cerrar').addEventListener('click', cerrar);
    barra.querySelector('.ej-que').addEventListener('click', function () { el.classList.toggle('ver-ficha'); });
    volver.addEventListener('click', function () { el.classList.remove('ver-ficha'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && el.classList.contains('en-escena') && !document.querySelector('.capa-premio')) { if (el.classList.contains('ver-ficha')) el.classList.remove('ver-ficha'); else cerrar(); } });
  }

  function montarJuegos() {
    document.querySelectorAll('.juego[data-tipo]').forEach(function (el) {
      var fn = AFDE.tipos[el.dataset.tipo];
      var script = el.querySelector('script[type="application/json"]');
      var datos = {};
      if (script) { try { datos = JSON.parse(script.textContent); } catch (e) { console.error('Datos del juego', el.dataset.id, e); } }
      var cuerpo = el.querySelector('.juego-cuerpo');
      if (!fn || !cuerpo) return;
      if (el.classList.contains('ej')) { escena(el, cuerpo, datos, fn); return; }
      historieta(el, cuerpo, datos);
      var api = {
        id: el.dataset.id,
        estado: function (txt, clase) {
          var s = el.querySelector('.estado');
          if (!s) { s = document.createElement('div'); s.className = 'estado'; s.setAttribute('aria-live', 'polite'); cuerpo.appendChild(s); }
          s.className = 'estado ' + (clase || '');
          s.textContent = txt;
        },
        ganar: function (errores, titulo, texto) {
          AFDE.premio(el.dataset.id, errores === 0 ? 'oro' : 'plata', titulo || '¡Lo logró!', texto || '');
        }
      };
      try { fn(cuerpo, datos, api, el); } catch (e) { console.error('Juego', el.dataset.id, e); }
    });
  }

  function reflexiones() {
    var d = leer();
    document.querySelectorAll('.su-turno textarea[data-clave]').forEach(function (t) {
      var k = 'r:' + t.dataset.clave;
      if (d[k]) t.value = d[k];
      t.addEventListener('input', function () { var x = leer(); x[k] = t.value; guardar(x); criterios(); });
    });
  }

  function progresoLectura() {
    var barra = document.querySelector('.progreso-lectura');
    if (!barra) return;
    function act() {
      var h = document.documentElement;
      var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      barra.style.width = Math.min(100, p * 100) + '%';
    }
    window.addEventListener('scroll', act, { passive: true });
    act();
  }

  function rutaActiva() {
    var enlaces = Array.prototype.slice.call(document.querySelectorAll('.ruta a[href^="#"]'));
    if (!enlaces.length || !('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        enlaces.forEach(function (a) {
          var activo = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('activo', activo);
          if (activo && a.scrollIntoView) { a.parentNode.parentNode.scrollTo({ left: a.offsetLeft - 21, behavior: 'smooth' }); }
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    enlaces.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) obs.observe(s); });
  }


  /* Botón flotante de T-bit: menú del módulo con el consejo de la sección actual (misma diagramación en todos los cursos). */
  function botonTbit() {
    var secs = Array.prototype.slice.call(document.querySelectorAll('main section[id]')).filter(function (s) { return s.querySelector('h1,h2'); });
    if (!secs.length) return;
    var C = 2 * Math.PI * 30;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'tbit-fab'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'tbit-panel');
    b.setAttribute('aria-label', 'Abrir el menú del módulo');
    b.innerHTML = '<svg class="anillo" viewBox="0 0 64 64" aria-hidden="true"><circle class="pista" cx="32" cy="32" r="30"/><circle class="avance" cx="32" cy="32" r="30" style="stroke-dasharray:' + C + ';stroke-dashoffset:' + C + '"/></svg><img class="cara" src="assets/tbit/tbit-cabeza.svg" alt=""><svg class="equis" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span class="tbit-aviso" aria-hidden="true"></span>';
    var velo = document.createElement('div'); velo.className = 'tbit-velo'; velo.hidden = true;
    var p = document.createElement('nav');
    p.id = 'tbit-panel'; p.className = 'tbit-panel'; p.hidden = true; p.setAttribute('aria-label', 'Menú del módulo');
    var tc = document.querySelector('.titulo-curso'), sub = tc && tc.querySelector('small') ? tc.querySelector('small').textContent : '';
    var curso = tc ? tc.childNodes[0].textContent.trim() : '';
    var lista = secs.map(function (s) { var t = s.querySelector('h1,h2'); return '<li><a href="#' + s.id + '" data-s="' + s.id + '">' + t.textContent + '</a></li>'; }).join('');
    p.innerHTML = '<p class="tp-t">' + (sub || curso) + '</p><p class="tp-sub">' + curso + '</p>' +
      '<div class="tbit-guia"><img src="assets/tbit/tbit-cabeza.svg" alt=""><div class="globo-tb"><span class="quien">T-bit</span><p id="tbit-dice"></p></div></div>' +
      '<p class="tbit-avance"><span>Va en el <b id="tbit-pct">0 %</b></span><i aria-hidden="true"><b id="tbit-bar"></b></i></p>' +
      '<ol class="tbit-lista">' + lista + '</ol>' + (modulo !== 'portada' ? '<a class="tbit-mapa" href="index.html">Ver el mapa del curso</a>' : '');
    document.body.appendChild(velo); document.body.appendChild(p); document.body.appendChild(b);
    var avance = b.querySelector('.avance'), dice = p.querySelector('#tbit-dice'), actual = null;
    var GENERAL = 'Lo acompaño en todo el módulo. Toque cualquier parte de la lista para ir directo.';
    function abrir(v) {
      p.hidden = !v; velo.hidden = !v; b.setAttribute('aria-expanded', v ? 'true' : 'false'); b.setAttribute('aria-label', v ? 'Cerrar el menú del módulo' : 'Abrir el menú del módulo'); b.classList.remove('nuevo');
      if (v) { var a = p.querySelector('a.activa') || p.querySelector('a'); if (a) a.focus(); }
    }
    function act() {
      var h = document.documentElement, q = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight), n = Math.round(Math.min(1, q) * 100);
      avance.style.strokeDashoffset = C * (1 - Math.min(1, q));
      p.querySelector('#tbit-pct').textContent = n + ' %'; p.querySelector('#tbit-bar').style.width = n + '%';
      var y = innerHeight * 0.4, cur = secs[0];
      secs.forEach(function (s) { if (s.getBoundingClientRect().top <= y) cur = s; });
      if (cur !== actual) {
        actual = cur;
        dice.textContent = cur.dataset.tbit || GENERAL;
        Array.prototype.forEach.call(p.querySelectorAll('.tbit-lista a'), function (a) { var on = a.dataset.s === cur.id; a.classList.toggle('activa', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
        if (cur.dataset.tbit && p.hidden) b.classList.add('nuevo');
      }
    }
    var tk = false;
    addEventListener('scroll', function () { if (!tk) { tk = true; requestAnimationFrame(function () { tk = false; act(); }); } }, { passive: true });
    act();
    b.addEventListener('click', function () { abrir(p.hidden); });
    velo.addEventListener('click', function () { abrir(false); b.focus(); });
    p.addEventListener('click', function (e) { if (e.target.closest('a')) abrir(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { abrir(false); b.focus(); } });
  }

  function marcarVisita() {
    var d = leer();
    if (modulo !== 'portada') { d['v:' + modulo] = 1; guardar(d); }
  }


  /* Grupo de personajes de la portada: si a la altura prevista no cabe a lo ancho,
     se reduce la altura del grupo entero (conserva la escala entre personajes). */
  function ajustarGrupos() {
    document.querySelectorAll('.grupo-portada').forEach(function (g) {
      g.style.height = '';
      var imgs = g.querySelectorAll('img'), total = 0, H = g.clientHeight;
      for (var i = 0; i < imgs.length; i++) {
        if (!imgs[i].complete) return;
        total += imgs[i].getBoundingClientRect().width;
      }
      var W = g.clientWidth * 0.97;
      if (total > W && total > 0) g.style.height = Math.floor(H * W / total) + 'px';
    });
  }
  window.addEventListener('load', ajustarGrupos);
  window.addEventListener('resize', ajustarGrupos);
  document.addEventListener('DOMContentLoaded', function () {
    montarJuegos();
    pintarEstrellas();
    reflexiones();
    misiones();
    criterios();
    progresoLectura();
    marcarVisita();
    botonTbit();
  });
})();
