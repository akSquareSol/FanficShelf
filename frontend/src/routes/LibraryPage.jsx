import { useEffect, useState } from 'react';
import { Fics } from '../lib/api.js';

export default function LibraryPage() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState({ ratingMin:'', ratingMax:'', source:'', hasUrl:'' });
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;
  const [sort, setSort] = useState('recent');

  useEffect(() => { load(); }, []);

  async function load(params = {}) {
    setLoading(true);
    const p = params.page ?? page;
    const s = params.sort ?? sort;
    const data = await Fics.list({ page: p, pageSize, sort: s, ...params });
    setItems(data.items || []);
    setTotal(data.total || 0);
    if (params.page) setPage(params.page);
    if (params.sort) setSort(params.sort);
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center flex-wrap">
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search title or summary" className="border rounded px-3 py-2 w-full" />
        <button className="px-3 py-2 rounded bg-blue-600 text-white" onClick={()=>load({ q, page:1 })}>Search</button>
        <input className="border rounded px-2 py-1 w-24" placeholder="Min⭐" value={filters.ratingMin} onChange={e=>setFilters(f=>({...f,ratingMin:e.target.value}))} />
        <input className="border rounded px-2 py-1 w-24" placeholder="Max⭐" value={filters.ratingMax} onChange={e=>setFilters(f=>({...f,ratingMax:e.target.value}))} />
        <select className="border rounded px-2 py-1" value={filters.source} onChange={e=>setFilters(f=>({...f,source:e.target.value}))}>
          <option value="">Any Source</option>
          <option>AO3</option>
          <option>FFN</option>
          <option>Forum</option>
          <option>Google Docs</option>
          <option>Other</option>
        </select>
        <select className="border rounded px-2 py-1" value={filters.hasUrl} onChange={e=>setFilters(f=>({...f,hasUrl:e.target.value}))}>
          <option value="">URL Any</option>
          <option value="true">Has URL</option>
          <option value="false">No URL</option>
        </select>
        <select className="border rounded px-2 py-1" value={sort} onChange={e=>load({ sort: e.target.value, page: 1, q, ...filters })}>
          <option value="recent">Recent</option>
          <option value="rating_desc">Rating ⬇</option>
          <option value="rating_asc">Rating ⬆</option>
          <option value="word_desc">Word Count ⬇</option>
          <option value="word_asc">Word Count ⬆</option>
        </select>
        <button className="px-3 py-2 rounded bg-gray-700 text-white" onClick={()=>load({ q, ...filters, page:1 })}>Apply Filters</button>
      </div>
      <div className="text-xs text-gray-600 dark:text-gray-400">Page {page} of {Math.max(1, Math.ceil(total / pageSize))} • {total} results</div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading && <div>Loading...</div>}
        {!loading && items.map(it => (
          <div key={it.id} className="border rounded p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold">{it.title}</h3>
                <div className="text-sm text-gray-600 dark:text-gray-400">{(it.authors||[]).join(', ')}</div>
              </div>
              {it.rating!=null && <div className="text-sm">⭐ {it.rating}</div>}
            </div>
            <div className="text-sm mt-2">{it.summary || 'No summary'}</div>
            <div className="text-xs mt-2 flex flex-wrap gap-2">
              {it.word_count!=null && <span className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800">{it.word_count.toLocaleString()} words</span>}
              {(it.genres||[]).slice(0,3).map(g=> <span key={g} className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800">{g}</span>)}
              {(it.tags||[]).slice(0,3).map(t=> <span key={t} className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800">{t}</span>)}
            </div>
            {it.source_url && <a className="text-blue-600 text-sm mt-2 inline-block" href={it.source_url} target="_blank" rel="noreferrer">Source</a>}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button disabled={page<=1} className="px-3 py-2 rounded border disabled:opacity-50" onClick={()=>load({ page: page-1, q, sort, ...filters })}>Previous</button>
        <button disabled={page>=Math.ceil(total/pageSize)} className="px-3 py-2 rounded border disabled:opacity-50" onClick={()=>load({ page: page+1, q, sort, ...filters })}>Next</button>
      </div>
    </div>
  );
}


