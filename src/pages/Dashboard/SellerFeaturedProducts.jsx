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
  CardMedia,
  Chip,
  Button,
  Stack,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import toast from 'react-hot-toast';
import {
  fetchSellerFeaturedProducts,
  extendFeaturedProduct,
  removeFeaturedProduct,
  clearError,
  clearSuccess,
  clearPaymentRedirect,
} from '../../store/featureProductSlice';
import AddIcon from '@mui/icons-material/Add';
import WarningIcon from '@mui/icons-material/Warning';
import settingsClient from '../../services/settingsClient';

const SellerFeaturedProducts = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { seller_featured_products, loading, error, success, paymentRedirectUrl } = useSelector(
    (state) => state.featureProduct
  );

  const [openExtend, setOpenExtend] = useState(false);
  const [selectedForExtend, setSelectedForExtend] = useState(null);
  const [extendDuration, setExtendDuration] = useState(30);
  const [pricePerMonth, setPricePerMonth] = useState(100);
  const [durationOptions, setDurationOptions] = useState([
    { days: 30, label: '1 Month' },
    { days: 90, label: '3 Months' },
    { days: 180, label: '6 Months' },
    { days: 365, label: '1 Year' },
  ]);

  useEffect(() => {
    settingsClient.getAll().then(settings => {
      const ppm = Number(settings.featured_price_per_month) || 100;
      setPricePerMonth(ppm);
      if (Array.isArray(settings.featured_duration_options)) {
        setDurationOptions(settings.featured_duration_options);
      }
    });
  }, []);

  useEffect(() => {
    if (user?.pharmacy_id) {
      dispatch(fetchSellerFeaturedProducts(user.pharmacy_id));
    }
  }, [dispatch, user?.pharmacy_id]);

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

  useEffect(() => {
    if (paymentRedirectUrl) {
      dispatch(clearPaymentRedirect());
    }
  }, [paymentRedirectUrl, dispatch]);

  const handleExtendClick = (product) => {
    setSelectedForExtend(product);
    setOpenExtend(true);
  };

  const handleConfirmExtend = async () => {
    if (selectedForExtend) {
      dispatch(extendFeaturedProduct({
        id: selectedForExtend.id,
        durationDays: extendDuration,
        user: user,
      }));
      setOpenExtend(false);
      setSelectedForExtend(null);
      setExtendDuration(30);
    }
  };

  const handleRemove = async (productId) => {
    if (window.confirm('Remove featured status for this product?')) {
      dispatch(removeFeaturedProduct(productId));
    }
  };

  const getDaysRemaining = (endDate) => {
    if (!endDate) return null;
    try {
      const end = new Date(endDate);
      if (isNaN(end.getTime())) return null;
      const now = new Date();
      const diffTime = end.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch {
      return null;
    }
  };

  const getDisplayEndDate = (endDate) => {
    if (!endDate) return 'Not set';
    try {
      const date = new Date(endDate);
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

  const getFeaturedStatus = (fp) => {
    if (fp.status === 'active') {
      const daysRemaining = getDaysRemaining(fp.end_date);
      if (daysRemaining === null) return { label: 'Active', color: 'success' };
      if (daysRemaining <= 0) return { label: 'Expired', color: 'error' };
      if (daysRemaining <= 7) return { label: `Expiring in ${daysRemaining} days`, color: 'warning' };
      return { label: 'Active', color: 'success' };
    }
    if (fp.status === 'pending') return { label: 'Pending Payment', color: 'info' };
    return { label: fp.status || 'Unknown', color: 'default' };
  };

  const expiringProducts = seller_featured_products.filter((fp) => {
    const daysRemaining = getDaysRemaining(fp.end_date);
    return daysRemaining !== null && daysRemaining <= 7 && daysRemaining > 0;
  });

  const activeProducts = seller_featured_products.filter(
    (fp) => fp.status === 'active' && getDaysRemaining(fp.end_date) > 0
  ).length;

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
            Featured Products
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Manage and boost your products to increase visibility
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => navigate('/products/feature')}
          sx={{ height: 'fit-content' }}
        >
          Feature Product
        </Button>
      </Box>

      {expiringProducts.length > 0 && (
        <Alert severity="warning" icon={<WarningIcon />} sx={{ mb: 2 }}>
          {expiringProducts.length} of your featured product(s) expiring soon!
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Featured
              </Typography>
              <Typography variant="h5">
                {seller_featured_products.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Active
              </Typography>
              <Typography variant="h5" sx={{ color: '#2e7d32' }}>
                {activeProducts}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Expiring Soon
              </Typography>
              <Typography variant="h5" sx={{ color: '#d32f2f' }}>
                {expiringProducts.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : seller_featured_products.length > 0 ? (
        <Grid container spacing={3}>
          {seller_featured_products.map((fp) => {
            const status = getFeaturedStatus(fp);
            return (
              <Grid item xs={12} sm={6} md={4} key={fp.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  {fp.product?.images?.[0] && (
                    <CardMedia
                      component="img"
                      height="160"
                      image={fp.product.images[0]}
                      alt={fp.product?.name}
                    />
                  )}
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Chip 
                      label={status.label} 
                      color={status.color} 
                      size="small" 
                      sx={{ mb: 1 }}
                    />
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {fp.product?.name || 'Product Name'}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                      Duration: {fp.duration_days || 0} days
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                      Expires: {getDisplayEndDate(fp.end_date)}
                    </Typography>
                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleExtendClick(fp)}
                      >
                        Extend
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        variant="outlined"
                        onClick={() => handleRemove(fp.id)}
                      >
                        Remove
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      ) : (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 4 }}>
            <Typography color="textSecondary" sx={{ mb: 2 }}>
              You haven't featured any products yet
            </Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate('/products/feature')}
            >
              Feature Your First Product
            </Button>
          </CardContent>
        </Card>
      )}

      <Dialog open={openExtend} onClose={() => setOpenExtend(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Extend Featured Product</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={2}>
            <Typography variant="body2">
              Product: <strong>{selectedForExtend?.product?.name || 'Product'}</strong>
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Current expiry: {getDisplayEndDate(selectedForExtend?.end_date)}
            </Typography>

            <FormControl fullWidth>
              <InputLabel>Duration</InputLabel>
              <Select
                label="Duration"
                value={extendDuration}
                onChange={(e) => setExtendDuration(e.target.value)}
              >
                {durationOptions.map((opt) => {
                  const optPrice = Math.ceil((opt.days / 30) * pricePerMonth);
                  return (
                    <MenuItem key={opt.days} value={opt.days}>
                      {opt.label} - {optPrice} ETB
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>

            <Box sx={{ p: 1.5, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
              <Typography variant="caption" color="textSecondary">
                Additional cost: {Math.ceil(extendDuration / 30) * pricePerMonth} ETB
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenExtend(false)}>Cancel</Button>
          <Button
            onClick={handleConfirmExtend}
            variant="contained"
            color="primary"
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Proceed to Payment'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default SellerFeaturedProducts;
