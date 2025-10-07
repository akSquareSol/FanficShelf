import { useState } from 'react';

export default function ContactPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState(null);

  async function submit() {
    const res = await fetch('/api/suggestions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, message }) });
    setOk(res.ok);
    if (res.ok) { setEmail(''); setMessage(''); }
  }

  return (
    <div className="max-w-xl space-y-3">
      <h2 className="text-xl font-semibold">Suggestion Box</h2>
      <input placeholder="Email (optional)" className="border rounded px-3 py-2 w-full" value={email} onChange={e=>setEmail(e.target.value)} />
      <textarea placeholder="Your feedback & ideas" className="border rounded px-3 py-2 w-full h-40" value={message} onChange={e=>setMessage(e.target.value)} />
      <button className="px-3 py-2 rounded bg-blue-600 text-white" onClick={submit}>Submit</button>
      {ok===true && <div className="text-green-700 text-sm">Thanks for your feedback!</div>}
      {ok===false && <div className="text-red-700 text-sm">Failed to send. Try again.</div>}
    </div>
  );
}


