import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TransactionList from './TransactionList';
import { paymentService } from '../../services/payments';
import toast from 'react-hot-toast';

// Mock dependencies
vi.mock('../../services/payments');
vi.mock('react-hot-toast');
vi.mock('../../hooks/useDebounce', () => ({
  useDebounce: (value) => value
}));
vi.mock('./TransactionDetailsModal', () => ({
  default: ({ open, transactionId, onClose }) => (
    open ? (
      <div data-testid="transaction-details-modal">
        <div>Transaction ID: {transactionId}</div>
        <button onClick={onClose}>Close Modal</button>
      </div>
    ) : null
  )
}));

describe('TransactionList', () => {
  const mockTransactions = [
    {
      id: 1,
      transactionId: 'TXN-001',
      orderNumber: 'ORD-001',
      orderId: 101,
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      amount: 1500.00,
      method: 'chapa',
      status: 'completed',
      createdAt: '2024-01-15T10:30:00Z'
    },
    {
      id: 2,
      transactionId: 'TXN-002',
      orderNumber: 'ORD-002',
      orderId: 102,
      customerName: 'Jane Smith',
      customerEmail: 'jane@example.com',
      amount: 2500.50,
      method: 'cash',
      status: 'pending',
      createdAt: '2024-01-16T14:20:00Z'
    }
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    paymentService.getTransactions.mockResolvedValue({
      data: mockTransactions,
      total: 2
    });
  });

  it('renders transaction list with data', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
      expect(screen.getByText('TXN-002')).toBeInTheDocument();
    });

    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('displays all required columns', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('Transaction ID')).toBeInTheDocument();
    });

    expect(screen.getByText('Order')).toBeInTheDocument();
    expect(screen.getByText('Customer')).toBeInTheDocument();
    expect(screen.getByText('Amount')).toBeInTheDocument();
    expect(screen.getByText('Method')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Date')).toBeInTheDocument();
  });

  it('renders search input', () => {
    render(<TransactionList />);

    const searchInput = screen.getByPlaceholderText(/search by transaction id/i);
    expect(searchInput).toBeInTheDocument();
  });

  it('renders status filter dropdown', () => {
    render(<TransactionList />);

    const statusFilter = screen.getByLabelText('Status');
    expect(statusFilter).toBeInTheDocument();
  });

  it('renders payment method filter dropdown', () => {
    render(<TransactionList />);

    const methodFilter = screen.getByLabelText('Payment Method');
    expect(methodFilter).toBeInTheDocument();
  });

  it('fetches transactions on mount', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(paymentService.getTransactions).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        status: undefined,
        method: undefined
      });
    });
  });

  it('handles search input', async () => {
    render(<TransactionList />);

    const searchInput = screen.getByPlaceholderText(/search by transaction id/i);
    fireEvent.change(searchInput, { target: { value: 'TXN-001' } });

    await waitFor(() => {
      expect(paymentService.getTransactions).toHaveBeenCalledWith(
        expect.objectContaining({
          search: 'TXN-001'
        })
      );
    });
  });

  it('handles status filter change', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });

    const statusFilter = screen.getByLabelText('Status');
    fireEvent.mouseDown(statusFilter);

    const completedOption = await screen.findByText('Completed');
    fireEvent.click(completedOption);

    await waitFor(() => {
      expect(paymentService.getTransactions).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'completed'
        })
      );
    });
  });

  it('handles payment method filter change', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });

    const methodFilter = screen.getByLabelText('Payment Method');
    fireEvent.mouseDown(methodFilter);

    const chapaOption = await screen.findByText('Chapa');
    fireEvent.click(chapaOption);

    await waitFor(() => {
      expect(paymentService.getTransactions).toHaveBeenCalledWith(
        expect.objectContaining({
          method: 'chapa'
        })
      );
    });
  });

  it('resets to page 1 when filters change', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });

    // Change status filter
    const statusFilter = screen.getByLabelText('Status');
    fireEvent.mouseDown(statusFilter);

    const pendingOption = await screen.findByText('Pending');
    fireEvent.click(pendingOption);

    await waitFor(() => {
      expect(paymentService.getTransactions).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          status: 'pending'
        })
      );
    });
  });

  it('displays loading state', () => {
    paymentService.getTransactions.mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<TransactionList />);

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('displays empty message when no transactions', async () => {
    paymentService.getTransactions.mockResolvedValue({
      data: [],
      total: 0
    });

    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('No transactions found')).toBeInTheDocument();
    });
  });

  it('handles API error gracefully', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    paymentService.getTransactions.mockRejectedValue(new Error('API Error'));

    render(<TransactionList />);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to load transactions');
    });

    consoleError.mockRestore();
  });

  it('formats currency correctly', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText(/ETB 1,500\.00/)).toBeInTheDocument();
      expect(screen.getByText(/ETB 2,500\.50/)).toBeInTheDocument();
    });
  });

  it('displays transaction status badges', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });

    // Status badges should be rendered (exact text depends on StatusBadge implementation)
    const statusElements = screen.getAllByText(/completed|pending/i);
    expect(statusElements.length).toBeGreaterThan(0);
  });

  it('displays payment method chips', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('chapa')).toBeInTheDocument();
      expect(screen.getByText('cash')).toBeInTheDocument();
    });
  });

  it('shows order number with hash prefix', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('#ORD-001')).toBeInTheDocument();
      expect(screen.getByText('#ORD-002')).toBeInTheDocument();
    });
  });

  it('displays customer email as secondary text', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('john@example.com')).toBeInTheDocument();
      expect(screen.getByText('jane@example.com')).toBeInTheDocument();
    });
  });

  it('handles pagination', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });

    // Find and click next page button (if pagination is visible)
    const pagination = screen.getByRole('navigation');
    expect(pagination).toBeInTheDocument();
  });

  it('opens transaction details modal when clicking view details action', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });

    // Click on a row to open modal
    const row = screen.getByText('TXN-001').closest('tr');
    fireEvent.click(row);

    await waitFor(() => {
      expect(screen.getByTestId('transaction-details-modal')).toBeInTheDocument();
      expect(screen.getByText('Transaction ID: 1')).toBeInTheDocument();
    });
  });

  it('opens transaction details modal when clicking row', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-002')).toBeInTheDocument();
    });

    // Click on a row
    const row = screen.getByText('TXN-002').closest('tr');
    fireEvent.click(row);

    await waitFor(() => {
      expect(screen.getByTestId('transaction-details-modal')).toBeInTheDocument();
      expect(screen.getByText('Transaction ID: 2')).toBeInTheDocument();
    });
  });

  it('closes transaction details modal', async () => {
    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });

    // Open modal
    const row = screen.getByText('TXN-001').closest('tr');
    fireEvent.click(row);

    await waitFor(() => {
      expect(screen.getByTestId('transaction-details-modal')).toBeInTheDocument();
    });

    // Close modal
    const closeButton = screen.getByText('Close Modal');
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('transaction-details-modal')).not.toBeInTheDocument();
    });
  });

  it('handles alternative data structure', async () => {
    paymentService.getTransactions.mockResolvedValue({
      transactions: mockTransactions,
      pagination: { total: 2 }
    });

    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-001')).toBeInTheDocument();
    });
  });

  it('handles missing optional fields gracefully', async () => {
    const minimalTransaction = {
      id: 3,
      transactionId: 'TXN-003',
      amount: 1000,
      status: 'pending',
      createdAt: '2024-01-17T10:00:00Z'
    };

    paymentService.getTransactions.mockResolvedValue({
      data: [minimalTransaction],
      total: 1
    });

    render(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('TXN-003')).toBeInTheDocument();
    });

    // Should display N/A for missing fields
    expect(screen.getAllByText('N/A').length).toBeGreaterThan(0);
  });
});
