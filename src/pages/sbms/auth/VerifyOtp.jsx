import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material';
import { authService } from '../../../services/auth';
import { verifyToken } from '../../../store/authSlice';
import { ROLE_HOME } from '../../../utils/constants';

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const state = location.state || {};
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (!state.challengeId) {
      setError('Registration session expired. Please sign in.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await authService.verifyOtp({ challengeId: state.challengeId, code });
      const user = await dispatch(verifyToken()).unwrap();
      navigate(ROLE_HOME[user?.active_role] || '/', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 420 }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h5" fontWeight={700} textAlign="center">
            Verify your {state.channel === 'email' ? 'email' : 'phone'}
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 1, mb: 3 }}>
            Enter the 6-digit code sent to {state.destination || 'your contact'}.
          </Typography>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box component="form" onSubmit={submit}>
            <Stack spacing={2}>
              <TextField
                label="Verification code"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 6 }}
                required
                fullWidth
                autoFocus
              />
              <Button type="submit" variant="contained" size="large" disabled={loading || code.length !== 6}>
                {loading ? 'Verifying…' : 'Verify and continue'}
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default VerifyOtp;
