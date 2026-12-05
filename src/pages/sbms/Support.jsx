import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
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
import { Add as AddIcon, HelpOutline as HelpIcon } from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusChip from '../../components/common/StatusChip';
import { supportService } from '../../services/sbms';
import { ISSUE_PRIORITIES, formatDate } from '../../utils/constants';

const Support = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const permissions = useSelector((state) => state.auth.permissions);
  const canHandle = permissions.includes('handle_issues_reports');
  const canCreate = permissions.includes('create_issues_reports');

  const [issues, setIssues] = useState([]);
  const [kb, setKb] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(Boolean(params.get('booking')));
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    booking_id: params.get('booking') || '',
    title: '',
    description: '',
    priority: 'normal',
  });

  const load = () => {
    setLoading(true);
    Promise.all([
      supportService.issues({ limit: 50 }),
      supportService.kbArticles().catch(() => []),
    ])
      .then(([issueResult, articles]) => {
        setIssues(issueResult?.items || issueResult?.data || issueResult || []);
        setKb(articles || []);
      })
      .catch((err) => setError(err.message || 'Unable to load support'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await supportService.createIssue({
        booking_id: form.booking_id || undefined,
        title: form.title,
        description: form.description,
        priority: form.priority,
      });
      setOpen(false);
      setForm({ booking_id: '', title: '', description: '', priority: 'normal' });
      load();
    } catch (err) {
      setError(err.message || 'Unable to create the issue');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <PageTitle
        title={canHandle ? 'Support inbox' : 'Support'}
        subtitle={canHandle ? 'Issues reported by clients and providers.' : 'Get help with a booking or your account.'}
        actions={
          canCreate && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
              New issue
            </Button>
          )
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <LoadingSpinner message="Loading support…" />
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              {canHandle ? 'Open issues' : 'Your issues'}
            </Typography>
            {issues.length === 0 ? (
              <EmptyState
                title="No issues"
                description={canHandle ? 'Nothing needs attention right now.' : 'Open an issue if something goes wrong with a booking.'}
              />
            ) : (
              <Stack spacing={2}>
                {issues.map((issue) => (
                  <Card key={issue.id}>
                    <CardActionArea onClick={() => navigate(`/support/${issue.id}`)}>
                      <CardContent>
                        <Stack direction="row" justifyContent="space-between" spacing={2}>
                          <Box>
                            <Typography variant="subtitle1" fontWeight={600}>
                              {issue.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 460 }}>
                              {issue.description}
                            </Typography>
                          </Box>
                          <Stack alignItems="flex-end" spacing={0.5}>
                            <StatusChip status={issue.status} kind="issue" />
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(issue.created_at)}
                            </Typography>
                          </Stack>
                        </Stack>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </Stack>
            )}
          </Grid>

          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <HelpIcon color="primary" />
                  <Typography variant="h6">Help centre</Typography>
                </Stack>
                {kb.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    Knowledge base articles will appear here.
                  </Typography>
                ) : (
                  <Stack spacing={1.5}>
                    {kb.slice(0, 8).map((article) => (
                      <Box key={article.id}>
                        <Typography variant="subtitle2">{article.title_en || article.title}</Typography>
                        {article.summary && (
                          <Typography variant="caption" color="text.secondary">
                            {article.summary}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <Box component="form" onSubmit={submit}>
          <DialogTitle>Report an issue</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Title"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                required
                fullWidth
              />
              <TextField
                label="What happened?"
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                required
                fullWidth
                multiline
                minRows={4}
              />
              <TextField
                select
                label="Priority"
                value={form.priority}
                onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value }))}
                fullWidth
              >
                {ISSUE_PRIORITIES.map((priority) => (
                  <MenuItem key={priority.value} value={priority.value}>
                    {priority.label}
                  </MenuItem>
                ))}
              </TextField>
              {form.booking_id && (
                <Chip label={`Booking ${form.booking_id.slice(0, 8)}…`} onDelete={() => setForm((prev) => ({ ...prev, booking_id: '' }))} />
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={submitting}>
              {submitting ? 'Sending…' : 'Submit issue'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
};

export default Support;
