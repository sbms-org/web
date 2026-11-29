import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TransactionDetailsModal from './TransactionDetailsModal';
import { paymentService } from '../../services/payments';

// Mock services
vi.mock('../../services/payments');
vi.mock('../../utils/toast');

describe('TransactionDetailsModal', () => {
  const mockTransaction = {
    id: 1,
    transactionId: 'TXN-12345',
    amount: 5000,
    currency: 'ETB',
    status: 'completed',
    method: 'chapa',
    createdAt: '2024-01-15T10:30:00Z',
    orderId: 101,
    orderNumber: 'ORD-001',
    customerId: 201,
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    gatewayResponse: {
      status: 'success',
      transactionId: 'CHAPA-TXN-67890',
      reference: 'REF-12345',
      code: '200',
      message: 'Payment successful',
      data: {
        paymentMethod: 'card',
        cardType: 'visa'
      }
    },
    notes: 'Test transaction'
  };

  const mockFailedTransaction = {
    id: 2,
    transactionId: 'TXN-67890',
    amount: 3000,
    status: 'failed',
    method: 'chapa',
    createdAt: '2024-01-15T11:00:00Z',
    orderNumber: 'ORD-002',
    customerName: 'Jane Smith',
    customerEmail: 'jane@example.com',
    failureReason: 'Insufficient funds',
    gatewayResponse: {
      status: 'failed',
      code: '400',
      error: 'Payment declined by bank'
    }
  };

  const defaultProps = {
    open: true,
    transactionId: 1,
    onClose: vi.fn()
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render modal when open', () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText('Transaction Details')).toBeInTheDocument();
    });

    it('should not render modal when closed', () => {
      render(<TransactionDetailsModal {...defaultProps} open={false} />);
      
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should show loading spinner while fetching data', () => {
      paymentService.getTransactionById.mockImplementation(() => new Promise(() => {}));
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  describe('Data Fetching', () => {
    it('should fetch transaction details on mount when open', async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(paymentService.getTransactionById).toHaveBeenCalledWith(1);
      });
    });

    it('should not fetch data when modal is closed', () => {
      render(<TransactionDetailsModal {...defaultProps} open={false} />);
      
      expect(paymentService.getTransactionById).not.toHaveBeenCalled();
    });

    it('should refetch data when transactionId changes', async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      const { rerender } = render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(paymentService.getTransactionById).toHaveBeenCalledWith(1);
      });

      rerender(<TransactionDetailsModal {...defaultProps} transactionId={2} />);
      
      await waitFor(() => {
        expect(paymentService.getTransactionById).toHaveBeenCalledWith(2);
      });
    });

    it('should handle API errors gracefully', async () => {
      const errorMessage = 'Failed to fetch transaction';
      paymentService.getTransactionById.mockRejectedValue({
        response: { data: { message: errorMessage } }
      });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });
  });

  describe('Transaction Information Display', () => {
    beforeEach(async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      render(<TransactionDetailsModal {...defaultProps} />);
      await waitFor(() => {
        expect(screen.getByText('Transaction Information')).toBeInTheDocument();
      });
    });

    it('should display transaction ID', () => {
      expect(screen.getByText('TXN-12345')).toBeInTheDocument();
    });

    it('should display transaction amount', () => {
      expect(screen.getByText(/5,000\.00/)).toBeInTheDocument();
    });

    it('should display transaction status', () => {
      expect(screen.getByText('completed')).toBeInTheDocument();
    });

    it('should display payment method', () => {
      expect(screen.getByText('chapa')).toBeInTheDocument();
    });

    it('should display currency when available', () => {
      expect(screen.getByText('ETB')).toBeInTheDocument();
    });

    it('should display transaction date', () => {
      expect(screen.getByText(/Jan 15, 2024/)).toBeInTheDocument();
    });
  });

  describe('Order Information Display', () => {
    beforeEach(async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      render(<TransactionDetailsModal {...defaultProps} />);
      await waitFor(() => {
        expect(screen.getByText('Order Information')).toBeInTheDocument();
      });
    });

    it('should display order number', () => {
      expect(screen.getByText('#ORD-001')).toBeInTheDocument();
    });

    it('should display order ID when available', () => {
      expect(screen.getByText('101')).toBeInTheDocument();
    });
  });

  describe('Customer Information Display', () => {
    beforeEach(async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      render(<TransactionDetailsModal {...defaultProps} />);
      await waitFor(() => {
        expect(screen.getByText('Customer Information')).toBeInTheDocument();
      });
    });

    it('should display customer name', () => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    it('should display customer email', () => {
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
    });

    it('should display customer ID when available', () => {
      expect(screen.getByText('201')).toBeInTheDocument();
    });
  });

  describe('Gateway Response Display', () => {
    beforeEach(async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      render(<TransactionDetailsModal {...defaultProps} />);
      await waitFor(() => {
        expect(screen.getByText('Payment Gateway Response')).toBeInTheDocument();
      });
    });

    it('should display gateway response status', () => {
      expect(screen.getByText('success')).toBeInTheDocument();
    });

    it('should display gateway transaction ID', () => {
      expect(screen.getByText('CHAPA-TXN-67890')).toBeInTheDocument();
    });

    it('should display reference number', () => {
      expect(screen.getByText('REF-12345')).toBeInTheDocument();
    });

    it('should display response code', () => {
      expect(screen.getByText('200')).toBeInTheDocument();
    });

    it('should display response message', () => {
      expect(screen.getByText('Payment successful')).toBeInTheDocument();
    });

    it('should display additional data as JSON', () => {
      expect(screen.getByText(/paymentMethod/)).toBeInTheDocument();
      expect(screen.getByText(/visa/)).toBeInTheDocument();
    });
  });

  describe('Failed Transaction Display', () => {
    beforeEach(async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockFailedTransaction });
      render(<TransactionDetailsModal {...defaultProps} transactionId={2} />);
      await waitFor(() => {
        expect(screen.getByText('Transaction Details')).toBeInTheDocument();
      });
    });

    it('should display failed status', () => {
      expect(screen.getByText('failed')).toBeInTheDocument();
    });

    it('should display failure alert', () => {
      expect(screen.getByText(/Transaction failed/)).toBeInTheDocument();
      expect(screen.getByText(/Insufficient funds/)).toBeInTheDocument();
    });

    it('should display gateway error', () => {
      expect(screen.getByText('Payment declined by bank')).toBeInTheDocument();
    });
  });

  describe('Success Transaction Display', () => {
    it('should display success alert for completed transactions', async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Transaction completed successfully')).toBeInTheDocument();
      });
    });
  });

  describe('Notes Display', () => {
    it('should display transaction notes when available', async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Notes')).toBeInTheDocument();
        expect(screen.getByText('Test transaction')).toBeInTheDocument();
      });
    });

    it('should not display notes section when notes are not available', async () => {
      const transactionWithoutNotes = { ...mockTransaction, notes: null };
      paymentService.getTransactionById.mockResolvedValue({ transaction: transactionWithoutNotes });
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Transaction Information')).toBeInTheDocument();
      });
      
      expect(screen.queryByText('Notes')).not.toBeInTheDocument();
    });
  });

  describe('Modal Interactions', () => {
    it('should call onClose when close button is clicked', async () => {
      const user = userEvent.setup();
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Transaction Information')).toBeInTheDocument();
      });

      const closeButton = screen.getByLabelText('close');
      await user.click(closeButton);
      
      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('should call onClose when Close button in actions is clicked', async () => {
      const user = userEvent.setup();
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Transaction Information')).toBeInTheDocument();
      });

      const closeButton = screen.getByRole('button', { name: /close/i });
      await user.click(closeButton);
      
      expect(defaultProps.onClose).toHaveBeenCalled();
    });

    it('should clear transaction data when closing', async () => {
      const user = userEvent.setup();
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      const { rerender } = render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeInTheDocument();
      });

      const closeButton = screen.getByLabelText('close');
      await user.click(closeButton);
      
      rerender(<TransactionDetailsModal {...defaultProps} open={false} />);
      
      expect(screen.queryByText('John Doe')).not.toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('should display empty state when no transaction data', async () => {
      paymentService.getTransactionById.mockResolvedValue({});
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('No transaction data available')).toBeInTheDocument();
      });
    });
  });

  describe('Alternative Data Structures', () => {
    it('should handle transaction with nested customer object', async () => {
      const transactionWithNestedCustomer = {
        ...mockTransaction,
        customerName: undefined,
        customerEmail: undefined,
        customer: {
          fullName: 'Alice Johnson',
          email: 'alice@example.com'
        }
      };
      
      paymentService.getTransactionById.mockResolvedValue({ 
        transaction: transactionWithNestedCustomer 
      });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
        expect(screen.getByText('alice@example.com')).toBeInTheDocument();
      });
    });

    it('should handle transaction without gateway response', async () => {
      const transactionWithoutGateway = {
        ...mockTransaction,
        gatewayResponse: null
      };
      
      paymentService.getTransactionById.mockResolvedValue({ 
        transaction: transactionWithoutGateway 
      });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByText('Transaction Information')).toBeInTheDocument();
      });
      
      expect(screen.queryByText('Payment Gateway Response')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toHaveAttribute(
          'aria-labelledby',
          'transaction-details-dialog-title'
        );
      });
    });

    it('should have accessible close button', async () => {
      paymentService.getTransactionById.mockResolvedValue({ transaction: mockTransaction });
      
      render(<TransactionDetailsModal {...defaultProps} />);
      
      await waitFor(() => {
        expect(screen.getByLabelText('close')).toBeInTheDocument();
      });
    });
  });
});
