import { createClient } from '@supabase/supabase-js';
import { withSupabaseLogging } from './supabaseLogger';
import logger from '../utils/logger';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  logger.warn('Supabase URL or Anon Key is missing in environment variables.');
}

const rawClient = createClient(supabaseUrl, supabaseAnonKey);
export const supabase = withSupabaseLogging(rawClient);

/**
 * Helper to handle Supabase responses
 */
export const handleSupabaseResponse = (response) => {
  const { data, error } = response;
  if (error) {
    throw error;
  }
  return data;
};
