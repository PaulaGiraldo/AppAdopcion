"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { db, auth } from '@/lib/firebase/config';

export default function PanelLayout({ children }) {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(() => auth.currentUser);
    const [perfil, setPerfil] = useState(null);
    const [loadingUser, setLoadingUser] = useState(!auth.currentUser);


useEffect(() => {
        const unsub = auth.onAuthStateChanged(async (u) => {
            setUser(u || null);
            setLoadingUser(false);

            if (!u) {
                setPerfil(null);
                return;
            }

            try {
                const { doc, getDoc } = await import('firebase/firestore');
                const snap = await getDoc(doc(db, 'usuarios', u.uid));
                setPerfil(snap.exists() ? snap.data() : null);
            } catch {
                setPerfil(null);
            }
        });

        return () => unsub();
    }, []);

    const isAdmin = perfil?.rol?.toLowerCase() === 'admin';

    if (loadingUser) {
        return (
            <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-[#2B2A55]">
                Cargando…
            </div>
        );
    }

    if (!user) {
        return (
            <main className="max-w-3xl mx-auto px-4 py-10 text-center">
                <h1 className="text-xl font-semibold text-[#2B2A55] mb-3">
                    Debes iniciar sesión para acceder a esta sección
                </h1>
                <button
                    onClick={() => router.push('/login')}
                    className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-5 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
                >
                    Ir a iniciar sesión
                </button>
            </main>
        );
    }

    if (!isAdmin) {
        return (
            <main className="max-w-3xl mx-auto px-4 py-10 text-center">
                <h1 className="text-xl font-semibold text-[#2B2A55] mb-3">
                    No tienes permisos para acceder a esta sección
                </h1>
                <p className="text-sm text-[#2B2A55] mb-4">
                    Esta funcionalidad está disponible sólo para administradores.
                </p>
                <button
                    onClick={() => router.push('/home/adoptar')}
                    className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-5 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
                >
                    Volver al inicio
                </button>
            </main>
        );
    }


    return children;
}
