'use client';

export default function FavoriteHeart({
  active = false,
  onToggle,
  className = '',
  size = 22,
  activeColor = '#E0677A',
  inactiveColor = '#2B2A55',
}) {
  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle?.();
    }
  };

  return (
    <button
      type="button"
      aria-label={active ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      aria-pressed={active}
      onClick={onToggle}
      onKeyDown={handleKey}
      className={[
        'inline-flex items-center justify-center',
        'w-8 h-8 p-1.5 rounded-full bg-white/90 hover:bg-white shadow',
        'transition focus:outline-none focus:ring-2 focus:ring-[#6AB9F7] cursor-pointer',
        className,
      ].join(' ')}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        role="img"
      >
        {active ? (
          <path
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.622 1.03-4.312 2.538-.69-1.508-2.377-2.538-4.313-2.538C5.1 3.75 3 5.765 3 8.25c0 7.22 9 11.25 9 11.25s9-4.03 9-11.25z"
            fill={activeColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.622 1.03-4.312 2.538-.69-1.508-2.377-2.538-4.313-2.538C5.1 3.75 3 5.765 3 8.25c0 7.22 9 11.25 9 11.25s9-4.03 9-11.25z"
            fill="none"
            stroke={inactiveColor}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </button>
  );
}
