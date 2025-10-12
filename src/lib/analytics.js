
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

/** Todas las colecciones usan createdAt = serverTimestamp() para poder filtrar por fecha */
const withBase = (extra = {}) => ({ createdAt: serverTimestamp(), ...extra });

// Cada vez que se abre la ficha de una fundación / responsable
export async function trackVisitaFundacion({ fundacionId, mascotaId = null, viewerUid = null }) {
  await addDoc(collection(db, 'visitasFundaciones'), withBase({ fundacionId, mascotaId, viewerUid }));
}

// Acciones que hacen las fundaciones (crear/editar mascota, subir foto, etc.)
export async function trackAccionFundacion({ userUid, accion, mascotaId = null }) {
  await addDoc(collection(db, 'acciones'), withBase({ actorRol: 'fundacion', userUid, accion, mascotaId }));
}

// Interacciones con publicaciones (vista de ficha, clic en contactar, compartir, etc.)
export async function trackInteraccion({ tipo, mascotaId = null, userUid = null, extra = {} }) {
  await addDoc(collection(db, 'interacciones'), withBase({ tipo, mascotaId, userUid, ...extra }));
}
