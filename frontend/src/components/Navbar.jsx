import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Bell, Sun, Moon, CheckCircle, AlertTriangle } from 'lucide-react';
import axios from 'axios';

const Navbar = () => {
  const { user, socket } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch initial notifications on mount
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/dashboard');
        setNotifications(response.data.notifications || []);
        setUnreadCount(response.data.notifications?.filter(n => !n.read).length || 0);
      } catch (error) {
        console.error('Error fetching navbar notifications:', error);
      }
    };

    if (user) {
      fetchNotifications();
    }
  }, [user]);

  // Subscribe to real-time socket events
  useEffect(() => {
    if (socket) {
      socket.on('new_notification', (data) => {
        console.log('Real-time notification received via Socket:', data);
        setNotifications(prev => [data, ...prev]);
        setUnreadCount(prev => prev + 1);
      });

      return () => {
        socket.off('new_notification');
      };
    }
  }, [socket]);

  const markAsRead = async (id) => {
    try {
      await axios.put(`http://localhost:5000/api/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'rfq':
        return <AlertTriangle size={15} className="text-amber-500" />;
      case 'approval':
        return <Bell size={15} className="text-indigo-500" />;
      case 'invoice':
        return <CheckCircle size={15} className="text-emerald-500" />;
      default:
        return <Bell size={15} className="text-slate-400" />;
    }
  };

  if (!user) return null;

  return (
    <div className="w-[calc(100%-16rem)] h-16 glass-navbar flex items-center justify-between px-8 fixed right-0 top-0 text-slate-800 dark:text-slate-200 z-10">
      <div>
        <h2 className="text-sm font-semibold text-slate-400 dark:text-slate-500">
          Welcome back,
        </h2>
        <h3 className="text-base font-bold font-display">{user.name}</h3>
      </div>

      <div className="flex items-center gap-4">
        {/* Theme Toggler */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
          title={theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
        >
          {theme === 'dark' ? <Sun size={20} className="text-amber-400" /> : <Moon size={20} className="text-slate-600" />}
        </button>

        {/* Notifications Icon & Panel */}
        <div className="relative">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors relative"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-rose-500 rounded-full ring-2 ring-white dark:ring-slate-950 animate-pulse" />
            )}
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl shadow-xl z-30 p-4 text-left">
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200/50 dark:border-slate-800/40">
                <span className="font-bold text-sm">Notifications</span>
                {unreadCount > 0 && (
                  <span className="text-xs bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 px-2 py-0.5 rounded-full font-bold">
                    {unreadCount} new
                  </span>
                )}
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2">
                {notifications.length === 0 ? (
                  <div className="text-center py-4 text-xs text-slate-400">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif._id}
                      onClick={() => !notif.read && markAsRead(notif._id)}
                      className={`flex gap-3 p-2 rounded-xl transition-colors cursor-pointer text-xs ${
                        notif.read 
                          ? 'opacity-60 hover:bg-slate-50 dark:hover:bg-slate-800/10' 
                          : 'bg-indigo-600/5 hover:bg-indigo-600/10 dark:bg-indigo-400/5'
                      }`}
                    >
                      <div className="mt-0.5">{getNotificationIcon(notif.type)}</div>
                      <div className="flex-1">
                        <p className={`leading-snug ${!notif.read ? 'font-bold' : ''}`}>
                          {notif.message}
                        </p>
                        <span className="text-[10px] text-slate-400">
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Navbar;
