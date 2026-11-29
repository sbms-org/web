import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, TextField, Button,
  Grid, MenuItem, FormControl, InputLabel, Select,
  Alert, CircularProgress, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip
} from '@mui/material';
import { promotionService } from '../../services/promotions';
import { offerService } from '../../services/offers';
import { productService } from '../../services/products';
import { showToast } from '../../utils/toast';
import PageTitle from '../../components/common/PageTitle';
import { useSelector } from 'react-redux';

const CreateOffer = () => {
  const { promotionId } = useParams();
  const navigate = useNavigate();
  const user = useSelector(state => state.auth.user);
  const pharmacyId = user?.pharmacy_id;

  const [promotion, setPromotion] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingOffers, setExistingOffers] = useState([]);

  const [formData, setFormData] = useState({
    product_id: '',
    discount_type: 'percentage',
    discount_value: '',
    max_quantity: ''
  });

  const [calculatedPrice, setCalculatedPrice] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const [promo, prods] = await Promise.all([
          promotionService.getPromotionById(promotionId),
          productService.getProducts({ seller_id: pharmacyId, limit: 200 })
        ]);
        setPromotion(promo);
        setProducts(prods.products || []);

        const offers = await offerService.getOffersByPromotion(promotionId, pharmacyId);
        setExistingOffers(offers);
      } catch (err) {
        showToast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    if (pharmacyId) init();
  }, [promotionId, pharmacyId]);

  const selectedProduct = products.find(p => p.id === formData.product_id);

  useEffect(() => {
    if (!selectedProduct || !formData.discount_value) {
      setCalculatedPrice(null);
      return;
    }
    const originalPrice = parseFloat(selectedProduct.price);
    const discountVal = parseFloat(formData.discount_value);
    if (isNaN(originalPrice) || isNaN(discountVal) || discountVal <= 0) {
      setCalculatedPrice(null);
      return;
    }
    let offerPrice;
    if (formData.discount_type === 'percentage') {
      if (discountVal > 100) return;
      offerPrice = originalPrice * (1 - discountVal / 100);
    } else {
      if (discountVal >= originalPrice) return;
      offerPrice = originalPrice - discountVal;
    }
    setCalculatedPrice({
      original: originalPrice,
      offer: offerPrice,
      savings: originalPrice - offerPrice
    });
  }, [formData.product_id, formData.discount_type, formData.discount_value, selectedProduct]);

  const handleSubmit = async () => {
    if (!formData.product_id || !formData.discount_value || !calculatedPrice) {
      showToast.error('Please fill all required fields');
      return;
    }
    try {
      setSubmitting(true);
      await offerService.createOffer({
        product_id: formData.product_id,
        promotion_id: promotionId,
        pharmacy_id: pharmacyId,
        discount_type: formData.discount_type,
        discount_value: parseFloat(formData.discount_value),
        original_price: calculatedPrice.original,
        offer_price: calculatedPrice.offer,
        max_quantity: formData.max_quantity ? parseInt(formData.max_quantity) : null,
        is_active: true
      });
      showToast.success('Offer created successfully!');
      navigate('/promotions/my-offers');
    } catch (err) {
      if (err.message?.includes('unique_product_promotion')) {
        showToast.error('You already have an offer for this product in this promotion');
      } else {
        showToast.error('Failed to create offer');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
  }

  if (!promotion) {
    return <Alert severity="error">Promotion not found</Alert>;
  }

  return (
    <Box>
      <PageTitle
        title={`Create Offer - ${promotion.title}`}
        subtitle="Set a discount on one of your products for this promotion"
      />

      {promotion.description && (
        <Alert severity="info" sx={{ mb: 3 }}>{promotion.description}</Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Offer Details</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 2 }}>
                <FormControl fullWidth>
                  <InputLabel>Select Product</InputLabel>
                  <Select
                    value={formData.product_id}
                    onChange={e => setFormData({ ...formData, product_id: e.target.value, discount_value: '' })}
                    label="Select Product"
                  >
                    {products
                      .filter(p => !existingOffers.find(o => o.product_id === p.id))
                      .map(p => (
                        <MenuItem key={p.id} value={p.id}>
                          {p.name} - Br {parseFloat(p.price).toFixed(2)}
                        </MenuItem>
                      ))}
                  </Select>
                </FormControl>

                {selectedProduct && (
                  <Typography variant="body2" color="text.secondary">
                    Current price: <strong>Br {parseFloat(selectedProduct.price).toFixed(2)}</strong>
                    {selectedProduct.quantity <= 5 && (
                      <Chip size="small" label={`Stock: ${selectedProduct.quantity}`} color="warning" sx={{ ml: 1 }} />
                    )}
                  </Typography>
                )}

                <FormControl fullWidth>
                  <InputLabel>Discount Type</InputLabel>
                  <Select
                    value={formData.discount_type}
                    onChange={e => setFormData({ ...formData, discount_type: e.target.value, discount_value: '' })}
                    label="Discount Type"
                  >
                    <MenuItem value="percentage">Percentage (%)</MenuItem>
                    <MenuItem value="fixed">Fixed Amount (Br)</MenuItem>
                  </Select>
                </FormControl>

                <TextField
                  label={formData.discount_type === 'percentage' ? 'Discount Percentage (%)' : 'Discount Amount (Br)'}
                  type="number"
                  value={formData.discount_value}
                  onChange={e => setFormData({ ...formData, discount_value: e.target.value })}
                  inputProps={{
                    min: 0,
                    max: formData.discount_type === 'percentage' ? 100 : undefined,
                    step: 'any'
                  }}
                  fullWidth
                  helperText={formData.discount_type === 'percentage' ? 'Enter a value between 1 and 100' : 'Enter amount to subtract from original price'}
                />

                <TextField
                  label="Max Quantity Per Customer (Optional)"
                  type="number"
                  value={formData.max_quantity}
                  onChange={e => setFormData({ ...formData, max_quantity: e.target.value })}
                  inputProps={{ min: 1 }}
                  fullWidth
                  helperText="Leave empty for unlimited"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card sx={{ position: 'sticky', top: 80 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Price Preview</Typography>

              {calculatedPrice ? (
                <Box sx={{ textAlign: 'center', py: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Original Price
                  </Typography>
                  <Typography
                    variant="h5"
                    color="text.secondary"
                    sx={{ textDecoration: 'line-through', mb: 1 }}
                  >
                    Br {calculatedPrice.original.toFixed(2)}
                  </Typography>

                  <Typography variant="body2" color="success.main" sx={{ mb: 1 }}>
                    Offer Price
                  </Typography>
                  <Typography variant="h4" color="error.main" fontWeight={700}>
                    Br {calculatedPrice.offer.toFixed(2)}
                  </Typography>

                  <Alert severity="success" sx={{ mt: 2, justifyContent: 'center' }}>
                    Save Br {calculatedPrice.savings.toFixed(2)}
                    {formData.discount_type === 'percentage' && (
                      ` (${formData.discount_value}% OFF)`
                    )}
                  </Alert>
                </Box>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4, color: 'text.disabled' }}>
                  <Typography>Select a product and set a discount to see the price preview</Typography>
                </Box>
              )}

              <Button
                variant="contained"
                fullWidth
                size="large"
                onClick={handleSubmit}
                disabled={!calculatedPrice || submitting}
                sx={{ mt: 2 }}
              >
                {submitting ? 'Creating...' : 'Create Offer'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {existingOffers.length > 0 && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Your Existing Offers in This Promotion</Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>Original</TableCell>
                    <TableCell>Offer</TableCell>
                    <TableCell>Discount</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {existingOffers.map(offer => (
                    <TableRow key={offer.id}>
                      <TableCell>{offer.product?.name || 'N/A'}</TableCell>
                      <TableCell>Br {parseFloat(offer.original_price).toFixed(2)}</TableCell>
                      <TableCell><strong>Br {parseFloat(offer.offer_price).toFixed(2)}</strong></TableCell>
                      <TableCell>
                        {offer.discount_type === 'percentage'
                          ? `${offer.discount_value}%`
                          : `Br ${parseFloat(offer.discount_value).toFixed(2)}`}
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={offer.is_active ? 'Active' : 'Inactive'} color={offer.is_active ? 'success' : 'default'} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default CreateOffer;
