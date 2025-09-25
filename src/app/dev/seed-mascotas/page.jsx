'use client';

import { useState } from 'react';
import { db } from '@/lib/firebase/config';
import {
  collection, doc, writeBatch, serverTimestamp, Timestamp,
} from 'firebase/firestore';

const toTS = (v) =>
  v ? Timestamp.fromDate(new Date(v)) : null;

export default function SeedMascotasPage() {
  const [input, setInput] = useState(`[
  {
    "nombre":"Rocky",
    "sexo":"macho",
    "tamano":"grande",
    "nacimiento":"2019-11-10",
    "condicion":"condición permanente",
    "descripcionCondicion":"Displasia de cadera leve, necesita ejercicio moderado y control de peso",
    "historia":"Rocky fue abandonado por su anterior familia...",
    "personalidad":{"reactividad":2,"miedosidad":1,"actividad":3,"sociabilidad":4,"entrenabilidad":3,"sumision":2,"agresividad":2},
    "compatibilidad":{"ninos":3,"adultos":5,"otrosPerros":2,"otrosAnimales":1},
    "imagenes":["/perros/rocky1.jpg","/perros/rocky2.jpg"],
    "tipo":"perro",
    "estado":"en adopcion"
  }
]`);
  const [log, setLog] = useState('');
  const [busy, setBusy] = useState(false);

  const seed = async () => {
    try {
      setBusy(true);
      setLog('Parseando JSON…');
      const data = JSON.parse(input);
      if (!Array.isArray(data) || data.length === 0) {
        setLog('Pega un arreglo JSON con objetos de mascotas.');
        return;
      }

      const batch = writeBatch(db);
      const col = collection(db, 'mascotas');

      data.slice(0, 20).forEach((p) => {
        const ref = doc(col); // ID auto
        batch.set(ref, {
          nombre: p.nombre ?? 'Sin nombre',
          sexo: p.sexo ?? '',
          tamano: p.tamano ?? '',
          nacimiento: toTS(p.nacimiento),
          condicion: p.condicion ?? 'sano',
          descripcionCondicion: p.descripcionCondicion ?? '',
          historia: p.historia ?? '',
          personalidad: p.personalidad ?? {},
          compatibilidad: p.compatibilidad ?? {},
          imagenes: Array.isArray(p.imagenes) ? p.imagenes : [],
          tipo: p.tipo ?? 'perro',
          estado: p.estado ?? 'en adopcion',
          // campos útiles para tu app:
          urgencia: typeof p.urgencia === 'number' ? p.urgencia : Math.floor(Math.random()*41)+60, // 60–100
          fechaCreacion: serverTimestamp(),
          fechaActualizacion: serverTimestamp(),
        });
      });

      setLog('Escribiendo batch…');
      await batch.commit();
      setLog('✅ Sembrado OK (hasta 20 docs). Refresca tus listados.');
    } catch (e) {
      console.error(e);
      setLog('❌ Error: ' + (e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-4">
      <h1 className="text-xl font-bold">Seed de mascotas (temporal)</h1>
      <p className="text-sm opacity-80">
        Pega un <b>arreglo JSON</b> de mascotas (hasta 20). Este seed es una página temporal: bórrala cuando termines.
      </p>
      <textarea
        rows={18}
        value={input}
        onChange={(e)=>setInput(e.target.value)}
        className="w-full border rounded-md p-3 font-mono text-sm"
      />
      <button
        onClick={seed}
        disabled={busy}
        className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-6 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition disabled:opacity-50"
      >
        {busy ? 'Sembrando…' : 'Sembrar'}
      </button>
      <pre className="text-sm bg-gray-50 border rounded-md p-3">{log}</pre>
    </main>
  );
}
