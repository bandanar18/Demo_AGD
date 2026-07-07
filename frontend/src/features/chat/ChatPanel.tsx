import { useEffect, useRef, useState, KeyboardEvent } from 'react';
import { useChatSocket } from './chat.hooks';
import type { ChatMessageData } from './chat.api';

interface Props {
  quotationId: number;
  quotationRef?: string;
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  emptyText?: string;
}

function formatTime(iso: string) {
  const d   = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  return isToday
    ? d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' }) +
      ' ' + d.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
}

function MessageBubble({ msg, isOwn }: { msg: ChatMessageData; isOwn: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: isOwn ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
      {!isOwn && (
        <span style={{ fontSize: 11, color: 'var(--dp-muted)', marginBottom: 2, paddingLeft: 4 }}>
          {msg.senderName}
        </span>
      )}
      <div style={{
        maxWidth: '78%',
        background: isOwn ? 'var(--dp-navy)' : 'var(--dp-surface)',
        color: isOwn ? '#fff' : 'var(--dp-text)',
        borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
        padding: '10px 14px',
        fontSize: 14,
        lineHeight: 1.5,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        wordBreak: 'break-word',
        whiteSpace: 'pre-wrap',
      }}>
        {msg.content}
      </div>
      <span style={{ fontSize: 10, color: 'var(--dp-muted)', marginTop: 2, paddingRight: 4, paddingLeft: 4 }}>
        {formatTime(msg.createdAt)}
        {isOwn && msg.readAt && (
          <span style={{ marginLeft: 4, color: 'var(--dp-orange)' }} title="Leído">
            <span className="material-symbols-outlined" style={{ fontSize: 12, verticalAlign: 'middle' }}>done_all</span>
          </span>
        )}
      </span>
    </div>
  );
}

export function ChatPanel({
  quotationId,
  quotationRef,
  onClose,
  title = 'Chat en Vivo',
  subtitle,
  emptyText = 'Sin mensajes aún',
}: Props) {
  const { messages, connected, connectionError, sendError, myUserId, sendMessage, markRead, loadMore, loadingMore, hasMore } =
    useChatSocket(quotationId);

  const [text, setText] = useState('');
  const bottomRef  = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    if (connected && messages.length > 0) markRead();
  }, [connected, messages.length]);

  const handleSend = () => {
    const t = text.trim();
    if (!t) return;
    sendMessage(t);
    setText('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#fff', borderRadius: 12, overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ background: 'var(--dp-navy)', color: '#fff', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <span className="material-symbols-outlined" style={{ fontSize: 22 }}>chat</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
          <div style={{ fontSize: 11, opacity: 0.7 }}>{subtitle ?? (quotationRef ? `Cotización ${quotationRef}` : '')}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, opacity: 0.85 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? '#4ade80' : '#f87171', display: 'inline-block' }} />
          {connected ? 'En línea' : 'Conectando…'}
        </div>
        {onClose && (
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', opacity: 0.7, padding: 4 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 20 }}>close</span>
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}
        onScroll={(e) => {
          if ((e.target as HTMLDivElement).scrollTop < 40 && hasMore && !loadingMore) loadMore();
        }}
      >
        {hasMore && (
          <div style={{ textAlign: 'center', marginBottom: 8 }}>
            <button onClick={loadMore} disabled={loadingMore}
              style={{ background: 'none', border: 'none', color: 'var(--dp-orange)', fontSize: 12, cursor: 'pointer', opacity: loadingMore ? 0.5 : 1 }}>
              {loadingMore ? 'Cargando…' : 'Ver mensajes anteriores'}
            </button>
          </div>
        )}

        {messages.length === 0 && connected && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--dp-muted)', gap: 8 }}>
            <span className="material-symbols-outlined" style={{ fontSize: 40, opacity: 0.3 }}>chat_bubble_outline</span>
            <p style={{ margin: 0, fontSize: 13, textAlign: 'center' }}>{emptyText}</p>
          </div>
        )}

        {!connected && messages.length === 0 && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--dp-muted)', gap: 8 }}>
            <div className="dp-loading-spinner" style={{ width: 28, height: 28 }} />
            <p style={{ margin: 0, fontSize: 13 }}>{connectionError ? `Chat no conectado: ${connectionError}` : 'Conectando al chat…'}</p>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg.uuid} msg={msg} isOwn={Number(msg.senderId) === Number(myUserId) && myUserId !== 0} />
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      {sendError && (
        <div style={{ padding: '8px 12px', borderTop: '1px solid var(--dp-border)', color: 'var(--dp-error)', fontSize: 12, background: 'var(--dp-error-bg)' }}>
          {sendError}
        </div>
      )}
      <div style={{ padding: '10px 12px', borderTop: '1px solid var(--dp-border)', display: 'flex', gap: 8, alignItems: 'flex-end', flexShrink: 0, background: 'var(--dp-surface)' }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Escribe… (Enter para enviar)"
          disabled={!connected}
          rows={1}
          style={{
            flex: 1, resize: 'none', borderRadius: 20, border: '1px solid var(--dp-border)',
            padding: '8px 14px', fontSize: 14, outline: 'none', fontFamily: 'inherit',
            minHeight: 38, maxHeight: 100, lineHeight: 1.5, background: '#fff',
            color: 'var(--dp-text)', overflowY: 'auto',
          }}
          onInput={(e) => {
            const el = e.target as HTMLTextAreaElement;
            el.style.height = 'auto';
            el.style.height = Math.min(el.scrollHeight, 100) + 'px';
          }}
        />
        <button
          onClick={handleSend}
          disabled={!connected || !text.trim()}
          style={{
            width: 38, height: 38, borderRadius: '50%',
            background: text.trim() && connected ? 'var(--dp-navy)' : 'var(--dp-border)',
            border: 'none', cursor: text.trim() && connected ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            transition: 'background 0.15s',
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18, color: '#fff' }}>send</span>
        </button>
      </div>
    </div>
  );
}
