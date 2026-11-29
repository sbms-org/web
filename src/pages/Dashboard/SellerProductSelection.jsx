import React, { useState, useEffect, useCallback } from 'react';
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
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import {
  Search as SearchIcon,
  ArrowBack,
  Star,
  StarBorder,
  LocalPharmacy,
  Block as BlockIcon,
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { fetchProducts, setFilters, clearFilters } from '../../store/productSlice';
import { fetchCategories } from '../../store/categorySlice';
import { fetchSellerFeaturedProducts } from '../../store/featureProductSlice';
import { useDebounce } from '../../hooks/useDebounce';
import settingsClient from '../../services/settingsClient';

const SellerProductSelection = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { products, loading: productsLoading, pagination, filters } = useSelector((state) => state.products);
  const { categories } = useSelector((state) => state.categories);
  const { seller_featured_products, loading: featuredLoading, error: featuredError } = useSelector((state) => state.featureProduct);
  const [featuredPricePerMonth, setFeaturedPricePerMonth] = useState(100);

  useEffect(() => {
    settingsClient.getNumber('featured_price_per_month', 100).then(setFeaturedPricePerMonth);
  }, []);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [featuredProductIds, setFeaturedProductIds] = useState([]);

  const debouncedSearch = useDebounce(search, 500);

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    const sellerId = user?.pharmacy_id;
    console.log('User pharmacy_id:', sellerId, user);
    if (sellerId) {
      dispatch(setFilters({ seller_id: sellerId }));
      dispatch(fetchSellerFeaturedProducts(sellerId));
    }
  }, [user?.pharmacy_id, dispatch]);

  useEffect(() => {
    const sellerId = user?.pharmacy_id;
    if (sellerId) {
      const params = {
        page: 1,
        limit: 100,
        search: debouncedSearch || undefined,
        category: category || undefined,
        seller_id: sellerId,
        status: 'approved',
      };
      dispatch(fetchProducts(params));
    }
  }, [user?.pharmacy_id, debouncedSearch, category, dispatch]);

  useEffect(() => {
    if (featuredError) {
      console.error('Featured products error:', featuredError);
    }
    if (seller_featured_products && Array.isArray(seller_featured_products)) {
      const activeIds = seller_featured_products
        .filter((fp) => fp.status === 'active' || fp.status === 'pending')
        .map((fp) => fp.product_id);
      setFeaturedProductIds(activeIds);
    }
  }, [seller_featured_products, featuredError]);

  const isProductFeatured = useCallback((productId) => {
    return featuredProductIds.includes(productId);
  }, [featuredProductIds]);

  const handleProductSelect = (product) => {
    if (isProductFeatured(product.id)) {
      toast.error('This product is already featured');
      return;
    }
    setSelectedProduct(product);
  };

  const handleContinue = () => {
    if (selectedProduct && !isProductFeatured(selectedProduct.id)) {
      navigate('/products/feature/payment', {
        state: { product: selectedProduct },
      });
    }
  };

  const showSpinner = (productsLoading || featuredLoading) && products.length === 0 && !featuredError;

  const nonFeaturedProducts = products.filter((p) => !featuredProductIds.includes(p.id));

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => {
          dispatch(clearFilters());
          navigate('/featured-products');
        }}
        sx={{ mb: 2 }}
      >
        Back to Featured Products
      </Button>

      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          Feature a Product
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Select a product to feature and boost its visibility to customers
        </Typography>
      </Box>

      <Alert severity="info" sx={{ mb: 3 }}>
        Featured products are displayed prominently to customers. Price: {featuredPricePerMonth} ETB per month.
      </Alert>

      <Card sx={{ mb: 3, p: 2 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Category</InputLabel>
              <Select
                value={category}
                label="Category"
                onChange={(e) => setCategory(e.target.value)}
              >
                <MenuItem value="">All Categories</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Card>

      {showSpinner ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : products.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 4 }}>
            <LocalPharmacy sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
            <Typography color="textSecondary" sx={{ mb: 2 }}>
              You have no products yet. Add products first to feature them.
            </Typography>
            <Button
              variant="contained"
              color="primary"
              onClick={() => navigate('/products')}
            >
              Add Products
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {featuredProductIds.length > 0 && (
            <Alert severity="warning" sx={{ mb: 2 }}>
              {featuredProductIds.length} product(s) are already featured and cannot be selected.
            </Alert>
          )}
          <Grid container spacing={3}>
            {products.map((product) => {
              const isFeatured = isProductFeatured(product.id);
              const isSelected = selectedProduct?.id === product.id;
              
              return (
                <Grid item xs={12} sm={6} md={4} key={product.id}>
                  <Card
                    sx={{
                      cursor: isFeatured ? 'not-allowed' : 'pointer',
                      border: isSelected ? 2 : 0,
                      borderColor: 'primary.main',
                      opacity: isFeatured ? 0.6 : 1,
                      transition: 'all 0.2s ease',
                      position: 'relative',
                      '&:hover': {
                        transform: isFeatured ? 'none' : 'translateY(-2px)',
                        boxShadow: isFeatured ? 0 : 4,
                      },
                    }}
                    onClick={() => handleProductSelect(product)}
                  >
                    {isFeatured && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          backgroundColor: 'rgba(255,255,255,0.7)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: 1,
                          borderRadius: 'inherit',
                        }}
                      >
                        <Chip
                          icon={<Star />}
                          label="Already Featured"
                          color="warning"
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          Select another product
                        </Typography>
                      </Box>
                    )}
                    <Box sx={{ position: 'relative' }}>
                      {product.images && product.images.length > 0 ? (
                        <CardMedia
                          component="img"
                          height="140"
                          image={typeof product.images === 'string' ? JSON.parse(product.images)[0] : product.images[0]}
                          alt={product.name}
                        />
                      ) : (
                        <Box
                          sx={{
                            height: 140,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#f5f5f5',
                          }}
                        >
                          <LocalPharmacy sx={{ fontSize: 48, color: 'text.secondary' }} />
                        </Box>
                      )}
                      {!isFeatured && (
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={isSelected}
                              onChange={() => handleProductSelect(product)}
                              onClick={(e) => e.stopPropagation()}
                              color="primary"
                            />
                          }
                          label=""
                          sx={{ position: 'absolute', top: 8, right: 8 }}
                        />
                      )}
                      {isFeatured && (
                        <Box sx={{ position: 'absolute', top: 8, right: 8 }}>
                          <Chip
                            icon={<Star />}
                            label="Featured"
                            size="small"
                            color="warning"
                          />
                        </Box>
                      )}
                    </Box>
                    <CardContent>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                        {product.name}
                      </Typography>
                      <Typography variant="body2" color="textSecondary" gutterBottom>
                        {product.categories?.name || 'Uncategorized'}
                      </Typography>
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        <Chip
                          label={product.approval_status}
                          size="small"
                          color={product.approval_status === 'approved' ? 'success' : 'default'}
                          variant="outlined"
                        />
                      </Stack>
                      {product.price && (
                        <Typography variant="body2" sx={{ fontWeight: 500, mt: 1 }}>
                          {product.price} ETB
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </>
      )}

      {selectedProduct && !isProductFeatured(selectedProduct.id) && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: 'background.paper',
            borderTop: 1,
            borderColor: 'divider',
            p: 2,
            zIndex: 1000,
          }}
        >
          <Container maxWidth="lg">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                  Selected: {selectedProduct.name}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {featuredPricePerMonth} ETB per month
                </Typography>
              </Box>
              <Button
                variant="contained"
                color="primary"
                size="large"
                onClick={handleContinue}
                startIcon={<Star />}
              >
                Feature This Product
              </Button>
            </Box>
          </Container>
        </Box>
      )}
    </Container>
  );
};

export default SellerProductSelection;