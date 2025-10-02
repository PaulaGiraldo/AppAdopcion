import { Suspense } from 'react';

export default function Layout({ children }) {
  return (
    <Suspense fallback={<div className="text-sm text-[#2B2A55] py-6">Cargando…</div>}>
      {children}
    </Suspense>
  );
}