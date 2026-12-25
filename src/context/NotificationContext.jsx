import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../api/api';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const refreshNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetchNotifications();
      setNotifications(response.data || []);
      setUnreadCount(response.unreadCount || 0);
    } catch (error) {
      console.error('Load notifications error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (authLoading) return;

    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    refreshNotifications();
  }, [user?.id, authLoading, refreshNotifications]);

  const markRead = async (id) => {
    const notification = notifications.find((item) => item.id === id);
    if (!notification || notification.is_read) return;

    await markNotificationRead(id);

    setNotifications((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, is_read: true } : item
      )
    );

    setUnreadCount((count) => Math.max(0, count - 1));
  };

  const markAllRead = async () => {
    await markAllNotificationsRead();

    setNotifications((previous) =>
      previous.map((item) => ({ ...item, is_read: true }))
    );

    setUnreadCount(0);
  };

  const removeNotification = async (id) => {
    const notification = notifications.find((item) => item.id === id);
    if (!notification) return;

    await deleteNotification(id);

    setNotifications((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (!notification.is_read) {
      setUnreadCount((count) => Math.max(0, count - 1));
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        refreshNotifications,
        markRead,
        markAllRead,
        removeNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error('useNotifications must be used inside NotificationProvider');
  }

  return context;
}
