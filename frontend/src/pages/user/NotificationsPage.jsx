import { useState, useEffect } from 'react';
import { Bell, CheckCheck, Clock, ShieldCheck, FileText, User } from 'lucide-react';
import { notificationsAPI } from '../../api';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notificationMsg, setNotificationMsg] = useState({ type: '', message: '' });

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const { data } = await notificationsAPI.getNotifications({ limit: 50 });
      setNotifications(data.notifications || []);
    } catch (err) {
      setNotificationMsg({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load notifications.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAll = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setNotificationMsg({ type: 'success', message: 'All notifications marked as read.' });
    } catch (err) {
      setNotificationMsg({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update notifications.',
      });
    }
  };

  const handleMarkSingle = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'user_assigned':
        return <User className="w-5 h-5 text-purple-600" />;
      case 'document_approved':
        return <ShieldCheck className="w-5 h-5 text-emerald-600" />;
      case 'document_rejected':
        return <FileText className="w-5 h-5 text-red-600" />;
      default:
        return <Bell className="w-5 h-5 text-blue-600" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-blue-600" />
            Notifications
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Important updates about your assigned administrator and documents.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAll}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold shadow-xs transition"
          >
            <CheckCheck className="w-4 h-4 text-blue-600" />
            Mark All as Read ({unreadCount})
          </button>
        )}
      </div>

      {notificationMsg.message && (
        <Alert
          type={notificationMsg.type}
          message={notificationMsg.message}
          onClick={() => setNotificationMsg({ type: '', message: '' })}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <Spinner size="md" color="blue" />
            <p className="mt-2 text-sm">Loading notifications...</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Bell className="w-12 h-12 mx-auto text-slate-300 mb-2 opacity-50" />
            <p className="font-semibold text-slate-700">No notifications</p>
            <p className="text-xs text-slate-400 mt-1">You are all caught up!</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && handleMarkSingle(n._id)}
              className={`p-5 flex items-start gap-4 hover:bg-slate-50/80 transition cursor-pointer ${
                !n.isRead ? 'bg-blue-50/30' : ''
              }`}
            >
              <div className="p-2.5 rounded-xl bg-slate-100 flex-shrink-0 mt-0.5">
                {getIcon(n.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-3">
                  <h3 className={`text-sm ${!n.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                    {n.title}
                  </h3>
                  <span className="text-xs text-slate-400 flex items-center gap-1 flex-shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(n.createdAt).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">{n.message}</p>
              </div>
              {!n.isRead && (
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 flex-shrink-0 mt-2" title="Unread" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;

