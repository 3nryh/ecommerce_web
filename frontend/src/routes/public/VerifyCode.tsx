import { Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function VerifyCode() {
  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-14 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-900/5 border border-slate-100 p-8 sm:p-10">
        <div className="mb-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e5b93b]/20 text-[#0b1320] mx-auto mb-4">
            <Mail className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-[#0b1320]">Verify Code</h2>
          <p className="mt-1.5 text-sm text-slate-500 mb-6">
            We sent a verification link to your email. Open your inbox and click the link to continue.
          </p>
        </div>

        <div className="space-y-3">
          <Button onClick={() => window.location.assign('/login')}>CONFIRM</Button>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-600">
            Didn't receive it?{' '}
            <button
              onClick={() => window.location.assign('/resend-verification')}
              className="font-bold text-[#0b1320] hover:text-[#e5b93b] underline"
            >
              Resend Code
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}