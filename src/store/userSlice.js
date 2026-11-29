import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { userService } from '../services/users';

// ------ Thunks for admin approval flow ------

export const fetchPendingPharmacies = createAsyncThunk(
  'users/fetchPendingPharmacies',
  async (_, { rejectWithValue }) => {
    try {
      return await userService.getPendingPharmacies();
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch pending pharmacies');
    }
  }
);

export const approvePharmacy = createAsyncThunk(
  'users/approvePharmacy',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await userService.approvePharmacy({ id });
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to approve pharmacy');
    }
  }
);

export const rejectPharmacy = createAsyncThunk(
  'users/rejectPharmacy',
  async ({ id, reason }, { rejectWithValue }) => {
    try {
      return await userService.rejectPharmacy({ id, reason });
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to reject pharmacy');
    }
  }
);

// ------ Thunks for user management (UserList) ------

export const fetchUsers = createAsyncThunk(
  'users/fetchUsers',
  async ({ page = 1, limit = 10, search, role, is_active }, { rejectWithValue }) => {
    try {
      return await userService.getUsers({ page, limit, search, role, is_active });
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch users');
    }
  }
);

export const updateUser = createAsyncThunk(
  'users/updateUser',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await userService.updateUser({ id, data });
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update user');
    }
  }
);

export const updateUserStatus = createAsyncThunk(
  'users/updateUserStatus',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      return await userService.updateUserStatus({ id, status });
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update user status');
    }
  }
);

export const deleteUser = createAsyncThunk(
  'users/deleteUser',
  async (id, { rejectWithValue }) => {
    try {
      return await userService.deleteUser(id);
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete user');
    }
  }
);

const initialState = {
  users: [],
  selectedUser: null,
  pendingPharmacies: [],
  filters: {
    search: '',
    role: null,
    status: null,
  },
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
  },
  loading: false,
  error: null,
};

const userSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    updateUserStatusOptimistic: (state, action) => {
      const { id, is_active } = action.payload;
      const user = state.users.find(u => u.id === id);
      if (user) {
        user.is_active = is_active;
      }
    },
    revertUserStatusUpdate: (state, action) => {
      const { id, previousIsActive } = action.payload;
      const user = state.users.find(u => u.id === id);
      if (user) {
        user.is_active = previousIsActive;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Pending pharmacies
      .addCase(fetchPendingPharmacies.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPendingPharmacies.fulfilled, (state, action) => {
        state.loading = false;
        state.pendingPharmacies = action.payload;
      })
      .addCase(fetchPendingPharmacies.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(approvePharmacy.fulfilled, (state, action) => {
        state.pendingPharmacies = state.pendingPharmacies.filter(
          (p) => p.id !== action.payload.id
        );
      })
      .addCase(rejectPharmacy.fulfilled, (state, action) => {
        state.pendingPharmacies = state.pendingPharmacies.filter(
          (p) => p.id !== action.payload.id
        );
      })
      // Fetch users
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload.users;
        state.pagination.total = action.payload.total;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update user
      .addCase(updateUser.fulfilled, (state, action) => {
        const idx = state.users.findIndex(u => u.id === action.payload.id);
        if (idx !== -1) {
          state.users[idx] = { ...state.users[idx], ...action.payload };
        }
      })
      // Update user status
      .addCase(updateUserStatus.fulfilled, (state, action) => {
        const idx = state.users.findIndex(u => u.id === action.payload.id);
        if (idx !== -1) {
          state.users[idx] = { ...state.users[idx], ...action.payload };
        }
      })
      // Delete user
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.users = state.users.filter(u => u.id !== action.payload.id);
        state.pagination.total = Math.max(0, state.pagination.total - 1);
      });
  },
});

export const { setFilters, setPagination, updateUserStatusOptimistic, revertUserStatusUpdate } = userSlice.actions;
export default userSlice.reducer;
