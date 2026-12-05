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
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Add as AddIcon, Visibility as PublishIcon, VisibilityOff as HideIcon } from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import EmptyState from '../../../components/common/EmptyState';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { showcaseService } from '../../../services/sbms';
import { formatDate } from '../../../utils/constants';

const STATUS_COLORS = {
  draft: 'default',
  published: 'success',
  hidden: 'warning',
  consent_pending: 'info',
  rejected: 'error',
};

const ProviderPosts = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title_en: '', caption: '', is_remote: false });

  const load = async () => {
    setLoading(true);
    try {
      const result = await showcaseService.myPosts({ limit: 100 });
      setPosts(result?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load portfolio posts');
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
      await showcaseService.create({
        title_en: form.title_en || undefined,
        caption: form.caption || undefined,
        is_remote: form.is_remote,
        status: 'draft',
      });
      setOpen(false);
      setForm({ title_en: '', caption: '', is_remote: false });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to create the post');
    } finally {
      setSaving(false);
    }
  };

  const act = async (post, action) => {
    try {
      if (action === 'publish') await showcaseService.publish(post.id);
      else if (action === 'hide') await showcaseService.hide(post.id);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to update the post');
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading portfolio…" />;

  return (
    <Box>
      <PageTitle
        title="Portfolio"
        subtitle="Showcase completed work to build trust with clients."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
            New post
          </Button>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {posts.length === 0 ? (
        <EmptyState title="No portfolio posts yet" description="Create a post and publish it when it is ready." />
      ) : (
        <Grid container spacing={2}>
          {posts.map((post) => (
            <Grid item xs={12} md={6} key={post.id}>
              <Card>
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" spacing={2}>
                    <Box>
                      <Typography variant="subtitle1" fontWeight={600}>
                        {post.title_en || post.caption || 'Untitled post'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(post.created_at)}
                      </Typography>
                    </Box>
                    <Chip size="small" label={post.status} color={STATUS_COLORS[post.status] || 'default'} />
                  </Stack>
                  {post.caption && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} noWrap>
                      {post.caption}
                    </Typography>
                  )}
                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    {post.status !== 'published' && (
                      <Button size="small" startIcon={<PublishIcon />} onClick={() => act(post, 'publish')}>
                        Publish
                      </Button>
                    )}
                    {post.status === 'published' && (
                      <Button size="small" color="warning" startIcon={<HideIcon />} onClick={() => act(post, 'hide')}>
                        Hide
                      </Button>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={create}>
          <DialogTitle>New portfolio post</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField label="Title" value={form.title_en} onChange={(event) => setForm((prev) => ({ ...prev, title_en: event.target.value }))} fullWidth />
              <TextField label="Caption" value={form.caption} onChange={(event) => setForm((prev) => ({ ...prev, caption: event.target.value }))} multiline minRows={4} fullWidth />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Creating…' : 'Create draft'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};

export default ProviderPosts;
