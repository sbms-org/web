/**
 * Featured Products Service
 * Handles featured product management with Chapa payment integration
 */

import { supabase } from './supabase';
import settingsClient from './settingsClient';

const CHAPA_PUBLIC_KEY = 'CHAPUBK_TEST-sTK9QNa1MBvsBipUXiTFg6rb1c7wRIJd';

/**
 * Get all featured products with filters
 */
export const getFeaturedProducts = async (filters = {}) => {
  try {
    let query = supabase
      .from('featured_product_payments')
      .select('*, product:products(*), pharmacy:sellers(*)')
      .order('created_at', { ascending: false });

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.duration) {
      query = query.eq('duration_days', parseInt(filters.duration));
    }

    if (filters.sort === 'featured_end_date') {
      query = query.order('featured_end_date', { ascending: true });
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
      results = results.filter(fp => 
        fp.product?.name?.toLowerCase().includes(searchLower) ||
        fp.pharmacy?.pharmacy_name?.toLowerCase().includes(searchLower) ||
        fp.pharmacy?.business_name?.toLowerCase().includes(searchLower)
      );
    }
    
    return results;
  } catch (error) {
    console.error('Error fetching featured products:', error);
    throw error;
  }
};

/**
 * Get featured product by ID
 */
export const getFeaturedProductById = async (id) => {
  try {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*, product:products(*), seller:sellers(*)')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching featured product:', error);
    throw error;
  }
};

/**
 * Get seller's featured products
 */
export const getSellerFeaturedProducts = async (sellerId) => {
  try {
    if (!sellerId) {
      return [];
    }
    
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*, product:products(*)')
      .eq('pharmacy_id', sellerId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      throw error;
    }
    
    return data || [];
  } catch (error) {
    console.error('Error fetching seller featured products:', error);
    throw error;
  }
};

/**
 * Create a new featured product payment record (pending)
 */
