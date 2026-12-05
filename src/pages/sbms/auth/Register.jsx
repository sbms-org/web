import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  Link,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { register } from '../../../store/authSlice';
import { LOCALES } from '../../../utils/constants';

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);

  const [accountType, setAccountType] = useState('client');
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    password: '',
    confirm: '',
    date_of_birth: '',
    locale: 'en',
  });
  const [terms, setTerms] = useState(false);
  const [localError, setLocalError] = useState('');

  const update = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setLocalError('');
    if (!form.phone && !form.email) {
      setLocalError('Enter a phone number or an email address.');
      return;
    }
    if (form.password.length < 12) {
      setLocalError('Password must be at least 12 characters.');
      return;
    }
    if (form.password !== form.confirm) {
      setLocalError('Passwords do not match.');
      return;
    }
    if (!terms) {
      setLocalError('You must accept the terms to continue.');
      return;
    }
    try {
      const result = await dispatch(
        register({
          account_type: accountType,
          full_name: form.full_name,
          phone: form.phone || undefined,
          email: form.email || undefined,
          password: form.password,
          date_of_birth: form.date_of_birth || undefined,
          locale: form.locale,
          terms_accepted: true,
        }),
      ).unwrap();
      navigate('/auth/verify', {
        replace: true,
        state: {
          challengeId: result.otp_challenge_id,
          destination: form.phone || form.email,
          channel: form.phone ? 'sms' : 'email',
          accountType,
        },
      });
    } catch {
      // error handled by the slice
    }
  };

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 520 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Typography variant="h5" fontWeight={700} textAlign="center">
            Create your ServiceBook account
          </Typography>
          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mb: 3 }}>
            Choose how you will use the platform. You can add the other role later.
          </Typography>

          <ToggleButtonGroup
            value={accountType}
            exclusive
            fullWidth
            onChange={(_, value) => value && setAccountType(value)}
            sx={{ mb: 3 }}
          >
            <ToggleButton value="client">I need a service</ToggleButton>
            <ToggleButton value="provider">I offer services</ToggleButton>
          </ToggleButtonGroup>

          {(error || localError) && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {localError || error}
            </Alert>
          )}

          <Box component="form" onSubmit={submit}>
            <Stack spacing={2}>
              <TextField label="Full name" value={form.full_name} onChange={update('full_name')} required fullWidth />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField label="Phone" value={form.phone} onChange={update('phone')} fullWidth helperText="Use a phone or an email" />
                <TextField label="Email" type="email" value={form.email} onChange={update('email')} fullWidth />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Password"
                  type="password"
                  value={form.password}
                  onChange={update('password')}
                  required
                  fullWidth
                  helperText="At least 12 characters"
                />
                <TextField
                  label="Confirm password"
                  type="password"
                  value={form.confirm}
                  onChange={update('confirm')}
                  required
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Date of birth"
                  type="date"
                  value={form.date_of_birth}
                  onChange={update('date_of_birth')}
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  required={accountType === 'provider'}
                  helperText={accountType === 'provider' ? 'Providers must be 18 or older' : undefined}
                />
                <TextField select label="Language" value={form.locale} onChange={update('locale')} fullWidth>
                  {LOCALES.map((locale) => (
                    <MenuItem key={locale.value} value={locale.value}>
                      {locale.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <FormControlLabel
                control={<Checkbox checked={terms} onChange={(event) => setTerms(event.target.checked)} />}
                label={
                  <Typography variant="body2">
                    I accept the ServiceBook terms of service and privacy policy.
                  </Typography>
                }
              />
              <Button type="submit" variant="contained" size="large" disabled={loading}>
                {loading ? 'Creating account…' : 'Create account'}
              </Button>
            </Stack>
          </Box>

          <Typography variant="body2" textAlign="center" sx={{ mt: 2 }}>
            Already have an account? <Link component={RouterLink} to="/auth/login">Sign in</Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Register;
