import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { pkr, when, errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { StatusBadge, Empty, ErrorText } from '../components/ui.jsx';

export default function MyBookings() {
  const { socket } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const load = () => api.get('/bookings').then((r) => setItems(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);
  // live status changes
  useEffect(() => {
    if (!socket) return;
    const h = ({ bookingId, status }) => setItems((list) => list.map((b) => (b._id === bookingId ? { ...b, status } : b)));
    socket.on('booking:status', h);
    return () => socket.off('booking:status', h);
  }, [socket]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-extrabold">My bookings</h1>
      <ErrorText>{error}</ErrorText>
      {items.length === 0 && <Empty>No bookings yet. Pick a service from the home page to make your first one.</Empty>}
      <div className="space-y-3">
        {items.map((b) => (
          <Link key={b._id} to={`/bookings/${b._id}`} className="card flex flex-wrap items-center justify-between gap-2 hover:border-pine">
            <div>
              <p className="font-semibold">{b.serviceName} <span className="font-normal text-ink/60">· {b.trackingNumber}</span></p>
              <p className="text-sm text-ink/70">{b.area} · {when(b.scheduledAt)}</p>
            </div>
            <div className="flex items-center gap-3"><span className="font-semibold">{pkr(b.price)}</span><StatusBadge status={b.status} /></div>
          </Link>
        ))}
      </div>
    </div>
  );
}
