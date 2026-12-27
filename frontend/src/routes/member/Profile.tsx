import { Spinner } from '../../components/ui/Spinner';
import { PreferencesForm } from '../../features/profile/PreferencesForm';
import { useMe } from '../../hooks/useMe';
import { useProfile } from '../../hooks/useProfile';

export function Profile() {
  const { data: me } = useMe();
  const { data } = useProfile();
  if (!me || !data) return <Spinner />;
  return <PreferencesForm name={me.name ?? ''} phone={data.phone} brands={data.favoriteBrands} tags={data.favoriteTags} />;
}
