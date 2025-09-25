import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import PerroForm from '../../_components/PerroForm';
import { serializeFirestore } from '@/lib/firestore/serialize';

export default async function EditarPerroPage({ params }) {
  const { id } = await params;

  const snap = await getDoc(doc(db, 'mascotas', id));
  if (!snap.exists()) {
    throw new Error('Mascota no encontrada');
  }

  const data = serializeFirestore(snap.data());

  return <PerroForm modo="editar" mascotaData={{ id, ...data }} />;
}