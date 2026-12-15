import { del, get, newIdempotencyKey, patch, post, put, upload } from './apiClient';

/**
 * Thin, typed-by-convention wrappers over the SBMS API.
 * Paths are relative to `/api/v1`.
 */

export const configService = {
  maps: () => get('/config/maps'),
};

export const catalogService = {
  categories: () => get('/categories'),
  category: (id) => get(`/categories/${id}`),
  serviceTypes: (params = {}) => get('/service-types', { params }),
  services: (params = {}) => get('/services', { params }),
  service: (id) => get(`/services/${id}`),
  createService: (payload) => post('/services', payload),
  updateService: (id, payload) => patch(`/services/${id}`, payload),
  deleteService: (id) => del(`/services/${id}`),
  createCategory: (payload) => post('/admin/categories', payload),
  updateCategory: (id, payload) => patch(`/admin/categories/${id}`, payload),
};

export const providerService = {
  search: (params = {}) => get('/providers', { params }),
  profile: (id) => get(`/providers/${id}`),
  reviews: (id, params = {}) => get(`/providers/${id}/reviews`, { params }),
  reviewSummary: (id) => get(`/reviews/summaries/${id}`),
  createReviewSummary: (id) => post(`/reviews/summaries/${id}`),
  refreshReviewSummary: (id, force = true) =>
    put(`/reviews/summaries/${id}`, { force }),
  myProfile: () => get('/me/provider-profile'),
  createMyProfile: (payload) => post('/me/provider-profile', payload),
  updateMyProfile: (payload) => put('/me/provider-profile', payload),
  stats: () => get('/me/provider-stats'),
  areas: () => get('/me/service-areas'),
  addArea: (payload) => post('/me/service-areas', payload),
  updateArea: (id, payload) => patch(`/me/service-areas/${id}`, payload),
  removeArea: (id) => del(`/me/service-areas/${id}`),
  workingHours: () => get('/me/working-hours'),
  replaceWorkingHours: (payload) => put('/me/working-hours', payload),
  verifications: () => get('/verifications/me'),
  submitVerification: (payload) => post('/verifications', payload),
  badges: () => get('/me/badges'),
};

export const bookingService = {
  list: (params = {}) => get('/bookings', { params }),
  get: (id) => get(`/bookings/${id}`),
  timeline: (id) => get(`/bookings/${id}/timeline`),
  actions: (id) => get(`/bookings/${id}/available-actions`),
  create: (payload) =>
    post('/bookings', payload, { headers: { 'Idempotency-Key': newIdempotencyKey() } }),
  confirm: (id) => post(`/bookings/${id}/confirm`),
  decline: (id) => post(`/bookings/${id}/decline`),
  cancel: (id, reason) => post(`/bookings/${id}/cancel`, reason ? { reason } : {}),
  reschedule: (id, payload) => post(`/bookings/${id}/reschedule`, payload),
  noShow: (id) => post(`/bookings/${id}/no-show`),
  offers: (id) => get(`/bookings/${id}/offers`),
  createOffer: (id, payload) => post(`/bookings/${id}/offers`, payload),
  acceptOffer: (id, offerId) => post(`/bookings/${id}/offers/${offerId}/accept`),
  rejectOffer: (id, offerId) => post(`/bookings/${id}/offers/${offerId}/reject`),
  reviews: (id) => get(`/bookings/${id}/reviews`),
  createReview: (id, payload) => post(`/bookings/${id}/reviews`, payload),
  createIssue: (id, payload) => post(`/bookings/${id}/issues`, payload),
  onTheWay: (id) => post(`/bookings/${id}/on-the-way`),
  createCheckInCode: (id, type) => post(`/bookings/${id}/check-in-codes`, { type }),
  checkIn: (id, payload) => post(`/bookings/${id}/check-ins`, payload),
  latestLocation: (id) => get(`/bookings/${id}/location`),
  eta: (id) => get(`/bookings/${id}/eta`),
  createLocationShare: (id, payload) => post(`/bookings/${id}/location-shares`, payload),
  stopLocationShare: (id, shareId) => del(`/bookings/${id}/location-shares/${shareId}`),
  suggestedPlaces: (id) => get(`/bookings/${id}/suggested-meeting-places`),
  createThirdLocation: (id, payload) => post(`/bookings/${id}/third-location-proposals`, payload),
  thirdLocations: (id) => get(`/bookings/${id}/third-location-proposals`),
  acceptThirdLocation: (id, proposalId) =>
    post(`/bookings/${id}/third-location-proposals/${proposalId}/accept`),
  rejectThirdLocation: (id, proposalId) =>
    post(`/bookings/${id}/third-location-proposals/${proposalId}/reject`),
};

