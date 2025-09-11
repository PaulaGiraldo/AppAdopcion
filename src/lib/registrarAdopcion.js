import { db, storage, auth } from '@/lib/firebase/config';
import {
  doc, collection, runTransaction, serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

/**
 * Registra la adopción y marca la mascota como adoptada, en una sola operación.
 * @param {Object} params
 * @param {string} params.mascotaId
 * @param {Object} params.adoptanteForm
 * @param {File|null} params.fotoFile 
 * @returns {Promise<string>} 
 */
export async function registrarAdopcion({ mascotaId, adoptanteForm, fotoFile }) {
  const user = auth.currentUser;
  if (!user) throw new Error('Debes iniciar sesión');

  const adopRef = doc(collection(db, 'adopciones'));

  let fotoUrl = null;
  let storagePath = null;
  if (fotoFile) {
    storagePath = `adopciones/${adopRef.id}/adoptante.jpg`;
    const sref = ref(storage, storagePath);
    await uploadBytes(sref, fotoFile);
    fotoUrl = await getDownloadURL(sref);
  }

  try {
    await runTransaction(db, async (tx) => {
      const mascotaRef = doc(db, 'mascotas', mascotaId);
      const mascotaSnap = await tx.get(mascotaRef);
      if (!mascotaSnap.exists()) throw new Error('Mascota no existe');

      const m = mascotaSnap.data();
      if (m.estado === 'adoptado') throw new Error('La mascota ya está adoptada');

      const mascotaSnapshot = {
        nombre: m.nombre || '',
        tipo: m.tipo || m.especie || '',
        imagenPortada: Array.isArray(m.imagenes) && m.imagenes[0]
          ? (typeof m.imagenes[0] === 'string' ? m.imagenes[0] : m.imagenes[0]?.src)
          : null,
        condicion: m.condicion || '',
        nacimiento: m.nacimiento || null,
      };

      const adoptante = {
        nombres: adoptanteForm.nombres || '',
        apellidos: adoptanteForm.apellidos || '',
        documento: adoptanteForm.documento || '',
        edad: adoptanteForm.edad ?? null,
        ocupacion: adoptanteForm.ocupacion || '',
        telefono: adoptanteForm.telefono || '',
        correo: adoptanteForm.correo || '',
        direccion: adoptanteForm.direccion || '',
        razonAdopcion: adoptanteForm.razonAdopcion || '',
        fotoUrl: fotoUrl || null,
        uid: adoptanteForm.uid || null,
      };

      const responsableUid = m.responsable?.uid?.trim?.() || m.uidResponsable || null;
      const responsableRef = m.responsableRef || m.responsable?.ref || null;

      tx.set(adopRef, {
        mascotaId,
        mascotaRef,
        mascotaSnapshot,
        fechaAdopcion: serverTimestamp(),
        estado: 'completada',
        responsableUid,
        responsableRef,
        adoptante,
        creadaPorUid: user.uid,
        creadoEl: serverTimestamp(),
      });

      tx.update(mascotaRef, {
        estado: 'adoptado',
        adoptadoEl: serverTimestamp(),
        adoptanteRef: adopRef,
        disponible: false,
        urgencia: 0,
      });
    });

    return adopRef.id;
  } catch (err) {
    if (storagePath) {
      try { await deleteObject(ref(storage, storagePath)); } catch {}
    }
    throw err;
  }
}
