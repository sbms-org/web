import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as featureService from '../services/featuredProducts';

export const fetchFeaturedProducts = createAsyncThunk(
  'featureProduct/fetchFeaturedProducts',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await featureService.getFeaturedProducts(filters);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchFeaturedProductById = createAsyncThunk(
  'featureProduct/fetchFeaturedProductById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await featureService.getFeaturedProductById(id);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchSellerFeaturedProducts = createAsyncThunk(
  'featureProduct/fetchSellerFeaturedProducts',
  async (sellerId, { rejectWithValue }) => {
    try {
      const response = await featureService.getSellerFeaturedProducts(sellerId);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createFeaturedProduct = createAsyncThunk(
  'featureProduct/createFeaturedProduct',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await featureService.createFeaturedProduct(payload);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const removeFeaturedProduct = createAsyncThunk(
  'featureProduct/removeFeaturedProduct',
  async (id, { rejectWithValue }) => {
    try {
      await featureService.deleteFeaturedProduct(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const extendFeaturedProduct = createAsyncThunk(
  'featureProduct/extendFeaturedProduct',
  async ({ id, durationDays, user }, { rejectWithValue }) => {
    try {
      const { getPublicKey, createAndSubmitChapaForm, generateTxRef } = await import('../services/chapa');
      
      const fp = await featureService.getFeaturedProductById(id);
      if (!fp) {
        throw new Error('Featured product not found');
      }

      const additionalCost = Math.ceil((durationDays / 30) * 100);
      const newTxRef = `FP-EXT-${id}-${Date.now()}`;
      
      await featureService.extendFeaturedProduct(id, durationDays);

      const returnUrl = `${window.location.origin}/products/feature/payment-callback`;
      
      const publicKey = getPublicKey();
      if (!publicKey) {
        throw new Error('Chapa public key not configured');
      }

      createAndSubmitChapaForm({
        txRef: newTxRef,
        amount: additionalCost,
        currency: 'ETB',
        email: user?.email || 'customer@example.com',
        firstName: user?.first_name || 'Customer',
        lastName: user?.last_name || '',
        title: 'ServiceBook Featured Product Extension',
        description: `Extend featured product for ${durationDays} days`,
        returnUrl: returnUrl,
      });

      return { txRef: newTxRef };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchFeaturedProductAnalytics = createAsyncThunk(
  'featureProduct/fetchFeaturedProductAnalytics',
  async (id, { rejectWithValue }) => {
    try {
      const response = await featureService.getFeaturedProductAnalytics(id);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  featured_products: [],
  seller_featured_products: [],
  current_featured_product: null,
  featured_product_analytics: null,
  loading: false,
  error: null,
  success: false,
  paymentRedirectUrl: null,
  filters: {
    status: 'active',
    sort: 'created_at',
    page: 1,
    limit: 10,
  },
};

const featureProductSlice = createSlice({
  name: 'featureProduct',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    clearPaymentRedirect: (state) => {
      state.paymentRedirectUrl = null;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearCurrentFeaturedProduct: (state) => {
      state.current_featured_product = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFeaturedProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeaturedProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.featured_products = action.payload;
        state.success = true;
      })
      .addCase(fetchFeaturedProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchFeaturedProductById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeaturedProductById.fulfilled, (state, action) => {
        state.loading = false;
        state.current_featured_product = action.payload;
      })
      .addCase(fetchFeaturedProductById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchSellerFeaturedProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSellerFeaturedProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.seller_featured_products = action.payload || [];
      })
      .addCase(fetchSellerFeaturedProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.seller_featured_products = [];
      });

    builder
      .addCase(createFeaturedProduct.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFeaturedProduct.fulfilled, (state, action) => {
        state.loading = false;
        state.seller_featured_products.push(action.payload);
        state.success = true;
      })
      .addCase(createFeaturedProduct.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(removeFeaturedProduct.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeFeaturedProduct.fulfilled, (state, action) => {
        state.loading = false;
        state.seller_featured_products = state.seller_featured_products.filter(
          (fp) => fp.id !== action.payload
        );
        state.featured_products = state.featured_products.filter(
          (fp) => fp.id !== action.payload
        );
        state.success = true;
      })
      .addCase(removeFeaturedProduct.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(extendFeaturedProduct.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(extendFeaturedProduct.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(extendFeaturedProduct.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchFeaturedProductAnalytics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeaturedProductAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.featured_product_analytics = action.payload;
      })
      .addCase(fetchFeaturedProductAnalytics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearSuccess, clearPaymentRedirect, setFilters, clearCurrentFeaturedProduct } =
  featureProductSlice.actions;
export default featureProductSlice.reducer;
