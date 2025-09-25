'use client';
import { useParams } from 'next/navigation';
import AdoptanteForm from '@/app/components/AdoptanteForm';

export default function ResponsableEditPage() {
  const { id } = useParams();
  return <AdoptanteForm petId={id} modo="editar" />;
}
