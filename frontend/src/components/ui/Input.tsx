import type { InputHTMLAttributes } from 'react';

export const Input = ({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <label className="block text-sm font-semibold text-slate-700">
    {label}
    <input
      required
      {...props}
      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-[#0b1320] focus:ring-2 focus:ring-amber-400/30 outline-none transition-colors"
    />
  </label>
);