import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotificationStore } from '../notification.store';

const TYPE_ICON: Record<string, string> = {
  info:    'info',
  success: 'check_circle',
  warning: 'warning',
  error:   'error',
};

const TYPE_COLOR: Record<string, string> = {
  info:    '#3b82f6',
  success: 'var(--dp-success)',
  warning: 'var(--dp-warning)',
  error:   'var(--dp-error)',
};

export function NotificationDropdown() {
  const { notifications, markAsRead, markAllAsRead, fetchNotifications } = useNotificationStore();
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const [isOpen, setIsOpen]   = useState(false);
  const dropdownRef           = useRef<HTMLDivElement>(null);
  const navigate              = useNavigate();

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60_000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => { if (isOpen) fetchNotifications(); }, [isOpen, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (id: string, link?: string) => {
    markAsRead(id);
    setIsOpen(false);
    if (link) navigate(link);
  };

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{ background: '#fff', border: '1px solid var(--dp-border)', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}
      >
        <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--dp-navy)' }}>notifications</span>
        {unreadCount > 0 && (
          <span style={{ position: 'absolute', top: -3, right: -3, background: 'var(--dp-error)', color: '#fff', fontSize: 10, fontWeight: 800, width: 16, height: 16, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 8, width: 340, background: '#fff', border: '1px solid var(--dp-border)', borderRadius: 14, boxShadow: '0 10px 32px rgba(0,35,111,0.12)', zIndex: 100, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--dp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--dp-surface)' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--dp-navy)' }}>Notificaciones</span>
            {unreadCount > 0 && (
              <button type="button" onClick={markAllAsRead}
                style={{ background: 'transparent', border: 'none', color: 'var(--dp-navy)', fontSize: 11, cursor: 'pointer', fontWeight: 600 }}>
                Marcar todas como leídas
              </button>
            )}
          </div>

          <div style={{ maxHeight: 400, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center', color: 'var(--dp-muted)', fontSize: 13 }}>No tienes notificaciones.</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id}
                  style={{ padding: '12px 16px', borderBottom: '1px solid var(--dp-border)', display: 'flex', gap: 12, cursor: 'pointer', transition: 'background 0.15s', alignItems: 'flex-start', background: n.isRead ? '#fff' : 'rgba(0,35,111,0.03)' }}
                  onClick={() => handleNotificationClick(n.id, n.link)}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16, marginTop: 2, color: TYPE_COLOR[n.type] ?? 'var(--dp-muted)', flexShrink: 0 }}>
                    {TYPE_ICON[n.type] ?? 'notifications'}
                  </span>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: n.isRead ? 'var(--dp-text)' : (TYPE_COLOR[n.type] ?? 'var(--dp-navy)') }}>
                      {n.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--dp-muted)', lineHeight: 1.4 }}>{n.message}</div>
                    <div style={{ fontSize: 10, color: 'var(--dp-muted)' }}>{new Date(n.createdAt).toLocaleString('es-VE')}</div>
                  </div>
                  {!n.isRead && (
                    <div style={{ width: 8, height: 8, borderRadius: '50%', marginTop: 6, flexShrink: 0, background: TYPE_COLOR[n.type] ?? 'var(--dp-navy)' }} />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
