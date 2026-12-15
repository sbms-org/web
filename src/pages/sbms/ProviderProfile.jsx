import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Rating,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  AutoAwesome as SparkleIcon,
  CheckCircle as CheckIcon,
  PlayArrow as PlayIcon,
  Refresh as RefreshIcon,
  Star as StarIcon,
  Verified as VerifiedIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { catalogService, providerService, showcaseService } from '../../services/sbms';
import { formatDate, formatDuration, formatMoney } from '../../utils/constants';

const ProviderProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewTotal, setReviewTotal] = useState(0);
  const [posts, setPosts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      providerService.profile(id),
      catalogService.services({ provider_id: id, limit: 50 }),
      providerService.reviews(id, { limit: 200 }).catch(() => ({ items: [], total: 0 })),
      showcaseService.feed({ provider_id: id, limit: 6 }).catch(() => ({ items: [] })),
    ])
      .then(([profile, serviceResult, reviewResult, postResult]) => {
        if (!active) return;
        setProvider(profile);
        setServices(serviceResult?.data || []);
        const reviewItems = Array.isArray(reviewResult?.items) ? reviewResult.items : [];
        setReviews(reviewItems);
        setReviewTotal(Number(reviewResult?.total ?? reviewItems.length));
        setPosts(postResult?.items || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load this provider');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let active = true;
    setSummaryLoading(true);
    providerService
      .reviewSummary(id)
      .then((result) => {
        if (active) setSummary(result || null);
      })
      .catch((err) => {
        if (active && err.status !== 404) {
          setSummaryError(err.message || 'Unable to load the AI summary');
        }
      })
      .finally(() => {
        if (active) setSummaryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const generateSummary = async (force = false) => {
    setSummaryBusy(true);
    setSummaryError('');
    try {
      if (summary && force) {
        const result = await providerService.refreshReviewSummary(id, true);
        setSummary(result?.summary || null);
      } else {
        try {
          const created = await providerService.createReviewSummary(id);
          setSummary(created || null);
        } catch (err) {
          if (err.status === 409) {
            const cached = err.details?.summary;
            setSummary(cached || (await providerService.reviewSummary(id)));
          } else {
            throw err;
          }
        }
      }
    } catch (err) {
      setSummaryError(err.message || 'Unable to generate a summary right now');
    } finally {
      setSummaryBusy(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading provider…" />;
  if (error) return <EmptyState title="Provider unavailable" description={error} />;
  if (!provider) return <EmptyState title="Provider not found" />;

  const averageRating = Number(provider.avg_rating || 0);
  const reviewCount = reviewTotal || Number(provider.rating_count || provider.total_reviews || 0);
  const hasReviews = reviews.length > 0;

  return (
    <Box>
      <PageTitle
        title={provider.display_name}
        subtitle={provider.headline || 'Verified service provider'}
        actions={
          <Button variant="outlined" onClick={() => navigate(-1)}>
            Back
          </Button>
        }
      />

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Stack alignItems="center" spacing={1.5} sx={{ textAlign: 'center' }}>
                <Avatar
                  src={provider.avatar_url || undefined}
                  sx={{ width: 88, height: 88, bgcolor: 'primary.main', fontSize: 32 }}
                >
                  {provider.display_name?.slice(0, 1) || 'P'}
                </Avatar>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Typography variant="h6">{provider.display_name}</Typography>
                  {Number(provider.verification_level) > 0 && (
                    <VerifiedIcon color="primary" fontSize="small" />
                  )}
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <StarIcon fontSize="small" sx={{ color: 'warning.main' }} />
                  <Typography variant="body2">
                    {Number(provider.avg_rating || 0).toFixed(1)} · {provider.total_bookings || 0} bookings
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1}>
                  <Chip size="small" label={provider.is_available ? 'Available' : 'Unavailable'} color={provider.is_available ? 'success' : 'default'} />
                  {provider.accepting_bookings ? (
                    <Chip size="small" color="primary" variant="outlined" label="Accepting bookings" />
                  ) : (
                    <Chip size="small" variant="outlined" label="Not accepting bookings" />
                  )}
                </Stack>
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Stack spacing={1}>
                {provider.years_experience > 0 && (
                  <Typography variant="body2" color="text.secondary">
                    {provider.years_experience} years of experience
                  </Typography>
                )}
                {provider.bio && <Typography variant="body2">{provider.bio}</Typography>}
                {provider.service_radius_m > 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Serves within {(Number(provider.service_radius_m) / 1000).toFixed(1)} km
                  </Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Services
          </Typography>
          {services.length === 0 ? (
            <EmptyState title="No services listed" description="This provider has not published any services yet." />
          ) : (
            <Stack spacing={2}>
              {services.map((service) => (
                <Card key={service.id}>
                  <CardContent>
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      spacing={2}
                    >
                      <Box>
                        <Typography variant="subtitle1" fontWeight={600}>
                          {service.name_en || service.title}
                        </Typography>
                        {service.name_am && (
                          <Typography variant="body2" fontWeight={600} color="text.secondary">
                            {service.name_am}
                          </Typography>
                        )}
                        {(service.description_en || service.description) && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            {service.description_en || service.description}
                          </Typography>
                        )}
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          {service.duration_min ? (
                            <Chip size="small" variant="outlined" label={formatDuration(service.duration_min)} />
                          ) : null}
                          {service.is_remote && <Chip size="small" color="info" label="Remote" />}
                        </Stack>
                      </Box>
                      <Stack alignItems={{ xs: 'flex-start', sm: 'flex-end' }} spacing={1}>
                        <Typography variant="h6">
                          {service.base_price_minor == null
                            ? 'Price on request'
                            : formatMoney(service.base_price_minor, service.currency)}
                        </Typography>
                        <Button
                          variant="contained"
                          startIcon={<CheckIcon />}
                          disabled={!provider.accepting_bookings}
                          onClick={() => navigate(`/book/${service.id}`)}
                        >
                          Book now
                        </Button>
                      </Stack>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}

          <Box component="section" sx={{ mt: 4 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              justifyContent="space-between"
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={1}
              sx={{ mb: 2 }}
            >
              <Box>
                <Typography variant="h6">What other clients say</Typography>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                  <Rating value={averageRating} readOnly precision={0.1} size="small" />
                  <Typography variant="body2" color="text.secondary">
                    {averageRating > 0 ? averageRating.toFixed(1) : 'New'} ·{' '}
                    {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                  </Typography>
                </Stack>
              </Box>
              <Chip
                icon={<StarIcon />}
                label="Verified client reviews"
                variant="outlined"
                color="primary"
                size="small"
              />
            </Stack>

            {summaryError && (
              <Alert severity="info" sx={{ mb: 2 }} onClose={() => setSummaryError('')}>
                {summaryError}
              </Alert>
            )}

            {!hasReviews ? (
              <EmptyState
                icon={<StarIcon sx={{ fontSize: 44 }} />}
                title="No client reviews yet"
                description="Reviews appear here after clients complete a booking with this provider."
              />
            ) : (
              <>
                {summaryLoading ? (
                  <Card sx={{ mb: 2.5, border: 1, borderColor: 'divider' }}>
                    <CardContent>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <CircularProgress size={20} />
                        <Typography variant="body2" color="text.secondary">
                          Checking for a saved review summary…
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                ) : summary ? (
                  <Card
                    sx={{
                      mb: 2.5,
                      border: 1,
                      borderColor: 'primary.light',
                      overflow: 'hidden',
                      background: (theme) =>
                        `linear-gradient(135deg, ${alpha(
                          theme.palette.primary.main,
                          0.1,
                        )}, ${alpha(theme.palette.info.main, 0.14)})`,
                    }}
                  >
                    <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
                      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                        <Box
                          sx={{
                            width: 42,
                            height: 42,
                            borderRadius: 2,
                            display: 'grid',
                            placeItems: 'center',
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText',
                            flexShrink: 0,
                          }}
                        >
                          <SparkleIcon />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle1" fontWeight={700}>
                            AI review summary
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Based on {summary.review_count || reviewCount} client reviews
                            {summary.model_used ? ` · ${summary.model_used}` : ''}
                          </Typography>
                        </Box>
                        {summary.is_stale && (
                          <Chip
                            size="small"
                            color="warning"
                            label="New reviews since this summary"
                          />
                        )}
                      </Stack>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                        {summary.summary_text}
                      </Typography>
                      <Stack
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        spacing={1}
                        sx={{ mt: 2 }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          {summary.updated_at
                            ? `Updated ${formatDate(summary.updated_at)}`
                            : 'Cached summary'}
                        </Typography>
                        <Button
                          size="small"
                          startIcon={
                            summaryBusy ? <CircularProgress size={14} /> : <RefreshIcon />
                          }
                          onClick={() => generateSummary(true)}
                          disabled={summaryBusy}
                        >
                          {summaryBusy ? 'Regenerating…' : 'Regenerate'}
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                ) : (
                  <Card
                    sx={{
                      mb: 2.5,
                      border: 1,
                      borderColor: 'primary.light',
                      overflow: 'hidden',
                      background: (theme) =>
                        `linear-gradient(135deg, ${alpha(
                          theme.palette.primary.main,
                          0.1,
                        )}, ${alpha(theme.palette.info.main, 0.14)})`,
                    }}
                  >
                    <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
                      <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={2}
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                      >
                        <Box
                          sx={{
                            width: 48,
                            height: 48,
                            borderRadius: 2.5,
                            display: 'grid',
                            placeItems: 'center',
                            bgcolor: 'primary.main',
                            color: 'primary.contrastText',
                            flexShrink: 0,
                          }}
                        >
                          <SparkleIcon />
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle1" fontWeight={700}>
                            See what clients highlight
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Generate a quick AI summary of all {reviewCount} client reviews —
                            strengths, recurring feedback and anything to know before booking.
                          </Typography>
                        </Box>
                        <Button
                          variant="contained"
                          startIcon={
                            summaryBusy ? <CircularProgress size={16} color="inherit" /> : <SparkleIcon />
                          }
                          onClick={() => generateSummary(false)}
                          disabled={summaryBusy}
                        >
                          {summaryBusy ? 'Summarizing…' : 'Summarize reviews'}
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                )}

                <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
                  Client reviews
                </Typography>
                <Stack spacing={1.5}>
                  {reviews.map((review) => (
                    <Card key={review.id}>
                      <CardContent>
                        <Stack direction="row" spacing={1.5} alignItems="flex-start">
                          <Avatar
                            src={review.reviewer_avatar_url || undefined}
                            sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText' }}
                          >
                            {(review.reviewer_name || 'C').slice(0, 1).toUpperCase()}
                          </Avatar>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Stack
                              direction={{ xs: 'column', sm: 'row' }}
                              justifyContent="space-between"
                              spacing={0.5}
                            >
                              <Box>
                                <Typography fontWeight={600}>
                                  {review.reviewer_name || 'Client'}
                                </Typography>
                                <Stack direction="row" spacing={1} alignItems="center">
                                  <Rating
                                    value={Number(review.rating) || 0}
                                    readOnly
                                    size="small"
                                  />
                                  <Typography variant="caption" color="text.secondary">
                                    {formatDate(review.created_at)}
                                  </Typography>
                                </Stack>
                              </Box>
                              {review.service_title && (
                                <Chip
                                  size="small"
                                  variant="outlined"
                                  label={review.service_title}
                                  sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
                                />
                              )}
                            </Stack>
                            {review.comment && (
                              <Typography
                                variant="body2"
                                sx={{ mt: 1, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}
                              >
                                {review.comment}
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              </>
            )}
          </Box>

          {posts.length > 0 && (
            <>
              <Typography variant="h6" sx={{ mt: 4, mb: 2 }}>
                Work posts
              </Typography>
              <Grid container spacing={2}>
                {posts.map((post) => {
                  const media = Array.isArray(post.media) ? post.media : [];
                  const cover = media.find((item) => item.media_type !== 'video');
                  const hasVideo = media.some((item) => item.media_type === 'video');
                  return (
                    <Grid item xs={12} sm={6} key={post.id}>
                      <Card sx={{ height: '100%' }}>
                        {cover ? (
                          <CardMedia
                            component="img"
                            height="150"
                            image={cover.url}
                            alt={post.title_en || 'Work post media'}
                            loading="lazy"
                          />
                        ) : hasVideo ? (
                          <Box
                            sx={{
                              height: 150,
                              bgcolor: 'action.hover',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <PlayIcon sx={{ fontSize: 40, color: 'text.secondary' }} />
                          </Box>
                        ) : null}
                        <CardContent>
                          <Typography variant="subtitle2" fontWeight={600} noWrap>
                            {post.title_en || post.caption || 'Completed work'}
                          </Typography>
                          {post.caption && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{
                                mt: 0.5,
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {post.caption}
                            </Typography>
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            </>
          )}
        </Grid>
      </Grid>
    </Box>
  );
};

export default ProviderProfile;
