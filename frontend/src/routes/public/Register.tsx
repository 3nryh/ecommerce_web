import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authClient } from '../../lib/authClient';

export function Register() {
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const { error } = await authClient.signUp.email({
      name: f.name,
      email: f.email,
      password: f.password,
      callbackURL: `${window.location.origin}/verify-email`,
    });
    setMessage(error ? (error.message ?? 'Sign up failed') : 'Check your email to verify your account.');
  };
  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-2xl shadow-lg shadow-slate-900/5 p-8 sm:p-10">
        <div className="text-center mb-8">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-xs font-black text-navy mb-3 mx-auto">HB</span>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#b4860b] mb-2">Join HBstudio</p>
          <h2 className="text-2xl font-black text-[#0b1320]">Create your account</h2>
          <p className="mt-2 text-sm text-slate-500">Create your HBstudio account for faster checkout and nationwide order tracking.</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Input label="Full Name" name="name" placeholder="Your full name" autoComplete="name" />
          </div>
          <div>
            <Input label="Email" name="email" type="email" placeholder="you@example.com" autoComplete="email" />
          </div>
          <div className="relative">
            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="new-password"
              minLength={8}
              className="pr-10"
            />
            <p className="mt-1 text-[11px] text-slate-500">Must be at least 8 characters.</p>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-9 mt-1 text-slate-400 hover:text-navy"
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p role="status" className="text-sm text-slate-500">{message}</p>
          <Button type="submit">Register</Button>
          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#0b1320] hover:text-[#b4860b]">Log in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}