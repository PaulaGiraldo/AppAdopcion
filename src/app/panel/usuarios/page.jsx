'use client';

import { useEffect, useState } from 'react';
import {
  collection, getDocs, query, where, limit, doc, getDoc, updateDoc, serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/config';
import PanelCard from '@/app/components/PanelCard';

const PillBtn = ({ children, onClick, active, className = '' }) => (
  <button
    onClick={onClick}
    type="button"
    className={[
      'px-4 py-2 rounded-full border transition text-sm font-medium',
      active
        ? 'bg-[#CFE5FF] border-[#B6D8FF] text-[#2B2A55] cursor-pointer'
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
const displayName = (u) => u?.nombre || u?.displayName || u?.correo || 'Usuario';
const avatarSrc = (u) => u?.fotoUrl || '/imagen.png';
const isActive = (u) => String(u?.estado || '').toLowerCase() === 'activo';
const tsToMsDesc = (a, b) => {
  const ms = (v) => v?.fechaCreacion?.toMillis?.() ?? (v?.fechaCreacion?.seconds ? v.fechaCreacion.seconds * 1000 : 0);
  return ms(b) - ms(a);
};

export default function PanelUsuariosPage() {
  const [user, setUser] = useState(() => auth.currentUser);
  const [perfil, setPerfil] = useState(null);
  const [loadingUser, setLoadingUser] = useState(!auth.currentUser);

  const [status, setStatus] = useState('todos');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [openUser, setOpenUser] = useState(null);
  const [deactivating, setDeactivating] = useState(false);
  const [activating, setActivating] = useState(false);
  const [errModal, setErrModal] = useState('');

  useEffect(() => {
    const unsub = auth.onAuthStateChanged(async (u) => {
      setUser(u || null);
      setLoadingUser(false);
      if (!u) return setPerfil(null);
      try {
        const snap = await getDoc(doc(db, 'usuarios', u.uid));
        setPerfil(snap.exists() ? snap.data() : null);
      } catch {
        setPerfil(null);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (loadingUser || !user) return;

    (async () => {
      setLoading(true);
      try {
        const base = collection(db, 'usuarios');
        let qRef;
        if (status === 'activos') {
          qRef = query(base, where('estado', '==', 'activo'), limit(300));
        } else if (status === 'inactivos') {
          qRef = query(base, where('estado', '==', 'inactivo'), limit(300));
        } else {
          qRef = query(base, limit(300));
        }

        const snap = await getDocs(qRef);
        const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
        list.sort(tsToMsDesc);
        setRows(list);
      } catch (e) {
        console.error('No se pudieron cargar usuarios:', e);
        setRows([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, loadingUser, status]);

  const handleOpen = (u) => {
    setErrModal('');
    setOpenUser(u);
  };
  const handleClose = () => {
    setOpenUser(null);
    setDeactivating(false);
    setErrModal('');
  };

  const deactivateUser = async () => {
    if (!openUser) return;
    if (!isActive(openUser)) return;

    const ok = window.confirm(`¿Desactivar al usuario "${displayName(openUser)}"?`);
    if (!ok) return;

    setDeactivating(true);
    setErrModal('');
    try {
      const ref = doc(db, 'usuarios', openUser.uid);
      await updateDoc(ref, {
        estado: 'inactivo',
        updatedAt: serverTimestamp(),
      });
      void fetch('/api/notify-estado', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: openUser.correo,
          nombre: openUser.nombre || '',
          estado: 'inactivo',
        }),
      });
      setRows((prev) =>
        prev.map((u) => (u.uid === openUser.uid ? { ...u, estado: 'inactivo' } : u))
      );
      setOpenUser((u) => (u ? { ...u, estado: 'inactivo' } : u));
    } catch (e) {
      console.error(e);
      setErrModal('No se pudo desactivar el usuario.');
    } finally {
      setDeactivating(false);
    }
  };

  const activateUser = async () => {
    if (!openUser) return;
    if (isActive(openUser)) return;

    const ok = window.confirm(`¿Activar al usuario "${displayName(openUser)}"?`);
    if (!ok) return;

    setActivating(true);
    setErrModal('');
    try {
      const ref = doc(db, 'usuarios', openUser.uid);
      await updateDoc(ref, {
        estado: 'activo',
        updatedAt: serverTimestamp(),
      });
      void fetch('/api/notify-estado', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: openUser.correo,
          nombre: openUser.nombre || '',
          estado: 'activo',
        }),
      });
      setRows((prev) =>
        prev.map((u) => (u.uid === openUser.uid ? { ...u, estado: 'activo' } : u))
      );
      setOpenUser((u) => (u ? { ...u, estado: 'activo' } : u));
    } catch (e) {
      console.error(e);
      setErrModal('No se pudo activar el usuario.');
    } finally {
      setActivating(false);
    }

  };

  if (loadingUser) {
    return <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-[#2B2A55]">Cargando…</div>;
  }

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
      {/* Header + filtro */}
      <div className="flex flex-wrap items-center gap-3 md:gap-4">
        <h2 className="text-lg md:text-xl font-semibold text-[#2B2A55] mr-auto">Usuarios</h2>
        <div className="flex items-center gap-2">
          <PillBtn active={status === 'todos'} onClick={() => setStatus('todos')}>Todos</PillBtn>
          <PillBtn active={status === 'activos'} onClick={() => setStatus('activos')}>Activos</PillBtn>
          <PillBtn active={status === 'inactivos'} onClick={() => setStatus('inactivos')}>Inactivos</PillBtn>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-sm text-[#2B2A55] py-6">Cargando…</div>
      ) : rows.length === 0 ? (
        <div className="text-sm text-[#2B2A55] py-6">No hay usuarios para mostrar.</div>
      ) : (
        <section className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {rows.map((u) => {
            const pillTx = `Estado: ${isActive(u) ? 'activo' : 'inactivo'}`;
            return (
              <div
                key={u.uid}
                role="button"
                onClick={() => handleOpen(u)}
                onKeyDown={(e) => (e.key === 'Enter' ? handleOpen(u) : null)}
                tabIndex={0}
                className="cursor-pointer"
              >
                <PanelCard
                  imageSrc={avatarSrc(u)}
                  title={displayName(u)}
                  pillText={pillTx}
                  pillHref="#"
                  unoptimizedImage
                />
              </div>
            );
          })}
        </section>
      )}

      {/* Modal */}
      {openUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-lg overflow-hidden">
            <div className="p-5 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[#2B2A55]">{displayName(openUser)}</h3>
              <button onClick={handleClose} className="w-8 h-8 rounded-full hover:bg-gray-100 text-[#2B2A55] cursor-pointer" aria-label="Cerrar">×</button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex justify-center">
                <img
                  src={avatarSrc(openUser)}
                  alt={displayName(openUser)}
                  className="w-28 h-28 rounded-full object-cover border border-[#E5E7EB]"
                />
              </div>

              <div className="space-y-1 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#2B2A55]/70">Fecha de creación</span>
                  <span className="font-medium text-[#2B2A55]">{fmtDate(openUser.fechaCreacion)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#2B2A55]/70">Rol</span>
                  <span className="font-medium text-[#2B2A55]">{(openUser.rol || '—').toString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#2B2A55]/70">Estado</span>
                  <span className="font-medium text-[#2B2A55]">{isActive(openUser) ? 'activo' : 'inactivo'}</span>
                </div>
              </div>

              {errModal && <p className="text-sm text-red-600">{errModal}</p>}
            </div>

            <div className="p-5 border-t border-gray-200 flex items-center justify-end gap-3">
              <button onClick={handleClose} className="px-4 py-2 rounded-full border border-[#B6D8FF] text-[#2B2A55] text-sm hover:bg-[#F5FAFF] cursor-pointer">Cerrar</button>
              {isActive(openUser) ? (
                <button
                  onClick={deactivateUser}
                  disabled={deactivating}
                  className="px-4 py-2 rounded-full bg-[#2B2A55] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {deactivating ? 'Desactivando…' : 'Desactivar'}
                </button>
              ) : (
                <button
                  onClick={activateUser}
                  disabled={activating}
                  className="px-4 py-2 rounded-full bg-[#2B2A55] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {activating ? 'Activando…' : 'Activar'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
