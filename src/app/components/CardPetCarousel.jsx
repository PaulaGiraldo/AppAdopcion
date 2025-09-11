'use client';

import Link from 'next/link';

function firstSrc(imagenes) {
  if (!Array.isArray(imagenes) || imagenes.length === 0) return null;
  const raw = imagenes[0];
  return typeof raw === 'string' ? raw : raw?.src || null;
}

function buildHref(pet, getHref) {
  if (typeof getHref === 'function') return getHref(pet);
  const tipo = (pet.tipo || pet.especie || pet.animal || '').toString().toLowerCase();
  const base = tipo.includes('gat') ? '/gatos' : '/perros';
  return `${base}/${pet.id}`;
}

export default function PetCard({
  pet,
  className = '',
  defaultImage = '/dogframe.svg',
  getHref,
}) {
  const src = firstSrc(pet.imagenes) || defaultImage;
  const href = buildHref(pet, getHref);

  return (
    <Link href={href} prefetch className={['block group', className].join(' ')}>
      <div className="rounded-3xl overflow-hidden aspect-square bg-white shadow-sm">
        <img
          src={src}
          alt={pet.nombre || 'Mascota'}
          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>
      {pet.nombre && (
        <div className="mt-2 text-center text-sm font-medium text-[#2B2A55] truncate">
          {pet.nombre}
        </div>
      )}
    </Link>
  );
}
