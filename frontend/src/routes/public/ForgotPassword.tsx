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
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 py-8">
      <h1 className="text-2xl font-bold">Forgot password</h1>
      <Input label="Email" name="email" type="email" />
      <p role="status" className="text-sm">{message}</p>
      <Button>Send reset link</Button>
    </form>
  );
}
