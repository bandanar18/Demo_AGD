import { create } from 'zustand';
import { api } from '@/lib/api/client';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  isRead: boolean;
  createdAt: Date;
  link?: string;
}

interface NotificationState {
  notifications: AppNotification[];
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  addNotification: (notif: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  loading: false,

  fetchNotifications: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      const { data } = await api.get<Array<{
        id: string;
        title: string;
        message: string;
        type: 'info' | 'success' | 'warning' | 'error';
        link?: string;
        createdAt: string;
      }>>('/notifications');
      const mapped: AppNotification[] = data.map(n => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        link: n.link,
        isRead: false,
        createdAt: new Date(n.createdAt),
      }));
      // Preserve read state for notifications already in store
      const existing = get().notifications;
      const readIds = new Set(existing.filter(n => n.isRead).map(n => n.id));
      set({ notifications: mapped.map(n => ({ ...n, isRead: readIds.has(n.id) })) });
    } catch {
      // silently fail — keep existing notifications
    } finally {
      set({ loading: false });
    }
  },

  addNotification: (notif) => set((state) => ({
    notifications: [
      { ...notif, id: Math.random().toString(36).substr(2, 9), isRead: false, createdAt: new Date() },
      ...state.notifications,
    ],
  })),

  markAsRead: (id) => set((state) => ({
    notifications: state.notifications.map(n => n.id === id ? { ...n, isRead: true } : n),
  })),

  markAllAsRead: () => set((state) => ({
    notifications: state.notifications.map(n => ({ ...n, isRead: true })),
  })),

  clearNotifications: () => set({ notifications: [] }),
}));
