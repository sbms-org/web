import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PageTitle from '../../components/common/PageTitle';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusChip from '../../components/common/StatusChip';
import { supportService } from '../../services/sbms';
import { ISSUE_STATUSES, ISSUE_STATUS_LABELS, formatDate } from '../../utils/constants';

const SupportIssue = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const permissions = useSelector((state) => state.auth.permissions);
  const canHandle = permissions.includes('handle_issues_reports');

  const [issue, setIssue] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [issueData, messageData] = await Promise.all([
        supportService.issue(id),
        supportService.messages(id).catch(() => []),
      ]);
      setIssue(issueData);
      setStatus(issueData?.status || '');
      setMessages(messageData?.items || messageData || []);
    } catch (err) {
      setError(err.message || 'Unable to load this issue');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const postMessage = async (event) => {
    event.preventDefault();
    if (!reply.trim()) return;
    setBusy(true);
    setError('');
    try {
      await supportService.postMessage(id, { content: reply.trim() });
      setReply('');
      await load();
    } catch (err) {
      setError(err.message || 'Unable to send the message');
    } finally {
      setBusy(false);
    }
  };

  const updateStatus = async () => {
    setBusy(true);
    setError('');
    try {
      await supportService.updateIssue(id, { status });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to update the status');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading issue…" />;
  if (!issue) return <Alert severity="error">{error || 'Issue not found'}</Alert>;

  return (
    <Box>
      <PageTitle
        title={issue.title}
        subtitle={`Reported ${formatDate(issue.created_at)}`}
        actions={<Button onClick={() => navigate('/support')}>Back</Button>}
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack spacing={3}>
        <Card>
          <CardContent>
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <StatusChip status={issue.status} kind="issue" />
              {canHandle ? (
                <Stack direction="row" spacing={1}>
                  <TextField
                    select
                    size="small"
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    sx={{ minWidth: 170 }}
                  >
                    {ISSUE_STATUSES.map((value) => (
                      <MenuItem key={value} value={value}>
                        {ISSUE_STATUS_LABELS[value]}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Button variant="outlined" disabled={busy || status === issue.status} onClick={updateStatus}>
                    Update
                  </Button>
                </Stack>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  Priority: {issue.priority}
                </Typography>
              )}
            </Stack>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body2">{issue.description}</Typography>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>Conversation</Typography>
            {messages.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No messages yet.</Typography>
            ) : (
              <Stack spacing={2} divider={<Divider />}>
                {messages.map((message) => {
                  const mine = message.author_id === user?.id || message.sender_id === user?.id;
                  return (
                    <Box key={message.id} sx={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start' }}>
                      <Box
                        sx={{
                          maxWidth: '75%',
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor: mine ? 'primary.main' : 'action.hover',
                          color: mine ? 'primary.contrastText' : 'text.primary',
                        }}
                      >
                        <Typography variant="body2">{message.content || message.body}</Typography>
                        <Typography variant="caption" sx={{ opacity: 0.75 }}>
                          {formatDate(message.created_at)}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            )}

            <Box component="form" onSubmit={postMessage} sx={{ mt: 3 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField
                  fullWidth
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Write a reply…"
                  multiline
                  maxRows={4}
                />
                <Button type="submit" variant="contained" disabled={busy || !reply.trim()}>
                  Send
                </Button>
              </Stack>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
};

export default SupportIssue;
