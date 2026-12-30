// SUPABASE_URL, SUPABASE_KEY, supabaseClient, TABLA, obtenerMinutosDuracion,
// formatearMinutosAHoras, formatearFechaISO, parsearFechaLocal,
// calcularRangoFechas, obtenerFechaHoyISO, obtenerJornadaTeoricaMinutos,
// obtenerDescansoMinutos, TAREAS_PAUSA_CONTADOR, toggleTheme y cerrarPestana
// viven en config.js.
//
// Página de solo lectura: carga una vez todos los registros de 'obras' y
// calcula en el navegador la ficha de cada bloque, los tiempos medios por
// tarea, el saldo de ausencias recuperables y la comparación de periodos.

let idiomaActual = 'es';
let registros = null;       // null mientras no se hayan cargado
let vistaActual = 'bloque';
let bloqueAbierto = null;   // nombre del bloque cuya ficha se está viendo
let hayErrorCarga = false;

const TAREA_AUSENCIA_RECUPERABLE = 'Ausencia recuperable';
const TAREAS_AUSENCIA = ['Ausencia no recuperable', TAREA_AUSENCIA_RECUPERABLE];
const BLOQUE_GENERICO = 'GENERAL';

// Solo español y gallego, igual que gantt.html y festivos.html.
const TEXTOS_ANALISIS = {
  es: {
    titulo: '🔍 Análisis', cerrar: '❌ Cerrar',
    tabBloque: '📐 Ficha de bloque', tabMedias: '⏱️ Tiempo medio por tarea', tabAusencias: '↩️ Ausencias recuperables', tabComparar: '⚖️ Comparar periodos',
    cargando: 'Cargando registros...', errorCarga: 'No se han podido cargar los registros:', sinDatos: 'No hay registros que mostrar.',
    buscarBloque: 'Buscar bloque', bloque: 'Bloque', proyecto: 'Proyecto', tarea: 'Tarea', tipo: 'Tipo de tarea', horas: 'Horas',
    primera: 'Primera fecha', ultima: 'Última fecha', registrosTxt: 'Registros', dias: 'Días trabajados', volver: '◀ Todos los bloques',
    repartoTarea: 'Reparto por tarea', repartoProyecto: 'Reparto por proyecto', totalHoras: 'Horas totales', total: 'Total', sinBloque: '(sin bloque)',
    abiertos: (n) => `${n} registro(s) sin hora de fin no suman horas.`,
    infoMedias: 'Cada trabajo es una misma tarea sobre un mismo bloque, sumando todos sus ratos aunque sean de días distintos. Sin bloque o con bloque GENERAL, cada día cuenta como un trabajo. No entran pausas, ausencias ni vacaciones. La mediana es el tiempo habitual: no se deja arrastrar por un trabajo excepcionalmente largo.',
    agruparPor: 'Agrupar por', porTipo: 'Tipo (anidar, maquillar, revisar...)', porTarea: 'Tarea exacta', todos: 'Todos', desde: 'Desde', hasta: 'Hasta',
    trabajos: 'Trabajos', media: 'Media', mediana: 'Mediana', minimo: 'Mínimo', maximo: 'Máximo',
    tipos: { anidar: 'Anidar', maquillar: 'Maquillar', revisar: 'Revisar', generar: 'Generar', modificar: 'Modificar' },
    infoAusencias: 'Debes las horas registradas con la tarea "Ausencia recuperable". Se dan por devueltas con las horas que cada semana trabajas por encima de la jornada teórica, a partir de la semana de la ausencia y empezando por la más antigua. Los días sin registros no restan. La semana en curso es provisional.',
    debidas: 'Horas de ausencia', devueltas: 'Devueltas', pendientes: 'Te quedan por devolver', fecha: 'Fecha', pendiente: 'Pendiente',
    sinAusencias: 'No tienes ninguna ausencia recuperable registrada.', saldada: 'Saldada', extraSemanas: 'Semanas con horas devueltas', semanaDel: 'Semana del', extraSemana: 'Horas de más', aplicadas: 'Aplicadas a la deuda',
    cmpMes: 'Este mes / anterior', cmpMesAnterior: 'Mes pasado / anterior', cmpSemana: 'Esta semana / anterior', cmpAnio: 'Este año / anterior',
    periodoADesde: 'Periodo: desde', periodoBDesde: 'Comparado con: desde',
    infoComparar: 'Si el periodo está en curso, el anterior se corta en el mismo día para que la comparación sea justa. Puedes cambiar las fechas a mano.',
    fechasInvalidas: 'Revisa las fechas: "Desde" tiene que ser igual o anterior a "Hasta".', periodo: 'Periodo', anterior: 'Anterior', diferencia: 'Diferencia', porProyecto: 'Por proyecto', porTareaTitulo: 'Por tarea', nuevo: 'nuevo'
  },
  gl: {
    titulo: '🔍 Análise', cerrar: '❌ Pechar',
    tabBloque: '📐 Ficha de bloque', tabMedias: '⏱️ Tempo medio por tarefa', tabAusencias: '↩️ Ausencias recuperables', tabComparar: '⚖️ Comparar períodos',
    cargando: 'Cargando rexistros...', errorCarga: 'Non se puideron cargar os rexistros:', sinDatos: 'Non hai rexistros que amosar.',
    buscarBloque: 'Buscar bloque', bloque: 'Bloque', proyecto: 'Proxecto', tarea: 'Tarefa', tipo: 'Tipo de tarefa', horas: 'Horas',
    primera: 'Primeira data', ultima: 'Última data', registrosTxt: 'Rexistros', dias: 'Días traballados', volver: '◀ Todos os bloques',
    repartoTarea: 'Reparto por tarefa', repartoProyecto: 'Reparto por proxecto', totalHoras: 'Horas totais', total: 'Total', sinBloque: '(sen bloque)',
    abiertos: (n) => `${n} rexistro(s) sen hora de fin non suman horas.`,
    infoMedias: 'Cada traballo é unha mesma tarefa sobre un mesmo bloque, sumando todos os seus ratos aínda que sexan de días distintos. Sen bloque ou con bloque GENERAL, cada día conta como un traballo. Non entran pausas, ausencias nin vacacións. A mediana é o tempo habitual: non se deixa arrastrar por un traballo excepcionalmente longo.',
    agruparPor: 'Agrupar por', porTipo: 'Tipo (aniñar, maquillar, revisar...)', porTarea: 'Tarefa exacta', todos: 'Todos', desde: 'Desde', hasta: 'Ata',
    trabajos: 'Traballos', media: 'Media', mediana: 'Mediana', minimo: 'Mínimo', maximo: 'Máximo',
    tipos: { anidar: 'Aniñar', maquillar: 'Maquillar', revisar: 'Revisar', generar: 'Xerar', modificar: 'Modificar' },
    infoAusencias: 'Debes as horas rexistradas coa tarefa "Ausencia recuperable". Danse por devoltas coas horas que cada semana traballas por riba da xornada teórica, a partir da semana da ausencia e comezando pola máis antiga. Os días sen rexistros non restan. A semana en curso é provisional.',
    debidas: 'Horas de ausencia', devueltas: 'Devoltas', pendientes: 'Quédanche por devolver', fecha: 'Data', pendiente: 'Pendente',
    sinAusencias: 'Non tes ningunha ausencia recuperable rexistrada.', saldada: 'Saldada', extraSemanas: 'Semanas con horas devoltas', semanaDel: 'Semana do', extraSemana: 'Horas de máis', aplicadas: 'Aplicadas á débeda',
    cmpMes: 'Este mes / anterior', cmpMesAnterior: 'Mes pasado / anterior', cmpSemana: 'Esta semana / anterior', cmpAnio: 'Este ano / anterior',
    periodoADesde: 'Período: desde', periodoBDesde: 'Comparado con: desde',
    infoComparar: 'Se o período está en curso, o anterior córtase no mesmo día para que a comparación sexa xusta. Podes cambiar as datas á man.',
    fechasInvalidas: 'Revisa as datas: "Desde" ten que ser igual ou anterior a "Ata".', periodo: 'Período', anterior: 'Anterior', diferencia: 'Diferenza', porProyecto: 'Por proxecto', porTareaTitulo: 'Por tarefa', nuevo: 'novo'
  }
};

