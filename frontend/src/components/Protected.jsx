import { Navigate } from 'react-router-dom';
import { getStoredAuth } from '../lib/auth.js';

export default function Protected({ role, children }) {
  const { token, user } = getStoredAuth();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

