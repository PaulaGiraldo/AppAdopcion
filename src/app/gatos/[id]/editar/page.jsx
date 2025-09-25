import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../../lib/firebase/config';
import GatoForm from '../../_components/GatoForm';
import { serializeFirestore } from '@/lib/firestore/serialize';

export default async function EditarGatoPage({ params }) {
  const { id } = await params;

  const snap = await getDoc(doc(db, 'mascotas', id));
  if (!snap.exists()) {
    throw new Error('Mascota no encontrada');
  }

  const data = serializeFirestore(snap.data());

  return <GatoForm modo="editar" mascotaData={{ id, ...data }} />;
}