/* Videos del módulo: al bajar, el video se abre solo en pantalla completa.
   «Minimizar» lo deja en su sitio (miniatura) y sigue sonando.
   Con el video abierto, deslizar hacia abajo pasa a la sección siguiente; hacia arriba, a la anterior. */
(function () {
  var marcos = document.querySelectorAll('.v-marco');
  if (!marcos.length) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var capa = document.createElement('div');
  capa.className = 'v-capa';
  capa.hidden = true;
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.setAttribute('aria-label', 'Video en pantalla completa');
  capa.innerHTML =
    '<div class="v-escena"></div>' +
    '<button type="button" class="vc-min"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Minimizar</span></button>' +
    '<button type="button" class="vc-son" hidden><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Activar sonido</span></button>' +
    '<p class="v-pista" aria-hidden="true">Deslice hacia abajo para seguir</p>';
  document.body.appendChild(capa);
  var escena = capa.querySelector('.v-escena'), bMin = capa.querySelector('.vc-min'), bSon = capa.querySelector('.vc-son');
  var actual = null, lista = [], ultimoY = scrollY, suspender = 0, conGesto = false, abiertoEn = 0;

  function secciones() { return Array.prototype.slice.call(document.querySelectorAll('main > section, body > section, .seccion')); }
  function irA(el, dir) {
    if (!el) return;
    suspender = Date.now() + 1200;
    var top = dir > 0 ? el.getBoundingClientRect().top + scrollY - 70 : el.getBoundingClientRect().bottom + scrollY - innerHeight + 20;
    scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }

  function crear(marco) {
    var video = marco.querySelector('video'), sec = marco.closest('section') || marco;
    var c = { video: video, sec: sec, bloqueo: null, visto: false };
    var sub = document.createElement('p'); sub.className = 'vc-sub'; sub.style.visibility = 'hidden'; sub.setAttribute('aria-live', 'polite');
    marco.insertBefore(sub, video.nextSibling); c.sub = sub;
    function pista() {
      var t = video.textTracks && video.textTracks[0]; if (!t) return;
      if (t.mode !== 'hidden') t.mode = 'hidden';
      t.oncuechange = function () {
        var a = t.activeCues, txt = '';
        for (var i = 0; a && i < a.length; i++) txt += (txt ? ' ' : '') + a[i].text.replace(/\s*\n\s*/g, ' ');
        sub.textContent = txt || '\u00a0'; sub.style.visibility = txt ? 'visible' : 'hidden';
      };
    }
    pista();
    var tk = marco.querySelector('track'); if (tk) tk.addEventListener('load', pista);
    video.addEventListener('loadedmetadata', pista);
    c.abrir = function (dir) {
      if (actual) return;
      actual = c; c.bloqueo = 'ambos'; abiertoEn = Date.now();
      lista.forEach(function (o) { if (o !== c && !o.video.paused) o.video.pause(); });
      if (!c.visto || video.ended) { try { video.currentTime = 0; } catch (e) {} }
      c.visto = true;
      escena.appendChild(video); escena.appendChild(c.sub); pista();
      capa.hidden = false; document.documentElement.classList.add('v-abierta');
      requestAnimationFrame(function () { capa.classList.add('abierta'); });
      video.muted = false; bSon.hidden = true;
      var p = video.play();
      if (p && p.catch) p.catch(function () { video.muted = true; video.play().catch(function () {}); bSon.hidden = false; });
      bMin.focus({ preventScroll: true });
    };
    c.minimizar = function () {
      if (actual !== c) return;
      var sonaba = !video.paused;
      actual = null; c.bloqueo = 'ambos';
      capa.classList.remove('abierta'); capa.hidden = true; document.documentElement.classList.remove('v-abierta');
      marco.insertBefore(video, marco.firstChild); marco.insertBefore(c.sub, video.nextSibling); pista();
      suspender = Date.now() + 600;
      if (sonaba) video.play().catch(function () {});
    };
    c.ir = function (dir) {
      if (actual !== c) return;
      video.pause(); c.minimizar();
      c.bloqueo = dir > 0 ? 'bajando' : 'subiendo';
      var s = secciones(), i = s.indexOf(sec);
      if (dir > 0) irA(s[i + 1], 1); else irA(s[i - 1] || sec, -1);
    };
    c.revisar = function (dir) {
      var r = sec.getBoundingClientRect(), H = innerHeight;
      if (r.bottom <= 4 || r.top >= H - 4) { c.bloqueo = null; return; }
      if (reduce || actual || c.bloqueo === 'ambos') return;
      if (dir > 0 && c.bloqueo !== 'bajando' && r.top <= H * 0.3 && r.bottom >= H * 0.6) c.abrir(1);
      else if (dir < 0 && c.bloqueo !== 'subiendo' && r.bottom >= H * 0.7 && r.top <= H * 0.3) c.abrir(-1);
    };
    var bx = marco.querySelector('.v-expandir');
    if (bx) bx.addEventListener('click', function () { c.abrir(1); });
    video.addEventListener('ended', function () { if (actual === c) c.ir(1); });
    return c;
  }
  Array.prototype.forEach.call(marcos, function (m) { lista.push(crear(m)); });

  // Los navegadores solo dejan sonar un video si la persona ya tocó la página: se pide un toque al entrar.
  var inicio = document.createElement('div');
  inicio.className = 'vc-inicio';
  inicio.innerHTML = '<div class="vc-inicio-caja"><p>Este módulo tiene videos con voz y subtítulos. Suba el volumen de su equipo.</p><button type="button">Empezar el módulo</button></div>';
  document.body.appendChild(inicio);
  document.documentElement.classList.add('v-abierta');
  inicio.querySelector('button').addEventListener('click', function () {
    conGesto = true; inicio.remove(); document.documentElement.classList.remove('v-abierta');
    // desbloquea el audio de cada video con un play/pausa silencioso dentro del gesto
    lista.forEach(function (c) { var v = c.video; v.muted = true; var p = v.play(); if (p && p.then) p.then(function () { if (!(actual && actual.video === v)) { v.pause(); try { v.currentTime = 0; } catch (e) {} } v.muted = false; }).catch(function () { v.muted = false; }); else { v.pause(); v.muted = false; } });
  });
  inicio.querySelector('button').focus({ preventScroll: true });

  bMin.addEventListener('click', function () { if (actual) actual.minimizar(); });
  bSon.addEventListener('click', function () { if (actual) { actual.video.muted = false; bSon.hidden = true; } });
  // Un toque real en cualquier parte permite el sonido
  ['pointerup', 'click', 'keydown'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (!e.isTrusted) return; conGesto = true;
      if (actual && actual.video.muted && !(e.target.closest && e.target.closest('.vc-min'))) { actual.video.muted = false; bSon.hidden = true; }
    }, true);
  });

  // Con el video abierto: deslizar o girar la rueda pasa de sección
  function mover(dir) { if (!actual || Date.now() - abiertoEn < 700) return; actual.ir(dir); }
  capa.addEventListener('wheel', function (e) { e.preventDefault(); if (Math.abs(e.deltaY) > 25) mover(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  var y0 = null;
  capa.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; }, { passive: true });
  capa.addEventListener('touchmove', function (e) { if (!e.target.closest('video')) e.preventDefault(); }, { passive: false });
  capa.addEventListener('touchend', function (e) {
    if (y0 === null) return; var d = y0 - e.changedTouches[0].clientY; y0 = null;
    if (Math.abs(d) > 60) mover(d > 0 ? 1 : -1);
  });
  document.addEventListener('keydown', function (e) {
    if (!actual) return;
    if (e.key === 'Escape') { e.preventDefault(); actual.minimizar(); }
    else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); mover(1); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); mover(-1); }
  });

  var pend = false;
  addEventListener('scroll', function () {
    if (pend) return; pend = true;
    requestAnimationFrame(function () {
      pend = false;
      var y = scrollY, dir = y > ultimoY ? 1 : (y < ultimoY ? -1 : 0); ultimoY = y;
      if (!dir || Date.now() < suspender) { lista.forEach(function (c) { var r = c.sec.getBoundingClientRect(); if (r.bottom <= 4 || r.top >= innerHeight - 4) c.bloqueo = null; }); return; }
      lista.forEach(function (c) { c.revisar(dir); });
    });
  }, { passive: true });
})();
