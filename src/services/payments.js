import { supabase } from './supabase';

export const paymentService = {
  getTransactions: async ({ page = 1, limit = 10, search = '', status = '', pharmacyId } = {}) => {
    let orderIds = [];

    if (pharmacyId) {
      const { data: orderItems } = await supabase
        .from('order_items')
        .select('order_id')
        .eq('pharmacy_id', pharmacyId);

      orderIds = [...new Set((orderItems || []).map(item => item.order_id))];

      if (orderIds.length === 0) {
        return { data: [], transactions: [], total: 0 };
      }
    }

    let query = supabase
      .from('payments')
      .select(`
        *,
        order:orders!inner (
          order_number,
          total_amount,
          customer:profiles!user_id (
            email,
            first_name,
            last_name
          )
        )
      `, { count: 'exact' });

    if (orderIds.length > 0) {
      query = query.in('order_id', orderIds);
    }

    if (search) query = query.or(`transaction_id.ilike.%${search}%,chapa_tx_ref.ilike.%${search}%`);
    if (status) query = query.eq('status', status);

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;

    const processedTransactions = (data || []).map(payment => {
      const order = payment.order;
      const customer = order?.customer;

      return {
        ...payment,
        transactionId: payment.chapa_tx_ref || payment.transaction_id || payment.id,
        orderNumber: order?.order_number,
        customerEmail: customer?.email,
        customerName: customer ? `${customer.first_name || ''} ${customer.last_name || ''}`.trim() : 'Guest',
        totalAmount: payment.amount,
        method: payment.payment_method,
        status: payment.status,
        createdAt: payment.created_at,
      };
    });

    return { data: processedTransactions, transactions: processedTransactions, total: count };
  },

  getTransactionById: async (id) => {
    const { data, error } = await supabase
      .from('payments')
      .select('*, order:orders(*, customer:profiles!user_id(*))')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  getPaymentLogs: async ({ page = 1, limit = 10 } = {}) => {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, count, error } = await supabase
      .from('payments')
      .select('*, orders(order_number)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) throw error;
    return { logs: data, total: count };
  },

  retryPayment: async (id) => {
    throw new Error('Payment retries should be initiated via the payment gateway or an Edge Function.');
  },

  updateChapaSettings: async (settings) => {
    const settingsToUpsert = Object.entries(settings).map(([key, value]) => ({
      key: `chapa_${key}`,
      value: String(value),
      group: 'payment_gateway',
      type: 'string',
    }));

    const { data, error } = await supabase
      .from('settings')
      .upsert(settingsToUpsert);

    if (error) throw error;
    return data;
  },
};
