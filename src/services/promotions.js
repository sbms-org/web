import { supabase } from './supabase';

export const promotionService = {
  getActivePromotions: async () => {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('promotions')
      .select('*, banner:banner_id(*)')
      .eq('status', 'active')
      .lte('start_date', now)
      .gte('end_date', now)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  getUpcomingPromotions: async () => {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('promotions')
      .select('*, banner:banner_id(*)')
      .eq('status', 'active')
      .gt('start_date', now)
      .order('start_date', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  getPromotionById: async (id) => {
    const { data, error } = await supabase
      .from('promotions')
      .select('*, banner:banner_id(*)')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  getAllActivePromotions: async () => {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('promotions')
      .select('*, banner:banner_id(*)')
      .eq('status', 'active')
      .lte('start_date', now)
      .gte('end_date', now)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }
};
