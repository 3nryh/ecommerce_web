import type { InputHTMLAttributes } from 'react';

export const Input = ({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <label className="block text-sm font-medium">
    {label}
    <input required {...props} className="mt-1 w-full rounded-lg border px-3 py-2 font-normal" />
  </label>
);
