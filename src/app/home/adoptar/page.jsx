'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { collection, getDocs, limit, where, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import PetRowCarousel from '@/app/components/PetCarousel';
import { useRouter } from 'next/navigation';
import FloatingLabelSelect from '@/app/components/LabelSelect';

const URGENT_THRESHOLD = 70;

export default function HomePublicPage() {
    const [pets, setPets] = useState([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const [zona, setZona] = useState('');

    const handleZonaChange = (e) => {
        setZona(e.target.value);
    };

    const handleBuscarPorZona = () => {
        if (!zona) {
            alert('Por favor selecciona una zona');
            return;
        }
        router.push(`/mascotas?zona=${zona}`);
    };

    useEffect(() => {
        (async () => {
            try {
                const qRef = query(
                    collection(db, 'mascotas'),
                    where('urgencia', '>=', URGENT_THRESHOLD),
                    orderBy('urgencia', 'desc'),
                    orderBy('fechaCreacion', 'desc'),
                    limit(60)
                );

                const snap = await getDocs(qRef);
                const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));

                const byNewest = rows.sort((a, b) => {
                    const ta = a.fechaCreacion?.seconds || a.fechaCreacion?._seconds || 0;
                    const tb = b.fechaCreacion?.seconds || b.fechaCreacion?._seconds || 0;
                    return tb - ta;
                });

                setPets(byNewest.slice(0, 12));
            } catch (e) {
                console.warn('No se pudieron cargar urgentes más recientes:', e);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    return (
        <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10">
            {/* Quiero adoptar */}
            <section className="text-center">
                <h2 className="text-2xl md:text-3xl font-semibold text-[#E19B4C]">Quiero adoptar:</h2>

                <div className="mt-6 grid grid-cols-2 gap-6 justify-items-center">
                    <Link href="/mascotas?tipo=perro" className="group">
                        <div className="w-40 h-40 md:w-56 md:h-56 rounded-full overflow-hidden shadow-sm bg-white flex items-center justify-center">
                            <Image
                                src="/dogbutton.svg"
                                alt="Perros"
                                width={224}
                                height={224}
                                className="w-full h-full object-contain"
                                priority
                            />
                        </div>
                        <div className="mt-2 text-[#1F1F44] font-medium">Perros</div>
                    </Link>

                    <Link href="/mascotas?tipo=gato" className="group">
                        <div className="w-40 h-40 md:w-56 md:h-56 rounded-full overflow-hidden shadow-sm bg-white flex items-center justify-center">
                            <Image
                                src="/catbutton.svg"
                                alt="Gatos"
                                width={224}
                                height={224}
                                className="w-full h-full object-contain"
                                priority
                            />
                        </div>
                        <div className="mt-2 text-[#1F1F44] font-medium">Gatos</div>
                    </Link>
                </div>

                {/* Ver todos los animales */}
                <div className="mt-6">
                    <Link
                        href="/mascotas"
                        className="inline-block rounded-full bg-[#FFE68E] text-[#2B2A55] px-6 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition"
                    >
                        Ver todos los animales
                    </Link>
                </div>
            </section>

            {/* Adoptar en un acto de amor */}
            <section className="mt-10 md:mt-14">
                <h3 className="text-xl md:text-2xl font-bold text-[#DD944A]">Adoptar en un acto de amor</h3>
                <div className="h-1 w-full bg-[#DD944A] mt-2 mb-4" />

                {loading ? (
                    <div className="text-sm text-[#2B2A55] py-8">Cargando animales…</div>
                ) : (
                    <PetRowCarousel pets={pets} />
                )}

                <div className="text-right mt-2 text-[#DD944A] font-semibold">
                    Estos animales necesitan un hogar urgente
                </div>
            </section>

            {/* Buscar por zona */}
            <section className="mt-10 md:mt-14">
                <h3 className="text-xl md:text-2xl font-bold text-[#2B2A55]">¿Prefieres buscar por tu ubicación?</h3>
                <div className="h-1 w-full bg-[#2B2A55] mt-2 mb-4" />
                <div className="mt-4 grid grid-cols-1 md:grid-cols-[minmax(420px,1fr)_360px] gap-6 md:gap-10 items-center">
                    {/* Mapa de Cali */}
                    <div className="rounded-[28px] overflow-hidden shadow-sm border border-[#E5E7EB] bg-white h-[260px] sm:h-[300px] md:h-[340px]">
                        <iframe
                            title="Mapa de Cali"
                            className="w-full h-full"
                            src="https://www.google.com/maps?q=Cali%2C%20Valle%20del%20Cauca&hl=es&z=12&output=embed"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                        />
                    </div>

                    {/* Controles: Zona + Buscar */}
                    <div className="flex flex-col gap-6">
                        <FloatingLabelSelect
                            label="Zona"
                            name="zona"
                            value={zona}
                            onChange={handleZonaChange}
                            required
                            options={[
                                { value: '', label: 'Selecciona una zona' },
                                { value: 'norte', label: 'Norte' },
                                { value: 'sur', label: 'Sur' },
                                { value: 'este', label: 'Este' },
                                { value: 'oeste', label: 'Oeste' },
                                { value: 'centro', label: 'Centro' },
                            ]}
                        />

                        <button
                            type="button"
                            onClick={handleBuscarPorZona}
                            disabled={!zona}
                            className="w-full rounded-full bg-[#FFE68E] text-[#2B2A55] px-6 py-3 font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Buscar
                        </button>
                    </div>
                </div>

            </section>
        </main>
    );
}
