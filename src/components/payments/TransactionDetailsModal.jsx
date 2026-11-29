import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  Divider,
  IconButton,
  CircularProgress,
  Alert,
  Paper,
  Chip
} from '@mui/material';
import {
  Close as CloseIcon,
  Receipt as ReceiptIcon,
  Person as PersonIcon,
  Payment as PaymentIcon,
  CalendarToday as CalendarIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Info as InfoIcon
} from '@mui/icons-material';
import { paymentService } from '../../services/payments';
import StatusBadge from '../common/StatusBadge';
import { formatDateTime, formatCurrency } from '../../utils/formatters';
import { showError } from '../../utils/toast';

/**
 * TransactionDetailsModal component displays complete transaction information
 * Shows transaction details and payment gateway response
 * 
 * Requirements: US-2.7.1
 */
const TransactionDetailsModal = ({ open, transactionId, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [transaction, setTransaction] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open && transactionId) {
      fetchTransactionDetails();
    }
  }, [open, transactionId]);

  const fetchTransactionDetails = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await paymentService.getTransactionById(transactionId);
      setTransaction(response.transaction || response);
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to fetch transaction details';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setTransaction(null);
    setError(null);
    onClose();
  };

  // Render gateway response section
  const renderGatewayResponse = () => {
    if (!transaction?.gatewayResponse) {
      return null;
    }

    const response = transaction.gatewayResponse;
    
    return (
      <Box sx={{ mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Payment Gateway Response
        </Typography>
        <Paper 
          variant="outlined" 
          sx={{ 
            p: 2, 
            bgcolor: transaction.status === 'completed' ? 'success.lighter' : 
                     transaction.status === 'failed' ? 'error.lighter' : 
                     'background.default'
          }}
        >
          <Grid container spacing={2}>
            {/* Response Status */}
            {response.status && (
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                    Response Status:
                  </Typography>
                  <Chip 
                    label={response.status}
                    size="small"
                    color={response.status === 'success' ? 'success' : 'default'}
                  />
                </Box>
              </Grid>
            )}

            {/* Gateway Transaction ID */}
            {response.transactionId && (
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                    Gateway Txn ID:
                  </Typography>
                  <Typography variant="body2" fontFamily="monospace">
                    {response.transactionId}
                  </Typography>
                </Box>
              </Grid>
            )}

            {/* Reference Number */}
            {response.reference && (
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                    Reference:
                  </Typography>
                  <Typography variant="body2" fontFamily="monospace">
                    {response.reference}
                  </Typography>
                </Box>
              </Grid>
            )}

            {/* Response Code */}
            {response.code && (
              <Grid item xs={12} sm={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                    Response Code:
                  </Typography>
                  <Typography variant="body2" fontFamily="monospace">
                    {response.code}
                  </Typography>
                </Box>
              </Grid>
            )}

            {/* Response Message */}
            {response.message && (
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', mb: 1 }}>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                    Message:
                  </Typography>
                  <Typography variant="body2">
                    {response.message}
                  </Typography>
                </Box>
              </Grid>
            )}

            {/* Error Details */}
            {response.error && (
              <Grid item xs={12}>
                <Alert severity="error" icon={<ErrorIcon />}>
                  <Typography variant="body2">
                    {response.error}
                  </Typography>
                </Alert>
              </Grid>
            )}

            {/* Additional Data */}
            {response.data && typeof response.data === 'object' && (
              <Grid item xs={12}>
                <Divider sx={{ my: 1 }} />
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Additional Information:
                </Typography>
                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'background.paper' }}>
                  <pre style={{ 
                    margin: 0, 
                    fontSize: '0.75rem', 
                    overflow: 'auto',
                    maxHeight: '200px'
                  }}>
                    {JSON.stringify(response.data, null, 2)}
                  </pre>
                </Paper>
              </Grid>
            )}
          </Grid>
        </Paper>
      </Box>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      aria-labelledby="transaction-details-dialog-title"
    >
      <DialogTitle id="transaction-details-dialog-title">
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">
            Transaction Details
          </Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            aria-label="close"
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : transaction ? (
          <>
            {/* Transaction Information Section */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                <ReceiptIcon fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                Transaction Information
              </Typography>
              <Grid container spacing={2}>
                {/* Transaction ID */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                      Transaction ID:
                    </Typography>
                    <Typography variant="body1" fontWeight={600} fontFamily="monospace">
                      {transaction.transactionId || transaction.id}
                    </Typography>
                  </Box>
                </Grid>

                {/* Date */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <CalendarIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 100 }}>
                      Date:
                    </Typography>
                    <Typography variant="body1">
                      {formatDateTime(transaction.createdAt || transaction.transactionDate)}
                    </Typography>
                  </Box>
                </Grid>

                {/* Status */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                      Status:
                    </Typography>
                    <StatusBadge status={transaction.status || transaction.paymentStatus} />
                  </Box>
                </Grid>

                {/* Amount */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                      Amount:
                    </Typography>
                    <Typography variant="h6" color="primary">
                      {formatCurrency(transaction.amount || transaction.totalAmount)}
                    </Typography>
                  </Box>
                </Grid>

                {/* Payment Method */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <PaymentIcon fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 100 }}>
                      Method:
                    </Typography>
                    <Chip
                      label={transaction.method || transaction.paymentMethod || 'N/A'}
                      size="small"
                      variant="outlined"
                      sx={{ textTransform: 'capitalize' }}
                    />
                  </Box>
                </Grid>

                {/* Currency */}
                {transaction.currency && (
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                        Currency:
                      </Typography>
                      <Typography variant="body1">
                        {transaction.currency}
                      </Typography>
                    </Box>
                  </Grid>
                )}
              </Grid>
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Order Information Section */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Order Information
              </Typography>
              <Grid container spacing={2}>
                {/* Order Number */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                      Order Number:
                    </Typography>
                    <Typography variant="body1" fontWeight={600}>
                      #{transaction.orderNumber || transaction.order?.orderNumber || 'N/A'}
                    </Typography>
                  </Box>
                </Grid>

                {/* Order ID */}
                {transaction.orderId && (
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 120 }}>
                        Order ID:
                      </Typography>
                      <Typography variant="body1" fontFamily="monospace">
                        {transaction.orderId}
                      </Typography>
                    </Box>
                  </Grid>
                )}
              </Grid>
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Customer Information Section */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                <PersonIcon fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                Customer Information
              </Typography>
              <Grid container spacing={2}>
                {/* Customer Name */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 100 }}>
                      Name:
                    </Typography>
                    <Typography variant="body1">
                      {transaction.customerName || transaction.customer?.fullName || 'N/A'}
                    </Typography>
                  </Box>
                </Grid>

                {/* Customer Email */}
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 100 }}>
                      Email:
                    </Typography>
                    <Typography variant="body1">
                      {transaction.customerEmail || transaction.customer?.email || 'N/A'}
                    </Typography>
                  </Box>
                </Grid>

                {/* Customer ID */}
                {transaction.customerId && (
                  <Grid item xs={12} sm={6}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <Typography variant="subtitle2" color="text.secondary" sx={{ minWidth: 100 }}>
                        Customer ID:
                      </Typography>
                      <Typography variant="body1" fontFamily="monospace">
                        {transaction.customerId}
                      </Typography>
                    </Box>
                  </Grid>
                )}
              </Grid>
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Payment Gateway Response */}
            {renderGatewayResponse()}

            {/* Transaction Notes */}
            {transaction.notes && (
              <>
                <Divider sx={{ my: 3 }} />
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    <InfoIcon fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Notes
                  </Typography>
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      {transaction.notes}
                    </Typography>
                  </Paper>
                </Box>
              </>
            )}

            {/* Success Indicator */}
            {transaction.status === 'completed' && (
              <Box sx={{ mt: 3 }}>
                <Alert severity="success" icon={<CheckCircleIcon />}>
                  Transaction completed successfully
                </Alert>
              </Box>
            )}

            {/* Failure Indicator */}
            {transaction.status === 'failed' && (
              <Box sx={{ mt: 3 }}>
                <Alert severity="error" icon={<ErrorIcon />}>
                  Transaction failed. {transaction.failureReason || 'Please check the gateway response for details.'}
                </Alert>
              </Box>
            )}
          </>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body1" color="text.secondary">
              No transaction data available
            </Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} variant="outlined">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

TransactionDetailsModal.propTypes = {
  open: PropTypes.bool.isRequired,
  transactionId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  onClose: PropTypes.func.isRequired
};

export default TransactionDetailsModal;
