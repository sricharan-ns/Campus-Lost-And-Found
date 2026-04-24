import { useState, useEffect } from 'react';
import { Bell, CheckCheck, Clock } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { cn } from '../components/ui/utils';
import { apiCall } from '../utils/api';
import { toast } from 'sonner';

export interface Notification {
  _id: string;
  message: string;
  createdAt: string;
  read: boolean;
  type?: string;
}

const typeIconMap: Record<string, string> = {
  item_reported: '📦',
  claim_submitted: '📋',
  claim_approved: '✅',
  claim_rejected: '❌',
  comment_added: '💬',
  general: '🔔',
};

export function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await apiCall('/notifications');
      setNotifications(data);
    } catch {
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const unreadNotifications = notifications.filter(n => !n.read);
  const readNotifications = notifications.filter(n => n.read);

  const markAsRead = async (id: string) => {
    try {
      await apiCall(`/notifications/${id}/read`, { method: 'PUT' });
      setNotifications(prev =>
        prev.map(notif =>
          notif._id === id ? { ...notif, read: true } : notif
        )
      );
    } catch {
      toast.error('Failed to mark notification as read');
    }
  };

  const markAllAsRead = async () => {
    if (unreadNotifications.length === 0) return;
    setMarkingAll(true);
    try {
      await apiCall('/notifications/read-all', { method: 'PUT' });
      setNotifications(prev => prev.map(notif => ({ ...notif, read: true })));
      toast.success('All notifications marked as read');
    } catch {
      toast.error('Failed to mark all as read');
    } finally {
      setMarkingAll(false);
    }
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const NotificationCard = ({ notification }: { notification: Notification }) => (
    <Card className={cn(
      "mb-3 transition-all hover:shadow-md",
      !notification.read && "bg-blue-50 border-blue-200"
    )}>
      <CardContent className="p-4">
        <div className="flex gap-4">
          {/* Icon */}
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-lg",
            !notification.read ? "bg-white" : "bg-gray-100"
          )}>
            {typeIconMap[notification.type || 'general'] || '🔔'}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className={cn(
                "font-semibold text-sm",
                !notification.read ? "text-gray-900" : "text-gray-700"
              )}>
                {notification.type === 'claim_approved' ? 'Claim Approved' :
                 notification.type === 'claim_rejected' ? 'Claim Rejected' :
                 notification.type === 'claim_submitted' ? 'New Claim' :
                 notification.type === 'item_reported' ? 'Item Reported' :
                 notification.type === 'comment_added' ? '💬 Admin Note' : 'Notification'}
              </h3>
              {!notification.read && (
                <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-1" />
              )}
            </div>

            <p className="text-sm text-gray-600 mb-2">{notification.message}</p>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <Clock className="w-3 h-3" />
                <span>{getTimeAgo(notification.createdAt)}</span>
              </div>

              {!notification.read && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => markAsRead(notification._id)}
                  className="text-blue-600 hover:text-blue-700 h-7 text-xs"
                >
                  <CheckCheck className="w-3 h-3 mr-1" />
                  Mark read
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <>
      <Header
        title="Notifications"
        subtitle="Stay updated with your Lost & Found activity"
      />

      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-4xl mx-auto">
          {/* Header Actions */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">All Notifications</h2>
              <p className="text-sm text-gray-500 mt-1">
                {unreadNotifications.length} unread notification{unreadNotifications.length !== 1 ? 's' : ''}
              </p>
            </div>
            {unreadNotifications.length > 0 && (
              <Button
                variant="outline"
                onClick={markAllAsRead}
                disabled={markingAll}
              >
                <CheckCheck className="w-4 h-4 mr-2" />
                {markingAll ? 'Marking...' : 'Mark all as read'}
              </Button>
            )}
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-500">Loading notifications...</div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
                <TabsTrigger value="all">All ({notifications.length})</TabsTrigger>
                <TabsTrigger value="unread">Unread ({unreadNotifications.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                {notifications.length > 0 ? (
                  <div>
                    {notifications.map(notification => (
                      <NotificationCard key={notification._id} notification={notification} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">No notifications</h3>
                    <p className="text-gray-500">You're all caught up!</p>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="unread">
                {unreadNotifications.length > 0 ? (
                  <div>
                    {unreadNotifications.map(notification => (
                      <NotificationCard key={notification._id} notification={notification} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <CheckCheck className="w-16 h-16 text-green-500 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">All caught up!</h3>
                    <p className="text-gray-500">You have no unread notifications</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </>
  );
}