function tx(clave) {
  return TEXTOS_ANALISIS[idiomaActual][clave];
}

// ------------------------------------------------------------
// Carga y utilidades
// ------------------------------------------------------------

/** Descarga todos los registros, de 1000 en 1000 (máximo de Supabase por consulta). */
async function cargarRegistros() {
  if (!supabaseClient) throw new Error('Supabase');
  const TAMANO_PAGINA = 1000;
  let todos = [];
  for (let desde = 0; ; desde += TAMANO_PAGINA) {
    // El orden por id es necesario: sin él, Supabase no garantiza que las
    // páginas no se repitan ni se salten registros.
    const { data, error } = await supabaseClient
      .from(TABLA)
      .select('id,fecha,tarea,proyecto,bloque,horainicio,horafin')
      .order('id', { ascending: true })
      .range(desde, desde + TAMANO_PAGINA - 1);
    if (error) throw new Error(error.message);
    todos = todos.concat(data || []);
    if (!data || data.length < TAMANO_PAGINA) break;
  }
  return todos.map(normalizarRegistro).filter(r => r.fecha);
}

function normalizarRegistro(r) {
  return {
    fecha: String(r.fecha || '').trim().split('T')[0].split(' ')[0],
    tarea: String(r.tarea || '').trim(),
    proyecto: String(r.proyecto || '').trim(),
    bloque: String(r.bloque || '').trim().toUpperCase(),
    abierto: !r.horafin,
    minutos: obtenerMinutosDuracion(r.horainicio, r.horafin)
  };
}

