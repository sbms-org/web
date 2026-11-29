import { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  TextField,
  MenuItem,
  Grid,
  InputAdornment,
  Typography,
  Chip
} from '@mui/material';
import {
  Search as SearchIcon,
  Visibility as VisibilityIcon
} from '@mui/icons-material';
import DataTable from '../common/DataTable';
import StatusBadge from '../common/StatusBadge';
import TransactionDetailsModal from './TransactionDetailsModal';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { paymentService } from '../../services/payments';
import { useDebounce } from '../../hooks/useDebounce';
import toast from 'react-hot-toast';

/**
 * TransactionList component displays payment transactions in a DataTable
 * Shows columns: Transaction ID, Order, Customer, Amount, Method, Status, Date
 * Implements filters and search. Scoped to logged-in seller's pharmacy.
 * 
 * Requirements: US-2.7.1, AC-3.7.1
 */
const TransactionList = () => {
  const pharmacyId = useSelector(state => state.auth.user?.pharmacy_id);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0
  });
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    method: ''
  });
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Debounce search input
  const debouncedSearch = useDebounce(filters.search, 500);

  // Fetch transactions
  const fetchTransactions = async () => {
    if (!pharmacyId) return;
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        search: debouncedSearch,
        status: filters.status || undefined,
        method: filters.method || undefined,
        pharmacyId,
      };

      const response = await paymentService.getTransactions(params);
      
      setTransactions(response.data || response.transactions || []);
      setPagination(prev => ({
        ...prev,
        total: response.total || response.pagination?.total || 0
      }));
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to load transactions');
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch transactions when filters, pagination, or pharmacy changes
  useEffect(() => {
    fetchTransactions();
  }, [pagination.page, pagination.limit, debouncedSearch, filters.status, filters.method, pharmacyId]);

  // Define table columns
  const columns = useMemo(() => [
    {
      id: 'transactionId',
      label: 'Transaction ID',
      sortable: true,
      render: (row) => (
        <Typography variant="body2" fontWeight={600} fontFamily="monospace">
          {row.transactionId || row.id || 'N/A'}
        </Typography>
      )
    },
    {
      id: 'order',
      label: 'Order',
      sortable: true,
      render: (row) => (
        <Box>
          <Typography variant="body2" fontWeight={500}>
            #{row.orderNumber || row.order?.orderNumber || 'N/A'}
          </Typography>
          {row.orderId && (
            <Typography variant="caption" color="text.secondary">
              ID: {row.orderId}
            </Typography>
          )}
        </Box>
      )
    },
    {
      id: 'customer',
      label: 'Customer',
      sortable: true,
      render: (row) => (
        <Box>
          <Typography variant="body2">
            {row.customerName || row.customer?.fullName || 'N/A'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {row.customerEmail || row.customer?.email || ''}
          </Typography>
        </Box>
      )
    },
    {
      id: 'amount',
      label: 'Amount',
      sortable: true,
      align: 'right',
      render: (row) => (
        <Typography variant="body2" fontWeight={600}>
          {formatCurrency(row.amount || row.totalAmount)}
        </Typography>
      )
    },
    {
      id: 'method',
      label: 'Method',
      sortable: true,
      render: (row) => (
        <Chip
          label={row.method || row.paymentMethod || 'N/A'}
          size="small"
          variant="outlined"
          sx={{ textTransform: 'capitalize' }}
        />
      )
    },
    {
      id: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => (
        <StatusBadge status={row.status || row.paymentStatus} size="small" />
      )
    },
    {
      id: 'createdAt',
      label: 'Date',
      sortable: true,
      render: (row) => (
        <Typography variant="body2">
          {formatDateTime(row.createdAt || row.transactionDate)}
        </Typography>
      )
    }
  ], []);

  // Define row actions
  const actions = useMemo(() => [
    {
      label: 'View Details',
      icon: <VisibilityIcon fontSize="small" />,
      onClick: (row) => {
        setSelectedTransaction(row);
        setModalOpen(true);
      }
    }
  ], []);

  // Handle filter changes
  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
    // Reset to first page when filters change
    setPagination(prev => ({
      ...prev,
      page: 1
    }));
  };

  // Handle page change
  const handlePageChange = (page) => {
    setPagination(prev => ({
      ...prev,
      page
    }));
  };

  // Handle rows per page change
  const handleRowsPerPageChange = (limit) => {
    setPagination(prev => ({
      ...prev,
      page: 1,
      limit
    }));
  };

  // Handle row click
  const handleRowClick = (row) => {
    setSelectedTransaction(row);
    setModalOpen(true);
  };

  // Handle modal close
  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedTransaction(null);
  };

  return (
    <Box>
      {/* Filters */}
      <Box sx={{ mb: 3 }}>
        <Grid container spacing={2}>
          {/* Search */}
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by transaction ID, order number, or customer..."
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                )
              }}
            />
          </Grid>

          {/* Status Filter */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              select
              size="small"
              label="Status"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="pending">Pending</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="failed">Failed</MenuItem>
              <MenuItem value="refunded">Refunded</MenuItem>
              <MenuItem value="cancelled">Cancelled</MenuItem>
            </TextField>
          </Grid>

          {/* Payment Method Filter */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              select
              size="small"
              label="Payment Method"
              value={filters.method}
              onChange={(e) => handleFilterChange('method', e.target.value)}
            >
              <MenuItem value="">All Methods</MenuItem>
              <MenuItem value="chapa">Chapa</MenuItem>
              <MenuItem value="cash">Cash on Delivery</MenuItem>
              <MenuItem value="bank_transfer">Bank Transfer</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Box>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={transactions}
        loading={loading}
        pagination={pagination}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
        onRowClick={handleRowClick}
        actions={actions}
        emptyMessage="No transactions found"
        stickyHeader
      />

      {/* Transaction Details Modal */}
      <TransactionDetailsModal
        open={modalOpen}
        transactionId={selectedTransaction?.id || selectedTransaction?.transactionId}
        onClose={handleModalClose}
      />
    </Box>
  );
};

export default TransactionList;
