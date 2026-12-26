import type { ButtonHTMLAttributes } from 'react';

export const Button = (props: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    {...props}
    className="w-full rounded-xl bg-[#e5b93b] px-4 py-3 font-semibold text-[#0b1320] hover:bg-[#d4a72c] transition-all duration-200 shadow-sm disabled:opacity-50 disabled:pointer-events-none"
  />
);