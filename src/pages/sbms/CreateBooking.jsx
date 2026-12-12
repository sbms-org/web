import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
import { LocationOn as LocationOnIcon } from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import MapView from '../../components/common/MapView';
import { bookingService, catalogService, providerService } from '../../services/sbms';
import { BOOKING_MODES, formatDuration, formatMoney } from '../../utils/constants';

const CreateBooking = () => {
  const { serviceId } = useParams();
  const navigate = useNavigate();
  const [service, setService] = useState(null);
  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    date: '',
    time: '',
    mode: 'provider_comes',
    address_text: '',
    landmark: '',
    note: '',
    lat: null,
    lng: null,
  });
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let active = true;
    catalogService
      .service(serviceId)
      .then(async (result) => {
        if (!active) return;
        setService(result);
        try {
          const profile = await providerService.profile(result.provider_id);
          if (active) setProvider(profile);
        } catch {
          // provider profile is optional for the booking form
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load this service');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [serviceId]);

  const update = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const pickLocation = (lat, lng) =>
    setForm((prev) => ({ ...prev, lat, lng }));

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        pickLocation(position.coords.latitude, position.coords.longitude);
        setLocating(false);
      },
      () => {
        setError('Location permission was denied. You can type the address or pick a pin on the map.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const pickerCenter = () => {
    if (form.lat != null && form.lng != null) return [form.lat, form.lng];
    if (provider?.home_lat != null && provider?.home_lng != null) {
      return [Number(provider.home_lat), Number(provider.home_lng)];
    }
    return undefined;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.date || !form.time) {
      setError('Choose a date and time.');
      return;
    }
    const startsAt = new Date(`${form.date}T${form.time}`);
    if (Number.isNaN(startsAt.getTime())) {
      setError('Invalid date or time.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const booking = await bookingService.create({
        service_id: serviceId,
        starts_at: startsAt.toISOString(),
        mode: form.mode,
        landmark: form.landmark || undefined,
        address_text: form.address_text || undefined,
        note: form.note || undefined,
        ...(form.lat != null && form.lng != null
          ? { lat: form.lat, lng: form.lng }
          : {}),
      });
      navigate(`/bookings/${booking.id}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create the booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading service…" />;
  if (!service) {
    return (
      <Box>
        <Alert severity="error">{error || 'Service not found'}</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <PageTitle title="Request a booking" subtitle="Choose when and how the service should happen." />

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
              <Box component="form" onSubmit={submit}>
                <Stack spacing={2.5}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      label="Date"
                      type="date"
                      value={form.date}
                      onChange={update('date')}
                      InputLabelProps={{ shrink: true }}
                      required
                      fullWidth
                    />
                    <TextField
                      label="Time"
                      type="time"
                      value={form.time}
                      onChange={update('time')}
                      InputLabelProps={{ shrink: true }}
                      required
                      fullWidth
                    />
                  </Stack>

                  <TextField select label="How should it happen?" value={form.mode} onChange={update('mode')} fullWidth>
                    {BOOKING_MODES.map((mode) => (
                      <MenuItem key={mode.value} value={mode.value}>
                        {mode.label}
                      </MenuItem>
                    ))}
                  </TextField>

                  <TextField
                    label="Address"
                    value={form.address_text}
                    onChange={update('address_text')}
                    fullWidth
                    placeholder="Building, street, area"
                  />
                  <TextField
                    label="Landmark"
                    value={form.landmark}
                    onChange={update('landmark')}
                    fullWidth
                    placeholder="A nearby landmark to help the provider find you"
                  />

                  <Box>
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      sx={{ mb: 1 }}
                    >
                      <Typography variant="body2" color="text.secondary">
                        Pin the exact place on the map (optional)
                      </Typography>
                      <Button
                        size="small"
                        startIcon={<LocationOnIcon />}
                        onClick={useMyLocation}
                        disabled={locating}
                      >
                        {locating ? 'Locating…' : 'Use my location'}
                      </Button>
                    </Stack>
                    <MapView
                      height={240}
                      pick={
                        form.lat != null && form.lng != null
                          ? { lat: form.lat, lng: form.lng }
                          : null
                      }
                      center={pickerCenter()}
                      onPick={pickLocation}
                      zoom={14}
                    />
                    {form.lat != null && form.lng != null && (
                      <Typography variant="caption" color="text.secondary">
                        Pin: {Number(form.lat).toFixed(5)}, {Number(form.lng).toFixed(5)}
                      </Typography>
                    )}
                  </Box>
                  <TextField
                    label="Notes for the provider"
                    value={form.note}
                    onChange={update('note')}
                    fullWidth
                    multiline
                    minRows={3}
                  />

                  <Button type="submit" variant="contained" size="large" disabled={submitting}>
                    {submitting ? 'Sending request…' : 'Send booking request'}
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                Booking summary
              </Typography>
              <Typography variant="h6" sx={{ mt: 0.5 }}>
                {service.name_en || service.title}
              </Typography>
              {service.name_am && (
                <Typography variant="body2" fontWeight={600} color="text.secondary">
                  {service.name_am}
                </Typography>
              )}
              {provider && (
                <Typography variant="body2" color="text.secondary">
                  with {provider.display_name}
                </Typography>
              )}
              <Stack spacing={1} sx={{ mt: 2 }}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Duration</Typography>
                  <Typography variant="body2">
                    {service.duration_min ? formatDuration(service.duration_min) : 'Flexible'}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Price</Typography>
                  <Typography variant="subtitle1" fontWeight={600}>
                    {service.base_price_minor == null
                      ? 'Price on request'
                      : formatMoney(service.base_price_minor, service.currency)}
                  </Typography>
                </Stack>
              </Stack>
              {(service.description_en || service.description) && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                  {service.description_en || service.description}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CreateBooking;
