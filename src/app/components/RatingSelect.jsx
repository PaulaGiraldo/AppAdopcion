'use client';

import React, { useState } from 'react';

const RatingSelector = ({
  pregunta,
  name,
  value = null,
  onChange,
  required = false,
  error = '',
  minLabel = 'Muy bajo',
  maxLabel = 'Muy alto',
  disabled = false
}) => {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-3">
        <label className="text-md text-[#2B2A55] font-medium whitespace-nowrap">
          {pregunta}{required && <span className="text-red-500"> *</span>}
        </label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((num) => (
            <button
              key={num}
              type="button"
              name={name}
              onClick={() => {
                if (!disabled) {
                  onChange({ target: { name, value: num } });
                }
              }}
              onMouseEnter={() => !disabled && setHovered(num)}
              onMouseLeave={() => !disabled && setHovered(null)}
              disabled={disabled}
              className={`w-7 h-7 rounded-full border text-sm font-medium flex items-center justify-center cursor-pointer
                 ${value >= num || (hovered && hovered >= num)
                  ? 'bg-[#6AB9F7] text-white border-[#2B2A55]'
                  : 'bg-white border-[#6AB9F7] text-[#2B2A55]'
                } ${!disabled ? 'hover:bg-[#2B2A55] hover:text-white' : ''} transition`}
            >
              {num}
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-15 text-xs text-gray-500 mt-1 px-1">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
    </div>
  );
};

export default RatingSelector;
