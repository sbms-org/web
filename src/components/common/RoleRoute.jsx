import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoadingSpinner from './LoadingSpinner';

const RoleRoute = ({ roles = [], children }) => {
  const { isAuthenticated, loading, user } = useSelector(state => state.auth);

  if (loading) return <LoadingSpinner fullScreen />;

  if (!isAuthenticated) return <Navigate to="/auth/login" replace />;

  const userRole = user?.role;

  // If no roles specified, allow authenticated users
  if (!roles || roles.length === 0) return children;

  // Otherwise check membership
  if (roles.includes(userRole)) return children;

  return <Navigate to="/" replace />;
};

export default RoleRoute;
