'use client';

import { useState, useRef } from 'react';

export default function ImageCarousel({ images, onDelete  }) {
  const [current, setCurrent] = useState(0);
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;

    const deltaX = touchStartX.current - touchEndX.current;

    if (deltaX > 50 && current < images.length - 1) {
      setCurrent(current + 1); 
    } else if (deltaX < -50 && current > 0) {
      setCurrent(current - 1);
    }

    touchStartX.current = null;
    touchEndX.current = null;
  };

  return (
    <div
      className="relative w-full max-w-xl mx-auto aspect-video overflow-hidden rounded-lg"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Imagen actual */}
      <img
        src={images[current]}
        alt={`Imagen ${current + 1}`}
        className="w-full h-full object-contain border border-[#DD944A] border-[3px] transition-all duration-500"
      />

      {onDelete && images.length > 0 && (
        <button
          onClick={() => onDelete(current)}
          className="absolute top-2 right-2 bg-gray-400 text-white w-8 h-8 rounded-full text-sm hover:bg-[#DD944A] transition"
        >
          ×
        </button>
      )}

      {/* Flecha izquierda */}
      {current > 0 && (
        <button
          onClick={() => setCurrent(current - 1)}
          className="absolute top-1/2 left-2 -translate-y-1/2 p-2 rounded-full text-white cursor-pointer"
        >
          <span className="text-gray-500 text-3xl">◀</span>
        </button>
      )}

      {/* Flecha derecha */}
      {current < images.length - 1 && (
        <button
          onClick={() => setCurrent(current + 1)}
          className="absolute top-1/2 right-2 -translate-y-1/2 p-2 rounded-full text-white cursor-pointer"
        >
          <span className="text-gray-500 text-3xl">▶</span>
        </button>
      )}

      {/* Dots */}
      <div className="absolute bottom-2 right-4 flex gap-2">
        {images.map((_, i) => (
          <span
            key={i}
            className={`w-2 h-2 rounded-full ${
              i === current ? 'bg-gray-300' : 'bg-gray-500'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
