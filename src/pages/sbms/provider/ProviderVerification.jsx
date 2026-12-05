import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PageTitle from '../../../components/common/PageTitle';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import EmptyState from '../../../components/common/EmptyState';
import { providerService } from '../../../services/sbms';
import { formatDate } from '../../../utils/constants';

const STATUS_COLORS = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  expired: 'default',
};

const ProviderVerification = () => {
  const [profile, setProfile] = useState(null);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingVerification, setSavingVerification] = useState(false);

  const [form, setForm] = useState({
    display_name: '',
    bio: '',
    years_experience: '',
    service_radius_m: '5000',
    home_lat: '',
    home_lng: '',
  });
  const [verification, setVerification] = useState({
    type: 'identity',
    level_requested: 1,
    document_url: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [profileData, verificationData] = await Promise.all([
        providerService.myProfile().catch(() => null),
        providerService.verifications().catch(() => []),
      ]);
      setProfile(profileData);
      setVerifications(verificationData || []);
      if (profileData) {
        setForm({
          display_name: profileData.display_name || '',
          bio: profileData.bio || '',
          years_experience: profileData.years_experience ?? '',
          service_radius_m: profileData.service_radius_m ?? '5000',
          home_lat: profileData.home_lat ?? '',
          home_lng: profileData.home_lng ?? '',
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to load verification details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setError('');
    setNotice('');
    try {
      await providerService.updateMyProfile({
        display_name: form.display_name,
        bio: form.bio || undefined,
        years_experience: form.years_experience ? Number(form.years_experience) : undefined,
        service_radius_m: form.service_radius_m ? Number(form.service_radius_m) : undefined,
        home_lat: form.home_lat ? Number(form.home_lat) : undefined,
        home_lng: form.home_lng ? Number(form.home_lng) : undefined,
      });
      setNotice('Provider profile saved.');
      await load();
    } catch (err) {
      setError(err.message || 'Unable to save the provider profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const submitVerification = async (event) => {
    event.preventDefault();
    setSavingVerification(true);
    setError('');
    setNotice('');
    try {
      await providerService.submitVerification({
        type: verification.type,
        level_requested: Number(verification.level_requested),
        document_url: verification.document_url || undefined,
      });
      setNotice('Verification submitted. The platform team will review it.');
      setVerification({ type: 'identity', level_requested: 1, document_url: '' });
      await load();
    } catch (err) {
      setError(err.message || 'Unable to submit verification');
    } finally {
      setSavingVerification(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading verification…" />;

  return (
    <Box>
      <PageTitle
        title="Verification"
        subtitle="Build trust by verifying your identity and skills."
      />

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {notice && <Alert severity="success" sx={{ mb: 2 }}>{notice}</Alert>}

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                {profile ? 'Provider profile' : 'Create your provider profile'}
              </Typography>
              <Box component="form" onSubmit={saveProfile}>
                <Stack spacing={2}>
                  <TextField label="Display name" value={form.display_name} onChange={(event) => setForm((prev) => ({ ...prev, display_name: event.target.value }))} required fullWidth />
                  <TextField label="Bio" value={form.bio} onChange={(event) => setForm((prev) => ({ ...prev, bio: event.target.value }))} multiline minRows={3} fullWidth />
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Years of experience" type="number" value={form.years_experience} onChange={(event) => setForm((prev) => ({ ...prev, years_experience: event.target.value }))} fullWidth />
                    <TextField label="Service radius (m)" type="number" value={form.service_radius_m} onChange={(event) => setForm((prev) => ({ ...prev, service_radius_m: event.target.value }))} fullWidth />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField label="Home latitude" type="number" value={form.home_lat} onChange={(event) => setForm((prev) => ({ ...prev, home_lat: event.target.value }))} fullWidth />
                    <TextField label="Home longitude" type="number" value={form.home_lng} onChange={(event) => setForm((prev) => ({ ...prev, home_lng: event.target.value }))} fullWidth />
                  </Stack>
                  <Button type="submit" variant="contained" disabled={savingProfile}>
                    {savingProfile ? 'Saving…' : 'Save provider profile'}
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Request verification</Typography>
              <Box component="form" onSubmit={submitVerification}>
                <Stack spacing={2}>
                  <TextField select label="Type" value={verification.type} onChange={(event) => setVerification((prev) => ({ ...prev, type: event.target.value }))} fullWidth>
                    <MenuItem value="identity">Identity</MenuItem>
                    <MenuItem value="skill">Skill / licence</MenuItem>
                    <MenuItem value="address">Address</MenuItem>
                  </TextField>
                  <TextField select label="Level" value={verification.level_requested} onChange={(event) => setVerification((prev) => ({ ...prev, level_requested: event.target.value }))} fullWidth>
                    <MenuItem value={1}>Level 1 — basic</MenuItem>
                    <MenuItem value={2}>Level 2 — verified</MenuItem>
                    <MenuItem value={3}>Level 3 — trusted</MenuItem>
                  </TextField>
                  <TextField label="Document URL" value={verification.document_url} onChange={(event) => setVerification((prev) => ({ ...prev, document_url: event.target.value }))} fullWidth helperText="Link to an uploaded document" />
                  <Button type="submit" variant="outlined" disabled={savingVerification}>
                    {savingVerification ? 'Submitting…' : 'Submit for review'}
                  </Button>
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Verification history</Typography>
              {verifications.length === 0 ? (
                <EmptyState title="No verification requests" description="Submit your identity or skill documents to get verified." />
              ) : (
                <Stack divider={<Divider />} spacing={2}>
                  {verifications.map((item) => (
                    <Stack key={item.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1}>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>
                          {item.type} · Level {item.level_requested}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Submitted {formatDate(item.submitted_at)}
                        </Typography>
                        {item.rejection_reason && (
                          <Typography variant="body2" color="error">
                            {item.rejection_reason}
                          </Typography>
                        )}
                      </Box>
                      <Chip size="small" label={item.status} color={STATUS_COLORS[item.status] || 'default'} />
                    </Stack>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ProviderVerification;
