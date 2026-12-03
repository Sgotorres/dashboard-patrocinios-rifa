import React from 'react';
import { formatEditableAmount, parseEditableAmount } from '../../../core/utils/currencyFormatter';

interface Props {
  value: number;
  onValueChange: (val: number) => void;
  placeholder?: string;
  required?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
  'aria-label'?: string;
}

/**
 * Input numérico con formateo automático de miles en vivo para COP (ej: 50.000)
 * manteniendo el estado interno como entero limpio.
 */
export const FormattedMoneyInput: React.FC<Props> = ({
  value,
  onValueChange,
  placeholder,
  required,
  autoFocus,
  disabled,
  className = '',
  id,
  'aria-label': ariaLabel,
}) => {
  const [draft, setDraft] = React.useState<string>(() =>
    value > 0 ? formatEditableAmount(value) : ''
  );
  const [isFocused, setIsFocused] = React.useState(false);

  const displayValue = isFocused
    ? draft
    : value > 0
    ? formatEditableAmount(value)
    : '';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const formatted = formatEditableAmount(raw);
    setDraft(formatted);
    onValueChange(parseEditableAmount(formatted));
  };

  const handleFocus = () => {
    setIsFocused(true);
    setDraft(value > 0 ? formatEditableAmount(value) : '');
  };

  const handleBlur = () => {
    setIsFocused(false);
    setDraft(value > 0 ? formatEditableAmount(value) : '');
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      placeholder={placeholder}
      required={required}
      autoFocus={autoFocus}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`tabular-nums ${className}`}
    />
  );
};
