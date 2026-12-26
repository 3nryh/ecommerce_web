import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { User, Mail, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { IconInput } from '../../components/ui/IconInput';
import { authClient } from '../../lib/authClient';

export function Register() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    if (!agreed) {
      setLoading(false);
      return setMessage('Please agree to the Terms and Conditions.');
    }
    const { error } = await authClient.signUp.email({
      name: f.name,
      email: f.email,
      password: f.password,
      callbackURL: `${window.location.origin}/verify-email`,
    });
    setLoading(false);
    if (error) return setMessage(error.message ?? 'Sign up failed');
    window.location.assign('/verify-email');
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-14 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-900/5 border border-slate-100 p-8 sm:p-10">
        <div className="mb-8">
          <h2 className="text-2xl font-extrabold text-[#0b1320]">Sign Up</h2>
          <p className="mt-1.5 text-sm text-slate-500 mb-6">
            Create your HBstudio account for faster checkout and order tracking.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <IconInput label="Full Name" name="name" icon={User} placeholder="Your full name" autoComplete="name" />
          <IconInput label="Email" name="email" type="email" icon={Mail} placeholder="you@example.com" autoComplete="email" />
          <IconInput label="Password" name="password" type="password" icon={Lock} placeholder="••••••••" autoComplete="new-password" passwordToggle />
          <div className="flex items-start gap-2">
            <input
              id="terms"
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#e5b93b] focus:ring-[#0b1320] bg-slate-50/50"
            />
            <label htmlFor="terms" className="text-xs text-slate-600 leading-none">
              I agree with the <span className="text-[#b47d11] hover:text-[#0b1320] font-semibold transition-colors underline cursor-pointer">Terms and Conditions</span>
            </label>
          </div>
          <p role="alert" className="text-sm text-red-600">{message}</p>
          <Button type="submit" disabled={!agreed || loading}>
            {!agreed ? 'Agree to Terms to Continue' : loading ? 'Creating…' : 'CREATE ACCOUNT'}
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-sm text-slate-600 text-center">
            Already have an Account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#b47d11] hover:text-[#0b1320] transition-colors underline"
            >
              Log in to Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}