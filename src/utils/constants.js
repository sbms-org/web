/**
 * SBMS domain constants shared by the web client.
 *
 * Roles and permission codes mirror the revision-2 report (4 roles, 18
 * permissions). Nothing here should be treated as an authorisation decision:
 * the API remains the source of truth and the UI only hides affordances.
 */

export const ROLES = {
  CLIENT: 'client',
  PROVIDER: 'provider',
  SUPPORT_AGENT: 'support_agent',
  ADMINISTRATOR: 'administrator',
};

export const ROLE_LABELS = {
  client: 'Client',
  provider: 'Provider',
  support_agent: 'Support agent',
  administrator: 'Administrator',
};

export const ROLE_HOME = {
  client: '/',
  provider: '/provider',
  support_agent: '/support',
  administrator: '/admin',
};

export const PERMISSIONS = {
  BOOK_SERVICE: 'book_service',
  CHECK_IN_CHECK_OUT: 'check_in_check_out',
  CONFIRM_DECLINE_BOOKINGS: 'confirm_decline_bookings',
  CREATE_ISSUES_REPORTS: 'create_issues_reports',
  HANDLE_ISSUES_REPORTS: 'handle_issues_reports',
  MANAGE_PROFILE_SERVICES: 'manage_profile_services',
  SEARCH_PROVIDERS_BROWSE_FEED: 'search_providers_browse_feed',
  CREATE_WORK_POSTS: 'create_work_posts',
  DECIDE_WITHDRAW_CONSENT: 'decide_withdraw_consent',
  VERIFY_PROVIDERS: 'verify_providers',
  MODERATE_CONTENT: 'moderate_content',
  MANAGE_USERS: 'manage_users',
  MANAGE_CATEGORIES: 'manage_categories',
  CONFIGURE_PLATFORM: 'configure_platform',
  VIEW_PLATFORM_REPORTS: 'view_platform_reports',
  VIEW_OWN_REPORTS: 'view_own_reports',
  MANAGE_SURVEYS: 'manage_surveys',
  MANAGE_NOTIFICATIONS: 'manage_notifications',
};

export const BOOKING_STATUSES = [
  'requested',
  'offered',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
  'declined',
  'expired',
  'no_show',
];

export const BOOKING_STATUS_LABELS = {
  requested: 'Requested',
  offered: 'Offer received',
  confirmed: 'Confirmed',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  declined: 'Declined',
  expired: 'Expired',
  no_show: 'No show',
};

export const BOOKING_MODES = [
  { value: 'provider_comes', label: 'Provider comes to me' },
  { value: 'client_goes', label: 'I go to the provider' },
  { value: 'third_location', label: 'Meet at a third location' },
];

export const MODE_LABELS = {
  provider_comes: 'Provider comes to client',
  client_goes: 'Client goes to provider',
  third_location: 'Third location',
  in_person: 'In person',
  home_visit: 'Home visit',
};

export const ISSUE_STATUSES = [
  'new',
  'in_review',
  'waiting_for_user',
  'escalated',
  'resolved',
  'dismissed',
  'closed',
  'reopened',
];

export const ISSUE_STATUS_LABELS = {
  new: 'New',
  in_review: 'In review',
  waiting_for_user: 'Waiting for you',
  escalated: 'Escalated',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
  closed: 'Closed',
  reopened: 'Reopened',
};

export const ISSUE_PRIORITIES = [
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const LOCALES = [
  { value: 'en', label: 'English' },
  { value: 'am', label: 'አማርኛ' },
];

export function formatMoney(minor, currency = 'ETB') {
  if (minor === null || minor === undefined || minor === '') return '—';
  const value = Number(minor) / 100;
  try {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...options,
  });
}

export function formatDuration(minutes) {
  if (!minutes) return '—';
  const value = Number(minutes);
  if (value < 60) return `${value} min`;
  const hours = Math.floor(value / 60);
  const rest = value % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function localized(record, field = 'name') {
  if (!record) return '';
  return record[`${field}_en`] || record[`${field}_am`] || record[field] || '';
}
