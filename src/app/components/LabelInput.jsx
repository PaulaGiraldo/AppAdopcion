import React, { useState, useRef, useCallback } from 'react';

const FloatingLabelInput = React.memo(({
  label,
  name,
  type = 'text',
  value,
  onChange,
  required = false,
  error = '',
  bgcolor,
  disabled  = false
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef(null);

  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => {
    if (!value) setIsFocused(false);
  }, [value]);

  const handleLabelClick = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="relative mt-6">
      <label
        htmlFor={name}
        className={`absolute left-4 transition-all duration-200 pointer-events-none ${isFocused || value
          ? '-top-2.5 text-xs px-1 text-[#2B2A55]'
          : 'top-2.5 text-gray-700'
          }`}
          style={{ backgroundColor: bgcolor || '#fdfdfd' }}
        onClick={handleLabelClick}
      >
        {label}{required && ' *'}
      </label>
      <input
        id={name}
        ref={inputRef}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        required={required}
        disabled={disabled}
        className={`w-full px-4 py-2 border rounded-full transition focus:outline-none
          ${error ? 'border-red-500 ring-2 ring-red-300' : 'border-[#2B2A55] focus:ring-2 focus:ring-[#2B2A55] hover:ring-2 hover:ring-[#2B2A55]'}`}
      />
      {error && (
        <p className="text-sm text-red-500 mt-1 px-2">{error}</p>
      )}

    </div>
  );
});

export default FloatingLabelInput;