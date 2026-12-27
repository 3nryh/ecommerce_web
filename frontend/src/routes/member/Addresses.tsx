import { AddressForm } from '../../features/profile/AddressForm';
import { useProfile, useRefresh } from '../../hooks/useProfile';
import { api } from '../../lib/api';

export function Addresses() {
  const { data } = useProfile();
  const refresh = useRefresh();
  const remove = async (id: string) => {
    await api.profile.addresses[':id'].$delete({ param: { id } });
    await refresh('profile');
  };
  return (
    <div className="space-y-6">
      {data?.addresses?.map((a) => (
        <div key={a.id} className="flex justify-between gap-3 rounded-lg border p-3 text-sm">
          <p>{a.fullName}, {a.line}, {a.city}, {a.state}. {a.phone} {a.isDefault && <b>(default)</b>}</p>
          <button onClick={() => remove(a.id)} className="underline">Delete</button>
        </div>
      ))}
      <AddressForm />
    </div>
  );
}
