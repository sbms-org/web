import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  LocationOn as LocationOnIcon,
  Star as StarIcon,
  Verified as VerifiedIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import MapView from '../../components/common/MapView';
import { catalogService, providerService } from '../../services/sbms';
import { localized } from '../../utils/constants';

const SearchResults = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const categoryId = params.get('category_id') || '';
  const minRating = params.get('min_rating') || '';
  const available = params.get('is_available') || '';
  const lat = params.get('lat') || '';
  const lng = params.get('lng') || '';

  const query = useMemo(
    () => ({
      category_id: categoryId || undefined,
      min_rating: minRating || undefined,
      is_available: available || undefined,
      lat: lat || undefined,
      lng: lng || undefined,
      radius_km: lat && lng ? 20 : undefined,
      limit: 50,
    }),
    [categoryId, minRating, available, lat, lng],
  );

  useEffect(() => {
    catalogService.categories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    providerService
      .search(query)
      .then((result) => {
        if (active) {
          setProviders(Array.isArray(result) ? result : result?.data || []);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Search failed');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const useNearMe = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const next = new URLSearchParams(params);
        next.set('lat', position.coords.latitude.toFixed(5));
        next.set('lng', position.coords.longitude.toFixed(5));
        setParams(next, { replace: true });
        setLocating(false);
      },
      () => {
        setError('Location permission was denied. You can still browse all providers.');
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const markers = useMemo(
    () =>
      providers
        .filter(
          (provider) =>
            provider.home_lat != null && provider.home_lng != null,
        )
        .map((provider) => ({
          id: provider.id,
          lat: provider.home_lat,
          lng: provider.home_lng,
          label: provider.display_name,
        })),
    [providers],
  );

  const mapCenter = useMemo(() => {
    if (lat && lng) return [Number(lat), Number(lng)];
    return undefined;
  }, [lat, lng]);

  return (
    <Box>
      <PageTitle title="Providers" subtitle="Filter by category, rating and availability." />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <TextField
            select
            fullWidth
            size="small"
            label="Category"
            value={categoryId}
            onChange={(event) => updateFilter('category_id', event.target.value)}
          >
            <MenuItem value="">All categories</MenuItem>
            {categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {localized(category, 'name')}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <TextField
            select
            fullWidth
            size="small"
            label="Minimum rating"
            value={minRating}
            onChange={(event) => updateFilter('min_rating', event.target.value)}
          >
            <MenuItem value="">Any rating</MenuItem>
            {[3, 4, 4.5].map((value) => (
              <MenuItem key={value} value={value}>{value}+ stars</MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <TextField
            select
            fullWidth
            size="small"
            label="Availability"
            value={available}
            onChange={(event) => updateFilter('is_available', event.target.value)}
          >
            <MenuItem value="">Any</MenuItem>
            <MenuItem value="true">Available now</MenuItem>
          </TextField>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ height: '100%' }}>
            <Button
              variant={lat && lng ? 'contained' : 'outlined'}
              startIcon={<LocationOnIcon />}
              onClick={useNearMe}
              disabled={locating}
              fullWidth
            >
              {locating ? 'Locating…' : lat && lng ? 'Near me on' : 'Near me'}
            </Button>
            {lat && lng && (
              <Button
                size="small"
                onClick={() => {
                  const next = new URLSearchParams(params);
                  next.delete('lat');
                  next.delete('lng');
                  setParams(next, { replace: true });
                }}
              >
                Clear
              </Button>
            )}
          </Stack>
        </Grid>
      </Grid>

      {!loading && !error && providers.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ pb: 0 }}>
            <Typography variant="overline" color="text.secondary">
              Map view
            </Typography>
          </CardContent>
          <Box sx={{ p: 2 }}>
            <MapView
              markers={markers}
              center={mapCenter}
              height={340}
              onMarkerClick={(marker) => navigate(`/providers/${marker.id}`)}
            />
          </Box>
        </Card>
      )}

      {loading ? (
        <LoadingSpinner message="Searching providers…" />
      ) : error ? (
        <EmptyState title="Search failed" description={error} />
      ) : providers.length === 0 ? (
        <EmptyState title="No providers match" description="Try removing a filter or browsing another category." />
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
                          <Typography variant="subtitle1" fontWeight={600} noWrap>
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
    </Box>
  );
};

export default SearchResults;
