'use client';

import React, { useState, useRef, useCallback } from 'react';

const FloatingLabelSelect = ({
    label,
    name,
    value = '',
    onChange,
    options = [],
    required = false,
    error = '',
    bgcolor,
    disabled = false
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
            <div className=" absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg
                    className="w-4 h-4 text-gray-700"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
            </div>

            <label
                onClick={handleLabelClick}
                style={{ backgroundColor: bgcolor || '#fdfdfd' }}
                className={`absolute left-4 transition-all duration-200 px-1 
          ${isFocused || value ? '-top-2.5 text-xs text-[#2B2A55]' : 'top-2.5 text-gray-700'}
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
                disabled={disabled}
                className={`w-full px-4 py-2 border rounded-full appearance-none focus:outline-none
    ${error ? 'border-red-500 ring-2 ring-red-300' : 'border-[#2B2A55] focus:ring-2 focus:ring-[#2B2A55] hover:ring-2 hover:ring-[#2B2A55]'}
  `}
            >
                <option value="" disabled hidden></option>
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
