import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authClient } from '../../lib/authClient';

export function ResetPassword() {
  const [message, setMessage] = useState('');
  const token = new URLSearchParams(window.location.search).get('token');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const newPassword = String(new FormData(e.currentTarget).get('password'));
    const { error } = await authClient.resetPassword({ newPassword, token: token! });
    setMessage(error ? (error.message ?? 'Reset failed') : 'Password changed. You can log in now.');
  };
  if (!token) return <p>This reset link is invalid or has expired.</p>;
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 py-8">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      <Input label="New password" name="password" type="password" minLength={8} />
      <p role="status" className="text-sm">{message}</p>
      <Button>Save password</Button>
    </form>
  );
}
