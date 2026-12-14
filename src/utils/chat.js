/** Helpers shared by the chat UI. Pure functions so they are easy to reason about. */

export function mergeMessages(current, incoming) {
  const incomingList = (incoming || []).filter((message) => message?.id);
  const confirmedClientIds = new Set(
    incomingList.map((message) => message.client_id).filter(Boolean),
  );
  const byId = new Map();
  for (const message of current || []) {
    if (!message?.id) continue;
    // Drop an optimistic row once the server confirms the same client_id.
    if (
      message.pending &&
      message.client_id &&
      confirmedClientIds.has(message.client_id)
    ) {
      continue;
    }
    byId.set(message.id, { ...(byId.get(message.id) || {}), ...message });
  }
  for (const message of incomingList) {
    byId.set(message.id, { ...(byId.get(message.id) || {}), ...message });
  }
  return Array.from(byId.values()).sort((a, b) => {
    const at = new Date(a.created_at).getTime();
    const bt = new Date(b.created_at).getTime();
    if (at !== bt) return at - bt;
    return String(a.id).localeCompare(String(b.id));
  });
}

export function conversationTitle(conversation, currentUserId) {
  const others = (conversation?.participants || []).filter(
    (participant) => participant.user_id !== currentUserId,
  );
  if (others.length) {
    return others
      .map((participant) => participant.full_name || 'Participant')
      .join(', ');
  }
  switch (conversation?.type) {
    case 'support':
      return 'Support conversation';
    case 'broadcast':
      return 'Broadcast';
    default:
      return 'Booking conversation';
  }
}

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function formatChatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function isMuted(conversation) {
  const until = conversation?.muted_until;
  return Boolean(until) && new Date(until).getTime() > Date.now();
}
