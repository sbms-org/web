import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Rating,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  ChatBubbleOutline as MessageIcon,
  CheckCircle as ConfirmIcon,
  Close as DeclineIcon,
  DirectionsCar as OnTheWayIcon,
  QrCode2 as CodeIcon,
  ReportProblem as ReportIcon,
  Star as StarIcon,
  WorkOutline as PostsIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusChip from '../../components/common/StatusChip';
import { bookingService, communicationService } from '../../services/sbms';
import {
  formatDate,
  formatMoney,
  MODE_LABELS,
} from '../../utils/constants';

const BookingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);

  const [booking, setBooking] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [actions, setActions] = useState([]);
  const [offers, setOffers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [checkInCode, setCheckInCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [b, t, a, o, r] = await Promise.all([
        bookingService.get(id),
        bookingService.timeline(id).catch(() => []),
        bookingService.actions(id).catch(() => ({ actions: [] })),
        bookingService.offers(id).catch(() => []),
        bookingService.reviews(id).catch(() => []),
      ]);
      setBooking(b);
      setTimeline(t || []);
      setActions(a?.actions || []);
      setOffers(o || []);
      setReviews(r || []);
    } catch (err) {
      setError(err.message || 'Unable to load this booking');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn, successMessage) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
      setNotice(successMessage);
      await load();
    } catch (err) {
      setError(err.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading booking…" />;
  if (!booking) {
    return (
      <Box>
        <Alert severity="error">{error || 'Booking not found'}</Alert>
      </Box>
    );
  }

  const isProviderSide =
    booking.provider_user_id === user?.id || booking.assigned_staff_id === user?.id;
  const isClientSide = booking.client_id === user?.id;
  const has = (action) => actions.includes(action);
  const completed = ['completed', 'settled'].includes(booking.status);
  const myReview = reviews.find((review) => review.reviewer_id === user?.id);
  const reviewWindowClosed = (() => {
    const raw = booking.completed_at || booking.settled_at || booking.ends_at;
    const finished = raw ? new Date(raw) : null;
    if (!finished || Number.isNaN(finished.getTime())) return false;
    return Date.now() > finished.getTime() + 14 * 24 * 60 * 60 * 1000;
  })();

  const generateCode = async (type) => {
    setBusy(true);
    setError('');
    try {
      const result = await bookingService.createCheckInCode(id, type);
      setGeneratedCode(result?.code || result?.check_in_code || '');
      setNotice(`Share this ${type} code with the client.`);
    } catch (err) {
      setError(err.message || 'Unable to create a check-in code');
    } finally {
      setBusy(false);
    }
  };

  const submitCheckIn = async (type) => {
    setBusy(true);
    setError('');
    try {
      await bookingService.checkIn(id, { type, code: checkInCode });
      setCheckInCode('');
      setNotice('Checked in successfully.');
      await load();
    } catch (err) {
      setError(err.message || 'Check-in failed');
    } finally {
      setBusy(false);
    }
  };

  const openMessages = async () => {
    setBusy(true);
    setError('');
    try {
      const conversation = await communicationService.createConversation({
        context_type: 'booking',
        context_id: id,
      });
      navigate(`/messages?conversation=${conversation.id}`);
    } catch (err) {
      setError(err.message || 'Unable to open the conversation');
    } finally {
      setBusy(false);
    }
  };

  const submitReview = async () => {    setBusy(true);
    setError('');
    try {
      await bookingService.createReview(id, {
        rating: reviewRating,
        comment: reviewComment || undefined,
      });
      setReviewOpen(false);
      setNotice('Thanks for your review.');
      await load();
    } catch (err) {
      setError(err.message || 'Unable to submit the review');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <PageTitle
        title={booking.service?.title || 'Booking'}
        subtitle={`${booking.provider?.display_name || 'Provider'} · ${formatDate(booking.starts_at)}`}
        actions={
          <Stack direction="row" spacing={1}>
            {(isClientSide || isProviderSide) && (
              <Button
                startIcon={<MessageIcon />}
                onClick={openMessages}
                disabled={busy}
              >
                Message
              </Button>
            )}
            <Button onClick={() => navigate(-1)}>Back</Button>
          </Stack>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {notice && <Alert severity="success" sx={{ mb: 2 }}>{notice}</Alert>}

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                <Typography variant="h6">Booking details</Typography>
                <StatusChip status={booking.status} />
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={6} sm={4}>
                  <Typography variant="caption" color="text.secondary">When</Typography>
                  <Typography variant="body2">{formatDate(booking.starts_at)}</Typography>
                </Grid>
                <Grid item xs={6} sm={4}>
                  <Typography variant="caption" color="text.secondary">Mode</Typography>
                  <Typography variant="body2">{MODE_LABELS[booking.mode] || booking.mode}</Typography>
                </Grid>
                <Grid item xs={6} sm={4}>
                  <Typography variant="caption" color="text.secondary">Total</Typography>
                  <Typography variant="body2">
                    {formatMoney(booking.total_minor ?? booking.price_minor, booking.currency)}
                  </Typography>
                </Grid>
                {booking.location?.address_text && (
                  <Grid item xs={12} sm={8}>
                    <Typography variant="caption" color="text.secondary">Address</Typography>
                    <Typography variant="body2">
                      {booking.location.address_text}
                      {booking.location.landmark ? ` (${booking.location.landmark})` : ''}
                    </Typography>
                  </Grid>
                )}
                {booking.meeting_place && (
                  <Grid item xs={12} sm={4}>
                    <Typography variant="caption" color="text.secondary">Meeting place</Typography>
                    <Typography variant="body2">{booking.meeting_place.name}</Typography>
                  </Grid>
                )}
                {booking.note && (
                  <Grid item xs={12}>
                    <Typography variant="caption" color="text.secondary">Note</Typography>
                    <Typography variant="body2">{booking.note}</Typography>
                  </Grid>
                )}
              </Grid>

              {(has('confirm') || has('decline') || has('cancel') || has('on_the_way') || has('reschedule')) && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Actions</Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {has('confirm') && (
                      <Button
                        variant="contained"
                        startIcon={<ConfirmIcon />}
                        disabled={busy}
                        onClick={() => run(() => bookingService.confirm(id), 'Booking confirmed.')}
                      >
                        Confirm
                      </Button>
                    )}
                    {has('decline') && (
                      <Button
                        color="error"
                        variant="outlined"
                        startIcon={<DeclineIcon />}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm('Decline this booking request?')) {
                            run(() => bookingService.decline(id), 'Booking declined.');
                          }
                        }}
                      >
                        Decline
                      </Button>
                    )}
                    {has('on_the_way') && (
                      <Button
                        variant="outlined"
                        startIcon={<OnTheWayIcon />}
                        disabled={busy}
                        onClick={() => run(() => bookingService.onTheWay(id), 'Client notified that you are on the way.')}
                      >
                        On the way
                      </Button>
                    )}
                    {has('cancel') && (
                      <Button
                        color="error"
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm('Cancel this booking?')) {
                            run(() => bookingService.cancel(id), 'Booking cancelled.');
                          }
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                    {has('reschedule') && (
                      <Button
                        variant="outlined"
                        disabled={busy}
                        onClick={() => {
                          const value = window.prompt('New date and time (YYYY-MM-DDTHH:mm)');
                          if (value) {
                            const date = new Date(value);
                            if (!Number.isNaN(date.getTime())) {
                              run(
                                () => bookingService.reschedule(id, { starts_at: date.toISOString() }),
                                'Booking rescheduled.',
                              );
                            }
                          }
                        }}
                      >
                        Reschedule
                      </Button>
                    )}
                  </Stack>
                </>
              )}

              {(isProviderSide || isClientSide) && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Check-in</Typography>
                  {isProviderSide && (
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                      <Button size="small" startIcon={<CodeIcon />} disabled={busy} onClick={() => generateCode('arrive')}>
                        Arrival code
                      </Button>
                      <Button size="small" startIcon={<CodeIcon />} disabled={busy} onClick={() => generateCode('finish')}>
                        Finish code
                      </Button>
                    </Stack>
                  )}
                  {generatedCode && (
                    <Alert severity="info" sx={{ mb: 1 }}>
                      Code: <strong>{generatedCode}</strong>
                    </Alert>
                  )}
                  {isClientSide && (
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                      <TextField
                        size="small"
                        label="Enter check-in code"
                        value={checkInCode}
                        onChange={(event) => setCheckInCode(event.target.value)}
                      />
                      <Button variant="outlined" disabled={busy || !checkInCode} onClick={() => submitCheckIn('arrive')}>
                        Check in
                      </Button>
                      <Button variant="outlined" disabled={busy || !checkInCode} onClick={() => submitCheckIn('finish')}>
                        Check out
                      </Button>
                    </Stack>
                  )}
                </>
              )}

              {completed && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>
                    Rating &amp; review
                  </Typography>
                  {isClientSide &&
                    (myReview ? (
                      <Alert severity="success">You reviewed this booking.</Alert>
                    ) : reviewWindowClosed ? (
                      <Typography variant="body2" color="text.secondary">
                        The 14-day review window for this booking has closed.
                      </Typography>
                    ) : (
                      <Button startIcon={<StarIcon />} onClick={() => setReviewOpen(true)}>
                        Rate the provider
                      </Button>
                    ))}
                  {isProviderSide && (
                    <>
                      {reviews.length === 0 && (
                        <Typography variant="body2" color="text.secondary">
                          Clients can review this completed booking.
                        </Typography>
                      )}
                      <Button
                        startIcon={<PostsIcon />}
                        onClick={() => navigate(`/provider/posts?booking=${booking.id}`)}
                      >
                        Create work post from this job
                      </Button>
                    </>
                  )}
                </>
              )}

              <Divider sx={{ my: 2 }} />
              <Button
                color="error"
                variant="text"
                startIcon={<ReportIcon />}
                onClick={() => navigate(`/support?booking=${booking.id}`)}
              >
                Report an issue with this booking
              </Button>
            </CardContent>
          </Card>

          {reviews.length > 0 && (
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Reviews</Typography>
                <Stack spacing={2}>
                  {reviews.map((review) => (
                    <Box key={review.id}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Rating value={Number(review.rating)} readOnly size="small" />
                        <Typography variant="body2" fontWeight={600}>
                          {review.reviewer_id === user?.id
                            ? 'Your review'
                            : isClientSide
                              ? 'Provider review'
                              : 'Client review'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(review.created_at)}
                        </Typography>
                      </Stack>
                      {review.comment && <Typography variant="body2">{review.comment}</Typography>}
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          )}
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Timeline</Typography>
              {timeline.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No events yet.</Typography>
              ) : (
                <Stack spacing={2}>
                  {timeline.map((event) => (
                    <Box key={event.id}>
                      <Typography variant="body2" fontWeight={600}>
                        {event.to_status || event.from_status}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(event.occurred_at)}
                        {event.reason ? ` · ${event.reason}` : ''}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>

          {offers.length > 0 && (
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Offers</Typography>
                <Stack spacing={1.5}>
                  {offers.map((offer) => (
                    <Box key={offer.id}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="body2">{formatMoney(offer.amount_minor, offer.currency)}</Typography>
                        <Chip size="small" label={offer.status} />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        {offer.created_by_name} · {formatDate(offer.created_at)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Rate the provider</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Rating
              value={reviewRating}
              onChange={(_, value) => setReviewRating(value || 5)}
            />
            <TextField
              label="Comment"
              value={reviewComment}
              onChange={(event) => setReviewComment(event.target.value)}
              multiline
              minRows={3}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={submitReview} disabled={busy}>
            Submit review
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BookingDetail;
