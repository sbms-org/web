import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  CalendarMonth as CalendarIcon,
  ChatBubbleOutline as MessageIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusChip from '../../components/common/StatusChip';
import { bookingService, communicationService } from '../../services/sbms';
import { BOOKING_STATUSES, BOOKING_STATUS_LABELS, formatDate, formatMoney, MODE_LABELS } from '../../utils/constants';

const Bookings = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState('');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openingMessagesId, setOpeningMessagesId] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    bookingService
      .list({ status: status || undefined, limit: 50 })
      .then((result) => {
        if (active) setBookings(result?.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load bookings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status]);

  const summary = useMemo(() => {
    const upcoming = bookings.filter((b) => ['requested', 'offered', 'confirmed', 'in_progress'].includes(b.status));
    return { total: bookings.length, upcoming: upcoming.length };
  }, [bookings]);

  const openMessages = async (event, bookingId) => {
    event.stopPropagation();
    setOpeningMessagesId(bookingId);
    setError('');
    try {
      const conversation = await communicationService.createConversation({
        context_type: 'booking',
        context_id: bookingId,
      });
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (err) {
      setError(err.message || 'Unable to open the conversation');
    } finally {
      setOpeningMessagesId('');
    }
  };

  return (
    <Box>
      <PageTitle
        title="Bookings"
        subtitle={`${summary.upcoming} upcoming · ${summary.total} total`}
        actions={
          <TextField
            select
            size="small"
            label="Status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">All statuses</MenuItem>
            {BOOKING_STATUSES.map((value) => (
              <MenuItem key={value} value={value}>
                {BOOKING_STATUS_LABELS[value]}
              </MenuItem>
            ))}
          </TextField>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <LoadingSpinner message="Loading bookings…" />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<CalendarIcon sx={{ fontSize: 48 }} />}
          title="No bookings yet"
          description="When you request or receive a booking it will appear here."
        />
      ) : (
        <Grid container spacing={2}>
          {bookings.map((booking) => (
            <Grid item xs={12} md={6} key={booking.id}>
              <Card>
                <CardActionArea onClick={() => navigate(`/bookings/${booking.id}`)}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                      <Box>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {booking.service?.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {booking.provider?.display_name}
                        </Typography>
                      </Box>
                      <StatusChip status={booking.status} />
                    </Stack>
                    <Stack direction="row" spacing={2} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
                      <Typography variant="body2" color="text.secondary">
                        {formatDate(booking.starts_at)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {MODE_LABELS[booking.mode] || booking.mode}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {formatMoney(booking.total_minor ?? booking.price_minor, booking.currency)}
                      </Typography>
                    </Stack>
                  </CardContent>
                </CardActionArea>
                <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
                  <Button
                    size="small"
                    startIcon={<MessageIcon />}
                    disabled={openingMessagesId === booking.id}
                    onClick={(event) => openMessages(event, booking.id)}
                  >
                    {openingMessagesId === booking.id ? 'Opening…' : 'Message'}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default Bookings;
