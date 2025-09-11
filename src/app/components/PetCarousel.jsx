'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import PetCard from './CardPetCarousel';


export default function PetRowCarousel({
  pets = [],
  className = '',
  cardsToShow = 4,
  cardWidth = 220,
  gap = 16,
}) {
  const ref = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);


  const viewportWidth = useMemo(() =>
    `min(100%, calc(${cardWidth}px * ${cardsToShow} + ${gap}px * ${cardsToShow - 1}))`,
  [cardWidth, cardsToShow, gap]);

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 0);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  };

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  const pageDx = (cardWidth + gap) * cardsToShow; 
  const scrollByDx = (dx) => ref.current?.scrollBy({ left: dx, behavior: 'smooth' });

  return (
    <div className={['relative mx-auto', className].join(' ')} style={{ width: viewportWidth }}>
      {/* Flecha izq */}
      {canLeft && (
        <button
          aria-label="Anterior"
          onClick={() => scrollByDx(-pageDx)}
          className="hidden md:flex items-center justify-center absolute -left-10 top-1/2 -translate-y-1/2 z-10 w-8 h-8 text-gray-700 cursor-pointer"
        >
          ◀
        </button>
      )}

      <div
        ref={ref}
        className="overflow-x-auto scroll-smooth"
        style={{ width: '100%' }}
      >
        <div
          className="flex snap-x snap-mandatory"
          style={{ gap: `${gap}px` }}
        >
          {pets.map((p) => (
            <div
              key={p.id}
              className="snap-start"
              style={{ width: `${cardWidth}px`, flex: '0 0 auto' }}
            >
              <PetCard pet={p} />
            </div>
          ))}
        </div>
      </div>

      {/* Flecha der */}
      {canRight && (
        <button
          aria-label="Siguiente"
          onClick={() => scrollByDx(pageDx)}
          className="hidden md:flex items-center justify-center absolute -right-10 top-1/2 -translate-y-1/2 z-10 w-8 h-8 text-gray-700 cursor-pointer"
        >
          ▶
        </button>
      )}
    </div>
  );
}
