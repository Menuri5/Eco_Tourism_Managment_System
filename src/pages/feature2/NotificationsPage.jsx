import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiOutlineBell,
  HiOutlineCheck,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineInformationCircle,
  HiOutlineTrash,
} from 'react-icons/hi2';
import { useNotifications } from '../../context/NotificationContext';

export default function NotificationsPage() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    markRead,
    markAllRead,
    removeNotification,
  } = useNotifications();

  const [filter, setFilter] = useState('all');
  const [markingReadId, setMarkingReadId] = useState(null);

  const filteredNotifications = notifications.filter((notification) =>
    filter === 'unread' ? !notification.is_read : true
  );

  const openNotification = async (notification) => {
    try {
      if (!notification.is_read) {
        await markRead(notification.id);
      }
      navigate(notification.link || '/notifications');
    } catch (error) {
      console.error('Open notification error:', error);
    }
  };

  const handleMarkRead = async (id) => {
    if (markingReadId !== null) return;

    setMarkingReadId(id);

    try {
      await markRead(id);
    } catch (error) {
      console.error('Mark notification as read error:', error);
    } finally {
      setMarkingReadId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      await removeNotification(id);
    } catch (error) {
      console.error('Delete notification error:', error);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'review':
      case 'success':
        return <HiOutlineCheckCircle className="text-green-600" size={24} />;
      case 'conservation':
      case 'alert':
      case 'warning':
        return <HiOutlineExclamationTriangle className="text-amber-600" size={24} />;
      case 'volunteer':
      case 'donation':
        return <HiOutlineBell className="text-eco-ocean" size={24} />;
      default:
        return <HiOutlineInformationCircle className="text-eco-ocean" size={24} />;
    }
  };

  const getBgColor = (notification) => {
    if (notification.is_read) return 'bg-white';

    if (notification.type === 'conservation') return 'bg-amber-50';
    if (notification.type === 'review') return 'bg-green-50';

    return 'bg-cyan-50';
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center">
            Notifications
            {unreadCount > 0 && (
              <span className="ml-3 bg-eco-ocean text-white text-sm px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="text-gray-600 mt-2">
            Stay updated on your reviews, campaign requests and conservation alerts.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-eco-ocean text-sm"
          >
            <option value="all">All Notifications</option>
            <option value="unread">Unread Only</option>
          </select>

          <button
            onClick={async () => {
              try {
                await markAllRead();
              } catch (error) {
                console.error('Mark all read error:', error);
              }
            }}
            disabled={unreadCount === 0}
            className="text-sm font-medium text-eco-ocean hover:text-cyan-800 flex items-center disabled:opacity-50"
          >
            <HiOutlineCheck className="mr-1" />
            Mark all read
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="bg-white p-12 rounded-xl border text-center text-gray-500">
            Loading notifications...
          </div>
        ) : filteredNotifications.length > 0 ? (
          filteredNotifications.map((notification) => (
            <div
              key={notification.id}
              className={`${getBgColor(notification)} border ${notification.is_read ? 'border-gray-200' : 'border-transparent'
                } p-5 rounded-xl shadow-sm flex items-start gap-4 transition-colors`}
            >
              <div className="flex-shrink-0 mt-1">
                {getIcon(notification.type)}
              </div>

              <div className="flex-grow min-w-0">
                <div className="flex justify-between items-start gap-3 mb-1">
                  <h3 className={`font-bold ${notification.is_read ? 'text-gray-700' : 'text-gray-900'
                    }`}>
                    {notification.title}
                  </h3>

                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {new Date(notification.created_at).toLocaleString()}
                  </span>
                </div>

                <p className={`text-sm ${notification.is_read ? 'text-gray-500' : 'text-gray-700'
                  }`}>
                  {notification.message}
                </p>

                <div className="flex items-center gap-4 mt-3">
                  <button
                    onClick={() => openNotification(notification)}
                    className="text-eco-ocean text-sm font-medium hover:underline"
                  >
                    View Details
                  </button>

                  {!notification.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(notification.id)}
                      disabled={markingReadId !== null}
                      className="text-sm font-medium text-gray-600 hover:text-eco-ocean flex items-center disabled:opacity-50"
                    >
                      <HiOutlineCheck className="mr-1" />
                      {markingReadId === notification.id
                        ? 'Marking...'
                        : 'Mark as read'}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDelete(notification.id)}
                title="Delete notification"
                aria-label="Delete notification"
                className="flex-shrink-0 text-gray-400 hover:text-red-600 p-1"
              >
                <HiOutlineTrash size={19} />
              </button>
            </div>
          ))
        ) : (
          <div className="bg-white p-12 rounded-xl border border-gray-200 text-center">
            <HiOutlineBell className="mx-auto text-gray-300 mb-4" size={48} />
            <p className="text-gray-600 font-medium">
              {filter === 'unread'
                ? 'You have no unread notifications.'
                : "You're all caught up."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
