import { supabase } from './supabase';

const CACHE_TTL = 5 * 60 * 1000;

const DEFAULTS = {
  subscription_monthly_price: 500,
  subscription_yearly_price: 5000,
  subscription_monthly_label: 'Monthly Plan',
  subscription_yearly_label: 'Yearly Plan',
  subscription_monthly_duration_days: 30,
  subscription_yearly_duration_days: 365,
  subscription_monthly_features: [
    'Full platform access', 'Unlimited products',
    'Featured products: 5/month', 'Priority support',
  ],
  subscription_yearly_features: [
    'Everything in Monthly', '2 months FREE',
    'Featured products: 10/month', 'Dedicated account manager', 'Advanced analytics',
  ],
  featured_price_per_month: 100,
  featured_duration_options: [
    { days: 30, label: '1 Month', months: 1 },
    { days: 90, label: '3 Months', months: 3 },
    { days: 180, label: '6 Months', months: 6 },
    { days: 365, label: '1 Year', months: 12 },
  ],
  commission_rate: '12.0',
  seller_commission_rate: '10.0',
  tax_rate: 0,
  tax_enabled: false,
  minimum_order_amount: 0,
  shipping_fee: 0,
  low_stock_threshold: 10,
  expiry_warning_days: 7,
  currency: 'ETB',
  currency_symbol: 'Br',
  site_name: 'ServiceBook',
  logo_url: '/assets/images/logo.png',
};

let cache = null;
let lastFetch = 0;

const parseRow = (row) => {
  if (row.is_json && row.value) {
    try { return JSON.parse(row.value); } catch { return row.value; }
  }
  if (row.type === 'number') return Number(row.value);
  if (row.type === 'boolean') return row.value === 'true';
  return row.value;
};

const fetchAll = async () => {
  const now = Date.now();
  if (cache && now - lastFetch < CACHE_TTL) return cache;

  try {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .order('key');

    if (error) throw error;

    const parsed = {};
    (data || []).forEach(row => {
      parsed[row.key] = parseRow(row);
    });

    cache = { ...DEFAULTS, ...parsed };
    lastFetch = now;
  } catch (err) {
    console.warn('Failed to fetch settings, using defaults:', err);
    if (!cache) cache = { ...DEFAULTS };
  }

  return cache;
};

export const settingsClient = {
  getAll: fetchAll,

  invalidateCache: () => {
    cache = null;
    lastFetch = 0;
  },

  get: async (key, fallback) => {
    const settings = await fetchAll();
    return key in settings ? settings[key] : fallback;
  },

  getNumber: async (key, fallback) => {
    const val = await settingsClient.get(key, fallback);
    return Number(val);
  },

  getBool: async (key, fallback) => {
    const val = await settingsClient.get(key, fallback);
    if (typeof val === 'boolean') return val;
    return val === 'true' || val === true;
  },

  getJson: async (key, fallback) => {
    const val = await settingsClient.get(key, fallback);
    if (typeof val === 'string') {
      try { return JSON.parse(val); } catch { return fallback; }
    }
    return val;
  },
};

export default settingsClient;