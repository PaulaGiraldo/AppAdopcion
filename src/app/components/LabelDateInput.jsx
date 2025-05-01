import React, { useRef, useState, useEffect } from 'react';

const LabelDateInput = ({ 
  label, 
  name, 
  value, 
  onChange, 
  required = true
}) => {
  const inputRef = useRef(null);
  const [inputValue, setInputValue] = useState('');

  const calculateDateLimits = () => {
    const today = new Date();
    const minDate = new Date(today);
    minDate.setFullYear(today.getFullYear() - 70);
    
    const maxDate = new Date(today);
    maxDate.setFullYear(today.getFullYear() - 18);
    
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
    
    if (selectedValue) {
      const selectedDate = new Date(selectedValue);
      onChange({
        target: {
          name,
          value: selectedDate
        }
      });
    } else {
      onChange({
        target: {
          name,
          value: null
        }
      });
    }
  };

  return (
    <div className="relative mt-6">
      <label
        className="absolute -top-2.5 left-4 text-xs bg-[#fdfdfd] px-1 text-blue-500 pointer-events-none"
        onClick={() => inputRef.current.focus()}
      >
        {label}
      </label>
      
      <input
        ref={inputRef}
        type="date"
        name={name}
        value={inputValue}
        onChange={handleChange}
        min={formatDate(minDate)}
        max={formatDate(maxDate)}
        className="w-full px-4 py-2 border border-[#6AB9F7] rounded-full focus:outline-none focus:ring-2 focus:ring-blue-400 hover:ring-2 hover:ring-[#2B2A55] transition"
        required={required}
      />
      
    </div>
  );
};

export default LabelDateInput;