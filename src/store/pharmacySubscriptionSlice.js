import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { pharmacySubscriptionService } from '../services/pharmacySubscription';

/**
 * Async thunks for pharmacy subscriptions
 */
export const fetchPharmacySubscriptions = createAsyncThunk(
  'pharmacySubscription/fetchPharmacySubscriptions',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await pharmacySubscriptionService.getPharmacySubscriptions(filters);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchMySubscription = createAsyncThunk(
  'pharmacySubscription/fetchMySubscription',
  async (pharmacyId, { rejectWithValue }) => {
    try {
      const response = await pharmacySubscriptionService.getMySubscription(pharmacyId);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createSubscription = createAsyncThunk(
  'pharmacySubscription/createSubscription',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await pharmacySubscriptionService.createSubscription(payload);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const renewSubscription = createAsyncThunk(
  'pharmacySubscription/renewSubscription',
  async (pharmacyId, { rejectWithValue }) => {
    try {
      const response = await pharmacySubscriptionService.renewSubscription(pharmacyId);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const cancelSubscription = createAsyncThunk(
  'pharmacySubscription/cancelSubscription',
  async (pharmacyId, { rejectWithValue }) => {
    try {
      const response = await pharmacySubscriptionService.cancelSubscription(pharmacyId);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchSubscriptionAnalytics = createAsyncThunk(
  'pharmacySubscription/fetchSubscriptionAnalytics',
  async (_, { rejectWithValue }) => {
    try {
      const response = await pharmacySubscriptionService.getSubscriptionAnalytics();
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateAutoRenew = createAsyncThunk(
  'pharmacySubscription/updateAutoRenew',
  async ({ pharmacyId, autoRenew }, { rejectWithValue }) => {
    try {
      const response = await pharmacySubscriptionService.updateAutoRenew(pharmacyId, autoRenew);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

const initialState = {
  subscriptions: [],
  my_subscription: null,
  subscription_analytics: null,
  loading: false,
  error: null,
  success: false,
  filters: {
    status: 'active',
    sort: 'created_at',
    page: 1,
    limit: 10,
  },
};

const pharmacySubscriptionSlice = createSlice({
  name: 'pharmacySubscription',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearMySubscription: (state) => {
      state.my_subscription = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch Subscriptions
    builder
      .addCase(fetchPharmacySubscriptions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPharmacySubscriptions.fulfilled, (state, action) => {
        state.loading = false;
        state.subscriptions = action.payload;
        state.success = true;
      })
      .addCase(fetchPharmacySubscriptions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch My Subscription
    builder
      .addCase(fetchMySubscription.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMySubscription.fulfilled, (state, action) => {
        state.loading = false;
        state.my_subscription = action.payload;
      })
      .addCase(fetchMySubscription.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Create Subscription
    builder
      .addCase(createSubscription.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createSubscription.fulfilled, (state, action) => {
        state.loading = false;
        state.my_subscription = action.payload;
        state.success = true;
      })
      .addCase(createSubscription.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Renew Subscription
    builder
      .addCase(renewSubscription.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(renewSubscription.fulfilled, (state, action) => {
        state.loading = false;
        state.my_subscription = action.payload;
        state.success = true;
      })
      .addCase(renewSubscription.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Cancel Subscription
    builder
      .addCase(cancelSubscription.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(cancelSubscription.fulfilled, (state, action) => {
        state.loading = false;
        state.my_subscription = action.payload;
        state.success = true;
      })
      .addCase(cancelSubscription.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch Analytics
    builder
      .addCase(fetchSubscriptionAnalytics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSubscriptionAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.subscription_analytics = action.payload;
      })
      .addCase(fetchSubscriptionAnalytics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Update Auto Renew
    builder
      .addCase(updateAutoRenew.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateAutoRenew.fulfilled, (state, action) => {
        state.loading = false;
        state.my_subscription = action.payload;
        state.success = true;
      })
      .addCase(updateAutoRenew.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearSuccess, setFilters, clearMySubscription } =
  pharmacySubscriptionSlice.actions;
export default pharmacySubscriptionSlice.reducer;
