import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Spinner } from '../../components/ui/Spinner';

type Product = {
  id: string;
  title: string;
  brand: string;
  priceKobo: number;
  stockCount: number;
  collectionId: string | null;
  isActive: boolean;
};

type Collection = { id: string; slug: string; name: string };

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    brand: '',
    price: '',
    stock: '10',
    collectionId: '',
    description: '',
    tags: '',
    imageUrl: '',
  });

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [pRes, cRes] = await Promise.all([
        api.admin.products.$get(),
        api.admin.collections.$get(),
      ]);
      if (!pRes.ok) throw new Error('Unable to load products');
      if (!cRes.ok) throw new Error('Unable to load collections');
      setProducts(await pRes.json());
      setCollections(await cRes.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const priceKobo = Math.round(Number(form.price) * 100);
      const tags = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const media = form.imageUrl ? { images: [form.imageUrl], videos: [] } : { images: [], videos: [] };
      const res = await api.admin.products.$post({
        json: {
          title: form.title,
          brand: form.brand || '',
          priceKobo,
          stockCount: Number(form.stock) || 0,
          collectionId: form.collectionId || null,
          description: form.description || '',
          tags,
          media,
        },
      });
      if (!res.ok) throw new Error('Failed to create product');
      setForm({ title: '', brand: '', price: '', stock: '10', collectionId: '', description: '', tags: '', imageUrl: '' });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create product');
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this product?')) return;
    const res = await api.admin.products[':id'].$delete({ param: { id } });
    if (res.ok) await load();
  }

  return (
    <div className="space-y-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-navy">Products</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="rounded-full bg-gold px-4 py-2 text-sm font-bold text-navy hover:bg-gold-hover"
        >
          {showForm ? 'Cancel' : '+ Add Product'}
        </button>
      </div>

      {error && <p className="text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-navy/10 bg-navy/5 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-bold text-navy">Title *</span>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="block">
              <span className="text-sm font-bold text-navy">Brand</span>
              <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="block">
              <span className="text-sm font-bold text-navy">Price (₦) *</span>
              <input required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="block">
              <span className="text-sm font-bold text-navy">Stock</span>
              <input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="mt-1 w-full rounded border p-2" />
            </label>
            <label className="block">
              <span className="text-sm font-bold text-navy">Collection</span>
              <select value={form.collectionId} onChange={(e) => setForm({ ...form, collectionId: e.target.value })} className="mt-1 w-full rounded border p-2">
                <option value="">None</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-bold text-navy">Image URL</span>
              <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="mt-1 w-full rounded border p-2" placeholder="https://..." />
            </label>
          </div>
          <label className="block">
            <span className="text-sm font-bold text-navy">Description</span>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded border p-2" rows={3} />
          </label>
          <label className="block">
            <span className="text-sm font-bold text-navy">Tags (comma separated)</span>
            <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="mt-1 w-full rounded border p-2" placeholder="Hot, New, Classic" />
          </label>
          <button disabled={saving} type="submit" className="rounded-full bg-gold px-6 py-2 font-bold text-navy hover:bg-gold-hover disabled:opacity-50">
            {saving ? 'Saving…' : 'Create Product'}
          </button>
        </form>
      )}

      {loading && <Spinner />}
      {!loading && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-2">Title</th>
                <th className="p-2">Brand</th>
                <th className="p-2">Price</th>
                <th className="p-2">Stock</th>
                <th className="p-2">Active</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b">
                  <td className="p-2 font-semibold">{p.title}</td>
                  <td className="p-2">{p.brand}</td>
                  <td className="p-2">₦{(p.priceKobo / 100).toLocaleString()}</td>
                  <td className="p-2">{p.stockCount}</td>
                  <td className="p-2">{p.isActive ? 'Yes' : 'No'}</td>
                  <td className="p-2">
                    <button onClick={() => remove(p.id)} className="text-red-600 underline">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
