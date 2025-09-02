import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../../lib/firebase/config';
import GatoForm from '../../components/GatoForm';
import { use } from 'react';

export default function EditarGatoPage({ params }) {
  const { id } = use(params);

  async function fetchData() {
    const ref = doc(db, 'mascotas', id);
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Mascota no encontrada');

    const data = snap.data();

    return {
      id,
      ...data,
      fechaCreacion: data.fechaCreacion?.toDate()?.toISOString() || null,
      fechaActualizacion: data.fechaActualizacion?.toDate()?.toISOString() || null,
      nacimiento: data.nacimiento instanceof Date
        ? data.nacimiento.toISOString()
        : data.nacimiento?.toDate?.()?.toISOString() || ''
    };
  }

  const mascotaData = use(fetchData());

  return <GatoForm modo="editar" mascotaData={mascotaData} />;
}
