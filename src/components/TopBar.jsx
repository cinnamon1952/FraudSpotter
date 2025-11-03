import { useEffect, useMemo, useState } from 'react';
import { Search, Bell, User, HelpCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import { Avatar, AvatarFallback } from './ui/avatar';
import { notificationsAPI } from '../utils/api';

export default function TopBar({ onNavigate, onLogout, user }) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const initials = useMemo(() => {
    if (!user?.name) return 'FS';
    return user.name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [user]);

  useEffect(() => {
    let cancelled = false;

    const loadNotifications = async () => {
      setIsLoadingNotifications(true);
      try {
        const response = await notificationsAPI.list();
        if (!cancelled && response.success) {
          setNotifications(response.data || []);
          setUnreadCount(response.meta?.unreadCount || 0);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load notifications', error);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingNotifications(false);
        }
      }
    };

    loadNotifications();

    const interval = setInterval(loadNotifications, 60_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const handleMarkAll = async () => {
    try {
      await notificationsAPI.markAll();
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch (error) {
      toast.error(error.normalizedMessage || 'Unable to mark notifications as read');
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification?.read) {
      try {
        await notificationsAPI.markRead(notification._id || notification.id);
        setNotifications((current) =>
          current.map((item) =>
            item._id === notification._id || item.id === notification.id
              ? { ...item, read: true }
              : item,
          ),
        );
        setUnreadCount((current) => Math.max(0, current - 1));
      } catch (error) {
        toast.error(error.normalizedMessage || 'Failed to update notification');
      }
    }

    if (notification?.metadata?.transactionId) {
      onNavigate('transactions');
    }
    if (notification?.metadata?.anomalyId) {
      onNavigate('anomalies');
    }
  };

  return (
    <div className="h-16 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6">
      <div className="flex items-center gap-4 flex-1 max-w-xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search transactions, anomalies..."
            className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            onFocus={() => onNavigate('transactions')}
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          className="text-slate-400 hover:text-foreground"
          onClick={() => onNavigate('about')}
        >
          <HelpCircle className="w-5 h-5" />
        </Button>

        <DropdownMenu open={isNotificationsOpen} onOpenChange={setIsNotificationsOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
          className="text-slate-400 hover:text-foreground relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex items-center justify-center w-5 h-5 text-xs font-semibold bg-red-500 text-white rounded-full">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-slate-800 border-slate-700 text-slate-200 p-0">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
              <div>
                <h4 className="text-sm font-semibold text-foreground">Notifications</h4>
                <p className="text-xs text-slate-400">Latest alerts and updates</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-slate-300 hover:text-foreground"
                onClick={handleMarkAll}
                disabled={unreadCount === 0}
              >
                Mark all read
              </Button>
            </div>
            <ScrollArea className="max-h-80">
              <div className="py-2">
                {isLoadingNotifications && (
                  <div className="flex items-center justify-center py-6 text-slate-400 text-sm">
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading
                  </div>
                )}
                {!isLoadingNotifications && notifications.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8 text-slate-400 text-sm">
                    <Bell className="w-5 h-5 mb-2" />
                    No notifications yet
                  </div>
                )}
                {notifications.map((notification) => {
                  const id = notification._id || notification.id;
                  return (
                    <DropdownMenuItem
                      key={id}
                      className={`cursor-pointer px-4 py-3 focus:bg-slate-700/70 flex flex-col items-start gap-1 ${
                        notification.read ? 'bg-transparent' : 'bg-slate-800/50'
                      }`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-sm font-medium text-foreground">{notification.title}</span>
                        {!notification.read && (
                          <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">New</Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{notification.message}</p>
                      <span className="text-[11px] text-slate-500">
                        {new Date(notification.createdAt).toLocaleString()}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
              </div>
            </ScrollArea>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <span className="text-slate-200">
                {user?.name || user?.email || 'Fraud Analyst'}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 bg-slate-800 border-slate-700 text-slate-200">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-slate-700" />
            <DropdownMenuItem className="cursor-default flex-col items-start gap-1 focus:bg-transparent">
              <span className="text-sm text-white">{user?.name || 'Fraud Analyst'}</span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3" />
                {user?.email || 'analyst@fraudspotter.app'}
              </span>
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-slate-700" />
            <DropdownMenuItem onClick={() => onNavigate('settings')} className="cursor-pointer focus:bg-slate-700">
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onNavigate('about')} className="cursor-pointer focus:bg-slate-700">
              Help & Support
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-slate-700" />
            <DropdownMenuItem onClick={onLogout} className="cursor-pointer focus:bg-slate-700">
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
