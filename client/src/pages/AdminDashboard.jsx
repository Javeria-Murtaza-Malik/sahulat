import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { pkr, when, errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { StatusBadge, ErrorText, STATUS_STYLE } from '../components/ui.jsx';

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="card">
      <h2 className="mb-3 font-bold">{title}</h2>
      {rows.length === 0 && <p className="text-sm text-ink/60">No data yet.</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r._id} className="text-sm">
            <div className="flex justify-between"><span>{r._id}</span><span className="font-semibold">{r.count}</span></div>
            <div className="h-2 rounded bg-ink/10"><div className="h-2 rounded bg-pine" style={{ width: `${(r.count / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AdminDashboard() {
  const { socket } = useAuth();
  const [stats, setStats] = useState(null);
  const [list, setList] = useState({ items: [], count: 0, page: 1, pages: 1 });
  const [f, setF] = useState({ q: '', status: '', category: '', area: '', page: 1 });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
      const [s, l] = await Promise.all([api.get('/admin/stats'), api.get('/admin/bookings', { params })]);
      setStats(s.data); setList(l.data);
    } catch (e) { setError(errMsg(e)); }
  }, [f]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!socket) return;
    socket.on('booking:status', load);
    return () => socket.off('booking:status', load);
  }, [socket, load]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, page: 1 });
  if (!stats) return <div><ErrorText>{error}</ErrorText>{!error && <p>Loading…</p>}</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Marketplace overview</h1>
      <ErrorText>{error}</ErrorText>
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card"><p className="text-sm text-ink/60">Total bookings</p><p className="text-3xl font-extrabold">{stats.total}</p></div>
        <div className="card"><p className="text-sm text-ink/60">Net revenue (simulated)</p><p className="text-3xl font-extrabold text-pine">{pkr(stats.revenue.net)}</p><p className="text-xs text-ink/60">Gross {pkr(stats.revenue.gross)} − refunds {pkr(stats.revenue.refunded)}</p></div>
        <div className="card"><p className="text-sm text-ink/60">Completed</p><p className="text-3xl font-extrabold">{stats.byStatus.find((s) => s._id === 'Completed')?.count || 0}</p></div>
        <Link to="/admin/providers" className="card hover:border-pine"><p className="text-sm text-ink/60">Providers waiting</p><p className="text-3xl font-extrabold text-amber-700">{stats.pendingProviders}</p></Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Bars title="Bookings by status" rows={stats.byStatus} />
        <Bars title="Bookings by category" rows={stats.byCategory} />
        <Bars title="Bookings by area" rows={stats.byArea} />
      </div>

      <section className="card space-y-4">
        <h2 className="font-bold">All bookings</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <div><label className="label" htmlFor="q">Search</label><input id="q" className="input" placeholder="SH-2026-0001, service, address" value={f.q} onChange={set('q')} /></div>
          <div><label className="label" htmlFor="st">Status</label><select id="st" className="input" value={f.status} onChange={set('status')}><option value="">All</option>{Object.keys(STATUS_STYLE).map((s) => <option key={s}>{s}</option>)}</select></div>
          <div><label className="label" htmlFor="cat">Category</label><select id="cat" className="input" value={f.category} onChange={set('category')}><option value="">All</option>{stats.byCategory.map((c) => <option key={c._id}>{c._id}</option>)}</select></div>
          <div><label className="label" htmlFor="ar">Area</label><select id="ar" className="input" value={f.area} onChange={set('area')}><option value="">All</option>{stats.byArea.map((c) => <option key={c._id}>{c._id}</option>)}</select></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-ink/60"><tr><th className="py-2">Tracking</th><th>Service</th><th>Customer</th><th>Provider</th><th>Area</th><th>Price</th><th>Status</th><th>Created</th></tr></thead>
            <tbody className="divide-y divide-ink/10">
              {list.items.map((b) => (
                <tr key={b._id}>
                  <td className="py-2"><Link className="font-semibold text-pine underline" to={`/bookings/${b._id}`}>{b.trackingNumber}</Link></td>
                  <td>{b.serviceName}</td><td>{b.customer?.name}</td><td>{b.provider?.name || '—'}</td><td>{b.area}</td><td>{pkr(b.price)}</td><td><StatusBadge status={b.status} /></td><td>{when(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.items.length === 0 && <p className="py-4 text-center text-sm text-ink/60">No bookings match these filters.</p>}
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>{list.count} bookings</span>
          <div className="flex gap-2">
            <button className="btn-ghost" disabled={list.page <= 1} onClick={() => setF({ ...f, page: f.page - 1 })}>Previous</button>
            <span className="self-center">Page {list.page} of {Math.max(1, list.pages)}</span>
            <button className="btn-ghost" disabled={list.page >= list.pages} onClick={() => setF({ ...f, page: f.page + 1 })}>Next</button>
          </div>
        </div>
      </section>
    </div>
  );
}
