'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  collection, doc, getDoc, getDocs, query, where, orderBy, limit, Timestamp, updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

const fmtDate = (ts) => {
  if (!ts) return '—';
  const d = ts?.toDate?.() ?? (ts instanceof Date ? ts : new Date(ts));
  if (Number.isNaN(d?.getTime?.())) return '—';
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
};
const cap = (s='') => s.slice(0,1).toUpperCase() + s.slice(1);

// naranja para quejas
const rowBg = (tipo, active) =>
  tipo === 'queja'
    ? (active ? 'bg-[#DD944A] text-white' : 'bg-[#F6E2D5] text-[#2B2A55]')
    : (active ? 'bg-white text-[#2B2A55]' : 'bg-[#EFF2F8] text-[#2B2A55]');

export default function PanelComentariosPage() {
  // filtros
  const [estado, setEstado] = useState('todos');   // 'todos' | 'nuevo' | 'revisado'
  const [tipo, setTipo] = useState('todos');       // 'todos' | 'queja' | 'recomendacion' | 'felicitacion' | 'comentario'
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  // detalle / responder
  const [open, setOpen] = useState(null); // doc completo seleccionado
  const [replyOpen, setReplyOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const applyFilters = async () => {
    setLoading(true);
    try {
      const base = collection(db, 'comentarios');

      // rango de fechas (opcionales)
      const whereDates = [];
      if (from) whereDates.push(where('createdAt', '>=', Timestamp.fromDate(new Date(from))));
      if (to)   whereDates.push(where('createdAt', '<=', Timestamp.fromDate(new Date(to+'T23:59:59'))));

      const fetchBlock = async (estadoTarget) => {
        const clauses = [
          ...(estadoTarget ? [where('estado', '==', estadoTarget)] : []),
          ...(tipo !== 'todos' ? [where('tipo', '==', tipo)] : []),
          ...whereDates,
          orderBy('createdAt', 'desc'),
          limit(100),
        ];
        const snap = await getDocs(query(base, ...clauses));
        return snap.docs.map(d => ({ id: d.id, ...d.data() }));
      };

      let list = [];
      if (estado === 'todos') {
        const pending = await fetchBlock('nuevo');
        const reviewed = await fetchBlock('revisado');
        list = [...pending, ...reviewed];
      } else {
        list = await fetchBlock(estado);
      }
      setRows(list);
    } catch (e) {
      console.warn('Error cargando comentarios:', e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { applyFilters(); /* eslint-disable-next-line */ }, []); // primera carga

  const openDetail = async (row) => {
    // intenta traer miniatura de mascota si hay referencia
    let foto = '/imagen.png';
    try {
      const path = row?.mascotaRef?._key?.path?.segments; // compat con SDK
      if (Array.isArray(path)) {
        const [_, col, id] = path.slice(-3); // .../mascotas/{id}
        if (col === 'mascotas' && id) {
          const snap = await getDoc(doc(db, 'mascotas', id));
          const data = snap.data();
          const first = Array.isArray(data?.imagenes) ? data.imagenes[0] : null;
          if (typeof first === 'string') foto = first;
          else if (first?.src) foto = first.src;
        }
      }
    } catch (_) {}
    setOpen({ ...row, _foto: foto });
    setSubject(`Respuesta a tu ${row.tipo || 'comentario'} — Radicado ${row.radicado || row.id}`);
    setMessage('');
  };

  const toggleEstado = async (row) => {
    const nuevo = row.estado === 'nuevo' ? 'revisado' : 'nuevo';
    try {
      await updateDoc(doc(db, 'comentarios', row.id), {
        estado: nuevo,
        updatedAt: Timestamp.now(),
      });
      setOpen(o => o ? { ...o, estado: nuevo } : o);
      setRows(prev => prev.map(r => r.id === row.id ? { ...r, estado: nuevo } : r));
    } catch (e) {
      console.error('No se pudo actualizar estado:', e);
      alert('No se pudo actualizar el estado.');
    }
  };

  const sendReply = async () => {
    if (!open?.correo) {
      alert('El comentario no tiene correo; no se puede enviar respuesta.');
      return;
    }
    if (!message.trim()) {
      alert('Escribe un mensaje.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/reply-comentario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: open.correo,
          nombre: open.nombre || '',
          subject,
          message,
          radicado: open.radicado || open.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Fallo enviando correo');

      // marca como revisado y guarda mínima traza
      await updateDoc(doc(db, 'comentarios', open.id), {
        estado: 'revisado',
        respuesta: {
          subject,
          sentAt: Timestamp.now(),
        },
        updatedAt: Timestamp.now(),
      });

      setReplyOpen(false);
      setOpen(o => o ? { ...o, estado: 'revisado', respuesta: { subject, sentAt: Timestamp.now() } } : o);
      applyFilters();
      alert('Respuesta enviada.');
    } catch (e) {
      console.error(e);
      alert('No se pudo enviar el correo.');
    } finally {
      setSending(false);
    }
  };

  const toolbar = (
    <div className="flex flex-wrap gap-3 items-center justify-end">
      <select
        value={estado}
        onChange={(e) => setEstado(e.target.value)}
        className="rounded-full bg-white px-4 py-2 border border-[#B6D8FF]"
      >
        <option value="todos">Filtrar: Todos</option>
        <option value="nuevo">nuevos</option>
        <option value="revisado">Revisados</option>
      </select>
      <select
        value={tipo}
        onChange={(e) => setTipo(e.target.value)}
        className="rounded-full bg-white px-4 py-2 border border-[#B6D8FF]"
      >
        <option value="todos">Tipo: Todos</option>
        <option value="queja">Queja</option>
        <option value="recomendacion">Recomendación</option>
        <option value="felicitacion">Felicitación</option>
        <option value="comentario">Comentario</option>
      </select>
      <p className='text-sm text-white/90'>Desde</p>
      
      <input type="date" value={from} onChange={(e)=>setFrom(e.target.value)}
             className="rounded-full bg-white px-4 py-2 border border-[#B6D8FF]" />
    <p className='text-sm text-white/90'>Hasta</p>
      <input type="date" value={to} onChange={(e)=>setTo(e.target.value)}
             className="rounded-full bg-white px-4 py-2 border border-[#B6D8FF]" />
      <button onClick={applyFilters}
              className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-5 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition">
        Aplicar
      </button>
    </div>
  );

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
      <h1 className="text-center text-[#DD944A] font-extrabold text-2xl mb-4">
        Comentarios y sugerencias
      </h1>

      <section className="rounded-3xl p-5 md:p-7 bg-[url('/bluehair2.svg')] bg-cover bg-center">
        <div className="mb-4">{toolbar}</div>

        {loading ? (
          <div className="text-white/90">Cargando…</div>
        ) : rows.length === 0 ? (
          <div className="text-white/90">No hay resultados.</div>
        ) : (
          <ul className="space-y-3">
            {rows.map((r, idx) => {
              const active = idx === 0; // solo para resaltar el primero como el mock
              const bg = rowBg(r.tipo, active);
              const chipCls = r.estado === 'nuevo'
                ? 'bg-[#FFE68E] text-[#2B2A55]'
                : 'bg-gray-400 text-white';
              return (
                <li key={r.id}
                    className={`rounded-2xl ${bg} border border-black/10 px-3 md:px-4 py-3 flex items-center gap-3`}>
                  <div className="shrink-0 rounded-xl overflow-hidden bg-white border border-black/10">
                    <Image src={r._foto || '/imagen.png'} alt="" width={96} height={64}
                           className="w-[96px] h-[64px] object-cover" unoptimized />
                  </div>

                  <div className="flex-1 grid grid-cols-3 items-center gap-2">
                    <div className="font-semibold">{cap(r.tipo || 'Comentario')}</div>
                    <div className="truncate">{r.nombre || 'Anónimo'}</div>
                    <div className="flex items-center justify-end gap-2">
                      <span className={`px-3 py-1 rounded-full text-sm ${chipCls}`}>
                        {cap(r.estado || 'nuevo')}
                      </span>
                      <button
                        onClick={() => openDetail(r)}
                        className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-4 py-1.5 text-sm font-semibold hover:bg-[#2B2A55] hover:text-white transition"
                      >
                        Ver más
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Modal detalle */}
      {open && (
        <div className="fixed inset-0 bg-black/40 grid place-items-center z-50">
          <div className="w-[min(680px,92vw)] rounded-2xl bg-white p-5 space-y-3">
            <div className="flex items-start gap-3">
              <Image src={open._foto || '/imagen.png'} alt="" width={120} height={80}
                     className="w-[120px] h-[80px] object-cover rounded-xl border" unoptimized />
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-[#2B2A55]">
                  {cap(open.tipo || 'Comentario')} • {cap(open.estado || 'nuevo')}
                </h3>
                <p className="text-sm text-[#2B2A55]/80">
                  Radicado: {open.radicado || open.id} • {fmtDate(open.createdAt)}
                </p>
                <p className="text-sm text-[#2B2A55]/80">
                  {open.nombre || 'Anónimo'} {open.correo ? `• ${open.correo}` : ''} {open.celular ? `• ${open.celular}` : ''}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#B6D8FF] p-3 text-sm text-[#2B2A55] bg-[#F9FBFF]">
              {open.observaciones || open.mensaje || '—'}
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <div className="flex gap-2">
                <button
                  onClick={() => toggleEstado(open)}
                  className="rounded-full bg-[#FFE68E] text-[#2B2A55] px-4 py-2 font-semibold hover:bg-[#f7d86a] transition"
                >
                  {open.estado === 'nuevo' ? 'Marcar como revisado' : 'Marcar como nuevo'}
                </button>

                <button
                  onClick={() => setReplyOpen(true)}
                  disabled={!open.correo}
                  className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-4 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition disabled:opacity-60"
                >
                  Responder por email
                </button>
              </div>

              <button onClick={() => setOpen(null)} className="text-[#2B2A55] underline">
                Cerrar
              </button>
            </div>

            {/* Submodal respuesta */}
            {replyOpen && (
              <div className="rounded-xl border border-[#B6D8FF] p-3 space-y-2 bg-white">
                <input
                  type="text"
                  value={subject}
                  onChange={(e)=>setSubject(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2"
                  placeholder="Asunto"
                />
                <textarea
                  value={message}
                  onChange={(e)=>setMessage(e.target.value)}
                  rows={6}
                  className="w-full rounded-lg border px-3 py-2"
                  placeholder="Escribe tu respuesta…"
                />
                <div className="flex gap-2">
                  <button
                    onClick={sendReply}
                    disabled={sending}
                    className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-5 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition disabled:opacity-60"
                  >
                    {sending ? 'Enviando…' : 'Enviar'}
                  </button>
                  <button onClick={()=>setReplyOpen(false)} className="text-[#2B2A55] underline">
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
