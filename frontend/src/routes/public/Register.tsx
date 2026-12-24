import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { authClient } from '../../lib/authClient';

export function Register() {
  const [message, setMessage] = useState('');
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
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 py-8">
      <h1 className="text-2xl font-bold">Create account</h1>
      <Input label="Name" name="name" minLength={2} />
      <Input label="Email" name="email" type="email" />
      <Input label="Password" name="password" type="password" minLength={8} />
      <p role="status" className="text-sm">{message}</p>
      <Button>Register</Button>
    </form>
  );
}