export const communicationService = {
  conversations: () => get('/conversations'),
  createConversation: (payload) => post('/conversations', payload),
  conversation: (id) => get(`/conversations/${id}`),
  messages: (id, params = {}) => get(`/conversations/${id}/messages`, { params }),
  sendMessage: (id, payload) => post(`/conversations/${id}/messages`, payload),
  editMessage: (id, messageId, content) =>
    patch(`/conversations/${id}/messages/${messageId}`, { content }),
  deleteMessage: (id, messageId) => del(`/conversations/${id}/messages/${messageId}`),
  markRead: (id, payload = {}) => post(`/conversations/${id}/read`, payload),
  muteConversation: (id, mutedUntil) =>
    patch(`/conversations/${id}/participants/me`, { muted_until: mutedUntil }),
  notifications: (params = {}) => get('/notifications', { params }),
  unreadNotificationCount: () => get('/notifications/unread-count'),
  readNotification: (id) => patch(`/notifications/${id}/read`),
  readAllNotifications: () => post('/notifications/read-all'),
  notificationPreferences: () => get('/notification-preferences'),
  replaceNotificationPreferences: (payload) => put('/notification-preferences', payload),
  registerDevice: (payload) => post('/devices', payload),
};

export const supportService = {
  createIssue: (payload) => post('/issues', payload),
  issues: (params = {}) => get('/issues', { params }),
  issue: (id) => get(`/issues/${id}`),
  updateIssue: (id, payload) => patch(`/issues/${id}`, payload),
  messages: (id) => get(`/issues/${id}/messages`),
  postMessage: (id, payload) => post(`/issues/${id}/messages`, payload),
  editMessage: (id, messageId, content) =>
    patch(`/issues/${id}/messages/${messageId}`, { content }),
  deleteMessage: (id, messageId) => del(`/issues/${id}/messages/${messageId}`),
  closeIssue: (id) => post(`/issues/${id}/close`),
  reopenIssue: (id) => post(`/issues/${id}/reopen`),
  kbArticles: () => get('/kb-articles'),
  kbArticle: (slug) => get(`/kb-articles/${slug}`),
  myReviews: () => get('/reviews/me'),
  receivedReviews: () => get('/me/reviews'),
  reportReview: (reviewId, reason) => post(`/reviews/${reviewId}/report`, { reason }),
  surveys: () => get('/surveys'),
  mySurveys: () => get('/me/surveys'),
  survey: (id) => get(`/surveys/${id}`),
  respond: (id, answers) => post(`/surveys/${id}/responses`, { answers }),
};

export const trustService = {
  contacts: () => get('/trusted-contacts'),
  addContact: (payload) => post('/trusted-contacts', payload),
  updateContact: (id, payload) => patch(`/trusted-contacts/${id}`, payload),
  removeContact: (id) => del(`/trusted-contacts/${id}`),
  blocks: () => get('/user-blocks'),
  block: (userId, reason) => post('/user-blocks', { blocked_user_id: userId, reason }),
  unblock: (userId) => del(`/user-blocks/${userId}`),
  sos: () => get('/sos'),
  triggerSos: (payload) => post('/sos', payload),
  report: (payload) => post('/reports', payload),
};

