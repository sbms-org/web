import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import {
  CalendarMonth as BookingsIcon,
  DesignServices as ServicesIcon,
  PhotoLibrary as PostsIcon,
  VerifiedUser as VerificationIcon,
} from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { bookingService, providerService } from '../../../services/sbms';
import { formatMoney } from '../../../utils/constants';

const ProviderDashboard = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      providerService.myProfile(),
      providerService.stats().catch(() => null),
      bookingService.list({ limit: 5 }).catch(() => ({ data: [] })),
    ])
      .then(([profileData, statsData, bookingData]) => {
        setProfile(profileData);
        setStats(statsData);
        setBookings(bookingData?.data || []);
      })
      .catch((err) => setError(err.message || 'Unable to load your dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullScreen message="Loading provider dashboard…" />;

  const cards = [
    {
      title: 'Bookings',
      value: stats?.active_bookings ?? bookings.length,
      icon: <BookingsIcon color="primary" />,
      path: '/provider/bookings',
    },
    {
      title: 'Services',
      value: stats?.active_services ?? '—',
      icon: <ServicesIcon color="primary" />,
      path: '/provider/services',
    },
    {
      title: 'Portfolio posts',
      value: stats?.published_posts ?? '—',
      icon: <PostsIcon color="primary" />,
      path: '/provider/posts',
    },
    {
      title: 'Verification',
      value: profile?.verification_level ? `Level ${profile.verification_level}` : 'Not started',
      icon: <VerificationIcon color="primary" />,
      path: '/provider/verification',
    },
  ];

  return (
    <Box>
      <PageTitle
        title={`Welcome${profile?.display_name ? `, ${profile.display_name}` : ''}`}
        subtitle="Manage your services, bookings and reputation."
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!profile && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Complete your provider profile to appear in search results.
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {cards.map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.title}>
            <Card>
              <CardActionArea onClick={() => navigate(card.path)}>
                <CardContent>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    {card.icon}
                    <Box>
                      <Typography variant="h5">{card.value}</Typography>
                      <Typography variant="body2" color="text.secondary">{card.title}</Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Typography variant="h6">Recent bookings</Typography>
                <Button size="small" onClick={() => navigate('/provider/bookings')}>View all</Button>
              </Stack>
              {bookings.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No bookings yet. Publish services and keep your availability on.
                </Typography>
              ) : (
                <Stack divider={<Box sx={{ borderBottom: 1, borderColor: 'divider' }} />} spacing={1.5}>
                  {bookings.map((booking) => (
                    <Stack key={booking.id} direction="row" justifyContent="space-between" alignItems="center">
                      <Box>
                        <Typography variant="body2" fontWeight={600}>{booking.service?.title}</Typography>
                        <Typography variant="caption" color="text.secondary">{booking.status}</Typography>
                      </Box>
                      <Typography variant="body2">{formatMoney(booking.total_minor ?? booking.price_minor, booking.currency)}</Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Profile health</Typography>
              <Stack spacing={1.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Public profile</Typography>
                  <Typography variant="body2">{profile?.is_public ? 'Visible' : 'Hidden'}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Availability</Typography>
                  <Typography variant="body2">{profile?.is_available ? 'Available' : 'Unavailable'}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Accepting bookings</Typography>
                  <Typography variant="body2">{profile?.accepting_bookings ? 'Yes' : 'No'}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Rating</Typography>
                  <Typography variant="body2">{Number(profile?.avg_rating || 0).toFixed(1)}</Typography>
                </Stack>
                <Button variant="outlined" onClick={() => navigate('/settings')}>Edit account</Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ProviderDashboard;
