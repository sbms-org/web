import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Button,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Checkbox,
  FormControlLabel,
  Alert,
  TextField,
} from '@mui/material';
import {
  ArrowBack,
  AttachMoney,
  Lock,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { featureProductService } from '../../services/featureProduct';
import { createAndSubmitChapaForm, generateTxRef, getPublicKey } from '../../services/chapa';
import settingsClient from '../../services/settingsClient';

const FeatureProductPayment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);

  const product = location.state?.product;

  const [duration, setDuration] = useState(30);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [pricePerMonth, setPricePerMonth] = useState(100);
  const [durations, setDurations] = useState([
    { value: 30, label: '1 Month', months: 1 },
    { value: 90, label: '3 Months', months: 3 },
    { value: 180, label: '6 Months', months: 6 },
    { value: 365, label: '1 Year', months: 12 },
  ]);

  useEffect(() => {
    const load = async () => {
      const settings = await settingsClient.getAll();
      const ppm = Number(settings.featured_price_per_month) || 100;
      setPricePerMonth(ppm);
      if (Array.isArray(settings.featured_duration_options)) {
        setDurations(settings.featured_duration_options.map(opt => ({
          value: opt.days,
          label: opt.label,
          months: opt.months,
        })));
      }
    };
    load();
  }, []);

  const calculateAmount = () => {
    return Math.ceil(duration / 30) * pricePerMonth;
  };

  useEffect(() => {
    if (!product) {
      toast.error('No product selected. Please select a product first.');
      navigate('/products/feature');
    }
  }, [product, navigate]);

  const handleProceedToPayment = async () => {
    if (!agreedToTerms) {
      toast.error('Please agree to the terms and conditions');
      return;
    }

    if (!product || !user?.pharmacy_id) {
      toast.error('Invalid data. Please try again.');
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
      const txRef = generateTxRef('FP');
      
      // Calculate start and end dates based on duration
      const now = new Date();
      const startDate = now.toISOString();
      const endDate = new Date(now.getTime() + duration * 24 * 60 * 60 * 1000).toISOString();
      
      const featuredProductData = {
        product_id: product.id,
        pharmacy_id: user.pharmacy_id,
        duration_days: duration,
        amount: calculateAmount(),
        tx_ref: txRef,
        status: 'pending',
        start_date: startDate,
        end_date: endDate,
      };

      await featureProductService.createFeaturedProduct(featuredProductData);

      const returnUrl = `${window.location.origin}/products/feature/payment-callback`;

      const meta = {
        invoices: [
          { key: 'Product', value: product.name },
          { key: 'Duration', value: `${duration} days` },
          { key: 'Price', value: `${calculateAmount()} ETB` }
        ]
      };

      createAndSubmitChapaForm({
        txRef: txRef,
        amount: calculateAmount(),
        currency: 'ETB',
        email: user.email,
        firstName: user.first_name || 'Customer',
        lastName: user.last_name || '',
        title: 'ServiceBook Featured Product Payment',
        description: `Featured product: ${product.name} for ${duration} days`,
        returnUrl: returnUrl,
        meta: meta,
      });
    } catch (err) {
      console.error('Payment error:', err);
      toast.error(err.message || 'Failed to initiate payment. Please try again.');
      setProcessingPayment(false);
    }
  };

  if (!product) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 3 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => navigate('/products/feature')}
        sx={{ mb: 2 }}
      >
        Back to Product Selection
      </Button>

      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          Feature Product Payment
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Complete payment to start featuring your product
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                Product Details
              </Typography>
              
              {product.images && product.images.length > 0 && (
                <CardMedia
                  component="img"
                  height="200"
                  image={product.images[0]}
                  alt={product.name}
                  sx={{ borderRadius: 1, mb: 2 }}
                />
              )}
              
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                {product.name}
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                {product.categories?.name || 'Uncategorized'}
              </Typography>
              
              {product.price && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Price</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {product.price} ETB
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                Payment Details
              </Typography>

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Duration</InputLabel>
                <Select
                  value={duration}
                  label="Duration"
                  onChange={(e) => setDuration(e.target.value)}
                >
                  {durations.map((d) => (
                    <MenuItem key={d.value} value={d.value}>
                      {d.label} - {Math.ceil(d.value / 30) * pricePerMonth} ETB
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Phone Number (Optional)"
                placeholder="09xxxxxxxx or 07xxxxxxxx"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                sx={{ mb: 2 }}
                helperText="Required for some payment methods"
              />

              <Divider sx={{ my: 2 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2">Duration</Typography>
                <Typography variant="body2">
                  {Math.ceil(duration / 30)} month(s)
                </Typography>
              </Box>
              
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2">Price per month</Typography>
                <Typography variant="body2">{pricePerMonth} ETB</Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                  Total
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                  {calculateAmount()} ETB
                </Typography>
              </Box>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                  />
                }
                label={
                  <Typography variant="body2">
                    I agree to the featured product terms and understand this is a monthly fee
                  </Typography>
                }
              />
            </CardContent>
          </Card>

          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Lock sx={{ fontSize: 20, color: 'success.main' }} />
                <Typography variant="subtitle2">Secure Payment</Typography>
              </Box>
              <Typography variant="caption" color="textSecondary">
                Payments are processed securely via Chapa. Your payment information is never stored.
              </Typography>
            </CardContent>
          </Card>

          <Button
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            startIcon={processingPayment ? <CircularProgress size={20} color="inherit" /> : <AttachMoney />}
            onClick={handleProceedToPayment}
            disabled={!agreedToTerms || processingPayment}
            sx={{ mt: 2 }}
          >
            {processingPayment ? 'Processing...' : 'Pay with Chapa'}
          </Button>

          {processingPayment && (
            <Alert severity="info" sx={{ mt: 2 }}>
              You will be redirected to Chapa payment page to complete your purchase.
            </Alert>
          )}
        </Grid>
      </Grid>
    </Container>
  );
};

export default FeatureProductPayment;
