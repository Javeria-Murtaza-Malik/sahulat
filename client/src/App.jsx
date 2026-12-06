import { Routes, Route, Navigate } from 'react-router-dom';
import Layout, { Protected } from './components/Layout.jsx';
import { useAuth } from './AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Services from './pages/Services.jsx';
import NewBooking from './pages/NewBooking.jsx';
import MyBookings from './pages/MyBookings.jsx';
import BookingDetail from './pages/BookingDetail.jsx';
import Receipt from './pages/Receipt.jsx';
import Wallet from './pages/Wallet.jsx';
import ProviderDashboard from './pages/ProviderDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminProviders from './pages/AdminProviders.jsx';
import Notifications from './pages/Notifications.jsx';

function Home() {
  const { user } = useAuth();
  if (user.role === 'provider') return <Navigate to="/provider" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Services />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<Protected><Home /></Protected>} />
        <Route path="/book/:serviceId" element={<Protected roles={['customer']}><NewBooking /></Protected>} />
        <Route path="/bookings" element={<Protected roles={['customer']}><MyBookings /></Protected>} />
        <Route path="/bookings/:id" element={<Protected><BookingDetail /></Protected>} />
        <Route path="/bookings/:id/receipt" element={<Protected roles={['customer', 'admin']}><Receipt /></Protected>} />
        <Route path="/wallet" element={<Protected roles={['customer']}><Wallet /></Protected>} />
        <Route path="/provider" element={<Protected roles={['provider']}><ProviderDashboard /></Protected>} />
        <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard /></Protected>} />
        <Route path="/admin/providers" element={<Protected roles={['admin']}><AdminProviders /></Protected>} />
        <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