export const createFeaturedProduct = async (payload) => {
  try {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .insert([{
        product_id: payload.product_id,
        pharmacy_id: payload.pharmacy_id,
        duration_days: payload.duration_days,
        amount: payload.amount,
        tx_ref: payload.tx_ref,
        status: 'pending',
        payment_status: 'pending',
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating featured product:', error);
    throw error;
  }
};

/**
 * Delete/Remove featured product
 */
export const deleteFeaturedProduct = async (id) => {
  try {
    const { error } = await supabase
      .from('featured_product_payments')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  } catch (error) {
    console.error('Error deleting featured product:', error);
    throw error;
  }
};

/**
 * Extend featured product duration
 */
export const extendFeaturedProduct = async (id, durationDays) => {
  try {
    const fp = await getFeaturedProductById(id);
    if (!fp) {
      throw new Error('Featured product not found');
    }

    const newEndDate = fp.end_date 
      ? new Date(new Date(fp.end_date).getTime() + durationDays * 24 * 60 * 60 * 1000)
      : new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);

    const { data, error } = await supabase
      .from('featured_product_payments')
      .update({
        end_date: newEndDate.toISOString(),
        duration_days: (fp.duration_days || 0) + durationDays,
        amount: (fp.amount || 0) + (durationDays / 30) * 100,
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error extending featured product:', error);
    throw error;
  }
};

/**
 * Get featured product by transaction reference
 */
export const getFeaturedProductByTxRef = async (txRef) => {
  try {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*')
      .eq('tx_ref', txRef)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching featured product by tx_ref:', error);
    throw error;
  }
};

/**
 * Activate featured product after payment
 * Auto-creates a payment record in the payments table
 */
export const activateFeaturedProduct = async (id, startDate, endDate) => {
  try {
    const { data: fp, error: fetchError } = await supabase
      .from('featured_product_payments')
      .select('*, product:products(name), pharmacy:sellers(store_name, pharmacy_name)')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    const { data, error } = await supabase
      .from('featured_product_payments')
      .update({
        status: 'active',
        payment_status: 'completed',
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;

    if (fp?.tx_ref) {
      const { error: payError } = await supabase
        .from('payments')
        .insert([{
          order_id: null,
          chapa_tx_ref: fp.tx_ref,
          amount: fp.amount,
          status: 'completed',
          currency: 'ETB',
          payment_method: 'chapa',
          payment_data: {
            payment_type: 'featured_product',
            linked_id: id,
            product_name: fp.product?.name,
            pharmacy_name: fp.pharmacy?.store_name || fp.pharmacy?.pharmacy_name,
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
  } catch (error) {
    console.error('Error activating featured product:', error);
    throw error;
  }
};

/**
 * Get featured product analytics
 */
export const getFeaturedProductAnalytics = async (id) => {
  try {
    const fp = await getFeaturedProductById(id);
    if (!fp) {
      throw new Error('Featured product not found');
    }
    return {
      featuredProduct: fp,
      views: fp.views || 0,
      clicks: fp.clicks || 0,
    };
  } catch (error) {
    console.error('Error fetching analytics:', error);
    throw error;
  }
};

/**
 * Get featured products expiry alerts (admin)
 */
export const getFeaturedProductsExpiryAlerts = async () => {
  try {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*, product:products(*), seller:sellers(*)')
      .eq('status', 'active');

    if (error) throw error;

    const now = new Date();
    const expiringIn7Days = (data || []).filter(fp => {
      if (!fp.end_date) return false;
      const daysUntilExpiry = Math.ceil((new Date(fp.end_date) - now) / (1000 * 60 * 60 * 24));
      return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
    });

    return expiringIn7Days;
  } catch (error) {
    console.error('Error fetching expiry alerts:', error);
    throw error;
  }
};

/**
 * Get pricing plans for featuring products
 */
export const getFeaturingPricingPlans = async () => {
  const settings = await settingsClient.getAll();
  const ppm = Number(settings.featured_price_per_month) || 100;
  if (Array.isArray(settings.featured_duration_options)) {
    return settings.featured_duration_options.map(opt => ({
      duration_days: opt.days,
      label: opt.label,
      price: Math.ceil((opt.days / 30) * ppm),
    }));
  }
  return [
    { duration_days: 30, label: '1 Month', price: Math.ceil((30 / 30) * ppm) },
    { duration_days: 90, label: '3 Months', price: Math.ceil((90 / 30) * ppm) },
    { duration_days: 180, label: '6 Months', price: Math.ceil((180 / 30) * ppm) },
    { duration_days: 365, label: '1 Year', price: Math.ceil((365 / 30) * ppm) },
  ];
};

/**
 * Get active featured product IDs for a seller
 */
export const getActiveFeaturedProductIds = async (sellerId) => {
  try {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('product_id')
      .eq('pharmacy_id', sellerId)
      .eq('status', 'active')
      .gt('end_date', new Date().toISOString());

    if (error) throw error;
    return new Set((data || []).map(item => item.product_id));
  } catch (error) {
    console.error('Error fetching active featured product IDs:', error);
    return new Set();
  }
};

/**
 * Get featured product by product ID and status
 */
export const getProductFeaturedStatus = async (productId) => {
  try {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*')
      .eq('product_id', productId)
      .eq('status', 'active')
      .gt('end_date', new Date().toISOString())
      .maybeSingle();
    
    if (error) throw error;
    return { isFeatured: data !== null, featuredProduct: data };
  } catch (error) {
    console.error('Error fetching product featured status:', error);
    throw error;
  }
};

/**
 * Initialize Chapa payment for featured product
 */
export const initializeFeaturedProductPayment = async (featuredProduct, userEmail, userFirstName, userLastName) => {
  try {
    const returnUrl = `${window.location.origin}/products/feature/payment-callback`;
    
    const response = await fetch('https://api.chapa.co/v1/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        public_key: CHAPA_PUBLIC_KEY,
        amount: String(featuredProduct.amount),
        currency: 'ETB',
        email: userEmail,
        first_name: userFirstName || 'Customer',
        last_name: userLastName || '',
        tx_ref: featuredProduct.tx_ref,
        description: 'ServiceBook Featured Product Payment',
        return_url: returnUrl,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to initialize payment');
    }

    return response.json();
  } catch (error) {
    console.error('Error initializing payment:', error);
    throw error;
  }
};
