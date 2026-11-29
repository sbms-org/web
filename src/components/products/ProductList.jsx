import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  IconButton,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Chip,
  ToggleButtonGroup,
  ToggleButton,
  Menu,
  ListItemIcon,
  ListItemText,
  Tooltip,
  Button,
  Fab
} from '@mui/material';
import {
  GridView as GridViewIcon,
  ViewList as ViewListIcon,
  MoreVert as MoreVertIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Star as StarIcon,
  BarChart as BarChartIcon,
  Add as AddIcon
} from '@mui/icons-material';
import { fetchProducts, fetchBrands, setFilters, clearFilters, deleteProduct } from '../../store/productSlice';
import { fetchCategories } from '../../store/categorySlice';
import LoadingSpinner from '../common/LoadingSpinner';
import StatusBadge from '../common/StatusBadge';
import ConfirmationModal from '../common/ConfirmationModal';
import DataTable from '../common/DataTable';
import OptimizedImage from '../common/OptimizedImage';
import ProductFormModal from './ProductFormModal';
import { formatCurrency } from '../../utils/formatters';
import { useDebounce } from '../../hooks/useDebounce';
import toast from 'react-hot-toast';

const ProductList = ({ userRole, pharmacyId }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { products, filters, loading, pagination } = useSelector((state) => state.products);
  const { categories } = useSelector((state) => state.categories);
  const { brands } = useSelector((state) => state.products);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [searchTerm, setSearchTerm] = useState('');
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [productFormMode, setProductFormMode] = useState('create');

  const debouncedSearch = useDebounce(searchTerm, 500);

  // Fetch initial data
  useEffect(() => {
    const params = {};
    if (userRole === 'seller' && pharmacyId) {
      params.seller_id = pharmacyId;
    }
    dispatch(fetchProducts(params));
    dispatch(fetchCategories());
    dispatch(fetchBrands());
  }, [dispatch, userRole, pharmacyId]);

  // Fetch products when filters or search changes
  useEffect(() => {
    const params = {
      ...filters,
      search: debouncedSearch || undefined
    };
    if (userRole === 'seller' && pharmacyId) {
      params.seller_id = pharmacyId;
    }
    dispatch(fetchProducts(params));
  }, [dispatch, filters, debouncedSearch, userRole, pharmacyId]);

  const handleViewModeChange = (event, newMode) => {
    if (newMode !== null) {
      setViewMode(newMode);
    }
  };

  const handleFilterChange = (filterName, value) => {
    dispatch(setFilters({ [filterName]: value }));
  };

  const handleClearFilters = () => {
    dispatch(clearFilters());
    setSearchTerm('');
  };

  const handleMenuOpen = (event, product) => {
    setAnchorEl(event.currentTarget);
    setSelectedProduct(product);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedProduct(null);
  };

  const handleFeatureClick = () => {
    handleMenuClose();
    navigate('/seller/products/feature');
  };

  const handleDeleteClick = (product) => {
    setSelectedProduct(product);
    setDeleteModalOpen(true);
    setAnchorEl(null);
  };

  const handleDeleteConfirm = async () => {
    try {
      await dispatch(deleteProduct(selectedProduct.id)).unwrap();
      toast.success('Product deleted successfully');
      setDeleteModalOpen(false);
      setSelectedProduct(null);
    } catch (error) {
      toast.error(error || 'Failed to delete product');
    }
  };

  const handleDeleteCancel = () => {
    setDeleteModalOpen(false);
    setSelectedProduct(null);
  };

  const handleEdit = (product) => {
    setSelectedProduct(product);
    setProductFormMode('edit');
    setProductFormOpen(true);
    setAnchorEl(null);
  };

  const handleViewAnalytics = (product) => {
    navigate(`/products/${product.id}/analytics`);
    handleMenuClose();
  };

  const handleCreateProduct = () => {
    setSelectedProduct(null);
    setProductFormMode('create');
    setProductFormOpen(true);
  };

  const handleProductFormClose = (success) => {
    setProductFormOpen(false);
    setSelectedProduct(null);
    
    // Refresh product list if save was successful
    if (success) {
      const params = {};
      if (userRole === 'seller' && pharmacyId) {
        params.seller_id = pharmacyId;
      }
      dispatch(fetchProducts(params));
    }
  };

  // Flatten categories for dropdown
  const flattenCategories = (cats, level = 0) => {
    let result = [];
    cats.forEach((cat) => {
      result.push({ ...cat, level });
      if (cat.children && cat.children.length > 0) {
        result = result.concat(flattenCategories(cat.children, level + 1));
      }
    });
    return result;
  };

  const flatCategories = flattenCategories(categories);

  // Active filters count
  const activeFiltersCount = Object.values(filters).filter(v => v !== null).length;

  if (loading && products.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <Box>
      {/* Header with Create Button */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5" component="h2">
          Products
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreateProduct}
        >
          Create Product
        </Button>
      </Box>

      {/* Filters Section */}
      <Box sx={{ mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Search */}
          <Grid item xs={12} md={3}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search products"
            />
          </Grid>

          {/* Category Filter */}
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Category</InputLabel>
              <Select
                value={filters.category || ''}
                onChange={(e) => handleFilterChange('category', e.target.value || null)}
                label="Category"
              >
                <MenuItem value="">All Categories</MenuItem>
                {flatCategories.map((cat) => (
                  <MenuItem key={cat.id} value={cat.id}>
                    {'—'.repeat(cat.level)} {cat.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Brand Filter */}
          {/* <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Brand</InputLabel>
              <Select
                value={filters.brand || ''}
                onChange={(e) => handleFilterChange('brand', e.target.value || null)}
                label="Brand"
              >
                <MenuItem value="">All Brands</MenuItem>
                {brands.map((brand) => (
                  <MenuItem key={brand.id} value={brand.id}>
                    {brand.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid> */}

          {/* Status Filter */}
          {/* <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value || null)}
                label="Status"
              >
                <MenuItem value="">All Status</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
                <MenuItem value="out_of_stock">Out of Stock</MenuItem>
              </Select>
            </FormControl>
          </Grid> */}



          {/* View Toggle */}
          <Grid item xs={12} md={1}>
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={handleViewModeChange}
              aria-label="view mode"
              size="small"
              fullWidth
            >
              <ToggleButton value="grid" aria-label="grid view">
                <Tooltip title="Grid View">
                  <GridViewIcon />
                </Tooltip>
              </ToggleButton>
              <ToggleButton value="list" aria-label="list view">
                <Tooltip title="List View">
                  <ViewListIcon />
                </Tooltip>
              </ToggleButton>
            </ToggleButtonGroup>
          </Grid>
        </Grid>

        {/* Active Filters Chips */}
        {activeFiltersCount > 0 && (
          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Active Filters:
            </Typography>
            {filters.category && (
              <Chip
                label={`Category: ${flatCategories.find(c => c.id === filters.category)?.name}`}
                onDelete={() => handleFilterChange('category', null)}
                size="small"
              />
            )}
            {filters.brand && (
              <Chip
                label={`Brand: ${brands.find(b => b.id === filters.brand)?.name}`}
                onDelete={() => handleFilterChange('brand', null)}
                size="small"
              />
            )}
            {filters.status && (
              <Chip
                label={`Status: ${filters.status}`}
                onDelete={() => handleFilterChange('status', null)}
                size="small"
              />
            )}
            <Chip
              label="Clear All"
              onClick={handleClearFilters}
              size="small"
              color="primary"
              variant="outlined"
            />
          </Box>
        )}
      </Box>

      {/* Products Display */}
      {viewMode === 'grid' ? (
        <Grid container spacing={3}>
          {products.length === 0 ? (
            <Grid item xs={12}>
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <Typography variant="h6" color="text.secondary">
                  No products found
                </Typography>
              </Box>
            </Grid>
          ) : (
            products.map((product) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ position: 'relative' }}>
                    {(() => {
                      let imagePath = '/placeholder-product.png';
                      try {
                        const imgs = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
                        if (Array.isArray(imgs) && imgs.length > 0) {
                          imagePath = imgs[0];
                        } else if (typeof imgs === 'string' && imgs.length > 0) {
                          imagePath = imgs;
                        }
                      } catch (e) {
                        console.error('Error parsing images for product:', product.id, e);
                      }
                      return (
                        <OptimizedImage
                          src={imagePath}
                          alt={product.name}
                          width="100%"
                          height={200}
                          objectFit="cover"
                        />
                      );
                    })()}
                    <IconButton
                      sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'background.paper' }}
                      size="small"
                      onClick={(e) => handleMenuOpen(e, product)}
                      aria-label="product actions"
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </Box>
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" gutterBottom noWrap>
                      {product.name}
                    </Typography>
                    {/* <Typography variant="body2" color="text.secondary" gutterBottom>
                      SKU: {product.sku}
                    </Typography> */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant="h6" color="primary">
                        {formatCurrency(product.price)}
                      </Typography>
                      <StatusBadge status={product.approval_status} />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      Stock: {product.quantity || 0} units
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))
          )}
        </Grid>
      ) : (
        <DataTable
          columns={[
            {
              id: 'image',
              label: 'Image',
              width: 70,
              render: (row) => (
                <Box>
                  {(() => {
                    let imagePath = '/placeholder-product.png';
                    try {
                      const imgs = typeof row.images === 'string' ? JSON.parse(row.images) : row.images;
                      if (Array.isArray(imgs) && imgs.length > 0) {
                        imagePath = imgs[0];
                      } else if (typeof imgs === 'string' && imgs.length > 0) {
                        imagePath = imgs;
                      }
                    } catch (e) {
                      console.error('Error parsing images for product:', row.id, e);
                    }
                    return (
                      <OptimizedImage
                        src={imagePath}
                        alt={row.name}
                        width={40}
                        height={40}
                        objectFit="cover"
                        sx={{ 
                          borderRadius: '50%',
                          border: '1px solid',
                          borderColor: 'divider'
                        }}
                      />
                    );
                  })()}
                </Box>
              )
            },
            { id: 'name', label: 'Name', flex: 1 },
            // { id: 'sku', label: 'SKU', width: 120 },
            {
              id: 'price',
              label: 'Price',
              width: 120,
              render: (row) => formatCurrency(row.price)
            },
            {
              id: 'stock',
              label: 'Stock',
              width: 100,
              render: (row) => `${row.quantity || 0} units`
            },
            {
              id: 'status',
              label: 'Status',
              width: 120,
              render: (row) => <StatusBadge status={row.approval_status} />
            },
            {
              id: 'actions',
              label: 'Actions',
              width: 80,
              render: (row) => (
                <IconButton
                  size="small"
                  onClick={(e) => handleMenuOpen(e, row)}
                  aria-label="product actions"
                >
                  <MoreVertIcon />
                </IconButton>
              )
            }
          ]}
          data={products}
          loading={loading}
          pagination={pagination}
          onPageChange={(page) => dispatch(fetchProducts({ ...filters, page }))}
          onRowsPerPageChange={(limit) => dispatch(fetchProducts({ ...filters, limit, page: 1 }))}
        />
      )}

      {/* Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => handleEdit(selectedProduct)}>
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleFeatureClick}>
          <ListItemIcon>
            <StarIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Feature</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleViewAnalytics(selectedProduct)}>
          <ListItemIcon>
            <BarChartIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>View Analytics</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleDeleteClick(selectedProduct)}>
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText sx={{ color: 'error.main' }}>Delete</ListItemText>
        </MenuItem>
      </Menu>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        open={deleteModalOpen}
        title="Delete Product"
        message={`Are you sure you want to delete "${selectedProduct?.name}"? This action cannot be undone.`}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        confirmText="Delete"
        cancelText="Cancel"
        severity="error"
      />

      {/* Product Form Modal */}
      <ProductFormModal
        open={productFormOpen}
        onClose={handleProductFormClose}
        product={selectedProduct}
        mode={productFormMode}
      />

      {/* Floating Action Button for Mobile */}
      <Fab
        color="primary"
        aria-label="create product"
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          display: { xs: 'flex', sm: 'none' }
        }}
        onClick={handleCreateProduct}
      >
        <AddIcon />
      </Fab>
    </Box>
  );
};

export default ProductList;
