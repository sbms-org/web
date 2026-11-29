import { supabase } from './supabase';
import { notificationService } from './notifications';

export const offerService = {
  getMyOffers: async (pharmacyId) => {
    const { data, error } = await supabase
      .from('offer_products')
      .select('*, product:product_id(*), promotion:promotion_id(*)')
      .eq('pharmacy_id', pharmacyId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  getOffersByPromotion: async (promotionId, pharmacyId) => {
    let query = supabase
      .from('offer_products')
      .select('*, product:product_id(*)')
      .eq('promotion_id', promotionId);

    if (pharmacyId) {
      query = query.eq('pharmacy_id', pharmacyId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  createOffer: async (payload) => {
    const { data, error } = await supabase
      .from('offer_products')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;

    // Notify admin about the new offer
    try {
      const { data: admins } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'admin');

      if (admins) {
        const notifications = admins.map(a => ({
          user_id: a.id,
          type: 'promotion',
          title: 'New Offer Created',
          message: `A new offer has been created for promotion "${payload.promotion_id}"`,
          related_id: data.id,
          related_type: 'offer'
        }));
        await supabase.from('notifications').insert(notifications);
      }
    } catch (e) {
      console.error('Failed to send offer notification:', e);
    }

    return data;
  },

  updateOffer: async (id, payload) => {
    const { data, error } = await supabase
      .from('offer_products')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  deleteOffer: async (id) => {
    const { error } = await supabase
      .from('offer_products')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  toggleOfferActive: async (id, isActive) => {
    const { data, error } = await supabase
      .from('offer_products')
      .update({ is_active: isActive })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
