import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Avatar,
  Switch,
  FormControlLabel,
} from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import { sellerSettingsService } from '../../services/sellerSettings';
import toast from 'react-hot-toast';

const StoreProfile = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoPreview, setLogoPreview] = useState(null);
  const [formData, setFormData] = useState({
    storeName: '',
    storeDescription: '',
    storeLogo: null,
    contactEmail: '',
    contactPhone: '',
    address: '',
    firstName: '',
    lastName: '',
    phone: '',
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await sellerSettingsService.getStoreProfile();
      setFormData({
        storeName: data.store_name || '',
        storeDescription: data.store_description || '',
        storeLogo: null,
        contactEmail: data.contact_email || '',
        contactPhone: data.contact_phone || '',
        address: data.address || '',
        hidePrices: data.hide_prices || false,
        firstName: data.profile?.first_name || '',
        lastName: data.profile?.last_name || '',
        phone: data.profile?.phone || '',
      });
      if (data.store_logo) {
        setLogoPreview(data.store_logo);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast.error('Failed to load store profile');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Image size should be less than 2MB');
        return;
      }
      setFormData(prev => ({ ...prev, storeLogo: file }));
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.storeName.trim()) {
      toast.error('Store name is required');
      return;
    }

    try {
      setSaving(true);
      await sellerSettingsService.updateStoreProfile(formData);
      toast.success('Store profile saved successfully');
      await fetchProfile();
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to save store profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>Store Profile</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Manage your store information and contact details
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Store Name"
                name="storeName"
                value={formData.storeName}
                onChange={handleInputChange}
                required
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Store Description"
                name="storeDescription"
                value={formData.storeDescription}
                onChange={handleInputChange}
                multiline
                rows={3}
              />
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.hidePrices}
                    onChange={(e) => setFormData(prev => ({ ...prev, hidePrices: e.target.checked }))}
                    name="hidePrices"
                    color="primary"
                  />
                }
                label={
                  <Box>
                    <Typography variant="subtitle2" fontWeight="600">
                      Hide Product Prices in Mobile App
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      When enabled, product prices for your store will be hidden from public mobile app users.
                    </Typography>
                  </Box>
                }
              />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle2" gutterBottom>Store Logo</Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar src={logoPreview} alt="Store Logo" sx={{ width: 80, height: 80 }} variant="rounded" />
                <Box>
                  <input accept="image/*" style={{ display: 'none' }} id="logo-upload" type="file" onChange={handleLogoChange} />
                  <label htmlFor="logo-upload">
                    <Button variant="outlined" component="span" startIcon={<PhotoCamera />}>Upload Logo</Button>
                  </label>
                  <Typography variant="caption" display="block" sx={{ mt: 1, color: 'text.secondary' }}>
                    Recommended: 200x200px, Max size: 2MB
                  </Typography>
                </Box>
              </Box>
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, fontWeight: 600 }}>Owner Information</Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField fullWidth label="First Name" name="firstName" value={formData.firstName} onChange={handleInputChange} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Last Name" name="lastName" value={formData.lastName} onChange={handleInputChange} />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle1" sx={{ mt: 2, mb: 1, fontWeight: 600 }}>Contact Information</Typography>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Contact Email" name="contactEmail" type="email" value={formData.contactEmail} onChange={handleInputChange} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Contact Phone" name="contactPhone" value={formData.contactPhone} onChange={handleInputChange} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Personal Phone" name="phone" value={formData.phone} onChange={handleInputChange} />
            </Grid>

            <Grid item xs={12}>
              <TextField fullWidth label="Address" name="address" value={formData.address} onChange={handleInputChange} multiline rows={2} />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
                <Button variant="outlined" onClick={fetchProfile} disabled={saving}>Reset</Button>
                <Button type="submit" variant="contained" disabled={saving} startIcon={saving && <CircularProgress size={20} />}>
                  {saving ? 'Saving...' : 'Save Profile'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

export default StoreProfile;
