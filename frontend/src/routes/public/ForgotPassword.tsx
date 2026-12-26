import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authClient } from '../../lib/authClient';

export function ForgotPassword() {
  const [message, setMessage] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get('email'));
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setMessage(error ? (error.message ?? 'Request failed') : 'If that account exists, a reset link was sent.');
  };
  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-2xl shadow-lg shadow-slate-900/5 p-8 sm:p-10">
        <div className="text-center mb-8">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-xs font-black text-navy mb-3 mx-auto">HB</span>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#b4860b] mb-2">Account Recovery</p>
          <h2 className="text-2xl font-black text-[#0b1320]">Forgot Password</h2>
          <p className="mt-2 text-sm text-slate-500">Enter your email address and we'll send you a link to reset your password.</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Input label="Email" name="email" type="email" placeholder="you@example.com" autoComplete="email" />
          </div>
          <p role="status" className="text-sm text-slate-500">{message}</p>
          <Button type="submit">Send reset link</Button>
          <p className="mt-6 text-center text-sm text-slate-600">
            <Link to="/login" className="font-semibold text-[#0b1320] hover:text-[#b4860b]">← Back to Log in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}