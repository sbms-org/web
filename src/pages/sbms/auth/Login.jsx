import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Divider,
  FormControlLabel,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { login } from '../../../store/authSlice';
import { ROLE_HOME } from '../../../utils/constants';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error } = useSelector((state) => state.auth);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [mfaRequired, setMfaRequired] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    try {
      const user = await dispatch(login({ identifier, password, remember })).unwrap();
      const destination =
        location.state?.from || ROLE_HOME[user.active_role] || '/';
      navigate(destination, { replace: true });
    } catch (err) {
      if (String(err).includes('MFA_REQUIRED')) setMfaRequired(true);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 420 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={1} alignItems="center" sx={{ mb: 3 }}>
            <Box component="img" src="/icon.png" alt="ServiceBook" sx={{ height: 48 }} />
            <Typography variant="h5" fontWeight={700}>
              Welcome back
            </Typography>
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Sign in to ServiceBook with your phone number or email.
            </Typography>
          </Stack>

          {error && !mfaRequired && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {mfaRequired && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Multi-factor authentication is required. Ask support to complete the
              challenge, or continue in the mobile app.
            </Alert>
          )}

          <Box component="form" onSubmit={submit}>
            <Stack spacing={2}>
              <TextField
                label="Phone or email"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                autoComplete="username"
                autoFocus
                required
                fullWidth
              />
              <TextField
                label="Password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                fullWidth
              />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      size="small"
                    />
                  }
                  label={<Typography variant="body2">Keep me signed in</Typography>}
                />
                <Link component={RouterLink} to="/auth/forgot-password" variant="body2">
                  Forgot password?
                </Link>
              </Box>
              <Button type="submit" variant="contained" size="large" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in'}
              </Button>
            </Stack>
          </Box>

          <Divider sx={{ my: 3 }}>
            <Typography variant="caption" color="text.secondary">
              NEW TO SERVICEBOOK?
            </Typography>
          </Divider>

          <Button component={RouterLink} to="/auth/register" variant="outlined" fullWidth>
            Create an account
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Login;
