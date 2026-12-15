import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  ArrowBack as BackIcon,
  ChatBubbleOutline as ChatIcon,
  DeleteOutline as DeleteIcon,
  Done as DoneIcon,
  DoneAll as DoneAllIcon,
  EditOutlined as EditIcon,
  Refresh as RefreshIcon,
  Send as SendIcon,
  WifiOff as OfflineIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { communicationService } from '../../services/sbms';
import {
  connectChatSocket,
  emitChat,
  onChatEvent,
} from '../../services/socket';
import {
  conversationTitle,
  formatChatTime,
  initials,
  isMuted,
  mergeMessages,
} from '../../utils/chat';

const PAGE_SIZE = 30;

const MessagesChat = ({ embedded = false }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const user = useSelector((state) => state.auth.user);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get('conversation');

  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState({});
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');

  const bottomRef = useRef(null);
  const scrollRef = useRef(null);
  const readTimerRef = useRef(null);
  const typingTimersRef = useRef({});
  const typingSentRef = useRef(0);
  const stopTypingRef = useRef(null);
  const conversationIdsRef = useRef(new Set());

  const loadConversations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setConversationsLoading(true);
    try {
      const result = await communicationService.conversations();
      const list = Array.isArray(result) ? result : [];
      conversationIdsRef.current = new Set(list.map((item) => item.id));
      setConversations(list);
    } catch (err) {
      if (!silent) setError(err.message || 'Unable to load conversations');
    } finally {
      if (!silent) setConversationsLoading(false);
    }
  }, []);

  const markRead = useCallback(async (conversationId) => {
    if (!conversationId) return;
    try {
      await communicationService.markRead(conversationId);
      setConversations((prev) =>
        prev.map((item) =>
          item.id === conversationId
            ? { ...item, unread_count: 0, last_read_at: new Date().toISOString() }
            : item,
        ),
      );
    } catch {
      // Read receipts are best-effort; the thread still renders.
    }
  }, []);

  const scheduleRead = useCallback(
    (conversationId) => {
      if (!conversationId) return;
      if (readTimerRef.current) window.clearTimeout(readTimerRef.current);
      readTimerRef.current = window.setTimeout(() => {
        if (document.visibilityState === 'visible') markRead(conversationId);
      }, 250);
    },
    [markRead],
  );

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Open a conversation: join its room, load the newest page, mark it read.
  useEffect(() => {
    if (!activeId) {
      setConversation(null);
      setMessages([]);
      setHasMore(false);
      return undefined;
    }

    let active = true;
    setThreadLoading(true);
    setError('');
    Promise.all([
      communicationService.conversation(activeId),
      communicationService.messages(activeId, { limit: PAGE_SIZE }),
    ])
      .then(([detail, page]) => {
        if (!active) return;
        setConversation(detail);
        setMessages(mergeMessages([], page?.items || []));
        setHasMore(Boolean(page?.has_more));
        setConversations((prev) =>
          prev.some((item) => item.id === detail.id) ? prev : [detail, ...prev],
        );
        conversationIdsRef.current.add(detail.id);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load the conversation');
      })
      .finally(() => {
        if (active) setThreadLoading(false);
      });

    const socket = connectChatSocket();
    socket?.emit('conversation:join', { conversation_id: activeId });
    markRead(activeId);

    return () => {
      active = false;
      socket?.emit('conversation:leave', { conversation_id: activeId });
      if (readTimerRef.current) window.clearTimeout(readTimerRef.current);
    };
  }, [activeId, markRead]);

  useEffect(() => {
    if (!threadLoading && activeId) {
      window.requestAnimationFrame(() => bottomRef.current?.scrollIntoView());
    }
  }, [activeId, threadLoading]);

  // Realtime subscription. Re-bound when the active conversation changes so
  // handlers always see the right id; the connection itself is shared.
  useEffect(() => {
    const offConnect = onChatEvent('connect', () => {
      setConnected(true);
      loadConversations({ silent: true });
      if (activeId) {
        communicationService
          .messages(activeId, { limit: PAGE_SIZE })
          .then((page) => {
            setMessages((prev) => mergeMessages(prev, page?.items || []));
          })
          .catch(() => {});
      }
    });
    const offDisconnect = onChatEvent('disconnect', () => setConnected(false));

    const offNew = onChatEvent('message:new', (message) => {
      if (!message?.conversation_id) return;
      if (message.conversation_id === activeId) {
        setMessages((prev) => mergeMessages(prev, [message]));
        if (
          document.visibilityState === 'visible' &&
          message.sender_id !== user?.id
        ) {
          scheduleRead(activeId);
        }
      }

      if (!conversationIdsRef.current.has(message.conversation_id)) {
        // A conversation created after the list loaded (e.g. from a booking).
        loadConversations({ silent: true });
        return;
      }

      setConversations((prev) => {
        const index = prev.findIndex((item) => item.id === message.conversation_id);
        if (index === -1) return prev;
        const current = prev[index];
        const isMine = message.sender_id === user?.id;
        const isOpen = message.conversation_id === activeId;
        const unread =
          isMine || (isOpen && document.visibilityState === 'visible')
            ? 0
            : Number(current.unread_count || 0) + 1;
        const updated = {
          ...current,
          unread_count: unread,
          last_message_id: message.id,
          last_message_preview: message.content || 'Attachment',
          last_message_at: message.created_at,
        };
        return [updated, ...prev.filter((item) => item.id !== current.id)];
      });

      if (
        message.conversation_id === activeId &&
        scrollRef.current &&
        scrollRef.current.scrollHeight -
          scrollRef.current.scrollTop -
          scrollRef.current.clientHeight <
          200
      ) {
        window.requestAnimationFrame(() => bottomRef.current?.scrollIntoView());
      }
    });

    const offUpdated = onChatEvent('message:updated', (message) => {
      if (!message?.id) return;
      setMessages((prev) =>
        prev.map((item) => (item.id === message.id ? { ...item, ...message } : item)),
      );
      setConversations((prev) =>
        prev.map((item) =>
          item.last_message_id === message.id
            ? { ...item, last_message_preview: message.content }
            : item,
        ),
      );
    });

    const offDeleted = onChatEvent('message:deleted', (payload) => {
      if (!payload?.id) return;
      setMessages((prev) =>
        prev.map((item) =>
          item.id === payload.id
            ? { ...item, deleted: true, content: null, media_url: null }
            : item,
        ),
      );
      setConversations((prev) =>
        prev.map((item) =>
          item.last_message_id === payload.id
            ? { ...item, last_message_preview: 'Message deleted' }
            : item,
        ),
      );
    });

    const offRead = onChatEvent('conversation:read', (payload) => {
      if (!payload?.conversation_id) return;
      setConversation((prev) => {
        if (!prev || prev.id !== payload.conversation_id) return prev;
        return {
          ...prev,
          participants: (prev.participants || []).map((participant) =>
            participant.user_id === payload.user_id
              ? { ...participant, last_read_at: payload.last_read_at }
              : participant,
          ),
        };
      });
      setConversations((prev) =>
        prev.map((item) =>
          item.id === payload.conversation_id
            ? {
                ...item,
                participants: (item.participants || []).map((participant) =>
                  participant.user_id === payload.user_id
                    ? { ...participant, last_read_at: payload.last_read_at }
                    : participant,
                ),
                ...(payload.user_id === user?.id ? { unread_count: 0 } : {}),
              }
            : item,
        ),
      );
    });

    const offTyping = onChatEvent('typing', (payload) => {
      if (payload?.conversation_id !== activeId) return;
      const name =
        conversation?.participants?.find(
          (participant) => participant.user_id === payload.user_id,
        )?.full_name || 'Someone';
      setTyping((prev) => ({
        ...prev,
        [payload.user_id]: payload.is_typing ? name : '',
      }));
      if (typingTimersRef.current[payload.user_id]) {
        window.clearTimeout(typingTimersRef.current[payload.user_id]);
      }
      if (payload.is_typing) {
        typingTimersRef.current[payload.user_id] = window.setTimeout(() => {
          setTyping((prev) => ({ ...prev, [payload.user_id]: '' }));
        }, 4000);
      }
    });

    const socket = connectChatSocket();
    setConnected(Boolean(socket?.connected));

    return () => {
      offConnect();
      offDisconnect();
      offNew();
      offUpdated();
      offDeleted();
      offRead();
      offTyping();
    };
  }, [
    activeId,
    conversation?.participants,
    loadConversations,
    scheduleRead,
    user?.id,
  ]);

  useEffect(() => {
    const timers = typingTimersRef.current;
    return () => {
      Object.values(timers).forEach((timer) => window.clearTimeout(timer));
      if (readTimerRef.current) window.clearTimeout(readTimerRef.current);
    };
  }, []);

  const otherLastReadAt = useMemo(() => {
    const times = (conversation?.participants || [])
      .filter((participant) => participant.user_id !== user?.id)
      .map((participant) => participant.last_read_at)
      .filter(Boolean)
      .map((value) => new Date(value).getTime());
    return times.length ? Math.max(...times) : 0;
  }, [conversation?.participants, user?.id]);

  const typingNames = Object.values(typing).filter(Boolean);

  const selectConversation = (id) => {
    setSearchParams(id ? { conversation: id } : {});
  };

  const refreshThread = useCallback(async () => {
    if (!activeId) return;
    try {
      const page = await communicationService.messages(activeId, {
        limit: PAGE_SIZE,
      });
      setMessages((prev) => mergeMessages(prev, page?.items || []));
    } catch (err) {
      setError(err.message || 'Unable to refresh messages');
    }
  }, [activeId]);

  const loadOlder = async () => {
    if (!activeId || !messages.length || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await communicationService.messages(activeId, {
        before_id: messages[0].id,
        limit: PAGE_SIZE,
      });
      setMessages((prev) => mergeMessages(prev, page?.items || []));
      setHasMore(Boolean(page?.has_more));
    } catch (err) {
      setError(err.message || 'Unable to load earlier messages');
    } finally {
      setLoadingOlder(false);
    }
  };

  const stopTyping = useCallback(() => {
    if (stopTypingRef.current) {
      window.clearTimeout(stopTypingRef.current);
      stopTypingRef.current = null;
    }
    if (activeId) emitChat('typing', { conversation_id: activeId, is_typing: false });
  }, [activeId]);

  const onDraftChange = (value) => {
    setDraft(value);
    if (!activeId || !value.trim()) return;
    const now = Date.now();
    if (now - typingSentRef.current > 1500) {
      typingSentRef.current = now;
      emitChat('typing', { conversation_id: activeId, is_typing: true });
    }
    if (stopTypingRef.current) window.clearTimeout(stopTypingRef.current);
    stopTypingRef.current = window.setTimeout(() => {
      emitChat('typing', { conversation_id: activeId, is_typing: false });
    }, 2500);
  };

  const send = async () => {
    const content = draft.trim();
    if (!content || !activeId || sending) return;
    setSending(true);
    setError('');
    setDraft('');
    stopTyping();

    const clientId = crypto.randomUUID?.() || `c-${Date.now()}`;
    const optimistic = {
      id: `local-${clientId}`,
      client_id: clientId,
      conversation_id: activeId,
      sender_id: user?.id,
      content,
      created_at: new Date().toISOString(),
      pending: true,
    };
    setMessages((prev) => mergeMessages(prev, [optimistic]));
    window.requestAnimationFrame(() => bottomRef.current?.scrollIntoView());

    let response = await emitChat('message:send', {
      conversation_id: activeId,
      content,
      client_id: clientId,
    });
    let saved = response?.ok ? response.message : null;

    if (!saved && response?.error) {
      setMessages((prev) =>
        prev.filter((message) => message.client_id !== clientId),
      );
      setDraft(content);
      setError(response.error.message || 'Message could not be sent');
      setSending(false);
      return;
    }

    if (!saved) {
      try {
        saved = await communicationService.sendMessage(activeId, { content });
      } catch (err) {
        setMessages((prev) =>
          prev.filter((message) => message.client_id !== clientId),
        );
        setDraft(content);
        setError(err.message || 'Message could not be sent');
      }
    }

    if (saved) {
      const confirmed = { ...saved, client_id: saved.client_id || clientId };
      setMessages((prev) => mergeMessages(prev, [confirmed]));
      setConversations((prev) => {
        const index = prev.findIndex((item) => item.id === activeId);
        if (index === -1) return prev;
        const updated = {
          ...prev[index],
          last_message_id: confirmed.id,
          last_message_preview: confirmed.content || 'Attachment',
          last_message_at: confirmed.created_at,
          unread_count: 0,
        };
        return [updated, ...prev.filter((item) => item.id !== activeId)];
      });
    }
    setSending(false);
  };

  const saveEdit = async () => {
    if (!editing || !editText.trim()) return;
    const content = editText.trim();
    const target = editing;
    setEditing(null);
    let response = await emitChat('message:edit', {
      conversation_id: target.conversation_id,
      message_id: target.id,
      content,
    });
    let saved = response?.ok ? response.message : null;
    if (!saved && response?.error) {
      setError(response.error.message || 'Unable to edit the message');
      return;
    }
    if (!saved) {
      try {
        saved = await communicationService.editMessage(
          target.conversation_id,
          target.id,
          content,
        );
      } catch (err) {
        setError(err.message || 'Unable to edit the message');
        return;
      }
    }
    setMessages((prev) =>
      prev.map((item) => (item.id === target.id ? { ...item, ...saved } : item)),
    );
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    const target = deleting;
    setDeleting(null);
    let response = await emitChat('message:delete', {
      conversation_id: target.conversation_id,
      message_id: target.id,
    });
    if (!response?.ok && !response?.offline) {
      setError(response?.error?.message || 'Unable to delete the message');
      return;
    }
    if (!response?.ok) {
      try {
        await communicationService.deleteMessage(
          target.conversation_id,
          target.id,
        );
      } catch (err) {
        setError(err.message || 'Unable to delete the message');
        return;
      }
    }
    setMessages((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? { ...item, deleted: true, content: null, media_url: null }
          : item,
      ),
    );
  };

  return (
    <Box>
      {!embedded && (
        <PageTitle
          title="Messages"
          subtitle="Chat with clients and providers about your bookings."
          actions={
            !connected ? (
              <Chip
                icon={<OfflineIcon />}
                label="Reconnecting…"
                size="small"
                color="warning"
                variant="outlined"
              />
            ) : null
          }
        />
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Card
        sx={{
          display: 'flex',
          height: embedded
            ? { xs: 'calc(100vh - 290px)', md: 'calc(100vh - 270px)' }
            : { xs: 'calc(100vh - 230px)', md: 'calc(100vh - 210px)' },
          minHeight: 420,
          overflow: 'hidden',
        }}
      >
        {(!isMobile || !activeId) && (
          <Box
            sx={{
              width: { xs: '100%', md: 320 },
              borderRight: { md: 1 },
              borderColor: 'divider',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Typography variant="subtitle2" sx={{ px: 2, pt: 2, pb: 1 }}>
              Conversations
            </Typography>
            <Divider />
            {conversationsLoading ? (
              <LoadingSpinner message="Loading conversations…" />
            ) : conversations.length === 0 ? (
              <Box sx={{ p: 2 }}>
                <EmptyState
                  icon={<ChatIcon sx={{ fontSize: 44 }} />}
                  title="No conversations yet"
                  description="Open a booking and choose Message to start chatting."
                />
              </Box>
            ) : (
              <List sx={{ flex: 1, overflowY: 'auto', py: 0 }}>
                {conversations.map((item) => (
                  <ListItemButton
                    key={item.id}
                    selected={item.id === activeId}
                    onClick={() => selectConversation(item.id)}
                    alignItems="flex-start"
                  >
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: 'primary.main', fontSize: 14 }}>
                        {initials(conversationTitle(item, user?.id))}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primaryTypographyProps={{ noWrap: true }}
                      secondaryTypographyProps={{ noWrap: true }}
                      primary={
                        <Stack direction="row" justifyContent="space-between" spacing={1}>
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {conversationTitle(item, user?.id)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatChatTime(item.last_message_at || item.created_at)}
                          </Typography>
                        </Stack>
                      }
                      secondary={item.last_message_preview || 'No messages yet'}
                    />
                    {Number(item.unread_count || 0) > 0 && (
                      <Chip
                        size="small"
                        color="primary"
                        label={item.unread_count}
                        sx={{ ml: 1, height: 20 }}
                      />
                    )}
                  </ListItemButton>
                ))}
              </List>
            )}
          </Box>
        )}

        {(!isMobile || activeId) && (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            {!activeId ? (
              <Box sx={{ m: 'auto', p: 3, textAlign: 'center' }}>
                <ChatIcon sx={{ fontSize: 54, color: 'text.disabled' }} />
                <Typography variant="h6" sx={{ mt: 1 }}>
                  Select a conversation
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Messages update instantly while you are connected.
                </Typography>
              </Box>
            ) : (
              <>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={1}
                  sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
                >
                  {isMobile && (
                    <IconButton onClick={() => selectConversation(null)} size="small">
                      <BackIcon />
                    </IconButton>
                  )}
                  <Avatar sx={{ bgcolor: 'primary.main', width: 34, height: 34, fontSize: 13 }}>
                    {initials(conversationTitle(conversation, user?.id))}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" noWrap>
                      {conversationTitle(conversation, user?.id)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {typingNames.length
                        ? `${typingNames.join(', ')} typing…`
                        : conversation?.booking_id
                          ? `Booking ${String(conversation.booking_id).slice(0, 8)}`
                          : conversation?.type === 'support'
                            ? 'Support'
                            : 'Conversation'}
                    </Typography>
                  </Box>
                  <Box sx={{ flex: 1 }} />
                  {isMuted(conversation) && (
                    <Chip label="Muted" size="small" variant="outlined" />
                  )}
                  <Tooltip title="Refresh">
                    <IconButton size="small" onClick={refreshThread}>
                      <RefreshIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>

                {threadLoading ? (
                  <Box sx={{ m: 'auto' }}>
                    <CircularProgress size={28} />
                  </Box>
                ) : (
                  <Box
                    ref={scrollRef}
                    sx={{
                      flex: 1,
                      overflowY: 'auto',
                      px: { xs: 1.5, md: 3 },
                      py: 2,
                      bgcolor: 'action.hover',
                    }}
                  >
                    {hasMore && (
                      <Box sx={{ textAlign: 'center', mb: 2 }}>
                        <Button size="small" onClick={loadOlder} disabled={loadingOlder}>
                          {loadingOlder ? 'Loading…' : 'Load earlier messages'}
                        </Button>
                      </Box>
                    )}
                    {messages.length === 0 && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ textAlign: 'center', mt: 4 }}
                      >
                        No messages yet. Say hello.
                      </Typography>
                    )}
                    {messages.map((message, index) => {
                      const mine = message.sender_id === user?.id;
                      const sender =
                        conversation?.participants?.find(
                          (participant) => participant.user_id === message.sender_id,
                        )?.full_name || 'Participant';
                      const previous = messages[index - 1];
                      const showName =
                        !mine && previous?.sender_id !== message.sender_id;
                      const messageTime = new Date(message.created_at).getTime();
                      const read =
                        otherLastReadAt >= messageTime && otherLastReadAt > 0;
                      return (
                        <Box
                          key={message.id}
                          sx={{
                            display: 'flex',
                            justifyContent: mine ? 'flex-end' : 'flex-start',
                            mb: 1,
                          }}
                        >
                          <Box
                            sx={{
                              maxWidth: { xs: '86%', md: '70%' },
                              px: 1.75,
                              py: 1,
                              borderRadius: 2,
                              bgcolor: mine ? 'primary.main' : 'background.paper',
                              color: mine ? 'primary.contrastText' : 'text.primary',
                              boxShadow: 1,
                              opacity: message.pending ? 0.7 : 1,
                            }}
                          >
                            {showName && (
                              <Typography
                                variant="caption"
                                fontWeight={700}
                                sx={{ display: 'block', mb: 0.25 }}
                              >
                                {sender}
                              </Typography>
                            )}
                            {message.deleted ? (
                              <Typography variant="body2" fontStyle="italic" sx={{ opacity: 0.7 }}>
                                Message deleted
                              </Typography>
                            ) : (
                              <>
                                {message.media_url && (
                                  <Box
                                    component="img"
                                    src={message.media_url}
                                    alt="Attachment"
                                    sx={{
                                      display: 'block',
                                      maxWidth: '100%',
                                      maxHeight: 260,
                                      borderRadius: 1,
                                      mb: message.content ? 1 : 0,
                                    }}
                                  />
                                )}
                                {message.content && (
                                  <Typography
                                    variant="body2"
                                    sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                                  >
                                    {message.content}
                                  </Typography>
                                )}
                              </>
                            )}
                            <Stack
                              direction="row"
                              spacing={0.5}
                              alignItems="center"
                              justifyContent="flex-end"
                              sx={{ mt: 0.5 }}
                            >
                              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                                {formatChatTime(message.created_at)}
                                {message.edited_at ? ' · edited' : ''}
                              </Typography>
                              {mine && !message.deleted && (
                                read ? (
                                  <DoneAllIcon sx={{ fontSize: 14, opacity: 0.85 }} />
                                ) : (
                                  <DoneIcon sx={{ fontSize: 14, opacity: 0.7 }} />
                                )
                              )}
                            </Stack>
                          </Box>
                          {mine && !message.deleted && !message.pending && (
                            <Stack direction="row" sx={{ ml: 0.5 }}>
                              <Tooltip title="Edit">
                                <IconButton
                                  size="small"
                                  onClick={() => {
                                    setEditing(message);
                                    setEditText(message.content || '');
                                  }}
                                >
                                  <EditIcon sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete">
                                <IconButton size="small" onClick={() => setDeleting(message)}>
                                  <DeleteIcon sx={{ fontSize: 16 }} />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          )}
                        </Box>
                      );
                    })}
                    <div ref={bottomRef} />
                  </Box>
                )}

                <Divider />
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="flex-end"
                  sx={{ p: 1.5 }}
                >
                  <TextField
                    fullWidth
                    multiline
                    maxRows={5}
                    size="small"
                    placeholder="Write a message…"
                    value={draft}
                    onChange={(event) => onDraftChange(event.target.value)}
                    onBlur={stopTyping}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        send();
                      }
                    }}
                  />
                  <Button
                    variant="contained"
                    onClick={send}
                    disabled={!draft.trim() || sending}
                    sx={{ minWidth: 48, height: 40 }}
                  >
                    <SendIcon fontSize="small" />
                  </Button>
                </Stack>
              </>
            )}
          </Box>
        )}
      </Card>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>Edit message</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={2}
            maxRows={6}
            value={editText}
            onChange={(event) => setEditText(event.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Cancel</Button>
          <Button variant="contained" onClick={saveEdit} disabled={!editText.trim()}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
        <DialogTitle>Delete message?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The message will be removed for everyone in this conversation.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleting(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MessagesChat;
