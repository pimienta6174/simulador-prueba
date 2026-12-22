/* Lámina tocable: números sobre las piezas; al tocar uno se ve qué es y para qué sirve, dentro del mismo recuadro.
   Un número puede abrir un acercamiento (grupo) con sus propias piezas. Datos en <script type="application/json">. */
(function () {
  document.querySelectorAll('.ptoca:not(.psel)').forEach(function (raiz) {
    var d = JSON.parse(raiz.querySelector('script[type="application/json"]').textContent);
    var lienzo = raiz.querySelector('.ptoca-lienzo'), info = raiz.querySelector('.ptoca-info'),
        avance = raiz.querySelector('.ptoca-avance'), volver = raiz.querySelector('.ptoca-volver'), mano = raiz.querySelector('.ptoca-mano');
    var vistos = {}, total = d.partes.length, grupoAbierto = null, n = 0;
    function marca(p, num, esGrupo) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ptm' + (esGrupo ? ' ptm-grupo' : '');
      b.style.left = (p.x / d.w * 100) + '%'; b.style.top = (p.y / d.h * 100) + '%';
      b.dataset.grupo = p.grupo || '';
      b.textContent = num;
      b.setAttribute('aria-label', esGrupo ? p.nombre + ': acercar' : p.nombre);
      lienzo.appendChild(b);
      return b;
    }
    (d.grupos || []).forEach(function (g) {
      var b = marca(g, '+', true); b.dataset.abre = g.id; b.classList.add('nivel-0');
      b.addEventListener('click', function () { abre(g); quitaMano(); });
    });
    d.partes.forEach(function (p) {
      n++; var b = marca(p, n, false); b.classList.add(p.grupo ? 'nivel-' + p.grupo : 'nivel-0');
      p.boton = b;
      b.addEventListener('click', function () { muestra(p); quitaMano(); });
    });
    function quitaMano() { if (mano) { mano.remove(); mano = null; } }
    function estado() {
      raiz.dataset.grupo = grupoAbierto ? grupoAbierto.id : '';
      lienzo.style.transform = grupoAbierto ? 'translate(' + (50 - grupoAbierto.zoom * grupoAbierto.x / d.w * 100) + '%,' + (50 - grupoAbierto.zoom * grupoAbierto.y / d.h * 100) + '%) scale(' + grupoAbierto.zoom + ')' : '';
      raiz.style.setProperty('--z', grupoAbierto ? grupoAbierto.zoom : 1);
      volver.hidden = !grupoAbierto;
      var c = Object.keys(vistos).length;
      avance.textContent = c === total ? 'Ya vio las ' + total + ' partes.' : c + ' de ' + total + ' partes vistas';
    }
    function abre(g) { grupoAbierto = g; estado(); info.innerHTML = '<p class="ptoca-guia">' + g.guia + '</p>'; }
    volver.addEventListener('click', function () { grupoAbierto = null; estado(); });
    function muestra(p) {
      vistos[p.nombre] = 1; p.boton.classList.add('visto');
      raiz.querySelectorAll('.ptm.activo').forEach(function (x) { x.classList.remove('activo'); });
      p.boton.classList.add('activo');
      info.innerHTML = '<h4></h4><p><b>Qué es.</b> <span class="q"></span></p><p><b>Para qué sirve.</b> <span class="s"></span></p>';
      info.querySelector('h4').textContent = p.nombre;
      info.querySelector('.q').textContent = p.que;
      info.querySelector('.s').textContent = p.para;
      estado();
      (d.grupos || []).forEach(function (g) {
        var todos = d.partes.filter(function (x) { return x.grupo === g.id; }).every(function (x) { return vistos[x.nombre]; });
        raiz.querySelector('[data-abre="' + g.id + '"]').classList.toggle('visto', todos);
      });
    }
    estado();
  });
})();
/* Selector: botones arriba y la ficha del elegido abajo (dibujo + texto), todo en el mismo recuadro. */
(function () {
  document.querySelectorAll('.psel').forEach(function (raiz) {
    var d = JSON.parse(raiz.querySelector('script[type="application/json"]').textContent);
    var fila = raiz.querySelector('.psel-botones'), info = raiz.querySelector('.psel-info'), avance = raiz.querySelector('.ptoca-avance'), mano = raiz.querySelector('.ptoca-mano');
    var vistos = {}, botones = [];
    function elige(i, b) {
      var it = d.items[i];
      vistos[i] = 1;
      botones.forEach(function (x) { x.classList.remove('activo'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('activo', 'visto'); b.setAttribute('aria-pressed', 'true');
      info.innerHTML = '';
      var ficha = document.createElement('div'); ficha.className = 'psel-ficha';
      if (it.img) { var fig = document.createElement('div'); fig.className = 'psel-dib'; var im = document.createElement('img'); im.src = it.img; im.alt = it.alt || ''; fig.appendChild(im); ficha.appendChild(fig); }
      var tx = document.createElement('div'); tx.className = 'psel-txt';
      var h = document.createElement('h4'); h.textContent = it.nombre; tx.appendChild(h);
      it.filas.forEach(function (f) {
        var p = document.createElement('p');
        if (f[0]) { var k = document.createElement('b'); k.textContent = f[0] + '. '; p.appendChild(k); }
        p.appendChild(document.createTextNode(f[1])); tx.appendChild(p);
      });
      ficha.appendChild(tx); info.appendChild(ficha);
      var c = Object.keys(vistos).length; avance.textContent = c === d.items.length ? 'Ya vio los ' + c + '.' : c + ' de ' + d.items.length + ' vistos';
    }
    d.items.forEach(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'psel-b'; b.textContent = it.boton || it.nombre;
      b.addEventListener('click', function () { if (mano) { mano.remove(); mano = null; } elige(i, b); });
      fila.appendChild(b); botones.push(b);
    });
    elige(0, botones[0]);
    function ponMano() {   /* la manito señala la esquina del 2.º botón, sin tapar sus letras */
      if (!mano || !botones[1]) return;
      var b = botones[1];
      mano.style.left = (b.offsetLeft + b.offsetWidth - 16) + 'px';
      mano.style.top = (b.offsetTop + b.offsetHeight - 14) + 'px';
    }
    ponMano(); window.addEventListener('resize', ponMano);
  });
})();
