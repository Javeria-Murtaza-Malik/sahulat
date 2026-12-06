import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { pkr, errMsg } from '../api.js';
import { ErrorText } from '../components/ui.jsx';

export default function Services() {
  const [services, setServices] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => { api.get('/services').then((r) => setServices(r.data)).catch((e) => setError(errMsg(e))); }, []);

  const groups = services.reduce((acc, s) => ((acc[s.category] ||= []).push(s), acc), {});
  return (
    <div>
      <h1 className="text-3xl font-extrabold">What do you need done today?</h1>
      <p className="mb-6 text-ink/70">Pick a service. A verified provider near you will accept it.</p>
      <ErrorText>{error}</ErrorText>
      {Object.entries(groups).map(([cat, list]) => (
        <section key={cat} className="mb-8">
          <h2 className="mb-3 text-lg font-bold text-pine">{cat}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s) => (
              <div key={s._id} className="card flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold">{s.name}</h3>
                  <p className="text-sm text-ink/70">{s.description}</p>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-bold">{pkr(s.basePrice)}</span>
                  <Link className="btn-primary" to={`/book/${s._id}`}>Book</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
