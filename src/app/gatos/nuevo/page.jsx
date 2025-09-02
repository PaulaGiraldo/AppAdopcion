'use client';

import GatoForm from '../components/GatoForm';
import { useRouter } from 'next/navigation';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase/config';

export default function NuevoGatoPage() {
  const router = useRouter();

  const handleSubmit = async (formData) => {
    try {
      const docRef = await addDoc(collection(db, 'gatos'), {
        ...formData,
        fechaCreacion: serverTimestamp()
      });
      router.push(`/gatos/${docRef.id}`);
    } catch (err) {
      throw new Error('No se pudo registrar el gato.');
    }
  };

  return <GatoForm modo="crear" onSubmit={handleSubmit} />;
}
