// ═══════════════════════════════════════════════════════════════════════════
//  MOTOR DE ESTADÍSTICA DESCRIPTIVA — HerramientasPro Colombia
//  Calcula el resumen estadístico completo (28 medidas) a partir de un
//  arreglo de números. Autónomo, sin dependencias de motor-calculo.js.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Cuantil de Hyndman y Fan, tipo 2 (el de Statgraphics y el valor por defecto
 * de sgmean::sg_quantile). Con n·p entero promedia dos observaciones; si no,
 * toma la observación en la posición ceiling(n·p).
 * @param {number[]} sorted - datos YA ordenados ascendentemente
 * @param {number} p - proporción entre 0 y 1
 */
function cuantilTipo2(sorted, p) {
  const n = sorted.length;
  const fijar = i => Math.min(Math.max(i, 1), n);   // posiciones de 1 a n
  const np = n * p;
  const r = Math.round(np);
  if (Math.abs(np - r) < 1e-9 * Math.max(1, np))
    return 0.5 * (sorted[fijar(r) - 1] + sorted[fijar(r + 1) - 1]);
  return sorted[fijar(Math.ceil(np)) - 1];
}

function mediana(sorted) {
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  return n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function calcularModa(datos) {
  const freq = new Map();
  for (const x of datos) freq.set(x, (freq.get(x) || 0) + 1);
  const maxFreq = Math.max(...freq.values());
  if (maxFreq === 1) return { valores: [], texto: 'No hay moda (todos los valores son únicos)', maxFreq };
  const modas = [...freq.entries()].filter(([, f]) => f === maxFreq).map(([v]) => v).sort((a, b) => a - b);
  return { valores: modas, texto: modas.join(', ') + (modas.length > 1 ? ' (multimodal)' : ''), maxFreq };
}

/**
 * Media recortada proporcional (sgmean::sgmean). k = gamma·n puede ser
 * fraccionario: cada observación pesa lo que se solapa con el intervalo
 * [k, n − k]. Con k entero coincide con mean(x, trim = gamma) de R; si no,
 * R trunca k y sgmean lo trata de forma continua.
 */
function mediaRecortada(sorted, gamma = 0.05) {
  const n = sorted.length;
  const k = gamma * n;
  let num = 0;
  for (let i = 1; i <= n; i++) {
    const w = Math.max(0, Math.min(i, n - k) - Math.max(i - 1, k));
    if (w > 0) num += w * sorted[i - 1];
  }
  return num / (n - 2 * k);
}

/**
 * Media y sigma winsorizadas (sgmean::winsorized_mean / winsorized_sigma).
 * Se reemplazan k = floor(n·gamma) valores en cada cola (truncamiento entero,
 * como Statgraphics). Sigma = sd de la muestra winsorizada × √((n−1)/(n−2k−1)).
 */
function mediaYSigmaWinsorizada(sorted, gamma = 0.05) {
  const n = sorted.length;
  const g = Math.floor(n * gamma + 1e-9);
  if (n - 2 * g - 1 <= 0) return { media: NaN, sigma: NaN };
  const winsorizado = sorted.map((_, i) => {
    if (i < g) return sorted[g];
    if (i >= n - g) return sorted[n - 1 - g];
    return sorted[i];
  });
  const mediaW = winsorizado.reduce((a, b) => a + b, 0) / n;
  const sumaSqDesv = winsorizado.reduce((acc, y) => acc + (y - mediaW) ** 2, 0);
  const sigmaW = Math.sqrt(sumaSqDesv / (n - 1)) * Math.sqrt((n - 1) / (n - 2 * g - 1));
  return { media: mediaW, sigma: sigmaW };
}

function calcularDAM(datos, med) {
  const desviaciones = datos.map(x => Math.abs(x - med)).sort((a, b) => a - b);
  return mediana(desviaciones);
}

function calcularSbi(datos, med, dam) {
  if (dam === 0) return NaN;
  const n = datos.length;
  let numerador = 0;
  let denominador = 0;
  for (const x of datos) {
    const u = (x - med) / (9 * dam);
    if (Math.abs(u) < 1) {
      const u2 = u * u;
      numerador += (x - med) ** 2 * (1 - u2) ** 4;
      denominador += (1 - u2) * (1 - 5 * u2);
    }
  }
  if (denominador === 0) return NaN;
  return Math.sqrt(n * numerador) / Math.abs(denominador);
}

/**
 * Calcula el resumen estadístico completo.
 * @param {number[]} datos - arreglo de números (no necesita estar ordenado)
 * @returns {object} objeto con las 28 medidas solicitadas
 */
function calcularDescriptiva(datos) {
  const n = datos.length;
  if (n === 0) throw new Error('No hay datos para analizar');

  const sorted = [...datos].sort((a, b) => a - b);
  const suma = datos.reduce((a, b) => a + b, 0);
  const sumaCuadrados = datos.reduce((a, b) => a + b * b, 0);
  const promedio = suma / n;

  const med = mediana(sorted);
  const moda = calcularModa(datos);

  const todosPositivos = datos.every(x => x > 0);
  const mediaGeometrica = todosPositivos
    ? Math.exp(datos.reduce((acc, x) => acc + Math.log(x), 0) / n)
    : null;

  const mRecortada = n >= 2 ? mediaRecortada(sorted, 0.05) : NaN;
  const { media: mWinsorizada, sigma: sigmaWinsorizada } = n >= 2
    ? mediaYSigmaWinsorizada(sorted, 0.05)
    : { media: NaN, sigma: NaN };

  const sumaSqDesv = datos.reduce((acc, x) => acc + (x - promedio) ** 2, 0);
  const varianza = n > 1 ? sumaSqDesv / (n - 1) : NaN;
  const desvEst = Math.sqrt(varianza);
  const coefVariacion = promedio !== 0 ? (desvEst / promedio) * 100 : NaN;
  const errorEstandar = n > 0 ? desvEst / Math.sqrt(n) : NaN;

  const dam = calcularDAM(datos, med);
  const sbi = calcularSbi(datos, med, dam);

  const minimo = sorted[0];
  const maximo = sorted[n - 1];
  const rango = maximo - minimo;

  const q1 = cuantilTipo2(sorted, 0.25);
  const q3 = cuantilTipo2(sorted, 0.75);
  const riq = q3 - q1;

  const sextil1_6 = cuantilTipo2(sorted, 1 / 6);
  const sextil5_6 = cuantilTipo2(sorted, 5 / 6);
  const rangoIntersextil = sextil5_6 - sextil1_6;

  // Forma: sesgo G1 y curtosis G2 ajustados (sgmean::skewness / kurtosis, Statgraphics)
  const z = desvEst > 0 ? datos.map(x => (x - promedio) / desvEst) : null;
  const sumaZ3 = z ? z.reduce((acc, v) => acc + v ** 3, 0) : NaN;
  const sumaZ4 = z ? z.reduce((acc, v) => acc + v ** 4, 0) : NaN;
  const sesgo = n >= 3 ? (n / ((n - 1) * (n - 2))) * sumaZ3 : NaN;
  const curtosis = n >= 4
    ? (n * (n + 1) / ((n - 1) * (n - 2) * (n - 3))) * sumaZ4 - 3 * (n - 1) ** 2 / ((n - 2) * (n - 3))
    : NaN;
  const sesgoEstandarizado = sesgo / Math.sqrt(6 / n);
  const curtosisEstandarizada = curtosis / Math.sqrt(24 / n);

  return {
    recuento: n,
    promedio,
    mediana: med,
    moda,
    mediaGeometrica,
    mediaRecortada5: mRecortada,
    mediaWinsorizada5: mWinsorizada,
    varianza,
    desviacionEstandar: desvEst,
    coeficienteVariacion: coefVariacion,
    errorEstandar,
    sigmaWinsorizada5: sigmaWinsorizada,
    dam,
    sbi,
    minimo,
    maximo,
    rango,
    cuartilInferior: q1,
    cuartilSuperior: q3,
    rangoIntercuartilico: riq,
    sextil1_6: sextil1_6,
    sextil5_6: sextil5_6,
    rangoIntersextil,
    sesgo,
    sesgoEstandarizado,
    curtosis,
    curtosisEstandarizada,
    suma,
    sumaCuadrados
  };
}
