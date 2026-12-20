import {
    createContext,
    useContext,
    useState,
    useEffect,
} from 'react';

import { useAuth } from './AuthContext';
import { notifications as initialNotifications } from '../data/notifications';

const NotificationContext = createContext(null);

// Read the saved notification IDs for the current user.
function getSavedReadIds(storageKey) {
    try {
        const saved = localStorage.getItem(storageKey);
        const parsed = saved ? JSON.parse(saved) : [];

        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function NotificationProvider({ children }) {
    const { user, isAuthenticated } = useAuth();

    const storageKey =
        isAuthenticated && user?.id && user?.role === 'tourist'
            ? `ecolanka_notifications_read_v1_${user.id}`
            : null;

    // Maintain separate read states for each user.
    const [readByUser, setReadByUser] = useState({});

    const savedReadIds = storageKey
        ? readByUser[storageKey]
        : undefined;

    const readIds = storageKey
        ? savedReadIds ?? getSavedReadIds(storageKey)
        : [];

    const notifications = storageKey
        ? initialNotifications.map((notification) => ({
            ...notification,
            read:
                notification.read ||
                readIds.includes(notification.id),
        }))
        : [];

    const unreadCount = notifications.filter(
        (notification) => !notification.read
    ).length;

    // Persist read status only for the current user.
    useEffect(() => {
        if (!storageKey || !savedReadIds) return;

        try {
            localStorage.setItem(
                storageKey,
                JSON.stringify(savedReadIds)
            );
        } catch (error) {
            console.warn(
                'Could not save notification read status:',
                error
            );
        }
    }, [storageKey, savedReadIds]);

    const markReadIds = (ids) => {
        if (!storageKey) return;

        setReadByUser((previous) => {
            const currentIds =
                previous[storageKey] ??
                getSavedReadIds(storageKey);

            return {
                ...previous,
                [storageKey]: [
                    ...new Set([...currentIds, ...ids]),
                ],
            };
        });
    };

    // Mark a single notification as read.
    const markAsRead = (id) => {
        markReadIds([id]);
    };

    // Mark every notification as read.
    const markAllRead = () => {
        markReadIds(
            initialNotifications.map(
                (notification) => notification.id
            )
        );
    };

    return (
        <NotificationContext.Provider
            value={{
                notifications,
                unreadCount,
                markAsRead,
                markAllRead,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotifications() {
    const context = useContext(NotificationContext);

    if (!context) {
        throw new Error(
            'useNotifications must be used within a NotificationProvider'
        );
    }

    return context;
}