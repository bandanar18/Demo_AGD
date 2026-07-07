import { useEffect, useRef, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { chatApi, ChatMessageData } from './chat.api';
import { getChatSocket } from './chat.socket';
import { useAuthStore } from '@/lib/auth/auth.store';

export function useQuotationRoom(quotationId: number | null) {
  return useQuery({
    queryKey: ['chat', 'room', quotationId],
    queryFn: () => chatApi.getQuotationRoom(quotationId!),
    enabled: !!quotationId,
    staleTime: 30_000,
  });
}

export function useChatSocket(quotationId: number | null) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user        = useAuthStore((s) => s.user);

  const [messages, setMessages]       = useState<ChatMessageData[]>([]);
  const [connected, setConnected]     = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore]         = useState(true);

  const socketRef = useRef<ReturnType<typeof getChatSocket> | null>(null);

  // JWT 'sub' is a string; backend returns senderId as number — normalise both to number
  const myUserId = user
    ? Number((user as any).sub ?? (user as any).id ?? 0)
    : 0;

  useEffect(() => {
    if (!quotationId || !accessToken) return;

    const sock = getChatSocket(accessToken);
    socketRef.current = sock;

    const onConnect = () => {
      setConnected(true);
      setConnectionError(null);
      sock.emit('join_room', { quotationId });
    };

    const onDisconnect = () => setConnected(false);
    const onConnectError = (err: Error) => {
      setConnected(false);
      setConnectionError(err.message || 'No se pudo conectar al chat.');
    };

    const onHistory = (data: { messages: ChatMessageData[] }) => {
      setMessages(data.messages);
    };

    const mergeIncoming = (incoming: ChatMessageData) => {
      setMessages((prev) => {
        // Already present (same persisted id or uuid) → ignore the duplicate echo.
        if (prev.some((msg) => msg.id === incoming.id || msg.uuid === incoming.uuid)) return prev;
        // Drop the matching optimistic placeholder (negative id, same content) once.
        let replaced = false;
        const next = prev.filter((msg) => {
          if (!replaced && msg.id < 0 && msg.content === incoming.content) {
            replaced = true;
            return false;
          }
          return true;
        });
        return [...next, incoming];
      });
    };

    const onNewMessage = (data: { message: ChatMessageData; quotationId: number }) => {
      if (data.quotationId !== quotationId) return;
      mergeIncoming(data.message);
    };

    const onMessageSent = (data: { message: ChatMessageData; quotationId: number }) => {
      if (data.quotationId !== quotationId) return;
      mergeIncoming(data.message);
    };

    const onOlderMessages = (data: { messages: ChatMessageData[] }) => {
      setMessages((prev) => [...data.messages, ...prev]);
      setHasMore(data.messages.length >= 40);
      setLoadingMore(false);
    };

    const onChatError = (data: { message?: string }) => {
      setSendError(data.message ?? 'No se pudo enviar el mensaje.');
    };

    const onMessagesRead = (data: { byUserId: number }) => {
      // The other party read the thread → mark my messages as read.
      setMessages((prev) => prev.map((msg) =>
        Number(msg.senderId) !== Number(data.byUserId) && !msg.readAt
          ? { ...msg, readAt: new Date().toISOString() }
          : msg,
      ));
    };

    sock.on('connect',        onConnect);
    sock.on('connect_error',  onConnectError);
    sock.on('disconnect',     onDisconnect);
    sock.on('room_history',   onHistory);
    sock.on('new_message',    onNewMessage);
    sock.on('message_sent',   onMessageSent);
    sock.on('older_messages', onOlderMessages);
    sock.on('chat_error',     onChatError);
    sock.on('messages_read',  onMessagesRead);

    if (sock.connected) onConnect();

    return () => {
      sock.off('connect',        onConnect);
      sock.off('connect_error',  onConnectError);
      sock.off('disconnect',     onDisconnect);
      sock.off('room_history',   onHistory);
      sock.off('new_message',    onNewMessage);
      sock.off('message_sent',   onMessageSent);
      sock.off('older_messages', onOlderMessages);
      sock.off('chat_error',     onChatError);
      sock.off('messages_read',  onMessagesRead);
    };
  }, [quotationId, accessToken]);

  const sendMessage = useCallback((content: string) => {
    if (!socketRef.current || !quotationId) return;
    if (!socketRef.current.connected) {
      setSendError('Sin conexión con el chat. Reintentando…');
      return;
    }
    setSendError(null);
    const now = new Date().toISOString();
    setMessages((prev) => [
      ...prev,
      {
        id: -Date.now(),
        uuid: `local-${Date.now()}`,
        senderId: myUserId,
        senderName: 'Tú',
        senderLogin: '',
        content,
        readAt: null,
        createdAt: now,
      },
    ]);
    socketRef.current.emit('send_message', { quotationId, content });
  }, [quotationId, myUserId]);

  const markRead = useCallback(() => {
    if (!socketRef.current || !quotationId) return;
    socketRef.current.emit('mark_read', { quotationId });
  }, [quotationId]);

  const loadMore = useCallback(() => {
    if (!socketRef.current || !quotationId || messages.length === 0 || loadingMore) return;
    setLoadingMore(true);
    socketRef.current.emit('load_more', { quotationId, beforeId: messages[0].id });
  }, [quotationId, messages, loadingMore]);

  return { messages, connected, connectionError, sendError, myUserId, sendMessage, markRead, loadMore, loadingMore, hasMore };
}
