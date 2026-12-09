import type { KeyboardEvent, Ref } from 'react';
import { plural } from '../model/text';
import { Icon } from './Icon';

interface SearchFieldProps {
  ref?: Ref<HTMLInputElement>;
  value: string;
  label: string;
  placeholder: string;
  count: number;
  onChange: (value: string) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

export function SearchField({
  ref,
  value,
  label,
  placeholder,
  count,
  onChange,
  onKeyDown,
}: SearchFieldProps) {
  return (
    <label className="search">
      <Icon name="search" />
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={label}
      />
      <span className="count">{plural(count, 'card')}</span>
    </label>
  );
}
