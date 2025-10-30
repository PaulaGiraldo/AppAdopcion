// ---------- Helpers ----------
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const anyToDate = (v) => {
  if (!v) return null;
  if (v?.toDate) { try { return v.toDate(); } catch {/* ignore */} }
  if (v instanceof Date) return isNaN(v) ? null : v;
  const d = new Date(v);
  return isNaN(d) ? null : d;
};
const yearsBetween = (from, to) => (to.getTime() - from.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
const daysBetween  = (from, to) => (to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000);
const norm15 = (n) => clamp(Number(n ?? 0), 1, 5);

// ---------- Pesos (suman 100) ----------
const W = {
  HEALTH_MAX: 40,
  SPECIAL_MAX: 10,
  AGE_MAX: 18,
  TIME_LISTED_MAX: 5,
  STALENESS_MAX: 3,
  SIZE_MAX: 7,
  COMPAT_MAX: 10,
  TRAITS_MAX: 6,
  EXPOSURE_MAX: 1,
};

// ---------- Umbrales de edad por especie (años) ----------
const AGE_THRESHOLDS = {
  perro:    { adultStart: 1, seniorStart: 7,  max: 16 },
  gato:     { adultStart: 1, seniorStart: 10, max: 20 },
  _default: { adultStart: 1, seniorStart: 8,  max: 18 },
};

// ---------- Tamaños ----------
const SIZE_POINTS = {
  'mini': 0, 'pequeno': 0, 'pequeño': 0, 'chico': 0, 'small': 0,
  'mediano': 3, 'mediano/a': 3, 'medium': 3,
  'grande': 5, 'large': 5,
  'gigante': 7, 'extra grande': 7
};

// ---------- Salud: severidad (0..40) ----------
function healthSeverityPoints(condRaw, descRaw) {
  const cond = norm(condRaw);
  const desc = norm(descRaw);

  // Base por estado
  let base =
    cond.includes('condicion permanente') || cond.includes('condición permanente') ? 32 :
    cond.includes('en tratamiento') || cond.includes('tratamiento') ? 16 :
    cond.includes('sano') ? 0 : 0;

  // Ajustes por keywords (capado al máximo)
  let adj = 0;
  const add = (re, pts) => { if (re.test(desc)) adj += pts; };

  // Patologías crónicas/discapacidad (más peso)
  add(/\b(displasia|artritis|artrosis|insuficiencia|epilepsia|ceguera|sorder[ao])\b/, 8);

  // Ortopédico/movilidad (moderado)
  add(/\b(fractur|luxacion|ligamento|cadera|rodilla|columna|ortop(edica|e)?)\b/, 5);

  // Manejo continuo (dieta/medicación crónica/suplementos)
  add(/\b(dieta especial|alergia[s]?|insulina|medicaci[oó]n cr[oó]nica|suplementos)\b/, 4);

  // Postoperatorio corto / recuperación leve
  add(/\b(post[- ]?(operatori[oa]|quir(urg|úrg)ica)|posoperatori[oa]|recuperaci[oó]n)\b/, 2);

  if (cond.includes('sano')) return 0; // sano explícito domina
  return clamp(base + adj, 0, W.HEALTH_MAX);
}

// ---------- Necesidades especiales (0..10) ----------
function specialNeedsPoints(descRaw) {
  const d = norm(descRaw);
  if (!d) return 0;

  let pts = 0;
  const add = (re, v) => { if (re.test(d)) pts += v; };

  // Alta dificultad de colocación
  add(/\b(displasia|artritis|artrosis)\b/, 6);   // locomoción crónica
  add(/\b(ceguer[ao]|sorder[ao])\b/, 5);        // discapacidad sensorial
  add(/\b(sobrepeso|obesidad)\b/, 4);
  add(/\b(insuficiencia|epilepsia)\b/, 6);

  // Vuelve a acotar (no más de 10)
  return clamp(pts, 0, W.SPECIAL_MAX);
}

// ---------- Edad (0..18): piso adulto + plus senior ----------
function agePointsFromBirth(birth, tipo, now) {
  const { adultStart, seniorStart, max } = AGE_THRESHOLDS[tipo] || AGE_THRESHOLDS._default;
  const y = yearsBetween(birth, now);
  if (y <= adultStart) return 0;          // cachorro/gatito
  if (y < seniorStart) return 8;          // adulto: piso fijo
  // senior: piso adulto + rampa hacia el máximo
  const extra = clamp((y - seniorStart) / (max - seniorStart), 0, 1) * (W.AGE_MAX - 8); // hasta +10
  return 8 + extra;
}

// ---------- Compatibilidad (bajo = más urgente) ----------
function compatibilityPoints(comp = {}) {
  const keys = ['adultos', 'ninos', 'niños', 'otrosAnimales', 'otrosPerros', 'otrosGatos'];
  const vals = keys.map(k => comp[k]).filter(v => v != null).map(norm15);
  if (!vals.length) return 0;
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length; // 1..5
  const t = (5 - avg) / 4; // 5→0, 1→1
  return t * W.COMPAT_MAX;
}

// ---------- Rasgos (reactividad/miedosidad) ----------
function behavioralPoints(pet = {}) {
  const pers = pet.personalidad || {};
  const reactividad = norm15(pers.reactividad);
  const miedosidad  = norm15(pers.miedosidad);
  if (!(reactividad || miedosidad)) return 0;
  const traitAvg = (reactividad + miedosidad) / 2;
  const t = clamp((traitAvg - 3) / 2, 0, 1); // 3→0, 5→1
  return t * W.TRAITS_MAX;
}

// ---------- Exposición / ficha ----------
function exposurePoints(pet = {}) {
  const imgs = Array.isArray(pet.imagenes) ? pet.imagenes.length : 0;
  if (imgs === 1) return W.EXPOSURE_MAX;
  if (imgs === 2) return 0.7 * W.EXPOSURE_MAX;
  if (imgs === 3) return 0.3 * W.EXPOSURE_MAX;
  return 0;
}

// ---------- Función principal ----------
export function computeUrgency(pet, now = new Date()) {
  const estado = norm(pet?.estado);
  if (estado && estado !== 'en adopcion') return 0;

  const tipo = norm(pet?.tipo) || 'perro';

  // 1) Salud + especiales + edad + tamaño
  const health  = healthSeverityPoints(pet?.condicion, pet?.descripcionCondicion);
  const special = specialNeedsPoints(pet?.descripcionCondicion);
  const birth   = anyToDate(pet?.nacimiento);
  const age     = birth ? agePointsFromBirth(birth, tipo, now) : 0;
  const sizeKey = norm(pet?.tamano || pet?.tamaño);
  const size    = SIZE_POINTS[sizeKey] ?? 0;

  // 2) Tiempo listado + desactualización (aporta poco)
  let timeListed = 0, staleness = 0;
  const createdAt = anyToDate(pet?.fechaCreacion);
  if (createdAt) {
    const days = clamp(daysBetween(createdAt, now), 0, 365 * 3);
    timeListed = clamp(days / 180, 0, 1) * W.TIME_LISTED_MAX; // máx 5
  }
  const updatedAt = anyToDate(pet?.fechaActualizacion);
  if (updatedAt) {
    const days = clamp(daysBetween(updatedAt, now), 0, 365 * 3);
    staleness = clamp(days / 60, 0, 1) * W.STALENESS_MAX; // máx 3
  }

  // 3) Compatibilidad + conducta + exposición
  const compat = compatibilityPoints(pet?.compatibilidad);
  const traits = behavioralPoints(pet);
  const expos  = exposurePoints(pet);

  const total = health + special + age + size + timeListed + staleness + compat + traits + expos;
  return clamp(Math.round(total), 0, 100);
}

export function isUrgent(score) { return score >= 70; }
