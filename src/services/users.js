import { supabase } from "./supabase";

export const userService = {
  getUserById: async (id) => {
    const { data, error } = await supabase
      .from("profiles")
      .select()
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Fetch all users with filtering and pagination
   */
  getUsers: async ({ page = 1, limit = 10, search, role, is_active }) => {
    let query = supabase
      .from("profiles")
      .select("*", { count: "exact" });

    if (search) {
      query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`);
    }
    if (role) query = query.eq("role", role);
    if (is_active !== null && is_active !== undefined) {
      query = query.eq("is_active", is_active);
    }

    const fromRow = (page - 1) * limit;
    const toRow = fromRow + limit - 1;

    const { data, count, error } = await query
      .order("created_at", { ascending: false })
      .range(fromRow, toRow);

    if (error) throw error;
    return { users: data || [], total: count || 0 };
  },

  /**
   * Update a user profile
   */
  updateUser: async ({ id, data }) => {
    const { data: updated, error } = await supabase
      .from("profiles")
      .update(data)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return updated;
  },

  /**
   * Update user active/suspended status
   */
  updateUserStatus: async ({ id, status }) => {
    const isActive = status === 'active';
    const { data, error } = await supabase
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Delete a user profile
   */
  deleteUser: async (id) => {
    const { data, error } = await supabase
      .from("profiles")
      .delete()
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Fetch all sellers with pending approval, including profile info
   */
  getPendingPharmacies: async () => {
    const { data, error } = await supabase
      .from("sellers")
      .select("*, profile:profiles(first_name, last_name, email)")
      .eq("approval_status", "pending")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  /**
   * Approve a seller pharmacy application
   */
  approvePharmacy: async ({ id }) => {
    const { data: seller, error: sellerError } = await supabase
      .from("sellers")
      .update({
        approval_status: "approved",
        rejection_reason: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (sellerError) throw sellerError;

    if (seller?.user_id) {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ role: "seller" })
        .eq("id", seller.user_id);

      if (profileError) throw profileError;
    }

    return seller;
  },

  /**
   * Reject a seller pharmacy application
   */
  rejectPharmacy: async ({ id, reason }) => {
    const { data: seller, error: sellerError } = await supabase
      .from("sellers")
      .update({
        approval_status: "rejected",
        rejection_reason: reason || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (sellerError) throw sellerError;

    return seller;
  },
};
