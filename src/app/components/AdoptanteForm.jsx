'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  doc, getDoc, setDoc, serverTimestamp,
  collection, query, where, getDocs, limit, Timestamp
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { trackAdopcion } from '@/lib/analytics';
import LabelDateInput from '@/app/components/LabelDateInput';
import FloatingLabelInput from '@/app/components/LabelInput';

const tsToISO = (ts) => {
  if (!ts) return '';
  const d = ts?.toDate?.() ?? (ts instanceof Date ? ts : new Date(ts));
  return Number.isNaN(d?.getTime?.()) ? '' : d.toISOString().slice(0, 10);
};

const EMPTY = {
  fechaAdopcion: '',
  nombres: '', apellidos: '', cedula: '', correo: '',
  telefono: '', direccion: '', edad: '', ocupacion: '',
  razon: '', fotoUrl: '',
};

export default function AdoptanteForm({
  petId,                    
  modo = 'ver',             
  onSuccess,                
  className = '',
}) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');

  useEffect(() => {
    if (!petId) return;
    (async () => {
      setLoading(true);
      try {
        
        const ref = doc(db, 'adopciones', String(petId));
        const snap = await getDoc(ref);
        let data = null;

        if (snap.exists()) {
          data = snap.data();
        } else {
          const petRef = doc(db, 'mascotas', String(petId));
          const q = query(collection(db, 'adopciones'), where('mascotaRef', '==', petRef), limit(1));
          const qs = await getDocs(q);
          if (!qs.empty) data = qs.docs[0].data();
        }

        if (data) {
          const a = data.adoptante ?? data; 
          setForm({
            fechaAdopcion: tsToISO(data.fechaAdopcion ?? a.fechaAdopcion),
            nombres: a.nombres || '',
            apellidos: a.apellidos || '',
            cedula: a.cedula || '',
            correo: a.correo || '',
            telefono: a.telefono || '',
            direccion: a.direccion || '',
            edad: a.edad ? String(a.edad) : '',
            ocupacion: a.ocupacion || '',
            razon: a.razon || '',
            fotoUrl: a.fotoUrl || '',
          });
        } else {
          setForm(EMPTY);
        }
      } catch (e) {
        console.warn('Error cargando adopción:', e);
        setForm(EMPTY);
      } finally {
        setLoading(false);
      }
    })();
  }, [petId]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const onSave = async () => {
    setError('');
    setSaving(true);
    try {
      const ref = doc(db, 'adopciones', String(petId));
      const payload = {
        mascotaRef: doc(db, 'mascotas', String(petId)),
        adoptante: {
          nombres: form.nombres,
          apellidos: form.apellidos,
          cedula: form.cedula,
          correo: form.correo,
          telefono: form.telefono,
          direccion: form.direccion,
          edad: form.edad ? Number(form.edad) : '',
          ocupacion: form.ocupacion,
          razon: form.razon,
          fotoUrl: form.fotoUrl || '',
        },
        fechaAdopcion: form.fechaAdopcion
          ? Timestamp.fromDate(new Date(form.fechaAdopcion))
          : null,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      };
      await setDoc(ref, payload, { merge: true });
      if (onSuccess) onSuccess();
      router.push(`/panel/${petId}/responsable`);
    } catch (e) {
      console.error(e);
      setError('No se pudieron guardar los cambios.');
    } finally {
      setSaving(false);
    }
  };

  const disabled = modo !== 'editar';

  return (
    <section
      className={[
        "rounded-3xl p-4 md:p-6 bg-[url('/bluehair2.svg')] bg-cover bg-center",
        className,
      ].join(' ')}
    >
      <div className="max-w-6xl mx-auto">
        <h2 className="text-white text-xl md:text-2xl font-semibold mb-4 md:mb-6">
          Datos del adoptante
        </h2>

        {/* Tarjeta blanca sobre el fondo azul */}
        <div className="rounded-3xl bg-[#ffffff] border border-[#E5E7EB] p-5 md:p-7">
          {loading ? (
            <div className="text-sm text-[#2B2A55]">Cargando…</div>
          ) : (
            <div className="grid grid-cols-3 md:grid-cols-[1fr,1fr,300px] gap-5 md:gap-8 items-start">
              {/* Columna 1 */}
              <div className="space-y-4">
                <LabelDateInput
                  type="date"
                  name="fechaAdopcion"
                  label="Fecha de adopción DD/MM/AAAA"
                  value={form.fechaAdopcion}
                  onChange={onChange}
                  disabled={disabled}
                  bgcolor="#ffffff"
                />
                <FloatingLabelInput label="Nombres" name="nombres" value={form.nombres} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
                <FloatingLabelInput label="Apellidos" name="apellidos" value={form.apellidos} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
                <FloatingLabelInput label="Cédula" name="cedula" value={form.cedula} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
                <FloatingLabelInput label="Correo" name="correo" type="email" value={form.correo} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
              </div>

              {/* Columna 2 */}
              <div className="space-y-4">
                <FloatingLabelInput label="Número de contacto" name="telefono" type="tel" value={form.telefono} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
                <FloatingLabelInput label="Dirección" name="direccion" value={form.direccion} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
                <FloatingLabelInput label="Edad" name="edad" type="number" value={form.edad} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
                <FloatingLabelInput label="Ocupación" name="ocupacion" value={form.ocupacion} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
                <FloatingLabelInput label="Razón de adopción" name="razon" value={form.razon} onChange={onChange} disabled={disabled} bgcolor="#ffffff" />
              </div>

              {/* Columna 3 */}
              <aside className="flex flex-col items-center gap-4">
                <div className="w-[260px] h-[260px] rounded-2xl bg-[#FFE68E] flex items-center justify-center overflow-hidden">
                  <Image
                    src={form.fotoUrl || '/imagen.png'}
                    alt="Foto del adoptante"
                    width={260}
                    height={260}
                    className="w-[220px] h-[220px] object-contain"
                    unoptimized
                  />
                </div>

                {modo === 'editar' ? (
                  <button
                    onClick={onSave}
                    disabled={saving}
                    className="self-end rounded-full bg-[#FFE68E] text-[#2B2A55] px-5 py-2 text-sm font-semibold hover:bg-[#f7d86a] transition disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Guardando…' : 'Guardar cambios'}
                  </button>
                ) : (
                  <button
                    onClick={() => router.push(`/panel/${petId}/responsable/editar`)}
                    className="self-end rounded-full bg-[#FFE68E] text-[#2B2A55] px-5 py-2 text-sm font-semibold hover:bg-[#f7d86a] transition cursor-pointer"
                  >
                    Editar adoptante
                  </button>
                )}

                {error && <p className="text-sm text-red-600">{error}</p>}
              </aside>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
