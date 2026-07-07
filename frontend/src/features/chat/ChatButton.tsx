import { useState } from 'react';
import { ChatPanel } from './ChatPanel';
import { useQuotationRoom } from './chat.hooks';

interface Props {
  quotationId: number;
  quotationRef?: string;
}

export function ChatButton({ quotationId, quotationRef }: Props) {
  const [open, setOpen] = useState(false);
  const { data } = useQuotationRoom(quotationId);
  const unread = data?.unread ?? 0;

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((v) => !v)}
        title="Chat en vivo con el agente"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: '50%',
          background: 'var(--dp-navy)',
          border: 'none',
          boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          transition: 'transform 0.15s',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.1)'; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 26, color: '#fff' }}>
          {open ? 'close' : 'chat'}
        </span>
        {!open && unread > 0 && (
          <span style={{
            position: 'absolute', top: 4, right: 4,
            width: 18, height: 18, borderRadius: '50%',
            background: 'var(--dp-orange)', color: '#fff',
            fontSize: 10, fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div style={{
          position: 'fixed',
          bottom: 90, right: 24,
          width: 360, height: 520,
          zIndex: 1000,
          borderRadius: 12,
          overflow: 'hidden',
          boxShadow: '0 8px 40px rgba(0,0,0,0.2)',
        }}>
          <ChatPanel
            quotationId={quotationId}
            quotationRef={quotationRef}
            onClose={() => setOpen(false)}
          />
        </div>
      )}
    </>
  );
}
