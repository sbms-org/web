import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Card, Typography, CircularProgress } from '@mui/material';
import { verifyToken } from '../../store/authSlice';

const AuthCallback = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(verifyToken());
  }, [dispatch]);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Determine redirect based on user state
    if (user?.role === 'seller') {
      if (user?.approval_status === 'pending') {
        navigate('/auth/pending-approval', { replace: true });
        return;
      }
      if (user?.approval_status === 'approved') {
        navigate('/', { replace: true });
        return;
      }
      // No approval_status — new seller, direct to registration
      navigate('/auth/pharmacy-registration', { replace: true });
      return;
    }

    // Customer role or unknown — check if they have a pending seller record
    if (user?.role === 'customer') {
      navigate('/auth/pharmacy-registration', { replace: true });
      return;
    }

    // Default to dashboard
    navigate('/', { replace: true });
  }, [isAuthenticated, user, navigate]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
      }}
    >
      <Card sx={{ p: 4, textAlign: 'center', maxWidth: 400 }}>
        <CircularProgress size={48} sx={{ mb: 2 }} />
        <Typography variant="h6">Completing sign in...</Typography>
      </Card>
    </Box>
  );
};

export default AuthCallback;
