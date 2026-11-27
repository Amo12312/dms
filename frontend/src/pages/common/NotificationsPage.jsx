import { useState, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Clock,
  ShieldCheck,
  FileText,
  User,
  AlertCircle,
  Eye,
  Check,
  Filter,
  RefreshCw,
} from 'lucide-react';
import { notificationsAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import DocumentDetailsModal from './DocumentDetailsModal';

const formatTimeAgo = (dateString) => {
  if (!dateString) return '—';
  const now = new Date();
  const date = new Date(dateString);
  const diffInSec = Math.floor((now - date) / 1000);

  if (diffInSec < 60) return 'Just now';
  const diffInMin = Math.floor(diffInSec / 60);
  if (diffInMin < 60) return `${diffInMin} min${diffInMin > 1 ? 's' : ''} ago`;
  const diffInHours = Math.floor(diffInMin / 60);
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const NotificationsPage = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);
  const [inspectDocId, setInspectDocId] = useState(null);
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

  const handleMarkSingle = async (id, e) => {
    e?.stopPropagation();
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleItemClick = (n) => {
    if (!n.isRead) {
      handleMarkSingle(n._id);
    }
    if (n.relatedType === 'document' && n.relatedId) {
      setInspectDocId(n.relatedId);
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
      case 'document_submitted':
      case 'document_resubmitted':
        return <FileText className="w-5 h-5 text-amber-600" />;
      default:
        return <Bell className="w-5 h-5 text-blue-600" />;
    }
  };

  const filteredNotifications = filterUnreadOnly
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-800">Notification Center</h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-slate-500 text-sm mt-0.5">
            Real-time updates regarding document submissions, approval decisions, and assignments.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition shadow-2xs"
            title="Refresh notifications"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {unreadCount > 0 && (
            <button
              onClick={handleMarkAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-semibold shadow-2xs transition"
            >
              <CheckCheck className="w-4 h-4 text-blue-600" />
              Mark All as Read
            </button>
          )}
        </div>
      </div>

      {notificationMsg.message && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center justify-between ${
            notificationMsg.type === 'error'
              ? 'bg-red-50 text-red-700 border border-red-200'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <span>{notificationMsg.message}</span>
          <button
            onClick={() => setNotificationMsg({ type: '', message: '' })}
            className="text-xs font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px">
        <button
          onClick={() => setFilterUnreadOnly(false)}
          className={`px-4 py-2.5 text-xs font-bold transition rounded-t-xl border-b-2 -mb-px flex items-center gap-2 ${
            !filterUnreadOnly
              ? 'border-blue-600 text-blue-600 bg-blue-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          All Notifications ({notifications.length})
        </button>

        <button
          onClick={() => setFilterUnreadOnly(true)}
          className={`px-4 py-2.5 text-xs font-bold transition rounded-t-xl border-b-2 -mb-px flex items-center gap-2 ${
            filterUnreadOnly
              ? 'border-blue-600 text-blue-600 bg-blue-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Unread Only ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm">Loading notification feed...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Bell className="w-6 h-6" />
            </div>
            <p className="font-bold text-slate-800 text-base">
              {filterUnreadOnly ? 'No Unread Notifications' : 'No Notifications Yet'}
            </p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {filterUnreadOnly
                ? 'You have reviewed all your pending alerts.'
                : 'When document reviews, status updates, or user assignments occur, you will be alerted here.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredNotifications.map((n) => (
              <div
                key={n._id}
                onClick={() => handleItemClick(n)}
                className={`p-4 md:p-5 flex items-start gap-4 transition cursor-pointer group ${
                  !n.isRead ? 'bg-blue-50/40 hover:bg-blue-50/70' : 'hover:bg-slate-50/70'
                }`}
              >
                <div
                  className={`p-2.5 rounded-xl flex-shrink-0 mt-0.5 ${
                    !n.isRead ? 'bg-white shadow-xs border border-blue-100' : 'bg-slate-100'
                  }`}
                >
                  {getIcon(n.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`text-sm ${
                        !n.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
                      }`}
                    >
                      {n.title}
                    </p>
                    <span className="text-xs text-slate-400 flex items-center gap-1 flex-shrink-0">
                      <Clock className="w-3 h-3" />
                      {formatTimeAgo(n.createdAt)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>

                  <div className="flex items-center gap-3 mt-2.5">
                    {n.relatedType === 'document' && n.relatedId && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 group-hover:underline">
                        <Eye className="w-3 h-3" />
                        Click to view document
                      </span>
                    )}

                    {!n.isRead && (
                      <button
                        onClick={(e) => handleMarkSingle(n._id, e)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition"
                      >
                        <Check className="w-3 h-3" />
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>

                {!n.isRead && (
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 flex-shrink-0 mt-2" />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Document Details Modal for Deep Linking */}
      {inspectDocId && (
        <DocumentDetailsModal
          documentId={inspectDocId}
          isOpen={Boolean(inspectDocId)}
          onClose={() => setInspectDocId(null)}
          currentUser={user}
        />
      )}
    </div>
  );
};

export default NotificationsPage;

