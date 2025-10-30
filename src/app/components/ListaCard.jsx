'use client';

import ImageCarousel from '@/app/components/ImageCarousel';
import FavoriteHeart from './FavoriteButton';

export default function AnimalCard({
  pet,                       
  isFavorite = false,
  onToggleFavorite,
  onOpen,
  urgentThreshold = 70,      
  forceUrgent,               
  className = '',
}) {
  const images = Array.isArray(pet.imagenes) ? pet.imagenes : [];
  const urgent = typeof forceUrgent === 'boolean'
    ? forceUrgent
    : ((pet.urgencia ?? 0) >= urgentThreshold);

  const isSick = pet.condicion && pet.condicion.toLowerCase?.() !== 'sano';

  const wrapCls = [
    'rounded-2xl border border-[#DD944A] p-2 shadow-sm hover:shadow-md transition flex flex-col gap-2',
    urgent ? 'bg-[#DD944A] text-white' : 'bg-white text-[#2B2A55]',
    className,
  ].join(' ');

  const chipTextCls = urgent ? 'text-white/90' : 'text-[#2B2A55]/70';

  return (
    <div className={wrapCls}>
      {/* Header: nombre + corazón */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-semibold truncate">{pet.nombre || 'Sin nombre'}</h3>
        <FavoriteHeart
          active={isFavorite}
          onToggle={onToggleFavorite}
          className={urgent ? 'bg-white/90' : undefined}
        />
      </div>

      {/* Carrusel (alto fijo para cards uniformes) */}
      <div className="relative rounded-xl overflow-hidden">
        <div className="h-[150px] sm:h-[160px] md:h-[170px]" >
          <ImageCarousel images={images} disabled onDelete={null} />
          <button onClick={onOpen} className="absolute inset-y-0 left-14 right-14 z-10 cursor-pointer" aria-label="Abrir ficha" />
        </div>
      </div>

      {/* Vista de condición y urgencia para desarrollo} 
      <div className={`flex items-center justify-between px-1 text-xs ${chipTextCls}`}>
        <span>Urgencia: {pet.urgencia ?? 0}</span>
        {isSick && <span>Condición médica</span>}
      </div>
        */}
    </div>
  );
}