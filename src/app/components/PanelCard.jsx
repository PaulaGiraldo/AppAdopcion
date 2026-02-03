'use client';

import Image from 'next/image';
import Link from 'next/link';

/**
 * Componente de tarjeta panel reutilizable (animales, fundaciones, usuarios).
 *
 * Props:
 * - imageSrc: string (requerido)
 * - title: string (requerido)
 * - titleHref?: string  -> si viene, el nombre es <Link>; si no, usa onTitleClick
 * - onTitleClick?: () => void
 * - imageHref?: string  -> si viene, la imagen es <Link>; si no, usa onImageClick
 * - onImageClick?: () => void
 * - pillText: string (requerido)   -> "Estado: …"
 * - pillHref: string (requerido)   -> destino del pill
 * - metaLeft?: string              -> chip inferior izq (p.ej. "Publicación: 12/06/2025")
 * - metaRight?: string             -> chip inferior der (p.ej. "Publicación: urgente")
 * - highlightRight?: boolean       -> pinta chip derecho oscuro (para “urgente”)
 * - className?: string
 * - unoptimizedImage?: boolean     -> true si aún no configuras next/image remotos
 */
export default function PanelCard({
  imageSrc,
  title,
  titleHref,
  onTitleClick,
  imageHref,
  onImageClick,
  pillText,
  pillHref,
  metaLeft,
  metaRight,
  highlightRight = false,
  className = '',
  pillClassName = '', 
  unoptimizedImage = true,
}) {
  const Wrap = [
    'bg-white rounded-[24px] p-4 md:p-5',
    'border-2 border-[#2B2A55]',
    className,
  ].join(' ');

  const Title = titleHref ? (
    <Link
      href={titleHref}
      className="text-2xl md:text-[28px] font-semibold text-[#2B2A55] leading-tight cursor-pointer truncate"
      title={title}
    >
      {title}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onTitleClick}
      className="text-left text-2xl md:text-[28px] font-semibold text-[#2B2A55] leading-tight cursor-pointer truncate"
      title={title}
    >
      {title}
    </button>
  );

  const Img = (
    <Image
      src={imageSrc || '/imagen.png'}
      alt={title || 'Elemento'}
      width={200}
      height={120}
      className="w-full h-[120px] object-cover"
      {...(unoptimizedImage ? { unoptimized: true } : {})}
    />
  );

  return (
    <article className={Wrap}>
      {/* Grid principal: imagen / info */}
      <div className="grid grid-cols-1 sm:grid-cols-[200px,1fr] gap-4 items-start">
        {/* Imagen */}
        {imageHref ? (
          <Link
            href={imageHref}
            className="rounded-2xl overflow-hidden border border-black/10 focus:outline-none focus:ring-2 focus:ring-[#6AB9F7] w-full"
            title={title}
          >
            {Img}
          </Link>
        ) : (
          <button
            type="button"
            onClick={onImageClick}
            className="rounded-2xl overflow-hidden border border-black/10 focus:outline-none focus:ring-2 focus:ring-[#6AB9F7] w-full cursor-pointer"
            title={title}
          >
            {Img}
          </button>
        )}

        {/* Nombre + pill */}
        <div className="min-w-0 overflow-hidden">
          {Title}

          <div className="mt-3">
            <Link
              href={pillHref}
              className="inline-block px-5 py-2 rounded-full bg-[#FFE68E] text-[#2B2A55] font-semibold text-sm hover:brightness-95 transition"
            >
              {pillText}
            </Link>
          </div>
        </div>

        {/* Fila inferior para mascotas */}
        {(metaLeft || metaRight) && (
          <div className="sm:col-span-2 mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {metaLeft && (
              <span className="inline-block text-center px-4 py-2 rounded-full bg-white border border-[#2B2A55] text-[#2B2A55] text-sm">
                {metaLeft}
              </span>
            )}
            {metaRight && (
              <span
                className={[
                  'inline-block text-center px-4 py-2 rounded-full text-sm',
                  highlightRight
                    ? 'bg-[#2B2A55] text-white'
                    : 'bg-white border border-[#2B2A55] text-[#2B2A55]',
                ].join(' ')}
              >
                {metaRight}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
