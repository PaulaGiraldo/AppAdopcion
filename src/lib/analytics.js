// src/lib/analytics.js
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

/** Todas las colecciones usan createdAt = serverTimestamp() para poder filtrar por fecha */
const withBase = (extra = {}) => ({ createdAt: serverTimestamp(), ...extra });

// 1) Cuando se confirma el responsable
export async function trackAdopcion({ mascotaId, adoptanteUid = null, fundacionId = null }) {
  await addDoc(collection(db, 'adopciones'), withBase({ mascotaId, adoptanteUid, fundacionId }));
}

// 2) Cada vez que se abre la ficha de una fundación / responsable
export async function trackVisitaFundacion({ fundacionId, mascotaId = null, viewerUid = null }) {
  await addDoc(collection(db, 'visitasFundaciones'), withBase({ fundacionId, mascotaId, viewerUid }));
}

// 3) Cuando un usuario marca una mascota como favorita
export async function trackFavoritoAdd({ mascotaId, userUid }) {
  await addDoc(collection(db, 'favoritos'), withBase({ mascotaId, userUid, action: 'add' }));
}

// 4) Acciones que hacen las fundaciones (crear/editar mascota, subir foto, etc.)
export async function trackAccionFundacion({ userUid, accion, mascotaId = null }) {
  await addDoc(collection(db, 'acciones'), withBase({ actorRol: 'fundacion', userUid, accion, mascotaId }));
}

// 5) Interacciones con publicaciones (vista de ficha, clic en contactar, compartir, etc.)
export async function trackInteraccion({ tipo, mascotaId = null, userUid = null, extra = {} }) {
  await addDoc(collection(db, 'interacciones'), withBase({ tipo, mascotaId, userUid, ...extra }));
}
