import { Search } from 'lucide-react';
import { useFacets, type Filters as Values } from '../../hooks/useProducts';

export function Filters({ value, onChange }: { value: Values; onChange: (v: Values) => void }) {
  const { data } = useFacets();
  const set = (key: keyof Values, v: string) => onChange({ ...value, [key]: v, page: '1' });
  const select = (key: 'brand' | 'tag' | 'collection', label: string, options: string[] = []) => (
    <select
      aria-label={label}
      value={value[key] ?? ''}
      onChange={(e) => set(key, e.target.value)}
      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-navy focus:ring-1 focus:ring-[#e5b93b] focus:border-[#e5b93b] outline-none transition-colors w-full"
    >
      <option value="">{label}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
  return (
    <div className="flex flex-col gap-3">
      <div className="relative flex-1 min-w-[240px] w-full">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" aria-hidden="true" />
        <input
          aria-label="Search products"
          placeholder="Search products"
          value={value.q ?? ''}
          onChange={(e) => set('q', e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-navy focus:ring-1 focus:ring-[#e5b93b] focus:border-[#e5b93b] outline-none transition-colors w-full"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
        {select('brand', 'All brands', data?.brands)}
        {select('tag', 'All tags', data?.tags)}
        {select('collection', 'All collections', data?.collections?.map((c: { slug: string; name: string }) => c.slug))}
        <select
          aria-label="Sort"
          value={value.sort ?? 'newest'}
          onChange={(e) => set('sort', e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-navy focus:ring-1 focus:ring-[#e5b93b] focus:border-[#e5b93b] outline-none transition-colors w-full"
        >
          <option value="newest">Newest</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="top-rated">Top rated</option>
          <option value="top-sold">Top sold</option>
        </select>
      </div>
    </div>
  );
}
