/* Código R/Python e informe de estadística descriptiva — HerramientasPro Colombia (usa ../../js/hp-codigo.js) */
const CodigoDescriptiva = (function () {
  const H = HPCodigo, f = (v, d = 4) => H.fmt(v, d), num = H.num;
  const cab = len => ['# ============================================================', '# Estadística descriptiva — código generado por HerramientasPro Colombia', '# https://herramientaspro.com.co/estadistica/descriptiva/   (' + new Date().toISOString().slice(0, 10) + ')', len === 'r' ? '# Usa el paquete sgmean: los mismos métodos que esta página y que Statgraphics.' : '# Usa el paquete sgmean: los mismos métodos que esta página y que Statgraphics. Pégalo en Google Colab o Jupyter.', '# ============================================================'];

  function codigoR(d) {
    return [...cab('r'), '',
      '# 0. Paquete ----------------------------------------------',
      '# Esta página usa sgmean 0.2.0. Mientras esa versión no esté en CRAN, instálala desde GitHub:',
      '# install.packages("remotes"); remotes::install_github("jcarlosgaviria/sgmean")',
      'library(sgmean)', '',
      '# 1. Datos ------------------------------------------------',
      ...(window.__varNombre ? ['# Variable: ' + window.__varNombre] : []), 'x <- ' + H.rVec(d), '',
      '# 2. Resumen estadístico (29 resultados, como el «Resumen estadístico» de Statgraphics) ---',
      '# Media recortada y winsorizada al 5 %, cuartiles y sextiles tipo 2, sesgo y curtosis ajustados.',
      'resumen <- sg_summary(x, trim = 0.05, lang = "es")',
      'print(resumen)',
      'as.data.frame(resumen)   # como tabla, para exportar', '',
      '# 3. Medidas por separado (opcional) --------------------------',
      'sgmean(x, trim = 0.05)            # media recortada proporcional 5 %',
      'mean(x, trim = 0.05)              # la de R base trunca k = trim * n; compárala',
      'winsorized_mean(x, trim = 0.05); winsorized_sigma(x, trim = 0.05)',
      'quartiles(x)                      # Q1, mediana y Q3 (tipo 2; R base usa tipo 7)',
      'sg_quantile(x, c(1/6, 5/6))       # sextiles',
      'skewness(x); kurtosis(x)          # sesgo G1 y curtosis G2 ajustados',
      'sg_mode(x)                        # NA si no hay una moda única', '',
      '# 4. Valores atípicos (regla 1.5 × RIQ) ------------------------',
      'q <- quartiles(x); riq <- iqr(x)',
      'x[x < q["Q1"] - 1.5 * riq | x > q["Q3"] + 1.5 * riq]', '',
      '# 5. Gráficos ---------------------------------------------------',
      'par(mfrow = c(1, 2)); hist(x, col = "lightblue", main = "Histograma", xlab = "x"); boxplot(x, col = "lightblue", main = "Diagrama de caja"); par(mfrow = c(1, 1))', ''].join('\n');
  }
  function codigoPy(d) {
    return [...cab('py'), 'import importlib.util, subprocess, sys', 'for _mod, _pip in (("sgmean", "sgmean"), ("matplotlib", "matplotlib")):', '    if importlib.util.find_spec(_mod) is None:', '        subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", _pip])', '',
      'import numpy as np', 'import matplotlib.pyplot as plt', 'import sgmean as sg', '',
      '# 1. Datos ------------------------------------------------', ...(window.__varNombre ? ['# Variable: ' + window.__varNombre] : []), 'x = np.array(' + H.pyVec(d) + ')', '',
      '# 2. Resumen estadístico (29 resultados, como el «Resumen estadístico» de Statgraphics) ---',
      '# Media recortada y winsorizada al 5 %, cuartiles y sextiles tipo 2, sesgo y curtosis ajustados.',
      's = sg.summary(x, trim=0.05, lang="es")',
      'print(s)', 's["sbi"]   # cada valor se lee por su clave', '',
      '# 3. Medidas por separado (opcional) --------------------------',
      'sg.sgmean(x, trim=0.05)                     # media recortada proporcional 5 %',
      'sg.winsorized_mean(x, trim=0.05); sg.winsorized_sigma(x, trim=0.05)',
      'sg.quartiles(x)                             # Q1, mediana y Q3 (tipo 2; NumPy usa tipo 7)',
      'sg.quantile(x, [1/6, 5/6])                  # sextiles',
      'sg.skewness(x); sg.kurtosis(x)              # sesgo G1 y curtosis G2 ajustados', '',
      '# 4. Valores atípicos (regla 1.5 × RIQ) ------------------------',
      'q1, _, q3 = sg.quartiles(x); riq = sg.iqr(x)',
      'print(x[(x < q1 - 1.5 * riq) | (x > q3 + 1.5 * riq)])', '',
      '# 5. Gráficos ---------------------------------------------------',
      'fig, ax = plt.subplots(1, 2, figsize=(10, 4)); ax[0].hist(x, bins="sturges", color="lightblue", edgecolor="k"); ax[0].set_title("Histograma"); ax[1].boxplot(x); ax[1].set_title("Diagrama de caja"); plt.show()', ''].join('\n');
  }
  function spec(datos, r, ctx, resumen, atip) {
    const n = datos.length, maxV = 120;
    const S = { titulo: 'Informe de estadística descriptiva', subtitulo: 'n = ' + n + ' datos', contexto: (ctx || '').trim(), nombreBase: 'descriptiva' };
    const T = (cab, filas) => ({ tabla: { cab, filas, izq: 1, fmt: 'lr' } });
    const nb = Math.max(5, Math.min(12, Math.round(Math.sqrt(n)))), mn = Math.min(...datos), mx = Math.max(...datos), an = (mx - mn) / nb || 1, bins = Array.from({ length: nb }, (_, i) => ({ a: mn + i * an, c: 0 }));
    datos.forEach(v => { let i = Math.floor((v - mn) / an); if (i >= nb) i = nb - 1; if (i < 0) i = 0; bins[i].c++; });
    let img = null; try { img = H.barrasPNG(bins.map(b => b.a.toFixed(1)), bins.map(b => b.c), null, null, 'Frecuencia'); } catch (e) { }
    const pgf = '\\begin{tikzpicture}\\begin{axis}[ybar interval,width=0.9\\textwidth,height=6.5cm,xlabel={Intervalos},ylabel={Frecuencia},ymin=0,grid=major]\\addplot+[fill=blue!30,draw=blue!60!black] coordinates {' + bins.map(b => '(' + num(b.a, 6) + ',' + b.c + ')').join(' ') + ' (' + num(mx, 6) + ',0)};\\end{axis}\\end{tikzpicture}\\caption{Histograma de frecuencias.}';
    S.secciones = [
      { h: '1. Datos', items: [{ p: n + ' observaciones' + (n > maxV ? ' (se muestran las primeras ' + maxV + ')' : '') + ': ' + datos.slice(0, maxV).join('; ') + '.' }] },
      { h: '2. Medidas de tendencia central', items: [T(['Medida', 'Valor'], [['Recuento', String(r.recuento)], ['Promedio', f(r.promedio)], ['Mediana', f(r.mediana)], ['Moda', r.moda.texto], ['Media geométrica', r.mediaGeometrica === null ? 'No aplica' : f(r.mediaGeometrica)]])] },
      { h: '3. Estadísticos robustos', items: [T(['Medida', 'Valor'], [['Media recortada 5 %', f(r.mediaRecortada5)], ['Media winsorizada 5 %', f(r.mediaWinsorizada5)], ['Sigma winsorizada 5 %', f(r.sigmaWinsorizada5)], ['DAM (desv. absoluta mediana)', f(r.dam)], ['Sbi (biweight midvariance)', f(r.sbi)]])] },
      { h: '4. Dispersión y posición', items: [T(['Medida', 'Valor'], [['Varianza', f(r.varianza)], ['Desviación estándar', f(r.desviacionEstandar)], ['Coeficiente de variación', f(r.coeficienteVariacion, 2) + ' %'], ['Error estándar', f(r.errorEstandar)], ['Mínimo', f(r.minimo)], ['Máximo', f(r.maximo)], ['Rango', f(r.rango)], ['Cuartil inferior (Q1)', f(r.cuartilInferior)], ['Cuartil superior (Q3)', f(r.cuartilSuperior)], ['Rango intercuartílico', f(r.rangoIntercuartilico)], ['Sextil 1/6', f(r.sextil1_6)], ['Sextil 5/6', f(r.sextil5_6)], ['Rango intersextil', f(r.rangoIntersextil)]]), { nota: 'Cuartiles y sextiles: tipo 2 de Hyndman y Fan, el de Statgraphics y del paquete sgmean (Excel y R base usan el tipo 7 y pueden dar valores distintos).' }] },
      { h: '5. Forma de la distribución', items: [T(['Medida', 'Valor'], [['Sesgo (G1 ajustado)', f(r.sesgo)], ['Sesgo estandarizado', f(r.sesgoEstandarizado)], ['Curtosis (G2 ajustada, exceso)', f(r.curtosis)], ['Curtosis estandarizada', f(r.curtosisEstandarizada)]]), { nota: 'Valores estandarizados fuera de [−2, 2] sugieren desviación significativa de la normalidad.' }] },
      { h: '6. Histograma', items: [img ? { img, w: 560, h: 324 } : null, { pgf }].filter(Boolean) },
      { h: '7. Conclusión', items: [{ box: resumen }, { p: atip }] }];
    S.pie = 'Referencias: Walpole, R. E. et al. (2012). Probabilidad y estadística para ingeniería y ciencias. Pearson; Hoaglin, Mosteller y Tukey (1983). Understanding Robust and Exploratory Data Analysis. Wiley; Gaviria-Chaverra, J. C. (2026). sgmean: Proportional Trimmed Mean. R package. https://doi.org/10.5281/zenodo.24628947';
    S.codigoR = codigoR(datos); S.codigoPy = codigoPy(datos);
    return S;
  }
  function montar(el, datos, r) {
    const payload = armarPayloadDescriptiva(datos, r, '', '');
    HPCodigo.montar(el, function () {
      const c = document.getElementById('contexto'), ctx = c ? c.value : '';
      return spec(datos, r, ctx, generarResumenAutomaticoDescriptiva(armarPayloadDescriptiva(datos, r, ctx, '')), interpretarAtipicosDescriptiva(datos, r));
    });
  }
  return { spec, montar, codigoR, codigoPy };
})();
if (typeof module !== 'undefined') module.exports = CodigoDescriptiva;
