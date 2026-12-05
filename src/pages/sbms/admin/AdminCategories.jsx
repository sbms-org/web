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
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon, Edit as EditIcon } from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import EmptyState from '../../../components/common/EmptyState';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { catalogService, platformService } from '../../../services/sbms';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ slug: '', name_en: '', name_am: '', sort_order: 0 });

  const load = async () => {
    setLoading(true);
    try {
      setCategories(await platformService.categories());
    } catch (err) {
      setError(err.message || 'Unable to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ slug: '', name_en: '', name_am: '', sort_order: 0 });
    setOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setForm({
      slug: category.slug,
      name_en: category.name_en || '',
      name_am: category.name_am || '',
      sort_order: category.sort_order || 0,
    });
    setOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await catalogService.updateCategory(editing.id, {
          name_en: form.name_en,
          name_am: form.name_am || undefined,
          sort_order: Number(form.sort_order),
        });
      } else {
        await catalogService.createCategory({
          slug: form.slug,
          name_en: form.name_en,
          name_am: form.name_am || undefined,
          sort_order: Number(form.sort_order),
        });
      }
      setOpen(false);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to save the category');
    } finally {
      setSaving(false);
    }
  };

  const disable = async (category) => {
    if (!window.confirm(`Disable ${category.name_en}?`)) return;
    try {
      await platformService.disableCategory(category.id);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to disable the category');
    }
  };

  return (
    <Box>
      <PageTitle
        title="Categories"
        subtitle="The category tree used by discovery and service listings."
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>Add category</Button>}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <LoadingSpinner message="Loading categories…" />
      ) : categories.length === 0 ? (
        <EmptyState title="No categories" description="Create the first category so providers can publish services." />
      ) : (
        <Card>
          <CardContent>
            <Stack divider={<Box sx={{ borderBottom: 1, borderColor: 'divider' }} />} spacing={1.5}>
              {categories.map((category) => (
                <Stack key={category.id} direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
                  <Box>
                    <Typography variant="body2" fontWeight={600}>
                      {category.name_en}
                      {category.name_am ? ` · ${category.name_am}` : ''}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      /{category.slug}{category.parent_id ? ' · child category' : ''}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={category.is_active ? 'Active' : 'Disabled'} color={category.is_active ? 'success' : 'default'} />
                    <IconButton size="small" onClick={() => openEdit(category)}><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" color="error" onClick={() => disable(category)}><DeleteIcon fontSize="small" /></IconButton>
                  </Stack>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={save}>
          <DialogTitle>{editing ? 'Edit category' : 'New category'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {!editing && (
                <TextField label="Slug" value={form.slug} onChange={(event) => setForm((prev) => ({ ...prev, slug: event.target.value }))} required fullWidth helperText="Lowercase, hyphenated identifier" />
              )}
              <TextField label="Name (English)" value={form.name_en} onChange={(event) => setForm((prev) => ({ ...prev, name_en: event.target.value }))} required fullWidth />
              <TextField label="Name (Amharic)" value={form.name_am} onChange={(event) => setForm((prev) => ({ ...prev, name_am: event.target.value }))} fullWidth />
              <TextField label="Sort order" type="number" value={form.sort_order} onChange={(event) => setForm((prev) => ({ ...prev, sort_order: event.target.value }))} fullWidth />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};

export default AdminCategories;
