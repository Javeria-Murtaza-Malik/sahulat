import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { errMsg } from '../api.js';
import { ErrorText } from '../components/ui.jsx';

export default function Register() {
  const { register: signup } = useAuth();
  const nav = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { role: 'customer' } });
  const role = watch('role');

  const onSubmit = async (data) => {
    setError('');
    try { await signup(data); nav('/'); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-3xl font-extrabold">Create your account</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="role">I am a</label>
          <select id="role" className="input" {...register('role')}>
            <option value="customer">Customer (book services)</option>
            <option value="provider">Service provider</option>
            <option value="admin">Admin (invite only)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" className="input" {...register('name', { required: 'Enter your name' })} />
          <ErrorText>{errors.name?.message}</ErrorText>
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="input" {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />
          <ErrorText>{errors.email?.message}</ErrorText>
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" className="input" placeholder="03xx-xxxxxxx" {...register('phone')} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password (8+ characters)</label>
          <input id="password" type="password" className="input" {...register('password', { required: 'Choose a password', minLength: { value: 8, message: 'Use at least 8 characters' } })} />
          <ErrorText>{errors.password?.message}</ErrorText>
        </div>
        {role === 'admin' && (
          <div>
            <label className="label" htmlFor="inviteCode">Admin invite code</label>
            <input id="inviteCode" className="input" {...register('inviteCode', { required: 'Admins need an invite code' })} />
            <ErrorText>{errors.inviteCode?.message}</ErrorText>
          </div>
        )}
        <ErrorText>{error}</ErrorText>
        <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating…' : 'Create account'}</button>
        <p className="text-sm">Already registered? <Link className="font-semibold text-pine underline" to="/login">Log in</Link></p>
      </form>
    </div>
  );
}
