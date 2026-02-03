'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  collectionGroup,
  getCountFromServer,
  doc,
  getDoc,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { router, useRouter } from 'next/navigation';
import { db, auth } from '../../lib/firebase/config';

/**********************
 * Config
 **********************/
const URGENT_THRESHOLD = 70;


/**********************
 * Helpers de fecha (UTC)
 **********************/
function startOfDayUTC(d) {
  const dt = new Date(d);
  dt.setUTCHours(0, 0, 0, 0);
  return dt;
}

function endOfDayUTC(d) {
  const dt = new Date(d);
  dt.setUTCHours(23, 59, 59, 999);
  return dt;
}

/**
 * Genera rangos [start,end] en UTC según "period".
 * period: 'now' | '7d' | '30d' | '90d' | 'all'
 */
function makeRange(period) {
  const now = new Date();
  const end = endOfDayUTC(now);

  if (period === 'now') {
    return {
      label: 'Actual',
      start: null,
      end: null,
      isNow: true,
    };
  }

  if (period === 'all') {
    return {
      label: 'Histórico',
      start: null,
      end: Timestamp.fromDate(end),
      isNow: false,
    };
  }

  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  const start = startOfDayUTC(new Date(end.getTime() - (days - 1) * 24 * 60 * 60 * 1000));

  return {
    label: `Últimos ${days} días`,
    start: Timestamp.fromDate(start),
    end: Timestamp.fromDate(end),
    isNow: false,
  };
}

function withMascotaScope(conds, scope) {
  if (!scope || scope.isAdmin) return conds;
  return [...conds, where('uidResponsable', '==', scope.uid)];
}

function withFavScope(conds, scope) {
  if (!scope || scope.isAdmin) return conds;
  return [...conds, where('uidResponsableMascota', '==', scope.uid)];
}

/**
 * Rango anterior inmediatamente adyacente con misma duración.
 * Si el rango es "all" o "now", no hay anterior.
 */
function prevOf(range, period) {
  if (period === 'all' || period === 'now' || !range.start) return null;
  const currStart = range.start.toDate();
  const currEnd = range.end.toDate();

  const durationMs = currEnd.getTime() - currStart.getTime() + 1;
  const prevEnd = new Date(currStart.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs + 1);

  return {
    start: Timestamp.fromDate(startOfDayUTC(prevStart)),
    end: Timestamp.fromDate(endOfDayUTC(prevEnd)),
  };
}

/**********************
 * Conteos con Firestore
 **********************/
async function safeCount(qb, setIndexWarning) {
  try {
    const snap = await getCountFromServer(qb);
    return snap.data().count || 0;
  } catch (err) {
    setIndexWarning((prev) => prev || 'Falta un índice o hay un campo sin tipar correctamente. Revisa la consola de Firebase para crear el índice sugerido.');
    console.error('[safeCount] Consulta sin índice o inválida:', err);
    return null;
  }
}

