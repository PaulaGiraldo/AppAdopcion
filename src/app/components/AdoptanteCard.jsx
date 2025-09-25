'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { auth, db } from '@/lib/firebase/config';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

export default function AdoptanteCard({
  mascotaId,          
  modo = 'ver',       
  onSaved,            
}) {
  const [isEditing, setIsEditing] = useState(modo === 'editar');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState('');

  const [form, setForm] = useState({
    fechaAdopcion: '',
    nombres: '',
    apellidos: '',
    cedula: '',
    correo: '',
    telefono: '',
    direccion: '',
    edad: '',
    ocupacion: '',
    razonAdopcion: '',
  });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        if (!mascotaId) throw new Error('Falta el id de la mascota.');
        const ref = doc(db, 'mascotas', mascotaId);
        const snap = await getDoc(ref);
        if (!snap.exists()) throw new Error('Mascota no encontrada.');
        const data = snap.data();
        if (alive && data?.adoptante) setForm((p) => ({ ...p, ...data.adoptante }));
      } catch (e) {
        console.error(e);
        setError(e.message || 'No se pudo cargar el adoptante');
      } finally {
        if (alive) setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, [mascotaId]);

  useEffect(() => setIsEditing(modo === 'editar'), [modo]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const validate = () => {
    const errs = {};
    if (!form.nombres) errs.nombres = 'Requerido';
    if (!form.apellidos) errs.apellidos = 'Requerido';
    if (!form.telefono) errs.telefono = 'Requerido';
    if (form.correo && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.correo)) errs.correo = 'Correo inválido';
    if (form.edad && Number.isNaN(Number(form.edad))) errs.edad = 'Debe ser un número';
    return errs;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!isEditing) return;
    const errs = validate();
    if (Object.keys(errs).length) {
      setError(Object.values(errs)[0]);
      return;
    }
    try {
      setSaving(true);
      setError('');
      const user = auth.currentUser;
      if (!user) throw new Error('Debes iniciar sesión.');

      const ref = doc(db, 'mascotas', mascotaId);
      await updateDoc(ref, {
        adoptante: { ...form },
        adoptanteActualizado: serverTimestamp(),
      });

      setIsEditing(false);
      if (onSaved) onSaved(form);
    } catch (e) {
      console.error(e);
      setError(e.message || 'No se pudieron guardar los cambios');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = () => setIsEditing(true);

  if (loading) {
    return (
      <div className="rounded-[28px] bg-[#1F1F44] text-white p-6 border border-white/10">
        Cargando adoptante…
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="rounded-[28px] bg-[#1F1F44] text-white p-5 sm:p-6 md:p-8 border border-white/10"
    >
      <h2 className="text-xl sm:text-2xl font-semibold mb-4 sm:mb-6">Datos del adoptante</h2>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-6 items-start">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <PillInput
            placeholder="Fecha de adopción DD/MM/AAAA"
            name="fechaAdopcion"
            value={form.fechaAdopcion || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Número de contacto"
            name="telefono"
            value={form.telefono || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Nombres"
            name="nombres"
            value={form.nombres || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Dirección"
            name="direccion"
            value={form.direccion || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Apellidos"
            name="apellidos"
            value={form.apellidos || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Edad"
            name="edad"
            value={form.edad || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Cédula"
            name="cedula"
            value={form.cedula || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Ocupación"
            name="ocupacion"
            value={form.ocupacion || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Correo"
            name="correo"
            type="email"
            value={form.correo || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
          <PillInput
            placeholder="Razón de adopción"
            name="razonAdopcion"
            value={form.razonAdopcion || ''}
            onChange={onChange}
            disabled={!isEditing}
          />
        </div>

        {/* Panel derecho */}
        <aside className="flex flex-col items-center gap-4">
          <div className="w-full md:w-[280px] rounded-2xl bg-[#FFE68E] p-4 flex items-center justify-center">
            <Image
              src="/imagen.png"
              alt="Adopción responsable"
              width={160}
              height={160}
              className="w-32 h-32 object-contain"
              unoptimized
            />
          </div>

          {isEditing ? (
            <button
              type="submit"
              disabled={saving}
              className="w-full md:w-auto rounded-full bg-[#FFE68E] text-[#1F1F44] px-5 py-2 font-semibold hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
            >
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </button>
          ) : (
            <button
              type="button"
              onClick={startEdit}
              className="w-full md:w-auto rounded-full bg-[#FFE68E] text-[#1F1F44] px-5 py-2 font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Editar adoptante
            </button>
          )}

          {error && <p className="text-[#FFE68E] text-sm text-center">{error}</p>}
        </aside>
      </div>
    </form>
  );
}

function PillInput({ className = '', ...props }) {
  return (
    <input
      {...props}
      className={[
        'w-full rounded-full border border-white/60 bg-transparent',
        'px-4 py-2.5 placeholder-white/80 text-white',
        'focus:outline-none focus:ring-2 focus:ring-white/70',
        'disabled:opacity-70 disabled:cursor-not-allowed',
        className,
      ].join(' ')}
    />
  );
}
