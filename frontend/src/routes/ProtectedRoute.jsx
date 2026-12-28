import { useSelector } from 'react-redux';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  selectAuthInitialized,
  selectIsAuthenticated,
} from '../features/auth/authSlice.js';
import { LoadingScreen } from '../components/FeedbackStates.jsx';

export default function ProtectedRoute() {
  const isInitialized = useSelector(selectAuthInitialized);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const location = useLocation();

  if (!isInitialized) {
    return <LoadingScreen label="Restoring your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
