import React, { useRef, useState, useEffect } from 'react';

const LabelDateInput = ({
  label,
  name,
  value,
  onChange,
  required = false,
  error = '',
  disabled = false,
    minAge = 0,
  maxAge = 100,
  bgcolor,
}) => {
  const inputRef = useRef(null);
  const [inputValue, setInputValue] = useState('');

  const calculateDateLimits = () => {
    const today = new Date();
    const minDate = new Date(today);
    minDate.setFullYear(today.getFullYear() - maxAge);

    const maxDate = new Date(today);
    maxDate.setFullYear(today.getFullYear() - minAge);

    return { minDate, maxDate };
  };

  const { minDate, maxDate } = calculateDateLimits();

  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  };

  useEffect(() => {
    setInputValue(formatDate(value));
  }, [value]);

  const handleChange = (e) => {
    const selectedValue = e.target.value;
    setInputValue(selectedValue);
    const selectedDate = selectedValue ? new Date(selectedValue) : null;
    onChange({
      target: {
        name,
        value: selectedDate
      }
    });

  };

  return (
    <div className="relative mt-6">
      <label
        className="absolute -top-2.5 left-4 text-xs px-1 text-[#2B2A55] pointer-events-none"
        style={{ backgroundColor: bgcolor || '#fdfdfd' }}
        onClick={() => inputRef.current.focus()}
      >
        {label}{required && ' *'}
      </label>

      <input
        ref={inputRef}
        type="date"
        name={name}
        value={inputValue}
        onChange={handleChange}
        min={formatDate(minDate)}
        max={formatDate(maxDate)}
        required={required}
        disabled={disabled}
        className={`w-full px-4 py-2 border rounded-full transition focus:outline-none cursor-pointer
          ${error ? 'border-red-500 ring-2 ring-red-300' : 'border-[#2B2A55] focus:ring-2 focus:ring-[#2B2A55] hover:ring-2 hover:ring-[#2B2A55]'}`}
      />
      {error && (
        <p className="text-sm text-red-500 mt-1 px-2">{error}</p>
      )}
    </div>
  );
};

export default LabelDateInput;