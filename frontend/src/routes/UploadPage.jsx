import { useState } from 'react';
import { Import, Fics } from '../lib/api.js';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState(false);
  const [form, setForm] = useState({ title:'', authors:'', rating:'', word_count:'', genre:'', tags:'', source_url:'', status:'', chapters:'', language:'', summary:'', notes:'', date_published:'' });

  async function onDryRun() {
    if (!file) return;
    setLoading(true);
    const data = await Import.dryRun(file);
    setReport(data);
    setLoading(false);
  }

  async function onApply() {
    if (!file) return;
    setLoading(true);
    const data = await Import.apply(file);
    setReport(data);
    setLoading(false);
  }

  async function onManualAdd() {
    setLoading(true);
    try {
      const body = {
        title: form.title,
        authors: form.authors ? form.authors.split(',').map(s=>s.trim()).filter(Boolean) : [],
        rating: form.rating ? Number(form.rating) : null,
        word_count: form.word_count ? Number(form.word_count) : null,
        genres: form.genre ? form.genre.split(',').map(s=>s.trim()).filter(Boolean) : [],
        tags: form.tags ? form.tags.split(',').map(s=>s.trim()).filter(Boolean) : [],
        source_url: form.source_url || null,
        status: form.status || null,
        chapters: form.chapters ? Number(form.chapters) : null,
        language: form.language || null,
        summary: form.summary || null,
        notes: form.notes || null,
        date_published: form.date_published || null
      };
      await Fics.create(body);
      setForm({ title:'', authors:'', rating:'', word_count:'', genre:'', tags:'', source_url:'', status:'', chapters:'', language:'', summary:'', notes:'', date_published:'' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Bulk Upload</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">Upload .xlsx, .xls, or .csv</p>
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={manual} onChange={e=>setManual(e.target.checked)} /> Manual mode</label>
      </div>
      {manual ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Object.entries({title:'Title',authors:'Author(s) (comma-separated)',rating:'Rating',word_count:'Word Count',genre:'Genre(s) (comma-separated)',tags:'Tags (comma-separated)',source_url:'Source URL',status:'Status',chapters:'Chapters',language:'Language',summary:'Summary',notes:'Notes',date_published:'Date Published (YYYY-MM-DD)'}).map(([k,label])=> (
            <div key={k} className="flex flex-col">
              <label className="text-xs text-gray-600 mb-1">{label}</label>
              {k==='summary'||k==='notes' ? (
                <textarea className="border rounded px-3 py-2" value={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} />
              ) : (
                <input className="border rounded px-3 py-2" value={form[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} />
              )}
            </div>
          ))}
          <button disabled={loading||!form.title} className="px-3 py-2 rounded bg-blue-600 text-white w-max disabled:opacity-50" onClick={onManualAdd}>Add Manually</button>
        </div>
      ) : (
        <>
          <input type="file" accept=".csv,.xlsx,.xls" onChange={e=>setFile(e.target.files?.[0] || null)} />
          <div className="flex gap-2">
            <button disabled={!file||loading} className="px-3 py-2 rounded bg-gray-700 text-white disabled:opacity-50" onClick={onDryRun}>Dry Run</button>
            <button disabled={!file||loading} className="px-3 py-2 rounded bg-green-600 text-white disabled:opacity-50" onClick={onApply}>Apply Import</button>
          </div>
          {loading && <div>Processing...</div>}
          {report && (
            <div className="space-y-2">
          <div className="text-sm">Rows: {report.counts?.total} | Valid: {report.counts?.valid} | Duplicates: {report.counts?.duplicates} | Errors: {report.counts?.errors}</div>
          {report.preview && (
            <div className="overflow-auto border rounded">
              <table className="min-w-full text-sm">
                <thead>
                  <tr>
                    <th className="p-2 text-left">Title</th>
                    <th className="p-2 text-left">Author</th>
                    <th className="p-2 text-left">Rating</th>
                    <th className="p-2 text-left">WordCount</th>
                    <th className="p-2 text-left">URL</th>
                  </tr>
                </thead>
                <tbody>
                  {report.preview.map((p, i) => (
                    <tr key={i} className="border-t">
                      <td className="p-2">{p.Title}</td>
                      <td className="p-2">{p.Author}</td>
                      <td className="p-2">{p.Rating}</td>
                      <td className="p-2">{p.WordCount}</td>
                      <td className="p-2 truncate max-w-[240px]"><a className="text-blue-600" href={p.SourceURL} target="_blank" rel="noreferrer">{p.SourceURL}</a></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {report.errors?.length>0 && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border rounded">
              <div className="font-semibold mb-1">Errors</div>
              <ul className="list-disc ml-6 text-sm">
                {report.errors.slice(0,10).map((e,i)=> <li key={i}>Row {e.row}: {e.reason}</li>)}
              </ul>
            </div>
          )}
          {report.duplicates?.length>0 && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border rounded">
              <div className="font-semibold mb-1">Potential Duplicates</div>
              <div className="text-xs">Showing first 10</div>
              <ul className="list-disc ml-6 text-sm">
                {report.duplicates.slice(0,10).map((d,i)=> <li key={i}>Row {d.row}: {d.record.Title} by {d.record.Author}</li>)}
              </ul>
            </div>
          )}
            </div>
          )}
        </>
      )}
    </div>
  );
}


