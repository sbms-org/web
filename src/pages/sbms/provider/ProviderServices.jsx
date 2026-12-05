import { useEffect, useState } from 'react';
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
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import EmptyState from '../../../components/common/EmptyState';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { catalogService, providerService } from '../../../services/sbms';
import { formatDuration, formatMoney } from '../../../utils/constants';

const ProviderServices = () => {
  const [profile, setProfile] = useState(null);
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    category_id: '',
    title: '',
    description: '',
    base_price: '',
    duration_min: '',
    is_remote: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const profileData = await providerService.myProfile();
      setProfile(profileData);
      const [cats, serviceResult] = await Promise.all([
        catalogService.categories(),
        profileData
          ? catalogService.services({ provider_id: profileData.id, limit: 100 })
          : Promise.resolve({ data: [] }),
      ]);
      setCategories(cats || []);
      setServices(serviceResult?.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await catalogService.createService({
        category_id: form.category_id,
        title: form.title,
        description: form.description || undefined,
        base_price_minor: Math.round(Number(form.base_price) * 100),
        duration_min: form.duration_min ? Number(form.duration_min) : undefined,
        is_remote: form.is_remote,
      });
      setOpen(false);
      setForm({ category_id: '', title: '', description: '', base_price: '', duration_min: '', is_remote: false });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to create the service');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Deactivate this service?')) return;
    try {
      await catalogService.deleteService(id);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to deactivate the service');
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading services…" />;

  return (
    <Box>
      <PageTitle
        title="Services"
        subtitle="What clients can book from you."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)} disabled={!profile}>
            Add service
          </Button>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {!profile && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Create your provider profile from the verification page before adding services.
        </Alert>
      )}

      {services.length === 0 ? (
        <EmptyState title="No services yet" description="Add your first service so clients can book you." />
      ) : (
        <Grid container spacing={2}>
          {services.map((service) => (
            <Grid item xs={12} md={6} key={service.id}>
              <Card>
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" spacing={2}>
                    <Box>
                      <Typography variant="subtitle1" fontWeight={600}>{service.title}</Typography>
                      {service.description && (
                        <Typography variant="body2" color="text.secondary">{service.description}</Typography>
                      )}
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        <Chip size="small" variant="outlined" label={formatDuration(service.duration_min)} />
                        {service.is_remote && <Chip size="small" color="info" label="Remote" />}
                      </Stack>
                    </Box>
                    <Stack alignItems="flex-end" spacing={1}>
                      <Typography variant="h6">{formatMoney(service.base_price_minor, service.currency)}</Typography>
                      <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={() => remove(service.id)}>
                        Deactivate
                      </Button>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={create}>
          <DialogTitle>Add a service</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                select
                label="Category"
                value={form.category_id}
                onChange={(event) => setForm((prev) => ({ ...prev, category_id: event.target.value }))}
                required
                fullWidth
              >
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>{category.name_en || category.name_am}</MenuItem>
                ))}
              </TextField>
              <TextField label="Title" value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} required fullWidth />
              <TextField label="Description" value={form.description} onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} multiline minRows={3} fullWidth />
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Price (ETB)"
                  type="number"
                  inputProps={{ min: 0, step: '0.01' }}
                  value={form.base_price}
                  onChange={(event) => setForm((prev) => ({ ...prev, base_price: event.target.value }))}
                  required
                  fullWidth
                />
                <TextField
                  label="Duration (minutes)"
                  type="number"
                  inputProps={{ min: 1 }}
                  value={form.duration_min}
                  onChange={(event) => setForm((prev) => ({ ...prev, duration_min: event.target.value }))}
                  fullWidth
                />
              </Stack>
              <TextField
                select
                label="Delivery"
                value={form.is_remote ? 'remote' : 'in_person'}
                onChange={(event) => setForm((prev) => ({ ...prev, is_remote: event.target.value === 'remote' }))}
                fullWidth
              >
                <MenuItem value="in_person">In person</MenuItem>
                <MenuItem value="remote">Remote</MenuItem>
              </TextField>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving…' : 'Add service'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};

export default ProviderServices;
