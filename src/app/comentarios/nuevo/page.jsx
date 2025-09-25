'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp, Timestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/config';
import { v4 as uuidv4 } from 'uuid';
import FloatingLabelInput from '@/app/components/LabelInput';
import LabelDateInput from '@/app/components/LabelDateInput';
import FloatingLabelSelect from '@/app/components/LabelSelect';

export default function NuevoComentarioPage() {
    const router = useRouter();
    const user = auth.currentUser || null;

    const [form, setForm] = useState({
        nombre: user?.displayName || '',
        celular: '',
        correo: user?.email || '',
        zona: '',
        tipo: '',
        entidad: '',
        fechaHechos: '',
        observaciones: '',
    });

    const [enviando, setEnviando] = useState(false);
    const [error, setError] = useState('');

    const set = (k) => (e) =>
        setForm((p) => ({ ...p, [k]: e?.target?.type === 'checkbox' ? e.target.checked : e.target.value }));

    const chooseTipo = (t) =>
        setForm((p) => ({ ...p, tipo: p.tipo === t ? '' : t }));

    const validar = () => {
        if (!form.nombre.trim()) return 'Ingresa tu nombre.';
        if (!form.celular.trim() && !form.correo.trim()) return 'Debes ingresar celular o correo.';
        if (!form.zona) return 'Selecciona una zona.';
        if (!form.tipo) return 'Selecciona el tipo de diligencia.';
        if (!form.entidad.trim()) return 'Ingresa la entidad.';
        if (!form.fechaHechos) return 'Selecciona la fecha de los hechos.';
        if (!form.observaciones || form.observaciones.trim().length < 10) return 'Escribe mínimo 10 caracteres en comentarios.';
        return '';
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const err = validar();
        if (err) return setError(err);

        try {
            setEnviando(true);
            const radicado = 'R' + uuidv4().replace(/-/g, '').substring(0, 12).toUpperCase();
            // guarda
            const ref = await addDoc(collection(db, 'comentarios'), {
                uid: user?.uid || null,

                // Solicitante
                nombre: form.nombre.trim(),
                celular: form.celular.trim() || null,
                correo: form.correo.trim() || null,
                zona: form.zona,

                // Diligencia
                tipo: form.tipo,
                entidad: form.entidad.trim(),
                fechaHechos: Timestamp.fromDate(new Date(form.fechaHechos)),
                observaciones: form.observaciones.trim(),
                estado: 'nuevo',       // nuevo | en_revision | remitido | respondido | cerrado
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                radicado,
            });

            router.push(`/comentarios/exito?radicado=${encodeURIComponent(radicado)}`);
        } catch (e2) {
            console.error(e2);
            setError('No se pudo enviar el formulario. Intenta nuevamente.');
        } finally {
            setEnviando(false);
        }
    };


    return (
        <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-10">
            <h1 className="text-center text-[#DD944A] font-extrabold text-2xl mb-6">Diligenciar</h1>

            <form
                onSubmit={onSubmit}
                className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
            >
                {/* Panel izquierdo: Solicitante */}
                <section className="rounded-3xl border-2 border-[#6AB9F7] p-6 md:p-8">
                    <h2 className="text-center text-[#0f1230] font-semibold text-lg mb-5">Datos del solicitante</h2>

                    <div className="space-y-4">
                        <FloatingLabelInput
                            label="Nombre y apellido"
                            name="nombre"
                            value={form.nombre}
                            onChange={set('nombre')}

                        />
                        <FloatingLabelInput
                            label="Celular"
                            name="celular"
                            type="tel"
                            value={form.celular}
                            onChange={set('celular')}

                        />
                        <FloatingLabelInput
                            label="Correo"
                            name="correo"
                            type="email"
                            value={form.correo}
                            onChange={set('correo')}

                        />

                        <FloatingLabelSelect
                            label="Zona *"
                            name="zona"
                            onChange={set('zona')}
                            value={form.zona}  
                            options={[
                                { value: 'norte', label: 'Norte' },
                                { value: 'sur', label: 'Sur' },
                                { value: 'oriente', label: 'Oriente' },
                                { value: 'occidente', label: 'Occidente' },
                                { value: 'centro', label: 'Centro' },
                            ]}
                        />

                    </div>
                </section>

                {/* Panel derecho: Diligencia */}
                <section className="rounded-3xl border-2 border-[#FFE68E] p-6 md:p-8">
                    <h2 className="text-[#2B2A55] font-semibold text-lg mb-4 text-center">La diligencia corresponde a una</h2>

                    {/* “Checkboxes” exclusivos */}
                    <div className="flex items-center gap-6 mb-4">
                        {[
                            { k: 'queja', label: 'Queja' },
                            { k: 'recomendacion', label: 'Recomendación' },
                            { k: 'felicitacion', label: 'Felicitación' },
                        ].map((t) => (
                            <label key={t.k} className="inline-flex items-center gap-2 text-[#2B2A55] cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.tipo === t.k}
                                    onChange={() => chooseTipo(t.k)}
                                    className="h-5 w-5 rounded border-[#2B2A55]"
                                />
                                {t.label}
                            </label>
                        ))}
                    </div>

                    <div className="space-y-4">
                        <FloatingLabelInput
                            label="Entidad"
                            name="entidad"
                            value={form.entidad}
                            onChange={set('entidad')}
                        />

                        {/* Fecha de los hechos */}
                        <LabelDateInput
                            type="date"
                            name="hechos"
                            label="Fecha de los hechos *"
                            value={form.fechaHechos}
                            onChange={set('fechaHechos')}
                            minAge={0}
                            maxAge={5}
                        />

                        {/* Observaciones */}
                        <div>
                            <p className="text-md font-medium text-[#2B2A55] mb-2">Comentarios u observaciones</p>
                            <textarea
                                name="observaciones"
                                value={form.observaciones}
                                onChange={set('observaciones')}
                                maxLength={1500}
                                className="w-full rounded-lg border border-[#2B2A55] resize-none text-sm text-[#2B2A55] focus:ring-2 focus:ring-[#2B2A55] hover:ring-2 hover:ring-[#2B2A55]"
                                rows={8}
                                placeholder="Escribe aquí tus comentarios…"
                            ></textarea>
                            <div className="text-xs text-right text-gray-500">{form.observaciones.length}/1500</div>
                        </div>
                    </div>
                    {/* Footer derecha */}
                    <div className="mt-6 flex justify-end">
                        <button
                            type="submit"
                            disabled={enviando}
                            className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-8 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition disabled:opacity-60 cursor-pointer"
                        >
                            {enviando ? 'Enviando…' : 'Enviar'}
                        </button>
                    </div>
                </section>

                {/* Errores */}
                {error && (
                    <div className="md:col-span-2 text-red-600 text-sm">{error}</div>
                )}
            </form>
        </main>
    );
}
