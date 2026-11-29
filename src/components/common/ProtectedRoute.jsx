import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoadingSpinner from './LoadingSpinner';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading, user } = useSelector(state => state.auth);

  if (loading) {
    return <LoadingSpinner fullScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  // Seller approval gating
  if (user?.role === 'seller') {
    if (user?.approval_status === 'pending') {
      return <Navigate to="/auth/pending-approval" replace />;
    }
    if (user?.approval_status === 'rejected') {
      return <Navigate to="/auth/pharmacy-registration" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
