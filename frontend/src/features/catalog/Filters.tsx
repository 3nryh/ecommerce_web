import { useFacets, type Filters as Values } from '../../hooks/useProducts';

export function Filters({ value, onChange }: { value: Values; onChange: (v: Values) => void }) {
  const { data } = useFacets();
  const set = (key: keyof Values, v: string) => onChange({ ...value, [key]: v, page: '1' });
  const select = (key: 'brand' | 'tag' | 'collection', label: string, options: string[] = []) => (
    <select aria-label={label} value={value[key] ?? ''} onChange={(e) => set(key, e.target.value)} className="rounded-lg border px-3 py-2">
      <option value="">{label}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
  return (
    <div className="mb-6 flex flex-wrap gap-3">
      <input aria-label="Search" placeholder="Search products" value={value.q ?? ''} onChange={(e) => set('q', e.target.value)} className="flex-1 rounded-lg border px-3 py-2" />
      {select('brand', 'All brands', data?.brands)}
      {select('tag', 'All tags', data?.tags)}
      {select('collection', 'All collections', data?.collections?.map((c: { slug: string; name: string }) => c.slug))}
      <select aria-label="Sort" value={value.sort ?? 'newest'} onChange={(e) => set('sort', e.target.value)} className="rounded-lg border px-3 py-2">
        <option value="newest">Newest</option>
        <option value="price-asc">Price: low to high</option>
        <option value="price-desc">Price: high to low</option>
        <option value="top-rated">Top rated</option>
        <option value="top-sold">Top sold</option>
      </select>
    </div>
  );
}