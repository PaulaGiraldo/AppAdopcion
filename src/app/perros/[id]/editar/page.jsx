"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase/config";
import { serializeFirestore } from "@/lib/firestore/serialize";
import PerroForm from '../../_components/PerroForm';

export default function EditarPerroPage({ params }) {
  const { id } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [mascota, setMascota] = useState(null);
  const [rol, setRol] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        router.replace("/login");
        return;
      }

      try {
        const [perfilSnap, mascotaSnap] = await Promise.all([
          getDoc(doc(db, "usuarios", u.uid)),
          getDoc(doc(db, "mascotas", id)),
        ]);

        if (!mascotaSnap.exists()) {
          router.replace("/mascotas"); 
          return;
        }

        const perfilRol = (perfilSnap.data()?.rol || "").toLowerCase();
        setRol(perfilRol);

        const data = serializeFirestore(mascotaSnap.data());
        const mascotaObj = { id, ...data };

        const isAdmin = perfilRol === "admin";
        const isOwner = mascotaObj.uidResponsable === u.uid;

        if (!isOwner && !isAdmin) {
          router.replace(`/perros/${id}`); 
          return;
        }

        setMascota(mascotaObj);
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, [id, router]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-8 text-sm text-[#2B2A55]">
        Cargando…
      </div>
    );
  }

  if (!mascota) return null; // ya redirigió

  return <PerroForm modo="editar" mascotaData={mascota} />;
}
