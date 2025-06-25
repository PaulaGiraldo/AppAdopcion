'use client';

import PerroForm from '../components/PerroForm';
import { useRouter } from 'next/navigation';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../lib/firebase/config';

export default function NuevoPerroPage() {
  const router = useRouter();

  const handleSubmit = async (formData) => {
    try {
      const docRef = await addDoc(collection(db, 'perros'), {
        ...formData,
        fechaCreacion: serverTimestamp()
      });
      router.push(`/perros/${docRef.id}`);
    } catch (err) {
      throw new Error('No se pudo registrar el perro.');
    }
  };

  return <PerroForm modo="crear" onSubmit={handleSubmit} />;
}
