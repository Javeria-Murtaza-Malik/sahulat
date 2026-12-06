import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import api, { pkr, errMsg } from '../api.js';
import { ErrorText } from '../components/ui.jsx';

const AREAS = ['Gulshan-e-Iqbal', 'North Nazimabad', 'DHA', 'Clifton', 'Korangi', 'Saddar'];

export default function NewBooking() {
  const { serviceId } = useParams();
  const nav = useNavigate();
  const [service, setService] = useState(null);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  useEffect(() => { api.get('/services').then((r) => setService(r.data.find((s) => s._id === serviceId))); }, [serviceId]);

  const onSubmit = async (data) => {
    setError('');
    try {
      const { data: b } = await api.post('/bookings', { ...data, serviceId, scheduledAt: new Date(data.scheduledAt).toISOString() });
      nav(`/bookings/${b._id}`);
    } catch (e) { setError(errMsg(e)); }
  };

  if (!service) return <p>Loading…</p>;
  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-extrabold">Book: {service.name}</h1>
      <p className="mb-6 text-ink/70">Price {pkr(service.basePrice)}. You pay from your Sahulat Wallet after booking.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="area">Area</label>
          <select id="area" className="input" {...register('area', { required: 'Choose your area' })}>
            <option value="">Select area</option>
            {AREAS.map((a) => <option key={a}>{a}</option>)}
          </select>
          <ErrorText>{errors.area?.message}</ErrorText>
        </div>
        <div>
          <label className="label" htmlFor="address">Full address</label>
          <input id="address" className="input" {...register('address', { required: 'Enter the address' })} />
          <ErrorText>{errors.address?.message}</ErrorText>
        </div>
        <div>
          <label className="label" htmlFor="scheduledAt">Date and time</label>
          <input id="scheduledAt" type="datetime-local" className="input" {...register('scheduledAt', { required: 'Pick a date and time' })} />
          <ErrorText>{errors.scheduledAt?.message}</ErrorText>
        </div>
        <div>
          <label className="label" htmlFor="notes">Notes for the provider (optional)</label>
          <textarea id="notes" rows="3" className="input" {...register('notes')} />
        </div>
        <ErrorText>{error}</ErrorText>
        <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Booking…' : 'Confirm booking'}</button>
      </form>
    </div>
  );
}
