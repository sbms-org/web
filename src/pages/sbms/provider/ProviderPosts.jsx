import { useEffect, useRef, useState } from 'react';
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
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  AddPhotoAlternate as AddMediaIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  PlayArrow as PlayIcon,
  Visibility as PublishIcon,
  VisibilityOff as HideIcon,
} from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import EmptyState from '../../../components/common/EmptyState';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ConfirmationModal from '../../../components/common/ConfirmationModal';
import { showcaseService, uploadService } from '../../../services/sbms';
import { formatDate } from '../../../utils/constants';

const MAX_MEDIA = 10;
const MAX_VIDEOS = 3;

const STATUS_COLORS = {
  draft: 'default',
  published: 'success',
  hidden: 'warning',
  consent_pending: 'info',
  consent_requested: 'info',
  consent_granted: 'info',
  checking: 'info',
  consent_declined: 'error',
  consent_revoked: 'error',
  flagged: 'error',
  removed: 'error',
  archived: 'default',
};

const STATUS_LABELS = {
  draft: 'Draft',
  published: 'Published',
  hidden: 'Hidden',
  consent_pending: 'Consent needed',
  consent_requested: 'Consent requested',
  consent_granted: 'Consent granted',
  checking: 'Under review',
  consent_declined: 'Consent declined',
  consent_revoked: 'Consent revoked',
  flagged: 'Flagged',
  removed: 'Removed',
  archived: 'Archived',
};

const statusLabel = (post) => {
  if (post.status === 'published' && post.type === 'verified_job') return 'Verified job';
  return STATUS_LABELS[post.status] || post.status || 'Draft';
};

const isVideo = (item) => item?.media_type === 'video';
const isVideoFile = (file) => (file?.type || '').startsWith('video/');

/** Reads a video's duration from local metadata without uploading it. */
const readVideoDuration = (file) =>
  new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
      resolve(value);
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () =>
      done(Number.isFinite(video.duration) ? video.duration : null);
    video.onerror = () => done(null);
    video.src = url;
  });

const MediaPreview = ({ src, video, size = 112 }) => (
  <Box
    sx={{
      width: size,
      height: size,
      borderRadius: 2,
      overflow: 'hidden',
      bgcolor: 'action.hover',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flex: '0 0 auto',
    }}
  >
    {video || !src ? (
      <PlayIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
    ) : (
      <Box
        component="img"
        src={src}
        alt=""
        loading="lazy"
        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    )}
  </Box>
);

