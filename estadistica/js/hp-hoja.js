/* HPHoja — hoja de datos (cuadrícula) para las herramientas de estadística.
 *
 *   HPHoja.montar(el, opciones) → api
 *     opciones: { columnas:[{nombre,tipo}], filas, maxFilas, maxColumnas, tipos, alCambiar }
 *     api: columnas()  → [{ nombre, tipo, valores, malas:[filas], n }]
 *          valores(i)  → números de la columna i, o null si hay celdas inválidas (las marca)
 *          cargar(matriz, {encabezado}) · vaciar() · totalDatos()
 *
 *   HPHoja.numero(texto) → número | null (vacío) | NaN (no numérico). Acepta punto o coma decimal.
 *   HPHoja.numeros(texto) → { valores:[…], malos:[…] }  (para el cuadro "pegar texto")
 *   HPHoja.matriz(texto)  → matriz de textos desde lo pegado (Excel, CSV, listas)
 *
 * Decimal: «3,5» y «3.5» son 3,5. «1.234,5» y «1,234.5» son 1234,5. Una coma seguida de espacio separa datos.
 * Sin dependencias. Los colores salen de las variables CSS de la página (con valores de respaldo).
 */
(function (global) {
  'use strict';

  /* ───────── lectura de números ───────── */
  function numero(t) {
    t = String(t == null ? '' : t).replace(/[  \s]/g, '').replace(/−/g, '-');
    if (t === '') return null;
    if (/^[+-]?\d+([.,]\d+)?$/.test(t)) return Number(t.replace(',', '.'));
    if (/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) return Number(t.replace(/,/g, ''));
    if (/^[+-]?\d*[.,]\d+$/.test(t)) return Number(t.replace(',', '.'));
    if (/^[+-]?\d+([.,]\d+)?[eE][+-]?\d+$/.test(t)) return Number(t.replace(',', '.'));
    return NaN;
  }

  /* trozos de una línea sin tabuladores ni «;» */
  function trozos(linea) {
    var l = linea.trim().replace(/,\s+/g, ' ');
    var out = [];
    l.split(/\s+/).forEach(function (tk) {
      if (tk === '') return;
      if (tk.indexOf(',') >= 0 && !isNaN(numero(tk))) { out.push(tk); return; }   // 3,5 · 1.234,5 · 1,234
      if (tk.indexOf(',') >= 0) { tk.split(',').forEach(function (p) { if (p !== '') out.push(p); }); return; }  // 12,15,18
      out.push(tk);
    });
    return out;
  }

  /* texto pegado → matriz de textos */
  function matriz(txt) {
    var t = String(txt == null ? '' : txt).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    var lin = t.split('\n');
    while (lin.length && lin[lin.length - 1].trim() === '') lin.pop();
    while (lin.length && lin[0].trim() === '') lin.shift();
    if (!lin.length) return [];
    var tab = lin.some(function (l) { return l.indexOf('\t') >= 0; });
    var pcoma = !tab && lin.some(function (l) { return l.indexOf(';') >= 0; });
    var M;
    if (tab) M = lin.map(function (l) { return l.split('\t').map(function (c) { return c.trim(); }); });
    else if (pcoma) M = lin.map(function (l) { return l.split(';').map(function (c) { return c.trim(); }); });
    else {
      M = lin.map(function (l) { return trozos(l); });
      if (M.length === 1 && M[0].length > 1) M = M[0].map(function (c) { return [c]; });   // una línea de datos = una columna
    }
    var ancho = Math.max.apply(null, M.map(function (f) { return f.length; }));
    return M.map(function (f) { var o = f.slice(); while (o.length < ancho) o.push(''); return o; });
  }

  function numeros(texto) {
    var M = matriz(texto), v = [], malos = [];
    M.forEach(function (f) { f.forEach(function (c) { var n = numero(c); if (n === null) return; if (isNaN(n)) malos.push(c); else v.push(n); }); });
    return { valores: v, malos: malos };
  }

  /* ───────── estilos (una sola vez) ───────── */
  var CSS = '' +
    '.hh{margin:.2rem 0 .6rem}' +
    '.hh-bar{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;margin-bottom:.5rem}' +
    '.hh-bar button{background:var(--bg3,#161e35);color:var(--text,#e8edf8);border:1px solid var(--border,#2a3a5c);border-radius:7px;padding:.28rem .6rem;font:inherit;font-size:.74rem;cursor:pointer}' +
    '.hh-bar button:hover{border-color:var(--accent,#00d4ff)}' +
    '.hh-bar button:disabled{opacity:.4;cursor:default}' +
    '.hh-info{margin-left:auto;font-size:.72rem;color:var(--text3,#8a9bb8)}' +
    '.hh-wrap{overflow:auto;max-height:340px;border:1px solid var(--border,#2a3a5c);border-radius:9px;background:var(--bg3,#161e35)}' +
    '.hh table{border-collapse:separate;border-spacing:0;width:100%;min-width:max-content}' +
    '.hh th,.hh td{padding:0;border-right:1px solid var(--border,#2a3a5c);border-bottom:1px solid var(--border,#2a3a5c)}' +
    '.hh thead th{position:sticky;top:0;z-index:2;background:var(--panel,#1a2340);min-width:130px;padding:.3rem .35rem;text-align:left;font-weight:400}' +
    '.hh .hh-i{position:sticky;left:0;z-index:1;background:var(--panel,#1a2340);min-width:2.4rem;width:2.4rem;text-align:center;font-size:.68rem;color:var(--text3,#8a9bb8);font-weight:400}' +
    '.hh thead .hh-i{z-index:3}' +
    '.hh input,.hh select{box-sizing:border-box;width:100%;background:transparent;color:var(--text,#e8edf8);border:0;font:inherit;font-size:.82rem;padding:.38rem .45rem;outline:none;border-radius:0}' +
    '.hh .hh-nom{font-weight:600;border-bottom:1px dashed var(--border,#2a3a5c);margin-bottom:.15rem}' +
    '.hh select{font-size:.72rem;color:var(--text3,#8a9bb8);padding:.15rem .3rem;background:var(--panel,#1a2340)}' +
    '.hh .hh-c{font-family:"Space Mono",ui-monospace,monospace;font-size:.8rem;text-align:right}' +
    '.hh .hh-c:focus,.hh .hh-nom:focus{background:rgba(0,212,255,.10);box-shadow:inset 0 0 0 1.5px var(--accent,#00d4ff)}' +
    '.hh .hh-mal{background:rgba(255,107,107,.18)!important;box-shadow:inset 0 0 0 1.5px #ff6b6b}' +
    '.hh .hh-q{border:0;background:transparent;color:var(--text3,#8a9bb8);cursor:pointer;font-size:.75rem;padding:0 .3rem;float:right}' +
    '.hh .hh-q:hover{color:#ff6b6b}' +
    '.hh-ayuda{font-size:.7rem;color:var(--text3,#8a9bb8);margin:.4rem 0 0;line-height:1.5}' +
    '.hh-msg{font-size:.72rem;color:#ffb347;margin:.3rem 0 0;min-height:1em}' +
    '.hh-tabs{display:flex;gap:.3rem;margin:.1rem 0 .5rem}' +
    '.hh-tab{background:var(--bg3,#161e35);color:var(--text3,#8a9bb8);border:1px solid var(--border,#2a3a5c);border-radius:8px 8px 0 0;padding:.4rem .8rem;font:inherit;font-size:.78rem;cursor:pointer}' +
    '.hh-tab.on{color:var(--text,#e8edf8);border-color:var(--accent,#00d4ff);background:rgba(0,212,255,.08)}';
  function inyectarCSS() {
    if (document.getElementById('hh-css')) return;
    var s = document.createElement('style'); s.id = 'hh-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  var ESC = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ───────── componente ───────── */
  function montar(el, op) {
    inyectarCSS();
    op = op || {};
    var TIPOS = op.tipos || ['numérica'];
    var MAXF = op.maxFilas || 500, MAXC = op.maxColumnas || 10;
    var cols = (op.columnas && op.columnas.length ? op.columnas : [{ nombre: 'Variable 1', tipo: TIPOS[0] }]).map(function (c) { return { nombre: c.nombre, tipo: c.tipo || TIPOS[0] }; });
    var NF = Math.min(MAXF, Math.max(3, op.filas || 8));
    var D = [];   // D[fila][col] texto
    function celdasVacias(nf, nc) { var T = []; for (var i = 0; i < nf; i++) { T.push([]); for (var j = 0; j < nc; j++) T[i].push(''); } return T; }
    D = celdasVacias(NF, cols.length);
    var host = el;

    function render(foco) {
      var h = '<div class="hh">' +
        '<div class="hh-bar">' +
        '<button type="button" data-a="fila+">+ Fila</button>' +
        '<button type="button" data-a="fila-">− Fila</button>' +
        (op.maxColumnas === 1 || op.fijas ? '' : '<button type="button" data-a="col+">+ Columna</button>') +
        (op.ejemplo ? '<button type="button" data-a="ejemplo">Ejemplo</button>' : '') +
        '<button type="button" data-a="vaciar">Vaciar</button>' +
        '<span class="hh-info" id="hh-info"></span></div>' +
        '<div class="hh-wrap"><table><thead><tr><th class="hh-i">#</th>';
      cols.forEach(function (c, j) {
        h += '<th><input class="hh-nom" data-j="' + j + '" value="' + ESC(c.nombre) + '" aria-label="Nombre de la columna ' + (j + 1) + '" maxlength="40">' +
          (cols.length > 1 && !op.fijas ? '<button type="button" class="hh-q" data-q="' + j + '" title="Quitar esta columna" aria-label="Quitar la columna ' + (j + 1) + '">✕</button>' : '') +
          (TIPOS.length > 1 ? '<select class="hh-tipo" data-j="' + j + '" aria-label="Tipo de la columna ' + (j + 1) + '">' + TIPOS.map(function (t) { return '<option' + (t === c.tipo ? ' selected' : '') + '>' + ESC(t) + '</option>'; }).join('') + '</select>' : '') +
          '</th>';
      });
      h += '</tr></thead><tbody>';
      for (var i = 0; i < D.length; i++) {
        h += '<tr><th class="hh-i">' + (i + 1) + '</th>';
        for (var j = 0; j < cols.length; j++) h += '<td><input class="hh-c" inputmode="decimal" autocomplete="off" data-i="' + i + '" data-j="' + j + '" value="' + ESC(D[i][j]) + '" aria-label="Fila ' + (i + 1) + ', ' + ESC(cols[j].nombre) + '"></td>';
        h += '</tr>';
      }
      h += '</tbody></table></div>' +
        '<div class="hh-msg" id="hh-msg" role="status"></div>' +
        '<p class="hh-ayuda">Escribe o pega desde Excel (cada dato en su celda). El decimal puede ir con punto o con coma. Enter baja a la celda siguiente.</p></div>';
      host.innerHTML = h;
      info();
      if (foco) { var f = host.querySelector('.hh-c[data-i="' + foco[0] + '"][data-j="' + foco[1] + '"]'); if (f) { f.focus(); f.select(); } }
    }

    function info() {
      var n = 0; cols.forEach(function (c, j) { for (var i = 0; i < D.length; i++) if (String(D[i][j]).trim() !== '') n++; });
      var e = host.querySelector('#hh-info'); if (e) e.textContent = n + (n === 1 ? ' dato' : ' datos') + ' · ' + D.length + ' filas × ' + cols.length + (cols.length === 1 ? ' columna' : ' columnas');
    }
    function msg(t) { var e = host.querySelector('#hh-msg'); if (e) e.textContent = t || ''; }
    function cambio() { info(); if (typeof op.alCambiar === 'function') op.alCambiar(api); }

    function asegurarFilas(n) { var ok = true; if (n > MAXF) { n = MAXF; ok = false; } while (D.length < n) { D.push(cols.map(function () { return ''; })); } return ok; }
    function asegurarCols(n) { var ok = true; if (n > MAXC) { n = MAXC; ok = false; } while (cols.length < n) { cols.push({ nombre: 'Variable ' + (cols.length + 1), tipo: TIPOS[0] }); D.forEach(function (f) { f.push(''); }); } return ok; }

    /* ───────── eventos ───────── */
    host.addEventListener('click', function (e) {
      var q = e.target.getAttribute && e.target.getAttribute('data-q');
      if (q !== null && q !== undefined) { var j = +q; cols.splice(j, 1); D.forEach(function (f) { f.splice(j, 1); }); render(); cambio(); return; }
      var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'fila+') { if (D.length >= MAXF) { msg('Máximo ' + MAXF + ' filas en la hoja. Para más datos sube un archivo.'); return; } asegurarFilas(D.length + 1); render([D.length - 1, 0]); }
      else if (a === 'fila-') { if (D.length > 3) { D.pop(); render(); cambio(); } }
      else if (a === 'col+') { if (cols.length >= MAXC) { msg('Máximo ' + MAXC + ' columnas.'); return; } asegurarCols(cols.length + 1); render(); cambio(); }
      else if (a === 'ejemplo') { cargar(op.ejemplo, { encabezado: true }); }
      else if (a === 'vaciar') { D = celdasVacias(Math.max(8, Math.min(D.length, 8)), cols.length); render(); cambio(); }
    });
    host.addEventListener('input', function (e) {
      var t = e.target;
      if (t.classList.contains('hh-c')) { D[+t.getAttribute('data-i')][+t.getAttribute('data-j')] = t.value; t.classList.remove('hh-mal'); msg(''); cambio(); }
      else if (t.classList.contains('hh-nom')) { cols[+t.getAttribute('data-j')].nombre = t.value; cambio(); }
    });
    host.addEventListener('change', function (e) {
      var t = e.target; if (t.classList.contains('hh-tipo')) { cols[+t.getAttribute('data-j')].tipo = t.value; cambio(); }
    });
    host.addEventListener('keydown', function (e) {
      var t = e.target; if (!t.classList || !t.classList.contains('hh-c')) return;
      var i = +t.getAttribute('data-i'), j = +t.getAttribute('data-j'), ni = i, nj = j;
      if (e.key === 'Enter' || e.key === 'ArrowDown') { ni = i + 1; }
      else if (e.key === 'ArrowUp') { ni = i - 1; }
      else if (e.key === 'ArrowRight' && t.selectionStart === t.value.length) { nj = j + 1; }
      else if (e.key === 'ArrowLeft' && t.selectionEnd === 0) { nj = j - 1; }
      else return;
      e.preventDefault();
      if (ni >= D.length) { if (D.length >= MAXF) return; asegurarFilas(D.length + 1); render([ni, nj]); cambio(); return; }
      if (ni < 0 || nj < 0 || nj >= cols.length) return;
      var d = host.querySelector('.hh-c[data-i="' + ni + '"][data-j="' + nj + '"]'); if (d) { d.focus(); d.select(); }
    });
    function esEnc(M) {
      if (!(M.length > 1)) return false;
      var prim = M[0].every(function (c) { return c === '' || isNaN(numero(c)); }) && M[0].some(function (c) { return c !== ''; });
      if (!prim) return false;
      var restoNum = M.slice(1).some(function (f) { return f.some(function (c) { var n = numero(c); return n !== null && !isNaN(n); }); });
      if (restoNum) return true;
      if (TIPOS.length < 2) return false;
      // todo texto: es encabezado si ningún rótulo de la primera fila se repite en su columna
      return M[0].every(function (c, j) { if (c === '') return true; var k = String(c).toLowerCase(); return !M.slice(1).some(function (f) { return String(f[j] == null ? '' : f[j]).toLowerCase() === k; }); });
    }
    host.addEventListener('paste', function (e) {
      var t = e.target; if (!t.classList || !t.classList.contains('hh-c')) return;
      var txt = (e.clipboardData || global.clipboardData).getData('text'); if (txt == null) return;
      var M = matriz(txt); if (!M.length) return;
      // un solo valor: dejar que el navegador pegue normalmente
      if (M.length === 1 && M[0].length === 1) return;
      e.preventDefault();
      var i0 = +t.getAttribute('data-i'), j0 = +t.getAttribute('data-j'), aviso = '';
      // encabezado: toda la primera fila es texto y el resto contiene números
      if (esEnc(M) && i0 === 0) {
        asegurarCols(j0 + M[0].length);
        M[0].forEach(function (c, k) { if (cols[j0 + k] && c !== '') cols[j0 + k].nombre = c; });
        M = M.slice(1);
      }
      var okF = asegurarFilas(i0 + M.length), okC = asegurarCols(j0 + M[0].length);
      M.forEach(function (f, di) { f.forEach(function (c, dj) { if (D[i0 + di] && cols[j0 + dj]) D[i0 + di][j0 + dj] = c; }); });
      if (!okF) aviso = 'Se pegaron solo las primeras ' + MAXF + ' filas (máximo de la hoja). Para más datos sube un archivo. ';
      if (!okC) aviso += 'Se pegaron solo las primeras ' + MAXC + ' columnas.';
      render([Math.min(i0, D.length - 1), j0]); msg(aviso); cambio();
    });

    /* ───────── API ───────── */
    function columnas() {
      return cols.map(function (c, j) {
        var v = [], malas = [], ids = [];
        for (var i = 0; i < D.length; i++) {
          var x = String(D[i][j]).trim(); if (x === '') continue;
          if (c.tipo === 'numérica') { var n = numero(x); if (n === null) continue; if (isNaN(n)) malas.push(i); else v.push(n); ids.push(i); }
          else { v.push(x); ids.push(i); }
        }
        return { nombre: (c.nombre || '').trim() || ('Variable ' + (j + 1)), tipo: c.tipo, valores: v, malas: malas, filas: ids, n: v.length };
      });
    }
    function marcar(j, malas) {
      host.querySelectorAll('.hh-c[data-j="' + j + '"]').forEach(function (inp) { inp.classList.toggle('hh-mal', malas.indexOf(+inp.getAttribute('data-i')) >= 0); });
    }
    function valores(j) {
      var c = columnas()[j]; if (!c) return null;
      marcar(j, c.malas);
      if (c.malas.length) { msg('Hay ' + c.malas.length + (c.malas.length === 1 ? ' celda' : ' celdas') + ' con texto en la columna «' + c.nombre + '» (marcadas en rojo). Corrígelas o bórralas.'); return null; }
      return c.valores;
    }
    function cargar(mat, o) {
      o = o || {};
      if (!mat || !mat.length) return;
      var M = mat.map(function (f) { return f.map(function (c) { return c == null ? '' : String(c); }); });
      var enc = o.encabezado;
      if (enc === undefined) {
        var p = M[0].every(function (c) { return c === '' || isNaN(numero(c)); }) && M[0].some(function (c) { return c !== ''; });
        enc = p && M.length > 1;
        if (enc === false && TIPOS.length > 1) enc = esEnc(M);
      }
      var nombres = null;
      if (enc) { nombres = M[0]; M = M.slice(1); }
      if (!nombres && o.nombres) nombres = o.nombres;
      var ancho = Math.min(MAXC, Math.max.apply(null, M.map(function (f) { return f.length; })));
      var alto = Math.min(MAXF, M.length);
      var aviso = '';
      if (M.length > MAXF) aviso = 'La hoja muestra las primeras ' + MAXF + ' filas del archivo.';
      if (op.fijas) {
        ancho = cols.length;
        if (nombres && o.nombres !== false) for (var q = 0; q < ancho; q++) if (nombres[q]) cols[q].nombre = nombres[q];
      } else {
        cols.length = 0;
        for (var j = 0; j < ancho; j++) cols.push({ nombre: (nombres && nombres[j]) ? nombres[j] : 'Variable ' + (j + 1), tipo: (o.tiposCols && o.tiposCols[j]) || TIPOS[0] });
      }
      D = celdasVacias(Math.max(alto, 8), cols.length);
      for (var i = 0; i < alto; i++) for (var k = 0; k < ancho; k++) D[i][k] = M[i][k] == null ? '' : M[i][k];
      render(); msg(aviso); cambio();
    }
    function vaciar() { D = celdasVacias(8, cols.length); render(); cambio(); }
    function totalDatos() { var n = 0; columnas().forEach(function (c) { n += c.n; }); return n; }
    function nombres() { return cols.map(function (c) { return c.nombre; }); }
    function poner(j, nom) { if (cols[j]) { cols[j].nombre = nom; render(); cambio(); } }
    var api = { guardar: function (g) { activarGuarda(); GUARDAS.push(g); }, nombres: nombres, poner: poner, columnas: columnas, valores: valores, cargar: cargar, vaciar: vaciar, totalDatos: totalDatos, mensaje: msg };
    render();
    return api;
  }

  /* enlazar: hoja de columnas fijas que alimenta textareas ocultas (fuente de verdad de la página).
     spec: {columnas:[{nombre, ta:'id-textarea'}], pareado:bool, filas, ejemplo, botones:[selector], alCambiar(api)} */
  var GUARDAS = [];
  var GUARDA_ON = false;
  function guardaClick(e) {
    GUARDAS.forEach(function (g) {
      if (!g.ta || !document.contains(g.ta)) return;
      var b = e.target.closest && e.target.closest(g.sel); if (!b) return;
      g.sync();
      if (g.api.__malas) { e.stopImmediatePropagation(); e.preventDefault(); var eb = document.getElementById('error-box'); if (eb) { eb.textContent = '⚠ Hay celdas con texto en la hoja (marcadas en rojo). Corrígelas o bórralas.'; eb.style.display = 'block'; } }
    });
  }
  function activarGuarda() { if (!GUARDA_ON) { GUARDA_ON = true; document.addEventListener('click', guardaClick, true); } }
  function enlazar(el, spec) {
    var tas = spec.columnas.map(function (c) { return document.getElementById(c.ta); });
    var api, interno = false, pend = false;
    var desc = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    function desdeTextareas() {
      pend = false;
      var cols = tas.map(function (t) { return t ? HPHoja.numeros(desc.get.call(t)).valores.map(String) : []; });
      var nf = Math.max.apply(null, cols.map(function (c) { return c.length; }));
      if (!nf) { api.vaciar(); return; }
      var M = []; for (var i = 0; i < nf; i++) M.push(cols.map(function (c) { return c[i] == null ? '' : c[i]; }));
      api.cargar(M, { encabezado: false });
    }
    function sincronizar() {
      var C = api.columnas(), malas = 0;
      C.forEach(function (c, j) { api.valores(j); malas += c.malas.length; });
      var filas;
      if (spec.pareado) {
        var map = {}; C.forEach(function (c) { c.filas.forEach(function (i) { map[i] = (map[i] || 0) + 1; }); });
        filas = Object.keys(map).filter(function (i) { return map[i] === C.length; }).map(Number).sort(function (a, b) { return a - b; });
      }
      C.forEach(function (c, j) {
        var out;
        if (spec.pareado) { out = filas.map(function (i) { return c.valores[c.filas.indexOf(i)]; }); }
        else out = c.valores;
        if (tas[j]) { interno = true; tas[j].value = out.join(', '); interno = false; }
      });
      api.__malas = malas;
      var parc = 0;
      if (spec.pareado) { C.forEach(function (c) { parc += c.n; }); var descartadas = parc - filas.length * C.length; if (descartadas > 0 && !malas) api.mensaje('Se usan ' + filas.length + ' filas completas; ' + descartadas + ' dato(s) sin pareja se omiten.'); }
      if (typeof spec.alCambiar === 'function') spec.alCambiar(api, C);
    }
    api = montar(el, { columnas: spec.columnas.map(function (c) { return { nombre: c.nombre, tipo: 'numérica' }; }), fijas: true, filas: spec.filas || 8, maxColumnas: spec.columnas.length, ejemplo: spec.ejemplo, tipos: ['numérica'], alCambiar: sincronizar });
    // maxColumnas=1 oculta "+ Columna"; fijas lo oculta para el resto
    tas.forEach(function (t) {
      if (!t) return;
      Object.defineProperty(t, 'value', { configurable: true, get: function () { return desc.get.call(t); }, set: function (v) {
        desc.set.call(t, v);
        if (!interno && !pend) { pend = true; Promise.resolve().then(desdeTextareas); }
      } });
    });
    tas.forEach(function (t) { if (t) { var g = t.closest('.param-group') || t; g.style.display = 'none'; } });
    // bloqueo de botones con celdas inválidas
    activarGuarda();
    GUARDAS.push({ ta: tas[0], api: api, sel: (spec.botones || ['.calc-btn']).join(','), sync: sincronizar });
    api.sincronizar = sincronizar;
    return api;
  }

  global.HPHoja = { montar: montar, enlazar: enlazar, numero: numero, numeros: numeros, matriz: matriz };
})(window);
