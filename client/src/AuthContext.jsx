import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import api, { SOCKET_URL } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState(null);

  const refreshUnread = useCallback(async () => {
    try { setUnread((await api.get('/notifications')).data.unread); } catch { /* ignore */ }
  }, []);

  // Restore session
  useEffect(() => {
    if (!localStorage.getItem('sahulat_token')) return setLoading(false);
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => localStorage.removeItem('sahulat_token')).finally(() => setLoading(false));
  }, []);

  // JWT-authenticated socket for the whole session
  useEffect(() => {
    if (!user) return;
    const s = io(SOCKET_URL, { auth: { token: localStorage.getItem('sahulat_token') } });
    s.on('notification', ({ notification, unread: n }) => {
      setUnread(n);
      setToast(notification);
      setTimeout(() => setToast(null), 5000);
    });
    setSocket(s);
    refreshUnread();
    return () => { s.disconnect(); setSocket(null); };
  }, [user?.id, refreshUnread]);

  const saveSession = ({ token, user: u }) => { localStorage.setItem('sahulat_token', token); setUser(u); return u; };
  const login = async (body) => saveSession((await api.post('/auth/login', body)).data);
  const register = async (body) => saveSession((await api.post('/auth/register', body)).data);
  const logout = () => { localStorage.removeItem('sahulat_token'); setUser(null); setUnread(0); };
  const reloadUser = async () => setUser((await api.get('/auth/me')).data.user);

  return (
    <Ctx.Provider value={{ user, loading, login, register, logout, reloadUser, socket, unread, setUnread, refreshUnread, toast }}>
      {children}
    </Ctx.Provider>
  );
}