const ProviderPosts = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title_en: '', caption: '', is_remote: false });
  const [existingMedia, setExistingMedia] = useState([]);
  const [pending, setPending] = useState([]);
  const [publishNow, setPublishNow] = useState(false);
  const [editorError, setEditorError] = useState('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState('');
  const [deleting, setDeleting] = useState(null);

  const fileInput = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const result = await showcaseService.myPosts({ limit: 100 });
      setPosts(result?.items || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load portfolio posts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetEditor = () => {
    setEditing(null);
    setForm({ title_en: '', caption: '', is_remote: false });
    setExistingMedia([]);
    setPending([]);
    setPublishNow(false);
    setEditorError('');
    setProgress('');
  };

  const openCreate = () => {
    resetEditor();
    setEditorOpen(true);
  };

  const openEdit = (post) => {
    resetEditor();
    setEditing(post);
    setForm({
      title_en: post.title_en || '',
      caption: post.caption || '',
      is_remote: Boolean(post.is_remote),
    });
    setExistingMedia(Array.isArray(post.media) ? post.media : []);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    pending.forEach((item) => URL.revokeObjectURL(item.preview));
    setEditorOpen(false);
    resetEditor();
  };

  const addFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;

    const videos =
      existingMedia.filter(isVideo).length + pending.filter((item) => item.video).length;
    const nextVideos = files.filter(isVideoFile).length;
    if (existingMedia.length + pending.length + files.length > MAX_MEDIA) {
      setEditorError(`A post can hold at most ${MAX_MEDIA} media items.`);
      return;
    }
    if (videos + nextVideos > MAX_VIDEOS) {
      setEditorError(`A post can hold at most ${MAX_VIDEOS} videos.`);
      return;
    }

    const entries = [];
    for (const file of files) {
      const video = isVideoFile(file);
      let durationSeconds = null;
      if (video) {
        durationSeconds = await readVideoDuration(file);
        if (durationSeconds != null && durationSeconds > 60) {
          setEditorError(
            `Videos must be 60 seconds or shorter (${file.name} is ${Math.ceil(
              durationSeconds,
            )}s).`,
          );
          return;
        }
      }
      entries.push({
        file,
        video,
        durationSeconds,
        preview: URL.createObjectURL(file),
        key: `${file.name}-${file.size}-${file.lastModified}`,
      });
    }

    setEditorError('');
    setPending((prev) => [...prev, ...entries]);
  };

  const removePending = (key) => {
    setPending((prev) => {
      const item = prev.find((entry) => entry.key === key);
      if (item) URL.revokeObjectURL(item.preview);
      return prev.filter((entry) => entry.key !== key);
    });
  };

  const removeExisting = async (media) => {
    if (!editing?.id) return;
    setSaving(true);
    setEditorError('');
    try {
      await showcaseService.removeMedia(editing.id, media.id);
      setExistingMedia((prev) => prev.filter((item) => item.id !== media.id));
      setNotice('Media removed from the post.');
    } catch (err) {
      setEditorError(err.message || 'Unable to remove the media');
    } finally {
      setSaving(false);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    const title = form.title_en.trim();
    const caption = form.caption.trim();
    const total = existingMedia.length + pending.length;
    if (!title && !caption && total === 0) {
      setEditorError('Add a title, a caption or at least one photo.');
      return;
    }
    const videos =
      existingMedia.filter(isVideo).length + pending.filter((item) => item.video).length;
    if (total > MAX_MEDIA || videos > MAX_VIDEOS) {
      setEditorError(
        `Media limits: ${MAX_MEDIA} items and ${MAX_VIDEOS} videos per post.`,
      );
      return;
    }

    setSaving(true);
    setEditorError('');
    setNotice('');
    try {
      let postId = editing?.id;
      if (postId) {
        await showcaseService.update(postId, {
          title_en: title,
          caption,
          is_remote: form.is_remote,
        });
      } else {
        const created = await showcaseService.create({
          title_en: title || undefined,
          caption: caption || undefined,
          is_remote: form.is_remote,
          status: 'draft',
        });
        postId = created?.id;
        if (!postId) throw new Error('The post could not be created.');
        // Remember the draft so a failed upload retried from this dialog
        // updates it instead of creating a duplicate post.
        setEditing(created);
      }

      if (pending.length) {
        const items = [];
        for (let index = 0; index < pending.length; index += 1) {
          setProgress(`Uploading ${index + 1} of ${pending.length}…`);
          const uploaded = await uploadService.direct(pending[index].file);
          if (!uploaded?.public_url) {
            throw new Error('The upload did not return a public URL.');
          }
          const item = {
            url: uploaded.public_url,
            media_type: pending[index].video ? 'video' : 'image',
          };
          if (pending[index].video && pending[index].durationSeconds != null) {
            item.duration_seconds = Math.ceil(pending[index].durationSeconds);
          }
          items.push(item);
        }
        setProgress('Attaching media…');
        await showcaseService.addMedia(postId, { items });
      }

      if (publishNow) {
        setProgress('Publishing…');
        try {
          await showcaseService.publish(postId);
        } catch (err) {
          // The post is saved; a verified job may still need client consent.
          setNotice(`Saved, but not published: ${err.message}`);
        }
      }

      closeEditor();
      await load();
    } catch (err) {
      setEditorError(err.message || 'Unable to save the post');
    } finally {
      setSaving(false);
      setProgress('');
    }
  };

  const act = async (post, action) => {
    setError('');
    try {
      if (action === 'publish') await showcaseService.publish(post.id);
      else if (action === 'hide') await showcaseService.hide(post.id);
      else if (action === 'unhide') await showcaseService.unhide(post.id);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to update the post');
    }
  };

  const confirmDelete = async () => {
    const post = deleting;
    setDeleting(null);
    if (!post) return;
    setError('');
    try {
      await showcaseService.remove(post.id);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to delete the post');
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading portfolio…" />;

  return (
    <Box>
      <PageTitle
        title="Portfolio"
        subtitle="Showcase completed work to build trust with clients."
        actions={
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            New post
          </Button>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {notice && <Alert severity="info" sx={{ mb: 2 }} onClose={() => setNotice('')}>{notice}</Alert>}

      {posts.length === 0 ? (
        <EmptyState
          title="No portfolio posts yet"
          description="Create a post, upload photos or a short video, then publish it when it is ready."
          action={
            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
              Create your first post
            </Button>
          }
        />
      ) : (
        <Grid container spacing={2}>
          {posts.map((post) => {
            const media = Array.isArray(post.media) ? post.media : [];
            return (
              <Grid item xs={12} md={6} key={post.id}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" spacing={2}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle1" fontWeight={600} noWrap>
                          {post.title_en || post.caption || 'Untitled post'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(post.created_at)} · {media.length} media
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        label={statusLabel(post)}
                        color={STATUS_COLORS[post.status] || 'default'}
                      />
                    </Stack>

                    {media.length > 0 && (
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ mt: 1.5, overflowX: 'auto', pb: 0.5 }}
                      >
                        {media.map((item) => (
                          <MediaPreview
                            key={item.id || item.url}
                            src={item.url}
                            video={isVideo(item)}
                            size={96}
                          />
                        ))}
                      </Stack>
                    )}

                    {post.caption && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          mt: 1.5,
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {post.caption}
                      </Typography>
                    )}

                    <Divider sx={{ my: 1.5 }} />

                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                      <Button size="small" startIcon={<EditIcon />} onClick={() => openEdit(post)}>
                        Edit
                      </Button>
                      {post.status === 'published' ? (
                        <Button
                          size="small"
                          color="warning"
                          startIcon={<HideIcon />}
                          onClick={() => act(post, 'hide')}
                        >
                          Hide
                        </Button>
                      ) : post.status === 'hidden' ? (
                        <Button
                          size="small"
                          startIcon={<PublishIcon />}
                          onClick={() => act(post, 'unhide')}
                        >
                          Unhide
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          startIcon={<PublishIcon />}
                          onClick={() => act(post, 'publish')}
                        >
                          Publish
                        </Button>
                      )}
                      <Button
                        size="small"
                        color="error"
                        startIcon={<DeleteIcon />}
                        onClick={() => setDeleting(post)}
                      >
                        Delete
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      <Dialog open={editorOpen} onClose={saving ? undefined : closeEditor} fullWidth maxWidth="md">
        <Box component="form" onSubmit={save}>
          <DialogTitle>{editing ? 'Edit work post' : 'New work post'}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Alert severity="info">
                Posts are public. Add up to {MAX_MEDIA} photos or {MAX_VIDEOS} videos (60 seconds
                each). A post backed by a completed booking needs the client&apos;s consent before
                it can be published.
              </Alert>

              {editorError && <Alert severity="error">{editorError}</Alert>}

              <TextField
                label="Title (optional)"
                value={form.title_en}
                onChange={(event) => setForm((prev) => ({ ...prev, title_en: event.target.value }))}
                fullWidth
              />
              <TextField
                label="What did you work on?"
                value={form.caption}
                onChange={(event) => setForm((prev) => ({ ...prev, caption: event.target.value }))}
                multiline
                minRows={4}
                inputProps={{ maxLength: 5000 }}
                fullWidth
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={form.is_remote}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, is_remote: event.target.checked }))
                    }
                  />
                }
                label="Remote work"
              />

              <Divider />
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="subtitle2">
                  Media ({existingMedia.length + pending.length}/{MAX_MEDIA})
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<AddMediaIcon />}
                  disabled={saving || existingMedia.length + pending.length >= MAX_MEDIA}
                  onClick={() => fileInput.current?.click()}
                >
                  Add photos or video
                </Button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  hidden
                  onChange={addFiles}
                />
              </Stack>

              {existingMedia.length + pending.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No media yet. Add photos or a short video.
                </Typography>
              ) : (
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {existingMedia.map((item) => (
                    <Box key={item.id || item.url} sx={{ position: 'relative' }}>
                      <MediaPreview src={item.url} video={isVideo(item)} />
                      <IconButton
                        size="small"
                        onClick={() => removeExisting(item)}
                        disabled={saving}
                        aria-label="Remove media"
                        sx={{
                          position: 'absolute',
                          top: 2,
                          right: 2,
                          bgcolor: 'rgba(0,0,0,0.55)',
                          color: 'common.white',
                          '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' },
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                  {pending.map((item) => (
                    <Box key={item.key} sx={{ position: 'relative' }}>
                      <MediaPreview src={item.preview} video={item.video} />
                      <Chip
                        size="small"
                        label="New"
                        color="primary"
                        sx={{ position: 'absolute', left: 4, bottom: 4 }}
                      />
                      <IconButton
                        size="small"
                        onClick={() => removePending(item.key)}
                        disabled={saving}
                        aria-label="Remove selected media"
                        sx={{
                          position: 'absolute',
                          top: 2,
                          right: 2,
                          bgcolor: 'rgba(0,0,0,0.55)',
                          color: 'common.white',
                          '&:hover': { bgcolor: 'rgba(0,0,0,0.75)' },
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  ))}
                </Stack>
              )}

              <FormControlLabel
                control={
                  <Switch
                    checked={publishNow}
                    onChange={(event) => setPublishNow(event.target.checked)}
                  />
                }
                label={editing ? 'Re-publish after saving' : 'Publish now'}
              />

              {progress && (
                <Typography variant="caption" color="text.secondary">
                  {progress}
                </Typography>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeEditor} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create post'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmationModal
        open={Boolean(deleting)}
        title="Delete work post?"
        message="The post and its media will be removed permanently. This cannot be undone."
        confirmText="Delete"
        severity="error"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </Box>
  );
};

export default ProviderPosts;
