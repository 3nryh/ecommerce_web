import type { FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useRefresh } from '../../hooks/useProfile';
import { api } from '../../lib/api';

export function AddressForm() {
  const refresh = useRefresh();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const res = await api.profile.addresses.$post({
      json: { fullName: f.fullName, phone: f.phone, line: f.line, city: f.city, state: f.state, isDefault: f.isDefault === 'on' },
    });
    if (res.ok) form.reset();
    await refresh('profile');
  };
  return (
    <form onSubmit={submit} className="max-w-md space-y-3">
      <Input label="Full name" name="fullName" minLength={2} />
      <Input label="Phone" name="phone" type="tel" minLength={7} />
      <Input label="Address" name="line" minLength={2} />
      <Input label="City" name="city" minLength={2} />
      <Input label="State" name="state" minLength={2} />
      <label className="flex gap-2 text-sm"><input type="checkbox" name="isDefault" /> Use as default</label>
      <Button>Save address</Button>
    </form>
  );
}
