import { supabase } from './supabase';
import settingsClient from './settingsClient';

export const pharmacySubscriptionService = {
  getActiveSubscription: async (pharmacyId) => {
    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .select('*')
      .eq('pharmacy_id', pharmacyId)
      .eq('status', 'active')
      .or('subscription_end_date.is.null,subscription_end_date.gt.' + new Date().toISOString())
      .maybeSingle();
    
    if (error) throw error;
    return data;
  },

  getCurrentSubscription: async (pharmacyId) => {
    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .select('*')
      .eq('pharmacy_id', pharmacyId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  },

  getMySubscription: async (pharmacyId) => {
    return pharmacySubscriptionService.getCurrentSubscription(pharmacyId);
  },

  getPharmacySubscriptions: async (filters = {}) => {
    let query = supabase
      .from('pharmacy_subscriptions')
      .select('*, pharmacy:sellers(*)')
      .order('created_at', { ascending: false });

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.type === 'monthly' || filters.type === 'yearly') {
      query = query.eq('subscription_type', filters.type);
    }

    if (filters.sort === 'subscription_end_date') {
      query = query.order('subscription_end_date', { ascending: true });
    } else if (filters.sort === 'amount') {
      query = query.order('amount', { ascending: false });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data, error } = await query;
    if (error) throw error;
    
    let results = data || [];
    
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      results = results.filter(sub => 
        sub.pharmacy?.pharmacy_name?.toLowerCase().includes(searchLower) ||
        sub.pharmacy?.business_name?.toLowerCase().includes(searchLower)
      );
    }
    
    return results;
  },

  createSubscription: async (payload) => {
    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .insert([{
        pharmacy_id: payload.pharmacy_id,
        subscription_type: payload.subscription_type,
        amount: payload.amount,
        tx_ref: payload.tx_ref,
        auto_renew: payload.auto_renew || false,
        status: payload.status || 'pending_payment',
        subscription_start_date: payload.subscription_start_date || null,
        subscription_end_date: payload.subscription_end_date || null,
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  getSubscriptionByTxRef: async (txRef) => {
    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .select('*')
      .eq('tx_ref', txRef)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  },

  activateSubscription: async (id, startDate, endDate) => {
    const { data: sub, error: fetchError } = await supabase
      .from('pharmacy_subscriptions')
      .select('*, pharmacy:sellers(store_name, pharmacy_name)')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .update({
        status: 'active',
        subscription_start_date: startDate.toISOString(),
        subscription_end_date: endDate.toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;

    if (sub?.tx_ref) {
      const { error: payError } = await supabase
        .from('payments')
        .insert([{
          order_id: null,
          chapa_tx_ref: sub.tx_ref,
          amount: sub.amount,
          status: 'completed',
          currency: 'ETB',
          payment_method: 'chapa',
          payment_data: {
            payment_type: 'subscription',
            linked_id: id,
            subscription_type: sub.subscription_type,
            pharmacy_name: sub.pharmacy?.store_name || sub.pharmacy?.pharmacy_name,
          },
          paid_at: new Date().toISOString(),
        }])
        .select()
        .single();

      if (payError) {
        console.error('Failed to create payment record (non-fatal):', payError);
      }
    }

    return data;
  },

  isPharmacySubscribed: async (pharmacyId) => {
    const subscription = await pharmacySubscriptionService.getActiveSubscription(pharmacyId);
    return subscription !== null;
  },

  getSubscriptionHistory: async (pharmacyId) => {
    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .select('*')
      .eq('pharmacy_id', pharmacyId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  renewSubscription: async (pharmacyId) => {
    const current = await pharmacySubscriptionService.getCurrentSubscription(pharmacyId);
    if (!current) {
      throw new Error('No active subscription found');
    }

    const txRef = `SUB-RENEW-${pharmacyId}-${Date.now()}`;
    
    const { data: newSub, error } = await supabase
      .from('pharmacy_subscriptions')
      .insert([{
        pharmacy_id: pharmacyId,
        subscription_type: current.subscription_type,
        amount: current.subscription_type === 'yearly' ? 5000 : 500,
        tx_ref: txRef,
        auto_renew: current.auto_renew,
        status: 'pending_payment',
      }])
      .select()
      .single();

    if (error) throw error;
    return newSub;
  },

  cancelSubscription: async (pharmacyId) => {
    const current = await pharmacySubscriptionService.getCurrentSubscription(pharmacyId);
    if (!current) {
      throw new Error('No subscription found');
    }

    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .update({ status: 'cancelled' })
      .eq('id', current.id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  updateAutoRenew: async (pharmacyId, autoRenew) => {
    const current = await pharmacySubscriptionService.getCurrentSubscription(pharmacyId);
    if (!current) {
      throw new Error('No subscription found');
    }

    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .update({ auto_renew: autoRenew })
      .eq('id', current.id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  getSubscriptionAnalytics: async () => {
    const { data, error } = await supabase
      .from('pharmacy_subscriptions')
      .select('status, created_at, amount, subscription_type');

    if (error) throw error;

    const total = data?.length || 0;
    const active = data?.filter(s => s.status === 'active').length || 0;
    const pending = data?.filter(s => s.status === 'pending_payment').length || 0;
    const expired = data?.filter(s => s.status === 'expired').length || 0;
    const cancelled = data?.filter(s => s.status === 'cancelled').length || 0;

    return {
      total,
      active,
      pending,
      expired,
      cancelled,
      revenue: data?.reduce((sum, s) => sum + (s.amount || 0), 0) || 0,
    };
  },

  getPricingPlans: async () => {
    const settings = await settingsClient.getAll();
    const monthlyFeatures = settings.subscription_monthly_features || [
      'Full platform access', 'Unlimited products',
      'Featured products: 5/month', 'Priority support',
    ];
    const yearlyFeatures = settings.subscription_yearly_features || [
      'Everything in Monthly', '2 months FREE',
      'Featured products: 10/month', 'Dedicated account manager', 'Advanced analytics',
    ];
    return [
      {
        type: 'monthly',
        label: settings.subscription_monthly_label || 'Monthly Plan',
        price: Number(settings.subscription_monthly_price) || 500,
        currency: settings.currency || 'ETB',
        duration: `${settings.subscription_monthly_duration_days || 30} days`,
        features: monthlyFeatures,
      },
      {
        type: 'yearly',
        label: settings.subscription_yearly_label || 'Yearly Plan',
        price: Number(settings.subscription_yearly_price) || 5000,
        currency: settings.currency || 'ETB',
        duration: `${settings.subscription_yearly_duration_days || 365} days`,
        features: yearlyFeatures,
      },
    ];
  },
};
