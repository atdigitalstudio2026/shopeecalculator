import React from 'react';

interface CurrencyInputProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  className?: string;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  id,
  value,
  onChange,
  placeholder = '0',
  prefix = 'Rp',
  suffix,
  min = 0,
  max = 1000000000,
  disabled = false,
  className = '',
}) => {
  const formatted =
    value === 0 ? '' : Math.round(value).toLocaleString('id-ID');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawDigits = e.target.value.replace(/[^\d]/g, '');
    if (rawDigits === '') {
      onChange(0);
      return;
    }
    const parsed = parseInt(rawDigits, 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      onChange(clamped);
    }
  };

  return (
    <div
      className={`relative flex items-center rounded-lg border border-slate-200 bg-white transition-colors focus-within:border-[#EE4D2D] focus-within:ring-2 focus-within:ring-orange-100 ${
        disabled ? 'bg-slate-50 opacity-60' : ''
      } ${className}`}
    >
      {prefix && (
        <span className="pl-3 pr-1.5 text-sm font-medium text-slate-400 select-none">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="text"
        inputMode="numeric"
        value={formatted}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`w-full py-2.5 text-sm font-mono tabular-nums font-medium text-slate-900 bg-transparent outline-none placeholder:text-slate-300 ${
          prefix ? 'pl-0' : 'pl-3'
        } ${suffix ? 'pr-2' : 'pr-3'}`}
      />
      {suffix && (
        <span className="pr-3 pl-1 text-xs font-medium text-slate-400 select-none whitespace-nowrap">
          {suffix}
        </span>
      )}
    </div>
  );
};
