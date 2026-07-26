import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import type { NotificationEvent } from '../types/socket.type';
import { Bell, ShieldAlert, AlertTriangle, Info, CheckCheck } from 'lucide-react';
import axios from 'axios';

export const NotificationBell: React.FC = () => {
  const { token } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState<NotificationEvent[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await axios.get('http://localhost:5000/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data.data || res.data);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [token]);

  // Listen for real-time notification_created Socket.IO events
  useEffect(() => {
    if (!socket) return;

    const handleNotificationCreated = (data: NotificationEvent) => {
      setNotifications((prev) => [data, ...prev]);
    };

    socket.on('notification_created', handleNotificationCreated);

    return () => {
      socket.off('notification_created', handleNotificationCreated);
    };
  }, [socket]);

  const markAsRead = async (id: string) => {
    if (!token) return;
    try {
      await axios.patch(`http://localhost:5000/api/notifications/${id}/read`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    if (!token) return;
    try {
      await axios.patch('http://localhost:5000/api/notifications/read-all', {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg bg-slate-900 border border-cyber-border text-slate-300 hover:text-cyan-400 transition cursor-pointer"
        title="Alert Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Drawer */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 md:w-96 rounded-xl glass-panel border border-cyber-border shadow-2xl z-50 overflow-hidden flex flex-col font-mono text-xs">
          <div className="p-3.5 border-b border-cyber-border bg-slate-950 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-cyan-400" />
              <span className="font-bold text-slate-200">ENTERPRISE ALERTS</span>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="h-3 w-3" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto flex flex-col divide-y divide-cyber-border/40">
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-[10px]">
                No alert notifications registered.
              </div>
            ) : (
              notifications.map((n) => {
                const isCritical = n.type === 'critical';
                const isWarning = n.type === 'warning';

                return (
                  <div
                    key={n.id}
                    onClick={() => !n.read && markAsRead(n.id)}
                    className={`p-3 transition duration-150 flex items-start gap-3 cursor-pointer ${
                      !n.read
                        ? isCritical
                          ? 'bg-rose-950/20'
                          : isWarning
                          ? 'bg-amber-950/20'
                          : 'bg-cyan-950/20'
                        : 'bg-slate-950/40 opacity-70'
                    }`}
                  >
                    <div className="mt-0.5 flex-shrink-0">
                      {isCritical ? (
                        <ShieldAlert className="h-4 w-4 text-rose-400" />
                      ) : isWarning ? (
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                      ) : (
                        <Info className="h-4 w-4 text-cyan-400" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-bold truncate text-[11px] ${
                            isCritical
                              ? 'text-rose-400'
                              : isWarning
                              ? 'text-amber-400'
                              : 'text-cyan-400'
                          }`}
                        >
                          {n.title}
                        </span>
                        <span className="text-[8px] text-slate-500 flex-shrink-0">
                          {new Date(n.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                    </div>

                    {!n.read && (
                      <span className="h-2 w-2 rounded-full bg-cyan-400 flex-shrink-0 mt-1" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
