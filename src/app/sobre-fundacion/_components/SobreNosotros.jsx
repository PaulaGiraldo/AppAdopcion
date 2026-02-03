'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '@/lib/firebase/config';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import FloatingLabelInput from '@/app/components/LabelInput';

const TextArea = ({ label, name, rows = 6, value, onChange, disabled }) => (
    <div className="space-y-1">
        <label className="block text-sm font-medium text-[#2B2A55]">{label}</label>
        <textarea
            name={name}
            rows={rows}
            value={value || ''}
            onChange={onChange}
            disabled={disabled}
            className="w-full rounded-2xl border border-[#B6D8FF] px-4 py-3 text-sm text-[#2B2A55] bg-white/90 disabled:bg-white"
        />
    </div>
);

export default function AboutContent({ edit = false }) {
    const router = useRouter();
    const [data, setData] = useState({
        queSomos: '',
        mision: '',
        telefono: '',
        correo: '',
        web: ''
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    
    // Estado de autenticación
    const [userProfile, setUserProfile] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState(null);

    // Cargar perfil de usuario
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                setCurrentUser(firebaseUser);
                try {
                    const userDoc = await getDoc(doc(db, 'usuarios', firebaseUser.uid));
                    if (userDoc.exists()) {
                        const profile = userDoc.data();
                        setUserProfile(profile);
                        
                        // Cargar datos de la fundación
                        setData({
                            queSomos: profile.queSomos || '',
                            mision: profile.mision || '',
                            telefono: profile.celular || '',
                            correo: profile.correo || '',
                            web: profile.web || ''
                        });
                    }
                } catch (error) {
                    console.error('Error al cargar perfil:', error);
                }
            } else {
                setUserProfile(null);
                setCurrentUser(null);
            }
            setAuthLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const save = async () => {
        if (!currentUser) {
            setError('No hay usuario autenticado');
            return;
        }

        setError('');
        setSaving(true);
        try {
            const normalized = {
                queSomos: data.queSomos || '',
                mision: Array.isArray(data.mision)
                    ? data.mision
                    : String(data.mision || '')
                        .split('\n')
                        .map(s => s.trim())
                        .filter(Boolean),
                celular: data.telefono || '',
                correo: data.correo || '',
                web: data.web || '',
                fechaActualizacion: serverTimestamp(),
            };
            
            await updateDoc(doc(db, 'usuarios', currentUser.uid), normalized);
            alert('Información actualizada correctamente');
        } catch (e) {
            console.error(e);
            setError('No se pudo guardar los cambios.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
            {/* Header con título y botón de editar */}
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl md:text-3xl font-semibold text-[#DD944A]">
                    {userProfile?.nombreFundacion || 'Sobre la fundación'}
                </h1>

                {/* Botón de editar solo para la fundación en modo vista */}
                {!edit && userProfile?.rol === 'fundacion' && !authLoading && (
                    <button
                        onClick={() => router.push('/sobre-fundacion/editar')}
                        className="flex items-center gap-2 bg-[#6AB9F7] text-[#2B2A55] px-4 py-2 rounded-full hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
                    >
                        <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                        </svg>
                        Editar Página
                    </button>
                )}
            </div>

            {/* Grid 3 columnas en desktop, 1 en móvil */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* Columna 1 */}
                <div className="space-y-6">
                    <div className="rounded-3xl p-6 bg-[url('/bluespots.svg')] bg-cover bg-center">
                        <div className="w-full max-w-xs">
                            <Image
                                src="/yellowlogo.svg"
                                alt="Hachiko"
                                width={420}
                                height={200}
                                className="w-full h-auto"
                                priority
                            />
                        </div>
                    </div>

                    {/* ¿Qué somos? */}
                    <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB]">
                        <p className="text-[#DD944A] text-sm font-semibold mb-2">¿Qué somos?</p>

                        {!edit ? (
                            <p className="text-sm text-[#2B2A55] leading-6 whitespace-pre-line">{data.queSomos}</p>
                        ) : (
                            <TextArea
                                label="¿Qué somos? (editable)"
                                name="queSomos"
                                rows={8}
                                value={data.queSomos}
                                onChange={(e) => setData((p) => ({ ...p, queSomos: e.target.value }))}
                            />
                        )}
                    </div>
                </div>

                {/* Columna 2 */}
                <div className="space-y-6">
                    {/* Misión */}
                    <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB]">
                        <h2 className="text-sm font-semibold text-[#DD944A] mb-4">Nuestra misión</h2>

                        {!edit ? (
                            <ul className="list-disc pl-5 text-sm text-[#2B2A55] space-y-2">
                                {(data.mision || []).map((m, i) => <li key={i}>{m}</li>)}
                            </ul>
                        ) : (
                            <TextArea
                                label="Misión (una línea por bullet)"
                                name="mision"
                                rows={8}
                                value={Array.isArray(data.mision) ? data.mision.join('\n') : data.mision}
                                onChange={(e) => setData((p) => ({ ...p, mision: e.target.value }))}
                            />
                        )}
                    </div>

                    {/* Botones animales */}
                    <div className="rounded-3xl p-6 border border-[#B6D8FF] bg-[url('/bluehair2.svg')] bg-cover bg-center">
                        <h3 className="text-center text-white font-semibold mb-4">Animales</h3>
                        <div className="grid grid-cols-2 gap-6 md:gap-8 justify-items-center mb-4">
                            <div className="flex flex-col items-center gap-2">
                                <div className="w-14 h-14 rounded-full overflow-hidden">
                                    <Image
                                        src="/dogframe.svg"
                                        alt="Perros"
                                        width={56}
                                        height={56}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <Link
                                    href="/mascotas?tipo=perro"
                                    className="px-5 py-2 rounded-full bg-[#CFE5FF] text-[#2B2A55] font-semibold text-sm hover:bg-[#B6D8FF] transition"
                                >
                                    Perros
                                </Link>
                            </div>

                            <div className="flex flex-col items-center gap-2">
                                <div className="w-14 h-14 rounded-full overflow-hidden">
                                    <Image
                                        src="/catframe.svg"
                                        alt="Gatos"
                                        width={56}
                                        height={56}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <Link
                                    href="/mascotas?tipo=gato"
                                    className="px-5 py-2 rounded-full bg-[#CFE5FF] text-[#2B2A55] font-semibold text-sm hover:bg-[#B6D8FF] transition"
                                >
                                    Gatos
                                </Link>
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <Link
                                href="/mascotas"
                                className="px-5 py-2 rounded-full bg-[#6AB9F7] text-[#2B2A55] font-semibold text-sm hover:bg-[#2B2A55] hover:text-white transition"
                            >
                                Todos
                            </Link>
                        </div>
                    </div>

                </div>

                {/* Columna 3 */}
                <div className="space-y-6">
                    {/* Tarjeta de ubicación con fondo */}
                    <div className="rounded-3xl p-5 bg-[url('/bluespots.svg')] bg-cover bg-center">
                        <div className="flex items-center gap-3 text-[#FFFFFF]">
                            <svg width="22" height="22" viewBox="0 0 24 24" className="text-[#2B2A55]">
                                <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5a2.5 2.5 0 0 1 0 5Z" />
                            </svg>

                            <span className="text-sm font-medium">Cali, Valle del Cauca, Colombia.</span>

                        </div>
                    </div>

                    {/* Mapa de Cali */}
                    <div className="rounded-3xl overflow-hidden border border-[#B6D8FF]">
                        <iframe
                            title="Mapa de Cali"
                            className="w-full h-[220px]"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d997382.197973592!2d-76.900!3d3.437!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8e30a6a9e1a9b7b7%3A0x2c36b2f1b!2sCali%2C%20Valle%20del%20Cauca!5e0!3m2!1ses!2sco!4v0000000000"
                        />
                    </div>

                    {/* Contacto */}
                    <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB] space-y-4">
                        {!edit ? (
                            <>
                                <div>
                                    <p className="text-sm text-[#2B2A55]/70">Teléfono</p>
                                    <p className="text-sm font-medium text-[#2B2A55]">{data.telefono}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-[#2B2A55]/70">Correo</p>
                                    <p className="text-sm font-medium text-[#2B2A55]">{data.correo}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-[#2B2A55]/70">Web</p>
                                    <p className="text-sm font-medium text-[#2B2A55]">{data.web}</p>
                                </div>
                            </>
                        ) : (
                            <>
                                <FloatingLabelInput
                                    label="Teléfono"
                                    name="telefono"
                                    type="text"
                                    value={data.telefono}
                                    onChange={(e) => setData((p) => ({ ...p, telefono: e.target.value }))}
                                />
                                <FloatingLabelInput
                                    label="Correo"
                                    name="correo"
                                    type="email"
                                    value={data.correo}
                                    onChange={(e) => setData((p) => ({ ...p, correo: e.target.value }))}
                                />
                                <FloatingLabelInput
                                    label="Web"
                                    name="web"
                                    type="text"
                                    value={data.web}
                                    onChange={(e) => setData((p) => ({ ...p, web: e.target.value }))}
                                />
                            </>
                        )}

                        {edit && (
                            <div className="pt-2 flex justify-end">
                                <button
                                    onClick={save}
                                    disabled={saving}
                                    className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-5 py-2 text-sm font-semibold hover:bg-[#2B2A55] hover:text-white transition disabled:opacity-60 cursor-pointer"
                                >
                                    {saving ? 'Guardando…' : 'Guardar'}
                                </button>
                            </div>
                        )}
                        {error && <p className="text-sm text-red-600">{error}</p>}
                    </div>
                </div>
            </section>
        </main>
    );
}
