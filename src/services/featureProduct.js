import { supabase } from './supabase';
import { createAndSubmitChapaForm, getPublicKey } from './chapa';
import settingsClient from './settingsClient';

export const featureProductService = {
  /**
   * Get all featured products (admin)
   */
  getAllFeaturedProducts: async (filters = {}) => {
    let query = supabase
      .from('featured_product_payments')
      .select('*, product:products(*), seller:sellers(*)')
      .order('created_at', { ascending: false });

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.duration) {
      query = query.eq('duration_days', parseInt(filters.duration));
    }

    const { data, error } = await query;
    if (error) throw error;
    
    let results = data || [];
    
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      results = results.filter(fp => 
        fp.product?.name?.toLowerCase().includes(searchLower) ||
        fp.seller?.pharmacy_name?.toLowerCase().includes(searchLower)
      );
    }

    return results;
  },

  /**
   * Get featured product by ID
   */
  getFeaturedProductById: async (id) => {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*, product:products(*), seller:sellers(*)')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  /**
   * Get featured products for a seller/pharmacy
   */
  getSellerFeaturedProducts: async (sellerId) => {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*, product:products(*)')
      .eq('pharmacy_id', sellerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Create a new featured product payment record (pending)
   */
  createFeaturedProduct: async (payload) => {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .insert([{
        product_id: payload.product_id,
        pharmacy_id: payload.pharmacy_id,
        duration_days: payload.duration_days,
        amount: payload.amount,
        tx_ref: payload.tx_ref,
        status: payload.status || 'pending',
        payment_status: payload.payment_status || 'pending',
        start_date: payload.start_date || null,
        end_date: payload.end_date || null,
      }])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  /**
   * Get featured product by transaction reference
   */
  getFeaturedProductByTxRef: async (txRef) => {
    const { data, error } = await supabase
      .from('featured_product_payments')
      .select('*')
      .eq('tx_ref', txRef)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  },

  /**
   * Activate featured product after payment confirmation
   */
  activateFeaturedProduct: async (id, startDate, endDate) => {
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
    return data;
  },

  /**
   * Delete/Remove featured product
   */
  deleteFeaturedProduct: async (id) => {
    const { error } = await supabase
      .from('featured_product_payments')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  /**
   * Extend featured product duration
   */
  extendFeaturedProduct: async (id, additionalDays) => {
    const fp = await featureProductService.getFeaturedProductById(id);
    if (!fp) {
      throw new Error('Featured product not found');
    }

    const newEndDate = fp.end_date 
      ? new Date(new Date(fp.end_date).getTime() + additionalDays * 24 * 60 * 60 * 1000)
      : new Date(Date.now() + additionalDays * 24 * 60 * 60 * 1000);

    const { data, error } = await supabase
      .from('featured_product_payments')
      .update({
        end_date: newEndDate.toISOString(),
        duration_days: fp.duration_days + additionalDays,
        amount: fp.amount + (additionalDays / 30) * 100,
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  /**
   * Check if product is currently featured
   */
  isProductFeatured: async (productId) => {
    const { data } = await supabase
      .from('featured_product_payments')
      .select('id')
      .eq('product_id', productId)
      .eq('status', 'active')
      .gt('end_date', new Date().toISOString())
      .maybeSingle();
    
    return data !== null;
  },

  /**
   * Initialize Chapa HTML checkout payment for featured product
   */
  initializePayment: async (featuredProduct, userEmail, userFirstName, userLastName, productName) => {
    const returnUrl = `${window.location.origin}/products/feature/payment-callback`;

    const publicKey = getPublicKey();
    if (!publicKey) {
      throw new Error('Chapa public key not configured');
    }

    createAndSubmitChapaForm({
      txRef: featuredProduct.tx_ref || featuredProduct.txRef,
      amount: featuredProduct.amount,
      currency: 'ETB',
      email: userEmail,
      firstName: userFirstName,
      lastName: userLastName,
      title: 'ServiceBook Featured Product Payment',
      description: `Featured product: ${productName || 'Product'}`,
      returnUrl: returnUrl,
    });
  },

  /**
   * Get pricing plans for featuring products
   */
  getPricingPlans: async () => {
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
  },
};
