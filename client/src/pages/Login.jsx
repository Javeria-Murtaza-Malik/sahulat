import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errMsg } from '../api.js';
import { ErrorText } from '../components/ui.jsx';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async (data) => {
    setError('');
    try { await login(data); nav('/'); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-1 text-3xl font-extrabold">Log in to Sahulat</h1>
      <p className="mb-6 text-ink/70">Book, pay and track everyday services in one place.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="input" {...register('email', { required: 'Enter your email' })} />
          <ErrorText>{errors.email?.message}</ErrorText>
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" className="input" {...register('password', { required: 'Enter your password' })} />
          <ErrorText>{errors.password?.message}</ErrorText>
        </div>
        <ErrorText>{error}</ErrorText>
        <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Logging in…' : 'Log in'}</button>
        <p className="text-sm">New here? <Link className="font-semibold text-pine underline" to="/register">Create an account</Link></p>
      </form>
    </div>
  );
}
