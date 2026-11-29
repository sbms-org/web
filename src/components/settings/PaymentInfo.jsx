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
  MenuItem,
} from '@mui/material';
import { sellerSettingsService } from '../../services/sellerSettings';
import toast from 'react-hot-toast';

const BANKS = [
  'Commercial Bank of Ethiopia',
  'Dashen Bank',
  'Bank of Abyssinia',
  'Wegagen Bank',
  'United Bank',
  'Nib International Bank',
  'Berhan International Bank',
  'Lion International Bank',
  'Zemen Bank',
  'Oromia Bank',
  'Coop Bank of Oromia',
  'Abay Bank',
  'Debub Global Bank',
  'Buna International Bank',
  'ShemBank',
  'Addis International Bank',
  'Hibret Bank',
  'Enat Bank',
  'Goh Betoch Bank',
  'Ahad Bank',
];

const PaymentInfo = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    bankName: '',
    bankAccountNumber: '',
    bankAccountHolder: '',
  });

  useEffect(() => {
    fetchPaymentInfo();
  }, []);

  const fetchPaymentInfo = async () => {
    try {
      setLoading(true);
      const data = await sellerSettingsService.getPaymentInfo();
      setFormData({
        bankName: data.bank_name || '',
        bankAccountNumber: data.bank_account_number || '',
        bankAccountHolder: data.bank_account_holder || '',
      });
    } catch (error) {
      console.error('Error fetching payment info:', error);
      toast.error('Failed to load payment information');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.bankName) {
      toast.error('Please select a bank');
      return;
    }
    if (!formData.bankAccountNumber.trim()) {
      toast.error('Account number is required');
      return;
    }
    if (!formData.bankAccountHolder.trim()) {
      toast.error('Account holder name is required');
      return;
    }

    try {
      setSaving(true);
      await sellerSettingsService.updatePaymentInfo(formData);
      toast.success('Payment information saved successfully');
    } catch (error) {
      console.error('Error saving payment info:', error);
      toast.error('Failed to save payment information');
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
          <Typography variant="h6" gutterBottom>Payment Information</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Manage your bank account details for receiving payouts
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                select
                label="Bank Name"
                name="bankName"
                value={formData.bankName}
                onChange={handleInputChange}
                required
              >
                {BANKS.map((bank) => (
                  <MenuItem key={bank} value={bank}>{bank}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Account Number"
                name="bankAccountNumber"
                value={formData.bankAccountNumber}
                onChange={handleInputChange}
                required
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Account Holder Name"
                name="bankAccountHolder"
                value={formData.bankAccountHolder}
                onChange={handleInputChange}
                required
                helperText="Name as it appears on your bank account"
              />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
                <Button variant="outlined" onClick={fetchPaymentInfo} disabled={saving}>Reset</Button>
                <Button type="submit" variant="contained" disabled={saving} startIcon={saving && <CircularProgress size={20} />}>
                  {saving ? 'Saving...' : 'Save Payment Info'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

export default PaymentInfo;
