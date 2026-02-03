'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
    collection, getDocs, query, where, orderBy, limit,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/config';
import PanelCard from '@/app/components/PanelCard';

const URGENT_THRESHOLD = 70;

const PillBtn = ({ children, onClick, active, className = '' }) => (
    <button
        onClick={onClick}
        type="button"
        className={[
            'px-4 py-2 rounded-full border transition text-sm font-medium cursor-pointer',
            active
                ? 'bg-[#CFE5FF] border-[#B6D8FF] text-[#2B2A55]'
                : 'bg-white border-[#B6D8FF] text-[#2B2A55] hover:bg-[#F5FAFF]',
            className,
        ].join(' ')}
    >
        {children}
    </button>
);

const fmtDate = (ts) => {
    if (!ts) return '—';
    const ms = ts?.toMillis?.() ?? (ts?.seconds ? ts.seconds * 1000 : null);
    const d = ms ? new Date(ms) : (ts instanceof Date ? ts : null);
    return d ? d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
};

const firstImg = (p) => {
    const arr = Array.isArray(p.imagenes) ? p.imagenes : [];
    if (!arr.length) return '/dogframe.svg';
    const v = arr[0];
    return typeof v === 'string' ? v : (v?.src || '/dogframe.svg');
};

const baseRoute = (p) =>
    String(p.tipo || p.especie || '').toLowerCase().includes('gat') ? '/gatos' : '/perros';

export default function PanelPage() {
    const router = useRouter();

    const [user, setUser] = useState(() => auth.currentUser);
    const [perfil, setPerfil] = useState(null);
    const [loadingUser, setLoadingUser] = useState(!auth.currentUser);

    const [species, setSpecies] = useState('todos');
    const [pets, setPets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [showFilter, setShowFilter] = useState(false);

    useEffect(() => {
        const unsub = auth.onAuthStateChanged(async (u) => {
            setUser(u || null);
            setLoadingUser(false);
            if (!u) return setPerfil(null);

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

    useEffect(() => {
        if (loadingUser) return;
        if (!user) return;

        (async () => {
            setLoading(true);
            try {
                const clauses = [];
                if (perfil?.rol === 'fundacion') {
                    clauses.push(where('uidResponsable', '==', user.uid));
                }
                if (species !== 'todos') {
                    clauses.push(where('tipo', '==', species));
                }

                const qRef = query(
                    collection(db, 'mascotas'),
                    ...clauses,
                    orderBy('fechaCreacion', 'desc'),
                    limit(60)
                );

                const snap = await getDocs(qRef);
                const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
                setPets(rows);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        })();
    }, [user, perfil?.rol, species, loadingUser]);

    if (loadingUser) {
        return <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-[#2B2A55]">Cargando…</div>;
    }
    if (!user) {
        return (
            <main className="max-w-3xl mx-auto px-4 py-10">
                <h1 className="text-xl font-semibold text-[#2B2A55] mb-3">Debes iniciar sesión</h1>
                <button
                    onClick={() => router.push('/login')}
                    className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-5 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
                >
                    Ir a iniciar sesión
                </button>
            </main>
        );
    }

    const isAdmin = (perfil?.rol || '').toLowerCase() === 'admin';

    return (
        <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
            {/* Header acciones */}
            <div className="flex flex-wrap items-center gap-3 md:gap-4">
                <h2 className="text-lg md:text-xl font-semibold text-[#2B2A55] mr-auto border-b-2 border-[#2B2A55] pb-3 w-full">
                    Lista de animales
                </h2>

                <div className="relative">
                    <PillBtn onClick={() => setShowFilter((s) => !s)}>Filtrar</PillBtn>
                    {showFilter && (
                        <div className="absolute right-0 mt-2 z-10 bg-white border border-[#B6D8FF] rounded-xl p-3 shadow ">
                            <div className="flex gap-2 ">
                                <PillBtn active={species === 'todos'} onClick={() => { setSpecies('todos'); setShowFilter(false); }}>
                                    Todos
                                </PillBtn>
                                <PillBtn active={species === 'perro'} onClick={() => { setSpecies('perro'); setShowFilter(false); }}>
                                    Perros
                                </PillBtn>
                                <PillBtn active={species === 'gato'} onClick={() => { setSpecies('gato'); setShowFilter(false); }}>
                                    Gatos
                                </PillBtn>
                            </div>
                        </div>
                    )}
                </div>

                <PillBtn onClick={() => router.push('/estadisticas')}>Ver estadísticas</PillBtn>

                {isAdmin && (
                    <PillBtn onClick={() => router.push('/panel/fundaciones')}>Ver fundaciones</PillBtn>
                )}

                {/* Agregar animal (menú) */}
                <div className="relative">
                    <PillBtn onClick={() => setShowAddMenu((s) => !s)} className="bg-[#FFE68E] border-[#DD944A]">
                        Agregar animal
                    </PillBtn>
                    {showAddMenu && (
                        <div className="absolute right-0 mt-2 z-10 bg-white border border-[#B6D8FF] rounded-xl p-2 shadow">
                            <button
                                className="block w-full text-left px-4 py-2 rounded-lg hover:bg-[#F5FAFF] cursor-pointer"
                                onClick={() => router.push('/perros/nuevo')}
                            >
                                Perro
                            </button>
                            <button
                                className="block w-full text-left px-4 py-2 rounded-lg hover:bg-[#F5FAFF] cursor-pointer"
                                onClick={() => router.push('/gatos/nuevo')}
                            >
                                Gato
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Grid */}
            {loading ? (
                <div className="text-sm text-[#2B2A55] py-6">Cargando…</div>
            ) : pets.length === 0 ? (
                <div className="text-sm text-[#2B2A55] py-6">No hay mascotas para mostrar.</div>
            ) : (
                <section className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                    {pets.map((p) => {
                        const urgent = (p.urgencia ?? 0) >= URGENT_THRESHOLD;
                        const adopted = (p.estado || '').toLowerCase() === 'adoptado';
                        const estadoTx = adopted ? 'adoptado' : 'en adopción';
                        const pubTx = urgent ? 'Publicación: urgente' : 'Publicación: normal';
                        const base = baseRoute(p);

                        return (
                            <PanelCard
                                key={p.id}
                                imageSrc={firstImg(p)}
                                title={p.nombre || 'Mascota'}
                                titleHref={`${base}/${p.id}`} 
                                imageHref={`${base}/${p.id}`} 
                                pillText={`Estado: ${estadoTx}`}
                                pillHref={`/panel/${p.id}/responsable`} 
                                metaLeft={`Publicación: ${fmtDate(p.fechaCreacion)}`}
                                metaRight={pubTx}
                                highlightRight={urgent}
                            />
                        );
                    })}
                </section>

            )}
        </main>
    );
}
