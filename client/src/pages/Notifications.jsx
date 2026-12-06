import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { when, errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Empty, ErrorText } from '../components/ui.jsx';

export default function Notifications() {
  const { unread, setUnread, socket } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const nav = useNavigate();
  const load = () => api.get('/notifications').then((r) => { setItems(r.data.items); setUnread(r.data.unread); }).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!socket) return;
    socket.on('notification', load);
    return () => socket.off('notification', load);
  }, [socket]);

  const open = async (n) => {
    if (!n.read) { const r = await api.patch(`/notifications/${n._id}/read`); setUnread(r.data.unread); setItems((l) => l.map((x) => (x._id === n._id ? { ...x, read: true } : x))); }
    if (n.booking) nav(`/bookings/${n.booking}`);
  };
  const readAll = async () => { await api.patch('/notifications/read-all'); setUnread(0); setItems((l) => l.map((x) => ({ ...x, read: true }))); };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Notifications <span className="text-base font-medium text-ink/60">({unread} unread)</span></h1>
        <button className="btn-ghost" disabled={unread === 0} onClick={readAll}>Mark all as read</button>
      </div>
      <ErrorText>{error}</ErrorText>
      {items.length === 0 && <Empty>Nothing here yet. Booking updates and job alerts show up in this list.</Empty>}
      <ul className="space-y-2">
        {items.map((n) => (
          <li key={n._id}>
            <button onClick={() => open(n)} className={`card w-full text-left ${n.read ? '' : 'border-pine bg-pine-soft'}`}>
              <div className="flex justify-between gap-2"><span className="font-semibold">{n.title}</span><span className="text-xs text-ink/60">{when(n.createdAt)}</span></div>
              <p className="text-sm text-ink/80">{n.body}</p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
