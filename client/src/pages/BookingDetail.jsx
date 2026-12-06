import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { pkr, when, errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { StatusBadge, VerifiedBadge, ErrorText, STEPS } from '../components/ui.jsx';

const NEXT_LABEL = { Requested: 'Accept job', Accepted: 'Start travelling', 'On the way': 'Start work', 'In Progress': 'Mark completed' };
const NEXT = { Requested: 'Accepted', Accepted: 'On the way', 'On the way': 'In Progress', 'In Progress': 'Completed' };

export default function BookingDetail() {
  const { id } = useParams();
  const { user, socket, reloadUser } = useAuth();
  const [b, setB] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const payKey = useRef(null); // reused across retries so a retry can never double charge

  const load = useCallback(() => api.get(`/bookings/${id}`).then((r) => setB(r.data)).catch((e) => setError(errMsg(e))), [id]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!socket) return;
    const h = (p) => { if (p.bookingId === id) load(); };
    socket.on('booking:status', h);
    return () => socket.off('booking:status', h);
  }, [socket, id, load]);

  const act = async (fn) => { setBusy(true); setError(''); try { await fn(); await load(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); } };
  const setStatus = (status) => act(() => api.patch(`/bookings/${id}/status`, { status }));
  const pay = () => act(async () => {
    payKey.current ||= crypto.randomUUID();
    await api.post(`/bookings/${id}/pay`, {}, { headers: { 'Idempotency-Key': payKey.current } });
    payKey.current = null;
    await reloadUser();
  });

  if (!b) return <div><ErrorText>{error}</ErrorText>{!error && <p>Loading…</p>}</div>;
  const isCustomer = user.role === 'customer';
  const isProvider = user.role === 'provider';
  const cancelled = b.status === 'Cancelled';
  const stepIndex = STEPS.indexOf(b.status);
  const mine = b.provider && String(b.provider._id) === String(user.id);
  const canCancel = !['Completed', 'Cancelled'].includes(b.status) && (isCustomer ? ['Requested', 'Accepted'].includes(b.status) : isProvider ? mine && b.status !== 'In Progress' : true);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">{b.serviceName}</h1>
          <p className="text-ink/70">Tracking number <strong>{b.trackingNumber}</strong></p>
        </div>
        <StatusBadge status={b.status} />
      </div>
      <ErrorText>{error}</ErrorText>

      {!cancelled && (
        <ol className="card flex items-center justify-between gap-1 overflow-x-auto text-xs sm:text-sm" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className={`flex flex-1 flex-col items-center gap-1 text-center ${i <= stepIndex ? 'font-semibold text-pine' : 'text-ink/40'}`}>
              <span className={`h-3 w-3 rounded-full ${i <= stepIndex ? 'bg-pine' : 'bg-ink/20'}`} />{s}
            </li>
          ))}
        </ol>
      )}

      <div className="card grid gap-3 sm:grid-cols-2">
        <Info k="When" v={when(b.scheduledAt)} />
        <Info k="Area" v={b.area} />
        <Info k="Address" v={b.address} />
        <Info k="Price" v={pkr(b.price)} />
        <Info k="Customer" v={b.customer?.name} />
        <div>
          <p className="text-sm text-ink/60">Provider</p>
          <p className="font-medium">{b.provider ? <>{b.provider.name}{b.providerVerified && <VerifiedBadge />}</> : 'Waiting for a provider to accept'}</p>
        </div>
        {b.notes && <Info k="Notes" v={b.notes} />}
        <Info k="Payment" v={b.paid ? 'Paid from wallet' : 'Not paid yet'} />
      </div>

      <div className="flex flex-wrap gap-3">
        {isCustomer && !b.paid && !cancelled && <button className="btn-accent" disabled={busy} onClick={pay}>{busy ? 'Paying…' : `Pay ${pkr(b.price)} from wallet`}</button>}
        {(isCustomer || user.role === 'admin') && b.paid && <Link className="btn-primary" to={`/bookings/${b._id}/receipt`}>View receipt</Link>}
        {isProvider && NEXT[b.status] && (b.status === 'Requested' || mine) && (
          <button className="btn-primary" disabled={busy} onClick={() => setStatus(NEXT[b.status])}>{NEXT_LABEL[b.status]}</button>
        )}
        {canCancel && <button className="btn-danger" disabled={busy} onClick={() => window.confirm('Cancel this booking?') && setStatus('Cancelled')}>Cancel booking</button>}
      </div>

      <section className="card">
        <h2 className="mb-3 font-bold">Status history</h2>
        <ul className="space-y-2">
          {b.history.map((h) => (
            <li key={h._id} className="flex flex-wrap justify-between gap-2 text-sm">
              <span><StatusBadge status={h.status} /> <span className="ml-2 text-ink/70">by {h.changedBy?.name} ({h.changedByRole}){h.note ? ` · ${h.note}` : ''}</span></span>
              <span className="text-ink/60">{when(h.createdAt)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

const Info = ({ k, v }) => (<div><p className="text-sm text-ink/60">{k}</p><p className="font-medium">{v}</p></div>);
