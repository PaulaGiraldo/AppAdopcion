'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase/config';
import {
  collection, getDocs, query, where, documentId,
  doc, deleteDoc
} from 'firebase/firestore';
import AnimalCard from '@/app/components/ListaCard';

const chunk = (arr, n = 10) => {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
};

export default function FavoritosPage() {
  const router = useRouter();

  const [user, setUser] = useState(() => auth.currentUser);
  const [loadingUser, setLoadingUser] = useState(!auth.currentUser);
  const [loading, setLoading] = useState(true);
  const [pets, setPets] = useState([]);              
  const [error, setError] = useState('');

  // Observa sesión
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => {
      setUser(u || null);
      setLoadingUser(false);
    });
    return () => unsub();
  }, []);

  // Carga favoritos
  useEffect(() => {
    if (loadingUser) return;
    if (!user) { setLoading(false); return; }

    (async () => {
      setLoading(true);
      setError('');
      try {
        const favSnap = await getDocs(collection(db, 'usuarios', user.uid, 'favoritos'));
        if (favSnap.empty) { setPets([]); return; }

        const ids = favSnap.docs.map(d => d.id);
        const addedAtMap = new Map(
          favSnap.docs.map(d => [d.id, d.data()?.addedAt?.toMillis?.() ?? 0])
        );

        const chunks = chunk(ids, 10);
        const all = [];
        for (const group of chunks) {
          const snap = await getDocs(
            query(collection(db, 'mascotas'), where(documentId(), 'in', group))
          );
          snap.docs.forEach(docSnap => {
            const data = docSnap.data();
            all.push({ id: docSnap.id, ...data, _addedAt: addedAtMap.get(docSnap.id) || 0 });
          });
        }

        all.sort((a, b) => b._addedAt - a._addedAt);
        setPets(all);
      } catch (e) {
        console.error(e);
        setError('No se pudieron cargar tus favoritos.');
      } finally {
        setLoading(false);
      }
    })();
  }, [user, loadingUser]);

  const removeFavorite = async (petId) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'usuarios', user.uid, 'favoritos', petId));
      setPets(prev => prev.filter(p => p.id !== petId));
    } catch (e) {
      console.error(e);
      alert('No se pudo quitar de favoritos');
    }
  };

  const openPet = (p) => {
    const t = (p.tipo || p.especie || '').toString().toLowerCase();
    const base = t.includes('gat') ? '/gatos' : '/perros';
    router.push(`${base}/${p.id}`);
  };

  if (loadingUser) {
    return <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-[#2B2A55]">Cargando…</div>;
  }

  if (!user) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-xl font-semibold text-[#2B2A55] mb-3">Necesitas iniciar sesión</h1>
        <p className="text-sm text-[#2B2A55]/80 mb-6">
          Inicia sesión para ver y administrar tus mascotas favoritas.
        </p>
        <button
          onClick={() => router.push('/login')}
          className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-5 py-2 font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
        >
          Ir a iniciar sesión
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
      <h2 className="text-lg font-semibold text-[#2B2A55] border-b-2 border-[#2B2A55] pb-3 w-full">
        Mis favoritos
      </h2>

      {loading ? (
        <div className="text-sm text-[#2B2A55] py-6">Cargando…</div>
      ) : error ? (
        <div className="text-sm text-red-600 py-6">{error}</div>
      ) : pets.length === 0 ? (
        <div className="text-sm text-[#2B2A55] py-6">Aún no tienes favoritos.</div>
      ) : (
        <section className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5">
          {pets.map((p) => (
            <AnimalCard
              key={p.id}
              pet={p}
              isFavorite
              onToggleFavorite={() => removeFavorite(p.id)}
              onOpen={() => openPet(p)}
            />
          ))}
        </section>
      )}
    </main>
  );
}
