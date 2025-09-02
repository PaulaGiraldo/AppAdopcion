'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';

export default function GuiaAdopcionPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;

    const overlayId = 'guia-overlay';


    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const siblings = Array.from(document.body.children);
    const prev = siblings.map(el => ({
      el,
      aria: el.getAttribute('aria-hidden'),
      inert: el.hasAttribute('inert'),
    }));
    siblings.forEach(el => {
      if (el.id === overlayId) return;
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('inert', '');
    });

    return () => {
      document.body.style.overflow = prevOverflow;
      prev.forEach(({ el, aria, inert }) => {
        if (aria == null) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', aria);
        if (!inert) el.removeAttribute('inert');
      });
    };
  }, [mounted]);

  if (!mounted) return null;

  const pdfPages = Array.from({ length: 12 }, (_, i) => `/guia_adopcion/P${i + 1}.jpg`);


  return createPortal(
    <div
      id="guia-overlay"
      role="document"
      aria-label="Guía de adopción responsable"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647, 
        backgroundColor: '#f5f5f5',
        overflow: 'auto',
        width: '100vw',
        minHeight: '100vh',
        margin: 0,
        padding: '20px 0',
      }}
    >
      <div
        style={{
          maxWidth: 800,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 0,
          padding: '0 16px',
        }}
      >
        {pdfPages.map((src, idx) => (
          <div
            key={src}
            style={{
              backgroundColor: '#fff',
              borderRadius: 8,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              overflow: 'hidden',
            }}
          >
            <Image
              src={src}
              alt={`Página ${idx + 1} de la guía`}
              width={800}
              height={1120}
              sizes="(max-width: 820px) 100vw, 800px"
              priority={idx === 0}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </div>
        ))}
      </div>
    </div>,
    document.body
  );
}