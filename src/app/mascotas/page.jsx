'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/config';
import {
    collection, getDocs, query, where, orderBy, limit, startAfter,
    doc, setDoc, deleteDoc, getDoc, Timestamp,
} from 'firebase/firestore';
import AnimalCard from '@/app/components/ListaCard';

const URGENT_THRESHOLD = 70;

function rangeForAgeBucket(bucket) {
    if (!bucket || bucket === 'todas') return null;
    const now = new Date();
    const y = (n) => new Date(now.getFullYear() - n, now.getMonth(), now.getDate());
    switch (bucket) {
        case 'cachorro': return { min: y(1), max: now };
        case 'joven': return { min: y(3), max: y(1) };
        case 'adulto': return { min: y(8), max: y(3) };
        case 'senior': return { min: new Date(1900, 0, 1), max: y(8) };
        default: return null;
    }
}

function Chip({ active, onClick, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                'px-3 py-1.5 rounded-full border text-sm',
                active ? 'bg-[#DD944A] text-white border-[#DD944A]' : 'bg-white text-[#2B2A55] border-[#E5E7EB] cursor-pointer',
                'hover:shadow transition',
            ].join(' ')}
        >
            {children}
        </button>
    );
}

export default function MascotasPage() {
    const router = useRouter();
    const sp = useSearchParams();

    // Estado de autenticación
    const [user, setUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    const [specie, setSpecie] = useState(sp.get('tipo') || 'todas');
    const [zona, setZona] = useState(sp.get('zona') || 'todas');
    const [salud, setSalud] = useState(sp.get('salud') || 'todas');
    const [edad, setEdad] = useState(sp.get('edad') || 'todas');

    const [soloUrgentes, setSoloUrgentes] = useState(
        sp.get('urgentes') === 'true' ? true : (sp.get('urgentes') === 'false' ? false : null)
    );

    const [pets, setPets] = useState([]);
    const [loading, setLoading] = useState(true);

    // Manejar autenticación y perfil de usuario
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {

            if (firebaseUser) {
                setUser(firebaseUser);

                try {
                    const userDoc = await getDoc(doc(db, 'usuarios', firebaseUser.uid));

                    if (userDoc.exists()) {
                        const profileData = userDoc.data();

                        setUserProfile(profileData);
                    } else {
                        console.warn(' Usuario autenticado pero sin documento en Firestore');
                        setUserProfile(null);
                    }
                } catch (error) {
                    console.error('Error al cargar perfil:', error);
                    setUserProfile(null);
                }
            } else {
                setUser(null);
                setUserProfile(null);
            }

            setAuthLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const [favIds, setFavIds] = useState(new Set());
    useEffect(() => {
        const u = auth.currentUser;
        if (!u) { setFavIds(new Set()); return; }
        (async () => {
            const favRef = collection(db, 'usuarios', u.uid, 'favoritos');
            const snap = await getDocs(favRef);
            setFavIds(new Set(snap.docs.map(d => d.id)));
        })();
    }, [user]);

    const toggleFav = async (petId) => {
        const u = auth.currentUser;
        if (!u) { alert('Inicia sesión para agregar favoritos'); return; }

        const favRef = doc(db, 'usuarios', u.uid, 'favoritos', petId);
        const exists = await getDoc(favRef);

        if (exists.exists()) {
            await deleteDoc(favRef);
            setFavIds(prev => { const n = new Set(prev); n.delete(petId); return n; });
            return;
        }

        const petSnap = await getDoc(doc(db, 'mascotas', petId));
        if (!petSnap.exists()) return;

        const pet = petSnap.data();

        await setDoc(favRef, {
            addedAt: Timestamp.now(),
            mascotaId: petId,
            uidResponsableMascota: pet.uidResponsable || null,
            tipo: pet.tipo || null,
        });

        setFavIds(prev => new Set(prev).add(petId));
    };
    const runQuery = async () => {
        setLoading(true);
        try {

            let base = collection(db, 'mascotas');
            const conds = [];

            // Si el usuario es fundación, filtrar por sus mascotas
            if (userProfile?.rol === 'fundacion' && user?.uid) {
                console.log('✅ APLICANDO FILTRO DE FUNDACIÓN:', user.uid);
                conds.push(where('uidResponsable', '==', user.uid));
            }

            if (specie && specie !== 'todas') {
                conds.push(where('tipo', '==', specie));
            }

            // Solo aplicar filtro de zona si NO es fundación
            if (zona && zona !== 'todas' && userProfile?.rol !== 'fundacion') {
                conds.push(where('responsableDenorm.zona', '==', zona));
            }

            if (salud && salud !== 'todas') {
                conds.push(where('condicion', '==', salud));
            }

            const r = rangeForAgeBucket(edad);
            if (r) {
                conds.push(where('nacimiento', '>=', Timestamp.fromDate(r.min)));
                conds.push(where('nacimiento', '<=', Timestamp.fromDate(r.max)));
            }



            const q = query(base, ...conds, limit(60));
            const snap = await getDocs(q);
            const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));



            const filtered = rows.filter((p) => {
                const urg = p.urgencia ?? 0;
                const isUrg = urg >= URGENT_THRESHOLD;
                if (soloUrgentes === true) return isUrg;
                if (soloUrgentes === false) return !isUrg;
                return true;
            });

            const sorted = filtered.sort((a, b) => {
                const ua = a.urgencia ?? 0;
                const ub = b.urgencia ?? 0;
                if (ub !== ua) return ub - ua;

                const aMed = a.condicion && a.condicion.toLowerCase?.() !== 'sano' ? 1 : 0;
                const bMed = b.condicion && b.condicion.toLowerCase?.() !== 'sano' ? 1 : 0;
                if (bMed !== aMed) return bMed - aMed;

                const ta = a.fechaCreacion?.seconds || 0;
                const tb = b.fechaCreacion?.seconds || 0;
                return tb - ta;
            });

            setPets(sorted);
        } catch (e) {
            console.error('Error en query:', e);
            alert('No se pudo cargar la lista. Error: ' + e.message);
        } finally {
            setLoading(false);
        }
    };
    // Ejecutar query cuando termine de cargar la autenticación O cuando cambien los filtros
    useEffect(() => {
        if (!authLoading) {
            runQuery();
        }
    }, [specie, zona, salud, edad, authLoading, userProfile]);

    useEffect(() => {
        const params = new URLSearchParams();
        if (specie !== 'todas') params.set('tipo', specie);
        if (zona !== 'todas') params.set('zona', zona);
        if (salud !== 'todas') params.set('salud', salud);
        if (edad !== 'todas') params.set('edad', edad);
        const qs = params.toString();
        window.history.replaceState({}, '', qs ? `?${qs}` : window.location.pathname);
    }, [specie, zona, salud, edad]);

    return (
        <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">

            {/* Título condicional para fundaciones */}
            {userProfile?.rol === 'fundacion' && (
                <div className="mb-6">
                    <h1 className="text-2xl md:text-3xl font-semibold text-[#2B2A55]">
                        Mascotas de la fundación
                    </h1>
                </div>
            )}

            {/* Filtros */}
            <section className="flex flex-wrap items-center gap-3 md:gap-4 mb-6">
                <Chip active={specie === 'todas'} onClick={() => setSpecie('todas')}>Todos</Chip>
                <Chip active={specie === 'perro'} onClick={() => setSpecie('perro')}>Perros</Chip>
                <Chip active={specie === 'gato'} onClick={() => setSpecie('gato')}>Gatos</Chip>

                <div className="w-px h-6 bg-[#E5E7EB] mx-1" />

                {/* Ocultar filtro de zona para fundaciones */}
                {userProfile?.rol !== 'fundacion' && (
                    <select value={zona} onChange={(e) => setZona(e.target.value)} className="rounded-full bg-white border border-[#E5E7EB] px-3 py-1.5 text-sm">
                        <option value="todas">Zona: todas</option>
                        <option value="norte">Norte</option>
                        <option value="este">Este</option>
                        <option value="oeste">Oeste</option>
                        <option value="sur">Sur</option>
                        <option value="centro">Centro</option>
                    </select>
                )}

                <select value={salud} onChange={(e) => setSalud(e.target.value)} className="rounded-full bg-white border border-[#E5E7EB] px-3 py-1.5 text-sm">
                    <option value="todas">Salud: todas</option>
                    <option value="sano">Sano</option>
                    <option value="en tratamiento">En tratamiento</option>
                    <option value="condición permanente">Condición permanente</option>
                </select>

                <select value={edad} onChange={(e) => setEdad(e.target.value)} className="rounded-full bg-white border border-[#E5E7EB] px-3 py-1.5 text-sm">
                    <option value="todas">Edad: todas</option>
                    <option value="cachorro">Cachorro (&lt;1)</option>
                    <option value="joven">Joven (1–3)</option>
                    <option value="adulto">Adulto (3–8)</option>
                    <option value="senior">Senior (&gt;8)</option>
                </select>

                <div className="w-px h-6 bg-[#E5E7EB] mx-1" />

                <button
                    type="button"
                    onClick={() => router.push('/estadisticas')}
                    className="px-3 py-1.5 rounded-full border bg-white text-[#2B2A55] border-[#E5E7EB] text-sm hover:shadow transition cursor-pointer"
                >
                    Estadísticas
                </button>
            </section>

            {/* Grid */}
            {loading ? (
                <div className="text-sm text-[#2B2A55] py-6">Cargando…</div>
            ) : (
                <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
                    {pets.map((p) => {
                        const t = (p.tipo || p.especie || '').toString().toLowerCase();
                        const base = t.includes('gat') ? '/gatos' : '/perros';
                        const open = () => { window.location.href = `${base}/${p.id}`; };

                        return (
                            <AnimalCard
                                key={p.id}
                                pet={p}
                                urgentThreshold={URGENT_THRESHOLD}
                                isFavorite={favIds.has(p.id)}
                                onToggleFavorite={() => toggleFav(p.id)}
                                onOpen={open}
                            />
                        );
                    })}
                    {pets.length === 0 && (
                        <div className="text-sm text-[#2B2A55] col-span-full">
                            {userProfile?.rol === 'fundacion'
                                ? 'Aún no has registrado mascotas en tu fundación.'
                                : 'No hay resultados con los filtros actuales.'}
                        </div>
                    )}
                </section>
            )}
        </main>
    );
}

