// ---------- Helpers ----------
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const anyToDate = (v) => {
  if (!v) return null;
  if (v?.toDate) { try { return v.toDate(); } catch { /* ignore */ } }
  if (v instanceof Date) return isNaN(v) ? null : v;
  const d = new Date(v);
  return isNaN(d) ? null : d;
};
const yearsBetween = (from, to) => (to.getTime() - from.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
const daysBetween  = (from, to) => (to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000);
const norm15 = (n) => clamp(Number(n ?? 0), 1, 5);

// ---------- Pesos (suman 100) ----------
const W = {
  HEALTH_MAX:       25,
  AGE_MAX:          15,
  CARETAKER_MAX:    10,
  SIZE_MAX:          8,
  TIME_LISTED_MAX:  20,
  STALENESS_MAX:     5,
  COMPAT_MAX:       12,
  TRAITS_MAX:        5,
};

// Salud → puntos base
const HEALTH_SCORE = {
  'sano': 0,
  'en tratamiento': 15,
  'en tratamiento medico': 15,
  'condicion permanente': 25,
  'condición permanente': 25,
};

// Tamaño → puntos
const SIZE_POINTS = {
  'pequeno': 0, 'pequeño': 0, 'chico': 0, 'small': 0,
  'mediano': 4, 'mediano/a': 4, 'medium': 4,
  'grande': 8, 'large': 8,
};

// Umbrales de edad por especie (años)
const AGE_THRESHOLDS = {
  perro: { adultStart: 1, seniorStart: 7, max: 16 },
  gato:  { adultStart: 1, seniorStart: 10, max: 20 },
  _default: { adultStart: 1, seniorStart: 8, max: 18 },
};

export function computeUrgency(pet, now = new Date()) {
  // 0) Si no está en adopción, urgencia 0
  const estado = norm(pet?.estado);
  if (estado && estado !== 'en adopcion') return 0;

  const tipo = norm(pet?.tipo) || 'perro';
  const thresholds = AGE_THRESHOLDS[tipo] || AGE_THRESHOLDS._default;

  // 1) Salud (0..25)
  const cond = norm(pet?.condicion);
  const healthPoints = HEALTH_SCORE.hasOwnProperty(cond) ? HEALTH_SCORE[cond] : 0;

  // 2) Edad (0..15)
  let agePoints = 0;
  const birth = anyToDate(pet?.nacimiento);
  if (birth) {
    const y = yearsBetween(birth, now);
    const { adultStart, seniorStart, max } = thresholds;
    let t = 0;
    if (y <= adultStart) t = 0; // cachorro
    else if (y >= seniorStart) t = clamp((y - seniorStart) / (max - seniorStart), 0, 1);
    else t = 0.3;               // adulto medio: empujón leve
    agePoints = t * W.AGE_MAX;
  }

  // 3) Responsable (0..10)
  const tipoResp = norm(pet?.responsableDenorm?.tipo || pet?.responsable?.tipo);
  const caretakerPoints = (tipoResp && tipoResp !== 'fundacion') ? W.CARETAKER_MAX : 0;

  // 4) Tamaño (0..8)
  const sizeKey = norm(pet?.tamano || pet?.tamaño);
  const sizePoints = SIZE_POINTS[sizeKey] ?? 0;

  // 5) Tiempo listado (0..20) — 180 días = máximo
  let timeListedPoints = 0;
  const createdAt = anyToDate(pet?.fechaCreacion);
  if (createdAt) {
    const days = clamp(daysBetween(createdAt, now), 0, 365 * 3);
    const t = clamp(days / 180, 0, 1);
    timeListedPoints = t * W.TIME_LISTED_MAX;
  }

  // 6) Desactualización (0..5) — 60 días sin actualizar = máximo
  let stalenessPoints = 0;
  const updatedAt = anyToDate(pet?.fechaActualizacion);
  if (updatedAt) {
    const days = clamp(daysBetween(updatedAt, now), 0, 365 * 3);
    const t = clamp(days / 60, 0, 1);
    stalenessPoints = t * W.STALENESS_MAX;
  }

  // 7) Compatibilidad (0..12) — promedio 1..5 (bajo = +puntos)
  const comp = pet?.compatibilidad || {};
  const keys = ['adultos', 'ninos', 'niños', 'otrosAnimales', 'otrosPerros'];
  const vals = keys
    .map(k => comp[k])
    .filter(v => v != null)
    .map(norm15);
  let compatPoints = 0;
  if (vals.length) {
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length; // 1..5
    const t = (5 - avg) / 4; // 5→0, 1→1
    compatPoints = t * W.COMPAT_MAX;
  }

  // 8) Rasgos (0..5) — reactividad y miedosidad elevan urgencia si >3
  const pers = pet?.personalidad || {};
  const reactividad = norm15(pers.reactividad);
  const miedosidad = norm15(pers.miedosidad);
  const traitAvg = (reactividad + miedosidad) / 2; // 1..5
  const traitsT = clamp((traitAvg - 3) / 2, 0, 1); // 3→0, 5→1
  const traitsPoints = traitsT * W.TRAITS_MAX;

  const score =
    healthPoints +
    agePoints +
    caretakerPoints +
    sizePoints +
    timeListedPoints +
    stalenessPoints +
    compatPoints +
    traitsPoints;

  return clamp(Math.round(score), 0, 100);
}

// Conveniencia: ¿es urgente?
export function isUrgent(score) {
  return score >= 70;
}
