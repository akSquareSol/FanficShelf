import { useEffect, useState } from 'react';

export default function ReportsPage() {
  const [logs, setLogs] = useState([]);
  useEffect(() => { (async()=>{
    const res = await fetch('/api/import/logs');
    const data = await res.json();
    setLogs(data.items||[]);
  })(); }, []);
  return (
    <div className="space-y-3">
      <h2 className="text-xl font-semibold">Import Logs</h2>
      <div className="overflow-auto border rounded">
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="p-2 text-left">When</th>
              <th className="p-2 text-left">File</th>
              <th className="p-2 text-left">Received</th>
              <th className="p-2 text-left">Imported</th>
              <th className="p-2 text-left">Skipped</th>
              <th className="p-2 text-left">Errored</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l.id} className="border-t">
                <td className="p-2">{new Date(l.created_at).toLocaleString()}</td>
                <td className="p-2">{l.file_name}</td>
                <td className="p-2">{l.rows_received}</td>
                <td className="p-2">{l.rows_imported}</td>
                <td className="p-2">{l.rows_skipped}</td>
                <td className="p-2">{l.rows_errored}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


