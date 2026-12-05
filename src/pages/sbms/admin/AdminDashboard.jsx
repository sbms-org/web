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
  Assessment as ReportsIcon,
  Category as CategoryIcon,
  People as PeopleIcon,
  VerifiedUser as VerifyIcon,
} from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { platformService } from '../../../services/sbms';
import { formatMoney } from '../../../utils/constants';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [insights, setInsights] = useState(null);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      platformService.insights().catch(() => null),
      platformService.verifications({ status: 'pending' }).catch(() => []),
    ])
      .then(([insightData, verifications]) => {
        setInsights(insightData);
        setPending((verifications || []).length);
      })
      .catch((err) => setError(err.message || 'Unable to load platform metrics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullScreen message="Loading admin overview…" />;

  const totals = insights?.totals || {};

  return (
    <Box>
      <PageTitle title="Platform overview" subtitle="Operational health across ServiceBook." />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {[
          { label: 'Bookings', value: totals.bookings ?? 0 },
          { label: 'Completed', value: totals.completed ?? 0 },
          { label: 'Cancelled', value: totals.cancelled ?? 0 },
          { label: 'Revenue', value: formatMoney(totals.revenue_minor ?? 0) },
        ].map((stat) => (
          <Grid item xs={6} md={3} key={stat.label}>
            <Card>
              <CardContent>
                <Typography variant="h5" fontWeight={700}>{stat.value}</Typography>
                <Typography variant="body2" color="text.secondary">{stat.label}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {[
          { title: 'Verification queue', value: pending, icon: <VerifyIcon color="primary" />, path: '/admin/verifications' },
          { title: 'Users', value: 'Manage', icon: <PeopleIcon color="primary" />, path: '/admin/users' },
          { title: 'Categories', value: 'Manage', icon: <CategoryIcon color="primary" />, path: '/admin/categories' },
          { title: 'Reports', value: 'View', icon: <ReportsIcon color="primary" />, path: '/admin/reports' },
        ].map((card) => (
          <Grid item xs={12} sm={6} md={3} key={card.title}>
            <Card>
              <CardActionArea onClick={() => navigate(card.path)}>
                <CardContent>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    {card.icon}
                    <Box>
                      <Typography variant="h6">{card.value}</Typography>
                      <Typography variant="body2" color="text.secondary">{card.title}</Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Card>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h6">Bookings by day</Typography>
            <Button size="small" onClick={() => navigate('/admin/reports')}>Full reports</Button>
          </Stack>
          {insights?.series?.length ? (
            <Stack divider={<Box sx={{ borderBottom: 1, borderColor: 'divider' }} />} spacing={1}>
              {insights.series.slice(-14).map((row) => (
                <Stack key={row.day} direction="row" justifyContent="space-between">
                  <Typography variant="body2">{row.day}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {row.bookings} bookings · {formatMoney(row.revenue_minor)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No booking activity in the reporting window.
            </Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default AdminDashboard;
