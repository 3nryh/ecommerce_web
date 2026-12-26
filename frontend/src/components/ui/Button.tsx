import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  onClick?: () => void;
};

export const Button = ({ onClick, className, children, ...props }: ButtonProps) => (
  <button
    onClick={onClick}
    {...props}
    className={`w-full py-3.5 rounded-full bg-[#e5b93b] hover:bg-[#d4a72c] text-[#0b1320] text-xs font-extrabold tracking-widest uppercase shadow-sm transition-all disabled:opacity-50 disabled:pointer-events-none ${className ?? ''}`}
  >
    {children}
  </button>
);