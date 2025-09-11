const WEIGHTS = {
  HEALTH_MAX: 60,    
  AGE_MAX: 30,       
  CARETAKER_MAX: 10, 
};

const HEALTH_SCORE = {
  'sano': 0,
  'en tratamiento': 40,
  'condición permanente': 60,
};


const clamp = (x, min, max) => Math.min(max, Math.max(min, x));

const norm = (s) =>
  (s || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

const anyToDate = (v) => {
  if (!v) return null;
  if (v?.toDate) {
    try { return v.toDate(); } catch { /* ignore */ }
  }
  if (v instanceof Date) return isNaN(v) ? null : v;
  const d = new Date(v);
  return isNaN(d) ? null : d;
};

const yearsBetween = (from, to) =>
  (to.getTime() - from.getTime()) / (365.25 * 24 * 60 * 60 * 1000);


/**
 * Calcula urgencia 1..100 para una mascota.
 * Campos en coleccion mascotas:
 *  - condicion: string ('sano' | 'en tratamiento' | 'condición permanente'...)
 *  - nacimiento: Timestamp | Date | ISO string
 *  - responsableDenorm.tipo (o responsable.tipo): 'fundacion' | 'persona'
 */
export function computeUrgency(pet, now = new Date()) {
  // 1) Salud
  const cond = norm(pet?.condicion);
  const healthPoints = HEALTH_SCORE.hasOwnProperty(cond) ? HEALTH_SCORE[cond] : 0;

  // 2) Edad 
  let agePoints = 0;
  const birth = anyToDate(pet?.nacimiento);
  if (birth) {
    const years = yearsBetween(birth, now);
    const start = 7;
    const end = 14;
    const t = clamp((years - start) / (end - start), 0, 1);
    agePoints = t * WEIGHTS.AGE_MAX; 
  }

  // 3) Responsable NO fundación
  const tipoResp = norm(pet?.responsableDenorm?.tipo || pet?.responsable?.tipo);
  const caretakerPoints = tipoResp && tipoResp !== 'fundacion' ? WEIGHTS.CARETAKER_MAX : 0;

  // Suma y clamp 1..100
  const raw = Math.round(healthPoints + agePoints + caretakerPoints);
  return clamp(raw, 1, 100);
}
