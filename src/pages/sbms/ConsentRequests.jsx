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
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  PrivacyTip as ConsentIcon,
  VerifiedUser as VerifiedIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { showcaseService } from '../../services/sbms';
import { formatDate } from '../../utils/constants';

const STATUS_COLORS = {
  pending: 'info',
  granted: 'success',
  limited: 'info',
  declined: 'error',
  revoked: 'default',
};

const DECISION_LABELS = {
  pending: 'Awaiting your decision',
  granted: 'Granted',
  limited: 'Granted with limits',
  declined: 'Declined',
  revoked: 'Withdrawn',
};

const decisionMessage = (decision) => {
  switch (decision) {
    case 'granted':
      return 'The provider can publish this work post with your booking media.';
    case 'limited':
      return 'The provider can publish, recorded as limited to this booking.';
    case 'declined':
      return 'The provider cannot publish this work post.';
    case 'revoked':
      return 'The provider can no longer publish this work post.';
    default:
      return 'Review the work post before deciding.';
  }
};

const MediaThumb = ({ item }) => {
  const video = item?.media_type === 'video';
  return (
    <Box
      sx={{
        width: 120,
        height: 120,
        borderRadius: 2,
        overflow: 'hidden',
        bgcolor: 'action.hover',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flex: '0 0 auto',
      }}
    >
      {video ? (
        <PlayIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
      ) : (
        <Box
          component="img"
          src={item?.url}
          alt=""
          loading="lazy"
          sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      )}
    </Box>
  );
};

const ConsentRequests = () => {
  const [consents, setConsents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [detail, setDetail] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const result = await showcaseService.consents();
      setConsents(Array.isArray(result) ? result : result?.items || []);
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to load consent requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openDetail = async (consent) => {
    setDetail(consent);
    setDetailOpen(true);
    setDetailLoading(true);
    setError('');
    try {
      const full = await showcaseService.consent(consent.id);
      setDetail(full);
    } catch (err) {
      setError(err.message || 'Unable to load this consent request');
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const decide = async (consent, decision) => {
    setBusy(true);
    setError('');
    try {
      await showcaseService.decideConsent(consent.id, decision);
      setDetailOpen(false);
      setDetail(null);
      setNotice(
        decision === 'declined'
          ? 'Consent declined.'
          : 'Consent granted. The provider can publish this post.',
      );
      await load();
    } catch (err) {
      if (isStaleConsent(err)) {
        await leaveStaleConsent();
      } else {
        setError(err.message || 'Unable to save your decision');
      }
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async (consent) => {
    if (!window.confirm('Withdraw consent for this work post?')) return;
    setBusy(true);
    setError('');
    try {
      await showcaseService.withdrawConsent(consent.id);
      setDetailOpen(false);
      setDetail(null);
      setNotice('Consent withdrawn.');
      await load();
    } catch (err) {
      if (isStaleConsent(err)) {
        await leaveStaleConsent();
      } else {
        setError(err.message || 'Unable to withdraw consent');
      }
    } finally {
      setBusy(false);
    }
  };

  // A 404 means the request (or its post) is gone; a 409 means it was
  // superseded or invalidated by a media change. Refresh the inbox instead of
  // leaving the dialog stuck on a stale request.
  const isStaleConsent = (err) => err?.status === 404 || err?.status === 409;

  const leaveStaleConsent = async () => {
    setDetailOpen(false);
    setDetail(null);
    setNotice('This consent request is no longer available. Refreshing…');
    await load();
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading consent requests…" />;

  const pending = consents.filter((consent) => consent.decision === 'pending').length;
  const detailMedia = Array.isArray(detail?.media) ? detail.media : [];
  const detailDecision = detail?.decision || 'pending';

  return (
    <Box>
      <PageTitle
        title="Consent requests"
        subtitle="Approve or decline work posts that use photos from your completed bookings."
        actions={<Button onClick={load}>Refresh</Button>}
      />

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      {consents.length === 0 ? (
        <EmptyState
          icon={<ConsentIcon sx={{ fontSize: 48 }} />}
          title="No consent requests"
          description="When a provider asks to publish a work post using media from your completed booking, the request appears here."
        />
      ) : (
        <Stack spacing={2}>
          {pending > 0 && (
            <Alert severity="info" icon={<VerifiedIcon />}>
              {pending} request{pending === 1 ? '' : 's'} waiting for your decision.
            </Alert>
          )}
          {consents.map((consent) => {
            const decision = consent.decision || 'pending';
            return (
              <Card key={consent.id}>
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={2}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={600} noWrap>
                        {consent.caption || 'Work post consent'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {consent.provider_display_name || 'Provider'} ·{' '}
                        {formatDate(consent.decided_at || consent.created_at)}
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        {decisionMessage(decision)}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip
                        size="small"
                        label={DECISION_LABELS[decision] || decision}
                        color={STATUS_COLORS[decision] || 'default'}
                      />
                      {decision === 'pending' && (
                        <Button variant="contained" size="small" onClick={() => openDetail(consent)}>
                          Review
                        </Button>
                      )}
                      {['granted', 'limited'].includes(decision) && (
                        <Button
                          size="small"
                          color="error"
                          disabled={busy}
                          onClick={() => withdraw(consent)}
                        >
                          Withdraw
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}

      <Dialog
        open={detailOpen}
        onClose={busy ? undefined : () => setDetailOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Review consent request</DialogTitle>
        <DialogContent dividers>
          {detailLoading ? (
            <LoadingSpinner message="Loading work post…" />
          ) : (
            <Stack spacing={2}>
              <Box>
                <Typography fontWeight={600}>
                  {detail?.caption || 'Work post'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {detail?.provider_display_name || 'Provider'} ·{' '}
                  {formatDate(detail?.decided_at || detail?.created_at)}
                </Typography>
              </Box>
              <Alert severity="info">
                Allowing lets the provider publish this work post with media from your booking.
                You can withdraw consent later.
              </Alert>
              {detailMedia.length > 0 ? (
                <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 1 }}>
                  {detailMedia.map((item) => (
                    <MediaThumb key={item.id || item.url} item={item} />
                  ))}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  This post has no media yet.
                </Typography>
              )}
              <Divider />
              <Typography variant="body2" color="text.secondary">
                {decisionMessage(detailDecision)}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button onClick={() => setDetailOpen(false)} disabled={busy}>
            Close
          </Button>
          {detailDecision === 'pending' ? (
            <>
              <Button
                color="inherit"
                disabled={busy || detailLoading}
                onClick={() => decide(detail, 'declined')}
              >
                Decline
              </Button>
              <Button
                variant="outlined"
                disabled={busy || detailLoading}
                onClick={() => decide(detail, 'limited')}
              >
                Allow with limits
              </Button>
              <Button
                variant="contained"
                disabled={busy || detailLoading}
                onClick={() => decide(detail, 'granted')}
              >
                Allow
              </Button>
            </>
          ) : (
            ['granted', 'limited'].includes(detailDecision) && (
              <Button
                color="error"
                disabled={busy || detailLoading}
                onClick={() => withdraw(detail)}
              >
                Withdraw consent
              </Button>
            )
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ConsentRequests;