function escaparHtml(texto) {
  return String(texto == null ? '' : texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fechaCorta(fechaISO) {
  return fechaISO ? fechaISO.split('-').reverse().join('/') : '';
}

function sumarMinutos(lista) {
  return lista.reduce((suma, r) => suma + r.minutos, 0);
}

/** Agrupa una lista en un Map según la clave que devuelva 'obtenerClave'. */
function agruparEnMapa(lista, obtenerClave) {
  const mapa = new Map();
  lista.forEach(item => {
    const clave = obtenerClave(item);
    if (!mapa.has(clave)) mapa.set(clave, []);
    mapa.get(clave).push(item);
  });
  return mapa;
}

function mensajeHtml(texto) {
  return `<div class="mensaje">${escaparHtml(texto)}</div>`;
}

function tarjetaHtml(etiqueta, valor) {
  return `<div class="tarjeta"><span>${escaparHtml(etiqueta)}</span><strong>${escaparHtml(valor)}</strong></div>`;
}

// ------------------------------------------------------------
// 1. Ficha de bloque
// ------------------------------------------------------------

function calcularResumenBloques(lista) {
  return Array.from(agruparEnMapa(lista, r => r.bloque)).map(([bloque, regs]) => {
    const fechas = regs.map(r => r.fecha).sort();
    return {
      bloque,
      proyectos: Array.from(new Set(regs.map(r => r.proyecto).filter(Boolean))).sort(),
      minutos: sumarMinutos(regs),
      primera: fechas[0],
      ultima: fechas[fechas.length - 1]
    };
  }).sort((a, b) => b.ultima.localeCompare(a.ultima) || a.bloque.localeCompare(b.bloque));
}

function pintarListaBloques() {
  const texto = document.getElementById('filtro-bloque').value.trim().toUpperCase();
  const resumen = calcularResumenBloques(registros).filter(b => b.bloque.includes(texto));
  const cont = document.getElementById('tabla-bloques');
  if (resumen.length === 0) { cont.innerHTML = mensajeHtml(tx('sinDatos')); return; }

  cont.innerHTML = `<table><thead><tr>
      <th>${tx('bloque')}</th><th>${tx('proyecto')}</th><th class="num">${tx('horas')}</th><th class="num">${tx('primera')}</th><th class="num">${tx('ultima')}</th>
    </tr></thead><tbody>${resumen.map(b => `
      <tr class="pulsable" data-bloque="${escaparHtml(b.bloque)}">
        <td><button type="button" class="enlace">${escaparHtml(b.bloque || tx('sinBloque'))}</button></td>
        <td>${escaparHtml(b.proyectos.join(', '))}</td>
        <td class="num">${formatearMinutosAHoras(b.minutos)}</td>
        <td class="num">${fechaCorta(b.primera)}</td>
        <td class="num">${fechaCorta(b.ultima)}</td>
      </tr>`).join('')}</tbody></table>`;
  cont.querySelectorAll('tr.pulsable').forEach(fila => {
    fila.addEventListener('click', () => abrirFichaBloque(fila.dataset.bloque));
  });
}

function abrirFichaBloque(bloque) {
  bloqueAbierto = bloque;
  pintarVistaBloque();
}

function pintarVistaBloque() {
  const abierta = bloqueAbierto !== null;
  document.getElementById('lista-bloques').style.display = abierta ? 'none' : '';
  const ficha = document.getElementById('ficha-bloque');
  ficha.style.display = abierta ? '' : 'none';
  if (!abierta) { pintarListaBloques(); return; }

  const regs = registros.filter(r => r.bloque === bloqueAbierto);
  const volver = `<button type="button" class="btn-rapido" id="btn-volver-bloques">${tx('volver')}</button>`;
  const titulo = `<h2 style="margin-top:14px;">${escaparHtml(bloqueAbierto || tx('sinBloque'))}</h2>`;
  if (regs.length === 0) {
    ficha.innerHTML = volver + titulo + mensajeHtml(tx('sinDatos'));
  } else {
    const fechas = regs.map(r => r.fecha).sort();
    const abiertos = regs.filter(r => r.abierto).length;
    const proyectos = new Set(regs.map(r => r.proyecto));
    ficha.innerHTML = volver + titulo +
      `<div class="tarjetas">
        ${tarjetaHtml(tx('totalHoras'), formatearMinutosAHoras(sumarMinutos(regs)))}
        ${tarjetaHtml(tx('primera'), fechaCorta(fechas[0]))}
        ${tarjetaHtml(tx('ultima'), fechaCorta(fechas[fechas.length - 1]))}
        ${tarjetaHtml(tx('dias'), new Set(fechas).size)}
        ${tarjetaHtml(tx('registrosTxt'), regs.length)}
      </div>` +
      (abiertos ? `<p class="aviso-info">${escaparHtml(tx('abiertos')(abiertos))}</p>` : '') +
      `<h3>${tx('repartoTarea')}</h3>${tablaRepartoHtml(regs, 'tarea')}` +
      (proyectos.size > 1 ? `<h3>${tx('repartoProyecto')}</h3>${tablaRepartoHtml(regs, 'proyecto')}` : '');
  }
  document.getElementById('btn-volver-bloques').addEventListener('click', () => {
    bloqueAbierto = null;
    pintarVistaBloque();
  });
}

function tablaRepartoHtml(regs, campo) {
  const total = sumarMinutos(regs);
  const filas = Array.from(agruparEnMapa(regs, r => r[campo]))
    .map(([nombre, lista]) => ({ nombre, minutos: sumarMinutos(lista) }))
    .sort((a, b) => b.minutos - a.minutos);
  return `<div class="tabla-scroll"><table><thead><tr><th>${tx(campo)}</th><th></th><th class="num">${tx('horas')}</th><th class="num">%</th></tr></thead><tbody>${filas.map(f => {
    const pct = total ? (f.minutos / total) * 100 : 0;
    return `<tr><td>${escaparHtml(f.nombre || '-')}</td><td class="barra"><i style="width:${pct.toFixed(1)}%"></i></td><td class="num">${formatearMinutosAHoras(f.minutos)}</td><td class="num">${Math.round(pct)}%</td></tr>`;
  }).join('')}</tbody></table></div>`;
}

// ------------------------------------------------------------
// 2. Tiempo medio por tipo de tarea
// ------------------------------------------------------------

const TIPOS_TAREA = [
  { clave: 'anidar', patron: /^anidad/i },
  { clave: 'maquillar', patron: /^maquilla/i },
  { clave: 'revisar', patron: /^revisi[oó]n/i },
  { clave: 'generar', patron: /^generaci[oó]n/i },
  { clave: 'modificar', patron: /^modificaci/i }
];

/** Nombre del tipo de una tarea ("Maquillaje .e2 1000's" → "Maquillar"); si no encaja en ninguno, la propia tarea. */
function obtenerTipoTarea(tarea) {
  const tipo = TIPOS_TAREA.find(t => t.patron.test(tarea));
  return tipo ? tx('tipos')[tipo.clave] : tarea;
}

function calcularMediana(valores) {
  const orden = valores.slice().sort((a, b) => a - b);
  const mitad = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[mitad] : (orden[mitad - 1] + orden[mitad]) / 2;
}

/**
 * Tiempos por trabajo. Un trabajo = mismo grupo (tipo o tarea) + proyecto +
 * bloque; si el registro no tiene un bloque concreto, no hay forma de saber
 * qué ratos van juntos y se toma cada día como un trabajo.
 */
function calcularMedias(lista, obtenerGrupo) {
  const validos = lista.filter(r => r.minutos > 0 && r.tarea && r.proyecto !== 'VAC' &&
    !TAREAS_PAUSA_CONTADOR.includes(r.tarea) && !TAREAS_AUSENCIA.includes(r.tarea));
  return Array.from(agruparEnMapa(validos, r => obtenerGrupo(r.tarea))).map(([grupo, regs]) => {
    const trabajos = agruparEnMapa(regs, r => {
      const concreto = r.bloque && r.bloque !== BLOQUE_GENERICO;
      return JSON.stringify([r.proyecto, concreto ? r.bloque : '', concreto ? '' : r.fecha]);
    });
    const tiempos = Array.from(trabajos.values()).map(sumarMinutos);
    const total = tiempos.reduce((a, b) => a + b, 0);
    return {
      grupo, trabajos: tiempos.length, total,
      media: total / tiempos.length,
      mediana: calcularMediana(tiempos),
      minimo: Math.min(...tiempos),
      maximo: Math.max(...tiempos)
    };
  }).sort((a, b) => b.total - a.total);
}

function pintarMedias() {
  const proyecto = document.getElementById('medias-proyecto').value;
  const desde = document.getElementById('medias-desde').value;
  const hasta = document.getElementById('medias-hasta').value;
  const porTipo = document.getElementById('medias-agrupar').value === 'tipo';

  const lista = registros.filter(r =>
    (!proyecto || r.proyecto === proyecto) && (!desde || r.fecha >= desde) && (!hasta || r.fecha <= hasta));
  const filas = calcularMedias(lista, porTipo ? obtenerTipoTarea : (tarea => tarea));
  const cont = document.getElementById('tabla-medias');
  if (filas.length === 0) { cont.innerHTML = mensajeHtml(tx('sinDatos')); return; }

  const hm = (min) => formatearMinutosAHoras(Math.round(min));
  cont.innerHTML = `<table><thead><tr>
      <th>${porTipo ? tx('tipo') : tx('tarea')}</th><th class="num">${tx('trabajos')}</th><th class="num">${tx('media')}</th><th class="num">${tx('mediana')}</th><th class="num">${tx('minimo')}</th><th class="num">${tx('maximo')}</th><th class="num">${tx('total')}</th>
    </tr></thead><tbody>${filas.map(f => `
      <tr><td>${escaparHtml(f.grupo)}</td><td class="num">${f.trabajos}</td><td class="num"><strong>${hm(f.media)}</strong></td><td class="num">${hm(f.mediana)}</td><td class="num">${hm(f.minimo)}</td><td class="num">${hm(f.maximo)}</td><td class="num">${hm(f.total)}</td></tr>`).join('')}</tbody></table>`;
}

function poblarProyectosMedias() {
  const sel = document.getElementById('medias-proyecto');
  const previo = sel.value;
  const proyectos = Array.from(new Set(registros.map(r => r.proyecto).filter(p => p && p !== 'VAC'))).sort();
  sel.innerHTML = `<option value="">${tx('todos')}</option>` + proyectos.map(p => `<option value="${escaparHtml(p)}">${escaparHtml(p)}</option>`).join('');
  sel.value = previo;
}

// ------------------------------------------------------------
// 4. Ausencias recuperables
// ------------------------------------------------------------

function obtenerLunesISO(fechaStr) {
  const f = parsearFechaLocal(fechaStr);
  const dia = f.getDay() || 7;
  return formatearFechaISO(new Date(f.getFullYear(), f.getMonth(), f.getDate() - (dia - 1)));
}

/**
 * Deuda y devolución de las ausencias recuperables.
 * - Una ausencia ya cuenta como tiempo registrado en el balance del día, así
 *   que las horas que se trabajen de más esa misma semana la compensan.
 * - Las horas de más se miden por semana completa, no por día: la jornada
 *   del viernes se acorta con lo trabajado de lunes a jueves, y sumar solo
 *   los días positivos contaría como devueltas horas ya disfrutadas.
 * - Hoy no cuenta mientras su balance sea negativo: la jornada no ha acabado.
 */
function calcularAusencias(lista, hoyStr) {
  const deudas = [];
  const extraPorSemana = new Map();

  agruparEnMapa(lista.filter(r => r.fecha <= hoyStr), r => r.fecha).forEach((regs, fecha) => {
    const brutos = sumarMinutos(regs);
    if (brutos <= 0) return;
    const netos = Math.max(0, brutos - obtenerDescansoMinutos(fecha));
    const ausencia = Math.min(netos, sumarMinutos(regs.filter(r => r.tarea === TAREA_AUSENCIA_RECUPERABLE)));
    if (ausencia > 0) deudas.push({ fecha, semana: obtenerLunesISO(fecha), minutos: ausencia, devueltos: 0 });

    const balance = netos - obtenerJornadaTeoricaMinutos(fecha);
    if (fecha === hoyStr && balance < 0) return;
    const semana = obtenerLunesISO(fecha);
    extraPorSemana.set(semana, (extraPorSemana.get(semana) || 0) + balance);
  });

  deudas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const semanas = [];
  Array.from(extraPorSemana.keys()).sort().forEach(semana => {
    const extra = extraPorSemana.get(semana);
    let disponible = extra;
    deudas.forEach(d => {
      if (disponible <= 0 || d.semana > semana) return;
      const pago = Math.min(disponible, d.minutos - d.devueltos);
      d.devueltos += pago;
      disponible -= pago;
    });
    if (extra > 0 && disponible < extra) semanas.push({ semana, extra, aplicados: extra - disponible });
  });

  const debidos = deudas.reduce((s, d) => s + d.minutos, 0);
  const devueltos = deudas.reduce((s, d) => s + d.devueltos, 0);
  return { deudas, semanas, debidos, devueltos, pendientes: debidos - devueltos };
}

function pintarAusencias() {
  const cont = document.getElementById('contenido-ausencias');
  const r = calcularAusencias(registros, obtenerFechaHoyISO());
  if (r.deudas.length === 0) { cont.innerHTML = mensajeHtml(tx('sinAusencias')); return; }

  cont.innerHTML = `<div class="tarjetas">
      ${tarjetaHtml(tx('pendientes'), formatearMinutosAHoras(r.pendientes))}
      ${tarjetaHtml(tx('debidas'), formatearMinutosAHoras(r.debidos))}
      ${tarjetaHtml(tx('devueltas'), formatearMinutosAHoras(r.devueltos))}
    </div>
    <div class="tabla-scroll"><table><thead><tr><th>${tx('fecha')}</th><th class="num">${tx('debidas')}</th><th class="num">${tx('devueltas')}</th><th class="num">${tx('pendiente')}</th></tr></thead><tbody>${r.deudas.slice().reverse().map(d => `
      <tr><td>${fechaCorta(d.fecha)}</td><td class="num">${formatearMinutosAHoras(d.minutos)}</td><td class="num">${formatearMinutosAHoras(d.devueltos)}</td><td class="num">${d.devueltos >= d.minutos ? `✅ ${tx('saldada')}` : formatearMinutosAHoras(d.minutos - d.devueltos)}</td></tr>`).join('')}</tbody></table></div>` +
    (r.semanas.length ? `<h3>${tx('extraSemanas')}</h3>
    <div class="tabla-scroll"><table><thead><tr><th>${tx('semanaDel')}</th><th class="num">${tx('extraSemana')}</th><th class="num">${tx('aplicadas')}</th></tr></thead><tbody>${r.semanas.slice().reverse().map(s => `
      <tr><td>${fechaCorta(s.semana)}</td><td class="num">${formatearMinutosAHoras(s.extra)}</td><td class="num">${formatearMinutosAHoras(s.aplicados)}</td></tr>`).join('')}</tbody></table></div>` : '');
}

// ------------------------------------------------------------
// 7. Comparar periodos
// ------------------------------------------------------------

/**
 * Fechas de los dos periodos a comparar. Si el actual está en curso, se
 * corta en 'hoy' y el anterior en el día equivalente.
 */
function calcularPeriodosComparacion(tipo, hoy) {
  const a = hoy.getFullYear(), m = hoy.getMonth(), d = hoy.getDate();
  const iso = (anio, mes, dia) => formatearFechaISO(new Date(anio, mes, dia));
  const diasDelMes = (anio, mes) => new Date(anio, mes + 1, 0).getDate();

  if (tipo === 'mes_anterior') {
    return { aDesde: iso(a, m - 1, 1), aHasta: iso(a, m, 0), bDesde: iso(a, m - 2, 1), bHasta: iso(a, m - 1, 0) };
  }
  if (tipo === 'semana') {
    const lunes = d - ((hoy.getDay() || 7) - 1);
    return { aDesde: iso(a, m, lunes), aHasta: iso(a, m, d), bDesde: iso(a, m, lunes - 7), bHasta: iso(a, m, d - 7) };
  }
  if (tipo === 'anio') {
    return { aDesde: iso(a, 0, 1), aHasta: iso(a, m, d), bDesde: iso(a - 1, 0, 1), bHasta: iso(a - 1, m, Math.min(d, diasDelMes(a - 1, m))) };
  }
  // Mes en curso. El último día del mes se compara con el mes anterior entero.
  const diasPrevio = diasDelMes(a, m - 1);
  const finPrevio = d === diasDelMes(a, m) ? diasPrevio : Math.min(d, diasPrevio);
  return { aDesde: iso(a, m, 1), aHasta: iso(a, m, d), bDesde: iso(a, m - 1, 1), bHasta: iso(a, m - 1, finPrevio) };
}

function prepararComparacion(tipo) {
  const p = calcularPeriodosComparacion(tipo, new Date());
  document.getElementById('cmp-a-desde').value = p.aDesde;
  document.getElementById('cmp-a-hasta').value = p.aHasta;
  document.getElementById('cmp-b-desde').value = p.bDesde;
  document.getElementById('cmp-b-hasta').value = p.bHasta;
  pintarComparacion();
}

function pintarComparacion() {
  if (!registros) return;
  const [aDesde, aHasta, bDesde, bHasta] = ['cmp-a-desde', 'cmp-a-hasta', 'cmp-b-desde', 'cmp-b-hasta'].map(id => document.getElementById(id).value);
  const cont = document.getElementById('contenido-comparar');
  if (!aDesde || !aHasta || !bDesde || !bHasta || aDesde > aHasta || bDesde > bHasta) {
    cont.innerHTML = mensajeHtml(tx('fechasInvalidas'));
    return;
  }
  const actual = registros.filter(r => r.fecha >= aDesde && r.fecha <= aHasta);
  const previo = registros.filter(r => r.fecha >= bDesde && r.fecha <= bHasta);
  if (actual.length === 0 && previo.length === 0) { cont.innerHTML = mensajeHtml(tx('sinDatos')); return; }

  cont.innerHTML = `<h3>${tx('porProyecto')}</h3>${tablaComparacionHtml(actual, previo, 'proyecto')}
    <h3>${tx('porTareaTitulo')}</h3>${tablaComparacionHtml(actual, previo, 'tarea')}`;
}

function celdasDiferencia(minA, minB) {
  const dif = minA - minB;
  const pct = minB ? `${dif > 0 ? '+' : ''}${Math.round((dif / minB) * 100)}%` : (minA ? tx('nuevo') : '');
  return `<td class="num">${formatearMinutosAHoras(minA)}</td><td class="num">${formatearMinutosAHoras(minB)}</td><td class="num">${dif > 0 ? '+' : ''}${formatearMinutosAHoras(dif)}</td><td class="num">${pct}</td>`;
}

function tablaComparacionHtml(actual, previo, campo) {
  const mapaA = agruparEnMapa(actual, r => r[campo]);
  const mapaB = agruparEnMapa(previo, r => r[campo]);
  const filas = Array.from(new Set([...mapaA.keys(), ...mapaB.keys()]))
    .map(nombre => ({ nombre, a: sumarMinutos(mapaA.get(nombre) || []), b: sumarMinutos(mapaB.get(nombre) || []) }))
    .filter(f => f.a || f.b)
    .sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b));
  return `<div class="tabla-scroll"><table><thead><tr><th>${tx(campo)}</th><th class="num">${tx('periodo')}</th><th class="num">${tx('anterior')}</th><th class="num">${tx('diferencia')}</th><th class="num">%</th></tr></thead>
    <tbody>${filas.map(f => `<tr><td>${escaparHtml(f.nombre || '-')}</td>${celdasDiferencia(f.a, f.b)}</tr>`).join('')}</tbody>
    <tfoot><tr><td>${tx('total')}</td>${celdasDiferencia(sumarMinutos(actual), sumarMinutos(previo))}</tr></tfoot></table></div>`;
}

