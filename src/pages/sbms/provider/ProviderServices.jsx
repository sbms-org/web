import { useEffect, useMemo, useState } from 'react';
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

const emptyForm = {
  category_id: '',
  service_type_id: '',
  base_price: '',
  duration_min: '',
  is_remote: false,
};

const ProviderServices = () => {
  const [profile, setProfile] = useState(null);
  const [categories, setCategories] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [typesLoading, setTypesLoading] = useState(false);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const selectedType = useMemo(
    () => serviceTypes.find((type) => type.id === form.service_type_id) || null,
    [serviceTypes, form.service_type_id],
  );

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

  const loadTypes = async (categoryId) => {
    setForm((prev) => ({ ...prev, category_id: categoryId, service_type_id: '' }));
    setServiceTypes([]);
    if (!categoryId) return;
    setTypesLoading(true);
    try {
      const types = await catalogService.serviceTypes({ category_id: categoryId });
      setServiceTypes(types || []);
    } catch (err) {
      setError(err.message || 'Unable to load services for that category');
    } finally {
      setTypesLoading(false);
    }
  };

  const openDialog = () => {
    setError('');
    setForm(emptyForm);
    setServiceTypes([]);
    setOpen(true);
    if (categories.length) loadTypes(categories[0].id);
  };

  const create = async (event) => {
    event.preventDefault();
    if (!form.service_type_id) {
      setError('Choose a service');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const priceMinor =
        form.base_price === '' ? null : Math.round(Number(form.base_price) * 100);
      await catalogService.createService({
        service_type_id: form.service_type_id,
        ...(priceMinor != null ? { base_price_minor: priceMinor } : {}),
        ...(form.duration_min ? { duration_min: Number(form.duration_min) } : {}),
        pricing_model: priceMinor != null ? 'fixed' : 'quote',
        is_remote: form.is_remote,
      });
      setOpen(false);
      setForm(emptyForm);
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
          <Button variant="contained" startIcon={<AddIcon />} onClick={openDialog} disabled={!profile}>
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
                    <Stack alignItems="flex-end" spacing={1}>
                      <Typography variant="h6">
                        {service.base_price_minor == null
                          ? 'Price on request'
                          : formatMoney(service.base_price_minor, service.currency)}
                      </Typography>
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
                onChange={(event) => loadTypes(event.target.value)}
                required
                fullWidth
              >
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name_en}
                    {category.name_am ? ` · ${category.name_am}` : ''}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label={typesLoading ? 'Service (loading…)' : 'Service'}
                value={form.service_type_id}
                onChange={(event) => setForm((prev) => ({ ...prev, service_type_id: event.target.value }))}
                required
                fullWidth
                disabled={typesLoading || serviceTypes.length === 0}
                helperText={!typesLoading && serviceTypes.length === 0 ? 'No services in this category yet.' : ' '}
              >
                {serviceTypes.map((type) => (
                  <MenuItem key={type.id} value={type.id}>
                    {type.name_en} · {type.name_am}
                  </MenuItem>
                ))}
              </TextField>
              {selectedType && (
                <Box sx={{ p: 1.5, borderRadius: 1, bgcolor: 'action.hover' }}>
                  <Typography variant="subtitle2" fontWeight={700}>
                    {selectedType.name_en}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="text.secondary">
                    {selectedType.name_am}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {selectedType.description_en}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedType.description_am}
                  </Typography>
                </Box>
              )}
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Price (ETB, optional)"
                  type="number"
                  inputProps={{ min: 0, step: '0.01' }}
                  value={form.base_price}
                  onChange={(event) => setForm((prev) => ({ ...prev, base_price: event.target.value }))}
                  fullWidth
                />
                <TextField
                  label="Duration (optional)"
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
            <Button type="submit" variant="contained" disabled={saving || !form.service_type_id}>
              {saving ? 'Saving…' : 'Add service'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};

export default ProviderServices;
