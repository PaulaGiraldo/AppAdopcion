import React, { useState, useRef, useCallback } from 'react';

const FloatingLabelInput = React.memo(({ 
  label, 
  name, 
  type = 'text', 
  value, 
  onChange, 
  required = true 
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
      <input
        ref={inputRef}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className="w-full px-4 py-2 border border-[#6AB9F7] rounded-full focus:outline-none focus:ring-2 focus:ring-blue-400 hover:ring-2 hover:ring-[#2B2A55] transition"
        required={required}
      />
      <label
        className={`absolute left-4 transition-all duration-200 pointer-events-none ${
          isFocused || value
            ? '-top-2.5 text-xs bg-[#fdfdfd] px-1 text-blue-500'
            : 'top-2.5 text-gray-400'
        }`}
        onClick={handleLabelClick}
      >
        {label}
      </label>
    </div>
  );
});

export default FloatingLabelInput;