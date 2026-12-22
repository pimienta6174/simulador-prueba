/* Aviso de derechos de autor de la muestra controlada. Va en <head>: oculta la página hasta que se acepte. */
(function () {
  var CLAVE = 'tvetlabs-aviso-pedagogia';
  var ok = false;
  try { ok = sessionStorage.getItem(CLAVE) === 'si'; } catch (e) {}
  if (ok) return;
  var raiz = document.documentElement;
  raiz.classList.add('aviso-pendiente');
  var css = document.createElement('style');
  css.textContent =
    'html.aviso-pendiente body>*:not(.aviso){visibility:hidden!important}' +
    'html.aviso-pendiente,html.aviso-pendiente body{overflow:hidden!important}' +
    '.aviso{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;background:#F2EDE4}' +
    '.aviso::before{content:"";position:fixed;inset:-40px;background:url(' + 'assets/arte.svg' + ') center/cover no-repeat;filter:blur(16px) saturate(.8);opacity:.55}' +
    '.aviso::after{content:"";position:fixed;inset:0;background:rgba(242,237,228,.6)}' +
    '.aviso-caja{position:relative;z-index:1;background:#F2EDE4;color:#222222;border-radius:2px;box-shadow:0 0 0 1px #222222,inset 0 0 0 4px #F2EDE4,inset 0 0 0 5px #222222,0 18px 40px rgba(34,34,34,.25);max-width:560px;width:100%;margin:auto;padding:6px}' +
    '.aviso-arte{display:block;width:100%;aspect-ratio:16/7;object-fit:cover;box-shadow:0 0 0 1px #222222}' +
    '.aviso-txt{padding:18px 18px 18px}' +
    '.aviso-logo{height:34px;display:block;margin-bottom:12px}' +
    '.aviso h1{font-family:Jost,system-ui,sans-serif;font-size:clamp(22px,5.4vw,28px);line-height:1.15;margin:0 0 12px}' +
    '.aviso p{font-size:16px;line-height:1.5;margin:0 0 10px}' +
    '.aviso-botones{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}' +
    '.aviso-botones .boton{min-height:48px;padding:0 20px;font:600 15px Jost,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;border:2px solid #222;background:#C8553D;color:#fff;border-radius:2px}'+'.aviso-botones .boton.claro{background:transparent;color:#222}'+'.aviso p{font-family:Literata,Georgia,serif}';
  document.head.appendChild(css);

  function arma() {
    var a = document.createElement('div');
    a.className = 'aviso';
    a.setAttribute('role', 'dialog');
    a.setAttribute('aria-modal', 'true');
    a.setAttribute('aria-labelledby', 'aviso-titulo');
    a.innerHTML =
      '<div class="aviso-caja">' +
      '<img class="aviso-arte" src="' + 'assets/arte.svg' + '" alt="">' +
      '<div class="aviso-txt">' +
      '<img class="aviso-logo" src="' + 'assets/logo.svg' + '" alt="TvetLABS">' +
      '<h1 id="aviso-titulo">Este enlace se compartió con usted de manera controlada</h1>' +
      '<p>El Diplomado en pedagogía para formadores es un producto de TvetLABS. Todos los derechos de autor están reservados.</p>' +
      '<p>Están prohibidas su copia, su distribución y su comercialización, total o parcial, por cualquier medio, sin autorización escrita de TvetLABS.</p>' +
      '<p>Para continuar, acepte estas condiciones.</p>' +
      '<div class="aviso-botones"><button type="button" class="boton aviso-si">Acepto y continúo</button><button type="button" class="boton claro aviso-no">No acepto</button></div>' +
      '</div></div>';
    document.body.appendChild(a);
    a.querySelector('.aviso-si').focus();
    a.querySelector('.aviso-si').addEventListener('click', function () {
      try { sessionStorage.setItem(CLAVE, 'si'); } catch (e) {}
      raiz.classList.remove('aviso-pendiente');
      a.remove();
    });
    a.querySelector('.aviso-no').addEventListener('click', function () {
      document.querySelectorAll('video').forEach(function (v) { v.pause(); v.removeAttribute('src'); });
      a.querySelector('.aviso-txt').innerHTML =
        '<img class="aviso-logo" src="' + 'assets/logo.svg' + '" alt="TvetLABS">' +
        '<h1 id="aviso-titulo">Gracias por su visita</h1>' +
        '<p>Sin aceptar las condiciones no es posible ver este contenido. Puede cerrar esta pestaña.</p>' +
        '<div class="aviso-botones"><button type="button" class="boton claro aviso-no">Volver a leer las condiciones</button></div>';
      a.querySelector('.aviso-no').addEventListener('click', function () { location.reload(); });
    });
  }
  if (document.body) arma(); else document.addEventListener('DOMContentLoaded', arma);
})();
