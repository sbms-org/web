import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Chip,
  Grid,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { Search as SearchIcon, Star as StarIcon, Verified as VerifiedIcon } from '@mui/icons-material';
import PlayIcon from '@mui/icons-material/PlayArrow';
import PageTitle from '../../components/common/PageTitle';
import EmptyState from '../../components/common/EmptyState';
import { catalogService, providerService, showcaseService } from '../../services/sbms';
import { localized } from '../../utils/constants';

const Explore = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [cats, provs, posts] = await Promise.allSettled([
          catalogService.categories(),
          providerService.search({ limit: 8 }),
          showcaseService.feed({ limit: 6 }),
        ]);
        if (!active) return;
        if (cats.status === 'fulfilled') setCategories(cats.value || []);
        if (provs.status === 'fulfilled') {
          const value = provs.value;
          setProviders(Array.isArray(value) ? value : value?.data || []);
        }
        if (posts.status === 'fulfilled') setFeed(posts.value?.items || []);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load the marketplace');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Box>
      <PageTitle
        title="Find a trusted professional"
        subtitle="Browse verified providers, compare services and book with confidence."
        actions={
          <Button variant="contained" startIcon={<SearchIcon />} onClick={() => navigate('/search')}>
            Search providers
          </Button>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box
        sx={{
          p: { xs: 2, sm: 3 },
          mb: 4,
          borderRadius: 3,
          color: '#fff',
          background: 'linear-gradient(120deg, #1D61E7 0%, #3852B4 100%)',
        }}
      >
        <Typography variant="h5" fontWeight={700}>
          Book help in minutes
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.9, mt: 0.5, maxWidth: 560 }}>
          From home repairs to personal services, ServiceBook connects you with
          verified providers near you.
        </Typography>
        <Button
          variant="contained"
          color="inherit"
          sx={{ mt: 2, color: 'primary.main' }}
          onClick={() => navigate('/search')}
        >
          Explore services
        </Button>
      </Box>

      <Typography variant="h6" sx={{ mb: 2 }}>
        Categories
      </Typography>
      {loading ? (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {[1, 2, 3, 4].map((key) => (
            <Grid item xs={6} sm={3} key={key}>
              <Skeleton variant="rounded" height={92} />
            </Grid>
          ))}
        </Grid>
      ) : categories.length === 0 ? (
        <EmptyState title="No categories yet" description="Categories will appear once the administrator publishes them." />
      ) : (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {categories.map((category) => (
            <Grid item xs={6} sm={3} key={category.id}>
              <Card>
                <CardActionArea onClick={() => navigate(`/search?category_id=${category.id}`)} sx={{ p: 2 }}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                      {(localized(category, 'name') || '?').slice(0, 1)}
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle2">{localized(category, 'name')}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {category.name_am && category.name_am !== localized(category, 'name')
                          ? category.name_am
                          : 'Browse providers'}
                      </Typography>
                    </Box>
                  </Stack>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Typography variant="h6" sx={{ mb: 2 }}>
        Top rated providers
      </Typography>
      {loading ? (
        <Grid container spacing={2}>
          {[1, 2, 3].map((key) => (
            <Grid item xs={12} sm={6} md={4} key={key}>
              <Skeleton variant="rounded" height={150} />
            </Grid>
          ))}
        </Grid>
      ) : providers.length === 0 ? (
        <EmptyState title="No providers listed yet" description="Providers will appear here after they complete their profile." />
      ) : (
        <Grid container spacing={2}>
          {providers.map((provider) => (
            <Grid item xs={12} sm={6} md={4} key={provider.id}>
              <Card>
                <CardActionArea onClick={() => navigate(`/providers/${provider.id}`)}>
                  <CardContent>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar sx={{ width: 52, height: 52, bgcolor: 'secondary.main' }}>
                        {provider.display_name?.slice(0, 1) || 'P'}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Typography variant="subtitle1" noWrap fontWeight={600}>
                            {provider.display_name}
                          </Typography>
                          {Number(provider.verification_level) > 0 && (
                            <VerifiedIcon fontSize="small" color="primary" />
                          )}
                        </Stack>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <StarIcon fontSize="small" sx={{ color: 'warning.main' }} />
                          <Typography variant="body2" color="text.secondary">
                            {Number(provider.avg_rating || 0).toFixed(1)} · {provider.total_bookings || 0} bookings
                          </Typography>
                        </Stack>
                      </Box>
                    </Stack>
                    <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                      <Chip size="small" label={provider.is_available ? 'Available' : 'Unavailable'} color={provider.is_available ? 'success' : 'default'} />
                      {provider.distance_km != null && (
                        <Chip size="small" variant="outlined" label={`${Number(provider.distance_km).toFixed(1)} km`} />
                      )}
                    </Stack>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {feed.length > 0 && (
        <>
          <Typography variant="h6" sx={{ mt: 4, mb: 2 }}>
            Recent work
          </Typography>
          <Grid container spacing={2}>
            {feed.map((post) => (
              <Grid item xs={12} sm={6} md={4} key={post.id}>
                <Card>
                  <CardActionArea onClick={() => navigate(`/providers/${post.provider?.id}`)}>
                    {Array.isArray(post.media) && post.media.length > 0 && (
                      post.media[0].media_type === 'video' ? (
                        <Box
                          sx={{
                            height: 160,
                            bgcolor: 'action.hover',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <PlayIcon sx={{ fontSize: 42, color: 'text.secondary' }} />
                        </Box>
                      ) : (
                        <CardMedia
                          component="img"
                          height="160"
                          image={post.media[0].url}
                          alt={post.title_en || 'Work post media'}
                          loading="lazy"
                        />
                      )
                    )}
                    <CardContent>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {post.title_en || post.caption || 'Completed job'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }} noWrap>
                        {post.provider?.display_name || 'Provider'}
                      </Typography>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Box>
  );
};

export default Explore;
