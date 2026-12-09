/* IC desde datos completos por celdas: calcula n, x̄, s, intervalos (t o Z), varianza y verifica un valor.
   Depende de: HPHoja, MI (motor-intervalos.js) y de las funciones de la página (currentIC). */
(function () {
  'use strict';
  var hoja = null, tipo = 'num';
  var ESC = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function f(v, d) { if (v === undefined || v === null || !isFinite(v)) return '—'; return Number(v).toFixed(d == null ? 4 : d).replace('.', ','); }
  function fp(p) { return p < 0.0001 ? '< 0,0001' : '= ' + f(p, 4); }
  function nz(el) { return document.getElementById(el); }
  function num(txt) { var n = HPHoja.numero(String(txt)); return (n === null || isNaN(n)) ? NaN : n; }

  function resumen(x) {
    var n = x.length, m = x.reduce(function (a, b) { return a + b; }, 0) / n, ss = x.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0);
    var s = n > 1 ? Math.sqrt(ss / (n - 1)) : NaN, o = x.slice().sort(function (a, b) { return a - b; });
    function q(p) { var h = (n - 1) * p, lo = Math.floor(h), hi = Math.ceil(h); return o[lo] + (h - lo) * (o[hi] - o[lo]); }
    var q1 = q(0.25), q3 = q(0.75), iqr = q3 - q1, atip = x.filter(function (v) { return v < q1 - 1.5 * iqr || v > q3 + 1.5 * iqr; }).length;
    var sk = 0; if (n > 2 && s > 0) { var m3 = x.reduce(function (a, b) { return a + Math.pow(b - m, 3); }, 0) / n, m2 = ss / n; sk = m3 / Math.pow(m2, 1.5); sk = sk * Math.sqrt(n * (n - 1)) / (n - 2); }
    return { n: n, media: m, s: s, s2: s * s, min: o[0], max: o[n - 1], mediana: q(0.5), atipicos: atip, asim: sk };
  }

  function cuerpo() {
    return '' +
      '<div class="disclaimer">⚠️ Herramienta orientativa de uso académico. Los resultados y las interpretaciones automáticas no reemplazan el criterio del docente ni un análisis estadístico formal.</div>' +
      '<div class="prueba-header"><h2>Intervalo de confianza desde mis datos (celdas)</h2><span class="formula">x̄ ± t · (s/√n)  ·  o  x̄ ± Z · (σ/√n)</span></div>' +
      '<div class="calc-grid"><div class="panel"><h3>Datos</h3>' +
      '<div class="param-group"><label>Tipo de variable</label><select id="icd-tipo"><option value="num">Numérica (media y varianza)</option><option value="cat">Sí / No u otra categoría (proporción)</option></select></div>' +
      '<div id="icd-hoja"></div>' +
      '<div class="param-group" id="icd-exito-g" style="display:none"><label>Categoría que cuenta como «éxito»</label><select id="icd-exito"></select></div>' +
      '<div class="param-group" style="margin-top:.8rem"><label>Nivel de confianza</label><select id="icd-conf"><option value="0.90">90%</option><option value="0.95" selected>95%</option><option value="0.99">99%</option></select></div>' +
      '<div class="param-group" id="icd-sigma-g"><label>σ poblacional conocida (opcional)</label><input type="number" id="icd-sigma" step="any" placeholder="Déjalo vacío si σ es desconocida → se usa t"></div>' +
      '<div class="param-group"><label>Tamaño de la población N (opcional)</label><input type="number" id="icd-N" step="1" min="2" placeholder="Ej: 200 — corrige el error si n es más del 5 % de N"></div>' +
      '<div class="param-group"><label id="icd-v0-l">Valor a verificar μ₀ (opcional)</label><input type="text" id="icd-v0" inputmode="decimal" placeholder="Ej: 50 — ¿pertenece este valor al intervalo?"></div>' +
      '<div class="param-group"><label>Hipótesis alterna para ese valor</label><select id="icd-alt"><option value="two">Distinto de (bilateral)</option><option value="less">Menor que</option><option value="greater">Mayor que</option></select></div>' +
      '<button class="calc-btn" id="icd-calc">Calcular</button><div class="error-box" id="error-box"></div></div>' +
      '<div class="panel" id="resultados-panel"><div style="text-align:center;color:var(--text3);font-size:0.85rem;padding:2rem;">Escribe o pega tus datos en la hoja y presiona <strong style="color:var(--text)">Calcular</strong></div></div></div>';
  }

  var EJ_NUM = [['Datos'], ['12,5'], ['15'], ['18,2'], ['14'], ['20,1'], ['16'], ['13,4'], ['17']];
  var EJ_CAT = [['Respuesta'], ['Sí'], ['No'], ['Sí'], ['Sí'], ['No'], ['Sí'], ['Sí'], ['No'], ['Sí'], ['Sí']];

  function montarHoja() {
    var cont = nz('icd-hoja'); cont.innerHTML = '';
    hoja = HPHoja.montar(cont, { columnas: [{ nombre: tipo === 'num' ? 'Datos' : 'Respuesta', tipo: tipo === 'num' ? 'numérica' : 'texto' }], tipos: [tipo === 'num' ? 'numérica' : 'texto'], maxColumnas: 1, filas: 10, maxFilas: 1000, ejemplo: tipo === 'num' ? EJ_NUM : EJ_CAT, alCambiar: function () { if (tipo === 'cat') llenarExito(); } });
    nz('icd-sigma-g').style.display = tipo === 'num' ? '' : 'none';
    nz('icd-exito-g').style.display = tipo === 'cat' ? '' : 'none';
    nz('icd-v0-l').textContent = tipo === 'num' ? 'Valor a verificar μ₀ (opcional)' : 'Proporción a verificar p₀ (opcional, entre 0 y 1)';
    nz('icd-v0').placeholder = tipo === 'num' ? 'Ej: 50 — ¿pertenece este valor al intervalo?' : 'Ej: 0,5';
    if (tipo === 'cat') llenarExito();
  }
  function llenarExito() {
    var v = hoja.columnas()[0].valores.map(function (s) { return String(s).trim(); }), cnt = {}, ord = [];
    v.forEach(function (s) { if (!(s in cnt)) { cnt[s] = 0; ord.push(s); } cnt[s]++; });
    var sel = nz('icd-exito'), act = sel.value;
    sel.innerHTML = ord.map(function (s) { return '<option value="' + ESC(s) + '"' + (s === act ? ' selected' : '') + '>' + ESC(s) + ' (' + cnt[s] + ')</option>'; }).join('') || '<option value="">— escribe datos —</option>';
  }
  function err(m) { var b = nz('error-box'); b.textContent = '⚠ ' + m; b.style.display = 'block'; }

  function calcular() {
    nz('error-box').style.display = 'none';
    var c = hoja.columnas()[0]; hoja.valores(0);
    if (c.malas.length) return err('Hay celdas con texto en la hoja (marcadas en rojo). Corrígelas o bórralas.');
    var conf = parseFloat(nz('icd-conf').value), alt = nz('icd-alt').value, v0t = nz('icd-v0').value.trim(), v0 = v0t === '' ? null : num(v0t);
    if (v0t !== '' && isNaN(v0)) return err('El valor a verificar no es un número válido.');
    var alfa = 1 - conf, html, Nt = nz('icd-N').value.trim(), N = Nt === '' ? null : num(Nt);
    if (Nt !== '' && (isNaN(N) || N < 2 || N !== Math.floor(N))) return err('El tamaño de la población N debe ser un entero mayor o igual a 2 (o déjalo vacío).');
    function fpcDe(n) { if (N === null) return 1; if (N < n) return -1; return n === N ? 0 : Math.sqrt((N - n) / (N - 1)); }
    if (tipo === 'num') {
      var x = c.valores; if (x.length < 2) return err('Escribe al menos 2 datos numéricos.');
      var r = resumen(x), sgT = nz('icd-sigma').value.trim(), sg = sgT === '' ? null : num(sgT);
      if (sgT !== '' && (isNaN(sg) || sg <= 0)) return err('σ debe ser un número positivo (o déjalo vacío).');
      var fpc = fpcDe(r.n); if (fpc < 0) return err('N no puede ser menor que el número de datos (n = ' + r.n + ').');
      var usaZ = sg !== null, se = (usaZ ? sg : r.s) / Math.sqrt(r.n) * fpc, df = r.n - 1;
      var crit = usaZ ? MI.invNormal(1 - alfa / 2) : MI.invT(1 - alfa / 2, df), mg = crit * se, lo = r.media - mg, hi = r.media + mg;
      var v = icVarianza({ n: r.n, s2: r.s2, confianza: conf });
      html = '<h3>Resultado</h3><div class="resultado-grid">' +
        '<div class="resultado-card"><div class="lbl">n</div><div class="val">' + r.n + '</div></div>' +
        '<div class="resultado-card"><div class="lbl">Media x̄</div><div class="val">' + f(r.media) + '</div></div>' +
        '<div class="resultado-card"><div class="lbl">Desv. estándar s</div><div class="val">' + f(r.s) + '</div></div>' +
        '<div class="resultado-card"><div class="lbl">Error estándar</div><div class="val">' + f(se) + '</div></div>' +
        '<div class="resultado-card"><div class="lbl">' + (usaZ ? 'Z crítico' : 't crítico (gl = ' + df + ')') + '</div><div class="val">' + f(crit) + '</div></div>' +
        '<div class="resultado-card"><div class="lbl">Mediana</div><div class="val">' + f(r.mediana) + '</div></div>' +
        (N !== null ? '<div class="resultado-card"><div class="lbl">Factor de corrección (N = ' + N + ')</div><div class="val">' + f(fpc) + '</div></div>' : '') + '</div>' +
        '<div class="intervalo-box"><div class="conf-label">IC del ' + (conf * 100).toFixed(0) + '% para la media — ' + (usaZ ? 'Z (σ conocida = ' + f(sg) + ')' : 't (σ desconocida)') + (N !== null ? ' · población finita' : '') + '</div><div class="rango">[ ' + f(lo) + ' , ' + f(hi) + ' ]</div>' +
        '<div class="conclusion-text">Con ' + (conf * 100).toFixed(0) + '% de confianza, la media poblacional está entre ' + f(lo) + ' y ' + f(hi) + '. Margen de error: ±' + f(mg) + '.' +
        (N !== null ? '<br>Se aplicó la <b>corrección por población finita</b> (N = ' + N + ', n/N = ' + f(100 * r.n / N, 1) + ' %): el error estándar se multiplicó por √((N − n)/(N − 1)) = ' + f(fpc) + '.' + (r.n / N < 0.05 ? ' Como n es menos del 5 % de N, el efecto es casi nulo.' : '') + (fpc === 0 ? ' Con n = N se midió toda la población: no hay error de muestreo.' : '') : '') + '</div></div>';
      html += '<div class="intervalo-box" style="margin-top:.8rem"><div class="conf-label">IC del ' + (conf * 100).toFixed(0) + '% para la varianza y la desviación estándar (ji-cuadrado, gl = ' + df + ')</div><div class="rango" style="font-size:1.05rem">σ² ∈ [ ' + f(v.inferior) + ' , ' + f(v.superior) + ' ]   ·   σ ∈ [ ' + f(Math.sqrt(v.inferior)) + ' , ' + f(Math.sqrt(v.superior)) + ' ]</div></div>';
      var T = null;
      if (v0 !== null) {
        var est = se > 0 ? (r.media - v0) / se : (r.media === v0 ? 0 : Infinity), p;
        if (usaZ) p = alt === 'two' ? 2 * (1 - MI.normCDF(Math.abs(est))) : alt === 'less' ? MI.normCDF(est) : 1 - MI.normCDF(est);
        else p = alt === 'two' ? 2 * (1 - MI.tCDF(Math.abs(est), df)) : alt === 'less' ? MI.tCDF(est, df) : 1 - MI.tCDF(est, df);
        p = Math.min(1, p); var dentro = v0 >= lo && v0 <= hi, rech = p < alfa;
        T = { est: est, p: p };
        var altTxt = alt === 'two' ? 'μ ≠ ' + f(v0, 4) : alt === 'less' ? 'μ < ' + f(v0, 4) : 'μ > ' + f(v0, 4);
        html += '<div class="intervalo-box" style="margin-top:.8rem;border-color:' + (dentro ? '#4ade80' : '#f59e0b') + '"><div class="conf-label">¿Pertenece μ₀ = ' + f(v0, 4) + ' a la población?</div>' +
          '<div class="rango" style="font-size:1.05rem">' + (dentro ? '✓ μ₀ está DENTRO del IC' : '✗ μ₀ está FUERA del IC') + '</div>' +
          '<div class="conclusion-text"><b>Prueba ' + (usaZ ? 'Z' : 't') + '</b> (H₀: μ = ' + f(v0, 4) + '; H₁: ' + altTxt + '): ' + (usaZ ? 'Z' : 't') + ' = ' + f(est, 4) + (usaZ ? '' : ', gl = ' + df) + ', valor p ' + fp(p) + '. Con α = ' + f(alfa, 2) + ' ' + (rech ? '<b>se rechaza H₀</b>: los datos no son compatibles con una media de ' + f(v0, 4) + '.' : '<b>no se rechaza H₀</b>: los datos son compatibles con una media de ' + f(v0, 4) + '.') +
          (alt === 'two' ? '' : ' (Para pruebas de una cola, la equivalencia exacta con el IC bilateral no aplica.)') + '</div></div>';
      }
      var av = []; if (r.n < 30 && !usaZ) av.push('Con n < 30 el intervalo t supone que los datos vienen de una población aproximadamente normal. Asimetría de la muestra: ' + f(r.asim, 2) + (Math.abs(r.asim) > 1 ? ' (marcada: interprete con cautela).' : ' (moderada).'));
      if (r.atipicos) av.push('Hay ' + r.atipicos + ' dato(s) atípico(s) según la regla de 1,5·RIC: revise que no sean errores de digitación.');
      if (r.n < 5) av.push('Con tan pocos datos el intervalo es muy ancho y poco informativo.');
      if (av.length) html += '<div class="conclusion-text" style="margin-top:.8rem;font-size:.8rem;color:var(--text3)">ℹ ' + av.join('<br>ℹ ') + '</div>';
      var code = 'x <- c(' + x.join(', ') + ')\n' + (usaZ ? 'n <- length(x); se <- ' + sg + ' / sqrt(n)\nmean(x) + c(-1, 1) * qnorm(' + (1 - alfa / 2) + ') * se   # IC con Z\n' : 't.test(x, conf.level = ' + conf + (v0 !== null ? ', mu = ' + v0 + (alt === 'two' ? '' : ', alternative = "' + alt + '"') : '') + ')   # IC t' + (v0 !== null ? ' y prueba t' : '') + '\n') +
        (N !== null ? '# Corrección por población finita: se multiplica el error estándar por sqrt((N - n)/(N - 1)), con N = ' + N + '\n' : '') + '# IC de la varianza\nn <- length(x); (n - 1) * var(x) / qchisq(c(' + (1 - alfa / 2) + ', ' + (alfa / 2) + '), n - 1)';
      html += '<details class="helper-details" style="margin-top:.8rem"><summary>Código en R</summary><pre style="overflow-x:auto;font-size:.76rem;padding:.6rem;background:var(--bg3,#0e1424);border-radius:8px">' + ESC(code) + '</pre></details>';
      nz('resultados-panel').innerHTML = html;
      window.__icdUltimo = { r: r, lo: lo, hi: hi, usaZ: usaZ, T: T, v: v };
    } else {
      var etiq = c.valores.map(function (s) { return String(s).trim(); }), n = etiq.length; if (n < 2) return err('Escribe al menos 2 respuestas.');
      var ex = nz('icd-exito').value; if (ex === '') return err('Elige la categoría de éxito.');
      var xx = etiq.filter(function (s) { return s === ex; }).length, ph = xx / n, z = MI.invNormal(1 - alfa / 2);
      var fpcP = fpcDe(n); if (fpcP < 0) return err('N no puede ser menor que el número de respuestas (n = ' + n + ').');
      var wald = icProporcion({ x: xx, n: n, confianza: conf }); if (N !== null) { var mgP = wald.margen * fpcP; wald.margen = mgP; wald.inferior = Math.max(0, ph - mgP); wald.superior = Math.min(1, ph + mgP); }
      var den = 1 + z * z / n, cen = (ph + z * z / (2 * n)) / den, ha = z * Math.sqrt(ph * (1 - ph) / n + z * z / (4 * n * n)) / den, wl = Math.max(0, cen - ha), wh = Math.min(1, cen + ha);
      html = '<h3>Resultado</h3><div class="resultado-grid"><div class="resultado-card"><div class="lbl">n</div><div class="val">' + n + '</div></div><div class="resultado-card"><div class="lbl">Éxitos («' + ESC(ex) + '»)</div><div class="val">' + xx + '</div></div><div class="resultado-card"><div class="lbl">Proporción p̂</div><div class="val">' + f(ph) + '</div></div></div>' +
        '<div class="intervalo-box"><div class="conf-label">IC del ' + (conf * 100).toFixed(0) + '% para la proporción — Wald' + (N !== null ? ' con población finita (N = ' + N + ', factor ' + f(fpcP) + ')' : ' (método de la página)') + '</div><div class="rango">[ ' + f(wald.inferior) + ' , ' + f(wald.superior) + ' ]</div></div>' +
        '<div class="intervalo-box" style="margin-top:.8rem"><div class="conf-label">IC del ' + (conf * 100).toFixed(0) + '% — Wilson (recomendado con n pequeño o p cerca de 0 o 1)</div><div class="rango">[ ' + f(wl) + ' , ' + f(wh) + ' ]</div></div>';
      if (v0 !== null) {
        if (!(v0 > 0 && v0 < 1)) return err('p₀ debe estar estrictamente entre 0 y 1.');
        var zt = (ph - v0) / (Math.sqrt(v0 * (1 - v0) / n) * (fpcP > 0 ? fpcP : 1)), pv = alt === 'two' ? 2 * (1 - MI.normCDF(Math.abs(zt))) : alt === 'less' ? MI.normCDF(zt) : 1 - MI.normCDF(zt); pv = Math.min(1, pv);
        var dentro2 = v0 >= wl && v0 <= wh, rech2 = pv < alfa;
        html += '<div class="intervalo-box" style="margin-top:.8rem;border-color:' + (dentro2 ? '#4ade80' : '#f59e0b') + '"><div class="conf-label">¿Es compatible p₀ = ' + f(v0, 4) + ' con los datos?</div><div class="rango" style="font-size:1.05rem">' + (dentro2 ? '✓ p₀ está DENTRO del IC de Wilson' : '✗ p₀ está FUERA del IC de Wilson') + '</div>' +
          '<div class="conclusion-text"><b>Prueba Z para una proporción</b>: Z = ' + f(zt, 4) + ', valor p ' + fp(pv) + '. Con α = ' + f(alfa, 2) + ' ' + (rech2 ? '<b>se rechaza H₀</b>.' : '<b>no se rechaza H₀</b>.') + '</div></div>';
      }
      if (N !== null) html += '<div class="conclusion-text" style="margin-top:.8rem;font-size:.8rem;color:var(--text3)">ℹ La corrección por población finita se aplicó al intervalo de Wald y a la prueba Z. El intervalo de Wilson se muestra sin corrección.</div>';
      if (n * ph < 10 || n * (1 - ph) < 10) html += '<div class="conclusion-text" style="margin-top:.8rem;font-size:.8rem;color:var(--text3)">ℹ Hay menos de 10 éxitos o fracasos: la aproximación normal (Wald y prueba Z) es débil; prefiera Wilson o un método exacto.</div>';
      html += '<details class="helper-details" style="margin-top:.8rem"><summary>Código en R</summary><pre style="overflow-x:auto;font-size:.76rem;padding:.6rem;background:var(--bg3,#0e1424);border-radius:8px">' + ESC('prop.test(x = ' + xx + ', n = ' + n + ', conf.level = ' + conf + ', correct = FALSE' + (v0 !== null ? ', p = ' + v0 + (alt === 'two' ? '' : ', alternative = "' + alt + '"') : '') + ')   # IC de Wilson y prueba Z') + '</pre></details>';
      nz('resultados-panel').innerHTML = html;
      window.__icdUltimo = { n: n, x: xx, ph: ph, wald: wald, wl: wl, wh: wh };
    }
  }

  window.loadICDatos = function (btn) {
    window.currentIC = 'datos_celdas'; window.currentResultadoIC = null;
    document.querySelectorAll('.dist-btn').forEach(function (b) { b.classList.remove('active'); });
    if (btn) btn.classList.add('active');
    tipo = 'num';
    nz('main-content').innerHTML = cuerpo();
    montarHoja();
    nz('icd-tipo').onchange = function () { tipo = this.value; nz('resultados-panel').innerHTML = '<div style="text-align:center;color:var(--text3);font-size:0.85rem;padding:2rem;">Escribe o pega tus datos en la hoja y presiona <strong style="color:var(--text)">Calcular</strong></div>'; montarHoja(); };
    nz('icd-calc').onclick = calcular;
  };
})();
