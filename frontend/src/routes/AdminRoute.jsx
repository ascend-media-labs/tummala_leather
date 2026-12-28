import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  selectAuthInitialized,
  selectIsAdmin,
  selectIsAuthenticated,
} from '../features/auth/authSlice.js';
import { LoadingScreen } from '../components/FeedbackStates.jsx';

export default function AdminRoute() {
  const isInitialized = useSelector(selectAuthInitialized);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isAdmin = useSelector(selectIsAdmin);
  const location = useLocation();

  if (!isInitialized) {
    return <LoadingScreen label="Verifying admin session..." />;
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
