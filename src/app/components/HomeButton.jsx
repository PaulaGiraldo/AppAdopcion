'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/config';

const ROLE_HOME = {
  visitante: '/home/adoptar',
  adoptante: '/home/adoptar',
  fundacion: '/home/fundacion',
  admin: '/home/admin',
};

function resolveHome(role) {
  return ROLE_HOME[role ?? 'visitante'] ?? ROLE_HOME.visitante ?? '/';
}

export default function HomeLogoButton({ className = '', replace = false }) {
  const router = useRouter();
  const [path, setPath] = useState(resolveHome(null));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user) {
          const p = resolveHome(null);
          setPath(p);
          router.prefetch?.(p);
          return;
        }
        const snap = await getDoc(doc(db, 'usuarios', user.uid));
        const rol = snap.exists() ? (snap.data()?.rol || 'persona') : 'persona';
        const p = resolveHome(rol);
        setPath(p);
        router.prefetch?.(p);
      } finally {
        setReady(true);
      }
    });
    return () => unsub();
  }, [router]);

  const goHome = () => {
    if (!ready) return;
    if (replace) router.replace(path);
    else router.push(path);
  };

  return (
    <button
      type="button"
      onClick={goHome}
      aria-label="Ir a inicio"
      disabled={!ready}
      className={[
        'inline-flex items-center justify-center disabled:opacity-60 disabled:cursor-not-allowed',
        className,
      ].join(' ')}
    >
      <Image
        src="/logo.svg"
        alt="Logo"
        width={275}
        height={100}
        className="w-40 cursor-pointer"
        priority
      />
    </button>
  );
}
