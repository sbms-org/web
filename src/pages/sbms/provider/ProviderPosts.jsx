import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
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
  Rating,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  Add as AddIcon,
  AddPhotoAlternate as AddMediaIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  PlayArrow as PlayIcon,
  Star as StarIcon,
  Visibility as PublishIcon,
  VisibilityOff as HideIcon,
  VerifiedUser as ConsentIcon,
} from '@mui/icons-material';
import PageTitle from '../../../components/common/PageTitle';
import EmptyState from '../../../components/common/EmptyState';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ConfirmationModal from '../../../components/common/ConfirmationModal';
import {
  bookingService,
  showcaseService,
  supportService,
  uploadService,
} from '../../../services/sbms';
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

const needsConsent = (status) =>
  ['draft', 'consent_pending', 'consent_requested', 'consent_declined', 'consent_revoked'].includes(
    status,
  );

const bookingLabel = (booking) => {
  const service = booking?.service?.title || 'Completed job';
  const client = booking?.client_name || 'Client';
  return `${service} · ${client}`;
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
  const user = useSelector((state) => state.auth.user);
  const [searchParams, setSearchParams] = useSearchParams();

  const [posts, setPosts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [booking, setBooking] = useState(null);
  const [form, setForm] = useState({ title_en: '', caption: '', is_remote: false });
  const [existingMedia, setExistingMedia] = useState([]);
  const [pending, setPending] = useState([]);
  const [publishNow, setPublishNow] = useState(false);
  const [editorError, setEditorError] = useState('');
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [pickOpen, setPickOpen] = useState(false);
  const [bookingOptions, setBookingOptions] = useState([]);
  const [picking, setPicking] = useState(false);

  const fileInput = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [result, received] = await Promise.all([
        showcaseService.myPosts({ limit: 100 }),
        supportService.receivedReviews().catch(() => []),
      ]);
      setPosts(result?.items || []);
      setReviews(Array.isArray(received) ? received : received?.items || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load portfolio posts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resetEditor = () => {
    setEditing(null);
    setBooking(null);
    setForm({ title_en: '', caption: '', is_remote: false });
    setExistingMedia([]);
    setPending([]);
    setPublishNow(false);
    setEditorError('');
    setProgress('');
  };

  const startFromBooking = (item) => {
    resetEditor();
    setBooking(item);
    setForm({
      title_en: item?.service?.title || '',
      caption: '',
      is_remote: Boolean(item?.is_remote),
    });
    setPickOpen(false);
    setEditorOpen(true);
  };

  const openCreate = async () => {
    setError('');
    setPicking(true);
    try {
      const [completed, settled] = await Promise.all([
        bookingService.list({ status: 'completed', limit: 100 }),
        bookingService.list({ status: 'settled', limit: 100 }),
      ]);
      const all = [...(completed?.data || []), ...(settled?.data || [])];
      const used = new Set(posts.map((post) => post.booking_id).filter(Boolean));
      const eligible = all.filter(
        (item) =>
          !used.has(item.id) &&
          (item.provider_user_id === user?.id || item.assigned_staff_id === user?.id),
      );
      if (!eligible.length) {
        setError(
          all.length
            ? 'Every completed booking already has a work post. Edit the existing post from this tab.'
            : 'A work post is created from a completed booking. Complete a job first.',
        );
        return;
      }
      setBookingOptions(eligible);
      setPickOpen(true);
    } catch (err) {
      setError(err.message || 'Unable to load your completed bookings');
    } finally {
      setPicking(false);
    }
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

  const bookingParam = searchParams.get('booking');
  useEffect(() => {
    if (!bookingParam || loading) return undefined;
    let active = true;
    (async () => {
      try {
        if (posts.some((post) => post.booking_id === bookingParam)) {
          setError(
            'This booking already has a work post. Edit the existing post from this tab.',
          );
          return;
        }
        const item = await bookingService.get(bookingParam);
        if (!active) return;
        if (!['completed', 'settled'].includes(item?.status)) {
          setError('A work post can only be created from a completed booking.');
          return;
        }
        startFromBooking(item);
      } catch (err) {
        if (active) setError(err.message || 'Unable to open this booking');
      } finally {
        if (active) setSearchParams({}, { replace: true });
      }
    })();
    return () => {
      active = false;
    };
    // startFromBooking and setSearchParams are stable enough for this one-shot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingParam, loading, posts]);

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
    if (!editing?.id && !booking?.id) {
      setEditorError('Choose a completed booking before creating a work post.');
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
          booking_id: booking?.id,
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
      else if (action === 'consent') {
        await showcaseService.requestConsent(post.id);
        setNotice('Consent request sent to the client.');
      }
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

  const ratingValues = reviews
    .map((review) => Number(review.rating))
    .filter((value) => value > 0);
  const averageRating = ratingValues.length
    ? ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length
    : 0;
  const editorVerified =
    Boolean(booking) || editing?.type === 'verified_job' || Boolean(editing?.booking_id);
  const lockPublish = !editing && Boolean(booking);

  return (
    <Box>
      <PageTitle
        title="Portfolio"
        subtitle="Showcase completed work and see the reviews clients leave."
        actions={
          tab === 0 ? (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={openCreate}
              disabled={picking}
            >
              {picking ? 'Loading bookings…' : 'New post'}
            </Button>
          ) : null
        }
      />

      <Tabs
        value={tab}
        onChange={(event, value) => setTab(value)}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab icon={<PublishIcon fontSize="small" />} iconPosition="start" label="Work posts" />
        <Tab icon={<StarIcon fontSize="small" />} iconPosition="start" label="Reviews" />
      </Tabs>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {notice && <Alert severity="info" sx={{ mb: 2 }} onClose={() => setNotice('')}>{notice}</Alert>}

      {tab === 0 &&
        (posts.length === 0 ? (
          <EmptyState
            title="No portfolio posts yet"
            description="Create a work post from a completed booking, then add photos or a short video."
            action={
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={openCreate}
                disabled={picking}
              >
                Create your first post
              </Button>
            }
          />
        ) : (
          <Grid container spacing={2}>
            {posts.map((post) => {
              const media = Array.isArray(post.media) ? post.media : [];
              const verified = post.type === 'verified_job' || Boolean(post.booking_id);
              const needsClientConsent = verified && needsConsent(post.status);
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
                        ) : needsClientConsent ? (
                          <Button
                            size="small"
                            startIcon={<ConsentIcon />}
                            onClick={() => act(post, 'consent')}
                          >
                            {post.status === 'consent_requested'
                              ? 'Resend consent'
                              : 'Request consent'}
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
        ))}

      {tab === 1 &&
        (reviews.length === 0 ? (
          <EmptyState
            icon={<StarIcon sx={{ fontSize: 48 }} />}
            title="No reviews yet"
            description="Reviews clients leave after a completed booking appear here next to your work posts."
          />
        ) : (
          <Box>
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Stack direction="row" spacing={3} alignItems="center">
                  <Box>
                    <Typography variant="h3" fontWeight={700} lineHeight={1}>
                      {averageRating.toFixed(1)}
                    </Typography>
                    <Rating value={averageRating} readOnly precision={0.1} size="small" />
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {reviews.length} client {reviews.length === 1 ? 'review' : 'reviews'} from
                    completed jobs.
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
            <Stack spacing={2}>
              {reviews.map((review) => (
                <Card key={review.id}>
                  <CardContent>
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="flex-start"
                      spacing={2}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontWeight={600}>
                          {review.reviewer_name || 'Client'}
                        </Typography>
                        {review.service_title && (
                          <Typography variant="caption" color="primary">
                            {review.service_title}
                          </Typography>
                        )}
                      </Box>
                      <Rating value={Number(review.rating) || 0} readOnly size="small" />
                    </Stack>
                    {review.comment && (
                      <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
                        {review.comment}
                      </Typography>
                    )}
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', mt: 1 }}
                    >
                      {formatDate(review.created_at)}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Box>
        ))}

      <Dialog open={pickOpen} onClose={() => setPickOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Choose a completed job</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            The work post is linked to this booking, shows a verified badge, and needs the
            client&apos;s consent before it can be published.
          </Typography>
          <Stack spacing={1}>
            {bookingOptions.map((item) => (
              <Card key={item.id} variant="outlined">
                <CardContent
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    '&:last-child': { pb: 2 },
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={600} noWrap>
                      {item.service?.title || 'Completed job'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {bookingLabel(item)} · {formatDate(item.starts_at)}
                    </Typography>
                  </Box>
                  <Button variant="outlined" size="small" onClick={() => startFromBooking(item)}>
                    Use job
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPickOpen(false)}>Cancel</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editorOpen} onClose={saving ? undefined : closeEditor} fullWidth maxWidth="md">
        <Box component="form" onSubmit={save}>
          <DialogTitle>{editing ? 'Edit work post' : 'New work post'}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Alert severity="info">
                {editorVerified
                  ? `Verified job${booking ? `: ${bookingLabel(booking)}` : ''}. Add up to ${MAX_MEDIA} photos or ${MAX_VIDEOS} videos (60 seconds each). Request the client's consent from the portfolio card, then publish once it is granted. Changing media resets consent.`
                  : `Posts are public. Add up to ${MAX_MEDIA} photos or ${MAX_VIDEOS} videos (60 seconds each).`}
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
                    disabled={lockPublish || saving}
                    onChange={(event) => setPublishNow(event.target.checked)}
                  />
                }
                label={
                  lockPublish
                    ? 'Publish after the client consents'
                    : editing
                      ? 'Re-publish after saving'
                      : 'Publish now'
                }
              />
              {lockPublish && (
                <Typography variant="caption" color="text.secondary">
                  Save the post first, then use Request consent on its card. Publish becomes
                  available once consent is granted.
                </Typography>
              )}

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
