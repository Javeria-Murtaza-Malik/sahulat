import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { pkr, when, errMsg } from '../api.js';
import { ErrorText } from '../components/ui.jsx';

export default function Receipt() {
  const { id } = useParams();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api.get(`/bookings/${id}/receipt`).then((x) => setR(x.data)).catch((e) => setError(errMsg(e))); }, [id]);

  if (error) return <div><ErrorText>{error}</ErrorText><Link className="underline" to={`/bookings/${id}`}>Back to booking</Link></div>;
  if (!r) return <p>Loading…</p>;
  const { booking: b, payment: p } = r;
  return (
    <div className="mx-auto max-w-md">
      <div className="card space-y-4 print:border-0">
        <div className="text-center">
          <p className="text-xl font-extrabold text-pine">Sahulat <span className="text-saffron">سہولت</span></p>
          <p className="text-sm text-ink/60">Payment receipt (simulated wallet payment)</p>
        </div>
        <dl className="divide-y divide-ink/10 text-sm">
          {[['Receipt reference', p.reference], ['Tracking number', b.trackingNumber], ['Service', b.serviceName], ['Customer', b.customer?.name], ['Provider', b.provider?.name || 'Not assigned'], ['Date paid', when(p.createdAt)], ['Status', b.status]].map(([k, v]) => (
            <div key={k} className="flex justify-between py-2"><dt className="text-ink/60">{k}</dt><dd className="font-medium">{v}</dd></div>
          ))}
          <div className="flex justify-between py-3 text-base"><dt className="font-bold">Amount paid</dt><dd className="font-extrabold">{pkr(p.amount)}</dd></div>
        </dl>
        <div className="flex gap-2 print:hidden">
          <button className="btn-ghost flex-1" onClick={() => window.print()}>Print</button>
          <Link className="btn-primary flex-1" to={`/bookings/${id}`}>Back to booking</Link>
        </div>
      </div>
    </div>
  );
}
