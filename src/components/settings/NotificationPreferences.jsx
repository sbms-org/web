import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  FormControlLabel,
  Checkbox,
  Grid,
  Button,
  Paper,
  CircularProgress,
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  ShoppingCart as ShoppingCartIcon,
  Inventory as InventoryIcon,
  Payment as PaymentIcon,
  Star as StarIcon,
  Info as InfoIcon,
} from '@mui/icons-material';
import { notificationService } from '../../services/notifications';
import toast from 'react-hot-toast';

const PREFERENCES = [
  { id: 'newOrder', label: 'New Orders', description: 'Notify when a new order is placed', icon: <ShoppingCartIcon color="primary" /> },
  { id: 'lowStock', label: 'Low Stock Alerts', description: 'Notify when product stock is low', icon: <InventoryIcon color="warning" /> },
  { id: 'paymentReceived', label: 'Payment Received', description: 'Notify when a payment is received', icon: <PaymentIcon color="success" /> },
  { id: 'productReview', label: 'Product Reviews', description: 'Notify when a product receives a review', icon: <StarIcon color="info" /> },
  { id: 'systemUpdates', label: 'System Updates', description: 'Notify about platform updates and maintenance', icon: <InfoIcon color="default" /> },
];

const defaultPrefs = () => {
  const initial = {};
  PREFERENCES.forEach(p => { initial[p.id] = true; });
  return initial;
};

const NotificationPreferences = () => {
  const [preferences, setPreferences] = useState(defaultPrefs);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const prefs = await notificationService.getNotificationPreferences();
        setPreferences(prev => ({ ...prev, ...prefs }));
      } catch (err) {
        console.error('Failed to load notification preferences', err);
        toast.error('Failed to load preferences');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleToggle = (prefId) => {
    setPreferences(prev => ({ ...prev, [prefId]: !prev[prefId] }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await notificationService.updateNotificationPreferences(preferences);
      toast.success('Notification preferences saved');
    } catch (err) {
      console.error('Failed to save notification preferences', err);
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <NotificationsIcon sx={{ mr: 1, color: 'primary.main' }} />
            <Typography variant="h6">Notification Preferences</Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Choose which notifications you want to receive
          </Typography>

          <Grid container spacing={2}>
            {PREFERENCES.map((pref) => (
              <Grid item xs={12} md={6} key={pref.id}>
                <Paper
                  sx={{
                    p: 2,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1,
                    '&:hover': { bgcolor: 'action.hover' },
                  }}
                >
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={preferences[pref.id] || false}
                        onChange={() => handleToggle(pref.id)}
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body1" fontWeight={500} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {pref.icon}
                          {pref.label}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">{pref.description}</Typography>
                      </Box>
                    }
                  />
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            <Button variant="contained" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Preferences'}
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default NotificationPreferences;
