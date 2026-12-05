import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Box,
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
import { Star as StarIcon, Verified as VerifiedIcon } from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { catalogService, providerService } from '../../services/sbms';

const SearchResults = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const categoryId = params.get('category_id') || '';
  const minRating = params.get('min_rating') || '';
  const available = params.get('is_available') || '';

  const query = useMemo(
    () => ({
      category_id: categoryId || undefined,
      min_rating: minRating || undefined,
      is_available: available || undefined,
      limit: 50,
    }),
    [categoryId, minRating, available],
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
        if (active) setProviders(result?.data || []);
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

  return (
    <Box>
      <PageTitle title="Providers" subtitle="Filter by category, rating and availability." />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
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
                {category.name_en || category.name_am}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid item xs={12} sm={4}>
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
        <Grid item xs={12} sm={4}>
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
      </Grid>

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
