'use client';

import React, { useState, useRef, useCallback } from 'react';

const FloatingLabelSelect = ({
    label,
    name,
    value,
    onChange,
    options = [],
    required = false,
    error = '',
}) => {
    const [isFocused, setIsFocused] = useState(false);
    const selectRef = useRef(null);

    const handleFocus = useCallback(() => setIsFocused(true), []);
    const handleBlur = useCallback(() => setIsFocused(false), []);
    const handleLabelClick = useCallback(() => {
        selectRef.current?.focus();
    }, []);

    return (
        <div className="relative mt-6 cursor-pointer">
            <svg
                className=" absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
            >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>

            <label
                onClick={handleLabelClick}
                className={`absolute left-4 transition-all duration-200 bg-[#fdfdfd] px-1 
          ${isFocused || value ? '-top-2.5 text-xs text-blue-500' : 'top-2.5 text-gray-400'}
        `}
            >
                {label}{required && ' *'}
            </label>

            <select
                ref={selectRef}
                name={name}
                value={value}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onChange={onChange}
                className={`w-full px-4 py-2 border rounded-full appearance-none focus:outline-none
    ${error ? 'border-red-500 ring-2 ring-red-300' : 'border-[#6AB9F7] focus:ring-2 focus:ring-blue-400 hover:ring-2 hover:ring-[#6AB9F7]'}
  `}
            >
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>


            {error && <p className="text-sm text-red-500 mt-1 px-2">{error}</p>}
        </div>
    );
};

export default FloatingLabelSelect;
