import { useCallback, useEffect, useState } from 'react';
import api, { when, errMsg } from '../api.js';
import { ErrorText, Empty, VerifiedBadge } from '../components/ui.jsx';

export default function AdminProviders() {
  const [status, setStatus] = useState('pending');
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});

  const load = useCallback(() => api.get('/admin/providers', { params: status ? { status } : {} }).then((r) => setItems(r.data)).catch((e) => setError(errMsg(e))), [status]);
  useEffect(() => { load(); }, [load]);

  const review = async (id, action) => {
    setError('');
    try { await api.patch(`/admin/providers/${id}`, { action, note: notes[id] }); load(); } catch (e) { setError(errMsg(e)); }
  };
  // Documents are private, so fetch with the JWT and open the blob.
  const openDoc = async (d) => {
    if (d.storage === 'cloudinary') return window.open(d.url, '_blank', 'noopener');
    try {
      const res = await api.get(d.url.replace(/^\/api/, ''), { responseType: 'blob' });
      window.open(URL.createObjectURL(res.data), '_blank', 'noopener');
    } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Provider applications</h1>
        <select aria-label="Filter by status" className="input w-40" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option><option value="">All</option>
        </select>
      </div>
      <ErrorText>{error}</ErrorText>
      {items.length === 0 && <Empty>No applications with this status.</Empty>}
      {items.map((p) => (
        <div key={p._id} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-semibold">{p.user?.name} {p.status === 'verified' && <VerifiedBadge />}</p><p className="text-sm text-ink/70">{p.user?.email} · {p.category} · {p.areas.join(', ')}</p></div>
            <span className="text-sm capitalize text-ink/60">{p.status} · updated {when(p.updatedAt)}</span>
          </div>
          {p.bio && <p className="text-sm">{p.bio}</p>}
          <div className="flex flex-wrap gap-2">{p.documents.map((d) => <button key={d.key} className="btn-ghost" onClick={() => openDoc(d)}>{d.originalName}</button>)}</div>
          {p.reviewNote && <p className="text-sm text-ink/70">Review note: {p.reviewNote}</p>}
          {p.status === 'pending' && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[14rem] flex-1"><label className="label" htmlFor={`n-${p._id}`}>Reason (needed to reject)</label><input id={`n-${p._id}`} className="input" value={notes[p._id] || ''} onChange={(e) => setNotes({ ...notes, [p._id]: e.target.value })} /></div>
              <button className="btn-primary" onClick={() => review(p._id, 'verify')}>Verify</button>
              <button className="btn-danger" onClick={() => review(p._id, 'reject')}>Reject</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
