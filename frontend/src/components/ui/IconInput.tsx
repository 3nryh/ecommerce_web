import type { InputHTMLAttributes } from 'react';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type IconInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: React.ElementType;
  passwordToggle?: boolean;
};

export const IconInput = ({
  label,
  icon: Icon,
  passwordToggle = false,
  ...props
}: IconInputProps) => {
  const [show, setShow] = useState(false);

  return (
    <div className="space-y-1">
      <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <input
          required
          {...props}
          type={passwordToggle ? (show ? 'text' : 'password') : props.type}
          className={`w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-[#0b1320] focus:ring-2 focus:ring-amber-400/25 outline-none transition-all ${
            passwordToggle ? 'pr-10 pl-10' : 'pl-10'
          }`}
        />
        {passwordToggle && (
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy"
            aria-label="Toggle password visibility"
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
};