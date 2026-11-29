import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  Button,
  Stack,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Switch,
  Divider,
} from '@mui/material';
import toast from 'react-hot-toast';
import {
  fetchMySubscription,
  renewSubscription,
  cancelSubscription,
  updateAutoRenew,
  clearError,
  clearSuccess,
} from '../../store/pharmacySubscriptionSlice';
import WarningIcon from '@mui/icons-material/Warning';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';

const SellerSubscription = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { my_subscription, loading, error, success } = useSelector(
    (state) => state.pharmacySubscription
  );

  const [openCancelConfirm, setOpenCancelConfirm] = useState(false);
  const [autoRenewEnabled, setAutoRenewEnabled] = useState(false);

  useEffect(() => {
    if (user?.pharmacy_id) {
      dispatch(fetchMySubscription(user.pharmacy_id));
    }
  }, [dispatch, user?.pharmacy_id]);

  useEffect(() => {
    if (my_subscription) {
      setAutoRenewEnabled(my_subscription.auto_renew);
    }
  }, [my_subscription]);

  useEffect(() => {
    if (success) {
      toast.success('Operation completed successfully!');
      dispatch(clearSuccess());
    }
  }, [success, dispatch]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const handleRenew = () => {
    navigate('/subscription/new');
  };

  const handleCancelSubscription = () => {
    dispatch(cancelSubscription(user?.pharmacy_id));
    setOpenCancelConfirm(false);
  };

  const handleAutoRenewChange = (event) => {
    setAutoRenewEnabled(event.target.checked);
    dispatch(updateAutoRenew({
      pharmacyId: user?.pharmacy_id,
      autoRenew: event.target.checked,
    }));
  };

  const getDisplayDate = (dateStr) => {
    if (!dateStr) return 'Not set';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return 'Invalid date';
      return date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });
    } catch {
      return 'Invalid date';
    }
  };

  const getDaysRemaining = () => {
    if (!my_subscription?.subscription_end_date) return null;
    try {
      const end = new Date(my_subscription.subscription_end_date);
      if (isNaN(end.getTime())) return null;
      const now = new Date();
      const diffTime = end.getTime() - now.getTime();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return null;
    }
  };

  const isActive = my_subscription?.status === 'active';
  const isPendingPayment = my_subscription?.status === 'pending_payment';
  const isExpired = my_subscription?.status === 'expired';
  const isCancelled = my_subscription?.status === 'cancelled';
  
  const daysRemaining = getDaysRemaining();
  const isExpiring = daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0;

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          Pharmacy Subscription
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Manage your pharmacy account subscription and keep your business active
        </Typography>
      </Box>

      {isExpiring && (
        <Alert severity="warning" icon={<WarningIcon />} sx={{ mb: 2 }}>
          Your subscription is expiring in {daysRemaining} days. Renew now to avoid interruptions.
        </Alert>
      )}

      {isPendingPayment && (
        <Alert severity="warning" icon={<WarningIcon />} sx={{ mb: 2 }}>
          Payment pending - Please complete payment to keep your account active
        </Alert>
      )}

      {isExpired && (
        <Alert severity="error" icon={<WarningIcon />} sx={{ mb: 2 }}>
          Your subscription has expired. Renew immediately to restore your pharmacy listing.
        </Alert>
      )}

      {isCancelled && (
        <Alert severity="info" icon={<CancelIcon />} sx={{ mb: 2 }}>
          Your subscription has been cancelled. Start a new subscription to list your pharmacy.
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : my_subscription ? (
        <>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={7}>
              <Card>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      Current Subscription
                    </Typography>
                    <Chip 
                      label={isActive ? 'Active' : (isPendingPayment ? 'Pending Payment' : my_subscription.status || 'Unknown')} 
                      color={isActive ? 'success' : (isPendingPayment ? 'warning' : 'default')} 
                    />
                  </Box>
                  
                  <Stack spacing={2}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="textSecondary">Plan</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {my_subscription.subscription_type === 'yearly' ? 'Yearly Plan' : 'Monthly Plan'}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="textSecondary">Amount</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {my_subscription.amount} ETB
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="textSecondary">Start Date</Typography>
                      <Typography variant="body2">
                        {getDisplayDate(my_subscription.subscription_start_date)}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="textSecondary">End Date</Typography>
                      <Typography variant="body2">
                        {getDisplayDate(my_subscription.subscription_end_date)}
                      </Typography>
                    </Box>
                    {daysRemaining !== null && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="textSecondary">Days Remaining</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500, color: daysRemaining <= 7 ? 'error.main' : 'text.primary' }}>
                          {daysRemaining > 0 ? daysRemaining : 0} days
                        </Typography>
                      </Box>
                    )}
                  </Stack>

                  <Divider sx={{ my: 2 }} />

                  <Stack direction="row" spacing={2}>
                    {(isPendingPayment || isExpired) && (
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={handleRenew}
                      >
                        {isExpired ? 'Renew Now' : 'Complete Payment'}
                      </Button>
                    )}
                    {isActive && (
                      <>
                        <Button variant="outlined" onClick={handleRenew}>
                          Upgrade Plan
                        </Button>
                        <Button variant="outlined" color="error" onClick={() => setOpenCancelConfirm(true)}>
                          Cancel
                        </Button>
                      </>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={5}>
              <Card>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                    Auto-Renew Settings
                  </Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={autoRenewEnabled}
                        onChange={handleAutoRenewChange}
                        disabled={!isActive}
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          Enable Auto-Renew
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Automatically renew before expiry
                        </Typography>
                      </Box>
                    }
                  />
                </CardContent>
              </Card>

              <Card sx={{ mt: 2 }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                    Subscription Benefits
                  </Typography>
                  <Stack spacing={1}>
                    {[
                      'Premium listing in search',
                      'Unlimited products',
                      'Featured products slots',
                      'Analytics dashboard',
                      '24/7 customer support',
                    ].map((benefit, i) => (
                      <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CheckCircleIcon sx={{ color: '#2e7d32', fontSize: 18 }} />
                        <Typography variant="body2">{benefit}</Typography>
                      </Box>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      ) : (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="textSecondary" sx={{ mb: 2 }}>
              You don't have an active subscription yet
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
              Subscribe to make your pharmacy visible to customers on the mobile app
            </Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate('/subscription/new')}
            >
              Get Started with a Subscription
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={openCancelConfirm} onClose={() => setOpenCancelConfirm(false)}>
        <DialogTitle>Cancel Subscription</DialogTitle>
        <DialogContent>
          <Typography sx={{ my: 2 }}>
            Are you sure you want to cancel your subscription? Your pharmacy will no longer be visible to customers.
          </Typography>
          <Alert severity="warning">
            This action cannot be undone. You can subscribe again anytime.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCancelConfirm(false)}>Keep Subscription</Button>
          <Button
            onClick={handleCancelSubscription}
            color="error"
            variant="contained"
            disabled={loading}
          >
            Cancel Now
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default SellerSubscription;
