/* Medición de uso de las herramientas (Google Analytics 4).
   Registra un evento cuando alguien pulsa un botón de cálculo o exporta un resultado.
   No guarda datos personales ni valores ingresados: solo el nombre de la herramienta. */
(function () {
  'use strict';
  var CALC = /^(calcular|calc|calculate|predecir|simular|generar|proyectar|estimar|ejecutar|analizar|evaluar|comparar|convertir|interpretar|resumir|run)/i;
  var EXPO = /^(descargar|copiar|rep(PDF|Word|Tex)|exportar|imprimir)/i;
  var REC = /^(recomend|rec[A-Z])/;
  var AUX = /^calcular(Auxiliar|AuxiliarIC)$/;
  var ultimo = { k: '', t: 0 };

  function herramienta() {
    var p = location.pathname.replace(/index\.html$/, '').replace(/^\/+|\/+$/g, '');
    var partes = p ? p.split('/') : ['inicio'];
    return { nombre: partes[partes.length - 1], seccion: partes.length > 1 ? partes[0] : '' };
  }

  function clasificar(el) {
    var oc = el.getAttribute && el.getAttribute('onclick');
    var nombre = '';
    if (oc) { var m = oc.match(/^\s*([A-Za-z_$][\w$]*)/); if (m) nombre = m[1]; }
    if (/^(window|document|this|event)$/.test(nombre)) nombre = '';
    if (!nombre) {
      nombre = (el.textContent || '').replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/, '').trim().split(/\s+/)[0] || '';
    }
    if (!nombre || AUX.test(nombre)) return null;
    if (CALC.test(nombre) || REC.test(nombre)) return { ev: 'calcular_herramienta', accion: nombre };
    if (EXPO.test(nombre)) return { ev: 'exportar_resultado', accion: nombre };
    return null;
  }

  document.addEventListener('click', function (e) {
    try {
      var el = e.target && e.target.closest ? e.target.closest('button, input[type=button], input[type=submit], a.btn, [role=button]') : null;
      if (!el || el.disabled || typeof window.gtag !== 'function') return;
      var c = clasificar(el);
      if (!c) return;
      var h = herramienta();
      var k = c.ev + '|' + h.nombre + '|' + c.accion;
      var ahora = Date.now();
      if (ultimo.k === k && ahora - ultimo.t < 1500) return;
      ultimo = { k: k, t: ahora };
      window.gtag('event', c.ev, { herramienta: h.nombre, seccion: h.seccion, accion: c.accion });
    } catch (err) { /* la medición nunca debe romper la herramienta */ }
  }, true);
  /* Clics en los bloques «Herramientas relacionadas» y «Las más consultadas».
     Solo registra el nombre de la página de origen y de destino. */
  document.addEventListener('click', function (e) {
    try {
      var a = e.target && e.target.closest ? e.target.closest('a[data-rel], a[data-top]') : null;
      if (!a || typeof window.gtag !== 'function') return;
      window.gtag('event', 'clic_herramienta_relacionada', {
        origen: herramienta().nombre,
        destino: a.getAttribute('data-rel') || a.getAttribute('data-top'),
        bloque: a.hasAttribute('data-top') ? 'mas_consultadas' : 'relacionadas'
      });
    } catch (err) { /* la medición nunca debe romper la página */ }
  }, true);
})();