export const uploadService = {
  /**
   * Uploads one file to object storage and returns `{ public_url, ... }`.
   * Work-post media is then attached with `showcaseService.addMedia`.
   */
  direct: (file, purpose = 'work_post') => {
    const form = new FormData();
    form.append('purpose', purpose);
    form.append('file', file, file.name);
    return upload('/uploads/direct', form);
  },
};

export const showcaseService = {
  feed: (params = {}) => get('/work-posts', { params }),
  post: (id) => get(`/work-posts/${id}`),
  myPosts: (params = {}) => get('/me/work-posts', { params }),
  create: (payload) => post('/work-posts', payload),
  update: (id, payload) => patch(`/work-posts/${id}`, payload),
  remove: (id) => del(`/work-posts/${id}`),
  addMedia: (id, payload) => post(`/work-posts/${id}/media`, payload),
  removeMedia: (id, mediaId) => del(`/work-posts/${id}/media/${mediaId}`),
  publish: (id) => post(`/work-posts/${id}/publish`),
  hide: (id) => post(`/work-posts/${id}/hide`),
  unhide: (id) => post(`/work-posts/${id}/unhide`),
  requestConsent: (id, payload = {}) => post(`/work-posts/${id}/request-consent`, payload),
  consents: () => get('/me/consents'),
  consent: (id) => get(`/consents/${id}`),
  decideConsent: (id, decision) => post(`/consents/${id}/decide`, { decision }),
  withdrawConsent: (id) => post(`/consents/${id}/withdraw`),
};

export const placeService = {
  meetingPlaces: (params = {}) => get('/meeting-places', { params }),
  meetingPlace: (id) => get(`/meeting-places/${id}`),
  myPlaces: () => get('/me/meeting-places'),
  addMyPlace: (payload) => post('/me/meeting-places', payload),
  removeMyPlace: (id) => del(`/me/meeting-places/${id}`),
};

export const platformService = {
  insights: (params = {}) => get('/reports/insights', { params }),
  exportInsights: (payload) =>
    post('/reports/insights/export', payload, {
      headers: { 'Idempotency-Key': newIdempotencyKey() },
    }),
  getExport: (id) => get(`/reports/exports/${id}`),
  verifications: (params = {}) => get('/admin/verifications', { params }),
  verification: (id) => get(`/admin/verifications/${id}`),
  approveVerification: (id, levelGranted) =>
    post(`/admin/verifications/${id}/approve`, { level_granted: levelGranted }),
  rejectVerification: (id, reason) =>
    post(`/admin/verifications/${id}/reject`, { rejection_reason: reason }),
  platformReport: (params = {}) => get('/admin/reports/platform', { params }),
  categories: () => get('/admin/categories'),
  disableCategory: (id) => del(`/admin/categories/${id}`),
  moveCategory: (id, parentId) =>
    post(`/admin/categories/${id}/move`, { parent_id: parentId }),
  settings: () => get('/admin/settings'),
  putSetting: (key, value) => put(`/admin/settings/${key}`, { value }),
  featureFlags: () => get('/admin/feature-flags'),
  putFeatureFlag: (key, payload) => put(`/admin/feature-flags/${key}`, payload),
  localization: () => get('/admin/localization-strings'),
  putLocalization: (key, payload) => put(`/admin/localization-strings/${key}`, payload),
};

export const userService = {
  list: (params = {}) => get('/admin/users', { params }),
  create: (payload) => post('/admin/users', payload),
  get: (id) => get(`/admin/users/${id}`),
  roles: () => get('/admin/users/roles'),
  permissions: () => get('/admin/users/permissions'),
  suspend: (id, reason) => post(`/admin/users/${id}/suspend`, { reason }),
  unsuspend: (id) => post(`/admin/users/${id}/unsuspend`),
  assignRole: (id, roleId) => post(`/admin/users/${id}/roles`, { role_id: roleId }),
  replaceRoles: (id, roleIds) => put(`/admin/users/${id}/roles`, { role_ids: roleIds }),
  revokeRole: (id, roleId) => del(`/admin/users/${id}/roles/${roleId}`),
};
