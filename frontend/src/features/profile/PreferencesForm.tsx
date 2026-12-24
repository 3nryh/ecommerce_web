import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useFacets } from '../../hooks/useProducts';
import { useRefresh } from '../../hooks/useProfile';
import { api } from '../../lib/api';

type Props = { name: string; phone: string; brands: string[]; tags: string[] };

export function PreferencesForm(props: Props) {
  const { data } = useFacets();
  const refresh = useRefresh();
  const [message, setMessage] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const me = await api.me.$patch({ json: { name: String(f.get('name')) } });
    const profile = await api.profile.$patch({
      json: {
        phone: String(f.get('phone')),
        favoriteBrands: f.getAll('brand').map(String),
        favoriteTags: f.getAll('tag').map(String),
      },
    });
    setMessage(me.ok && profile.ok ? 'Saved' : 'Could not save');
    await Promise.all(['me', 'profile', 'for-you'].map(refresh));
  };
  const group = (title: string, field: string, options: string[] = [], chosen: string[]) => (
    <fieldset>
      <legend className="text-sm font-medium">{title}</legend>
      <div className="flex flex-wrap gap-3 text-sm">
        {options.map((o) => (
          <label key={o} className="flex gap-1">
            <input type="checkbox" name={field} value={o} defaultChecked={chosen.includes(o)} /> {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <form onSubmit={submit} className="max-w-md space-y-4">
      <Input label="Name" name="name" defaultValue={props.name} minLength={2} />
      <Input label="Phone" name="phone" defaultValue={props.phone} required={false} />
      {group('Favorite brands', 'brand', data?.brands, props.brands)}
      {group('Favorite styles', 'tag', data?.tags, props.tags)}
      <p role="status" className="text-sm">{message}</p>
      <Button>Save</Button>
    </form>
  );
}
