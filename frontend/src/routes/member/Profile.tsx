import { useEffect, useState } from 'react';
import { authClient } from '../../lib/authClient';
import { useMe } from '../../hooks/useMe';
import { useProfile, useRefresh } from '../../hooks/useProfile';
import { api } from '../../lib/api';
import { Eye, EyeOff } from 'lucide-react';
import { Spinner } from '../../components/ui/Spinner';

const STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'];

export function Profile() {
  const { data: me } = useMe();
  const { data: profile } = useProfile();
  const refresh = useRefresh();
  const [name, setName] = useState(me?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const [addr, setAddr] = useState({ label: 'Home', fullName: '', phone: '', line: '', city: '', state: 'Lagos' });
  const [addrMsg, setAddrMsg] = useState<string | null>(null);

  const [cards, setCards] = useState<{ id: string; brand: string; last4: string; name: string; expiry: string; isDefault: boolean }[]>([]);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsMsg, setCardsMsg] = useState<string | null>(null);
  const [showCardForm, setShowCardForm] = useState(false);
  const [cardForm, setCardForm] = useState({ name: '', number: '', expiry: '', cvv: '' });
  const [cp, setCp] = useState({ current: '', next: '', confirm: '' });
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [cpMsg, setCpMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    setCardsLoading(true);
    api.account.cards.$get().then(async (res) => {
      if (cancelled) return;
      if (res.ok) {
        const data = await res.json();
        setCards(data.map((c) => ({ id: c.id, brand: c.brand, last4: c.last4, name: c.holderName, expiry: c.expiry, isDefault: !!c.isDefault })));
      }
    }).finally(() => { if (!cancelled) setCardsLoading(false); });
    return () => { cancelled = true; };
  }, [me]);

  if (!me) return <Spinner />;

  const savePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await api.me.$patch({ json: { name } });
      await api.profile.$patch({ json: { phone, favoriteBrands: profile?.favoriteBrands ?? [], favoriteTags: profile?.favoriteTags ?? [] } });
      refresh('me'); refresh('profile');
      setMsg('Saved');
    } catch {
      setMsg('Could not save');
    } finally { setSaving(false); }
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddrMsg(null);
    try {
      await api.profile.addresses.$post({ json: { ...addr, isDefault: !(profile?.addresses?.length) } });
      refresh('profile');
      setAddr({ label: 'Home', fullName: '', phone: '', line: '', city: '', state: 'Lagos' });
    } catch { setAddrMsg('Failed to add address'); }
  };

  const removeAddress = async (id: string) => {
    await api.profile.addresses[':id'].$delete({ param: { id } });
    refresh('profile');
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setCpMsg(null);
    if (cp.next !== cp.confirm) { setCpMsg('Passwords do not match'); return; }
    try {
      await authClient.changePassword({ currentPassword: cp.current, newPassword: cp.next });
      setCpMsg('Password updated');
      setCp({ current: '', next: '', confirm: '' });
    } catch { setCpMsg('Could not update password'); }
  };

  return (
    <div>
      <section className="bg-[#0b1320] py-10 w-full">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-[#b4860b]">ACCOUNT SETTINGS</p>
          <h1 className="mt-1 text-3xl font-black text-white">My Profile</h1>
        </div>
      </section>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 bg-white">
          <h2 className="text-lg font-bold text-[#0b1320] mb-4">Personal Information</h2>
          <form onSubmit={savePersonal} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#0b1320]">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 p-2 sm:p-3" />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0b1320]">Phone Number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+234..." className="mt-1 w-full rounded-xl border border-slate-200 p-2 sm:p-3" />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0b1320]">Email Address</label>
              <input value={me.email} disabled className="mt-1 w-full rounded-xl border border-slate-200 p-2 sm:p-3 bg-slate-50" />
            </div>
            <button disabled={saving} className="w-full sm:w-auto rounded-xl bg-[#e5b93b] px-6 py-3 sm:px-8 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] disabled:opacity-50 min-h-[44px]">
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
            {msg && <p className="text-sm text-slate-600">{msg}</p>}
          </form>
        </div>

        <div className="rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 bg-white">
          <h2 className="text-lg font-bold text-[#0b1320] mb-4">Billing & Delivery Addresses</h2>
          <div className="space-y-3 mb-6">
            {(profile?.addresses ?? []).map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 p-4 sm:p-5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#0b1320]">{a.fullName} {a.isDefault && <span className="text-xs text-emerald-600">(Default)</span>}</p>
                  <p className="text-sm text-slate-600">{a.line}, {a.city}, {a.state}</p>
                  <p className="text-sm text-slate-600">{a.phone}</p>
                </div>
                <button onClick={() => removeAddress(a.id)} className="text-red-600 text-sm underline">Delete</button>
              </div>
            ))}
          </div>
          <form onSubmit={addAddress} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input placeholder="Label (Home/Office)" value={addr.label} onChange={(e) => setAddr({ ...addr, label: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3" />
              <input placeholder="Recipient Name" value={addr.fullName} onChange={(e) => setAddr({ ...addr, fullName: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3" required />
              <input placeholder="Phone" value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3" required />
              <input placeholder="Street Address" value={addr.line} onChange={(e) => setAddr({ ...addr, line: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3" required />
              <input placeholder="City" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3" required />
              <select value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3">
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <button className="w-full sm:w-auto rounded-xl bg-[#e5b93b] px-6 py-3 sm:px-8 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]">Add Address</button>
            {addrMsg && <p className="text-sm text-red-600">{addrMsg}</p>}
          </form>
        </div>

        <div className="rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 bg-white">
          <h2 className="text-lg font-bold text-[#0b1320] mb-2">Saved Payment Cards (Optional)</h2>
          <p className="text-sm text-slate-600 mb-4">Optional — save a debit card for quick reference, or pay directly at checkout via Paystack (Card, Bank Transfer, or USSD).</p>
          {!showCardForm ? (
            <button onClick={() => setShowCardForm(true)} className="w-full sm:w-auto rounded-xl bg-[#e5b93b] px-6 py-3 sm:px-8 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]">+ Add Debit Card</button>
          ) : (
            <form onSubmit={async (e) => {
              e.preventDefault();
              setCardsMsg(null);
              const digits = cardForm.number.replace(/\s/g, '');
              const last4 = digits.slice(-4);
              const brand = digits.startsWith('4') ? 'Visa' : digits.startsWith('5') ? 'Mastercard' : 'Verve';
              try {
                const res = await api.account.cards.$post({ json: { holderName: cardForm.name, brand, last4, expiry: cardForm.expiry, isDefault: cards.length === 0 } });
                if (!res.ok) throw new Error();
                const created = await res.json();
                setCards((prev) => [...prev, { id: created.id, brand, last4, name: created.holderName, expiry: created.expiry, isDefault: !!created.isDefault }]);
                setCardForm({ name: '', number: '', expiry: '', cvv: '' });
                setShowCardForm(false);
                setCardsMsg('Card saved');
              } catch { setCardsMsg('Could not save card'); }
            }} className="space-y-3">
              <input placeholder="Cardholder Name" value={cardForm.name} onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2 sm:p-3" required />
              <input placeholder="Card Number" value={cardForm.number} onChange={(e) => setCardForm({ ...cardForm, number: e.target.value })} className="w-full rounded-xl border border-slate-200 p-2 sm:p-3" required />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input placeholder="Expiry MM/YY" value={cardForm.expiry} onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3" required />
                <input placeholder="CVV" type="password" value={cardForm.cvv} onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })} className="rounded-xl border border-slate-200 p-2 sm:p-3" required />
              </div>
              <button className="w-full rounded-xl bg-[#e5b93b] px-6 py-3 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]">Save Card</button>
            </form>
          )}
          {cardsLoading && <p className="text-sm text-slate-500 mb-3">Loading cards…</p>}
          {!cardsLoading && cards.length === 0 && (
            <p className="text-sm text-slate-500 mb-3">No saved cards yet.</p>
          )}
          {cardsMsg && <p className="text-sm text-emerald-600 mb-3">{cardsMsg}</p>}
          <div className="mt-4 space-y-2">
            {cards.map((c, i) => (
              <div key={c.id} className="bg-[#0b1320] text-white rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold">{c.brand} •••• {c.last4} {c.isDefault && <span className="text-xs text-[#e5b93b]">(Default)</span>}</p>
                  <p className="text-xs text-slate-300">{c.name} · {c.expiry}</p>
                </div>
                <button onClick={async () => {
                  try {
                    await api.account.cards[':id'].$delete({ param: { id: c.id } });
                    setCards(cards.filter((_, j) => j !== i));
                  } catch { setCardsMsg('Could not remove card'); }
                }} className="text-red-400 text-sm underline">Remove</button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 bg-white">
          <h2 className="text-lg font-bold text-[#0b1320] mb-4">Change Password</h2>
          <form onSubmit={changePassword} className="space-y-4">
            {(['current', 'next', 'confirm'] as const).map((k) => (
              <div key={k}>
                <label className="block text-sm font-bold text-[#0b1320] capitalize">{k === 'current' ? 'Current Password' : k === 'next' ? 'New Password' : 'Confirm New Password'}</label>
                <div className="relative">
                  <input type={show[k] ? 'text' : 'password'} value={cp[k]} onChange={(e) => setCp({ ...cp, [k]: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 p-2 sm:p-3 pr-10" />
                  <button type="button" onClick={() => setShow({ ...show, [k]: !show[k] })} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0b1320]">
                    {show[k] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
            <button className="w-full rounded-xl bg-[#e5b93b] px-6 py-3 font-extrabold text-[#0b1320] hover:bg-[#d4a72c] min-h-[44px]">Update Password</button>
            {cpMsg && <p className="text-sm text-slate-600">{cpMsg}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}