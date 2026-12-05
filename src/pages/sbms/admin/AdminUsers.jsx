import { useCallback, useEffect, useState } from 'react';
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
import { userService } from '../../../services/sbms';
import { formatDate, ROLE_LABELS } from '../../../utils/constants';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [assignRole, setAssignRole] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await userService.list({
        search: search || undefined,
        role: roleFilter || undefined,
        limit: 100,
      });
      setUsers(result?.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => {
    userService.roles().then(setRoles).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const toggleSuspend = async (user) => {
    setBusy(true);
    setError('');
    try {
      if (user.is_active) await userService.suspend(user.id);
      else await userService.unsuspend(user.id);
      await load();
    } catch (err) {
      setError(err.message || 'Unable to update the user');
    } finally {
      setBusy(false);
    }
  };

  const grantRole = async () => {
    if (!selected || !assignRole) return;
    setBusy(true);
    setError('');
    try {
      await userService.assignRole(selected.id, assignRole);
      setSelected(null);
      setAssignRole('');
      await load();
    } catch (err) {
      setError(err.message || 'Unable to assign the role');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <PageTitle
        title="Users"
        subtitle="Search accounts, manage access and assign roles."
        actions={
          <Stack direction="row" spacing={1}>
            <TextField size="small" placeholder="Search name, phone or email" value={search} onChange={(event) => setSearch(event.target.value)} />
            <TextField select size="small" label="Role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} sx={{ minWidth: 160 }}>
              <MenuItem value="">All roles</MenuItem>
              {roles.map((role) => (
                <MenuItem key={role.id} value={role.code}>{ROLE_LABELS[role.code] || role.name}</MenuItem>
              ))}
            </TextField>
          </Stack>
        }
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <LoadingSpinner message="Loading users…" />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="Try a different search or role filter." />
      ) : (
        <Stack spacing={1.5}>
          {users.map((user) => (
            <Card key={user.id}>
              <CardContent sx={{ py: 1.5 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1.5}>
                  <Box>
                    <Typography variant="subtitle2">{user.full_name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {user.email || user.phone} · joined {formatDate(user.created_at)}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={user.is_active ? 'Active' : 'Suspended'} color={user.is_active ? 'success' : 'error'} />
                    <Button size="small" onClick={() => { setSelected(user); setAssignRole(''); }}>Role</Button>
                    <Button size="small" color={user.is_active ? 'error' : 'primary'} disabled={busy} onClick={() => toggleSuspend(user)}>
                      {user.is_active ? 'Suspend' : 'Restore'}
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} fullWidth maxWidth="xs">
        <DialogTitle>Assign a role</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Add a role to {selected?.full_name}. Roles can be added on top of existing ones.
          </Typography>
          <TextField select fullWidth label="Role" value={assignRole} onChange={(event) => setAssignRole(event.target.value)}>
            {roles.map((role) => (
              <MenuItem key={role.id} value={role.id}>{ROLE_LABELS[role.code] || role.name}</MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Cancel</Button>
          <Button variant="contained" disabled={!assignRole || busy} onClick={grantRole}>Assign</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminUsers;
