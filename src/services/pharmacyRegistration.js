import { supabase } from "./supabase";

export const pharmacyRegistrationService = {
  /**
   * Check if user already has a seller/pharmacy record
   */
  checkExistingRegistration: async (userId) => {
    const { data, error } = await supabase
      .from("sellers")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  /**
   * Register a new pharmacy / seller account
   * Handles: new insert, rejected -> re-submit
   * Throws if: already pending review, already approved
   */
  registerPharmacy: async (userId, data) => {
    // Check existing registration first
    const existing = await pharmacyRegistrationService.checkExistingRegistration(userId);

    if (existing) {
      if (existing.approval_status === 'pending') {
        throw new Error('Your application is still under review. Please wait for admin approval.');
      }

      if (existing.approval_status === 'approved') {
        throw new Error('You already have an approved pharmacy account.');
      }

      // Rejected — update existing record and reset to pending
      const storeSlug = data.storeName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const { error: updateError } = await supabase
        .from("sellers")
        .update({
          store_name: data.storeName,
          store_slug: storeSlug,
          store_description: data.description || '',
          store_logo: data.storeLogoUrl || null,
          business_address: data.businessAddress || '',
          business_phone: data.businessPhone || '',
          business_email: data.businessEmail || '',
          business_registration: data.businessRegistration || '',
          business_license_url: data.businessLicenseUrl || '',
          verification_doc_url: data.verificationDocUrl || '',
          pharmacist_name: data.pharmacistName || '',
          pharmacist_license_number: data.pharmacistLicenseNumber || '',
          bank_name: data.bankName || '',
          bank_account_name: data.bankAccountName || '',
          bank_account_number: data.bankAccountNumber || '',
          latitude: data.latitude || null,
          longitude: data.longitude || null,
          approval_status: 'pending',
          rejection_reason: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id);

      if (updateError) throw updateError;

      // Update profile role to seller
      await supabase.from("profiles").update({ role: 'seller' }).eq('id', userId);

      return { ...existing, ...data, approval_status: 'pending' };
    }

    // No existing record — create new
    const storeSlug = data.storeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const { data: newSeller, error: insertError } = await supabase
      .from("sellers")
      .insert({
        user_id: userId,
        store_name: data.storeName,
        store_slug: storeSlug,
        store_description: data.description || '',
        store_logo: data.storeLogoUrl || null,
        business_address: data.businessAddress || '',
        business_phone: data.businessPhone || '',
        business_email: data.businessEmail || '',
        business_registration: data.businessRegistration || '',
        business_license_url: data.businessLicenseUrl || '',
        verification_doc_url: data.verificationDocUrl || '',
        pharmacist_name: data.pharmacistName || '',
        pharmacist_license_number: data.pharmacistLicenseNumber || '',
        bank_name: data.bankName || '',
        bank_account_name: data.bankAccountName || '',
        bank_account_number: data.bankAccountNumber || '',
        latitude: data.latitude || null,
        longitude: data.longitude || null,
        approval_status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Update profile role to seller
    await supabase.from("profiles").update({ role: 'seller' }).eq('id', userId);

    return newSeller;
  },
};
