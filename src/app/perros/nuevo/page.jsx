'use client';

import PerroForm from '../components/PerroForm';
import { useRouter } from 'next/navigation';

export default function NuevoPerroPage() {
  const router = useRouter();

  return (
    <main>
      <PerroForm modo="crear" />
    </main>
  );
}