// ------------------------------------------------------------
// Pestañas, idioma y arranque
// ------------------------------------------------------------

function mostrarVista(vista) {
  vistaActual = vista;
  document.querySelectorAll('.pestana').forEach(b => b.classList.toggle('activa', b.dataset.vista === vista));
  document.querySelectorAll('.vista').forEach(v => v.classList.toggle('activa', !!registros && v.id === `vista-${vista}`));
  if (!registros) return;
  if (vista === 'bloque') pintarVistaBloque();
  else if (vista === 'medias') pintarMedias();
  else if (vista === 'ausencias') pintarAusencias();
  else pintarComparacion();
}

function cambiarIdioma(lang) {
  idiomaActual = lang;
  document.getElementById('txt-titulo').textContent = tx('titulo');
  document.getElementById('btn-cerrar').textContent = tx('cerrar');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tx(el.dataset.i18n); });
  if (!hayErrorCarga) document.getElementById('estado-carga').textContent = tx('cargando');
  if (registros) poblarProyectosMedias();
  mostrarVista(vistaActual);
}

document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('.pestana').forEach(b => b.addEventListener('click', () => mostrarVista(b.dataset.vista)));
  const bloqueUrl = new URLSearchParams(window.location.search).get('bloque');
  if (bloqueUrl !== null) bloqueAbierto = bloqueUrl.trim().toUpperCase();
  cambiarIdioma('es');

  const estado = document.getElementById('estado-carga');
  try {
    registros = await cargarRegistros();
  } catch (e) {
    console.error('Error al cargar los registros para el análisis:', e);
    hayErrorCarga = true;
    estado.textContent = `${tx('errorCarga')} ${e.message}`;
    return;
  }
  estado.style.display = 'none';
  poblarProyectosMedias();
  prepararComparacion('mes');
  mostrarVista(vistaActual);
});
