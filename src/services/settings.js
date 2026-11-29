import { supabase } from './supabase';

/**
 * Settings Service
 * Manages system key-value settings via Supabase
 */
export const settingsService = {
  /**
   * Get all system settings as a single object
   */
  getSettings: async () => {
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')
        .order('key', { ascending: true });

      if (error) throw error;

      // Transform array of {key, value} to single object
      const settingsObj = (data || []).reduce((acc, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {});

      return {
        success: true,
        data: settingsObj
      };
    } catch (error) {
      console.error("Error in getSettings:", error);
      return { success: false, message: error.message };
    }
  },

  /**
   * Update system settings 
   * Handles both object and FormData (for logo upload)
   */
  updateSettings: async (payload) => {
    try {
      let settingsToUpdate = [];

      // Handle FormData (from GeneralSettings.jsx)
      if (payload instanceof FormData) {
        const formDataObj = Object.fromEntries(payload.entries());
        
        // Handle Logo Upload if present
        if (payload.get('logo') instanceof File) {
          const file = payload.get('logo');
          const fileExt = file.name.split('.').pop();
          const fileName = `platform_logo_${Date.now()}.${fileExt}`;
          const filePath = `settings/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('settings')
            .upload(filePath, file);

          if (uploadError) throw uploadError;

          const { data: { publicUrl } } = supabase.storage
            .from('settings')
            .getPublicUrl(filePath);
          
          settingsToUpdate.push({ key: 'logoUrl', value: publicUrl, group: 'general', type: 'string' });
        }

        // Add other fields
        Object.keys(formDataObj).forEach(key => {
          if (key !== 'logo') {
            settingsToUpdate.push({
              key,
              value: formDataObj[key],
              group: 'general',
              type: 'string'
            });
          }
        });
      } else {
        // Handle plain object
        settingsToUpdate = Object.keys(payload).map(key => ({
          key,
          value: payload[key],
          group: 'general',
          type: 'string'
        }));
      }

      // Upsert each setting manually or using a bulk upsert if IDs are known
      // Since we use 'key' as identifier, we'll upsert using key
      // Note: In Supabase, upsert requires a unique constraint. If 'key' is unique, this works.
      const { data, error } = await supabase
        .from('settings')
        .upsert(settingsToUpdate, { onConflict: 'key' });

      if (error) throw error;

      return {
        success: true,
        data
      };
    } catch (error) {
      console.error("Error in updateSettings:", error);
      return { success: false, message: error.message };
    }
  },

  /**
   * Test SMTP Email Connection
   */
  testEmailConnection: async () => {
    // This usually requires a server-side edge function in Supabase
    throw new Error('Email settings must be configured in the Supabase Dashboard.');
  }
};
