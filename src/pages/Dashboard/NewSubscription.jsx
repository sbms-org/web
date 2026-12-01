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
  CardActions,
  Button,
  Chip,
  FormControlLabel,
  Switch,
  Divider,
  CircularProgress,
  Alert,
  Stepper,
  Step,
  StepLabel,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  TextField,
} from '@mui/material';
import {
  AttachMoney,
  CalendarMonth,
  CalendarToday,
  CheckCircle,
  ArrowBack,
  ArrowForward,
  Lock,
  Phone,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { createSubscription, clearError, clearSuccess } from '../../store/pharmacySubscriptionSlice';
import { pharmacySubscriptionService } from '../../services/pharmacySubscription';
import { createAndSubmitChapaForm, getPublicKey } from '../../services/chapa';
import settingsClient from '../../services/settingsClient';

const steps = ['Select Plan', 'Review & Confirm', 'Payment'];

const NewSubscription = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { loading, error, success } = useSelector((state) => state.pharmacySubscription);

  const [activeStep, setActiveStep] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState('');
  const [autoRenew, setAutoRenew] = useState(true);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pricingPlans, setPricingPlans] = useState([]);
  const [benefits, setBenefits] = useState([]);

  useEffect(() => {
    const loadSettings = async () => {
      const settings = await settingsClient.getAll();
      const monthlyFeatures = settings.subscription_monthly_features || [
        'Full platform access', 'Unlimited products',
        'Featured products: 5/month', 'Priority support',
      ];
      const yearlyFeatures = settings.subscription_yearly_features || [
        'Everything in Monthly', '2 months FREE',
        'Featured products: 10/month', 'Dedicated account manager', 'Advanced analytics',
      ];
      setPricingPlans([
        {
          id: 'monthly',
          type: 'monthly',
          label: settings.subscription_monthly_label || 'Monthly Plan',
          price: settings.subscription_monthly_price || 500,
          currency: settings.currency || 'ETB',
          duration: `${settings.subscription_monthly_duration_days || 30} days`,
          features: monthlyFeatures,
          recommended: false,
        },
        {
          id: 'yearly',
          type: 'yearly',
          label: settings.subscription_yearly_label || 'Yearly Plan',
          price: settings.subscription_yearly_price || 5000,
          currency: settings.currency || 'ETB',
          duration: `${settings.subscription_yearly_duration_days || 365} days`,
          features: yearlyFeatures,
          recommended: true,
        },
      ]);
      setBenefits([
        'Premium listing in search results',
        '24/7 customer support access',
        'Analytics dashboard access',
        'Featured product slots included',
        'Order management tools',
        'Inventory management system',
        'Mobile app visibility',
        'Customer review management',
      ]);
    };
    loadSettings();
  }, []);

  const selectedPlanData = pricingPlans.find((p) => p.id === selectedPlan);

  useEffect(() => {
    if (success) {
      toast.success('Payment successful! Your subscription is now active.');
      dispatch(clearSuccess());
      navigate('/subscription');
    }
  }, [success, dispatch, navigate]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const handlePlanSelect = (planId) => {
    setSelectedPlan(planId);
  };

  const handleNext = () => {
    if (activeStep === 0 && !selectedPlan) {
      toast.error('Please select a subscription plan');
      return;
    }
    if (activeStep === 1 && !agreedToTerms) {
      toast.error('Please agree to the terms and conditions');
      return;
    }

    if (activeStep === steps.length - 1) {
      handleSubmitPayment();
    } else {
      setActiveStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleSubmitPayment = async () => {
    if (!user?.pharmacy_id) {
      toast.error('No pharmacy associated with your account');
      return;
    }

    if (!user?.email) {
      toast.error('Please complete your profile before subscribing');
      return;
    }

    if (phoneNumber && !/^(09|07)\d{8}$/.test(phoneNumber)) {
      toast.error('Phone number must be 10 digits (09xxxxxxxx or 07xxxxxxxx)');
      return;
    }

    const publicKey = getPublicKey();
    if (!publicKey) {
      toast.error('Payment system not configured. Please contact administrator.');
      return;
    }

    setProcessingPayment(true);
    
    try {
      // const txRef = `SUB-${user.pharmacy_id}-${Date.now()}`;

      // Safely keep total length under 50 characters
      const rawPharmacyId = String(user.pharmacy_id);

      // Slicing it down to the first 8 characters keeps it identifiable but short
      const shortPharmacyId = rawPharmacyId.substring(0, 8); 

      const txRef = `SUB-${shortPharmacyId}-${Date.now()}`;
      // Example result: SUB-64f1a2b3-1698243911000 (26 characters total)
      
      // Calculate start and end dates based on subscription type
      const now = new Date();
      const subscriptionStartDate = now.toISOString();
      
      let subscriptionEndDate;
      if (selectedPlanData.type === 'yearly') {
        // Yearly = 12 months from now
        const endDate = new Date(now);
        endDate.setMonth(endDate.getMonth() + 12);
        subscriptionEndDate = endDate.toISOString();
      } else {
        // Monthly = 1 month from now
        const endDate = new Date(now);
        endDate.setMonth(endDate.getMonth() + 1);
        subscriptionEndDate = endDate.toISOString();
      }
      
      const subscriptionData = {
        pharmacy_id: user.pharmacy_id,
        subscription_type: selectedPlanData.type,
        amount: selectedPlanData.price,
        tx_ref: txRef,
        auto_renew: autoRenew,
        status: 'pending_payment',
        subscription_start_date: subscriptionStartDate,
        subscription_end_date: subscriptionEndDate,
      };

      await dispatch(createSubscription(subscriptionData)).unwrap();

      const returnUrl = `${window.location.origin}/subscription/payment-callback`;

      const meta = {
        invoices: [
        { key: 'Plan', value: selectedPlanData.label },
        { key: 'Duration', value: selectedPlanData.duration },
        { key: 'Amount', value: `${selectedPlanData.price} ETB` }
            ]
          };


      createAndSubmitChapaForm({
        txRef: txRef,
        amount: selectedPlanData.price,
        currency: 'ETB',
        email: user.email,
        firstName: user.first_name || 'Customer',
        lastName: user.last_name || '',
        title: `ServiceBook ${selectedPlanData.type} subscription`,
        description: `Subscription: ${selectedPlanData.label} - ${selectedPlanData.duration}`,
        returnUrl: returnUrl,
        meta: meta,
      });
    } catch (err) {
      console.error('Payment error:', err);
      toast.error(err.message || 'Failed to process payment. Please try again.');
      setProcessingPayment(false);
    }
  };

  const getStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="h5" sx={{ mb: 1, fontWeight: 'bold' }}>
              Choose Your Subscription Plan
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
              Select the plan that best fits your pharmacy needs. Both plans include full
              access to the platform.
            </Typography>

            <Grid container spacing={3}>
              {pricingPlans.map((plan) => (
                <Grid item xs={12} sm={6} key={plan.id}>
                  <Card
                    onClick={() => handlePlanSelect(plan.id)}
                    sx={{
                      cursor: 'pointer',
                      border: 2,
                      borderColor: selectedPlan === plan.id ? 'primary.main' : 'transparent',
                      transition: 'all 0.2s ease',
                      '&:hover': {
                        borderColor: 'primary.light',
                        transform: 'translateY(-2px)',
                      },
                    }}
                  >
                    {plan.recommended && (
                      <Chip
                        label="Best Value"
                        color="secondary"
                        size="small"
                        sx={{ position: 'absolute', top: 12, right: 12 }}
                      />
                    )}
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        {plan.type === 'monthly' ? (
                          <CalendarMonth color="primary" />
                        ) : (
                          <CalendarToday color="primary" />
                        )}
                        <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                          {plan.label}
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', alignItems: 'baseline', mb: 2 }}>
                        <Typography variant="h3" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                          {plan.price}
                        </Typography>
                        <Typography variant="body2" color="textSecondary" sx={{ ml: 1 }}>
                          {plan.currency}
                        </Typography>
                      </Box>

                      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                        Billed {plan.type === 'monthly' ? 'monthly' : 'annually'}
                      </Typography>

                      <Divider sx={{ my: 2 }} />

                      <List dense>
                        {plan.features.map((feature, index) => (
                          <ListItem key={index} sx={{ py: 0.5 }}>
                            <ListItemIcon sx={{ minWidth: 32 }}>
                              <CheckCircle color="success" fontSize="small" />
                            </ListItemIcon>
                            <ListItemText
                              primary={feature}
                              primaryTypographyProps={{ variant: 'body2' }}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </CardContent>

                    <CardActions sx={{ p: 2, pt: 0 }}>
                      <Button
                        fullWidth
                        variant={selectedPlan === plan.id ? 'contained' : 'outlined'}
                        onClick={() => handlePlanSelect(plan.id)}
                      >
                        {selectedPlan === plan.id ? 'Selected' : 'Select Plan'}
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="h5" sx={{ mb: 1, fontWeight: 'bold' }}>
              Review Your Subscription
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
              Please review your selected plan before completing your subscription.
            </Typography>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">
                      Selected Plan
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      {selectedPlanData?.label}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">
                      Duration
                    </Typography>
                    <Typography variant="body1">
                      {selectedPlanData?.duration}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">
                      Amount
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      {selectedPlanData?.price} {selectedPlanData?.currency}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">
                      Billing Cycle
                    </Typography>
                    <Typography variant="body1">
                      {selectedPlanData?.type === 'monthly' ? 'Monthly' : 'Annually'}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Plan Benefits
                </Typography>
                <List>
                  {selectedPlanData?.features.map((feature, index) => (
                    <ListItem key={index} sx={{ py: 0.25 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <CheckCircle color="success" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={feature}
                        primaryTypographyProps={{ variant: 'body2' }}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <FormControlLabel
                  control={
                    <Switch checked={autoRenew} onChange={(e) => setAutoRenew(e.target.checked)} />
                  }
                  label={
                    <Box>
                      <Typography variant="body1" sx={{ fontWeight: '500' }}>
                        Enable Auto-Renew
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        Your subscription will automatically renew before expiry. You can disable
                        this anytime.
                      </Typography>
                    </Box>
                  }
                />
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <FormControlLabel
                  control={
                    <Switch checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)} />
                  }
                  label={
                    <Typography variant="body2">
                      I agree to the Terms and Conditions and understand that this subscription will
                      make my pharmacy visible to customers on the platform.
                    </Typography>
                  }
                />
              </CardContent>
            </Card>
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="h5" sx={{ mb: 1, fontWeight: 'bold' }}>
              Complete Payment
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
              Click the button below to proceed with secure payment via Chapa.
            </Typography>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">
                      Plan
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      {selectedPlanData?.label}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="caption" color="textSecondary">
                      Amount to Pay
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                      {selectedPlanData?.price} ETB
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Phone color="primary" />
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                    Contact Information
                  </Typography>
                </Box>
                <TextField
                  fullWidth
                  label="Phone Number (Optional)"
                  placeholder="09xxxxxxxx or 07xxxxxxxx"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  helperText="Required for some payment methods like Telebirr"
                />
              </CardContent>
            </Card>

            <Card sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Why Subscribe?
                </Typography>
                <Grid container spacing={2}>
                  {benefits.slice(0, 4).map((benefit, index) => (
                    <Grid item xs={12} sm={6} key={index}>
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                        <CheckCircle sx={{ color: 'success.main', fontSize: 20 }} />
                        <Typography variant="body2">{benefit}</Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Lock sx={{ fontSize: 20, color: 'success.main' }} />
                  <Typography variant="subtitle2">Secure Payment via Chapa</Typography>
                </Box>
                <Typography variant="caption" color="textSecondary">
                  Your payment is securely processed by Chapa. We never store your payment details.
                </Typography>
              </CardContent>
            </Card>

            <Alert severity="info" sx={{ mt: 2 }}>
              After payment, your pharmacy will become visible to customers on the ServiceBook mobile app.
            </Alert>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate('/subscription')}
        sx={{ mb: 2 }}
      >
        Back to Subscription
      </Button>

      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          New Subscription
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Start your pharmacy subscription to make your business visible to customers
        </Typography>
      </Box>

      <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      {(loading || processingPayment) && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <Box sx={{ textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" sx={{ mt: 2 }}>
              {processingPayment ? 'Redirecting to payment...' : 'Loading...'}
            </Typography>
          </Box>
        </Box>
      )}

      {!loading && !processingPayment && getStepContent(activeStep)}

      {!loading && !processingPayment && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
          <Button
            disabled={activeStep === 0}
            onClick={handleBack}
            startIcon={<ArrowBack />}
          >
            Back
          </Button>
          <Button
            variant="contained"
            onClick={handleNext}
            endIcon={activeStep === steps.length - 1 ? <AttachMoney /> : <ArrowForward />}
            disabled={activeStep === 0 && !selectedPlan}
          >
            {activeStep === steps.length - 1 ? 'Pay with Chapa' : 'Next'}
          </Button>
        </Box>
      )}
    </Container>
  );
};

export default NewSubscription;
