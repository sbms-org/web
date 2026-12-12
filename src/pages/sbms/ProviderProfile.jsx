import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography,
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  PlayArrow as PlayIcon,
  Star as StarIcon,
  Verified as VerifiedIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { catalogService, providerService, showcaseService } from '../../services/sbms';
import { formatDuration, formatMoney } from '../../utils/constants';

const ProviderProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [provider, setProvider] = useState(null);
  const [services, setServices] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      providerService.profile(id),
      catalogService.services({ provider_id: id, limit: 50 }),
      showcaseService.feed({ provider_id: id, limit: 6 }).catch(() => ({ items: [] })),
    ])
      .then(([profile, serviceResult, postResult]) => {
        if (!active) return;
        setProvider(profile);
        setServices(serviceResult?.data || []);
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

  if (loading) return <LoadingSpinner fullScreen message="Loading provider…" />;
  if (error) return <EmptyState title="Provider unavailable" description={error} />;
  if (!provider) return <EmptyState title="Provider not found" />;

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
                <Avatar sx={{ width: 88, height: 88, bgcolor: 'primary.main', fontSize: 32 }}>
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
