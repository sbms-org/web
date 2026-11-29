import { supabase } from "./supabase";

export const sellerSettingsService = {
  getStoreProfile: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("sellers")
      .select("*, profile:profiles!user_id(first_name, last_name, email, phone)")
      .eq("user_id", user?.id)
      .single();

    if (error) throw error;
    return data;
  },

  updateStoreProfile: async (data) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: seller } = await supabase
      .from("sellers")
      .select("id")
      .eq("user_id", user?.id)
      .single();

    const { data: result, error } = await supabase
      .from("sellers")
      .update({
        store_name: data.storeName,
        store_description: data.storeDescription,
        store_logo: data.storeLogo,
        contact_email: data.contactEmail,
        contact_phone: data.contactPhone,
        address: data.address,
        hide_prices: data.hidePrices ?? false,
      })
      .eq("id", seller?.id)
      .select()
      .single();

    if (error) throw error;

    if (data.firstName || data.lastName) {
      await supabase
        .from("profiles")
        .update({
          first_name: data.firstName,
          last_name: data.lastName,
          phone: data.phone,
        })
        .eq("id", user?.id);
    }

    return result;
  },

  getPaymentInfo: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("sellers")
      .select("bank_name, bank_account_number, bank_account_holder")
      .eq("user_id", user?.id)
      .single();

    if (error) throw error;
    return data;
  },

  updatePaymentInfo: async (data) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: seller } = await supabase
      .from("sellers")
      .select("id")
      .eq("user_id", user?.id)
      .single();

    const { data: result, error } = await supabase
      .from("sellers")
      .update({
        bank_name: data.bankName,
        bank_account_number: data.bankAccountNumber,
        bank_account_holder: data.bankAccountHolder,
      })
      .eq("id", seller?.id)
      .select()
      .single();

    if (error) throw error;
    return result;
  },
};
