import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authClient } from '../../lib/authClient';

export function Login() {
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const { error } = await authClient.signIn.email({ email: f.email, password: f.password });
    if (error) return setMessage(error.message ?? 'Login failed');
    window.location.assign('/products');
  };
  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-2xl shadow-lg shadow-slate-900/5 p-8 sm:p-10">
        <div className="text-center mb-8">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-xs font-black text-navy mb-3 mx-auto">HB</span>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#b4860b] mb-2">Welcome Back</p>
          <h2 className="text-2xl font-black text-[#0b1320]">Sign in to HBstudio</h2>
          <p className="mt-2 text-sm text-slate-500">Sign in to track your orders, manage saved items, and check out faster.</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Input label="Email" name="email" type="email" placeholder="you@example.com" autoComplete="email" />
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                autoComplete="current-password"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-9 mt-1 text-slate-400 hover:text-navy"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Link to="/forgot-password" className="text-xs font-medium text-slate-600 hover:text-[#0b1320] whitespace-nowrap">
              Forgot password?
            </Link>
          </div>
          <p role="alert" className="text-sm text-red-600">{message}</p>
          <Button type="submit">Log in</Button>
          <p className="mt-6 text-center text-sm text-slate-600">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-[#0b1320] hover:text-[#b4860b]">Create one</Link>
          </p>
        </form>
      </div>
    </div>
  );
}