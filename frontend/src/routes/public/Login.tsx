import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authClient } from '../../lib/authClient';

export function Login() {
  const [message, setMessage] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const { error } = await authClient.signIn.email({ email: f.email, password: f.password });
    if (error) return setMessage(error.message ?? 'Login failed');
    window.location.assign('/products');
  };
  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 py-8">
      <h1 className="text-2xl font-bold">Log in</h1>
      <Input label="Email" name="email" type="email" />
      <Input label="Password" name="password" type="password" />
      <p role="alert" className="text-sm text-red-600">{message}</p>
      <Button>Log in</Button>
      <div className="flex justify-between text-sm underline">
        <Link to="/register">Create account</Link>
        <Link to="/forgot-password">Forgot password?</Link>
      </div>
    </form>
  );
}
