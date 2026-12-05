import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Download as DownloadIcon } from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { platformService } from '../../../services/sbms';
import { formatMoney } from '../../../utils/constants';

const AdminReports = () => {
  const [range, setRange] = useState('30');
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setLoading(true);
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - Number(range));
    platformService
      .insights({ from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) })
      .then(setInsights)
      .catch((err) => setError(err.message || 'Unable to load reports'))
      .finally(() => setLoading(false));
  }, [range]);

  const requestExport = async (format) => {
    setError('');
    setNotice('');
    try {
      const job = await platformService.exportInsights({ format, filters: { range_days: Number(range) } });
      setNotice(`Export queued (${job?.id?.slice(0, 8) || 'job'}). It will be available once processed.`);
    } catch (err) {
      setError(err.message || 'Unable to queue the export');
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading reports…" />;

  const totals = insights?.totals || {};

  return (
    <Box>
      <PageTitle
        title="Reports"
        subtitle="Booking volume, completion and revenue by period."
        actions={
          <Stack direction="row" spacing={1}>
            <TextField select size="small" value={range} onChange={(event) => setRange(event.target.value)} sx={{ minWidth: 150 }}>
              <MenuItem value="7">Last 7 days</MenuItem>
              <MenuItem value="30">Last 30 days</MenuItem>
              <MenuItem value="90">Last 90 days</MenuItem>
            </TextField>
            <Button startIcon={<DownloadIcon />} onClick={() => requestExport('csv')}>CSV</Button>
            <Button startIcon={<DownloadIcon />} onClick={() => requestExport('pdf')}>PDF</Button>
          </Stack>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {notice && <Alert severity="success" sx={{ mb: 2 }}>{notice}</Alert>}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Bookings', value: totals.bookings ?? 0 },
          { label: 'Completed', value: totals.completed ?? 0 },
          { label: 'Cancelled', value: totals.cancelled ?? 0 },
          { label: 'No shows', value: totals.no_shows ?? 0 },
          { label: 'Revenue', value: formatMoney(totals.revenue_minor ?? 0) },
        ].map((stat) => (
          <Grid item xs={6} md={2.4} key={stat.label}>
            <Card>
              <CardContent>
                <Typography variant="h6">{stat.value}</Typography>
                <Typography variant="caption" color="text.secondary">{stat.label}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 2 }}>Daily activity</Typography>
          {insights?.series?.length ? (
            <Stack divider={<Box sx={{ borderBottom: 1, borderColor: 'divider' }} />} spacing={1}>
              {insights.series.map((row) => (
                <Stack key={row.day} direction="row" justifyContent="space-between">
                  <Typography variant="body2">{row.day}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {row.bookings} bookings · {formatMoney(row.revenue_minor)}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">No activity in this period.</Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default AdminReports;
