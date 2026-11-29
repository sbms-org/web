import { describe, it, expect, beforeEach, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import userReducer, {
  setFilters,
  setPagination,
  setSelectedUser,
  clearError,
  updateUserStatusOptimistic,
  revertUserStatusUpdate,
  fetchUsers,
  fetchPendingSellers,
  updateUserStatus,
  deleteUser,
  approveSeller
} from './userSlice';
import { userService } from '../services/users';

// Mock the user service
vi.mock('../services/users');

describe('userSlice', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        users: userReducer
      }
    });
    vi.clearAllMocks();
  });

  describe('initial state', () => {
    it('should have correct initial state', () => {
      const state = store.getState().users;
      expect(state).toEqual({
        users: [],
        pendingSellers: [],
        selectedUser: null,
        filters: {
          role: null,
          status: null,
          search: ''
        },
        pagination: {
          page: 1,
          limit: 10,
          total: 0
        },
        loading: false,
        error: null
      });
    });
  });

  describe('reducers', () => {
    it('should handle setFilters', () => {
      store.dispatch(setFilters({ role: 'customer', search: 'test' }));
      const state = store.getState().users;
      expect(state.filters.role).toBe('customer');
      expect(state.filters.search).toBe('test');
      expect(state.filters.status).toBeNull();
    });

    it('should handle setPagination', () => {
      store.dispatch(setPagination({ page: 2, limit: 25 }));
      const state = store.getState().users;
      expect(state.pagination.page).toBe(2);
      expect(state.pagination.limit).toBe(25);
    });

    it('should handle setSelectedUser', () => {
      const user = { id: 1, name: 'Test User' };
      store.dispatch(setSelectedUser(user));
      const state = store.getState().users;
      expect(state.selectedUser).toEqual(user);
    });

    it('should handle clearError', () => {
      // First set an error
      store.dispatch({ type: 'users/fetchUsers/rejected', payload: 'Test error' });
      expect(store.getState().users.error).toBe('Test error');
      
      // Then clear it
      store.dispatch(clearError());
      expect(store.getState().users.error).toBeNull();
    });

    describe('optimistic updates', () => {
      beforeEach(() => {
        // Setup initial state with users
        const mockUsers = [
          { id: 1, name: 'User 1', status: 'active' },
          { id: 2, name: 'User 2', status: 'inactive' },
          { id: 3, name: 'User 3', status: 'suspended' }
        ];
        store.dispatch({
          type: 'users/fetchUsers/fulfilled',
          payload: { users: mockUsers, total: 3 }
        });
      });

      it('should handle updateUserStatusOptimistic', () => {
        store.dispatch(updateUserStatusOptimistic({ id: 1, status: 'suspended' }));
        const state = store.getState().users;
        const user = state.users.find(u => u.id === 1);
        expect(user.status).toBe('suspended');
      });

      it('should handle revertUserStatusUpdate', () => {
        // First do optimistic update
        store.dispatch(updateUserStatusOptimistic({ id: 1, status: 'suspended' }));
        expect(store.getState().users.users.find(u => u.id === 1).status).toBe('suspended');
        
        // Then revert
        store.dispatch(revertUserStatusUpdate({ id: 1, previousStatus: 'active' }));
        const state = store.getState().users;
        const user = state.users.find(u => u.id === 1);
        expect(user.status).toBe('active');
      });

      it('should not crash when updating non-existent user', () => {
        expect(() => {
          store.dispatch(updateUserStatusOptimistic({ id: 999, status: 'active' }));
        }).not.toThrow();
      });

      it('should not crash when reverting non-existent user', () => {
        expect(() => {
          store.dispatch(revertUserStatusUpdate({ id: 999, previousStatus: 'active' }));
        }).not.toThrow();
      });
    });
  });

  describe('async thunks', () => {
    describe('fetchUsers', () => {
      it('should fetch users successfully', async () => {
        const mockUsers = [
          { id: 1, name: 'User 1', email: 'user1@test.com' },
          { id: 2, name: 'User 2', email: 'user2@test.com' }
        ];
        userService.getUsers.mockResolvedValue({ users: mockUsers, total: 2 });

        await store.dispatch(fetchUsers({ page: 1, limit: 10 }));
        
        const state = store.getState().users;
        expect(state.users).toEqual(mockUsers);
        expect(state.pagination.total).toBe(2);
        expect(state.loading).toBe(false);
        expect(state.error).toBeNull();
      });

      it('should handle fetch users error', async () => {
        const errorMessage = 'Failed to fetch users';
        userService.getUsers.mockRejectedValue({
          response: { data: { message: errorMessage } }
        });

        await store.dispatch(fetchUsers({ page: 1, limit: 10 }));
        
        const state = store.getState().users;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });

      it('should set loading state while fetching', () => {
        userService.getUsers.mockImplementation(() => new Promise(() => {}));
        
        store.dispatch(fetchUsers({ page: 1, limit: 10 }));
        
        const state = store.getState().users;
        expect(state.loading).toBe(true);
      });
    });

    describe('updateUserStatus', () => {
      beforeEach(() => {
        // Setup initial state with users
        const mockUsers = [
          { id: 1, name: 'User 1', status: 'active' },
          { id: 2, name: 'User 2', status: 'inactive' }
        ];
        store.dispatch({
          type: 'users/fetchUsers/fulfilled',
          payload: { users: mockUsers, total: 2 }
        });
      });

      it('should update user status successfully', async () => {
        const updatedUser = { id: 1, name: 'User 1', status: 'suspended' };
        userService.updateUserStatus.mockResolvedValue(updatedUser);

        await store.dispatch(updateUserStatus({ id: 1, status: 'suspended' }));
        
        const state = store.getState().users;
        const user = state.users.find(u => u.id === 1);
        expect(user.status).toBe('suspended');
        expect(state.error).toBeNull();
      });

      it('should handle update user status error', async () => {
        const errorMessage = 'Failed to update user status';
        userService.updateUserStatus.mockRejectedValue({
          response: { data: { message: errorMessage } }
        });

        await store.dispatch(updateUserStatus({ id: 1, status: 'suspended' }));
        
        const state = store.getState().users;
        expect(state.error).toBe(errorMessage);
      });

      it('should clear error on pending', async () => {
        // First set an error
        store.dispatch({ type: 'users/updateUserStatus/rejected', payload: 'Test error' });
        expect(store.getState().users.error).toBe('Test error');
        
        // Then start a new update
        userService.updateUserStatus.mockImplementation(() => new Promise(() => {}));
        store.dispatch(updateUserStatus({ id: 1, status: 'suspended' }));
        
        const state = store.getState().users;
        expect(state.error).toBeNull();
      });
    });

    describe('deleteUser', () => {
      beforeEach(() => {
        // Setup initial state with users
        const mockUsers = [
          { id: 1, name: 'User 1' },
          { id: 2, name: 'User 2' },
          { id: 3, name: 'User 3' }
        ];
        store.dispatch({
          type: 'users/fetchUsers/fulfilled',
          payload: { users: mockUsers, total: 3 }
        });
      });

      it('should delete user successfully', async () => {
        userService.deleteUser.mockResolvedValue();

        await store.dispatch(deleteUser(2));
        
        const state = store.getState().users;
        expect(state.users).toHaveLength(2);
        expect(state.users.find(u => u.id === 2)).toBeUndefined();
        expect(state.pagination.total).toBe(2);
      });

      it('should handle delete user error', async () => {
        const errorMessage = 'Failed to delete user';
        userService.deleteUser.mockRejectedValue({
          response: { data: { message: errorMessage } }
        });

        await store.dispatch(deleteUser(1));
        
        const state = store.getState().users;
        expect(state.users).toHaveLength(3); // Should not delete on error
      });

      it('should not go below 0 for total count', async () => {
        userService.deleteUser.mockResolvedValue();

        // Delete all users
        await store.dispatch(deleteUser(1));
        await store.dispatch(deleteUser(2));
        await store.dispatch(deleteUser(3));
        
        const state = store.getState().users;
        expect(state.pagination.total).toBe(0);
      });
    });

    describe('fetchPendingSellers', () => {
      it('should fetch pending sellers successfully', async () => {
        const mockPendingSellers = [
          { id: 1, businessName: 'Business 1', status: 'pending' },
          { id: 2, businessName: 'Business 2', status: 'pending' }
        ];
        userService.getPendingSellers.mockResolvedValue(mockPendingSellers);

        await store.dispatch(fetchPendingSellers());
        
        const state = store.getState().users;
        expect(state.pendingSellers).toEqual(mockPendingSellers);
        expect(state.loading).toBe(false);
        expect(state.error).toBeNull();
      });

      it('should handle fetch pending sellers error', async () => {
        const errorMessage = 'Failed to fetch pending sellers';
        userService.getPendingSellers.mockRejectedValue({
          response: { data: { message: errorMessage } }
        });

        await store.dispatch(fetchPendingSellers());
        
        const state = store.getState().users;
        expect(state.loading).toBe(false);
        expect(state.error).toBe(errorMessage);
      });

      it('should set loading state while fetching', () => {
        userService.getPendingSellers.mockImplementation(() => new Promise(() => {}));
        
        store.dispatch(fetchPendingSellers());
        
        const state = store.getState().users;
        expect(state.loading).toBe(true);
      });
    });

    describe('approveSeller', () => {
      beforeEach(() => {
        // Setup initial state with pending sellers
        const mockPendingSellers = [
          { id: 1, businessName: 'Business 1', status: 'pending' },
          { id: 2, businessName: 'Business 2', status: 'pending' },
          { id: 3, businessName: 'Business 3', status: 'pending' }
        ];
        store.dispatch({
          type: 'users/fetchPendingSellers/fulfilled',
          payload: mockPendingSellers
        });
      });

      it('should approve seller successfully', async () => {
        const approvedSeller = { id: 1, businessName: 'Business 1', status: 'active' };
        userService.approveSeller.mockResolvedValue(approvedSeller);

        await store.dispatch(approveSeller({ id: 1, data: {} }));
        
        const state = store.getState().users;
        expect(state.pendingSellers).toHaveLength(2);
        expect(state.pendingSellers.find(s => s.id === 1)).toBeUndefined();
        expect(state.error).toBeNull();
      });

      it('should handle approve seller error', async () => {
        const errorMessage = 'Failed to approve seller';
        userService.approveSeller.mockRejectedValue({
          response: { data: { message: errorMessage } }
        });

        await store.dispatch(approveSeller({ id: 1, data: {} }));
        
        const state = store.getState().users;
        expect(state.error).toBe(errorMessage);
        expect(state.pendingSellers).toHaveLength(3); // Should not remove on error
      });

      it('should clear error on pending', async () => {
        // First set an error
        store.dispatch({ type: 'users/approveSeller/rejected', payload: 'Test error' });
        expect(store.getState().users.error).toBe('Test error');
        
        // Then start a new approval
        userService.approveSeller.mockImplementation(() => new Promise(() => {}));
        store.dispatch(approveSeller({ id: 1, data: {} }));
        
        const state = store.getState().users;
        expect(state.error).toBeNull();
      });

      it('should remove correct seller from pending list', async () => {
        userService.approveSeller.mockResolvedValue({ id: 2, status: 'active' });

        await store.dispatch(approveSeller({ id: 2, data: {} }));
        
        const state = store.getState().users;
        expect(state.pendingSellers).toHaveLength(2);
        expect(state.pendingSellers.find(s => s.id === 2)).toBeUndefined();
        expect(state.pendingSellers.find(s => s.id === 1)).toBeDefined();
        expect(state.pendingSellers.find(s => s.id === 3)).toBeDefined();
      });

      it('should handle approving with additional data', async () => {
        const approvalData = { notes: 'Approved after verification' };
        userService.approveSeller.mockResolvedValue({ id: 1, status: 'active' });

        await store.dispatch(approveSeller({ id: 1, data: approvalData }));
        
        expect(userService.approveSeller).toHaveBeenCalledWith(1, approvalData);
      });
    });
  });
});
