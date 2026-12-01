import { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  Divider,
  useMediaQuery,
  useTheme,
  Link,
  Stack,
} from '@mui/material';
import {
  Smartphone as SmartphoneIcon,
  Language as LanguageIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { signUpUser } from '../../store/authSlice';
import { authService } from '../../services/auth';
import * as yup from 'yup';

const registerSchema = yup.object({
  firstName: yup.string().required('First name is required'),
  lastName: yup.string().required('Last name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  confirmPassword: yup.string().oneOf([yup.ref('password')], 'Passwords must match').required('Confirm password is required'),
});

const Register = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const theme = useTheme();
  const { loading, error } = useSelector(state => state.auth);
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: yupResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
    }
  });

  const onSubmit = async (data) => {
    try {
      const result = await dispatch(signUpUser({
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
      })).unwrap();

      if (result.user) {
        navigate('/auth/pharmacy-registration');
      }
    } catch (err) {
      // Error handled by Redux
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setGoogleLoading(true);
      await authService.signInWithGoogle();
    } catch (err) {
      setGoogleLoading(false);
    }
  };

  const isLoading = loading || isSubmitting || googleLoading;

  const formContent = (
    <Box sx={{ width: '100%', maxWidth: 380 }}>
      {isMobile && (
        <Box sx={{ textAlign: 'center', mb: 2 }}>
          <Box
            component="img"
            src="/icon.png"
            alt="ServiceBook"
            sx={{ height: 36, mb: 1 }}
          />
        </Box>
      )}
      <Box sx={{ textAlign: 'center', mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: 'text.primary' }}>
          Pharmacy Registration
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Create your pharmacy account
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 1.5, py: 0 }}>
          <Typography variant="body2">{error}</Typography>
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Controller
            name="firstName"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="First Name"
                fullWidth
                size="small"
                error={!!errors.firstName}
                helperText={errors.firstName?.message}
                disabled={isLoading}
              />
            )}
          />
          <Controller
            name="lastName"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Last Name"
                fullWidth
                size="small"
                error={!!errors.lastName}
                helperText={errors.lastName?.message}
                disabled={isLoading}
              />
            )}
          />
        </Box>

        <Box sx={{ mt: 1.5 }}>
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Email"
                type="email"
                fullWidth
                size="small"
                error={!!errors.email}
                helperText={errors.email?.message}
                autoComplete="email"
                disabled={isLoading}
              />
            )}
          />
        </Box>

        <Box sx={{ mt: 1.5 }}>
          <Controller
            name="password"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Password"
                type="password"
                fullWidth
                size="small"
                error={!!errors.password}
                helperText={errors.password?.message}
                autoComplete="new-password"
                disabled={isLoading}
              />
            )}
          />
        </Box>

        <Box sx={{ mt: 1.5 }}>
          <Controller
            name="confirmPassword"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Confirm Password"
                type="password"
                fullWidth
                size="small"
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword?.message}
                autoComplete="new-password"
                disabled={isLoading}
              />
            )}
          />
        </Box>

        <Button
          type="submit"
          variant="contained"
          fullWidth
          size="medium"
          disabled={isLoading}
          sx={{ mt: 2 }}
        >
          {isLoading ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>

      <Divider sx={{ my: 1.5 }}>
        <Typography variant="caption" color="text.secondary">OR</Typography>
      </Divider>

      <Button
        variant="outlined"
        fullWidth
        size="small"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        startIcon={
          <Box component="img" src="/google_logo.png" sx={{ width: 16, height: 16 }} />
        }
        sx={{ textTransform: 'none' }}
      >
        {googleLoading ? 'Redirecting...' : 'Sign up with Google'}
      </Button>

      <Box sx={{ textAlign: 'center', mt: 1.5 }}>
        <Typography variant="caption" color="text.secondary">
          Already have an account?{' '}
          <Link component={RouterLink} to="/auth/login" underline="hover" sx={{ fontWeight: 600 }}>
            Sign In
          </Link>
        </Typography>
      </Box>

      <Box sx={{ textAlign: 'center', mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
          Need help?{' '}
          <Link href="https://docs.servicebook.bilsul.com" target="_blank" underline="hover" sx={{ fontWeight: 500 }}>
            Read Guide
          </Link>
          {' · '}
          <Link href="https://wa.me/251928557755" target="_blank" underline="hover" sx={{ fontWeight: 500 }}>
            Book a Demo
          </Link>
        </Typography>
        <Typography variant="caption" color="text.secondary">
          <Link href="mailto:contact@alyahsoftware.com" underline="hover">
            contact@alyahsoftware.com
          </Link>
          {' · '}
          <Link href="tel:+251928557755" underline="hover">
            +251 928 557 755
          </Link>
        </Typography>
      </Box>
    </Box>
  );

  const partnerLogos = [
    { src: '/sponsor.png', alt: 'Sponsor', h: 32 },
    { src: '/chapa.jpg', alt: 'Chapa', h: 26 },
    { src: '/cbe.png', alt: 'CBE', h: 26 },
    { src: '/telebirr.jpg', alt: 'Telebirr', h: 26 },
  ];

  if (isMobile) {
    return (
      <Box
        sx={{
          width: '100%',
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 2,
        }}
      >
        {formContent}
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        minHeight: '100dvh',
        display: 'flex',
      }}
    >
      {/* Left panel — hero content */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          p: 6,
          bgcolor: 'grey.50',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Hero content — centered */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
            <Box
              component="img"
              src="/icon.png"
              alt="ServiceBook"
              sx={{ height: 44, borderRadius: 1 }}
            />
            <Typography variant="h2" sx={{ fontWeight: 900, lineHeight: 1.05 }}>
              ServiceBook
            </Typography>
          </Stack>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, textAlign: 'center' }}>
            Ethiopia's Pharmaceutical Network
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ mb: 3, textAlign: 'center', maxWidth: 440, lineHeight: 1.7 }}
          >
            Connect with pharmacies nationwide. Manage inventory, orders, and payments all in one place.
          </Typography>

          <Stack direction="row" spacing={2} sx={{ mb: 4 }} alignItems="center">
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                px: 1.5,
                py: 0.5,
                bgcolor: 'rgba(5, 150, 105, 0.08)',
                color: 'primary.main',
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <SmartphoneIcon sx={{ fontSize: 14 }} />
              <span>Multi-Platform</span>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1.5} sx={{ mb: 4 }} flexWrap="wrap" justifyContent="center">
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 1.5,
                py: 1,
                border: 1,
                borderColor: 'divider',
                borderRadius: 1.5,
                bgcolor: 'background.default',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: 1,
                  background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`,
                  color: '#fff',
                }}
              >
                <SmartphoneIcon sx={{ fontSize: 16 }} />
              </Box>
              <Typography variant="body2" fontWeight={500} color="text.secondary">
                Android App
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 1.5,
                py: 1,
                border: 1,
                borderColor: 'divider',
                borderRadius: 1.5,
                bgcolor: 'background.default',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: 1,
                  background: (theme) => `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`,
                  color: '#fff',
                }}
              >
                <LanguageIcon sx={{ fontSize: 16 }} />
              </Box>
              <Typography variant="body2" fontWeight={500} color="text.secondary">
                Web Platform
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ mb: 4 }}>
            <Box
              component="a"
              href="https://play.google.com/store/apps/details?id=com.servicebook.app"
              target="_blank"
              rel="noopener"
              sx={{ display: 'inline-block' }}
            >
              <Box
                component="img"
                src="/googleplay.png"
                alt="Get it on Google Play"
                sx={{ height: 50 }}
              />
            </Box>
          </Box>
        </Box>

        {/* Partner logos at the bottom */}
        <Stack direction="row" spacing={3} alignItems="center" justifyContent="center" flexWrap="wrap" useFlexGap>
          {partnerLogos.map((logo) =>
            logo.alt === 'Sponsor' ? (
              <Box
                key={logo.alt}
                component="a"
                href="https://alyahsoftware.com"
                target="_blank"
                rel="noopener"
                sx={{ display: 'flex' }}
              >
                <Box
                  component="img"
                  src={logo.src}
                  alt={logo.alt}
                  sx={{ height: logo.h, opacity: 0.65, borderRadius: 0.5 }}
                />
              </Box>
            ) : (
              <Box
                key={logo.alt}
                component="img"
                src={logo.src}
                alt={logo.alt}
                sx={{ height: logo.h, opacity: 0.65, borderRadius: 0.5 }}
              />
            )
          )}
        </Stack>
      </Box>

      {/* Right panel — form */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 4,
          bgcolor: 'background.default',
        }}
      >
        {formContent}
      </Box>
    </Box>
  );
};

export default Register;
