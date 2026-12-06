import { useEffect, useRef, useState } from 'react';
import api, { pkr, when, errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorText } from '../components/ui.jsx';

export default function Wallet() {
  const { reloadUser } = useAuth();
  const [data, setData] = useState(null);
  const [amount, setAmount] = useState(1000);
  const [error, setError] = useState('');
  const key = useRef(null);
  const load = () => api.get('/wallet').then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const topup = async () => {
    setError('');
    key.current ||= crypto.randomUUID();
    try {
      await api.post('/wallet/topup', { amount: Number(amount) }, { headers: { 'Idempotency-Key': key.current } });
      key.current = null;
      await Promise.all([load(), reloadUser()]);
    } catch (e) { setError(errMsg(e)); }
  };

  if (!data) return <p>Loading…</p>;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="card flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm text-ink/60">Sahulat Wallet balance</p><p className="text-4xl font-extrabold text-pine">{pkr(data.balance)}</p></div>
        <div className="flex items-end gap-2">
          <div><label className="label" htmlFor="amt">Add money (simulated)</label><input id="amt" type="number" min="100" max="50000" className="input w-32" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          <button className="btn-accent" onClick={topup}>Top up</button>
        </div>
      </div>
      <ErrorText>{error}</ErrorText>
      <section className="card">
        <h2 className="mb-3 font-bold">Transactions</h2>
        {data.transactions.length === 0 && <p className="text-sm text-ink/60">No transactions yet.</p>}
        <ul className="divide-y divide-ink/10 text-sm">
          {data.transactions.map((t) => (
            <li key={t._id} className="flex justify-between py-2">
              <span><span className="font-medium capitalize">{t.type}</span> <span className="text-ink/60">{t.booking?.trackingNumber || t.reference} · {when(t.createdAt)}</span></span>
              <span className={t.type === 'payment' ? 'text-red-700' : 'text-pine'}>{t.type === 'payment' ? '−' : '+'}{pkr(t.amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