/** Mascotas en adopción ACTUALES (sin filtro de fecha) */
async function countMascotasEnAdopcionActuales(scope, setIndexWarning) {
  const base = collection(db, 'mascotas');
  const conds = withMascotaScope([where('estado', '==', 'en adopcion')], scope);
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Mascotas en adopción (opcional por rango usando fechaActualizacion) */
async function countMascotasEnAdopcion(scope, range, setIndexWarning) {
  if (range.isNow) {
    return countMascotasEnAdopcionActuales(scope, setIndexWarning);
  }

  const base = collection(db, 'mascotas');
  const conds = withMascotaScope([where('estado', '==', 'en adopcion')], scope);
  if (range.start) {
    conds.push(where('fechaActualizacion', '>=', range.start));
    conds.push(where('fechaActualizacion', '<=', range.end));
  }
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Urgentes ACTUALES (en adopción ahora mismo) */
async function countUrgentesActuales(scope, setIndexWarning) {
  const base = collection(db, 'mascotas');
  const conds = withMascotaScope([
    where('estado', '==', 'en adopcion'),
    where('urgencia', '>=', URGENT_THRESHOLD),
  ], scope);
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Urgentes (urgencia >= threshold y en adopción) */
async function countUrgentes(scope, range, setIndexWarning) {
  if (range.isNow) {
    return countUrgentesActuales(scope, setIndexWarning);
  }

  const base = collection(db, 'mascotas');
  const conds = withMascotaScope([
    where('estado', '==', 'en adopcion'),
    where('urgencia', '>=', URGENT_THRESHOLD),
  ], scope);
  if (range.start) {
    conds.push(where('fechaActualizacion', '>=', range.start));
    conds.push(where('fechaActualizacion', '<=', range.end));
  }
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Adopciones HISTÓRICAS (todas las adoptadas sin filtro de fecha) */
async function countAdopcionesHistoricas(scope, setIndexWarning) {
  const base = collection(db, 'mascotas');
  const conds = withMascotaScope([where('estado', '==', 'adoptado')], scope);
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Adopciones en el período (usa fechaAdopcion) */
async function countAdopciones(scope, range, setIndexWarning) {
  if (range.isNow) {
    return countAdopcionesHistoricas(scope, setIndexWarning);
  }

  const base = collection(db, 'mascotas');
  const conds = withMascotaScope([where('estado', '==', 'adoptado')], scope);
  if (range.start) {
    conds.push(where('fechaAdopcion', '>=', range.start));
    conds.push(where('fechaAdopcion', '<=', range.end));
  }
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Favoritos ACTUALES (todos sin filtro de fecha) */
async function countFavoritosActuales(scope, setIndexWarning) {
  const base = collectionGroup(db, 'favoritos');
  const conds = withFavScope([], scope);
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Favoritos usando collectionGroup en todas las subcolecciones /favoritos */
async function countFavoritos(scope, range, setIndexWarning) {
  if (range.isNow) {
    return countFavoritosActuales(scope, setIndexWarning);
  }

  const base = collectionGroup(db, 'favoritos');
  const conds = withFavScope([], scope);
  if (range.start) {
    conds.push(where('addedAt', '>=', range.start));
    conds.push(where('addedAt', '<=', range.end));
  }
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Adoptados por urgencia HISTÓRICOS */
async function countAdoptedByUrgencyHistorico(scope, urgent, setIndexWarning) {
  const base = collection(db, 'mascotas');
  const op = urgent ? '>=' : '<';
  const conds = withMascotaScope([where('estado', '==', 'adoptado'), where('urgencia', op, URGENT_THRESHOLD)], scope);
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Adoptados por urgencia en el período */
async function countAdoptedByUrgency(scope, range, urgent, setIndexWarning) {
  if (range.isNow) {
    return countAdoptedByUrgencyHistorico(scope, urgent, setIndexWarning);
  }

  const base = collection(db, 'mascotas');
  const op = urgent ? '>=' : '<';
  const conds = withMascotaScope([where('estado', '==', 'adoptado'), where('urgencia', op, URGENT_THRESHOLD)], scope);
  if (range.start) {
    conds.push(where('fechaAdopcion', '>=', range.start));
    conds.push(where('fechaAdopcion', '<=', range.end));
  }
  return safeCount(query(base, ...conds), setIndexWarning);
}

/** Publicadas HISTÓRICAS por urgencia (todas) */
async function countPublishedByUrgencyHistorico(scope, urgent, setIndexWarning) {
  const op = urgent ? '>=' : '<';
  const base = collection(db, 'mascotas');

  // Todas las mascotas con la urgencia correspondiente (adoptadas + en adopción)
  const condsAdopt = withMascotaScope([
    where('estado', '==', 'adoptado'),
    where('urgencia', op, URGENT_THRESHOLD),
  ], scope);
  const adoptadas = await safeCount(query(base, ...condsAdopt), setIndexWarning);

  const condsEnAdop = withMascotaScope([
    where('estado', '==', 'en adopcion'),
    where('urgencia', op, URGENT_THRESHOLD),
  ], scope);
  const enAdopcion = await safeCount(query(base, ...condsEnAdop), setIndexWarning);

  if (adoptadas === null || enAdopcion === null) return null;
  return adoptadas + enAdopcion;
}

/**
 * Publicadas/visibles por urgencia en el período (denominador de la tasa):
 * Para períodos cortos: cuenta todas las mascotas que estaban disponibles
 * al inicio del período O fueron adoptadas durante el período.
 */
async function countPublishedByUrgency(scope, range, urgent, setIndexWarning) {
  if (range.isNow) {
    return countPublishedByUrgencyHistorico(scope, urgent, setIndexWarning);
  }

  const op = urgent ? '>=' : '<';
  const base = collection(db, 'mascotas');

  // Mascotas que fueron adoptadas en el período
  const condsAdopt = withMascotaScope([
    where('estado', '==', 'adoptado'),
    where('urgencia', op, URGENT_THRESHOLD),
  ], scope);
  if (range.start) {
    condsAdopt.push(where('fechaAdopcion', '>=', range.start));
    condsAdopt.push(where('fechaAdopcion', '<=', range.end));
  }
  const adoptadas = await safeCount(query(base, ...condsAdopt), setIndexWarning);

  // Mascotas actualmente en adopción con esa urgencia
  // (que estaban disponibles durante el período)
  const condsEnAdop = withMascotaScope([
    where('estado', '==', 'en adopcion'),
    where('urgencia', op, URGENT_THRESHOLD),
  ], scope);
  const enAdop = await safeCount(query(base, ...condsEnAdop), setIndexWarning);

  if (enAdop === null || adoptadas === null) return null;
  return enAdop + adoptadas;
}

/**********************
 * Util para Δ% y tasas
 **********************/
function computeDelta(curr, prev) {
  if (prev === null || prev === 0 || curr === null) return null;
  return ((curr - prev) / prev) * 100;
}
function computeRate(num, den) {
  if (num === null || den === null || den === 0) return null;
  return Math.round((num / den) * 1000) / 10;
}

/**********************
 * CSV Export
 **********************/
function exportCSV({ periodLabel, range, prevRange, stats }) {
  const lines = [];
  const fmt = (x) => (x === null || x === undefined ? '' : String(x));
  const ts = (t) => (t ? t.toDate().toISOString().slice(0, 10) : '—');

  lines.push(`Periodo,${periodLabel}`);
  lines.push(`Desde,${ts(range.start)}`);
  lines.push(`Hasta,${ts(range.end)}`);
  lines.push('');

  lines.push('Métrica,Actual,Anterior,Delta (%)');
  for (const row of stats) {
    const deltaStr = row.delta == null ? '' : row.delta.toFixed(2);
    lines.push(`${row.label},${fmt(row.curr)},${fmt(row.prev)},${deltaStr}`);
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reporte-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/**********************
 * UI
 **********************/
function cx(...arr) {
  return arr.filter(Boolean).join(' ');
}
function StatsCard({ s, theme = 'blue', prevRange = null, isNow = false }) {
  const bgMap = {
    blue: 'bg-[url("/bluespots.svg")]',
    orange: 'bg-[url("/orangespots.svg")]',
    light: 'bg-[url("/lightbluespots.svg")]',
    yellow: 'bg-[url("/yellowspots.svg")]',
  }[theme];


  const labelCls = theme === 'blue' ? 'text-white' : 'text-slate-800';
  const valueCls = theme === 'blue' ? 'text-white' : 'text-slate-900';
  const prevCls = theme === 'blue' ? 'text-white/90' : 'text-slate-700';
  const deltaCls = theme === 'blue' ? 'text-white/90' : 'text-slate-700';

  const renderDelta = () => {
    if (s.delta == null) return '';
    const symbol = s.delta > 0 ? '▲' : s.delta < 0 ? '▼' : '▬';
    const abs = Math.abs(s.delta).toFixed(1);
    const srLabel = s.delta > 0 ? `Aumento ${abs} por ciento` : s.delta < 0 ? `Descenso ${abs} por ciento` : `Sin cambio`;

    return (
      <span className={cx('inline-flex items-center gap-1 font-medium', deltaCls)} aria-label={srLabel}>
        <span aria-hidden="true" className="text-sm leading-none">{symbol}</span>
        <span>{abs}%</span>
      </span>
    );
  };

  return (
    <div className={cx('rounded-2xl p-5 min-h-[110px] bg-cover bg-center text-center', bgMap)}>
      <div className={cx('text-md font-semibold', labelCls)}>{s.label}</div>

      <div className={cx('mt-1 text-2xl font-semibold', valueCls)}>
        {s.curr === null ? '—' : s.curr}
      </div>

      <div className={cx('text-sm mt-1', prevCls)}>
        {prevRange ? (
          <>
            Anterior: <span className="font-medium">{s.prev ?? '—'}</span>{' '}
            {renderDelta()}
          </>
        ) : (
          'Sin período anterior'
        )}
      </div>
    </div>
  );
}

export default function EstadisticasPage() {

  const router = useRouter();
  const [scope, setScope] = useState(null);
  // scope: { uid, isAdmin, isFundacion }

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (u) => {
      if (!u) { router.replace('/login'); return; }

      const perfilSnap = await getDoc(doc(db, 'usuarios', u.uid));

      if (!perfilSnap.exists()) {
        router.replace('/login');
        return;
      }

      const rol = (perfilSnap.data()?.rol || '').toLowerCase();

      const isAdmin = rol === 'admin';
      const isFundacion = rol === 'fundacion';

      if (!isAdmin && !isFundacion) {
        router.replace('/home/adoptar');
        return;
      }

      setScope({ uid: u.uid, isAdmin, isFundacion });
    });

    return () => unsub();
  }, [router]);

  const [period, setPeriod] = useState('now');
  const range = useMemo(() => makeRange(period), [period]);
  const prevRange = useMemo(() => prevOf(range, period), [range, period]);
  const theme = period === 'now' ? 'yellow' : period === '7d' ? 'blue' : period === '30d' ? 'orange' : 'light';

  const [indexWarning, setIndexWarning] = useState('');
  const [loading, setLoading] = useState(false);

  const [adopciones, setAdopciones] = useState({ curr: null, prev: null, delta: null });
  const [enAdopcion, setEnAdopcion] = useState({ curr: null, prev: null, delta: null });
  const [urgentes, setUrgentes] = useState({ curr: null, prev: null, delta: null });
  const [favoritos, setFavoritos] = useState({ curr: null, prev: null, delta: null });
  const [rateUrg, setRateUrg] = useState({ curr: null, prev: null, delta: null });
  const [rateNoUrg, setRateNoUrg] = useState({ curr: null, prev: null, delta: null });

  useEffect(() => {
    if (!scope) return;
    let mounted = true;
    setLoading(true);
    setIndexWarning('');

    async function run() {
      const [aC, eC, uC, fC] = await Promise.all([
        countAdopciones(scope, range, setIndexWarning),
        countMascotasEnAdopcion(scope, range, setIndexWarning),
        countUrgentes(scope, range, setIndexWarning),
        countFavoritos(scope, range, setIndexWarning),
      ]);

      const [adoptedUrgC, pubUrgC, adoptedNoUrgC, pubNoUrgC] = await Promise.all([
        countAdoptedByUrgency(scope, range, true, setIndexWarning),
        countPublishedByUrgency(scope, range, true, setIndexWarning),
        countAdoptedByUrgency(scope, range, false, setIndexWarning),
        countPublishedByUrgency(scope, range, false, setIndexWarning),
      ]);
      const rateUrgC = computeRate(adoptedUrgC, pubUrgC);
      const rateNoUrgC = computeRate(adoptedNoUrgC, pubNoUrgC);

      let aP = null, eP = null, uP = null, fP = null;
      let adoptedUrgP = null, pubUrgP = null, adoptedNoUrgP = null, pubNoUrgP = null;
      if (prevRange) {
        [aP, eP, uP, fP] = await Promise.all([
          countAdopciones(scope, prevRange, setIndexWarning),
          countMascotasEnAdopcion(scope, prevRange, setIndexWarning),
          countUrgentes(scope, prevRange, setIndexWarning),
          countFavoritos(scope, prevRange, setIndexWarning),
        ]);
        [adoptedUrgP, pubUrgP, adoptedNoUrgP, pubNoUrgP] = await Promise.all([
          countAdoptedByUrgency(scope, prevRange, true, setIndexWarning),
          countPublishedByUrgency(scope, prevRange, true, setIndexWarning),
          countAdoptedByUrgency(scope, prevRange, false, setIndexWarning),
          countPublishedByUrgency(scope, prevRange, false, setIndexWarning),
        ]);
      }

      if (!mounted) return;

      const aD = computeDelta(aC, aP);
      const eD = computeDelta(eC, eP);
      const uD = computeDelta(uC, uP);
      const fD = computeDelta(fC, fP);

      setAdopciones({ curr: aC, prev: aP, delta: aD });
      setEnAdopcion({ curr: eC, prev: eP, delta: eD });
      setUrgentes({ curr: uC, prev: uP, delta: uD });
      setFavoritos({ curr: fC, prev: fP, delta: fD });

      const rateUrgP = computeRate(adoptedUrgP, pubUrgP);
      const rateNoUrgP = computeRate(adoptedNoUrgP, pubNoUrgP);
      setRateUrg({ curr: rateUrgC, prev: rateUrgP, delta: computeDelta(rateUrgC, rateUrgP) });
      setRateNoUrg({ curr: rateNoUrgC, prev: rateNoUrgP, delta: computeDelta(rateNoUrgC, rateNoUrgP) });

      setLoading(false);
    }

    run();
    return () => { mounted = false; };
  }, [scope, period, range, prevRange]);

  const stats = [
    { key: 'enAdopcion', label: period === 'now' ? 'Mascotas actualmente en adopción' : 'Mascotas en adopción', ...enAdopcion },
    { key: 'urgentes', label: period === 'now' ? 'Urgentes actualmente' : 'Urgentes', ...urgentes },
    { key: 'adopciones', label: period === 'now' ? 'Total adopciones (histórico)' : 'Adopciones', ...adopciones },
    { key: 'favoritos', label: period === 'now' ? 'Total favoritos actuales' : 'Favoritos añadidos', ...favoritos },
    { key: 'rateUrg', label: period === 'now' ? 'Tasa adopción urgentes - histórica (%)' : 'Tasa adopción urgentes (%)', ...rateUrg },
    { key: 'rateNoUrg', label: period === 'now' ? 'Tasa adopción no urgentes - histórica (%)' : 'Tasa adopción no urgentes (%)', ...rateNoUrg },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <button
          onClick={() =>
            exportCSV({
              periodLabel: range.label,
              range,
              prevRange,
              stats,
            })
          }
          className="rounded-full bg-[#F5C676] text-[#2B2A55] px-5 py-2 text-sm font-semibold hover:bg-[#f0b85a] transition cursor-pointer"
          disabled={loading}
        >
          {loading ? 'Preparando…' : 'Descargar informe'}
        </button>

        <div>
          <h1 className="text-2xl text-[#DD944A] font-semibold">Reportes y estadísticas</h1>
        </div>

        <div className="flex items-center gap-2">
          <select
            className={cx(
              'rounded-full px-4 py-2 text-sm border transition cursor-pointer'
            )}
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="now">Actual</option>
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
            <option value="all">Histórico</option>
          </select>
        </div>
      </header>

      {indexWarning && (
        <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-800 text-sm">
          {indexWarning}
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 mt-15 sm:mt-6">
        {stats.map((s) => (
          <StatsCard key={s.key} s={s} theme={theme} prevRange={prevRange} isNow={range.isNow} />
        ))}
      </section>

    </main>
  );
}
