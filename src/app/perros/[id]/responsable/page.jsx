'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

const TEXTO_HOGAR_DE_PASO =
  'Brindar un hogar de paso es abrir el corazón y dar refugio temporal a un animal que espera una segunda oportunidad. Es un acto de amor que le ofrece seguridad y esperanza mientras encuentra su familia definitiva.';

export default function ResponsablePage() {
  const { id: mascotaId } = useParams();

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [ui, setUi] = useState(null);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      setError('');
      try {
        if (!mascotaId) {
          setError('Falta el id de la mascota.');
          return;
        }

        const mRef = doc(db, 'mascotas', mascotaId);
        const mSnap = await getDoc(mRef);
        if (!mSnap.exists()) {
          setError('Mascota no encontrada.');
          return;
        }

        const m = mSnap.data();
        const den = m.responsableDenorm || {};
        const esFundacion = den.tipo === 'fundacion';

        if (esFundacion) {
          const fundId = m.responsableRef?.id || m.uidResponsable;
          if (!fundId) {
            setError('No se pudo determinar la fundación responsable.');
            return;
          }
          const fRef = doc(db, 'fundaciones', fundId);
          const fSnap = await getDoc(fRef);

          if (fSnap.exists()) {
            const f = fSnap.data();
            setUi({
              esFundacion: true,
              foto: f.foto || '/imagen.png',
              titulo: f.nombreFundacion || f.nombre || 'Fundación',
              descripcion: f.mision || '',
              contacto1Label: 'Teléfono',
              contacto1Valor: f.celular || '',
              contacto2Label: 'Dirección',
              contacto2Valor: f.direccion || '',
            });
          } else {
            setUi({
              esFundacion: true,
              foto: den.foto || '/imagen.png',
              titulo: den.nombre || 'Fundación',
              descripcion: den.mision || den.descripcion || '',
              contacto1Label: 'Teléfono',
              contacto1Valor: den.telefono || '',
              contacto2Label: 'Dirección',
              contacto2Valor: den.direccion || '',
            });
          }
        } else {
          setUi({
            esFundacion: false,
            foto: '/imagen.png',
            titulo: 'Hogar de paso',
            descripcion: TEXTO_HOGAR_DE_PASO,
            contacto1Label: 'Teléfono',
            contacto1Valor: den.telefono || den.celular || '',
            contacto2Label: 'Persona encargada',
            contacto2Valor: den.nombre || '',
          });
        }
      } catch (e) {
        console.error(e);
        setError('Error al cargar la información.');
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [mascotaId]);

  if (cargando) {
    return <div className="w-full flex justify-center py-6 text-sm text-[#2B2A55]">Cargando…</div>;
  }
  if (error || !ui) return null;

  return (
    <main className="w-full max-w-screen-xl mx-auto px-4 md:px-6 mt-[80px] md:mt-[72px]">
      {/* En móvil: 1 columna; desde md: dos columnas */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">

        {/* Izquierda: CTA en móvil, PDF desde md */}
        {/* MOBILE CARD */}
        <div className="md:hidden">
          <div className="rounded-[24px] p-4 bg-gradient-to-br from-[#2B2A55] to-[#3B3B7A] text-white">
            <p className="text-sm font-semibold">¿Cómo tener una adopción responsable?</p>
            <p className="text-xs mt-1 opacity-90">Sigue nuestros consejos con esta guía</p>
            <Link
              href="/guia_adopcion"
              className="mt-3 block w-full text-center rounded-full bg-[#6AB9F7] text-[#2B2A55] font-semibold py-2"
            >
              Ver guía
            </Link>
          </div>
        </div>

        {/* DESKTOP/TABLET PDF */}
        <div className="hidden md:block rounded-[28px] overflow-hidden shadow-sm border border-[#E5E7EB] bg-white h-[520px] lg:h-[560px]">
          <iframe
            src="/guia_adopcion"   //  ruta PDF
            title="Guía de adopción responsable"
            className="w-full h-full"
          />
        </div>

        {/* Derecha: tarjeta info responsable */}
        <div className="bg-[#8EC6FF] rounded-[32px] p-5 sm:p-6 md:p-8 border border-[#6FB5FF]">
          <div className="flex items-center gap-4 sm:gap-5 flex-wrap">
            <div className="shrink-0 rounded-2xl bg-[#FFE68E] p-3 border border-[#F7D96A]">
              <Image
                src={ui.foto || '/imagen.png'}
                alt={ui.titulo}
                width={108}
                height={108}
                className="w-20 h-20 sm:w-24 sm:h-24 object-contain rounded-xl"
                unoptimized
              />
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1E2244]">
              {ui.titulo}
            </h2>
          </div>

          {ui.descripcion && (
            <p className="mt-4 text-sm sm:text-base leading-6 sm:leading-7 text-[#2B2A55]">
              {ui.descripcion}
            </p>
          )}

          <h3 className="mt-6 mb-3 text-base sm:text-lg md:text-xl font-semibold text-[#2B2A55]">
            Contacto
          </h3>
          <div className="space-y-3">
            {ui.contacto1Valor && (
              <div className="rounded-full border border-[#A5C8F7] bg-white px-4 sm:px-5 py-2.5 sm:py-3 text-sm text-[#2B2A55]">
                {ui.contacto1Label}: {ui.contacto1Valor}
              </div>
            )}
            {ui.contacto2Valor && (
              <div className="rounded-full border border-[#A5C8F7] bg-white px-4 sm:px-5 py-2.5 sm:py-3 text-sm text-[#2B2A55]">
                {ui.contacto2Label}: {ui.contacto2Valor}
              </div>
            )}
          </div>

          <div className="mt-5 sm:mt-6 flex justify-end">
            <button
              className="rounded-full bg-[#6AB9F7] text-[#2B2A55] px-4 sm:px-5 py-2 text-sm font-semibold hover:bg-[#2B2A55] hover:text-white transition cursor-pointer"
              onClick={() => alert('¡Gracias por tu interés!')}
            >
              Manifestar interés
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
