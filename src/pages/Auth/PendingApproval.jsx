import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Card,
  Typography,
  Button,
  Avatar,
} from '@mui/material';
import {
  HourglassEmpty as HourglassIcon,
  Logout as LogoutIcon,
} from '@mui/icons-material';
import { logout } from '../../store/authSlice';

const PendingApproval = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/auth/login', { replace: true });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Card
        sx={{
          maxWidth: 480,
          width: '100%',
          p: { xs: 3, sm: 5 },
          textAlign: 'center',
        }}
      >
        <Avatar
          sx={{
            mx: 'auto',
            mb: 2,
            width: 72,
            height: 72,
            bgcolor: 'warning.light',
          }}
        >
          <HourglassIcon sx={{ fontSize: 40 }} />
        </Avatar>

        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
          Application Under Review
        </Typography>

        <Typography variant="body1" color="text.secondary" sx={{ mb: 1 }}>
          Thank you for registering your pharmacy,{' '}
          <Typography component="span" sx={{ fontWeight: 600 }}>
            {user?.first_name || 'Pharmacist'}
          </Typography>.
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          Your application has been submitted successfully and is currently being
          reviewed by our team. This process typically takes 1-2 business days.
          You will be notified once your pharmacy is approved.
        </Typography>

        <Box
          sx={{
            bgcolor: 'grey.50',
            borderRadius: 2,
            p: 2,
            mb: 4,
            textAlign: 'left',
          }}
        >
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            What happens next?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            • Our admin team reviews your application and documents
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            • You'll receive an email notification once approved
          </Typography>
          <Typography variant="body2" color="text.secondary">
            • You can then log in and start managing your pharmacy
          </Typography>
        </Box>

        <Button
          variant="outlined"
          color="error"
          startIcon={<LogoutIcon />}
          onClick={handleLogout}
          fullWidth
        >
          Sign Out
        </Button>
      </Card>
    </Box>
  );
};

export default PendingApproval;
