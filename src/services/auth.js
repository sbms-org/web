import { supabase } from "./supabase";

/**
 * Authentication Service using Supabase
 */
export const authService = {
  /**
   * Sign up with email and password
   */
  signUp: async ({ email, password, firstName, lastName }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    if (data.user) {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        email,
        first_name: firstName || '',
        last_name: lastName || '',
        role: 'customer',
        created_at: new Date().toISOString(),
      });
    }

    return data;
  },

  /**
   * Sign in with Google OAuth
   */
  signInWithGoogle: async () => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) throw error;
    return data;
  },

  /**
   * Login to Supabase Auth
   */
  login: async (credentials) => {
    const { email, password } = credentials;
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    // Fetch user profile
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    if (profileError) throw profileError;

    // Check role-based access
    if (profile.role) {
      // Reject admin login — admins should use a separate portal or admin panel
      if (profile.role === "admin") {
        await supabase.auth.signOut();
        throw new Error("Access restricted. Admin accounts cannot access this portal.");
      }

      // For sellers, fetch pharmacy info
      if (profile.role === "seller") {
        const { data: pharmacy } = await supabase
          .from("sellers")
          .select("*")
          .eq("user_id", data.user.id)
          .maybeSingle();

        return {
          user: data.user,
          profile: {
            ...profile,
            pharmacy_id: pharmacy?.id || null,
            approval_status: pharmacy?.approval_status || null,
            rejection_reason: pharmacy?.rejection_reason || null,
          },
        };
      }
    }

    // Customer role or no role — allow through for registration flow
    return { user: data.user, profile: { ...profile, pharmacy_id: null, approval_status: null, rejection_reason: null } };
  },

  /**
   * Log out from Supabase Auth
   */
  logout: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  /**
   * Request password reset email
   */
  forgotPassword: async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  },

  /**
   * Update or reset user password
   */
  resetPassword: async (token, password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  },

  /**
   * Get current user session/profile
   */
  verifyToken: async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error) throw error;

    if (user) {
      let { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      // Auto-create profile if missing (e.g. first Google sign-in)
      if (profileError && profileError.code === 'PGRST116') {
        const newProfile = {
          id: user.id,
          email: user.email || '',
          first_name: user.user_metadata?.full_name?.split(' ')[0] || '',
          last_name: user.user_metadata?.full_name?.split(' ').slice(1).join(' ') || '',
          role: 'customer',
          created_at: new Date().toISOString(),
        };

        const { data: inserted, error: insertError } = await supabase
          .from("profiles")
          .upsert(newProfile)
          .select()
          .single();

        if (insertError) throw insertError;
        profile = inserted;
      } else if (profileError) {
        throw profileError;
      }

      // For sellers, fetch pharmacy info
      if (profile.role === "seller") {
        const { data: pharmacy } = await supabase
          .from("sellers")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        return {
          user,
          profile: {
            ...profile,
            pharmacy_id: pharmacy?.id || null,
            approval_status: pharmacy?.approval_status || null,
            rejection_reason: pharmacy?.rejection_reason || null,
          },
        };
      }

      // Return profile for any role (including customer/registration in progress)
      return { user, profile: { ...profile, pharmacy_id: null, approval_status: null, rejection_reason: null } };
    }

    return null;
  },
};
