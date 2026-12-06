import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import api, { pkr, when, errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { StatusBadge, Empty, ErrorText } from '../components/ui.jsx';

const CATEGORIES = ['Plumbing', 'Electrical', 'Cleaning', 'Health', 'Tutoring'];

function ApplyForm({ onDone, previous }) {
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { category: previous?.category, areas: previous?.areas?.join(', '), bio: previous?.bio } });
  const onSubmit = async (d) => {
    setError('');
    const fd = new FormData();
    fd.append('category', d.category); fd.append('areas', d.areas || ''); fd.append('bio', d.bio || '');
    [...d.documents].forEach((f) => fd.append('documents', f));
    try { await api.post('/providers/apply', fd); onDone(); } catch (e) { setError(errMsg(e)); }
  };
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card max-w-lg space-y-4" noValidate>
      <h2 className="text-lg font-bold">Apply to become a verified provider</h2>
      {previous?.status === 'rejected' && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Your last application was rejected: {previous.reviewNote}. Fix the issue and apply again.</p>}
      <div>
        <label className="label" htmlFor="category">Service category</label>
        <select id="category" className="input" {...register('category', { required: 'Choose a category' })}><option value="">Select</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <ErrorText>{errors.category?.message}</ErrorText>
      </div>
      <div>
        <label className="label" htmlFor="areas">Areas you serve (comma separated)</label>
        <input id="areas" className="input" placeholder="DHA, Clifton" {...register('areas', { required: 'List at least one area' })} />
        <ErrorText>{errors.areas?.message}</ErrorText>
      </div>
      <div><label className="label" htmlFor="bio">About you</label><textarea id="bio" rows="3" className="input" {...register('bio')} /></div>
      <div>
        <label className="label" htmlFor="documents">Documents (CNIC, certificate; PDF/JPG/PNG, max 3 files, 5 MB each)</label>
        <input id="documents" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="input" {...register('documents', { validate: (f) => (f?.length > 0 && f.length <= 3) || 'Upload 1 to 3 files' })} />
        <ErrorText>{errors.documents?.message}</ErrorText>
      </div>
      <ErrorText>{error}</ErrorText>
      <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Uploading…' : 'Submit application'}</button>
    </form>
  );
}

function JobRow({ b, children }) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3">
      <Link to={`/bookings/${b._id}`} className="min-w-0">
        <p className="font-semibold">{b.serviceName} <span className="font-normal text-ink/60">· {b.trackingNumber}</span></p>
        <p className="text-sm text-ink/70">{b.area} · {when(b.scheduledAt)} · {pkr(b.price)}</p>
      </Link>
      <div className="flex items-center gap-2"><StatusBadge status={b.status} />{children}</div>
    </div>
  );
}

const NEXT = { Accepted: ['On the way', 'Start travelling'], 'On the way': ['In Progress', 'Start work'], 'In Progress': ['Completed', 'Mark completed'] };

export default function ProviderDashboard() {
  const { socket } = useAuth();
  const [profile, setProfile] = useState(undefined);
  const [open, setOpen] = useState([]);
  const [mine, setMine] = useState([]);
  const [error, setError] = useState('');
  const [alert, setAlert] = useState(null);

  const load = useCallback(async () => {
    try {
      const p = (await api.get('/providers/me')).data;
      setProfile(p);
      if (p?.status === 'verified') {
        const [o, m] = await Promise.all([api.get('/bookings?scope=open'), api.get('/bookings')]);
        setOpen(o.data); setMine(m.data);
      }
    } catch (e) { setError(errMsg(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!socket) return;
    const onNew = (j) => { setAlert(`New job: ${j.serviceName} in ${j.area}`); load(); };
    const onStatus = () => load();
    const onProfile = () => window.location.reload(); // re-auth socket rooms after verification
    socket.on('job:new', onNew); socket.on('booking:status', onStatus); socket.on('provider:status', onProfile);
    return () => { socket.off('job:new', onNew); socket.off('booking:status', onStatus); socket.off('provider:status', onProfile); };
  }, [socket, load]);

  const move = async (id, status) => {
    setError('');
    try { await api.patch(`/bookings/${id}/status`, { status }); await load(); } catch (e) { setError(errMsg(e)); load(); }
  };

  if (profile === undefined) return <div><ErrorText>{error}</ErrorText>{!error && <p>Loading…</p>}</div>;
  if (!profile || profile.status === 'rejected') return <ApplyForm previous={profile} onDone={load} />;
  if (profile.status === 'pending') return <div className="card max-w-lg"><h1 className="text-xl font-bold">Application under review</h1><p className="mt-2 text-ink/70">An admin is checking your documents. You will get a notification when you are verified.</p></div>;

  const active = mine.filter((b) => !['Completed', 'Cancelled'].includes(b.status));
  const past = mine.filter((b) => ['Completed', 'Cancelled'].includes(b.status));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Jobs for {profile.category}</h1>
      {alert && <p role="status" className="rounded-lg bg-saffron-soft p-3 text-sm font-semibold">{alert}</p>}
      <ErrorText>{error}</ErrorText>
      <section>
        <h2 className="mb-2 font-bold">Open jobs near you</h2>
        {open.length === 0 ? <Empty>No open jobs right now. New ones appear here instantly.</Empty> : <div className="space-y-3">{open.map((b) => <JobRow key={b._id} b={b}><button className="btn-primary" onClick={() => move(b._id, 'Accepted')}>Accept job</button></JobRow>)}</div>}
      </section>
      <section>
        <h2 className="mb-2 font-bold">My active jobs</h2>
        {active.length === 0 ? <Empty>You have no active jobs.</Empty> : <div className="space-y-3">{active.map((b) => <JobRow key={b._id} b={b}>{NEXT[b.status] && <button className="btn-primary" onClick={() => move(b._id, NEXT[b.status][0])}>{NEXT[b.status][1]}</button>}</JobRow>)}</div>}
      </section>
      {past.length > 0 && <section><h2 className="mb-2 font-bold">Past jobs</h2><div className="space-y-3">{past.map((b) => <JobRow key={b._id} b={b} />)}</div></section>}
    </div>
  );
}
