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
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PageTitle from '../../../components/common/PageTitle';
import EmptyState from '../../../components/common/EmptyState';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import { platformService } from '../../../services/sbms';
import { formatDate } from '../../../utils/constants';

const AdminVerifications = () => {
  const [status, setStatus] = useState('pending');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [level, setLevel] = useState(1);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const result = await platformService.verifications(status ? { status } : {});
      setItems(result || []);
    } catch (err) {
      setError(err.message || 'Unable to load verifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const decide = async (approve) => {
    if (!selected) return;
    setBusy(true);
    setError('');
    try {
      if (approve) await platformService.approveVerification(selected.id, Number(level));
      else await platformService.rejectVerification(selected.id, reason || 'Does not meet requirements');
      setSelected(null);
      setReason('');
      await load();
    } catch (err) {
      setError(err.message || 'Unable to record the decision');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <PageTitle
        title="Verifications"
        subtitle="Review identity and skill documents."
        actions={
          <TextField select size="small" label="Status" value={status} onChange={(event) => setStatus(event.target.value)} sx={{ minWidth: 170 }}>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="approved">Approved</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
            <MenuItem value="">All</MenuItem>
          </TextField>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <LoadingSpinner message="Loading verifications…" />
      ) : items.length === 0 ? (
        <EmptyState title="Nothing to review" description="New verification requests will appear here." />
      ) : (
        <Stack spacing={2}>
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={600}>
                      {item.full_name} · {item.type}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Level requested: {item.level_requested} · submitted {formatDate(item.submitted_at)}
                    </Typography>
                    {item.rejection_reason && (
                      <Typography variant="body2" color="error">{item.rejection_reason}</Typography>
                    )}
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={item.status} color={item.status === 'approved' ? 'success' : item.status === 'rejected' ? 'error' : 'warning'} />
                    {item.status === 'pending' && (
                      <Button variant="outlined" size="small" onClick={() => { setSelected(item); setLevel(item.level_requested || 1); }}>
                        Review
                      </Button>
                    )}
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} fullWidth maxWidth="sm">
        <DialogTitle>Review verification</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Typography variant="body2">
              {selected?.full_name} requested {selected?.type} verification at level {selected?.level_requested}.
            </Typography>
            <TextField select label="Level granted" value={level} onChange={(event) => setLevel(event.target.value)} fullWidth>
              <MenuItem value={1}>Level 1</MenuItem>
              <MenuItem value={2}>Level 2</MenuItem>
              <MenuItem value={3}>Level 3</MenuItem>
            </TextField>
            <TextField label="Rejection reason (only when rejecting)" value={reason} onChange={(event) => setReason(event.target.value)} fullWidth multiline minRows={2} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Cancel</Button>
          <Button color="error" onClick={() => decide(false)} disabled={busy}>Reject</Button>
          <Button variant="contained" onClick={() => decide(true)} disabled={busy}>Approve</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminVerifications;
