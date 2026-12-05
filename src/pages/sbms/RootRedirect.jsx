import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { ROLE_HOME } from '../../utils/constants';

/**
 * Sends each user to the home of their active role. Clients stay on the
 * discovery page; providers, support agents and administrators get their own
 * consoles.
 */
const RootRedirect = () => {
  const { activeRole, loading, initialized } = useSelector((state) => state.auth);
  if (loading || !initialized) return <LoadingSpinner fullScreen />;
  if (activeRole && activeRole !== 'client') {
    return <Navigate to={ROLE_HOME[activeRole] || '/'} replace />;
  }
  return <Navigate to="/explore" replace />;
};

export default RootRedirect;
